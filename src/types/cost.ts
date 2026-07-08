/**
 * Cost domain primitives. Money values are plain numbers in the project's
 * configured currency — no Decimal libraries, no per-cent math. If you need
 * higher precision later, swap the `money` alias for a bigint-backed type
 * and the rest of the engine compiles unchanged.
 */

export type Money = number;
export type Percent = number; // 0..1

export type Currency = 'PHP' | 'USD' | 'EUR' | 'CUSTOM';
export type TaxMode = 'inclusive' | 'exclusive' | 'non_taxable';
export type TaxBase = 'materials' | 'labor' | 'equipment' | 'all' | 'custom';

export type CostCategory =
  | 'pv_equipment'
  | 'inverter_ups'
  | 'battery'
  | 'protection'
  | 'cable'
  | 'conduit'
  | 'mounting'
  | 'grounding'
  | 'consumables'
  | 'labor'
  | 'tools'
  | 'services'
  | 'permits'
  | 'miscellaneous';

export const COST_CATEGORY_LABELS: Record<CostCategory, string> = {
  pv_equipment: 'PV Equipment',
  inverter_ups: 'Inverter / UPS',
  battery: 'Battery',
  protection: 'Protection',
  cable: 'Cable',
  conduit: 'Conduit & Trays',
  mounting: 'Mounting',
  grounding: 'Grounding',
  consumables: 'Consumables',
  labor: 'Labor',
  tools: 'Tools & Equipment',
  services: 'Services',
  permits: 'Permits',
  miscellaneous: 'Miscellaneous',
};

export type CostItemStatus =
  | 'included'
  | 'optional'
  | 'excluded'
  | 'owner_supplied'
  | 'needs_verification'
  | 'auto_generated'
  | 'manually_added';

/** Origin of a cost-item: which workspace primitive produced it. */
export type CostItemSource =
  | 'node'
  | 'connection'
  | 'system'
  | 'allowance'
  | 'manual';

export interface TaxSettings {
  mode: TaxMode;
  name: string; // "VAT", "GST", etc.
  rate: Percent; // 0..1 — 0.12 = 12 %
  base: TaxBase;
}

export interface MarkupSettings {
  markupRate: Percent;
  profitRate: Percent;
  overheadRate: Percent;
  contingencyRate: Percent;
  discountRate: Percent;
  /** When applyAfterTax = true: tax is computed on (subtotal + markup). */
  applyAfterTax: boolean;
  showSeparately: boolean;
}
