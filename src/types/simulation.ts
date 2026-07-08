export type IrradianceProfile = Record<number, number>;

export interface SimulationAssumptions {
  /** Irradiance factor per hour-of-day (0..1). */
  irradianceByHour: IrradianceProfile;
  /** Selected hour for the headline "current output" reading. */
  selectedHour: number;
  systemEfficiency: number; // 0..1
  temperatureLoss: number; // 0..1
  soilingLoss: number; // 0..1
  cableLoss: number; // 0..1
  derating: number; // 0..1
  ambientTempC: number;
}

export type ValidationSeverity = 'info' | 'warning' | 'error';

export interface ValidationError {
  id: string;
  severity: ValidationSeverity;
  code: string;
  message: string;
  /** Customer-friendly text that paraphrases `message`. */
  hint?: string;
  nodeId?: string;
  pinId?: string;
  connectionId?: string;
}

export interface PvArrayResult {
  totalPvW: number;
  stringVoltageVmp: number;
  stringVoltageVoc: number;
  stringCurrentImp: number;
  stringCurrentIsc: number;
  arrayCurrentImp: number;
  arrayCurrentIsc: number;
  arrayPowerW: number;
  /** Per-hour PV output, after system efficiency and loss factors. */
  hourlyEstimateW: Record<number, number>;
  /** Output at the assumption's selected hour. */
  selectedHourW: number;
}

export interface InverterResult {
  ratedW: number;
  pvInputPowerW: number;
  outputW: number;
  loadingPercent: number;
  efficiencyLossW: number;
}

export interface BatteryResult {
  bankVoltage: number;
  bankCapacityAh: number;
  bankCapacityWh: number;
  usableWh: number;
  estimatedBackupHours: number;
}

export interface LoadResult {
  totalLoadW: number;
  criticalLoadW: number;
  acLoadW: number;
  dcLoadW: number;
  /** First load's computed current (handy for the headline strip). */
  primaryLoadCurrentA?: number;
  /** Per-instance computed current, keyed by node id. */
  perLoadCurrentA: Record<string, number>;
}

export interface ProtectionSuggestion {
  forNodeId: string;
  forNodeName: string;
  continuousCurrentA: number;
  suggestedBreakerA: number;
  meetsSpec?: boolean;
  message: string;
}

export interface SimulationResult {
  ok: boolean;
  systemType: import('./project').SystemType;
  pv: PvArrayResult;
  inverter?: InverterResult;
  battery?: BatteryResult;
  loads: LoadResult;
  protections: ProtectionSuggestion[];
  systemLossPercent: number;
  netUsableOutputW: number;
  warnings: ValidationError[];
  errors: ValidationError[];
  customerSummary: string;
}
