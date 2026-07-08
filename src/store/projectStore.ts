import { create } from 'zustand';
import type {
  Connection,
  ConnectionType,
  EquipmentDefinition,
  EquipmentInstance,
  EquipmentParams,
  Project,
  SimulationAssumptions,
  SystemType,
  WorkspaceNode,
} from '@/types';
import { DEFAULT_ASSUMPTIONS } from '@/data/defaultAssumptions';
import { PROJECT_TEMPLATES } from '@/data/templates';
import { getDefinition } from '@/data/equipmentLibrary';
import { clonePins } from '@/data/pinTemplates';
import { getStorageAdapter } from './storage';
import { makeId } from '@/utils/ids';
import { snap } from '@/utils/grid';

interface ProjectStoreState {
  projects: Record<string, Project>;
  /** Insertion order, latest first; preserved across edits so the dashboard
   *  doesn't reshuffle on every parameter tweak. */
  order: string[];
  assumptions: SimulationAssumptions;

  // Selectors
  getProject: (id: string) => Project | undefined;
  recentProjects: () => Project[];

  // Project lifecycle
  createProjectFromTemplate: (templateKey: string) => Project;
  createBlankProject: (name?: string, systemType?: SystemType) => Project;
  importProject: (project: Project) => Project;
  deleteProject: (id: string) => void;
  renameProject: (id: string, name: string) => void;
  setSystemType: (id: string, systemType: SystemType) => void;
  updateProjectMeta: (id: string, partial: Partial<Pick<Project, 'customerName' | 'location' | 'description'>>) => void;

  // Node operations
  addNode: (projectId: string, definitionId: string, x: number, y: number) => EquipmentInstance | null;
  moveNode: (projectId: string, nodeId: string, x: number, y: number) => void;
  rotateNode: (projectId: string, nodeId: string) => void;
  duplicateNode: (projectId: string, nodeId: string) => EquipmentInstance | null;
  deleteNode: (projectId: string, nodeId: string) => void;
  updateNodeParams: (projectId: string, nodeId: string, params: Partial<EquipmentParams>) => void;
  renameNode: (projectId: string, nodeId: string, name: string) => void;

  // Connections
  addConnection: (
    projectId: string,
    fromNodeId: string,
    fromPinId: string,
    toNodeId: string,
    toPinId: string,
    connectionType: ConnectionType,
  ) => Connection | null;
  deleteConnection: (projectId: string, connectionId: string) => void;
  setConnectionType: (projectId: string, connectionId: string, connectionType: ConnectionType) => void;

  // Assumptions
  setAssumptions: (assumptions: Partial<SimulationAssumptions>) => void;
  setIrradianceForHour: (hour: number, value: number) => void;
  resetAssumptions: () => void;
}

function nodeFromDefinition(
  def: EquipmentDefinition,
  x: number,
  y: number,
): EquipmentInstance {
  return {
    id: makeId('node'),
    definitionId: def.id,
    category: def.category,
    name: def.name,
    x: snap(x),
    y: snap(y),
    rotation: 0,
    params: JSON.parse(JSON.stringify(def.defaultParams)) as EquipmentParams,
    pins: clonePins(def.pins),
  };
}

function patchProject(
  state: ProjectStoreState,
  id: string,
  patch: (p: Project) => Project,
): Partial<ProjectStoreState> {
  const current = state.projects[id];
  if (!current) return {};
  const next = patch(current);
  next.updatedAt = Date.now();
  return { projects: { ...state.projects, [id]: next } };
}

export const useProjectStore = create<ProjectStoreState>((set, get) => ({
  projects: {},
  order: [],
  assumptions: DEFAULT_ASSUMPTIONS,

  getProject: (id) => get().projects[id],
  recentProjects: () =>
    get()
      .order.map((pid) => get().projects[pid])
      .filter((p): p is Project => Boolean(p)),

  createProjectFromTemplate: (templateKey) => {
    const tpl = PROJECT_TEMPLATES.find((t) => t.key === templateKey);
    const project = tpl ? tpl.build() : PROJECT_TEMPLATES[5]!.build();
    project.createdAt = Date.now();
    project.updatedAt = Date.now();
    set((s) => ({
      projects: { ...s.projects, [project.id]: project },
      order: [project.id, ...s.order.filter((id) => id !== project.id)],
    }));
    return project;
  },

  createBlankProject: (name = 'Untitled Project', systemType = 'custom') => {
    const project: Project = {
      id: makeId('proj'),
      name,
      systemType,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      nodes: [],
      connections: [],
    };
    set((s) => ({
      projects: { ...s.projects, [project.id]: project },
      order: [project.id, ...s.order],
    }));
    return project;
  },

  importProject: (project) => {
    set((s) => ({
      projects: { ...s.projects, [project.id]: project },
      order: [project.id, ...s.order.filter((id) => id !== project.id)],
    }));
    return project;
  },

  deleteProject: (id) =>
    set((s) => {
      const { [id]: _removed, ...rest } = s.projects;
      return { projects: rest, order: s.order.filter((x) => x !== id) };
    }),

  renameProject: (id, name) =>
    set((s) => patchProject(s, id, (p) => ({ ...p, name }))),

  setSystemType: (id, systemType) =>
    set((s) => patchProject(s, id, (p) => ({ ...p, systemType }))),

  updateProjectMeta: (id, partial) =>
    set((s) => patchProject(s, id, (p) => ({ ...p, ...partial }))),

  // ---------- Nodes ----------
  addNode: (projectId, definitionId, x, y) => {
    const def = getDefinition(definitionId);
    if (!def) return null;
    const instance = nodeFromDefinition(def, x, y);
    set((s) =>
      patchProject(s, projectId, (p) => ({
        ...p,
        nodes: [...p.nodes, { instance }],
      })),
    );
    return instance;
  },

  moveNode: (projectId, nodeId, x, y) =>
    set((s) =>
      patchProject(s, projectId, (p) => ({
        ...p,
        nodes: p.nodes.map((n) =>
          n.instance.id === nodeId
            ? { instance: { ...n.instance, x: snap(x), y: snap(y) } }
            : n,
        ),
      })),
    ),

  rotateNode: (projectId, nodeId) =>
    set((s) =>
      patchProject(s, projectId, (p) => ({
        ...p,
        nodes: p.nodes.map((n) => {
          if (n.instance.id !== nodeId) return n;
          const next = ((n.instance.rotation + 90) % 360) as 0 | 90 | 180 | 270;
          return { instance: { ...n.instance, rotation: next } };
        }),
      })),
    ),

  duplicateNode: (projectId, nodeId) => {
    const project = get().projects[projectId];
    const node = project?.nodes.find((n) => n.instance.id === nodeId)?.instance;
    if (!project || !node) return null;
    const dup: EquipmentInstance = {
      ...node,
      id: makeId('node'),
      x: snap(node.x + 40),
      y: snap(node.y + 40),
      pins: clonePins(node.pins),
      params: JSON.parse(JSON.stringify(node.params)) as EquipmentParams,
    };
    set((s) =>
      patchProject(s, projectId, (p) => ({
        ...p,
        nodes: [...p.nodes, { instance: dup }],
      })),
    );
    return dup;
  },

  deleteNode: (projectId, nodeId) =>
    set((s) =>
      patchProject(s, projectId, (p) => ({
        ...p,
        nodes: p.nodes.filter((n) => n.instance.id !== nodeId),
        connections: p.connections.filter(
          (c) => c.fromNodeId !== nodeId && c.toNodeId !== nodeId,
        ),
      })),
    ),

  updateNodeParams: (projectId, nodeId, params) =>
    set((s) =>
      patchProject(s, projectId, (p) => ({
        ...p,
        nodes: p.nodes.map((n) => {
          if (n.instance.id !== nodeId) return n;
          const merged = { ...n.instance.params, ...params } as EquipmentParams;
          return { instance: { ...n.instance, params: merged } };
        }),
      })),
    ),

  renameNode: (projectId, nodeId, name) =>
    set((s) =>
      patchProject(s, projectId, (p) => ({
        ...p,
        nodes: p.nodes.map((n) =>
          n.instance.id === nodeId
            ? { instance: { ...n.instance, name } }
            : n,
        ),
      })),
    ),

  // ---------- Connections ----------
  addConnection: (projectId, fromNodeId, fromPinId, toNodeId, toPinId, connectionType) => {
    if (fromNodeId === toNodeId && fromPinId === toPinId) return null;
    const project = get().projects[projectId];
    if (!project) return null;
    const exists = project.connections.some(
      (c) =>
        (c.fromNodeId === fromNodeId && c.fromPinId === fromPinId && c.toNodeId === toNodeId && c.toPinId === toPinId) ||
        (c.fromNodeId === toNodeId && c.fromPinId === toPinId && c.toNodeId === fromNodeId && c.toPinId === fromPinId),
    );
    if (exists) return null;
    const conn: Connection = {
      id: makeId('conn'),
      fromNodeId,
      fromPinId,
      toNodeId,
      toPinId,
      connectionType,
      status: 'ok',
    };
    set((s) =>
      patchProject(s, projectId, (p) => ({
        ...p,
        connections: [...p.connections, conn],
      })),
    );
    return conn;
  },

  deleteConnection: (projectId, connectionId) =>
    set((s) =>
      patchProject(s, projectId, (p) => ({
        ...p,
        connections: p.connections.filter((c) => c.id !== connectionId),
      })),
    ),

  setConnectionType: (projectId, connectionId, connectionType) =>
    set((s) =>
      patchProject(s, projectId, (p) => ({
        ...p,
        connections: p.connections.map((c) =>
          c.id === connectionId ? { ...c, connectionType } : c,
        ),
      })),
    ),

  // ---------- Assumptions ----------
  setAssumptions: (partial) =>
    set((s) => ({ assumptions: { ...s.assumptions, ...partial } })),

  setIrradianceForHour: (hour, value) =>
    set((s) => ({
      assumptions: {
        ...s.assumptions,
        irradianceByHour: { ...s.assumptions.irradianceByHour, [hour]: value },
      },
    })),

  resetAssumptions: () => set({ assumptions: DEFAULT_ASSUMPTIONS }),
}));

/** Convenience helpers for use outside React. */
export function selectProject(id: string): Project | undefined {
  return useProjectStore.getState().getProject(id);
}

export function findNode(project: Project, nodeId: string): WorkspaceNode | undefined {
  return project.nodes.find((n) => n.instance.id === nodeId);
}

/**
 * Hydrate the store from the current storage adapter. Safe to call from
 * `app/_layout.tsx`. With the default in-memory adapter this is a no-op;
 * swap the adapter for AsyncStorage and it loads persisted state.
 */
export async function hydrateStore(): Promise<void> {
  const adapter = getStorageAdapter();
  const [projects, order, assumptions] = await Promise.all([
    adapter.loadProjects(),
    adapter.loadOrder(),
    adapter.loadAssumptions(),
  ]);
  useProjectStore.setState({
    projects,
    order,
    assumptions: assumptions ?? DEFAULT_ASSUMPTIONS,
  });
}

/**
 * Persist on every change. Lazily started so tests stay fast — call once
 * from `app/_layout.tsx` if you want write-through persistence.
 */
export function startStorePersistence(): () => void {
  const adapter = getStorageAdapter();
  return useProjectStore.subscribe((state) => {
    void adapter.saveProjects(state.projects);
    void adapter.saveOrder(state.order);
    void adapter.saveAssumptions(state.assumptions);
  });
}
