/**
 * Equipment domain types.
 *
 * Definitions describe an item in the catalog (a "make/model"); instances are
 * the editable copies the user places on the canvas. Pins describe the
 * electrical terminals of an instance and drive validation/simulation.
 */

export type EquipmentCategory =
  | 'pv_module'
  | 'inverter'
  | 'charge_controller'
  | 'battery'
  | 'protection'
  | 'load'
  | 'meter'
  | 'grid'
  | 'generator'
  | 'combiner'
  | 'distribution';

export type PinKind =
  | 'DC_POSITIVE'
  | 'DC_NEGATIVE'
  | 'AC_LINE'
  | 'AC_NEUTRAL'
  | 'AC_LINE_L1'
  | 'AC_LINE_L2'
  | 'AC_LINE_L3'
  | 'GROUND'
  | 'DATA';

export type PinDirection = 'input' | 'output' | 'bidirectional';

export interface PinDefinition {
  id: string;
  label: string;
  kind: PinKind;
  direction: PinDirection;
  /** Relative position on the node body, in 0..1 coordinates. */
  x: number;
  y: number;
}

// ----- Per-category parameter shapes ----------------------------------------

export type PvModuleType = 'mono' | 'poly' | 'bifacial' | 'thin_film' | 'custom';

export interface PvModuleParams {
  manufacturer?: string;
  pvType: PvModuleType;
  ratedWp: number;
  vmp: number;
  imp: number;
  voc: number;
  isc: number;
  efficiency: number; // percentage
  tempCoefficient: number; // %/°C
  quantity: number;
  seriesCount: number;
  parallelCount: number;
  bifacialGain: number; // percentage
  degradation: number; // percentage / year
  orientation?: string;
  tilt?: number;
  notes?: string;
}

export type InverterType = 'hybrid' | 'grid_tie' | 'off_grid' | 'ups' | 'direct';
export type AcPhase = 'single' | 'three';

export interface InverterParams {
  inverterType: InverterType;
  ratedAcOutputW: number;
  dcInputVoltageMin: number;
  dcInputVoltageMax: number;
  mpptVoltageMin: number;
  mpptVoltageMax: number;
  maxPvInputPowerW: number;
  maxPvInputCurrentA: number;
  acOutputVoltage: number;
  acPhase: AcPhase;
  frequency: number;
  efficiency: number; // %
  surgeRatingW?: number;
  batteryVoltage?: number;
  notes?: string;
}

export type ChargeControllerType = 'mppt' | 'pwm' | 'custom';

export interface ChargeControllerParams {
  controllerType: ChargeControllerType;
  ratedCurrentA: number;
  nominalBatteryVoltage: number;
  maxPvInputVoltage: number;
  maxPvPowerW: number;
  efficiency: number; // %
  notes?: string;
}

export type BatteryChemistry =
  | 'lithium_ion'
  | 'lifepo4'
  | 'lead_acid'
  | 'gel'
  | 'agm'
  | 'custom';

export interface BatteryParams {
  chemistry: BatteryChemistry;
  nominalVoltage: number;
  capacityAh: number;
  maxChargeCurrentA: number;
  maxDischargeCurrentA: number;
  depthOfDischarge: number; // 0..1
  roundTripEfficiency: number; // 0..1
  quantity: number;
  seriesCount: number;
  parallelCount: number;
  notes?: string;
}

export type ProtectionType =
  | 'dc_breaker'
  | 'ac_breaker'
  | 'dc_fuse'
  | 'ac_fuse'
  | 'spd'
  | 'isolator'
  | 'mccb'
  | 'mcb'
  | 'rcd'
  | 'ground';

export interface ProtectionParams {
  protectionType: ProtectionType;
  ratedVoltage: number;
  ratedCurrentA: number;
  breakingCapacityKA?: number;
  acDcRating: 'AC' | 'DC' | 'AC_DC';
  poles: number;
  standardRef?: string;
  notes?: string;
}

export type LoadCurrentMode = 'AC' | 'DC';

export interface LoadParams {
  currentMode: LoadCurrentMode;
  voltage: number;
  powerW: number;
  current?: number;
  powerFactor: number; // 0..1
  phase?: AcPhase;
  dailyHours: number;
  critical: boolean;
  notes?: string;
}

export interface GridParams {
  acPhase: AcPhase;
  voltage: number;
  frequency: number;
  notes?: string;
}

export interface GeneratorParams {
  acPhase: AcPhase;
  ratedAcOutputW: number;
  voltage: number;
  frequency: number;
  fuelType?: string;
  notes?: string;
}

export interface MeterParams {
  voltage: number;
  currentRating: number;
  acPhase: AcPhase;
  notes?: string;
}

export interface CombinerParams {
  inputs: number;
  ratedCurrentA: number;
  ratedVoltageV: number;
  notes?: string;
}

export interface DistributionParams {
  ways: number;
  ratedCurrentA: number;
  acPhase: AcPhase;
  notes?: string;
}

export type EquipmentParams =
  | PvModuleParams
  | InverterParams
  | ChargeControllerParams
  | BatteryParams
  | ProtectionParams
  | LoadParams
  | GridParams
  | GeneratorParams
  | MeterParams
  | CombinerParams
  | DistributionParams;

// ----- Definitions and instances --------------------------------------------

export interface EquipmentDefinition {
  id: string;
  name: string;
  category: EquipmentCategory;
  /** Subcategory used by the palette to group items (e.g. 'mono', 'mppt'). */
  subtype: string;
  description: string;
  defaultParams: EquipmentParams;
  pins: PinDefinition[];
  /** Cosmetic body size in workspace units (grid cells). */
  width: number;
  height: number;
}

export interface EquipmentInstance {
  id: string;
  definitionId: string;
  category: EquipmentCategory;
  name: string;
  x: number;
  y: number;
  rotation: 0 | 90 | 180 | 270;
  params: EquipmentParams;
  pins: PinDefinition[];
  validationStatus?: 'ok' | 'warning' | 'error';
}
