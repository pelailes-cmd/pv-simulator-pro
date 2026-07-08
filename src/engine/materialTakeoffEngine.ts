/**
 * Material takeoff engine.
 *
 * Walks a `Project` snapshot and produces `CostItem[]` covering:
 *  - major equipment (one item per workspace node)
 *  - cables (one item per connection, plus rolled-up consumables)
 *  - mounting (rails, clamps) derived from panel quantities
 *  - grounding (rod, busbar, clamp) per system
 *  - protection enclosure (one per system if any protection devices exist)
 *  - consumables (flat allowance derived from material subtotal)
 *
 * Every produced CostItem records its `sourceNodeId` / `sourceConnectionId`
 * so the UI can highlight which workspace item drives which cost row.
 */
import type {
  BatteryParams,
  CableTakeoff,
  Connection,
  CostItem,
  EquipmentInstance,
  EstimateSettings,
  MaterialDatabaseItem,
  PvModuleParams,
  Project,
} from '@/types';
import { CONNECTION_TYPE_TO_CABLE, NODE_TO_MATERIAL } from '@/data/takeoffRules';
import { findMaterial } from '@/data/materialPriceDatabase';
import { effectiveModuleCount } from './electricalFormulas';
import { makeId } from '@/utils/ids';
import { distance } from '@/utils/grid';
import { pinPosition } from '@/utils/geometry';

interface TakeoffOutput {
  items: CostItem[];
  cables: CableTakeoff[];
}

export interface MaterialResolver {
  /**
   * Resolve a material lookup. Defaults to the shipped DB, but the store can
   * inject its own resolver so user price overrides apply automatically.
   */
  find(id: string): MaterialDatabaseItem | undefined;
}

const DEFAULT_RESOLVER: MaterialResolver = { find: findMaterial };

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export function runMaterialTakeoff(
  project: Project,
  settings: EstimateSettings,
  resolver: MaterialResolver = DEFAULT_RESOLVER,
): TakeoffOutput {
  const items: CostItem[] = [];

  items.push(...takeoffEquipmentNodes(project, resolver));

  const cableResult = takeoffCables(project, settings, resolver);
  items.push(...cableResult.items);

  items.push(...takeoffMounting(project, settings, resolver));
  items.push(...takeoffGrounding(project, settings, resolver));
  items.push(...takeoffProtectionEnclosure(project, resolver));
  items.push(...takeoffConsumablesAllowance(items, settings, resolver));

  return { items, cables: cableResult.cables };
}

// ---------------------------------------------------------------------------
// Nodes → items
// ---------------------------------------------------------------------------

function takeoffEquipmentNodes(project: Project, resolver: MaterialResolver): CostItem[] {
  const out: CostItem[] = [];
  for (const node of project.nodes) {
    const inst = node.instance;
    const match = NODE_TO_MATERIAL.find((m) => m.definitionId === inst.definitionId);
    if (!match) continue;
    const material = resolver.find(match.materialId);
    if (!material) continue;
    const qty = quantityForNode(inst);
    out.push(makeCostItem({
      source: 'node',
      sourceNodeId: inst.id,
      material,
      description: inst.name,
      quantity: qty,
      remarks: match.remarks,
    }));
  }
  return out;
}

function quantityForNode(inst: EquipmentInstance): number {
  if (inst.category === 'pv_module') {
    return effectiveModuleCount(inst.params as PvModuleParams);
  }
  if (inst.category === 'battery') {
    const p = inst.params as BatteryParams;
    return Math.max(1, p.quantity || Math.max(1, p.seriesCount) * Math.max(1, p.parallelCount));
  }
  return 1;
}

// ---------------------------------------------------------------------------
// Connections → cables
// ---------------------------------------------------------------------------

function takeoffCables(
  project: Project,
  settings: EstimateSettings,
  resolver: MaterialResolver,
): { items: CostItem[]; cables: CableTakeoff[] } {
  const items: CostItem[] = [];
  const cables: CableTakeoff[] = [];

  for (const c of project.connections) {
    const length = estimateConnectionLength(c, project, settings);
    const materialId = CONNECTION_TYPE_TO_CABLE[c.connectionType];
    const material = materialId ? resolver.find(materialId) : undefined;
    if (!material) continue;

    const waste = material.wasteFactor ?? settings.cableWasteFactor;
    const totalLength = length * (1 + waste);
    const unitCost = material.defaultUnitCost;

    cables.push({
      connectionId: c.id,
      cableType: material.name,
      cableSizeMm2: parseCableSize(material.specification ?? material.name),
      numberOfRuns: 1,
      autoLengthM: length,
      wasteFactor: waste,
      totalLengthM: totalLength,
      unitCost,
      totalCost: totalLength * unitCost,
    });

    items.push(makeCostItem({
      source: 'connection',
      sourceConnectionId: c.id,
      material,
      description: `${material.name} — ${describeConnection(project, c)}`,
      quantity: round1(totalLength),
      remarks: `Auto-length ${length.toFixed(1)} m + ${(waste * 100).toFixed(0)}% waste. Verify with site survey.`,
    }));
  }

  // Cable lugs and glands derived from connection endpoints.
  const lugs = resolver.find('mat_cable_lug');
  if (lugs && project.connections.length > 0) {
    items.push(makeCostItem({
      source: 'allowance',
      material: lugs,
      description: 'Cable lugs (terminations)',
      quantity: project.connections.length * 2, // two ends per wire
      remarks: 'Auto-derived from connection endpoints.',
    }));
  }
  const glands = resolver.find('mat_cable_gland');
  if (glands && project.nodes.length > 0) {
    items.push(makeCostItem({
      source: 'allowance',
      material: glands,
      description: 'Cable glands',
      quantity: Math.max(2, project.nodes.length),
      remarks: 'Auto-derived from equipment with cable entries.',
    }));
  }

  return { items, cables };
}

function estimateConnectionLength(
  conn: Connection,
  project: Project,
  settings: EstimateSettings,
): number {
  const from = project.nodes.find((n) => n.instance.id === conn.fromNodeId)?.instance;
  const to = project.nodes.find((n) => n.instance.id === conn.toNodeId)?.instance;
  if (!from || !to) return 1;
  const a = pinPosition(from, conn.fromPinId);
  const b = pinPosition(to, conn.toPinId);
  if (!a || !b) return 1;
  const px = distance(a.x, a.y, b.x, b.y);
  const meters = px * settings.gridScaleMetersPerCell;
  // Add a small flat vertical-routing allowance, minimum 1 m so trivial drops
  // don't price at 0.
  return Math.max(1, meters + 0.5);
}

function describeConnection(project: Project, c: Connection): string {
  const from = project.nodes.find((n) => n.instance.id === c.fromNodeId)?.instance.name ?? '—';
  const to = project.nodes.find((n) => n.instance.id === c.toNodeId)?.instance.name ?? '—';
  return `${from} → ${to}`;
}

function parseCableSize(spec: string): number {
  const m = /(\d+(?:\.\d+)?)\s*mm/i.exec(spec);
  return m ? Number(m[1]) : 0;
}

// ---------------------------------------------------------------------------
// Mounting / grounding / consumables
// ---------------------------------------------------------------------------

function takeoffMounting(
  project: Project,
  settings: EstimateSettings,
  resolver: MaterialResolver,
): CostItem[] {
  const out: CostItem[] = [];
  const totalPanels = project.nodes.reduce((sum, n) => {
    if (n.instance.category !== 'pv_module') return sum;
    return sum + effectiveModuleCount(n.instance.params as PvModuleParams);
  }, 0);
  if (totalPanels === 0) return out;

  // Heuristics (placeholder rules — installer can override per row):
  //  - rails:       ~2 m per panel pair, rounded up
  //  - mid clamps:  2 × (panels − 1) per row, assume 1 row per 6 panels
  //  - end clamps:  4 × rows
  //  - rail splice: 1 per 6 panels
  //  - L-feet:      ~4 per panel pair
  const waste = 1 + settings.mountingHardwareWasteFactor;
  const rows = Math.max(1, Math.ceil(totalPanels / 6));
  const railsM = Math.ceil(totalPanels * 2 * waste);
  const midClamps = Math.max(0, Math.round(2 * (totalPanels - rows) * waste));
  const endClamps = Math.round(4 * rows * waste);
  const splices = Math.ceil((totalPanels / 6) * waste);
  const lFeet = Math.round(totalPanels * 2 * waste);

  pushIfFound(out, resolver, 'mat_rail', railsM, 'Mounting rails (estimated)');
  pushIfFound(out, resolver, 'mat_mid_clamp', midClamps, 'Mid clamps');
  pushIfFound(out, resolver, 'mat_end_clamp', endClamps, 'End clamps');
  pushIfFound(out, resolver, 'mat_rail_splice', splices, 'Rail splices');
  pushIfFound(out, resolver, 'mat_l_foot', lFeet, 'L-feet / roof hooks');
  pushIfFound(out, resolver, 'mat_screws_bolts', 1, 'Mounting fasteners allowance');
  return out;
}

function takeoffGrounding(
  project: Project,
  _settings: EstimateSettings,
  resolver: MaterialResolver,
): CostItem[] {
  const out: CostItem[] = [];
  // 1 grounding rod for residential; scale with system inverter count.
  const inverters = project.nodes.filter((n) => n.instance.category === 'inverter').length;
  const rods = Math.max(1, inverters);
  pushIfFound(out, resolver, 'mat_ground_rod', rods, 'Ground rods (one per inverter, minimum 1)');
  pushIfFound(out, resolver, 'mat_ground_clamp', rods * 2, 'Ground clamps');
  pushIfFound(out, resolver, 'mat_busbar', 1, 'Grounding busbar');
  pushIfFound(out, resolver, 'mat_bonding_jumper', Math.max(2, project.nodes.length), 'Bonding jumpers');
  return out;
}

function takeoffProtectionEnclosure(project: Project, resolver: MaterialResolver): CostItem[] {
  const out: CostItem[] = [];
  const protection = project.nodes.filter((n) => n.instance.category === 'protection');
  if (protection.length === 0) return out;
  pushIfFound(out, resolver, 'mat_prot_enclosure', 1, 'Protection enclosure / panel');
  return out;
}

function takeoffConsumablesAllowance(
  existing: CostItem[],
  settings: EstimateSettings,
  resolver: MaterialResolver,
): CostItem[] {
  const out: CostItem[] = [];
  const subtotal = existing.reduce((s, i) => s + i.quantity * i.unitCost, 0);
  const allowance = subtotal * settings.consumablesAllowanceRate;
  const misc = resolver.find('mat_misc_consumables');
  if (misc && allowance > 0) {
    out.push({
      id: makeId('cost'),
      source: 'allowance',
      materialId: misc.id,
      category: 'consumables',
      itemCode: misc.itemCode,
      description: 'Consumables allowance (tape, ties, labels, sealant, etc.)',
      specification: misc.specification,
      unit: 'lot',
      quantity: 1,
      unitCost: round2(allowance),
      amount: round2(allowance),
      taxApplicable: misc.taxable,
      markupApplicable: true,
      status: 'auto_generated',
      remarks: `${(settings.consumablesAllowanceRate * 100).toFixed(1)}% of material subtotal`,
    });
  }
  pushIfFound(out, resolver, 'mat_electrical_tape', 4, 'Electrical tape — site allowance');
  pushIfFound(out, resolver, 'mat_label_set', 1, 'Equipment / wire labels');
  pushIfFound(out, resolver, 'mat_cable_tie', 2, 'Cable ties (per 100 pack)');
  return out;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function pushIfFound(
  out: CostItem[],
  resolver: MaterialResolver,
  materialId: string,
  quantity: number,
  description: string,
  remarks?: string,
): void {
  if (quantity <= 0) return;
  const material = resolver.find(materialId);
  if (!material) return;
  out.push(makeCostItem({ source: 'allowance', material, description, quantity, remarks }));
}

function makeCostItem({
  source,
  sourceNodeId,
  sourceConnectionId,
  material,
  description,
  quantity,
  remarks,
}: {
  source: CostItem['source'];
  sourceNodeId?: string;
  sourceConnectionId?: string;
  material: MaterialDatabaseItem;
  description: string;
  quantity: number;
  remarks?: string;
}): CostItem {
  const amount = round2(quantity * material.defaultUnitCost);
  return {
    id: makeId('cost'),
    source,
    sourceNodeId,
    sourceConnectionId,
    materialId: material.id,
    category: material.category,
    itemCode: material.itemCode,
    description,
    specification: material.specification,
    unit: material.unit,
    quantity,
    unitCost: material.defaultUnitCost,
    amount,
    taxApplicable: material.taxable,
    markupApplicable: true,
    status: 'auto_generated',
    remarks,
  };
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}
function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

