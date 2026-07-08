/**
 * Pure math helpers shared by every compare engine module. Keeps the domain
 * logic isolated from any React/store code so the results are 100% testable.
 */
import type { Money, Percent } from '@/types';

/** Utility bill from consumption + tariff, ignoring VAT which is handled
 *  elsewhere via the taxIncluded flag on inputs. */
export function gridCostFor(
  monthlyKWh: number,
  rate: Money,
  fixedMonthly: Money,
  demand: Money,
  other: Money,
): Money {
  return monthlyKWh * rate + fixedMonthly + demand + other;
}

export function annualise(monthly: Money): Money {
  return monthly * 12;
}

/** Escalation compounded over `year`. year=0 returns 1 (no escalation). */
export function escalation(rate: Percent, year: number): number {
  return Math.pow(1 + rate / 100, year);
}

/** Degradation compounded over `year`. year=0 returns 1 (no degradation). */
export function degradationFactor(rate: Percent, year: number): number {
  return Math.pow(1 - rate / 100, year);
}

/** Monthly loan payment for an amortising fixed-rate loan.
 *  amount, monthly interest rate (0..1 decimal), number of months. */
export function amortisedMonthlyPayment(
  amount: Money,
  monthlyRate: number,
  months: number,
): Money {
  if (amount <= 0 || months <= 0) return 0;
  if (monthlyRate <= 0) return amount / months;
  const r = monthlyRate;
  return (amount * r) / (1 - Math.pow(1 + r, -months));
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function safeDivide(n: number, d: number): number {
  if (!d || !Number.isFinite(d)) return 0;
  return n / d;
}
