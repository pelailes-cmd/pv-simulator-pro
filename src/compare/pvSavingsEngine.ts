/**
 * PV savings engine.
 *
 * Given a grid-cost breakdown, the PV project snapshot, and assumptions,
 * fills in per-month PV generation / self-consumption / export / net grid
 * cost / savings columns.
 */
import type {
  CompareAssumptions,
  CompareInput,
  MonthlyComparison,
  Money,
  PVCompareSource,
} from '@/types';
import { gridCostFor, safeDivide } from './compareFormulas';
import type { GridCostBreakdown } from './gridCostEngine';

export interface PVSavingsInputs {
  input: CompareInput;
  gridBreakdown: GridCostBreakdown;
  pv: PVCompareSource;
  assumptions: CompareAssumptions;
}

export interface PVSavingsBreakdown {
  monthly: MonthlyComparison[];
  monthlySavings: Money;
  annualSavings: Money;
  pvMonthlyGenerationKWh: number;
  pvSelfConsumedKWh: number;
  pvExportedKWh: number;
  exportCredit: Money;
  remainingGridKWh: number;
  withPVMonthlyCost: Money;
}

export function computePVSavings(inputs: PVSavingsInputs): PVSavingsBreakdown {
  const { input, gridBreakdown, pv, assumptions } = inputs;

  const monthlyPvKWh = pvMonthlyGeneration(pv);
  const selfRatio = clampRatio(assumptions.selfConsumptionRatio);
  const exportRatio = clampRatio(assumptions.exportRatio);

  const monthly: MonthlyComparison[] = gridBreakdown.perMonth.map((row) => {
    // The customer can self-consume at most the smaller of their monthly load
    // and (PV × selfConsumptionRatio). Anything above that is exported when
    // allowed, otherwise it's lost.
    const selfConsumed = Math.min(row.kWh, monthlyPvKWh * selfRatio);
    const availableForExport = Math.max(0, monthlyPvKWh - selfConsumed);
    const exported = input.exportAllowed ? availableForExport * exportRatio : 0;
    const remainingGrid = Math.max(0, row.kWh - selfConsumed);
    const withPvCost = Math.max(
      0,
      gridCostFor(
        remainingGrid,
        assumptions.electricityRate,
        assumptions.fixedMonthlyCharge,
        assumptions.demandCharge,
        0,
      ) - exported * assumptions.exportRate,
    );
    const exportCredit = exported * assumptions.exportRate;
    return {
      month: row.month,
      gridOnlyKWh: row.kWh,
      gridOnlyCost: row.cost,
      pvGenerationKWh: monthlyPvKWh,
      pvSelfConsumedKWh: selfConsumed,
      pvExportedKWh: exported,
      exportCredit,
      remainingGridKWh: remainingGrid,
      withPVCost: withPvCost,
      savings: row.cost - withPvCost,
    };
  });

  const monthlySavings = avg(monthly.map((m) => m.savings));
  const annualSavings = monthly.reduce((s, m) => s + m.savings, 0);
  return {
    monthly,
    monthlySavings,
    annualSavings,
    pvMonthlyGenerationKWh: monthlyPvKWh,
    pvSelfConsumedKWh: avg(monthly.map((m) => m.pvSelfConsumedKWh)),
    pvExportedKWh: avg(monthly.map((m) => m.pvExportedKWh)),
    exportCredit: avg(monthly.map((m) => m.exportCredit)),
    remainingGridKWh: avg(monthly.map((m) => m.remainingGridKWh)),
    withPVMonthlyCost: avg(monthly.map((m) => m.withPVCost)),
  };
}

export function pvMonthlyGeneration(pv: PVCompareSource): number {
  if (pv.simulatedMonthlyPVKWh > 0) return pv.simulatedMonthlyPVKWh;
  if (pv.simulatedAnnualPVKWh > 0) return pv.simulatedAnnualPVKWh / 12;
  if (pv.simulatedDailyPVKWh > 0) return pv.simulatedDailyPVKWh * 30;
  // Fallback — 4.5 peak sun hours × 30 days at 85% system efficiency.
  return pv.pvSystemSizeKw * 4.5 * 30 * (pv.systemEfficiency || 0.85);
}

function avg(vs: number[]): number {
  if (vs.length === 0) return 0;
  return vs.reduce((a, b) => a + b, 0) / vs.length;
}

function clampRatio(v: number): number {
  if (!Number.isFinite(v)) return 0;
  if (v <= 0) return 0;
  if (v > 1) return 1;
  return v;
}

export function selfConsumptionRatio(_pv: PVCompareSource, hasBattery: boolean): number {
  // Battery bumps typical self-consumption dramatically.
  return hasBattery ? 0.85 : 0.5;
}

/** Percent-based aggregates. */
export function derivePercentages(
  monthly: MonthlyComparison[],
  pvMonthly: number,
  monthlyKWh: number,
) {
  const selfAvg = avgSafe(monthly.map((m) => m.pvSelfConsumedKWh));
  const exportedAvg = avgSafe(monthly.map((m) => m.pvExportedKWh));
  return {
    gridDependencyReductionPercent: monthlyKWh > 0 ? (selfAvg / monthlyKWh) * 100 : 0,
    selfConsumptionPercent: pvMonthly > 0 ? (selfAvg / pvMonthly) * 100 : 0,
    exportPercent: pvMonthly > 0 ? (exportedAvg / pvMonthly) * 100 : 0,
  };
}

function avgSafe(vs: number[]): number {
  return safeDivide(
    vs.reduce((a, b) => a + b, 0),
    vs.length,
  );
}
