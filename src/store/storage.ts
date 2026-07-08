import type { Project, SimulationAssumptions } from '@/types';

/**
 * Storage adapter contract.
 *
 * Anything that can read/write the project list and assumption profile can be
 * dropped in here. The default is in-memory so the app works in Expo Go with
 * zero configuration; an AsyncStorage- or SQLite-backed adapter can replace
 * it without touching the store or UI.
 */
export interface StorageAdapter {
  loadProjects(): Promise<Record<string, Project>>;
  loadOrder(): Promise<string[]>;
  saveProjects(projects: Record<string, Project>): Promise<void>;
  saveOrder(order: string[]): Promise<void>;
  loadAssumptions(): Promise<SimulationAssumptions | null>;
  saveAssumptions(a: SimulationAssumptions): Promise<void>;
}

class InMemoryAdapter implements StorageAdapter {
  private projects: Record<string, Project> = {};
  private order: string[] = [];
  private assumptions: SimulationAssumptions | null = null;

  async loadProjects() {
    return this.projects;
  }
  async loadOrder() {
    return this.order;
  }
  async saveProjects(projects: Record<string, Project>) {
    this.projects = projects;
  }
  async saveOrder(order: string[]) {
    this.order = order;
  }
  async loadAssumptions() {
    return this.assumptions;
  }
  async saveAssumptions(a: SimulationAssumptions) {
    this.assumptions = a;
  }
}

let activeAdapter: StorageAdapter = new InMemoryAdapter();

export function getStorageAdapter(): StorageAdapter {
  return activeAdapter;
}

export function setStorageAdapter(adapter: StorageAdapter): void {
  activeAdapter = adapter;
}

/**
 * Reference implementation of an AsyncStorage-backed adapter. Not wired up by
 * default — call `setStorageAdapter(makeAsyncStorageAdapter())` from
 * `app/_layout.tsx` to enable persistence outside Expo Go's transient memory.
 *
 * Kept here (instead of a separate file we'd forget about) so engineers
 * upgrading to a dev client have one obvious place to look.
 */
export function makeAsyncStorageAdapter(asyncStorage: {
  getItem(k: string): Promise<string | null>;
  setItem(k: string, v: string): Promise<void>;
}): StorageAdapter {
  const KEY = {
    projects: 'pvsim:projects:v1',
    order: 'pvsim:order:v1',
    assumptions: 'pvsim:assumptions:v1',
  };
  return {
    async loadProjects() {
      const raw = await asyncStorage.getItem(KEY.projects);
      return raw ? (JSON.parse(raw) as Record<string, Project>) : {};
    },
    async loadOrder() {
      const raw = await asyncStorage.getItem(KEY.order);
      return raw ? (JSON.parse(raw) as string[]) : [];
    },
    async saveProjects(projects) {
      await asyncStorage.setItem(KEY.projects, JSON.stringify(projects));
    },
    async saveOrder(order) {
      await asyncStorage.setItem(KEY.order, JSON.stringify(order));
    },
    async loadAssumptions() {
      const raw = await asyncStorage.getItem(KEY.assumptions);
      return raw ? (JSON.parse(raw) as SimulationAssumptions) : null;
    },
    async saveAssumptions(a) {
      await asyncStorage.setItem(KEY.assumptions, JSON.stringify(a));
    },
  };
}
