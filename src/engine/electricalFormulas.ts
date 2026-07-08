/**
 * Pure electrical formulas. No project/state dependencies. Easy to unit test.
 */
import type {
  BatteryParams,
  ChargeControllerParams,
  InverterParams,
  LoadParams,
  PvModuleParams,
  SimulationAssumptions,
} from '@/types';
import { safeDiv } from '@/utils/math';

/**
 * Total array wattage from the wiring topology.
 *
 * `quantity` is informational — the *electrically modelled* array is
 * series × parallel. We don't `max(quantity, series×parallel)` because that
 * silently double-counts when a user enters a quantity for documentation but
 * a smaller series/parallel for modelling. If quantity disagrees, the
 * validator surfaces a warning instead.
 */
export function pvArrayTotalW(p: PvModuleParams): number {
  const count = effectiveModuleCount(p);
  return p.ratedWp * count * (1 + p.bifacialGain / 100);
}

export function effectiveModuleCount(p: PvModuleParams): number {
  return Math.max(1, p.seriesCount) * Math.max(1, p.parallelCount);
}

export function pvStringVmp(p: PvModuleParams): number {
  return p.vmp * Math.max(1, p.seriesCount);
}

export function pvStringVoc(p: PvModuleParams): number {
  return p.voc * Math.max(1, p.seriesCount);
}

export function pvArrayImp(p: PvModuleParams): number {
  return p.imp * Math.max(1, p.parallelCount);
}

export function pvArrayIsc(p: PvModuleParams): number {
  return p.isc * Math.max(1, p.parallelCount);
}

export function pvArrayPowerW(p: PvModuleParams): number {
  return pvStringVmp(p) * pvArrayImp(p);
}

/** Combined system efficiency factor including all losses, clamped to (0,1]. */
export function combinedEfficiencyFactor(a: SimulationAssumptions): number {
  const base = a.systemEfficiency;
  const factor =
    base *
    (1 - a.temperatureLoss) *
    (1 - a.soilingLoss) *
    (1 - a.cableLoss) *
    (1 - a.derating);
  if (factor <= 0) return 0;
  if (factor > 1) return 1;
  return factor;
}

export function pvOutputAtHour(
  totalPvW: number,
  hour: number,
  a: SimulationAssumptions,
): number {
  const irradiance = a.irradianceByHour[hour] ?? 0;
  return totalPvW * irradiance * combinedEfficiencyFactor(a);
}

export function inverterOutputW(pvInputW: number, p: InverterParams): number {
  const cap = p.ratedAcOutputW;
  const efficient = pvInputW * (p.efficiency / 100);
  return Math.min(efficient, cap);
}

export function batteryBankCapacityWh(p: BatteryParams): number {
  const qty = Math.max(1, p.quantity);
  // For a battery bank, capacityAh × nominalVoltage gives Wh per cell/module.
  // seriesCount raises voltage but not Ah; parallelCount raises Ah at the same
  // voltage. The total Wh equals nominalV × capacityAh × qty.
  return p.nominalVoltage * p.capacityAh * qty;
}

export function batteryUsableWh(p: BatteryParams): number {
  return batteryBankCapacityWh(p) * p.depthOfDischarge * p.roundTripEfficiency;
}

export function batteryBankVoltage(p: BatteryParams): number {
  return p.nominalVoltage * Math.max(1, p.seriesCount);
}

export function batteryBankAh(p: BatteryParams): number {
  return p.capacityAh * Math.max(1, p.parallelCount);
}

export function backupHours(usableWh: number, loadW: number): number {
  if (loadW <= 0) return 0;
  return usableWh / loadW;
}

export function loadCurrentA(p: LoadParams): number {
  const pf = Math.max(0.01, p.powerFactor || 1);
  if (p.currentMode === 'DC') return safeDiv(p.powerW, p.voltage);
  if (p.phase === 'three') {
    return safeDiv(p.powerW, Math.sqrt(3) * p.voltage * pf);
  }
  return safeDiv(p.powerW, p.voltage * pf);
}

export function suggestedBreakerA(continuousCurrentA: number): number {
  return continuousCurrentA * 1.25;
}

export function controllerArrayPowerOk(
  arrayPowerW: number,
  controller: ChargeControllerParams,
): boolean {
  if (controller.maxPvPowerW <= 0) return true;
  return arrayPowerW <= controller.maxPvPowerW * 1.1; // tolerate +10% PV oversizing
}

export function controllerVoltageOk(
  arrayVoc: number,
  controller: ChargeControllerParams,
): boolean {
  return arrayVoc <= controller.maxPvInputVoltage;
}

export function inverterMpptOk(
  stringVmp: number,
  inverter: InverterParams,
): boolean {
  if (inverter.mpptVoltageMax <= 0) return true;
  return stringVmp >= inverter.mpptVoltageMin && stringVmp <= inverter.mpptVoltageMax;
}

export function inverterDcVoltageOk(
  stringVoc: number,
  inverter: InverterParams,
): boolean {
  if (inverter.dcInputVoltageMax <= 0) return true;
  return stringVoc <= inverter.dcInputVoltageMax;
}
