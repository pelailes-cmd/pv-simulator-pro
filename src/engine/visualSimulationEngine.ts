/**
 * Top-level entry point for the visual simulation layer.
 *
 * Given a project + assumptions, it:
 *   1. Runs the normal numeric simulation (re-using simulationEngine).
 *   2. Resolves a power-flow graph.
 *   3. Computes per-node values for badges.
 *   4. Computes per-connection values for line labels.
 *   5. Builds the stage list driving the animation.
 *
 * The output is a `VisualSimulationSnapshot` that the UI can replay,
 * pause/resume, or just inspect without re-running the math.
 */
import type {
  Project,
  SimulationAssumptions,
  VisualSimulationSnapshot,
  VisualSimulationWarning,
} from '@/types';
import { runSimulation } from './simulationEngine';
import { buildPowerFlowPaths } from './powerFlowEngine';
import { buildComponentValues } from './componentValueCalculator';
import { buildLineValues } from './lineValueCalculator';
import { buildStages } from './simulationStageBuilder';
import { makeId } from '@/utils/ids';

export interface VisualSimulationInputs {
  project: Project;
  assumptions: SimulationAssumptions;
}

export function buildVisualSimulation(inputs: VisualSimulationInputs): VisualSimulationSnapshot {
  const { project, assumptions } = inputs;
  const simulation = runSimulation({ project, assumptions });

  const componentValues = buildComponentValues({ project, assumptions, simulation });
  const connectionValues = buildLineValues({ project, componentValues });
  const paths = buildPowerFlowPaths(project, {
    batteryDischarging:
      Object.values(componentValues).some((v) => v.mode === 'discharging') || false,
    gridExporting:
      Object.values(componentValues).some((v) => v.mode === 'export') || false,
  });
  const stages = buildStages({ project, paths, componentValues, connectionValues });

  // Re-shape the validation/simulation issues into the visual warning type.
  const warnings: VisualSimulationWarning[] = [];
  for (const i of [...simulation.errors, ...simulation.warnings]) {
    warnings.push({
      id: makeId('visw'),
      severity: i.severity,
      code: i.code,
      message: i.message,
      nodeId: i.nodeId,
      connectionId: i.connectionId,
    });
  }

  // Add visual-only warnings — e.g. lines without resolved power.
  for (const [cid, v] of Object.entries(connectionValues)) {
    if (v.status === 'idle' && v.powerType !== 'GROUND') {
      warnings.push({
        id: makeId('visw'),
        severity: 'info',
        code: 'IDLE_LINE',
        message: 'Connection appears idle in this simulation step.',
        connectionId: cid,
      });
    }
  }

  return {
    componentValues,
    connectionValues,
    stages,
    paths,
    totals: {
      pvW: simulation.pv.totalPvW,
      inverterOutW: simulation.inverter?.outputW ?? 0,
      loadW: simulation.loads.totalLoadW,
      batteryWh: simulation.battery?.bankCapacityWh ?? 0,
      systemEfficiency: 1 - simulation.systemLossPercent / 100,
      backupHours: simulation.battery?.estimatedBackupHours,
    },
    warnings,
  };
}

export { buildPowerFlowPaths } from './powerFlowEngine';
export { buildComponentValues } from './componentValueCalculator';
export { buildLineValues } from './lineValueCalculator';
export { buildStages } from './simulationStageBuilder';
