/**
 * Stage builder.
 *
 * Decides which animation stages a given project should walk through and
 * which nodes/connections light up at each stage. The set of stages
 * depends on what is present (e.g. no battery → no charge/discharge
 * stages, no grid → no grid-interaction stage).
 */
import type {
  ComponentSimulationValue,
  ConnectionSimulationValue,
  EquipmentCategory,
  PowerFlowPath,
  Project,
  SimulationStage,
  SimulationStageType,
} from '@/types';
import { makeId } from '@/utils/ids';

interface StageInputs {
  project: Project;
  paths: PowerFlowPath[];
  componentValues: Record<string, ComponentSimulationValue>;
  connectionValues: Record<string, ConnectionSimulationValue>;
}

export function buildStages(inputs: StageInputs): SimulationStage[] {
  const { project, paths } = inputs;
  const stages: SimulationStage[] = [];
  const has = (cat: EquipmentCategory) => project.nodes.some((n) => n.instance.category === cat);

  const pvIds = nodesOf(project, 'pv_module');
  const combinerIds = nodesOf(project, 'combiner');
  const protectionIds = nodesOf(project, 'protection');
  const controllerIds = nodesOf(project, 'charge_controller');
  const inverterIds = nodesOf(project, 'inverter');
  const batteryIds = nodesOf(project, 'battery');
  const gridIds = nodesOf(project, 'grid');
  const loadIds = nodesOf(project, 'load');

  // Helper: pick out connections that touch any of the given node ids
  // AND belong to at least one source→sink power flow path. That stops
  // ground/data wires from lighting up in the wrong stage.
  const pathConnSet = new Set<string>(paths.flatMap((p) => p.connectionIds));
  const edgesTouching = (ids: string[]): string[] => {
    const set = new Set(ids);
    return project.connections
      .filter((c) => pathConnSet.has(c.id))
      .filter((c) => set.has(c.fromNodeId) || set.has(c.toNodeId))
      .map((c) => c.id);
  };

  // 1. PV generation
  if (pvIds.length > 0) {
    stages.push(make('PV_GENERATION', 'Solar generation', 'Sunlight hits the panels and DC power begins to flow.', pvIds, edgesTouching(pvIds), 'Solar panels are generating power.'));
  }

  // 2. DC combining (combiner box, if any)
  if (combinerIds.length > 0) {
    stages.push(make('DC_COMBINING', 'DC combining', 'PV strings are combined into one bus.', combinerIds, edgesTouching(combinerIds), 'String currents are combined.'));
  }

  // 3. DC protection
  if (protectionIds.length > 0) {
    stages.push(make('DC_PROTECTION', 'DC protection', 'DC isolators / fuses / SPDs protect the array.', protectionIds, edgesTouching(protectionIds), 'Safety devices are armed.'));
  }

  // 4. Charge control
  if (controllerIds.length > 0) {
    stages.push(make('CHARGE_CONTROL', 'Charge control', 'MPPT/PWM converts PV power for the battery.', controllerIds, edgesTouching(controllerIds), 'The charge controller is optimising power.'));
  }

  // 5/6. Battery
  if (batteryIds.length > 0) {
    const mode = batteryMode(inputs);
    if (mode === 'charging' || mode === 'standby') {
      stages.push(make('BATTERY_CHARGE', 'Battery charging', 'Power flows into the battery bank.', batteryIds, edgesTouching(batteryIds), 'The battery is charging up.'));
    } else {
      stages.push(make('BATTERY_DISCHARGE', 'Battery discharging', 'Battery supplies stored energy to the system.', batteryIds, edgesTouching(batteryIds), 'The battery is now supplying your loads.'));
    }
  }

  // 7. Inverter conversion
  if (inverterIds.length > 0) {
    stages.push(make('INVERTER_CONVERSION', 'Inverter conversion', 'DC is converted to AC at the inverter.', inverterIds, edgesTouching(inverterIds), 'The inverter is converting DC to AC.'));
  }

  // 8. Grid interaction
  if (gridIds.length > 0) {
    stages.push(make('GRID_INTERACTION', 'Grid interaction', 'Hybrid/grid-tie inverter exchanges power with the utility.', gridIds, edgesTouching(gridIds), 'The grid is supporting the system.'));
  }

  // 9. AC load supply
  if (loadIds.length > 0) {
    stages.push(make('AC_LOAD_SUPPLY', 'Load supply', 'AC loads are being powered.', loadIds, edgesTouching(loadIds), 'Your loads are being supplied.'));
  }

  // 10. Summary
  stages.push(make('SUMMARY', 'Summary', 'System totals and efficiency.', project.nodes.map((n) => n.instance.id), project.connections.map((c) => c.id), 'Here is the system overview.'));

  return stages;
}

function batteryMode(inputs: StageInputs): 'charging' | 'discharging' | 'standby' {
  for (const v of Object.values(inputs.componentValues)) {
    if (v.mode === 'charging') return 'charging';
    if (v.mode === 'discharging') return 'discharging';
  }
  return 'standby';
}

function nodesOf(project: Project, category: EquipmentCategory): string[] {
  return project.nodes.filter((n) => n.instance.category === category).map((n) => n.instance.id);
}

function make(
  stageType: SimulationStageType,
  name: string,
  description: string,
  nodeIds: string[],
  connectionIds: string[],
  customerCopy: string,
): SimulationStage {
  return {
    id: makeId('stg'),
    name,
    description,
    stageType,
    nodeIds,
    connectionIds,
    durationMs: 1500,
    customerCopy,
  };
}
