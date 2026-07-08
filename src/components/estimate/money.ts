/** Money formatting helpers — UI-local, not the engine. */
import type { Money } from '@/types';

export function formatMoney(value: Money, currencyLabel: string): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${currencyLabel} ${safe.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatPercent(value: number, decimals = 1): string {
  return `${(value * 100).toFixed(decimals)}%`;
}
