import React, { useState, useEffect } from 'react';

interface Plan {
  id: string;
  name: string;
  amount: number;
  currency: string;
  interval: string;
}

interface Mandate {
  id: string;
  merchantId: string;
  merchantName: string;
  planId: string;
  planName: string;
  status: string;
}

export const Account: React.FC = () => {
  const [mandates, setMandates] = useState<Mandate[]>([]);
  const [selectedMandate, setSelectedMandate] = useState<Mandate | null>(null);
  const [availablePlans, setAvailablePlans] = useState<Plan[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [prorationPreview, setProrationPreview] = useState<{ currency: string; nextChargeAmount: number; effectiveDate: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Fetch active mandates
    fetch('/api/account/mandates')
      .then((res) => res.json())
      .then((data) => setMandates(data))
      .catch(() => setError('Failed to load mandates'));
  }, []);

  const handleOpenChangePlan = async (mandate: Mandate) => {
    setSelectedMandate(mandate);
    setSelectedPlan(null);
    setProrationPreview(null);
    setError(null);
    try {
      const res = await fetch(`/api/merchants/${mandate.merchantId}/plans`);
      const plans = await res.json();
      setAvailablePlans(plans);
    } catch {
      setError('Failed to load available plans');
    }
  };

  const handleSelectPlan = async (plan: Plan) => {
    setSelectedPlan(plan);
    if (!selectedMandate) return;
    try {
      const res = await fetch('/api/mandates/prorate-preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mandateId: selectedMandate.id,
          newPlanId: plan.id,
        }),
      });
      const preview = await res.json();
      setProrationPreview(preview);
    } catch {
      setError('Failed to load proration preview');
    }
  };

  const handleConfirmUpgrade = async () => {
    if (!selectedMandate || !selectedPlan) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/transactions/upgrade_mandate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mandateId: selectedMandate.id,
          newPlanId: selectedPlan.id,
        }),
      });
      if (!res.ok) throw new Error('Failed to upgrade mandate');
      
      // Refresh mandates
      const mandatesRes = await fetch('/api/account/mandates');
      const data = await mandatesRes.json();
      setMandates(data);
      setSelectedMandate(null);
      setSelectedPlan(null);
      setProrationPreview(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };
  void loading;

  return (
    <div className="account-page">
      <h1>My Account</h1>
      {error && <div className="error-banner">{error}</div>}
      
      <section className="mandates-section">
        <h2>Active Mandates</h2>
        {mandates.length === 0 ? (
          <p>No active mandates found.</p>
        ) : (
          <ul>
            {mandates.map((mandate) => (
              <li key={mandate.id} className="mandate-item">
                <div>
                  <strong>{mandate.merchantName}</strong> - {mandate.planName} ({mandate.status})
                </div>
                <button onClick={() => handleOpenChangePlan(mandate)}>
                  Change plan
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {selectedMandate && (
        <div className="modal change-plan-modal">
          <h3>Change Plan for {selectedMandate.merchantName}</h3>
          <div className="plans-list">
            {availablePlans.map((plan) => (
              <div 
                key={plan.id} 
                role="button"
                tabIndex={0}
                className={`plan-card ${selectedPlan?.id === plan.id ? 'selected' : ''}`}
                onClick={() => handleSelectPlan(plan)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSelectPlan(plan); } }}
              >
                <h4>{plan.name}</h4>
                <p>{plan.currency} {plan.amount / 100} / {plan.interval}</p>
              </div>
            ))}
          </div>

          {prorationPreview && (
            <div className="proration-preview">
              <h4>Proration Details</h4>
              <p>Next charge amount: {prorationPreview.currency} {prorationPreview.nextChargeAmount / 100}</p>
              <p>Effective date: {prorationPreview.effectiveDate}</p>
            </div>
          )}

          <div className="modal-actions">
            <button onClick={() => setSelectedMandate(null)}>Cancel</button>
            <button 
              disabled={!selectedPlan || loading} 
              onClick={handleConfirmUpgrade}
            >
              {loading ? 'Processing...' : 'Confirm Upgrade'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Account;
