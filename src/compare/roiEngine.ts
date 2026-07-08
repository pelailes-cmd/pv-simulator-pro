/**
 * ROI / payback / cumulative savings engine.
 *
 * Turns the first-year annual savings figure into a multi-year projection
 * that accounts for electricity escalation, PV degradation, maintenance,
 * and (optionally) financing.
 */
import type { CompareAssumptions, CompareInput, Money, Percent } from '@/types';
import { degradationFactor, escalation, safeDivide } from './compareFormulas';

export interface ROIInputs {
  systemCost: Money;
  firstYearAnnualSavings: Money;
  assumptions: CompareAssumptions;
  input: CompareInput;
}

export interface CumulativeRow {
  year: number;
  annualSavings: Money;
  cumulative: Money;
  escalation: number;
  degradation: number;
}

export interface ROIBreakdown {
  paybackYears: number;
  netPaybackYears: number;
  roiPercent: Percent;
  totalSavingsOverAnalysisPeriod: Money;
  netSavingsAfterMaintenance: Money;
  cumulativeSavingsByYear: CumulativeRow[];
}

export function computeROI(inputs: ROIInputs): ROIBreakdown {
  const { systemCost, firstYearAnnualSavings, assumptions } = inputs;
  const cumulativeSavingsByYear: CumulativeRow[] = [];

  let cumulative = 0;
  let totalNet = 0;
  const annualMaintenance = (assumptions.maintenanceCostPercent / 100) * systemCost;

  for (let y = 1; y <= assumptions.analysisYears; y++) {
    const esc = escalation(assumptions.annualEscalationPercent, y - 1);
    const deg = degradationFactor(assumptions.pvDegradationPercent, y - 1);
    // Savings scale with electricity price (escalation) but shrink with
    // panel degradation — both compound annually.
    const yearSavings = firstYearAnnualSavings * esc * deg - annualMaintenance;
    cumulative += yearSavings;
    totalNet += yearSavings;
    cumulativeSavingsByYear.push({
      year: y,
      annualSavings: yearSavings,
      cumulative,
      escalation: esc,
      degradation: deg,
    });
  }

  const paybackYears = safePayback(systemCost, firstYearAnnualSavings);
  const netAnnual = firstYearAnnualSavings - annualMaintenance;
  const netPaybackYears = safePayback(systemCost, netAnnual);
  const roiPercent = systemCost > 0 ? (totalNet / systemCost) * 100 : 0;

  return {
    paybackYears,
    netPaybackYears,
    roiPercent,
    totalSavingsOverAnalysisPeriod: totalNet,
    netSavingsAfterMaintenance: totalNet,
    cumulativeSavingsByYear,
  };
}

function safePayback(cost: Money, annual: Money): number {
  if (annual <= 0) return Number.POSITIVE_INFINITY;
  return safeDivide(cost, annual);
}
