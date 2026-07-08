import type { EstimateSettings } from '@/types';

/**
 * Default estimate settings. All values are SAMPLE/placeholder figures —
 * intended to be edited by the user/installer for the local market. They are
 * structured so the UI can present sensible defaults without forcing the
 * user to configure every knob before generating a draft estimate.
 *
 * NOTE: Currency defaults to PHP per the spec, but the label is purely
 * cosmetic — the engine does no currency conversion.
 */
export const DEFAULT_ESTIMATE_SETTINGS: EstimateSettings = {
  currency: 'PHP',
  currencyLabel: '₱',
  tax: {
    mode: 'exclusive',
    name: 'VAT',
    rate: 0.12, // 12 %
    base: 'all',
  },
  markup: {
    markupRate: 0.15,
    profitRate: 0.05,
    overheadRate: 0.08,
    contingencyRate: 0.05,
    discountRate: 0,
    applyAfterTax: false,
    showSeparately: true,
  },

  projectManagementRate: 0.04,
  engineeringRate: 0.03,
  testingCommissioningRate: 0.02,
  documentationRate: 0.01,
  safetyRate: 0.01,
  toolsAllowanceRate: 0.02,
  miscAllowanceRate: 0.02,

  mobilizationCost: 5000,
  demobilizationCost: 3000,
  deliveryCost: 4000,
  permitAllowance: 5000,

  gridScaleMetersPerCell: 0.05, // 20 px = 1 m → 1 px = 0.05 m
  cableWasteFactor: 0.1,
  mountingHardwareWasteFactor: 0.05,
  consumablesAllowanceRate: 0.03,

  laborProductivityFactor: 1.0,
  siteDifficultyFactor: 1.0,
  workingHoursPerDay: 8,
  defaultCrewSize: 4,

  validityDays: 30,
  notes: 'Preliminary estimate — verify with site inspection and supplier quotations.',
};

export const ESTIMATE_DISCLAIMERS: string[] = [
  'This estimate is for preliminary budgeting only.',
  'Final quotation must be verified based on actual site inspection, supplier quotation, and approved design.',
  'Cable lengths and consumables are estimated unless manually verified.',
  'Tax, markup, and labor rates are user-configurable.',
];
