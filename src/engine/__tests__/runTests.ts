/**
 * Lightweight engine test harness.
 *
 * Runs all unit/integration tests for the calculation and validation engines
 * against the seed templates and synthetic bad designs from the spec. Designed
 * to run with `tsx src/engine/__tests__/runTests.ts` — no extra test runner,
 * no JSDOM, no compile step.
 *
 * Each call to `test()` prints PASS/FAIL and accumulates a non-zero exit code
 * on failure. Keep tests fast and pure — no Expo/React imports.
 */

import {
  inverterOutputW,
  loadCurrentA,
  pvArrayPowerW,
  pvArrayTotalW,
  pvOutputAtHour,
  pvStringVmp,
  pvStringVoc,
  suggestedBreakerA,
} from '../electricalFormulas';
import { pinsCompatible, resolveConnectionType } from '../connectionRules';
import { runSimulation } from '../simulationEngine';
import { hasBlockingErrors, validateProject } from '../validationEngine';
import type { InverterParams, LoadParams, PvModuleParams, SimulationAssumptions } from '../../types';
import type { ProjectTemplate } from '../../data/templates';
import { INVALID_EXAMPLES, PROJECT_TEMPLATES } from '../../data/templates';
import { DEFAULT_ASSUMPTIONS } from '../../data/defaultAssumptions';

let pass = 0;
let fail = 0;

function test(name: string, fn: () => void) {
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

function approxEqual(actual: number, expected: number, eps = 1e-2, msg?: string) {
  if (Math.abs(actual - expected) > eps) {
    throw new Error(msg ?? `Expected ~${expected}, got ${actual}`);
  }
}

function assert(cond: unknown, msg: string) {
  if (!cond) throw new Error(msg);
}

// ---------------------------------------------------------------------------
// Section 1: electricalFormulas
// ---------------------------------------------------------------------------
console.log('\nElectrical formulas');

const SAMPLE_PV: PvModuleParams = {
  pvType: 'mono',
  ratedWp: 400,
  vmp: 36,
  imp: 11.1,
  voc: 44,
  isc: 11.8,
  efficiency: 20,
  tempCoefficient: -0.36,
  quantity: 1,
  seriesCount: 10,
  parallelCount: 2,
  bifacialGain: 0,
  degradation: 0.5,
};

test('pvStringVmp = vmp × seriesCount', () => {
  approxEqual(pvStringVmp(SAMPLE_PV), 360);
});

test('pvStringVoc = voc × seriesCount', () => {
  approxEqual(pvStringVoc(SAMPLE_PV), 440);
});

test('pvArrayPowerW = Vmp × Imp ×  series × parallel', () => {
  approxEqual(pvArrayPowerW(SAMPLE_PV), 360 * 11.1 * 2);
});

test('pvArrayTotalW uses series×parallel (not quantity)', () => {
  // 10 series × 2 parallel × 400 Wp = 8000 W, ignoring quantity=1
  approxEqual(pvArrayTotalW(SAMPLE_PV), 8000);
});

test('loadCurrentA single-phase AC = P/(V × pf)', () => {
  const load: LoadParams = {
    currentMode: 'AC',
    voltage: 230,
    powerW: 2300,
    powerFactor: 0.9,
    phase: 'single',
    dailyHours: 6,
    critical: false,
  };
  approxEqual(loadCurrentA(load), 2300 / (230 * 0.9));
});

test('loadCurrentA three-phase AC = P/(sqrt(3) × V × pf)', () => {
  const load: LoadParams = {
    currentMode: 'AC',
    voltage: 400,
    powerW: 10000,
    powerFactor: 0.9,
    phase: 'three',
    dailyHours: 4,
    critical: false,
  };
  approxEqual(loadCurrentA(load), 10000 / (Math.sqrt(3) * 400 * 0.9), 1e-2);
});

test('loadCurrentA DC = P/V', () => {
  const load: LoadParams = {
    currentMode: 'DC',
    voltage: 48,
    powerW: 240,
    powerFactor: 1,
    dailyHours: 8,
    critical: true,
  };
  approxEqual(loadCurrentA(load), 5);
});

test('suggestedBreakerA = 1.25 × continuous', () => {
  approxEqual(suggestedBreakerA(20), 25);
});

test('inverterOutputW respects rated cap', () => {
  const inv: InverterParams = {
    inverterType: 'hybrid',
    ratedAcOutputW: 3000,
    dcInputVoltageMin: 100,
    dcInputVoltageMax: 500,
    mpptVoltageMin: 120,
    mpptVoltageMax: 450,
    maxPvInputPowerW: 4000,
    maxPvInputCurrentA: 12,
    acOutputVoltage: 230,
    acPhase: 'single',
    frequency: 50,
    efficiency: 95,
  };
  approxEqual(inverterOutputW(2000, inv), 1900);
  approxEqual(inverterOutputW(10000, inv), 3000); // clamped to rated
});

test('pvOutputAtHour scales by irradiance × system efficiency', () => {
  const a: SimulationAssumptions = {
    ...DEFAULT_ASSUMPTIONS,
    irradianceByHour: { 12: 1, 6: 0 },
    selectedHour: 12,
    systemEfficiency: 0.8,
    temperatureLoss: 0,
    soilingLoss: 0,
    cableLoss: 0,
    derating: 0,
  };
  approxEqual(pvOutputAtHour(1000, 12, a), 800);
  approxEqual(pvOutputAtHour(1000, 6, a), 0);
});

test('time-of-day output reflects DEFAULT_ASSUMPTIONS profile', () => {
  const at6 = pvOutputAtHour(1000, 6, DEFAULT_ASSUMPTIONS);
  const at12 = pvOutputAtHour(1000, 12, DEFAULT_ASSUMPTIONS);
  assert(at12 > at6, 'noon should beat sunrise');
});

// ---------------------------------------------------------------------------
// Section 2: connectionRules
// ---------------------------------------------------------------------------
console.log('\nConnection rules');

test('DC+ to DC+ is compatible', () => {
  assert(
    pinsCompatible({ id: 'a', label: 'A', kind: 'DC_POSITIVE', direction: 'output', x: 0, y: 0 }, { id: 'b', label: 'B', kind: 'DC_POSITIVE', direction: 'input', x: 0, y: 0 }),
    'DC+/DC+ should be compatible',
  );
});

test('DC+ to AC_LINE is incompatible', () => {
  assert(
    !pinsCompatible({ id: 'a', label: 'A', kind: 'DC_POSITIVE', direction: 'output', x: 0, y: 0 }, { id: 'b', label: 'B', kind: 'AC_LINE', direction: 'input', x: 0, y: 0 }),
    'DC to AC must be blocked',
  );
});

test('Ground only connects to ground', () => {
  assert(!pinsCompatible(
    { id: 'a', label: 'A', kind: 'GROUND', direction: 'bidirectional', x: 0, y: 0 },
    { id: 'b', label: 'B', kind: 'AC_NEUTRAL', direction: 'input', x: 0, y: 0 },
  ), 'GND should not pair with AC neutral');
});

test('resolveConnectionType for AC line pair', () => {
  const t = resolveConnectionType(
    { id: 'a', label: 'A', kind: 'AC_LINE', direction: 'output', x: 0, y: 0 },
    { id: 'b', label: 'B', kind: 'AC_LINE', direction: 'input', x: 0, y: 0 },
  );
  assert(t === 'AC_LINE', `expected AC_LINE, got ${t}`);
});

// ---------------------------------------------------------------------------
// Section 3: validation against seed templates
// ---------------------------------------------------------------------------
console.log('\nSeed templates validate cleanly');

function findTemplate(key: string): ProjectTemplate {
  const t = PROJECT_TEMPLATES.find((x) => x.key === key);
  assert(!!t, `template ${key} not found`);
  return t!;
}

test('grid_tie template has no blocking errors', () => {
  const project = findTemplate('grid_tie').build();
  const issues = validateProject(project);
  assert(!hasBlockingErrors(issues), `expected no blocking errors, got: ${issues.filter((i) => i.severity === 'error').map((i) => i.code).join(', ')}`);
});

test('hybrid template has no blocking errors', () => {
  const project = findTemplate('hybrid').build();
  const issues = validateProject(project);
  assert(!hasBlockingErrors(issues), `errors: ${issues.filter((i) => i.severity === 'error').map((i) => i.code).join(', ')}`);
});

test('off_grid template has no blocking errors', () => {
  const project = findTemplate('off_grid').build();
  const issues = validateProject(project);
  assert(!hasBlockingErrors(issues), `errors: ${issues.filter((i) => i.severity === 'error').map((i) => i.code).join(', ')}`);
});

test('pv_battery template has no blocking errors', () => {
  const project = findTemplate('pv_battery').build();
  const issues = validateProject(project);
  assert(!hasBlockingErrors(issues), `errors: ${issues.filter((i) => i.severity === 'error').map((i) => i.code).join(', ')}`);
});

// ---------------------------------------------------------------------------
// Section 4: invalid examples must surface the right errors
// ---------------------------------------------------------------------------
console.log('\nInvalid templates surface the right errors');

test('Hybrid without battery → MISSING_BATTERY error', () => {
  const project = INVALID_EXAMPLES.find((t) => t.key === 'invalid_no_battery_hybrid')!.build();
  const issues = validateProject(project);
  const hasMissing = issues.some((i) => i.severity === 'error' && i.code === 'MISSING_BATTERY');
  assert(hasMissing, 'expected MISSING_BATTERY error');
});

test('PV→AC direct connection produces INCOMPATIBLE_PINS', () => {
  const project = INVALID_EXAMPLES.find((t) => t.key === 'invalid_dc_to_ac')!.build();
  const issues = validateProject(project);
  const has = issues.some((i) => i.severity === 'error' && i.code === 'INCOMPATIBLE_PINS');
  assert(has, 'expected INCOMPATIBLE_PINS error for DC↔AC wire');
});

test('Overvoltage example flags OVERVOLTAGE or VOLTAGE_OUT_OF_RANGE', () => {
  const project = INVALID_EXAMPLES.find((t) => t.key === 'invalid_voltage_mismatch')!.build();
  const issues = validateProject(project);
  const has = issues.some(
    (i) => i.severity === 'error' && (i.code === 'OVERVOLTAGE' || i.code === 'VOLTAGE_OUT_OF_RANGE'),
  );
  assert(has, 'expected an overvoltage error');
});

test('PV topology mismatch produces PV_TOPOLOGY_MISMATCH warning', () => {
  const project = findTemplate('grid_tie').build();
  const pvNode = project.nodes.find((n) => n.instance.category === 'pv_module')!.instance;
  // Force a mismatch: quantity doesn't equal series × parallel
  (pvNode.params as PvModuleParams).quantity = 42;
  const issues = validateProject(project);
  const has = issues.some((i) => i.code === 'PV_TOPOLOGY_MISMATCH');
  assert(has, 'expected a PV_TOPOLOGY_MISMATCH warning');
});

test('Floating pin warning fires when an inverter has unwired inputs', () => {
  const project = findTemplate('hybrid').build();
  // Drop one of the connections to leave a floating pin.
  project.connections = project.connections.slice(0, project.connections.length - 2);
  const issues = validateProject(project);
  const floating = issues.filter((i) => i.code === 'FLOATING_PIN');
  assert(floating.length > 0, 'expected at least one floating-pin warning');
});

// ---------------------------------------------------------------------------
// Section 5: end-to-end simulation
// ---------------------------------------------------------------------------
console.log('\nEnd-to-end simulation');

test('Grid-tie simulation returns positive PV total and inverter output', () => {
  const project = findTemplate('grid_tie').build();
  const result = runSimulation({ project, assumptions: DEFAULT_ASSUMPTIONS });
  assert(result.ok, 'simulation should pass for clean grid-tie template');
  assert(result.pv.totalPvW > 0, 'PV total > 0');
  assert(!!result.inverter && result.inverter.outputW > 0, 'inverter output > 0');
});

test('Hybrid simulation produces a battery backup hour estimate', () => {
  const project = findTemplate('hybrid').build();
  const result = runSimulation({ project, assumptions: DEFAULT_ASSUMPTIONS });
  assert(!!result.battery, 'battery result present');
  assert(result.battery!.estimatedBackupHours > 0, 'backup hours > 0');
});

test('Changing selected hour changes PV output', () => {
  const project = findTemplate('grid_tie').build();
  const noon = runSimulation({ project, assumptions: { ...DEFAULT_ASSUMPTIONS, selectedHour: 12 } });
  const dawn = runSimulation({ project, assumptions: { ...DEFAULT_ASSUMPTIONS, selectedHour: 6 } });
  assert(noon.pv.selectedHourW > dawn.pv.selectedHourW, 'noon should beat dawn');
});

// ---------------------------------------------------------------------------
console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
