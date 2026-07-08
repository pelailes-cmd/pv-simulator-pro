import type {
  BatteryParams,
  EquipmentInstance,
  InverterParams,
  LoadParams,
  Project,
  ProtectionParams,
  ProtectionSuggestion,
  PvModuleParams,
  SimulationAssumptions,
  SimulationResult,
  ValidationError,
} from '@/types';
import {
  backupHours,
  batteryBankAh,
  batteryBankCapacityWh,
  batteryBankVoltage,
  batteryUsableWh,
  combinedEfficiencyFactor,
  inverterOutputW,
  loadCurrentA,
  pvArrayImp,
  pvArrayIsc,
  pvArrayPowerW,
  pvArrayTotalW,
  pvOutputAtHour,
  pvStringVmp,
  pvStringVoc,
  suggestedBreakerA,
} from './electricalFormulas';
import { hasBlockingErrors, validateProject } from './validationEngine';
import { buildCustomerSummary } from './customerSummary';
import { round } from '@/utils/math';

const SUPPORTED_HOURS = [6, 8, 10, 12, 14, 16, 18];

export interface SimulationInput {
  project: Project;
  assumptions: SimulationAssumptions;
}

export function runSimulation({ project, assumptions }: SimulationInput): SimulationResult {
  const issues = validateProject(project);
  const errors = issues.filter((i) => i.severity === 'error');
  const warnings = issues.filter((i) => i.severity !== 'error');
  const blocked = hasBlockingErrors(issues);

  const pvInstances = collect(project, 'pv_module');
  const inverters = collect(project, 'inverter');
  const batteries = collect(project, 'battery');
  const loads = collect(project, 'load');
  const protections = collect(project, 'protection');

  // ---------- PV array totals ----------
  const totalPvW = pvInstances.reduce((s, n) => s + pvArrayTotalW(n.params as PvModuleParams), 0);
  const stringVoltageVmp = pvInstances.length
    ? Math.max(...pvInstances.map((n) => pvStringVmp(n.params as PvModuleParams)))
    : 0;
  const stringVoltageVoc = pvInstances.length
    ? Math.max(...pvInstances.map((n) => pvStringVoc(n.params as PvModuleParams)))
    : 0;
  const stringCurrentImp = pvInstances.length
    ? Math.max(...pvInstances.map((n) => (n.params as PvModuleParams).imp))
    : 0;
  const stringCurrentIsc = pvInstances.length
    ? Math.max(...pvInstances.map((n) => (n.params as PvModuleParams).isc))
    : 0;
  const arrayCurrentImp = pvInstances.reduce((s, n) => s + pvArrayImp(n.params as PvModuleParams), 0);
  const arrayCurrentIsc = pvInstances.reduce((s, n) => s + pvArrayIsc(n.params as PvModuleParams), 0);
  const arrayPowerW = pvInstances.reduce((s, n) => s + pvArrayPowerW(n.params as PvModuleParams), 0);

  const hourlyEstimateW: Record<number, number> = {};
  for (const hour of SUPPORTED_HOURS) {
    hourlyEstimateW[hour] = round(pvOutputAtHour(totalPvW, hour, assumptions), 1);
  }
  // Also include the selected hour if it's not one of the defaults.
  if (!(assumptions.selectedHour in hourlyEstimateW)) {
    hourlyEstimateW[assumptions.selectedHour] = round(
      pvOutputAtHour(totalPvW, assumptions.selectedHour, assumptions),
      1,
    );
  }
  const selectedHourW = pvOutputAtHour(totalPvW, assumptions.selectedHour, assumptions);

  // ---------- Loads ----------
  const perLoadCurrentA: Record<string, number> = {};
  let totalLoadW = 0;
  let criticalLoadW = 0;
  let acLoadW = 0;
  let dcLoadW = 0;
  let firstLoadCurrent: number | undefined;
  for (const load of loads) {
    const p = load.params as LoadParams;
    const current = loadCurrentA(p);
    perLoadCurrentA[load.id] = round(current, 2);
    if (firstLoadCurrent === undefined) firstLoadCurrent = current;
    totalLoadW += p.powerW;
    if (p.critical) criticalLoadW += p.powerW;
    if (p.currentMode === 'AC') acLoadW += p.powerW;
    else dcLoadW += p.powerW;
  }

  // ---------- Inverter & headline output ----------
  let inverterResult: SimulationResult['inverter'];
  let primaryInverter: EquipmentInstance | undefined;
  if (inverters.length > 0) {
    primaryInverter = pickPrimaryInverter(inverters);
    const p = primaryInverter.params as InverterParams;
    const pvInputW = selectedHourW;
    const outputW = inverterOutputW(pvInputW, p);
    const lossW = Math.max(0, pvInputW - outputW);
    const loading = p.ratedAcOutputW > 0 ? (outputW / p.ratedAcOutputW) * 100 : 0;
    inverterResult = {
      ratedW: p.ratedAcOutputW,
      pvInputPowerW: round(pvInputW, 1),
      outputW: round(outputW, 1),
      loadingPercent: round(loading, 1),
      efficiencyLossW: round(lossW, 1),
    };
  }

  // ---------- Battery ----------
  let batteryResult: SimulationResult['battery'];
  if (batteries.length > 0) {
    // Aggregate Wh across all bank instances. Voltage uses the first bank as
    // representative; mismatched packs are flagged by the validator already.
    const firstBattery = batteries[0]!.params as BatteryParams;
    const bankVoltage = batteryBankVoltage(firstBattery);
    const bankAh = batteries.reduce((s, b) => s + batteryBankAh(b.params as BatteryParams), 0);
    const wh = batteries.reduce((s, b) => s + batteryBankCapacityWh(b.params as BatteryParams), 0);
    const usable = batteries.reduce((s, b) => s + batteryUsableWh(b.params as BatteryParams), 0);
    const backup = totalLoadW > 0 ? backupHours(usable, totalLoadW) : 0;
    batteryResult = {
      bankVoltage,
      bankCapacityAh: round(bankAh, 1),
      bankCapacityWh: round(wh, 1),
      usableWh: round(usable, 1),
      estimatedBackupHours: round(backup, 2),
    };
  }

  // ---------- Protections ----------
  const protectionSuggestions: ProtectionSuggestion[] = [];
  for (const load of loads) {
    const p = load.params as LoadParams;
    const continuous = loadCurrentA(p);
    const suggested = suggestedBreakerA(continuous);
    let met: boolean | undefined;
    const matching = protections.find((prot) => {
      const pp = prot.params as ProtectionParams;
      const sameDomain =
        (p.currentMode === 'AC' && (pp.acDcRating === 'AC' || pp.acDcRating === 'AC_DC')) ||
        (p.currentMode === 'DC' && (pp.acDcRating === 'DC' || pp.acDcRating === 'AC_DC'));
      return sameDomain;
    });
    if (matching) {
      const pp = matching.params as ProtectionParams;
      met = pp.ratedCurrentA >= suggested * 0.9;
    }
    protectionSuggestions.push({
      forNodeId: load.id,
      forNodeName: load.name,
      continuousCurrentA: round(continuous, 2),
      suggestedBreakerA: round(suggested, 2),
      meetsSpec: met,
      message: `Continuous ${round(continuous, 2)} A → size breaker at ≥ ${round(suggested, 2)} A (×1.25).`,
    });
  }

  // ---------- Final headline numbers ----------
  const systemEff = combinedEfficiencyFactor(assumptions);
  const netUsable = inverterResult
    ? Math.min(selectedHourW * (((primaryInverter!.params as InverterParams).efficiency) / 100), inverterResult.ratedW)
    : selectedHourW * systemEff;

  const partial: Omit<SimulationResult, 'customerSummary'> = {
    ok: !blocked,
    systemType: project.systemType,
    pv: {
      totalPvW: round(totalPvW, 1),
      stringVoltageVmp: round(stringVoltageVmp, 1),
      stringVoltageVoc: round(stringVoltageVoc, 1),
      stringCurrentImp: round(stringCurrentImp, 2),
      stringCurrentIsc: round(stringCurrentIsc, 2),
      arrayCurrentImp: round(arrayCurrentImp, 2),
      arrayCurrentIsc: round(arrayCurrentIsc, 2),
      arrayPowerW: round(arrayPowerW, 1),
      hourlyEstimateW,
      selectedHourW: round(selectedHourW, 1),
    },
    inverter: inverterResult,
    battery: batteryResult,
    loads: {
      totalLoadW: round(totalLoadW, 1),
      criticalLoadW: round(criticalLoadW, 1),
      acLoadW: round(acLoadW, 1),
      dcLoadW: round(dcLoadW, 1),
      primaryLoadCurrentA: firstLoadCurrent !== undefined ? round(firstLoadCurrent, 2) : undefined,
      perLoadCurrentA,
    },
    protections: protectionSuggestions,
    systemLossPercent: round((1 - systemEff) * 100, 1),
    netUsableOutputW: round(netUsable, 1),
    warnings,
    errors,
  };

  return { ...partial, customerSummary: buildCustomerSummary(project, partial) };
}

function collect(project: Project, category: string): EquipmentInstance[] {
  return project.nodes.filter((n) => n.instance.category === category).map((n) => n.instance);
}

function pickPrimaryInverter(inverters: EquipmentInstance[]): EquipmentInstance {
  // Prefer hybrid > grid_tie > off_grid > direct > ups
  const order: Record<string, number> = { hybrid: 0, grid_tie: 1, off_grid: 2, direct: 3, ups: 4 };
  return [...inverters].sort((a, b) => {
    const ax = order[(a.params as InverterParams).inverterType] ?? 99;
    const bx = order[(b.params as InverterParams).inverterType] ?? 99;
    return ax - bx;
  })[0]!;
}

export type { ValidationError };
