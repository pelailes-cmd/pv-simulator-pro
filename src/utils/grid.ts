export const GRID_SIZE = 20;

export function snap(value: number, grid = GRID_SIZE): number {
  return Math.round(value / grid) * grid;
}

export function snapPoint(
  x: number,
  y: number,
  grid = GRID_SIZE,
): { x: number; y: number } {
  return { x: snap(x, grid), y: snap(y, grid) };
}

/** Distance between two points; used to detect tap hits on pins. */
export function distance(
  ax: number,
  ay: number,
  bx: number,
  by: number,
): number {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}
