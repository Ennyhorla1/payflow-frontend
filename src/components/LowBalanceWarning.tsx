"use client";

import { useI18n } from "@/i18n/provider";
import { Money } from "@/components/Money";
import type { TokenMeta } from "@/lib/format";

export type { TokenMeta };

export function LowBalanceWarning({
  vaultBalance,
  nextChargeAmount,
  meta,
  loading = false,
  error = null,
  onDepositClick,
}: {
  vaultBalance: bigint | null;
  nextChargeAmount: bigint | null;
  meta: TokenMeta;
  loading?: boolean;
  error?: string | null;
  onDepositClick?: () => void;
}) {
  const { t: tr } = useI18n();

  if (loading) {
    return (
      <aside
        role="status"
        aria-live="polite"
        className="panel flex items-center justify-between gap-3 border-edge/60 bg-surface/40 p-4 text-sm text-muted animate-pulse"
      >
        <span>{tr("Checking vault balance for upcoming charges…")}</span>
      </aside>
    );
  }

  if (error) {
    return (
      <aside
        role="alert"
        className="panel flex items-center justify-between gap-3 border-danger/40 bg-danger/10 p-4 text-sm text-danger"
      >
        <span>{tr("Could not verify vault balance for next charge: {0}", { "0": error })}</span>
      </aside>
    );
  }

  if (vaultBalance === null || nextChargeAmount === null) {
    return null;
  }

  const isLow = vaultBalance < nextChargeAmount;

  if (!isLow) {
    return (
      <div className="flex items-center gap-2 text-xs text-muted">
        <span className="inline-block h-2 w-2 rounded-full bg-success" aria-hidden="true" />
        <span>{tr("Vault balance covers the next due charge.")}</span>
      </div>
    );
  }

  return (
    <aside
      role="status"
      aria-live="polite"
      className="panel flex flex-wrap items-center justify-between gap-3 border-warn/40 bg-warn/10 p-4 text-sm text-warn"
    >
      <div>
        <p className="font-semibold">
          {tr("Low vault balance warning")}
        </p>
        <p className="mt-1 text-xs text-muted">
          {tr("Your vault balance (")}
          <Money amount={vaultBalance} meta={meta} className="inline font-medium text-fg" />
          {tr(") will not cover the next due charge of ")}
          <Money amount={nextChargeAmount} meta={meta} className="inline font-medium text-fg" />
          {tr(". Top up your vault to avoid charge failures.")}
        </p>
      </div>
      {onDepositClick ? (
        <button
          type="button"
          onClick={onDepositClick}
          className="btn-primary text-xs"
        >
          {tr("Top up vault")}
        </button>
      ) : null}
    </aside>
  );
}
