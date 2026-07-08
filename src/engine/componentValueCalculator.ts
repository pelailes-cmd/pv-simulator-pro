/**
 * Per-node simulation values for the visual layer.
 *
 * Re-uses the simulation engine's headline numbers (PV total, inverter
 * output, battery capacity) and attributes them to each placed node so the
 * UI can render a badge with V/I/P/η on every component.
 */
import type {
  BatteryMode,
  BatteryParams,
  ChargeControllerParams,
  ComponentSimulationValue,
  EquipmentInstance,
  FlowStatus,
  GridParams,
  InverterParams,
  LoadParams,
  Project,
  PvModuleParams,
  SimulationAssumptions,
  SimulationResult,
} from '@/types';
import {
  batteryBankAh,
  batteryBankCapacityWh,
  batteryBankVoltage,
  batteryUsableWh,
  loadCurrentA,
  pvArrayImp,
  pvOutputAtHour,
  pvStringVmp,
} from './electricalFormulas';
import { round } from '@/utils/math';

export interface ComponentValueInputs {
  project: Project;
  assumptions: SimulationAssumptions;
  simulation: SimulationResult;
}

export function buildComponentValues(
  inputs: ComponentValueInputs,
): Record<string, ComponentSimulationValue> {
  const { project, assumptions, simulation } = inputs;
  const out: Record<string, ComponentSimulationValue> = {};

  // Total PV power at the selected hour — used to size individual modules.
  const totalArrayW = simulation.pv.totalPvW;
  const selectedHourW = simulation.pv.selectedHourW;
  const pvNodes = project.nodes.filter((n) => n.instance.category === 'pv_module');

  for (const node of project.nodes) {
    const inst = node.instance;
    switch (inst.category) {
      case 'pv_module': {
        const p = inst.params as PvModuleParams;
        const share = totalArrayW > 0 ? pvModulePowerShare(p) / totalArrayW : 0;
        const watts = selectedHourW * (share || 1 / Math.max(1, pvNodes.length));
        const irradiance = assumptions.irradianceByHour[assumptions.selectedHour] ?? 0;
        out[inst.id] = {
          nodeId: inst.id,
          voltage: round(pvStringVmp(p), 1),
          current: round(pvArrayImp(p), 2),
          power: round(watts, 1),
          efficiency: p.efficiency,
          loss: round((1 - p.efficiency / 100) * pvOutputAtHour(totalArrayW, assumptions.selectedHour, assumptions) * share, 1),
          status: statusFromIrradiance(irradiance),
          extras: [
            { label: 'Irradiance', value: irradiance.toFixed(2) },
            { label: 'Modules', value: `${p.seriesCount}S × ${p.parallelCount}P` },
          ],
          notes: `${(irradiance * 100).toFixed(0)}% irradiance at ${assumptions.selectedHour}:00`,
        };
        break;
      }
      case 'inverter': {
        const p = inst.params as InverterParams;
        if (simulation.inverter) {
          const loading = simulation.inverter.loadingPercent;
          out[inst.id] = {
            nodeId: inst.id,
            voltage: p.acOutputVoltage,
            current: round(simulation.inverter.outputW / Math.max(1, p.acOutputVoltage), 2),
            power: simulation.inverter.outputW,
            efficiency: p.efficiency,
            loss: simulation.inverter.efficiencyLossW,
            loadPercentage: loading,
            status: loading > 110 ? 'overload' : loading > 90 ? 'warning' : 'ok',
            mode: 'on',
            extras: [
              { label: 'DC in', value: `${round(simulation.inverter.pvInputPowerW, 0)} W` },
              { label: 'Loading', value: `${loading}%` },
            ],
            notes: `${p.inverterType.replace('_', '-')} inverter`,
          };
        } else {
          out[inst.id] = {
            nodeId: inst.id,
            voltage: p.acOutputVoltage,
            power: 0,
            efficiency: p.efficiency,
            status: 'idle',
          };
        }
        break;
      }
      case 'charge_controller': {
        const p = inst.params as ChargeControllerParams;
        // PV input share is bounded by controller maxPvPowerW.
        const pvIn = Math.min(p.maxPvPowerW || selectedHourW, selectedHourW);
        const pvOut = pvIn * (p.efficiency / 100);
        out[inst.id] = {
          nodeId: inst.id,
          voltage: p.nominalBatteryVoltage,
          current: round(pvOut / Math.max(1, p.nominalBatteryVoltage), 2),
          power: round(pvOut, 1),
          efficiency: p.efficiency,
          loss: round(pvIn - pvOut, 1),
          status: pvIn > (p.maxPvPowerW || Infinity) * 1.1 ? 'overload' : 'ok',
          mode: 'on',
          extras: [{ label: 'PV in', value: `${round(pvIn, 0)} W` }],
        };
        break;
      }
      case 'battery': {
        const p = inst.params as BatteryParams;
        if (simulation.battery) {
          const mode: BatteryMode =
            simulation.pv.selectedHourW > simulation.loads.totalLoadW * 1.05
              ? 'charging'
              : simulation.pv.selectedHourW < simulation.loads.totalLoadW * 0.5
              ? 'discharging'
              : 'standby';
          const chargingPower =
            mode === 'charging'
              ? Math.min(simulation.pv.selectedHourW - simulation.loads.totalLoadW, p.maxChargeCurrentA * batteryBankVoltage(p))
              : mode === 'discharging'
              ? Math.min(simulation.loads.totalLoadW - simulation.pv.selectedHourW, p.maxDischargeCurrentA * batteryBankVoltage(p))
              : 0;
          out[inst.id] = {
            nodeId: inst.id,
            voltage: batteryBankVoltage(p),
            current: round(chargingPower / Math.max(1, batteryBankVoltage(p)), 2),
            power: round(chargingPower, 1),
            efficiency: p.roundTripEfficiency * 100,
            status: 'ok',
            mode,
            extras: [
              { label: 'Capacity', value: `${round(batteryBankAh(p), 1)} Ah` },
              { label: 'Usable Wh', value: `${round(batteryUsableWh(p), 0)} Wh` },
              { label: 'Backup', value: `${simulation.battery.estimatedBackupHours} h` },
            ],
            notes: `${p.chemistry.replace('_', '-')} bank — ${round(batteryBankCapacityWh(p) / 1000, 2)} kWh`,
          };
        }
        break;
      }
      case 'load': {
        const p = inst.params as LoadParams;
        const current = loadCurrentA(p);
        out[inst.id] = {
          nodeId: inst.id,
          voltage: p.voltage,
          current: round(current, 2),
          power: p.powerW,
          status: 'ok',
          extras: [
            { label: 'PF', value: p.powerFactor.toFixed(2) },
            { label: p.critical ? 'Critical' : 'Non-critical', value: p.dailyHours + ' h/day' },
          ],
          notes: `${p.currentMode}${p.phase ? ` ${p.phase}` : ''}`,
        };
        break;
      }
      case 'grid': {
        const p = inst.params as GridParams;
        const exporting = simulation.pv.selectedHourW > simulation.loads.totalLoadW;
        out[inst.id] = {
          nodeId: inst.id,
          voltage: p.voltage,
          status: 'ok',
          mode: exporting ? 'export' : 'import',
          extras: [
            { label: 'Phase', value: p.acPhase === 'three' ? '3Ø' : '1Ø' },
            { label: 'Freq', value: `${p.frequency} Hz` },
          ],
          notes: exporting ? 'Net export' : 'Net import',
        };
        break;
      }
      case 'generator': {
        out[inst.id] = { nodeId: inst.id, status: 'idle' };
        break;
      }
      case 'protection': {
        out[inst.id] = { nodeId: inst.id, status: 'ok' };
        break;
      }
      default:
        out[inst.id] = { nodeId: inst.id, status: 'ok' };
    }
  }

  return out;
}

function pvModulePowerShare(p: PvModuleParams): number {
  return p.ratedWp * Math.max(1, p.seriesCount) * Math.max(1, p.parallelCount);
}

function statusFromIrradiance(irradiance: number): FlowStatus {
  if (irradiance <= 0) return 'idle';
  if (irradiance < 0.2) return 'warning';
  return 'ok';
}
