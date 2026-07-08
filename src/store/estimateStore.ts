import { create } from 'zustand';
import type {
  CostItem,
  CostItemStatus,
  EstimateRevision,
  EstimateSettings,
  LaborItem,
  MaterialDatabaseItem,
  Money,
  Project,
  ServiceItem,
  ToolItem,
} from '@/types';
import { DEFAULT_ESTIMATE_SETTINGS } from '@/data/estimateDefaults';
import { MATERIAL_PRICE_DATABASE, findMaterial } from '@/data/materialPriceDatabase';
import { buildEstimate } from '@/engine/estimateEngine';
import { fingerprintProject } from '@/engine/fingerprint';
import { recalcLaborItem } from '@/engine/laborEstimateEngine';
import { makeId } from '@/utils/ids';

/**
 * Per-project estimate workspace.
 *
 * The estimate is *not* a derived value computed on every render — building
 * it walks the entire project and is non-trivial. Instead, we store the
 * latest revision and a small set of user overrides; the controller hook
 * regenerates only when the user asks ("Generate"/"Refresh from workspace").
 *
 * Multiple revisions per project are kept so the user can compare Draft vs.
 * Revision 1, etc.
 */
interface PerProjectEstimateState {
  settings: EstimateSettings;
  revisions: EstimateRevision[];
  /** id of the active revision (the one screens render). */
  activeRevisionId: string | null;
  /** Manual rows preserved across regenerations. */
  manualCostItems: CostItem[];
  manualLabor: LaborItem[];
  manualTools: ToolItem[];
  manualServices: ServiceItem[];
  /** Status overrides keyed by materialId or itemCode. */
  statusOverrides: Record<string, CostItemStatus>;
  /** Per-key unit cost overrides — survive regeneration. */
  unitCostOverrides: Record<string, number>;
  /** Per-labor-role overrides preserved across regenerations. */
  laborOverrides: Record<string, Partial<LaborItem>>;
}

interface EstimateStoreState {
  /** Material-DB overrides applied app-wide (price book). */
  materialOverrides: Record<string, MaterialDatabaseItem>;
  /** Per-project estimate state. */
  byProject: Record<string, PerProjectEstimateState>;

  // ---- Selectors ----
  getOrInit: (projectId: string) => PerProjectEstimateState;
  getActiveRevision: (projectId: string) => EstimateRevision | null;
  isStale: (project: Project) => boolean;
  resolveMaterial: (id: string) => MaterialDatabaseItem | undefined;
  fullMaterialList: () => MaterialDatabaseItem[];

  // ---- Settings ----
  updateSettings: (projectId: string, partial: Partial<EstimateSettings>) => void;
  resetSettings: (projectId: string) => void;

  // ---- Material price book ----
  upsertMaterial: (item: MaterialDatabaseItem) => void;
  removeMaterial: (id: string) => void;
  setMaterialUnitCost: (id: string, unitCost: Money) => void;

  // ---- Manual rows ----
  addManualItem: (projectId: string, item: CostItem) => void;
  updateManualItem: (projectId: string, id: string, patch: Partial<CostItem>) => void;
  removeManualItem: (projectId: string, id: string) => void;
  addManualLabor: (projectId: string, item: LaborItem) => void;
  updateManualLabor: (projectId: string, id: string, patch: Partial<LaborItem>) => void;
  removeManualLabor: (projectId: string, id: string) => void;
  addManualTool: (projectId: string, item: ToolItem) => void;
  removeManualTool: (projectId: string, id: string) => void;
  addManualService: (projectId: string, item: ServiceItem) => void;
  removeManualService: (projectId: string, id: string) => void;

  // ---- Overrides ----
  setStatusOverride: (projectId: string, key: string, status: CostItemStatus) => void;
  setUnitCostOverride: (projectId: string, key: string, cost: Money) => void;
  setLaborRoleOverride: (projectId: string, role: string, patch: Partial<LaborItem>) => void;
  clearOverrides: (projectId: string) => void;

  // ---- Revision lifecycle ----
  generateEstimate: (project: Project, label?: string) => EstimateRevision;
  refreshActiveRevision: (project: Project) => EstimateRevision | null;
  setActiveRevision: (projectId: string, revisionId: string) => void;
  duplicateRevisionAsNew: (projectId: string, label: string) => EstimateRevision | null;
  removeRevision: (projectId: string, revisionId: string) => void;
}

function blankPerProject(): PerProjectEstimateState {
  return {
    settings: { ...DEFAULT_ESTIMATE_SETTINGS, tax: { ...DEFAULT_ESTIMATE_SETTINGS.tax }, markup: { ...DEFAULT_ESTIMATE_SETTINGS.markup } },
    revisions: [],
    activeRevisionId: null,
    manualCostItems: [],
    manualLabor: [],
    manualTools: [],
    manualServices: [],
    statusOverrides: {},
    unitCostOverrides: {},
    laborOverrides: {},
  };
}

function patchProject(
  state: EstimateStoreState,
  projectId: string,
  fn: (s: PerProjectEstimateState) => PerProjectEstimateState,
): Partial<EstimateStoreState> {
  const current = state.byProject[projectId] ?? blankPerProject();
  return { byProject: { ...state.byProject, [projectId]: fn(current) } };
}

export const useEstimateStore = create<EstimateStoreState>((set, get) => ({
  materialOverrides: {},
  byProject: {},

  // ---------- selectors ----------
  getOrInit: (projectId) => {
    const slot = get().byProject[projectId];
    if (slot) return slot;
    const fresh = blankPerProject();
    set((s) => ({ byProject: { ...s.byProject, [projectId]: fresh } }));
    return fresh;
  },

  getActiveRevision: (projectId) => {
    const slot = get().byProject[projectId];
    if (!slot || !slot.activeRevisionId) return null;
    return slot.revisions.find((r) => r.id === slot.activeRevisionId) ?? null;
  },

  isStale: (project) => {
    const slot = get().byProject[project.id];
    const active = slot && slot.activeRevisionId
      ? slot.revisions.find((r) => r.id === slot.activeRevisionId)
      : undefined;
    if (!active) return false;
    return active.workspaceFingerprint !== fingerprintProject(project);
  },

  resolveMaterial: (id) => {
    return get().materialOverrides[id] ?? findMaterial(id);
  },

  fullMaterialList: () => {
    const overrides = get().materialOverrides;
    return MATERIAL_PRICE_DATABASE.map((m) => overrides[m.id] ?? m).concat(
      Object.values(overrides).filter((m) => !MATERIAL_PRICE_DATABASE.some((b) => b.id === m.id)),
    );
  },

  // ---------- settings ----------
  updateSettings: (projectId, partial) =>
    set((s) =>
      patchProject(s, projectId, (p) => ({
        ...p,
        settings: {
          ...p.settings,
          ...partial,
          tax: { ...p.settings.tax, ...(partial.tax ?? {}) },
          markup: { ...p.settings.markup, ...(partial.markup ?? {}) },
        },
      })),
    ),

  resetSettings: (projectId) =>
    set((s) =>
      patchProject(s, projectId, (p) => ({
        ...p,
        settings: { ...DEFAULT_ESTIMATE_SETTINGS },
      })),
    ),

  // ---------- material price book ----------
  upsertMaterial: (item) =>
    set((s) => ({ materialOverrides: { ...s.materialOverrides, [item.id]: item } })),

  removeMaterial: (id) =>
    set((s) => {
      const { [id]: _, ...rest } = s.materialOverrides;
      return { materialOverrides: rest };
    }),

  setMaterialUnitCost: (id, unitCost) =>
    set((s) => {
      const existing = s.materialOverrides[id] ?? findMaterial(id);
      if (!existing) return {};
      return {
        materialOverrides: {
          ...s.materialOverrides,
          [id]: { ...existing, defaultUnitCost: unitCost },
        },
      };
    }),

  // ---------- manual rows ----------
  addManualItem: (projectId, item) =>
    set((s) => patchProject(s, projectId, (p) => ({ ...p, manualCostItems: [...p.manualCostItems, item] }))),

  updateManualItem: (projectId, id, patch) =>
    set((s) =>
      patchProject(s, projectId, (p) => ({
        ...p,
        manualCostItems: p.manualCostItems.map((it) => {
          if (it.id !== id) return it;
          const merged = { ...it, ...patch };
          merged.amount = merged.quantity * merged.unitCost;
          return merged;
        }),
      })),
    ),

  removeManualItem: (projectId, id) =>
    set((s) =>
      patchProject(s, projectId, (p) => ({
        ...p,
        manualCostItems: p.manualCostItems.filter((it) => it.id !== id),
      })),
    ),

  addManualLabor: (projectId, item) =>
    set((s) => patchProject(s, projectId, (p) => ({ ...p, manualLabor: [...p.manualLabor, item] }))),

  updateManualLabor: (projectId, id, patch) =>
    set((s) =>
      patchProject(s, projectId, (p) => ({
        ...p,
        manualLabor: p.manualLabor.map((it) => (it.id === id ? recalcLaborItem({ ...it, ...patch }) : it)),
      })),
    ),

  removeManualLabor: (projectId, id) =>
    set((s) =>
      patchProject(s, projectId, (p) => ({
        ...p,
        manualLabor: p.manualLabor.filter((it) => it.id !== id),
      })),
    ),

  addManualTool: (projectId, item) =>
    set((s) => patchProject(s, projectId, (p) => ({ ...p, manualTools: [...p.manualTools, item] }))),

  removeManualTool: (projectId, id) =>
    set((s) =>
      patchProject(s, projectId, (p) => ({
        ...p,
        manualTools: p.manualTools.filter((it) => it.id !== id),
      })),
    ),

  addManualService: (projectId, item) =>
    set((s) => patchProject(s, projectId, (p) => ({ ...p, manualServices: [...p.manualServices, item] }))),

  removeManualService: (projectId, id) =>
    set((s) =>
      patchProject(s, projectId, (p) => ({
        ...p,
        manualServices: p.manualServices.filter((it) => it.id !== id),
      })),
    ),

  // ---------- overrides ----------
  setStatusOverride: (projectId, key, status) =>
    set((s) =>
      patchProject(s, projectId, (p) => ({
        ...p,
        statusOverrides: { ...p.statusOverrides, [key]: status },
      })),
    ),

  setUnitCostOverride: (projectId, key, cost) =>
    set((s) =>
      patchProject(s, projectId, (p) => ({
        ...p,
        unitCostOverrides: { ...p.unitCostOverrides, [key]: cost },
      })),
    ),

  setLaborRoleOverride: (projectId, role, patch) =>
    set((s) =>
      patchProject(s, projectId, (p) => ({
        ...p,
        laborOverrides: { ...p.laborOverrides, [role]: { ...(p.laborOverrides[role] ?? {}), ...patch } },
      })),
    ),

  clearOverrides: (projectId) =>
    set((s) =>
      patchProject(s, projectId, (p) => ({
        ...p,
        statusOverrides: {},
        unitCostOverrides: {},
        laborOverrides: {},
      })),
    ),

  // ---------- revisions ----------
  generateEstimate: (project, label) => {
    const slot = get().getOrInit(project.id);
    const resolver = { find: (id: string) => get().resolveMaterial(id) };
    const revision = buildEstimate({
      project,
      settings: slot.settings,
      manualCostItems: slot.manualCostItems,
      manualLabor: slot.manualLabor,
      manualTools: slot.manualTools,
      manualServices: slot.manualServices,
      statusOverrides: slot.statusOverrides,
      unitCostOverrides: slot.unitCostOverrides,
      laborOverrides: slot.laborOverrides,
      materialResolver: resolver,
      label: label ?? nextRevisionLabel(slot.revisions),
    });
    set((s) =>
      patchProject(s, project.id, (p) => ({
        ...p,
        revisions: [...p.revisions, revision],
        activeRevisionId: revision.id,
      })),
    );
    return revision;
  },

  refreshActiveRevision: (project) => {
    const slot = get().byProject[project.id];
    if (!slot || !slot.activeRevisionId) return null;
    const idx = slot.revisions.findIndex((r) => r.id === slot.activeRevisionId);
    if (idx === -1) return null;
    const resolver = { find: (id: string) => get().resolveMaterial(id) };
    const fresh = buildEstimate({
      project,
      settings: slot.settings,
      manualCostItems: slot.manualCostItems,
      manualLabor: slot.manualLabor,
      manualTools: slot.manualTools,
      manualServices: slot.manualServices,
      statusOverrides: slot.statusOverrides,
      unitCostOverrides: slot.unitCostOverrides,
      laborOverrides: slot.laborOverrides,
      materialResolver: resolver,
      label: slot.revisions[idx]!.label,
    });
    // Refresh in place — keep the same id so screens stay anchored.
    fresh.id = slot.revisions[idx]!.id;
    set((s) =>
      patchProject(s, project.id, (p) => ({
        ...p,
        revisions: p.revisions.map((r) => (r.id === fresh.id ? fresh : r)),
      })),
    );
    return fresh;
  },

  setActiveRevision: (projectId, revisionId) =>
    set((s) => patchProject(s, projectId, (p) => ({ ...p, activeRevisionId: revisionId }))),

  duplicateRevisionAsNew: (projectId, label) => {
    const slot = get().byProject[projectId];
    if (!slot || !slot.activeRevisionId) return null;
    const active = slot.revisions.find((r) => r.id === slot.activeRevisionId);
    if (!active) return null;
    const clone: EstimateRevision = { ...active, id: makeId('rev'), label, createdAt: Date.now() };
    set((s) =>
      patchProject(s, projectId, (p) => ({
        ...p,
        revisions: [...p.revisions, clone],
        activeRevisionId: clone.id,
      })),
    );
    return clone;
  },

  removeRevision: (projectId, revisionId) =>
    set((s) =>
      patchProject(s, projectId, (p) => {
        const revisions = p.revisions.filter((r) => r.id !== revisionId);
        const activeRevisionId =
          p.activeRevisionId === revisionId ? revisions[revisions.length - 1]?.id ?? null : p.activeRevisionId;
        return { ...p, revisions, activeRevisionId };
      }),
    ),
}));

function nextRevisionLabel(existing: EstimateRevision[]): string {
  if (existing.length === 0) return 'Draft';
  return `Revision ${existing.length}`;
}
