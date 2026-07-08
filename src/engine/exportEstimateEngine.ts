import type {
  BOMItem,
  BOQItem,
  EstimateExportData,
  EstimateRevision,
  Project,
} from '@/types';
import { ESTIMATE_DISCLAIMERS } from '@/data/estimateDefaults';
import { COST_CATEGORY_LABELS } from '@/types';

/**
 * Turn an `EstimateRevision` into export-friendly shapes.
 *
 * `buildExportData` returns a single JSON payload ready to drop into a PDF
 * generator, a spreadsheet exporter, or a backend submission. The CSV helpers
 * are deliberately string-based so they work without a third-party CSV lib.
 *
 * Native export (PDF / XLSX) is left as a thin TODO that lives in the
 * Export Preview screen — the data is already shaped for it.
 */
export function toBOM(revision: EstimateRevision): BOMItem[] {
  return revision.costItems
    .filter((i) => i.status !== 'excluded')
    .map((i) => ({
      id: i.id,
      itemCode: i.itemCode,
      description: i.description,
      category: i.category,
      specification: i.specification,
      unit: i.unit,
      quantity: i.quantity,
      remarks: i.remarks,
      status: i.status,
    }));
}

export function toBOQ(revision: EstimateRevision): BOQItem[] {
  // Group by category; itemNumber follows "section.row" format.
  const groups = new Map<string, typeof revision.costItems>();
  for (const ci of revision.costItems) {
    if (ci.status === 'excluded') continue;
    const list = groups.get(ci.category) ?? [];
    list.push(ci);
    groups.set(ci.category, list);
  }
  const out: BOQItem[] = [];
  let section = 0;
  for (const [category, rows] of groups.entries()) {
    section++;
    const workSection = COST_CATEGORY_LABELS[category as keyof typeof COST_CATEGORY_LABELS] ?? category;
    rows.forEach((r, i) => {
      out.push({
        id: r.id,
        itemNumber: `${section}.${i + 1}`,
        workSection,
        description: r.description,
        specification: r.specification,
        unit: r.unit,
        quantity: r.quantity,
        unitCost: r.unitCost,
        amount: r.quantity * r.unitCost,
        remarks: r.remarks,
        status: r.status,
      });
    });
  }
  return out;
}

export function buildExportData(project: Project, revision: EstimateRevision): EstimateExportData {
  return {
    version: 1,
    generatedAt: Date.now(),
    project: {
      id: project.id,
      name: project.name,
      systemType: project.systemType,
    },
    settings: revision.settings,
    bom: toBOM(revision),
    boq: toBOQ(revision),
    labor: revision.laborItems,
    tools: revision.toolItems,
    services: revision.serviceItems,
    cables: revision.cableTakeoffs,
    summary: revision.summary,
    warnings: revision.warnings,
    disclaimers: ESTIMATE_DISCLAIMERS,
  };
}

// ---------- CSV helpers (string-only) ----------

export function bomToCsv(items: BOMItem[]): string {
  const header = ['Item Code', 'Description', 'Category', 'Specification', 'Unit', 'Quantity', 'Status', 'Remarks'];
  const lines = items.map((i) =>
    [i.itemCode ?? '', i.description, i.category, i.specification ?? '', i.unit, i.quantity, i.status, i.remarks ?? '']
      .map(csvEscape)
      .join(','),
  );
  return [header.join(','), ...lines].join('\n');
}

export function boqToCsv(items: BOQItem[]): string {
  const header = ['Item #', 'Work Section', 'Description', 'Spec', 'Unit', 'Quantity', 'Unit Cost', 'Amount', 'Status', 'Remarks'];
  const lines = items.map((i) =>
    [i.itemNumber, i.workSection, i.description, i.specification ?? '', i.unit, i.quantity, i.unitCost, i.amount, i.status, i.remarks ?? '']
      .map(csvEscape)
      .join(','),
  );
  return [header.join(','), ...lines].join('\n');
}

function csvEscape(value: unknown): string {
  const s = String(value ?? '');
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

// ---------- Customer proposal ----------

export function customerProposalText(revision: EstimateRevision): string {
  const lines: string[] = [];
  lines.push(`Project: ${revision.summary.projectName}`);
  lines.push(`System type: ${revision.summary.systemType}`);
  lines.push(`PV capacity: ${(revision.summary.totalPvW / 1000).toFixed(2)} kW`);
  if (revision.summary.batteryWh > 0) {
    lines.push(`Battery capacity: ${(revision.summary.batteryWh / 1000).toFixed(2)} kWh`);
  }
  lines.push('');
  lines.push(`Materials: ${money(revision.summary.materialSubtotal, revision.settings.currencyLabel)}`);
  lines.push(`Labor: ${money(revision.summary.laborSubtotal, revision.settings.currencyLabel)}`);
  lines.push(`Indirect: ${money(revision.summary.indirectCost, revision.settings.currencyLabel)}`);
  if (revision.summary.markup) lines.push(`Markup & overhead: ${money(revision.summary.markup, revision.settings.currencyLabel)}`);
  if (revision.summary.discount) lines.push(`Discount: -${money(revision.summary.discount, revision.settings.currencyLabel)}`);
  if (revision.settings.tax.mode !== 'non_taxable')
    lines.push(`${revision.settings.tax.name}: ${money(revision.summary.tax, revision.settings.currencyLabel)}`);
  lines.push('');
  lines.push(`Grand total: ${money(revision.summary.grandTotal, revision.settings.currencyLabel)}`);
  lines.push(`Estimated cost per watt: ${money(revision.summary.costPerWatt, revision.settings.currencyLabel)}`);
  lines.push('');
  lines.push(`Valid for ${revision.settings.validityDays} days from ${new Date(revision.summary.estimateDate).toLocaleDateString()}.`);
  return lines.join('\n');
}

function money(amount: number, currency: string): string {
  return `${currency} ${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
