/**
 * Visual simulation types.
 *
 * Three layers:
 *   - PowerFlowPath: directed source→sink path discovered from the project
 *     graph (PV → inverter, inverter → load, battery ↔ inverter, etc.)
 *   - SimulationStage: an ordered animation step that highlights one path or
 *     a group of paths (PV generation, DC protection, …)
 *   - VisualSimulationState: the live UI state — which stage is active,
 *     pause/speed, view mode (customer/engineer), etc.
 *
 * The engine computes a snapshot of all values once; the UI only flips
 * through the stages, so playback can pause/resume/replay without
 * re-running the math.
 */

export type PowerType = 'DC' | 'AC' | 'BATTERY' | 'GRID' | 'GROUND';
export type FlowDirection = 'forward' | 'reverse' | 'bidirectional';
export type FlowStatus = 'ok' | 'warning' | 'overload' | 'idle';
export type BatteryMode = 'charging' | 'discharging' | 'standby';
export type SimulationViewMode = 'engineer' | 'customer';

export type SimulationStageType =
  | 'PV_GENERATION'
  | 'DC_COMBINING'
  | 'DC_PROTECTION'
  | 'CHARGE_CONTROL'
  | 'BATTERY_CHARGE'
  | 'BATTERY_DISCHARGE'
  | 'INVERTER_CONVERSION'
  | 'GRID_INTERACTION'
  | 'AC_LOAD_SUPPLY'
  | 'GROUNDING'
  | 'SUMMARY';

export interface ComponentSimulationValue {
  nodeId: string;
  voltage?: number;
  current?: number;
  power?: number;
  efficiency?: number;
  loss?: number;
  loadPercentage?: number;
  status: FlowStatus;
  mode?: BatteryMode | 'import' | 'export' | 'standby' | 'on';
  notes?: string;
  /** Custom KPI rows the badge can render below the standard fields. */
  extras?: Array<{ label: string; value: string }>;
}

export interface ConnectionSimulationValue {
  connectionId: string;
  voltage?: number;
  current?: number;
  power?: number;
  efficiency?: number;
  voltageDrop?: number;
  lossPercent?: number;
  direction: FlowDirection;
  status: FlowStatus;
  connectionType: import('./project').ConnectionType;
  powerType: PowerType;
  notes?: string;
}

export interface PowerFlowPath {
  id: string;
  sourceNodeId: string;
  targetNodeId: string;
  connectionIds: string[];
  /** Ordered node hops from source to target (length = connections + 1). */
  nodeIds: string[];
  direction: FlowDirection;
  powerType: PowerType;
  /** Aggregate values for the path (e.g. total kW). Per-edge values live in
   *  `connectionValues` keyed by connectionId. */
  totalPowerW?: number;
}

export interface SimulationStage {
  id: string;
  name: string;
  description: string;
  /** What kind of flow this stage animates. */
  stageType: SimulationStageType;
  nodeIds: string[];
  connectionIds: string[];
  /** Default animation duration for this stage at 1x speed. */
  durationMs: number;
  /** Customer-friendly explanation rendered in the stage panel. */
  customerCopy?: string;
}

export interface VisualSimulationSnapshot {
  componentValues: Record<string, ComponentSimulationValue>;
  connectionValues: Record<string, ConnectionSimulationValue>;
  stages: SimulationStage[];
  paths: PowerFlowPath[];
  /** Aggregate headline numbers used by the SUMMARY stage. */
  totals: {
    pvW: number;
    inverterOutW: number;
    loadW: number;
    batteryWh: number;
    systemEfficiency: number;
    backupHours?: number;
  };
  /** Warnings tied to either a node or a connection. */
  warnings: VisualSimulationWarning[];
}

export interface VisualSimulationWarning {
  id: string;
  severity: 'info' | 'warning' | 'error';
  code: string;
  message: string;
  nodeId?: string;
  connectionId?: string;
}

export type SimulationSpeed = 0.5 | 1 | 2;

export interface VisualSimulationState {
  isRunning: boolean;
  isPaused: boolean;
  currentStageIndex: number;
  currentStageName: string;
  speed: SimulationSpeed;
  activeConnectionIds: string[];
  activeNodeIds: string[];
  completedConnectionIds: string[];
  warnings: VisualSimulationWarning[];
  showValues: boolean;
  showLosses: boolean;
  showFlowAnimation: boolean;
  showWarnings: boolean;
  selectedTimeOfDay: number;
  viewMode: SimulationViewMode;
}
