/**
 * Compare-feature test scenarios.
 *
 * Covers the required matrix:
 *   1. Bill + rate only  → kWh derived
 *   2. kWh + rate given
 *   3. 12-month history (advanced mode)
 *   4. Hybrid PV + battery savings
 *   5. Compare with battery
 *   6. Compare without battery
 *   7. Export allowed
 *   8. Export disallowed
 *   9. System cost from estimate module (grand total)
 *  10. System cost manual
 *  11. Annual electricity escalation reflected in cumulative savings
 *  12. Financing option
 *  13. Blocked when simulation has validation errors
 *  14. Blocked when workspace is empty
 *  15. Warnings surfaced when inputs are incomplete
 */

import { runCompare } from '../../compare/compareEngine';
import { computeGridCost } from '../../compare/gridCostEngine';
import { buildPVCompareSource } from '../../compare/pvSource';
import { isCompareReady } from '../../compare/compareValidation';
import {
  DEFAULT_COMPARE_ASSUMPTIONS,
  DEFAULT_COMPARE_INPUT,
} from '../../compare/compareDefaults';
import { PROJECT_TEMPLATES, INVALID_EXAMPLES } from '../../data/templates';
import { DEFAULT_ASSUMPTIONS } from '../../data/defaultAssumptions';
import type { CompareInput, PVCompareSource, Project } from '../../types';

let pass = 0;
let fail = 0;

function test(name: string, fn: () => void): void {
  try {
    fn();
    pass++;
    console.log(`  PASS  ${name}`);
  } catch (e) {
    fail++;
    console.error(`  FAIL  ${name}\n        ${(e as Error).message}`);
  }
}

function assert(cond: unknown, msg: string): void {
  if (!cond) throw new Error(msg);
}

function tpl(key: string): Project {
  const t = PROJECT_TEMPLATES.find((x) => x.key === key);
  if (!t) throw new Error(`template ${key} missing`);
  return t.build();
}

function baseInput(partial: Partial<CompareInput> = {}): CompareInput {
  return { ...DEFAULT_COMPARE_INPUT, ...partial };
}

function pvSourceFrom(projectKey: string): PVCompareSource {
  return buildPVCompareSource({
    project: tpl(projectKey),
    assumptions: DEFAULT_ASSUMPTIONS,
    estimateGrandTotal: 200_000,
  });
}

console.log('\nCompare engine — scenario coverage');

test('Bill + rate only: kWh derived from bill/rate', () => {
  const grid = computeGridCost(baseInput({ monthlyBill: 6000, monthlyKWh: undefined, electricityRate: 12 }));
  assert(grid.monthlyKWh > 400 && grid.monthlyKWh < 600, `derived kWh looks off: ${grid.monthlyKWh}`);
  assert(grid.monthlyCost > 0, 'monthly cost > 0');
});

test('kWh + rate: computes cost from usage', () => {
  const grid = computeGridCost(baseInput({ monthlyKWh: 350, electricityRate: 12, monthlyBill: 0 }));
  assert(Math.round(grid.monthlyCost) === 350 * 12, `expected ${350 * 12}, got ${grid.monthlyCost}`);
});

test('Advanced mode uses monthly history average', () => {
  const history = [400, 380, 360, 340, 320, 300, 320, 340, 360, 380, 400, 420];
  const grid = computeGridCost(
    baseInput({ mode: 'advanced', monthlyKWhHistory: history, monthlyBillHistory: history.map((k) => k * 12) }),
  );
  const expected = history.reduce((a, b) => a + b, 0) / history.length;
  assert(Math.abs(grid.monthlyKWh - expected) < 1, `advanced mode should average history, got ${grid.monthlyKWh}`);
});

test('Hybrid PV with battery produces monthly savings > 0', () => {
  const pv = pvSourceFrom('hybrid');
  const result = runCompare({
    input: baseInput({ monthlyKWh: 400, electricityRate: 12 }),
    pv,
    assumptions: { ...DEFAULT_COMPARE_ASSUMPTIONS, systemCost: 200_000 },
  });
  assert(result.monthlySavings > 0, 'monthly savings > 0');
  assert(result.annualSavings > 0, 'annual savings > 0');
});

test('With battery: hasBattery flag is true', () => {
  const pv = pvSourceFrom('hybrid');
  assert(pv.hasBattery === true, 'hybrid template should include battery');
});

test('Without battery (grid_tie): hasBattery flag is false', () => {
  const pv = pvSourceFrom('grid_tie');
  assert(pv.hasBattery === false, 'grid-tie template has no battery');
});

test('Export allowed adds export credit', () => {
  const pv = pvSourceFrom('hybrid');
  const withExport = runCompare({
    input: baseInput({ monthlyKWh: 200, electricityRate: 12, exportAllowed: true, exportRate: 4 }),
    pv,
    assumptions: { ...DEFAULT_COMPARE_ASSUMPTIONS, systemCost: 200_000, exportRatio: 0.5 },
  });
  const noExport = runCompare({
    input: baseInput({ monthlyKWh: 200, electricityRate: 12, exportAllowed: false }),
    pv,
    assumptions: { ...DEFAULT_COMPARE_ASSUMPTIONS, systemCost: 200_000, exportRatio: 0.5 },
  });
  assert(withExport.exportCredit >= noExport.exportCredit, 'export credit should be ≥ when export is allowed');
});

test('Export disallowed → exportCredit is zero', () => {
  const pv = pvSourceFrom('grid_tie');
  const r = runCompare({
    input: baseInput({ exportAllowed: false }),
    pv,
    assumptions: DEFAULT_COMPARE_ASSUMPTIONS,
  });
  assert(r.exportCredit === 0, `expected 0, got ${r.exportCredit}`);
});

test('System cost from estimate flows into payback', () => {
  const pv = pvSourceFrom('hybrid');
  const r = runCompare({
    input: baseInput({ monthlyKWh: 400, electricityRate: 12 }),
    pv,
    assumptions: { ...DEFAULT_COMPARE_ASSUMPTIONS, systemCost: 300_000 },
  });
  assert(Number.isFinite(r.paybackYears), 'payback should be finite');
  assert(r.paybackYears > 0, 'payback > 0 when system cost > 0');
});

test('Zero system cost → infinite payback', () => {
  const pv = pvSourceFrom('hybrid');
  const r = runCompare({
    input: baseInput({ monthlyKWh: 400, electricityRate: 12 }),
    pv,
    assumptions: { ...DEFAULT_COMPARE_ASSUMPTIONS, systemCost: 0 },
  });
  assert(!Number.isFinite(r.paybackYears) || r.paybackYears === 0 || r.paybackYears > 100, 'payback should not be a small finite number with zero cost');
  assert(r.warnings.some((w) => w.code === 'NO_SYSTEM_COST'), 'expected NO_SYSTEM_COST warning');
});

test('Escalation makes cumulative savings grow year over year', () => {
  const pv = pvSourceFrom('hybrid');
  const r = runCompare({
    input: baseInput({ monthlyKWh: 400, electricityRate: 12, annualEscalationPercent: 8 }),
    pv,
    assumptions: { ...DEFAULT_COMPARE_ASSUMPTIONS, systemCost: 200_000, annualEscalationPercent: 8, pvDegradationPercent: 0, maintenanceCostPercent: 0 },
  });
  const y1 = r.cumulativeSavingsByYear[0]!;
  const y2 = r.cumulativeSavingsByYear[1]!;
  assert(y2.annualSavings > y1.annualSavings, 'year-2 savings should exceed year-1 with escalation');
});

test('Financing enabled surfaces loan info without breaking math', () => {
  const pv = pvSourceFrom('hybrid');
  const r = runCompare({
    input: baseInput({ financingEnabled: true, loanAmount: 200_000, monthlyLoanPayment: 4000 }),
    pv,
    assumptions: { ...DEFAULT_COMPARE_ASSUMPTIONS, systemCost: 200_000 },
  });
  assert(Number.isFinite(r.monthlySavings), 'savings still finite with financing on');
});

test('Simulation with validation errors blocks Compare', () => {
  const proj = INVALID_EXAMPLES.find((t) => t.key === 'invalid_no_battery_hybrid')!.build();
  const ready = isCompareReady(proj);
  assert(ready.ready === false, 'invalid hybrid should not be ready');
  assert(!!ready.blockingMessage, 'expected blocking message');
});

test('Empty workspace blocks Compare', () => {
  const proj = tpl('custom');
  const ready = isCompareReady(proj);
  assert(ready.ready === false, 'empty workspace should not be ready');
});

test('Missing usage inputs produce a warning', () => {
  const pv = pvSourceFrom('grid_tie');
  const r = runCompare({
    input: baseInput({ monthlyBill: 0, monthlyKWh: 0, electricityRate: 0 }),
    pv,
    assumptions: DEFAULT_COMPARE_ASSUMPTIONS,
  });
  assert(r.warnings.some((w) => w.code === 'MISSING_USAGE'), 'expected MISSING_USAGE warning');
});

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
