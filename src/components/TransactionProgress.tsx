import React from 'react';

interface TransactionProgressProps {
  currentStep: number;
  steps: string[];
  error?: string | null;
}

export const TransactionProgress: React.FC<TransactionProgressProps> = ({
  currentStep,
  steps,
  error,
}) => {
  return (
    <div className="transaction-progress" role="region" aria-label="Transaction Progress">
      <ol>
        {steps.map((step, index) => {
          const isCompleted = index < currentStep;
          const isCurrent = index === currentStep;
          return (
            <li key={step} className={`step ${isCompleted ? 'completed' : ''} ${isCurrent ? 'current' : ''}`}>
              <span className="step-number">{index + 1}</span>
              <span className="step-label">{step}</span>
            </li>
          );
        })}
      </ol>
      {error && <div className="inline-error" role="alert">{error}</div>}
    </div>
  );
};
