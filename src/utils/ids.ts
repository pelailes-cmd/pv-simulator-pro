/**
 * Tiny dependency-free unique id generator.
 *
 * We avoid `uuid` etc. to keep the Expo Go bundle small. The combination of
 * `Date.now()` + an incrementing counter + Math.random base36 is unique enough
 * for a single-device simulator's worth of nodes and connections.
 */

let counter = 0;

export function makeId(prefix = 'id'): string {
  counter = (counter + 1) % 1_000_000;
  const t = Date.now().toString(36);
  const r = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${t}${counter.toString(36)}${r}`;
}
