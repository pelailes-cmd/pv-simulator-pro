/**
 * Top-level estimate orchestrator.
 *
 * Pulls all the pure modules together:
 *   project → takeoff → labor → indirect → markup → tax → summary
 *
 * Inputs are the project snapshot, the estimate settings, and optional
 * material/labor resolvers (so the store can inject user price overrides).
 * The output is a fully-populated `EstimateRevision`.
 */
import type {
  CableTakeoff,
  CostItem,
  EstimateRevision,
  EstimateSettings,
  EstimateSummary,
  EstimateWarning,
  LaborItem,
  Project,
  ServiceItem,
  ToolItem,
} from '@/types';
import { runMaterialTakeoff, type MaterialResolver } from './materialTakeoffEngine';
import { runLaborEstimate } from './laborEstimateEngine';
import {
  applyDiscount,
  applyMarkup,
  applyTax,
  indirectCosts,
  isCounted,
  laborSubtotal,
  servicesSubtotal,
  taxableBase,
  toolsSubtotal,
} from './costFormulaEngine';
import { hasBlockingErrors, validateProject } from './validationEngine';
import { findMaterial } from '@/data/materialPriceDatabase';
import { round } from '@/utils/math';
import { makeId } from '@/utils/ids';
import { fingerprintProject } from './fingerprint';
import type { BatteryParams, InverterParams, PvModuleParams } from '@/types';
import { batteryBankCapacityWh, pvArrayTotalW } from './electricalFormulas';

export interface EstimateInputs {
  project: Project;
  settings: EstimateSettings;
  /** Existing manual rows kept across regenerations. */
  manualCostItems?: CostItem[];
  manualLabor?: LaborItem[];
  manualTools?: ToolItem[];
  manualServices?: ServiceItem[];
  /** Status overrides keyed by item code or source-id. Lets the user mark
   *  items "optional"/"excluded" and have those choices survive a refresh. */
  statusOverrides?: Record<string, CostItem['status']>;
  unitCostOverrides?: Record<string, number>;
  materialResolver?: MaterialResolver;
  laborOverrides?: Record<string, Partial<LaborItem>>;
  /** Optional revision label — "Draft", "Revision 1", … */
  label?: string;
}

export function buildEstimate(inputs: EstimateInputs): EstimateRevision {
  const {
    project,
    settings,
    manualCostItems = [],
    manualLabor = [],
    manualTools = [],
    manualServices = [],
    statusOverrides = {},
    unitCostOverrides = {},
    materialResolver,
    laborOverrides = {},
    label = 'Draft',
  } = inputs;

  // ---- Takeoff & manual merge ----
  const takeoff = runMaterialTakeoff(project, settings, materialResolver);
  const autoItems = takeoff.items.map((item) => applyOverrides(item, statusOverrides, unitCostOverrides));
  const cables: CableTakeoff[] = takeoff.cables.map(applyCableOverrides(unitCostOverrides, settings));
  const costItems: CostItem[] = [...autoItems, ...manualCostItems.map((m) => applyOverrides(m, statusOverrides, unitCostOverrides))];

  // ---- Labor ----
  const autoLabor = runLaborEstimate(project, settings).map((item) => applyLaborOverride(item, laborOverrides[item.role]));
  const laborItems: LaborItem[] = [...autoLabor, ...manualLabor];

  // ---- Tools & services baselines ----
  const toolItems: ToolItem[] = [...defaultTools(project, settings), ...manualTools];
  const serviceItems: ServiceItem[] = [...defaultServices(settings), ...manualServices];

  // ---- Subtotals ----
  const materialSubtotal = sum(costItems);
  const labor = laborSubtotal(laborItems);
  const tools = toolsSubtotal(toolItems);
  const consumables = sum(costItems.filter((i) => i.category === 'consumables'));
  const directCost = materialSubtotal + labor + tools;

  // ---- Indirect costs ----
  const indirect = indirectCosts({ directCost, settings });
  const services = servicesSubtotal(serviceItems);

  const subtotalBeforeMarkup = directCost + indirect.total + services;
  const markup = applyMarkup(subtotalBeforeMarkup, settings.markup.markupRate + settings.markup.profitRate);
  const subtotalBeforeDiscount = subtotalBeforeMarkup + markup;
  const discount = applyDiscount(subtotalBeforeDiscount, settings.markup.discountRate);
  const beforeTax = subtotalBeforeDiscount - discount;

  const base = taxableBase(settings, {
    materials: materialSubtotal,
    labor,
    tools,
    indirect: indirect.total + services,
    markup,
  });
  const { tax, grandTotal: taxApplied } = applyTax(
    settings.markup.applyAfterTax ? beforeTax : base,
    settings,
  );
  // When tax is applied after markup but the base is custom-restricted, fold
  // the tax onto the discounted total.
  const grandTotal = settings.tax.mode === 'inclusive' ? beforeTax : beforeTax + tax;

  // ---- Headline electrical totals (for cost-per-W etc.) ----
  const totalPvW = project.nodes
    .filter((n) => n.instance.category === 'pv_module')
    .reduce((s, n) => s + pvArrayTotalW(n.instance.params as PvModuleParams), 0);
  const inverterRatedW = project.nodes
    .filter((n) => n.instance.category === 'inverter')
    .reduce((s, n) => s + ((n.instance.params as InverterParams).ratedAcOutputW || 0), 0);
  const batteryWh = project.nodes
    .filter((n) => n.instance.category === 'battery')
    .reduce((s, n) => s + batteryBankCapacityWh(n.instance.params as BatteryParams), 0);

  // ---- Summary ----
  const summary: EstimateSummary = {
    projectId: project.id,
    projectName: project.name,
    systemType: project.systemType,
    totalPvW: round(totalPvW, 1),
    inverterRatedW,
    batteryWh: round(batteryWh, 1),
    estimateDate: Date.now(),
    currency: settings.currency,
    currencyLabel: settings.currencyLabel,
    taxMode: settings.tax.mode,

    materialSubtotal: round(materialSubtotal, 2),
    laborSubtotal: round(labor, 2),
    toolsSubtotal: round(tools, 2),
    consumablesSubtotal: round(consumables, 2),
    directCost: round(directCost, 2),

    overhead: round(indirect.overhead, 2),
    projectManagement: round(indirect.projectManagement, 2),
    engineering: round(indirect.engineering, 2),
    testing: round(indirect.testing, 2),
    documentation: round(indirect.documentation, 2),
    safety: round(indirect.safety, 2),
    mobilization: round(indirect.mobilization, 2),
    demobilization: round(indirect.demobilization, 2),
    delivery: round(indirect.delivery, 2),
    permits: round(indirect.permits, 2),
    miscAllowance: round(indirect.miscAllowance, 2),
    contingency: round(indirect.contingency, 2),
    indirectCost: round(indirect.total + services, 2),

    subtotalBeforeMarkup: round(subtotalBeforeMarkup, 2),
    markup: round(markup, 2),
    subtotalBeforeDiscount: round(subtotalBeforeDiscount, 2),
    discount: round(discount, 2),
    taxableSubtotal: round(beforeTax, 2),
    tax: round(tax, 2),
    grandTotal: round(grandTotal, 2),

    costPerWatt: totalPvW > 0 ? round(grandTotal / totalPvW, 2) : 0,
    costPerKw: totalPvW > 0 ? round((grandTotal / totalPvW) * 1000, 2) : 0,

    customerSummary: buildCustomerCostSummary(project, settings, totalPvW, grandTotal, batteryWh),
  };

  // ---- Warnings ----
  const warnings = buildWarnings(project, costItems, laborItems, settings);

  return {
    id: makeId('rev'),
    label,
    createdAt: Date.now(),
    costItems,
    laborItems,
    toolItems,
    serviceItems,
    cableTakeoffs: cables,
    settings,
    summary,
    warnings,
    workspaceFingerprint: fingerprintProject(project),
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function sum(items: CostItem[]): number {
  return items.filter(isCounted).reduce((s, i) => s + i.quantity * i.unitCost, 0);
}

function applyOverrides(
  item: CostItem,
  statusOverrides: Record<string, CostItem['status']>,
  unitCostOverrides: Record<string, number>,
): CostItem {
  const key = item.materialId ?? item.itemCode ?? item.id;
  const next: CostItem = { ...item };
  if (statusOverrides[key]) next.status = statusOverrides[key]!;
  if (unitCostOverrides[key] !== undefined) next.unitCost = unitCostOverrides[key]!;
  next.amount = next.quantity * next.unitCost;
  return next;
}

function applyCableOverrides(
  unitCostOverrides: Record<string, number>,
  settings: EstimateSettings,
): (c: CableTakeoff) => CableTakeoff {
  return (c) => {
    const key = `cable:${c.connectionId}`;
    const unitCost = unitCostOverrides[key] ?? c.unitCost;
    const length =
      c.manualLengthM !== undefined
        ? c.manualLengthM * (1 + (c.wasteFactor ?? settings.cableWasteFactor))
        : c.totalLengthM;
    return { ...c, unitCost, totalLengthM: length, totalCost: unitCost * length };
  };
}

function applyLaborOverride(item: LaborItem, override?: Partial<LaborItem>): LaborItem {
  if (!override) return item;
  const merged = { ...item, ...override };
  merged.amount = merged.workers * merged.dailyRate * merged.workingDays * Math.max(0.5, merged.siteDifficultyFactor);
  merged.manualOverride = true;
  merged.autoGenerated = false;
  return merged;
}

function defaultTools(project: Project, settings: EstimateSettings): ToolItem[] {
  const days = Math.max(2, Math.ceil(project.nodes.length / 4));
  const general = findMaterial('mat_tool_general');
  if (!general) return [];
  return [
    {
      id: makeId('tool'),
      name: general.name,
      quantity: 1,
      rate: general.defaultUnitCost,
      duration: days,
      unit: general.unit,
      amount: general.defaultUnitCost * days,
      remarks: `Auto-estimated. Allowance × ${settings.toolsAllowanceRate * 100}%.`,
    },
  ];
}

function defaultServices(settings: EstimateSettings): ServiceItem[] {
  return [
    { id: makeId('svc'), name: 'Mobilization', amount: settings.mobilizationCost },
    { id: makeId('svc'), name: 'Demobilization', amount: settings.demobilizationCost },
    { id: makeId('svc'), name: 'Delivery / hauling', amount: settings.deliveryCost },
    { id: makeId('svc'), name: 'Permit processing', amount: settings.permitAllowance },
  ];
}

function buildWarnings(
  project: Project,
  items: CostItem[],
  labor: LaborItem[],
  settings: EstimateSettings,
): EstimateWarning[] {
  const out: EstimateWarning[] = [];
  const issues = validateProject(project);
  if (hasBlockingErrors(issues)) {
    out.push({
      id: makeId('warn'),
      severity: 'error',
      code: 'WORKSPACE_HAS_ERRORS',
      message: 'The workspace still has validation errors.',
      hint: 'Resolve the issues in the Validation panel before quoting.',
    });
  }
  if (items.some((i) => i.unitCost <= 0 && i.status !== 'owner_supplied')) {
    out.push({
      id: makeId('warn'),
      severity: 'warning',
      code: 'ZERO_UNIT_COST',
      message: 'Some materials have a unit cost of zero.',
      hint: 'Open Cost Settings or edit the row inline before sending the quote.',
    });
  }
  if (project.nodes.length === 0) {
    out.push({
      id: makeId('warn'),
      severity: 'error',
      code: 'EMPTY_WORKSPACE',
      message: 'No equipment placed on the workspace.',
      hint: 'Add equipment before generating an estimate.',
    });
  }
  if (project.connections.length === 0 && project.nodes.length > 0) {
    out.push({
      id: makeId('warn'),
      severity: 'warning',
      code: 'NO_CONNECTIONS',
      message: 'Workspace has no connections — cable quantities will be zero.',
    });
  }
  if (labor.some((l) => l.dailyRate <= 0)) {
    out.push({
      id: makeId('warn'),
      severity: 'warning',
      code: 'ZERO_LABOR_RATE',
      message: 'Some labor rows have a zero daily rate.',
      hint: 'Edit the rate in the Manpower screen.',
    });
  }
  if (settings.tax.mode !== 'non_taxable' && settings.tax.rate <= 0) {
    out.push({
      id: makeId('warn'),
      severity: 'info',
      code: 'TAX_DISABLED',
      message: `Tax mode is "${settings.tax.mode}" but the rate is 0%.`,
      hint: 'Set a tax rate in Cost Settings if applicable.',
    });
  }
  out.push({
    id: makeId('warn'),
    severity: 'info',
    code: 'CABLE_LENGTH_ESTIMATE',
    message: 'Cable lengths generated from workspace are estimates only.',
    hint: 'Verify actual site measurements before final quotation.',
  });
  return out;
}

function buildCustomerCostSummary(
  project: Project,
  settings: EstimateSettings,
  totalPvW: number,
  grandTotal: number,
  batteryWh: number,
): string {
  const kw = round(totalPvW / 1000, 2);
  const cur = settings.currencyLabel;
  const total = round(grandTotal, 0).toLocaleString();
  const perW = totalPvW > 0 ? round(grandTotal / totalPvW, 2) : 0;
  const battery = batteryWh > 0 ? ` with ${round(batteryWh / 1000, 2)} kWh of battery storage` : '';
  return `Preliminary budget for ${project.name}: ${kw} kW solar system${battery}. Estimated investment: ${cur} ${total} (~${cur} ${perW} per watt). Final pricing depends on site verification.`;
}
