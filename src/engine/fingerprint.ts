import type { Project } from '@/types';

/**
 * Cheap, deterministic fingerprint for change detection.
 *
 * Compares node count + connection count + a position+param hash. Good enough
 * to answer "did the workspace change since the last estimate was built?".
 */
export function fingerprintProject(project: Project): string {
  const nodePart = project.nodes
    .map((n) => `${n.instance.id}:${n.instance.x},${n.instance.y}:${JSON.stringify(n.instance.params)}`)
    .join('|');
  const connPart = project.connections
    .map((c) => `${c.fromNodeId}.${c.fromPinId}->${c.toNodeId}.${c.toPinId}`)
    .join('|');
  return hash(`${project.systemType}::${nodePart}::${connPart}`);
}

function hash(s: string): string {
  // djb2 — small, fast, no allocations.
  let h = 5381;
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  }
  return (h >>> 0).toString(36);
}
