"use client";

import { useState, useEffect } from "react";
import { useI18n } from "@/i18n/provider";
import { api, type ApiMandate, type ApiPlan } from "@/lib/api";
import { payflow } from "@/lib/lazy-payflow";
import { Money } from "@/components/Money";
import { metaFor } from "@/lib/token";
import type { TokenMeta } from "@/lib/format";
import { config } from "@/lib/config";
import { Notice } from "@/components/ui";
import type { SignXdr } from "@/lib/payflow-core";

export function MandatePlanChangeModal({
  mandate,
  metas,
  address,
  signXdr,
  onClose,
  onSuccess,
}: {
  mandate: ApiMandate;
  metas: Map<string, TokenMeta>;
  address: string;
  signXdr: SignXdr;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const { t: tr, formatAmount } = useI18n();
  const [plans, setPlans] = useState<ApiPlan[] | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const tokenContract = mandate.token ?? config.contracts.token;
  const meta = metaFor(metas, tokenContract);

  useEffect(() => {
    let live = true;
    void (async () => {
      try {
        const res = await api.plans(mandate.merchant);
        if (!live) return;
        if (res && res.plans) {
          setPlans(res.plans.filter((p) => p.active === 1 && p.id !== mandate.plan_id));
        } else {
          setPlans([]);
        }
      } catch (err) {
        if (!live) return;
        setError(err instanceof Error ? err.message : String(err));
        setPlans([]);
      } finally {
        if (live) setLoading(false);
      }
    })();
    return () => {
      live = false;
    };
  }, [mandate.merchant, mandate.plan_id]);

  const selectedPlan = plans?.find((p) => p.id === selectedPlanId);

  async function handleUpgrade() {
    if (selectedPlanId === null) return;
    setBusy(true);
    setError(null);
    try {
      await payflow.upgradeMandate(address, signXdr, mandate.id, selectedPlanId);
      onSuccess();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-lg space-y-4 rounded-xl border border-edge bg-surface p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">{tr("Change plan for subscription #{0}", { "0": mandate.id })}</h2>
          <button type="button" className="btn-ghost text-xs" onClick={onClose} disabled={busy}>
            {tr("Close")}
          </button>
        </div>

        {error && <Notice tone="error">{error}</Notice>}

        {loading ? (
          <p className="text-sm text-muted">{tr("Loading available plans…")}</p>
        ) : plans && plans.length === 0 ? (
          <p className="text-sm text-muted">{tr("No other active plans available from this merchant.")}</p>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="label" htmlFor="plan-select">{tr("Select new plan")}</label>
              <select
                id="plan-select"
                className="input"
                value={selectedPlanId ?? ""}
                onChange={(e) => setSelectedPlanId(Number(e.target.value))}
                disabled={busy}
              >
                <option value="" disabled>{tr("Choose a plan…")}</option>
                {plans?.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({formatAmount(BigInt(p.amount), meta)} / {p.period})
                  </option>
                ))}
              </select>
            </div>

            {selectedPlan && (
              <div className="rounded-lg border border-edge/60 bg-surface/60 p-4 space-y-2 text-sm">
                <p className="font-medium">{tr("Prorated next charge amount")}</p>
                <p className="text-muted">
                  {tr("Switching to {0}. The prorated amount for the remainder of the current billing cycle will be charged on the next due date.", { "0": selectedPlan.name })}
                </p>
                <div className="flex justify-between pt-2 border-t border-edge">
                  <span>{tr("New plan amount:")}</span>
                  <Money amount={BigInt(selectedPlan.amount)} meta={meta} className="font-semibold" />
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn-ghost" onClick={onClose} disabled={busy}>
                {tr("Cancel")}
              </button>
              <button
                type="button"
                className="btn-primary"
                disabled={selectedPlanId === null || busy}
                onClick={() => void handleUpgrade()}
              >
                {busy ? tr("Changing plan…") : tr("Confirm change plan")}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
