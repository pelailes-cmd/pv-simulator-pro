/**
 * Estimate engine test scenarios.
 *
 * Covers:
 *   1. Direct grid-tie estimate
 *   2. Hybrid estimate with battery
 *   3. Off-grid estimate
 *   4. Missing unit prices → ZERO_UNIT_COST warning
 *   5. Empty workspace → EMPTY_WORKSPACE error
 *   6. Tax inclusive vs exclusive math
 *   7. Markup + overhead included
 *   8. Owner-supplied item excluded from subtotal
 *   9. Optional item excluded from subtotal
 *  10. Cable length warning is always present
 */

import { buildEstimate } from '../estimateEngine';
import { applyMarkup, applyTax, indirectCosts, sumIncluded } from '../costFormulaEngine';
import { fingerprintProject } from '../fingerprint';
import { runMaterialTakeoff } from '../materialTakeoffEngine';
import { PROJECT_TEMPLATES } from '../../data/templates';
import { DEFAULT_ESTIMATE_SETTINGS } from '../../data/estimateDefaults';
import type { EstimateSettings, MaterialDatabaseItem } from '../../types';

let pass = 0;
let fail = 0;

function test(name: string, fn: () => void): void {
  try {
    fn();
    pass++;
    // eslint-disable-next-line no-console
    console.log(`  PASS  ${name}`);
  } catch (e) {
    fail++;
    // eslint-disable-next-line no-console
    console.error(`  FAIL  ${name}\n        ${(e as Error).message}`);
  }
}

function assert(cond: unknown, msg: string): void {
  if (!cond) throw new Error(msg);
}

function approxEqual(actual: number, expected: number, eps = 0.5): void {
  if (Math.abs(actual - expected) > eps) {
    throw new Error(`Expected ~${expected}, got ${actual}`);
  }
}

const tpl = (key: string) => {
  const t = PROJECT_TEMPLATES.find((x) => x.key === key);
  if (!t) throw new Error(`Missing template: ${key}`);
  return t.build();
};

const baseSettings = (): EstimateSettings => JSON.parse(JSON.stringify(DEFAULT_ESTIMATE_SETTINGS));

// ---------------------------------------------------------------------------
console.log('\nEstimate engine — scenario coverage');

test('Grid-tie estimate has positive direct cost and tax applied', () => {
  const project = tpl('grid_tie');
  const rev = buildEstimate({ project, settings: baseSettings(), label: 'Draft' });
  assert(rev.summary.materialSubtotal > 0, 'materials > 0');
  assert(rev.summary.laborSubtotal > 0, 'labor > 0');
  assert(rev.summary.grandTotal > rev.summary.directCost, 'grand total > direct');
  assert(rev.summary.tax > 0, 'tax > 0');
  assert(rev.summary.costPerWatt > 0, 'cost/W > 0');
});

test('Hybrid estimate prices battery materials', () => {
  const project = tpl('hybrid');
  const rev = buildEstimate({ project, settings: baseSettings(), label: 'Draft' });
  const batteryRows = rev.costItems.filter((r) => r.category === 'battery');
  assert(batteryRows.length > 0, 'expected at least one battery row');
  assert(batteryRows.every((b) => b.amount > 0), 'battery rows must have non-zero amounts');
});

test('Off-grid estimate includes mounting and grounding allowances', () => {
  const project = tpl('off_grid');
  const rev = buildEstimate({ project, settings: baseSettings(), label: 'Draft' });
  const mounting = rev.costItems.filter((r) => r.category === 'mounting');
  const grounding = rev.costItems.filter((r) => r.category === 'grounding');
  assert(mounting.length > 0, 'mounting items expected');
  assert(grounding.length > 0, 'grounding items expected');
});

test('Missing unit price surfaces ZERO_UNIT_COST warning', () => {
  const project = tpl('grid_tie');
  const settings = baseSettings();
  const fakeResolver = {
    find: (id: string): MaterialDatabaseItem | undefined => {
      const real = require('../../data/materialPriceDatabase').findMaterial(id) as MaterialDatabaseItem | undefined;
      if (!real) return undefined;
      if (real.category === 'pv_equipment') return { ...real, defaultUnitCost: 0 };
      return real;
    },
  };
  const rev = buildEstimate({ project, settings, label: 'Draft', materialResolver: fakeResolver });
  const has = rev.warnings.some((w) => w.code === 'ZERO_UNIT_COST');
  assert(has, 'expected ZERO_UNIT_COST warning when PV unit cost is 0');
});

test('Empty workspace triggers EMPTY_WORKSPACE error', () => {
  const project = tpl('custom');
  const rev = buildEstimate({ project, settings: baseSettings(), label: 'Draft' });
  const has = rev.warnings.some((w) => w.code === 'EMPTY_WORKSPACE');
  assert(has, 'expected EMPTY_WORKSPACE error for blank project');
});

test('Tax exclusive math: grandTotal = base + base × rate', () => {
  const settings = baseSettings();
  settings.tax.mode = 'exclusive';
  settings.tax.rate = 0.12;
  const result = applyTax(1000, settings);
  approxEqual(result.tax, 120);
  approxEqual(result.grandTotal, 1120);
});

test('Tax inclusive math: tax = base - base/(1+rate)', () => {
  const settings = baseSettings();
  settings.tax.mode = 'inclusive';
  settings.tax.rate = 0.12;
  const result = applyTax(1120, settings);
  approxEqual(result.tax, 120);
  approxEqual(result.grandTotal, 1120);
});

test('Non-taxable mode returns zero tax', () => {
  const settings = baseSettings();
  settings.tax.mode = 'non_taxable';
  const result = applyTax(1000, settings);
  approxEqual(result.tax, 0);
  approxEqual(result.grandTotal, 1000);
});

test('Markup + overhead applied with expected magnitudes', () => {
  const settings = baseSettings();
  const subtotal = 100_000;
  const markup = applyMarkup(subtotal, settings.markup.markupRate + settings.markup.profitRate);
  approxEqual(markup, subtotal * (settings.markup.markupRate + settings.markup.profitRate));
  const indirect = indirectCosts({ directCost: subtotal, settings });
  assert(indirect.overhead > 0, 'overhead > 0');
  assert(indirect.contingency > 0, 'contingency > 0');
});

test('Owner-supplied items do not contribute to material subtotal', () => {
  const project = tpl('grid_tie');
  const baseRev = buildEstimate({ project, settings: baseSettings(), label: 'Draft' });
  const pvRow = baseRev.costItems.find((r) => r.category === 'pv_equipment');
  assert(!!pvRow, 'pv row required');
  const ownerSupplied = sumIncluded([{ ...pvRow!, status: 'owner_supplied' }]);
  const included = sumIncluded([pvRow!]);
  assert(ownerSupplied === 0, 'owner-supplied items excluded');
  assert(included > 0, 'normal status counts');
});

test('Optional items do not contribute to subtotal', () => {
  const project = tpl('grid_tie');
  const baseRev = buildEstimate({ project, settings: baseSettings(), label: 'Draft' });
  const ci = baseRev.costItems[0]!;
  const included = sumIncluded([ci]);
  const optional = sumIncluded([{ ...ci, status: 'optional' }]);
  assert(included > 0, 'included counts');
  assert(optional === 0, 'optional excluded');
});

test('Cable length warning is always raised', () => {
  const project = tpl('hybrid');
  const rev = buildEstimate({ project, settings: baseSettings(), label: 'Draft' });
  const has = rev.warnings.some((w) => w.code === 'CABLE_LENGTH_ESTIMATE');
  assert(has, 'cable length warning should always be present');
});

test('Cable takeoff produces meaningful lengths', () => {
  const project = tpl('grid_tie');
  const { cables } = runMaterialTakeoff(project, baseSettings());
  assert(cables.length > 0, 'cables produced');
  assert(cables.every((c) => c.totalLengthM >= 1), 'each cable has a minimum length floor');
  assert(cables.every((c) => c.totalCost > 0), 'cable totalCost > 0');
});

test('Cost per watt matches grand total / total PV watts', () => {
  const project = tpl('hybrid');
  const rev = buildEstimate({ project, settings: baseSettings(), label: 'Draft' });
  if (rev.summary.totalPvW > 0) {
    approxEqual(rev.summary.costPerWatt, rev.summary.grandTotal / rev.summary.totalPvW, 0.01);
  }
});

test('Fingerprint changes when the project changes', () => {
  const a = tpl('grid_tie');
  const f1 = fingerprintProject(a);
  a.connections.pop();
  const f2 = fingerprintProject(a);
  assert(f1 !== f2, 'fingerprint must change after edits');
});

// ---------------------------------------------------------------------------
console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
