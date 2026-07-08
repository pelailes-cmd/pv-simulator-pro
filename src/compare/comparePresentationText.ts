import type { CompareInput, CompareResult, PVCompareSource, Recommendation } from '@/types';
import { round } from '@/utils/math';

/**
 * Marketing-friendly text builders for the Compare presentation screen.
 * Kept separate from the engine so copy changes don't invalidate math tests.
 */

export function recommendationFor(result: CompareResult): Recommendation {
  const payback = result.paybackYears;
  const savingsPct =
    result.gridOnlyMonthlyCost > 0
      ? (result.monthlySavings / result.gridOnlyMonthlyCost) * 100
      : 0;

  if (!Number.isFinite(payback) || result.gridOnlyMonthlyCost <= 0) return 'needs_review';
  if (payback <= 5 && savingsPct > 40) return 'excellent';
  if (payback <= 8 && savingsPct > 25) return 'good';
  if (payback <= 12) return 'moderate';
  return 'low';
}

export function recommendationText(rec: Recommendation): string {
  switch (rec) {
    case 'excellent':
      return 'Excellent savings potential — this PV system pays for itself quickly.';
    case 'good':
      return 'Good savings potential — the PV system delivers a strong return.';
    case 'moderate':
      return 'Moderate savings potential — worthwhile but with a longer payback.';
    case 'low':
      return 'Limited savings potential — consider adjusting the design or tariff before proceeding.';
    default:
      return 'The comparison needs additional inputs before we can rate savings potential.';
  }
}

export function customerLines(
  input: CompareInput,
  pv: PVCompareSource,
  result: CompareResult,
): string[] {
  const cur = input.currency;
  const lines: string[] = [];
  lines.push(`Your current estimated monthly grid cost is ${cur} ${round(result.gridOnlyMonthlyCost, 0).toLocaleString()}.`);
  lines.push(
    `With the proposed PV system, your estimated monthly grid cost may reduce to ${cur} ${round(
      result.withPVMonthlyGridCost,
      0,
    ).toLocaleString()}.`,
  );
  lines.push(`Estimated monthly savings: ${cur} ${round(result.monthlySavings, 0).toLocaleString()}.`);
  lines.push(`Estimated annual savings: ${cur} ${round(result.annualSavings, 0).toLocaleString()}.`);
  if (Number.isFinite(result.paybackYears)) {
    lines.push(`Estimated payback period: ${round(result.paybackYears, 1)} years.`);
  }
  lines.push(`The PV system may reduce grid dependency by ${round(result.gridDependencyReductionPercent, 0)}%.`);
  lines.push('The biggest benefit is a lower monthly electricity expense and better protection against future rate increases.');
  if (pv.hasBattery) {
    lines.push('This system also includes battery backup, which can help support selected loads during outages.');
  }
  return lines;
}
