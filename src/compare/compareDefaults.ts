import type { CompareAssumptions, CompareInput } from '@/types';

/**
 * Placeholder defaults for the Compare feature. Everything is user-editable
 * on the Setup screen or the Compare Settings sheet.
 *
 * Numbers roughly reflect Philippines residential context (the app defaults
 * to PHP) but the customer is expected to override them from an actual bill.
 */

export const DEFAULT_COMPARE_INPUT: CompareInput = {
  customerName: '',
  projectLocation: '',
  mode: 'simple',
  monthlyBill: 5000,
  monthlyKWh: 350,
  electricityRate: 12,
  currency: '₱',
  connectionType: 'residential',
  billingMonths: 12,
  annualEscalationPercent: 5,
  fixedMonthlyCharge: 0,
  demandCharge: 0,
  otherCharges: 0,
  taxIncluded: true,

  timeOfUseEnabled: false,
  peakRate: 14,
  offPeakRate: 9,
  shoulderRate: 12,
  peakUsagePercent: 30,
  offPeakUsagePercent: 40,
  shoulderUsagePercent: 30,

  monthlyKWhHistory: Array.from({ length: 12 }, () => 350),
  monthlyBillHistory: Array.from({ length: 12 }, () => 5000),

  exportAllowed: false,
  exportRate: 4,

  analysisYears: 15,
  discountRate: 6,

  financingEnabled: false,
  loanAmount: 0,
  interestRate: 8,
  loanTermYears: 5,
  monthlyLoanPayment: 0,

  notes: '',
};

export const DEFAULT_COMPARE_ASSUMPTIONS: CompareAssumptions = {
  electricityRate: 12,
  exportRate: 4,
  annualEscalationPercent: 5,
  pvDegradationPercent: 0.5,
  maintenanceCostPercent: 1.0,
  analysisYears: 15,
  selfConsumptionRatio: 0.7,
  exportRatio: 0.3,
  systemCost: 0,
  fixedMonthlyCharge: 0,
  demandCharge: 0,
  taxIncluded: true,
  discountRate: 6,
  inverterEfficiency: 0.96,
  batteryEfficiency: 0.9,
  co2EmissionFactor: 0.7, // kg CO2 / kWh, generic grid mix
};

export const COMPARE_DISCLAIMERS: string[] = [
  'Actual savings depend on real electricity usage, weather, tariff changes, installation quality, and utility rules.',
  'Cable, self-consumption ratio, and export ratio are estimates unless verified from a real installation.',
  'Electricity escalation and PV degradation are modelled at flat annual rates.',
];
