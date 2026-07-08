/**
 * Adapter that turns a Project + SimulationResult (+ optional estimate)
 * into a PVCompareSource. Lives in the compare/ folder so the Compare
 * screens don't reach directly into the simulation engine's shape.
 */
import type {
  BatteryParams,
  Project,
  PVCompareSource,
  SimulationAssumptions,
  SimulationResult,
} from '@/types';
import { runSimulation } from '@/engine/simulationEngine';
import { batteryBankCapacityWh, batteryUsableWh } from '@/engine/electricalFormulas';

interface Inputs {
  project: Project;
  assumptions: SimulationAssumptions;
  estimateGrandTotal?: number;
}

export function buildPVCompareSource({ project, assumptions, estimateGrandTotal }: Inputs): PVCompareSource {
  const simulation: SimulationResult = runSimulation({ project, assumptions });

  // Peak sun hours: derive from the irradiance profile as the sum of hourly
  // factors × 2 h (default hourly grid = every 2 hours) capped at 6h — a
  // conservative rule of thumb.
  const irradianceHours = Object.values(assumptions.irradianceByHour).reduce((a, b) => a + b, 0);
  const peakSunHours = Math.min(6, Math.max(3, irradianceHours * 2));
  const systemEfficiency = simulation.systemLossPercent > 0 ? 1 - simulation.systemLossPercent / 100 : 0.85;

  const dailyPVKWh = (simulation.pv.totalPvW * peakSunHours * systemEfficiency) / 1000;
  const monthlyPVKWh = dailyPVKWh * 30;
  const annualPVKWh = dailyPVKWh * 365;

  const batteryNodes = project.nodes.filter((n) => n.instance.category === 'battery');
  const totalBatteryWh = batteryNodes.reduce((s, n) => s + batteryBankCapacityWh(n.instance.params as BatteryParams), 0);
  const usableBatteryWh = batteryNodes.reduce((s, n) => s + batteryUsableWh(n.instance.params as BatteryParams), 0);

  const usablePVKWh = monthlyPVKWh; // detailed self-consumption is handled by pvSavingsEngine

  return {
    projectId: project.id,
    systemType: project.systemType,
    pvSystemSizeKw: simulation.pv.totalPvW / 1000,
    simulatedDailyPVKWh: dailyPVKWh,
    simulatedMonthlyPVKWh: monthlyPVKWh,
    simulatedAnnualPVKWh: annualPVKWh,
    usablePVKWh,
    exportedPVKWh: 0,
    batteryCapacityKWh: totalBatteryWh / 1000,
    usableBatteryKWh: usableBatteryWh / 1000,
    hasBattery: batteryNodes.length > 0,
    systemEfficiency,
    simulationAssumptions: assumptions as unknown as Record<string, unknown>,
    estimateGrandTotal,
    maintenanceCostPercent: 1,
    degradationPercent: 0.5,
  };
}
