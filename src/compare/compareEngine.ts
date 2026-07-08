/**
 * Compare-feature orchestrator.
 *
 * Takes the customer's grid usage (CompareInput), the PV project snapshot
 * (PVCompareSource) and the editable assumptions, then runs:
 *   1. gridCostEngine — grid-only baseline
 *   2. pvSavingsEngine — per-month savings
 *   3. roiEngine — multi-year projection
 *   4. compareValidation + comparePresentationText for warnings + copy
 *
 * The result is a fully-populated CompareResult that every screen renders
 * without any additional math.
 */
import type {
  CompareAssumptions,
  CompareInput,
  CompareResult,
  PVCompareSource,
} from '@/types';
import { computeGridCost } from './gridCostEngine';
import { computePVSavings, derivePercentages } from './pvSavingsEngine';
import { computeROI } from './roiEngine';
import { buildInputWarnings } from './compareValidation';
import { customerLines, recommendationFor, recommendationText } from './comparePresentationText';
import { round } from '@/utils/math';

export interface CompareEngineInputs {
  input: CompareInput;
  pv: PVCompareSource;
  assumptions: CompareAssumptions;
}

export function runCompare({ input, pv, assumptions }: CompareEngineInputs): CompareResult {
  const grid = computeGridCost(input);
  const savings = computePVSavings({ input, gridBreakdown: grid, pv, assumptions });
  const percentages = derivePercentages(savings.monthly, savings.pvMonthlyGenerationKWh, grid.monthlyKWh);

  const roi = computeROI({
    systemCost: assumptions.systemCost,
    firstYearAnnualSavings: savings.annualSavings,
    assumptions,
    input,
  });

  const warnings = buildInputWarnings(input, pv, assumptions);
  const baseResult: CompareResult = {
    gridOnlyMonthlyCost: round(grid.monthlyCost, 2),
    gridOnlyAnnualCost: round(grid.annualCost, 2),
    gridOnlyMonthlyKWh: round(grid.monthlyKWh, 1),

    withPVMonthlyGridKWh: round(savings.remainingGridKWh, 1),
    withPVMonthlyGridCost: round(savings.withPVMonthlyCost, 2),

    pvMonthlyGenerationKWh: round(savings.pvMonthlyGenerationKWh, 1),
    pvSelfConsumedKWh: round(savings.pvSelfConsumedKWh, 1),
    pvExportedKWh: round(savings.pvExportedKWh, 1),
    exportCredit: round(savings.exportCredit, 2),

    monthlySavings: round(savings.monthlySavings, 2),
    annualSavings: round(savings.annualSavings, 2),

    gridDependencyReductionPercent: round(percentages.gridDependencyReductionPercent, 1),
    selfConsumptionPercent: round(percentages.selfConsumptionPercent, 1),
    exportPercent: round(percentages.exportPercent, 1),

    paybackYears: round(roi.paybackYears, 2),
    netPaybackYears: round(roi.netPaybackYears, 2),
    roiPercent: round(roi.roiPercent, 1),
    totalSavingsOverAnalysisPeriod: round(roi.totalSavingsOverAnalysisPeriod, 2),
    netSavingsAfterMaintenance: round(roi.netSavingsAfterMaintenance, 2),

    cumulativeSavingsByYear: roi.cumulativeSavingsByYear.map((r) => ({
      year: r.year,
      annualSavings: round(r.annualSavings, 2),
      cumulative: round(r.cumulative, 2),
      escalation: round(r.escalation, 3),
      degradation: round(r.degradation, 3),
    })),
    monthlyComparison: savings.monthly.map((m) => ({
      ...m,
      gridOnlyKWh: round(m.gridOnlyKWh, 1),
      gridOnlyCost: round(m.gridOnlyCost, 2),
      pvGenerationKWh: round(m.pvGenerationKWh, 1),
      pvSelfConsumedKWh: round(m.pvSelfConsumedKWh, 1),
      pvExportedKWh: round(m.pvExportedKWh, 1),
      exportCredit: round(m.exportCredit, 2),
      remainingGridKWh: round(m.remainingGridKWh, 1),
      withPVCost: round(m.withPVCost, 2),
      savings: round(m.savings, 2),
    })),

    recommendation: 'needs_review',
    recommendationText: '',
    warnings,
  };

  baseResult.recommendation = recommendationFor(baseResult);
  const rec = recommendationText(baseResult.recommendation);
  const customer = customerLines(input, pv, baseResult).join('\n');
  baseResult.recommendationText = `${rec}\n\n${customer}`;
  return baseResult;
}

export { customerLines, recommendationFor, recommendationText };
