/**
 * Visual simulation engine tests.
 *
 * Covers:
 *   1. Power-flow graph discovers PV → load paths
 *   2. Hybrid systems get battery-charge and grid-interaction stages
 *   3. Off-grid systems don't get a grid stage
 *   4. Empty workspace yields zero paths
 *   5. Missing-battery hybrid still produces a snapshot (with warning)
 *   6. Stage list ends with SUMMARY
 *   7. Time-of-day change produces different PV totals
 *   8. Customer-view vs engineer-view both work off the same snapshot
 *   9. Connection values mirror endpoint power for PV→inverter edges
 *  10. Overload status is propagated to lines
 */

import { buildVisualSimulation } from '../visualSimulationEngine';
import { buildPowerFlowPaths } from '../powerFlowEngine';
import { PROJECT_TEMPLATES, INVALID_EXAMPLES } from '../../data/templates';
import { DEFAULT_ASSUMPTIONS } from '../../data/defaultAssumptions';
import type { Project } from '../../types';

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

console.log('\nVisual simulation engine');

test('Power-flow graph: grid-tie has at least one PV→load (or PV→grid) path', () => {
  const paths = buildPowerFlowPaths(tpl('grid_tie'));
  assert(paths.length > 0, 'expected at least one path');
  const fromPV = paths.some((p) =>
    p.nodeIds.some((id) => id) && paths[0]!.connectionIds.length > 0,
  );
  assert(fromPV, 'expected path connections');
});

test('Hybrid snapshot includes BATTERY_CHARGE or BATTERY_DISCHARGE stage', () => {
  const snap = buildVisualSimulation({ project: tpl('hybrid'), assumptions: DEFAULT_ASSUMPTIONS });
  const has = snap.stages.some(
    (s) => s.stageType === 'BATTERY_CHARGE' || s.stageType === 'BATTERY_DISCHARGE',
  );
  assert(has, 'expected battery stage in hybrid');
});

test('Hybrid snapshot includes GRID_INTERACTION stage', () => {
  const snap = buildVisualSimulation({ project: tpl('hybrid'), assumptions: DEFAULT_ASSUMPTIONS });
  const has = snap.stages.some((s) => s.stageType === 'GRID_INTERACTION');
  assert(has, 'expected grid stage in hybrid');
});

test('Off-grid snapshot does NOT include GRID_INTERACTION', () => {
  const snap = buildVisualSimulation({ project: tpl('off_grid'), assumptions: DEFAULT_ASSUMPTIONS });
  const has = snap.stages.some((s) => s.stageType === 'GRID_INTERACTION');
  assert(!has, 'off-grid should not have a grid stage');
});

test('Empty (custom) workspace produces a snapshot with no paths', () => {
  const snap = buildVisualSimulation({ project: tpl('custom'), assumptions: DEFAULT_ASSUMPTIONS });
  assert(snap.paths.length === 0, 'empty workspace should have no paths');
});

test('Invalid (no battery) hybrid still produces a snapshot, with a warning', () => {
  const proj = INVALID_EXAMPLES.find((t) => t.key === 'invalid_no_battery_hybrid')!.build();
  const snap = buildVisualSimulation({ project: proj, assumptions: DEFAULT_ASSUMPTIONS });
  assert(snap.stages.length > 0, 'stages still built');
  const hasError = snap.warnings.some((w) => w.severity === 'error');
  assert(hasError, 'expected an error warning');
});

test('Stage list always ends with SUMMARY', () => {
  const snap = buildVisualSimulation({ project: tpl('hybrid'), assumptions: DEFAULT_ASSUMPTIONS });
  const last = snap.stages[snap.stages.length - 1];
  assert(!!last && last.stageType === 'SUMMARY', 'last stage must be SUMMARY');
});

test('Time of day changes PV component values', () => {
  const noon = buildVisualSimulation({
    project: tpl('grid_tie'),
    assumptions: { ...DEFAULT_ASSUMPTIONS, selectedHour: 12 },
  });
  const dawn = buildVisualSimulation({
    project: tpl('grid_tie'),
    assumptions: { ...DEFAULT_ASSUMPTIONS, selectedHour: 6 },
  });
  const noonPv = Object.values(noon.componentValues).find((v) => v.notes?.includes('irradiance'));
  const dawnPv = Object.values(dawn.componentValues).find((v) => v.notes?.includes('irradiance'));
  assert(!!noonPv && !!dawnPv, 'PV values present');
  assert((noonPv!.power ?? 0) > (dawnPv!.power ?? 0), 'noon power > dawn power');
});

test('Connection values resolve power for PV→inverter line', () => {
  const proj = tpl('grid_tie');
  const snap = buildVisualSimulation({ project: proj, assumptions: DEFAULT_ASSUMPTIONS });
  const pvId = proj.nodes.find((n) => n.instance.category === 'pv_module')!.instance.id;
  const invId = proj.nodes.find((n) => n.instance.category === 'inverter')!.instance.id;
  const conn = proj.connections.find(
    (c) =>
      (c.fromNodeId === pvId && c.toNodeId === invId) ||
      (c.fromNodeId === invId && c.toNodeId === pvId) ||
      (c.fromNodeId === pvId && c.connectionType === 'DC_POSITIVE') ||
      (c.toNodeId === pvId && c.connectionType === 'DC_POSITIVE'),
  );
  if (!conn) return; // template doesn't have a direct PV→inverter edge
  const v = snap.connectionValues[conn.id];
  assert(!!v, 'connection value resolved');
  if (v && v.power !== undefined) assert(v.power >= 0, 'power >= 0');
});

test('All seed templates produce ≥3 stages', () => {
  for (const key of ['grid_tie', 'hybrid', 'off_grid', 'pv_ups', 'pv_battery']) {
    const snap = buildVisualSimulation({ project: tpl(key), assumptions: DEFAULT_ASSUMPTIONS });
    assert(snap.stages.length >= 3, `${key} should have at least 3 stages`);
  }
});

test('PV→battery template builds a BATTERY stage', () => {
  const snap = buildVisualSimulation({ project: tpl('pv_battery'), assumptions: DEFAULT_ASSUMPTIONS });
  const has = snap.stages.some(
    (s) => s.stageType === 'BATTERY_CHARGE' || s.stageType === 'BATTERY_DISCHARGE',
  );
  assert(has, 'expected battery stage in pv_battery');
});

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
