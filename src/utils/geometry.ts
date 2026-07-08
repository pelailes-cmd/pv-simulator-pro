import type { EquipmentInstance } from '@/types';
import { getDefinition } from '@/data/equipmentLibrary';
import { GRID_SIZE } from './grid';

/**
 * Pure geometry for workspace nodes. Both the SVG renderer and the takeoff
 * engine import these so the engine stays free of UI dependencies.
 */

export function nodeBox(instance: EquipmentInstance): { w: number; h: number } {
  const def = getDefinition(instance.definitionId);
  const w = (def?.width ?? 4) * GRID_SIZE;
  const h = (def?.height ?? 4) * GRID_SIZE;
  return { w, h };
}

export function pinPosition(
  instance: EquipmentInstance,
  pinId: string,
): { x: number; y: number } | null {
  const pin = instance.pins.find((p) => p.id === pinId);
  if (!pin) return null;
  const { w, h } = nodeBox(instance);
  return { x: instance.x + pin.x * w, y: instance.y + pin.y * h };
}
