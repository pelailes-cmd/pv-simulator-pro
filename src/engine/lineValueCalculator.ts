/**
 * Per-connection simulation values for the visual layer.
 *
 * The connection power/current/voltage is borrowed from the endpoints'
 * computed values — whichever side carries the "active" payload. We don't
 * attempt independent cable-loss math here; the estimate engine handles
 * cable lengths, this is purely a presentation layer.
 */
import type {
  ComponentSimulationValue,
  Connection,
  ConnectionSimulationValue,
  EquipmentInstance,
  FlowDirection,
  FlowStatus,
  PowerType,
  Project,
} from '@/types';
import { round, safeDiv } from '@/utils/math';

interface LineValueInputs {
  project: Project;
  componentValues: Record<string, ComponentSimulationValue>;
}

export function buildLineValues(
  inputs: LineValueInputs,
): Record<string, ConnectionSimulationValue> {
  const out: Record<string, ConnectionSimulationValue> = {};
  const { project, componentValues } = inputs;
  const byId: Record<string, EquipmentInstance> = {};
  for (const n of project.nodes) byId[n.instance.id] = n.instance;

  for (const c of project.connections) {
    const from = byId[c.fromNodeId];
    const to = byId[c.toNodeId];
    if (!from || !to) continue;
    const fromVal = componentValues[from.id];
    const toVal = componentValues[to.id];

    const power = pickPower(c, from, to, fromVal, toVal);
    const voltage = pickVoltage(c, fromVal, toVal);
    const current = voltage ? safeDiv(power ?? 0, voltage) : pickCurrent(c, fromVal, toVal);
    const direction = computeDirection(c, from, to);
    const status = computeStatus(power, fromVal, toVal);
    const powerType = classify(c, from, to);

    // Lightweight per-cable loss model: 2% of the carried power. Real cable
    // length / size math lives in the estimate engine.
    const lossPercent = c.connectionType === 'GROUND' || c.connectionType === 'DATA' ? 0 : 0.02;

    out[c.id] = {
      connectionId: c.id,
      voltage: voltage ? round(voltage, 1) : undefined,
      current: current ? round(current, 2) : undefined,
      power: power ? round(power, 1) : undefined,
      voltageDrop: voltage ? round(voltage * lossPercent, 2) : undefined,
      lossPercent: round(lossPercent * 100, 1),
      direction,
      status,
      connectionType: c.connectionType,
      powerType,
      notes: describe(from, to),
    };
  }

  return out;
}

function pickPower(
  _c: Connection,
  from: EquipmentInstance,
  to: EquipmentInstance,
  fromVal?: ComponentSimulationValue,
  toVal?: ComponentSimulationValue,
): number | undefined {
  // Use the *source* side's power where one end is clearly upstream.
  if (from.category === 'pv_module') return fromVal?.power;
  if (to.category === 'load') return toVal?.power;
  if (from.category === 'inverter') return fromVal?.power;
  if (to.category === 'inverter') return toVal?.power;
  if (from.category === 'battery' || to.category === 'battery') {
    return (toVal?.power && toVal.power > 0 ? toVal.power : fromVal?.power) ?? undefined;
  }
  return fromVal?.power ?? toVal?.power;
}

function pickVoltage(
  c: Connection,
  fromVal?: ComponentSimulationValue,
  toVal?: ComponentSimulationValue,
): number | undefined {
  if (c.connectionType === 'GROUND' || c.connectionType === 'DATA') return 0;
  return fromVal?.voltage ?? toVal?.voltage;
}

function pickCurrent(
  _c: Connection,
  fromVal?: ComponentSimulationValue,
  toVal?: ComponentSimulationValue,
): number | undefined {
  return fromVal?.current ?? toVal?.current;
}

function computeDirection(
  _c: Connection,
  from: EquipmentInstance,
  to: EquipmentInstance,
): FlowDirection {
  // Battery <-> inverter is bidirectional.
  if (
    (from.category === 'battery' && to.category === 'inverter') ||
    (from.category === 'inverter' && to.category === 'battery') ||
    (from.category === 'battery' && to.category === 'charge_controller') ||
    (from.category === 'charge_controller' && to.category === 'battery')
  ) {
    return 'bidirectional';
  }
  if (from.category === 'grid' && to.category === 'inverter') return 'bidirectional';
  if (from.category === 'inverter' && to.category === 'grid') return 'bidirectional';
  return 'forward';
}

function computeStatus(
  power: number | undefined,
  fromVal?: ComponentSimulationValue,
  toVal?: ComponentSimulationValue,
): FlowStatus {
  if ((!power || power <= 0) && fromVal?.status !== 'overload' && toVal?.status !== 'overload') {
    return 'idle';
  }
  if (fromVal?.status === 'overload' || toVal?.status === 'overload') return 'overload';
  if (fromVal?.status === 'warning' || toVal?.status === 'warning') return 'warning';
  return 'ok';
}

function classify(
  c: Connection,
  from: EquipmentInstance,
  to: EquipmentInstance,
): PowerType {
  if (c.connectionType === 'GROUND') return 'GROUND';
  if (from.category === 'grid' || to.category === 'grid') return 'GRID';
  if (from.category === 'battery' || to.category === 'battery') return 'BATTERY';
  if (c.connectionType === 'DC_POSITIVE' || c.connectionType === 'DC_NEGATIVE') return 'DC';
  return 'AC';
}

function describe(from: EquipmentInstance, to: EquipmentInstance): string {
  return `${from.name} → ${to.name}`;
}
