import type { EquipmentInstance, PinDefinition, Project, ValidationError } from '@/types';
import { makeId } from '@/utils/ids';

/**
 * Shared, pre-computed context passed to every validation rule. Building it
 * once means each rule is O(n) over its own concern rather than O(n²) over
 * the whole project.
 */
export interface ValidationContext {
  project: Project;
  byId: Record<string, EquipmentInstance>;
  byCategory: {
    pv_module: EquipmentInstance[];
    inverter: EquipmentInstance[];
    charge_controller: EquipmentInstance[];
    battery: EquipmentInstance[];
    load: EquipmentInstance[];
    protection: EquipmentInstance[];
    grid: EquipmentInstance[];
    generator: EquipmentInstance[];
    meter: EquipmentInstance[];
    combiner: EquipmentInstance[];
    distribution: EquipmentInstance[];
  };
  /** Set of `${nodeId}::${pinId}` keys for every wired endpoint. */
  connectedPinKeys: Set<string>;
}

export function buildContext(project: Project): ValidationContext {
  const ctx: ValidationContext = {
    project,
    byId: {},
    byCategory: {
      pv_module: [],
      inverter: [],
      charge_controller: [],
      battery: [],
      load: [],
      protection: [],
      grid: [],
      generator: [],
      meter: [],
      combiner: [],
      distribution: [],
    },
    connectedPinKeys: new Set(),
  };
  for (const n of project.nodes) {
    const inst = n.instance;
    ctx.byId[inst.id] = inst;
    ctx.byCategory[inst.category].push(inst);
  }
  for (const c of project.connections) {
    ctx.connectedPinKeys.add(`${c.fromNodeId}::${c.fromPinId}`);
    ctx.connectedPinKeys.add(`${c.toNodeId}::${c.toPinId}`);
  }
  return ctx;
}

export function findPin(inst: EquipmentInstance, pinId: string): PinDefinition | undefined {
  return inst.pins.find((p) => p.id === pinId);
}

export function err(
  code: string,
  message: string,
  opts: Partial<ValidationError> = {},
): ValidationError {
  return { id: makeId('err'), severity: 'error', code, message, ...opts };
}

export function warn(
  code: string,
  message: string,
  opts: Partial<ValidationError> = {},
): ValidationError {
  return { id: makeId('warn'), severity: 'warning', code, message, ...opts };
}
