/**
 * Pure cost-math formulas.
 *
 * No project state, no estimate-engine state, no React. Anything in this file
 * is safe to import from a test or another engine module.
 */
import type {
  CostItem,
  EstimateSettings,
  LaborItem,
  Money,
  Percent,
  ServiceItem,
  ToolItem,
} from '@/types';
import { round } from '@/utils/math';
import { MATERIAL_CATEGORIES } from '@/data/takeoffRules';

// ---------- Aggregations ----------

export function sumIncluded(items: CostItem[]): Money {
  return items
    .filter((i) => i.status === 'included' || i.status === 'auto_generated' || i.status === 'manually_added')
    .reduce((s, i) => s + i.quantity * i.unitCost, 0);
}

export function sumByCategoryPredicate(
  items: CostItem[],
  predicate: (i: CostItem) => boolean,
): Money {
  return items
    .filter((i) => isCounted(i) && predicate(i))
    .reduce((s, i) => s + i.quantity * i.unitCost, 0);
}

export function isCounted(i: CostItem): boolean {
  // Optional, excluded and owner-supplied items don't contribute to subtotals.
  return i.status === 'included' || i.status === 'auto_generated' || i.status === 'manually_added';
}

export function laborSubtotal(items: LaborItem[]): Money {
  return items.reduce((s, i) => s + i.amount, 0);
}

export function toolsSubtotal(items: ToolItem[]): Money {
  return items.reduce((s, i) => s + i.amount, 0);
}

export function servicesSubtotal(items: ServiceItem[]): Money {
  return items.reduce((s, i) => s + i.amount, 0);
}

// ---------- Indirect costs ----------

export interface IndirectInputs {
  directCost: Money;
  settings: EstimateSettings;
}

export interface IndirectBreakdown {
  overhead: Money;
  projectManagement: Money;
  engineering: Money;
  testing: Money;
  documentation: Money;
  safety: Money;
  miscAllowance: Money;
  mobilization: Money;
  demobilization: Money;
  delivery: Money;
  permits: Money;
  contingency: Money;
  total: Money;
}

export function indirectCosts({ directCost, settings }: IndirectInputs): IndirectBreakdown {
  const { markup } = settings;
  const overhead = directCost * markup.overheadRate;
  const projectManagement = directCost * settings.projectManagementRate;
  const engineering = directCost * settings.engineeringRate;
  const testing = directCost * settings.testingCommissioningRate;
  const documentation = directCost * settings.documentationRate;
  const safety = directCost * settings.safetyRate;
  const miscAllowance = directCost * settings.miscAllowanceRate;
  const mobilization = settings.mobilizationCost;
  const demobilization = settings.demobilizationCost;
  const delivery = settings.deliveryCost;
  const permits = settings.permitAllowance;
  const contingency = directCost * markup.contingencyRate;
  const total =
    overhead +
    projectManagement +
    engineering +
    testing +
    documentation +
    safety +
    miscAllowance +
    mobilization +
    demobilization +
    delivery +
    permits +
    contingency;
  return {
    overhead,
    projectManagement,
    engineering,
    testing,
    documentation,
    safety,
    miscAllowance,
    mobilization,
    demobilization,
    delivery,
    permits,
    contingency,
    total,
  };
}

// ---------- Markup / discount / tax ----------

export function applyMarkup(subtotal: Money, rate: Percent): Money {
  return subtotal * rate;
}

export function applyDiscount(subtotal: Money, rate: Percent): Money {
  return subtotal * rate;
}

/**
 * Compute tax for either an exclusive or inclusive base.
 *
 *  - exclusive: tax = base × rate, grandTotal = base + tax
 *  - inclusive: tax is embedded in the base. tax = base − base / (1 + rate)
 *  - non_taxable: tax is zero.
 */
export function applyTax(taxableSubtotal: Money, settings: EstimateSettings): { tax: Money; grandTotal: Money } {
  const { tax } = settings;
  if (tax.mode === 'non_taxable') {
    return { tax: 0, grandTotal: taxableSubtotal };
  }
  if (tax.mode === 'inclusive') {
    const taxAmount = taxableSubtotal - taxableSubtotal / (1 + tax.rate);
    return { tax: taxAmount, grandTotal: taxableSubtotal };
  }
  const taxAmount = taxableSubtotal * tax.rate;
  return { tax: taxAmount, grandTotal: taxableSubtotal + taxAmount };
}

/** Decide which slice of the subtotals tax applies to. */
export function taxableBase(
  settings: EstimateSettings,
  parts: { materials: Money; labor: Money; tools: Money; indirect: Money; markup: Money },
): Money {
  const total = parts.materials + parts.labor + parts.tools + parts.indirect + parts.markup;
  switch (settings.tax.base) {
    case 'materials':
      return parts.materials;
    case 'labor':
      return parts.labor;
    case 'equipment':
      return parts.materials + parts.tools;
    case 'all':
      return total;
    case 'custom':
      // Fallback: same as "all" until a custom selector ships.
      return total;
  }
}

// ---------- Convenience ----------

export function isMaterialCategory(category: CostItem['category']): boolean {
  return (MATERIAL_CATEGORIES as readonly string[]).includes(category);
}

export function pct(value: Money, total: Money): Percent {
  if (!total) return 0;
  return round((value / total) * 100, 1);
}
