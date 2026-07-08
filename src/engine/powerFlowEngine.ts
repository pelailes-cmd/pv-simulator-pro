/**
 * Power-flow graph builder.
 *
 * Walks a project's connections and produces directed `PowerFlowPath`s from
 * source nodes (PV, battery on discharge, grid, generator) to sink nodes
 * (loads, battery on charge, grid on export). The result drives the
 * stage-by-stage visual animation.
 *
 * The algorithm is intentionally simple — BFS over the connection graph
 * starting at every source. It does not do mesh-current analysis; the
 * existing simulation engine produces the headline electrical values, and
 * here we just attribute those to specific edges so the UI can highlight
 * the right line at the right time.
 */
import type {
  Connection,
  EquipmentCategory,
  EquipmentInstance,
  PowerFlowPath,
  PowerType,
  Project,
} from '@/types';
import { makeId } from '@/utils/ids';

interface Adjacency {
  /** node id → list of (neighbour node id, connection id, connection type) */
  out: Record<string, Array<{ to: string; connectionId: string; conn: Connection }>>;
}

const SOURCE_CATEGORIES: EquipmentCategory[] = ['pv_module', 'grid', 'generator'];
const SINK_CATEGORIES: EquipmentCategory[] = ['load', 'battery'];

export function buildAdjacency(project: Project): Adjacency {
  const out: Adjacency['out'] = {};
  for (const c of project.connections) {
    if (c.connectionType === 'GROUND' || c.connectionType === 'DATA') continue;
    (out[c.fromNodeId] ||= []).push({ to: c.toNodeId, connectionId: c.id, conn: c });
    (out[c.toNodeId] ||= []).push({ to: c.fromNodeId, connectionId: c.id, conn: c });
  }
  return { out };
}

export interface PowerFlowOptions {
  /** When set, batteries are treated as sources (discharging). Otherwise as
   *  sinks. Both can be enabled if the simulation step models bidirectional
   *  battery behaviour. */
  batteryDischarging?: boolean;
  /** When set, the grid is treated as a sink for export. */
  gridExporting?: boolean;
}

export function buildPowerFlowPaths(
  project: Project,
  options: PowerFlowOptions = {},
): PowerFlowPath[] {
  const byId: Record<string, EquipmentInstance> = {};
  for (const n of project.nodes) byId[n.instance.id] = n.instance;

  const adj = buildAdjacency(project);
  const paths: PowerFlowPath[] = [];

  // Source nodes
  const sourceIds: string[] = [];
  for (const n of project.nodes) {
    if (SOURCE_CATEGORIES.includes(n.instance.category)) sourceIds.push(n.instance.id);
    if (options.batteryDischarging && n.instance.category === 'battery') sourceIds.push(n.instance.id);
  }

  // For each source, BFS until we hit a sink. Each completed walk becomes a
  // PowerFlowPath. Multiple sinks reachable from one source yield multiple
  // paths (e.g. PV → inverter → load AND PV → controller → battery).
  for (const sourceId of sourceIds) {
    const queue: Array<{ node: string; trail: string[]; conns: string[] }> = [
      { node: sourceId, trail: [sourceId], conns: [] },
    ];
    const seen = new Set<string>([sourceId]);
    while (queue.length) {
      const { node, trail, conns } = queue.shift()!;
      const inst = byId[node];
      if (!inst) continue;
      const isSink =
        node !== sourceId &&
        (SINK_CATEGORIES.includes(inst.category) ||
          (options.gridExporting && inst.category === 'grid'));
      if (isSink) {
        paths.push({
          id: makeId('path'),
          sourceNodeId: sourceId,
          targetNodeId: node,
          connectionIds: conns,
          nodeIds: trail,
          direction: 'forward',
          powerType: classifyPath(byId[sourceId]!, inst, trail.length),
        });
        continue;
      }
      for (const edge of adj.out[node] ?? []) {
        if (seen.has(edge.to)) continue;
        seen.add(edge.to);
        queue.push({ node: edge.to, trail: [...trail, edge.to], conns: [...conns, edge.connectionId] });
      }
    }
  }

  return dedupePaths(paths);
}

/** Each connectionId set should only appear once. */
function dedupePaths(paths: PowerFlowPath[]): PowerFlowPath[] {
  const seen = new Set<string>();
  const out: PowerFlowPath[] = [];
  for (const p of paths) {
    const key = `${p.sourceNodeId}->${p.targetNodeId}:${p.connectionIds.join('.')}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(p);
  }
  return out;
}

function classifyPath(
  source: EquipmentInstance,
  target: EquipmentInstance,
  _length: number,
): PowerType {
  if (source.category === 'grid' || target.category === 'grid') return 'GRID';
  if (source.category === 'battery' || target.category === 'battery') return 'BATTERY';
  if (target.category === 'load') {
    const params = target.params as { currentMode?: 'AC' | 'DC' };
    return params.currentMode === 'DC' ? 'DC' : 'AC';
  }
  if (source.category === 'pv_module') return 'DC';
  return 'AC';
}

/** True if a project has at least one valid source→sink path. */
export function hasAnyPath(project: Project): boolean {
  return buildPowerFlowPaths(project).length > 0;
}
