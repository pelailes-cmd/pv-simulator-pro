/**
 * Grid-only cost engine.
 *
 * Turns a raw CompareInput into a per-month cost/kWh series before any PV
 * offset. Handles the "customer knows their bill but not their kWh" case
 * and vice-versa, plus the advanced-mode 12-month history override.
 */
import type { CompareInput, MonthlyComparison, Money, Percent } from '@/types';
import { annualise, gridCostFor, safeDivide } from './compareFormulas';

export interface GridCostBreakdown {
  monthlyKWh: number;
  monthlyCost: Money;
  annualCost: Money;
  /** Rate the engine used — either user-supplied or derived. */
  usedRate: Money;
  /** True when we derived a value the user didn't give us directly. */
  derived: boolean;
  perMonth: Array<{ month: number; kWh: number; cost: Money }>;
}

export function computeGridCost(input: CompareInput): GridCostBreakdown {
  const usedRate = input.electricityRate > 0 ? input.electricityRate : deriveRate(input);
  const monthlyKWh = resolveMonthlyKWh(input, usedRate);
  const monthlyCost =
    input.monthlyBill && input.monthlyBill > 0 && input.mode === 'simple' && input.electricityRate <= 0
      ? input.monthlyBill
      : gridCostFor(
          monthlyKWh,
          usedRate,
          input.fixedMonthlyCharge,
          input.demandCharge,
          input.otherCharges,
        );
  const annualCost = annualise(monthlyCost);

  const perMonth =
    input.mode === 'advanced' && input.monthlyKWhHistory.some((v) => v > 0)
      ? input.monthlyKWhHistory.slice(0, 12).map((kWh, i) => ({
          month: i + 1,
          kWh,
          cost:
            input.monthlyBillHistory[i] && input.monthlyBillHistory[i]! > 0
              ? input.monthlyBillHistory[i]!
              : gridCostFor(kWh, usedRate, input.fixedMonthlyCharge, input.demandCharge, input.otherCharges),
        }))
      : Array.from({ length: 12 }, (_, i) => ({ month: i + 1, kWh: monthlyKWh, cost: monthlyCost }));

  const derived =
    (input.monthlyKWh === undefined || input.monthlyKWh <= 0) ||
    (input.electricityRate === undefined || input.electricityRate <= 0);

  return { monthlyKWh, monthlyCost, annualCost, usedRate, derived, perMonth };
}

function resolveMonthlyKWh(input: CompareInput, rate: Money): number {
  if (input.mode === 'advanced' && input.monthlyKWhHistory.length > 0) {
    const known = input.monthlyKWhHistory.filter((v) => v > 0);
    if (known.length > 0) return known.reduce((a, b) => a + b, 0) / known.length;
  }
  if (input.monthlyKWh && input.monthlyKWh > 0) return input.monthlyKWh;
  if (input.monthlyBill && input.monthlyBill > 0 && rate > 0) {
    return safeDivide(input.monthlyBill - input.fixedMonthlyCharge - input.demandCharge - input.otherCharges, rate);
  }
  return 0;
}

function deriveRate(input: CompareInput): Money {
  if (input.monthlyBill && input.monthlyKWh && input.monthlyKWh > 0) {
    return safeDivide(input.monthlyBill, input.monthlyKWh);
  }
  return 0;
}

/** Populate the base kWh column of the MonthlyComparison rows. */
export function seedMonthlyComparison(breakdown: GridCostBreakdown): MonthlyComparison[] {
  return breakdown.perMonth.map((row) => ({
    month: row.month,
    gridOnlyKWh: row.kWh,
    gridOnlyCost: row.cost,
    pvGenerationKWh: 0,
    pvSelfConsumedKWh: 0,
    pvExportedKWh: 0,
    exportCredit: 0,
    remainingGridKWh: row.kWh,
    withPVCost: row.cost,
    savings: 0,
  }));
}

/** Escalated cost for a given year, ignoring PV. */
export function escalatedAnnualCost(baseAnnual: Money, escalationPercent: Percent, year: number): Money {
  return baseAnnual * Math.pow(1 + escalationPercent / 100, year);
}
