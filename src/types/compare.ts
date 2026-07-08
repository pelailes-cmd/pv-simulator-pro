/**
 * Compare-feature types.
 *
 * Three top-level shapes:
 *   - CompareInput: customer-supplied grid usage + tariff data.
 *   - PVCompareSource: what we pull out of the current simulation for
 *     comparison — kept small and read-only.
 *   - CompareResult: engine output rendered by every screen.
 */

import type { Money, Percent } from './cost';

export type CompareMode = 'simple' | 'advanced';
/** Customer's grid connection classification — distinct from the electrical
 *  `ConnectionType` in project.ts. */
export type CustomerConnectionType = 'residential' | 'commercial' | 'industrial' | 'custom';

// ---------- Customer input ----------

export interface CompareInput {
  customerName: string;
  projectLocation: string;
  mode: CompareMode;

  // Simple mode
  monthlyBill?: Money;
  monthlyKWh?: number;
  electricityRate: Money;
  currency: string;
  connectionType: CustomerConnectionType;
  billingMonths: number;
  annualEscalationPercent: Percent;

  // Fixed / additional charges
  fixedMonthlyCharge: Money;
  demandCharge: Money;
  otherCharges: Money;
  taxIncluded: boolean;

  // Time-of-use
  timeOfUseEnabled: boolean;
  peakRate: Money;
  offPeakRate: Money;
  shoulderRate: Money;
  peakUsagePercent: Percent;
  offPeakUsagePercent: Percent;
  shoulderUsagePercent: Percent;

  // Advanced mode
  monthlyKWhHistory: number[]; // 12 entries when advanced
  monthlyBillHistory: number[]; // 12 entries when advanced

  // Grid interaction
  exportAllowed: boolean;
  exportRate: Money;

  // Analysis
  analysisYears: number;
  discountRate: Percent;

  // Financing
  financingEnabled: boolean;
  loanAmount: Money;
  interestRate: Percent;
  loanTermYears: number;
  monthlyLoanPayment: Money;

  notes?: string;
}

// ---------- PV project snapshot ----------

export interface PVCompareSource {
  projectId: string;
  systemType: string;
  pvSystemSizeKw: number;
  simulatedDailyPVKWh: number;
  simulatedMonthlyPVKWh: number;
  simulatedAnnualPVKWh: number;
  usablePVKWh: number;
  exportedPVKWh: number;
  batteryCapacityKWh: number;
  usableBatteryKWh: number;
  hasBattery: boolean;
  systemEfficiency: Percent;
  simulationAssumptions: Record<string, unknown>;
  /** Grand total from the estimate module if a revision exists. */
  estimateGrandTotal?: Money;
  maintenanceCostPercent: Percent;
  degradationPercent: Percent;
}

// ---------- Editable assumptions ----------

export interface CompareAssumptions {
  electricityRate: Money;
  exportRate: Money;
  annualEscalationPercent: Percent;
  pvDegradationPercent: Percent;
  maintenanceCostPercent: Percent;
  analysisYears: number;
  selfConsumptionRatio: Percent; // 0..1
  exportRatio: Percent; // 0..1
  systemCost: Money;
  fixedMonthlyCharge: Money;
  demandCharge: Money;
  taxIncluded: boolean;
  discountRate: Percent;
  inverterEfficiency: Percent;
  batteryEfficiency: Percent;
  co2EmissionFactor: number; // kg CO2 / kWh
}

// ---------- Per-month breakdown ----------

export interface MonthlyComparison {
  month: number; // 1..12
  gridOnlyKWh: number;
  gridOnlyCost: Money;
  pvGenerationKWh: number;
  pvSelfConsumedKWh: number;
  pvExportedKWh: number;
  exportCredit: Money;
  remainingGridKWh: number;
  withPVCost: Money;
  savings: Money;
}

// ---------- Result ----------

export type Recommendation =
  | 'excellent'
  | 'good'
  | 'moderate'
  | 'low'
  | 'needs_review';

export interface CompareWarning {
  code: string;
  message: string;
  severity: 'info' | 'warning' | 'error';
}

export interface CompareResult {
  gridOnlyMonthlyCost: Money;
  gridOnlyAnnualCost: Money;
  gridOnlyMonthlyKWh: number;

  withPVMonthlyGridKWh: number;
  withPVMonthlyGridCost: Money;

  pvMonthlyGenerationKWh: number;
  pvSelfConsumedKWh: number;
  pvExportedKWh: number;
  exportCredit: Money;

  monthlySavings: Money;
  annualSavings: Money;

  gridDependencyReductionPercent: Percent;
  selfConsumptionPercent: Percent;
  exportPercent: Percent;

  paybackYears: number;
  netPaybackYears: number;
  roiPercent: Percent;
  totalSavingsOverAnalysisPeriod: Money;
  netSavingsAfterMaintenance: Money;

  cumulativeSavingsByYear: Array<{ year: number; annualSavings: Money; cumulative: Money; escalation: number; degradation: number }>;
  monthlyComparison: MonthlyComparison[];

  recommendation: Recommendation;
  recommendationText: string;
  warnings: CompareWarning[];
}

// ---------- Export payload ----------

export interface CompareExportData {
  version: 1;
  generatedAt: number;
  customer: {
    name: string;
    location: string;
  };
  project: {
    id: string;
    systemType: string;
  };
  input: CompareInput;
  assumptions: CompareAssumptions;
  pv: PVCompareSource;
  result: CompareResult;
  disclaimers: string[];
}
