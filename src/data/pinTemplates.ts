import type { PinDefinition } from '@/types';

/**
 * Library of pin layouts keyed by category/subtype.
 *
 * Pin positions are expressed as 0..1 fractions of the equipment body so that
 * a node can be resized without re-computing pin coordinates.
 */

export const pvModulePins: PinDefinition[] = [
  { id: 'dc+', label: 'DC +', kind: 'DC_POSITIVE', direction: 'output', x: 1, y: 0.35 },
  { id: 'dc-', label: 'DC -', kind: 'DC_NEGATIVE', direction: 'output', x: 1, y: 0.65 },
  { id: 'gnd', label: 'GND', kind: 'GROUND', direction: 'bidirectional', x: 0.5, y: 1 },
];

export const combinerPins: PinDefinition[] = [
  { id: 'dc+_in', label: 'DC + in', kind: 'DC_POSITIVE', direction: 'input', x: 0, y: 0.3 },
  { id: 'dc-_in', label: 'DC - in', kind: 'DC_NEGATIVE', direction: 'input', x: 0, y: 0.7 },
  { id: 'dc+_out', label: 'DC + out', kind: 'DC_POSITIVE', direction: 'output', x: 1, y: 0.3 },
  { id: 'dc-_out', label: 'DC - out', kind: 'DC_NEGATIVE', direction: 'output', x: 1, y: 0.7 },
  { id: 'gnd', label: 'GND', kind: 'GROUND', direction: 'bidirectional', x: 0.5, y: 1 },
];

export const chargeControllerPins: PinDefinition[] = [
  { id: 'pv+', label: 'PV +', kind: 'DC_POSITIVE', direction: 'input', x: 0, y: 0.25 },
  { id: 'pv-', label: 'PV -', kind: 'DC_NEGATIVE', direction: 'input', x: 0, y: 0.55 },
  { id: 'bat+', label: 'BAT +', kind: 'DC_POSITIVE', direction: 'bidirectional', x: 1, y: 0.25 },
  { id: 'bat-', label: 'BAT -', kind: 'DC_NEGATIVE', direction: 'bidirectional', x: 1, y: 0.55 },
  { id: 'load+', label: 'LOAD +', kind: 'DC_POSITIVE', direction: 'output', x: 1, y: 0.8 },
  { id: 'load-', label: 'LOAD -', kind: 'DC_NEGATIVE', direction: 'output', x: 0, y: 0.8 },
  { id: 'gnd', label: 'GND', kind: 'GROUND', direction: 'bidirectional', x: 0.5, y: 1 },
];

export const batteryPins: PinDefinition[] = [
  { id: 'bat+', label: 'BAT +', kind: 'DC_POSITIVE', direction: 'bidirectional', x: 0, y: 0.35 },
  { id: 'bat-', label: 'BAT -', kind: 'DC_NEGATIVE', direction: 'bidirectional', x: 0, y: 0.65 },
  { id: 'gnd', label: 'BMS/GND', kind: 'GROUND', direction: 'bidirectional', x: 1, y: 0.5 },
];

export const hybridInverterPins: PinDefinition[] = [
  { id: 'pv+', label: 'PV +', kind: 'DC_POSITIVE', direction: 'input', x: 0, y: 0.2 },
  { id: 'pv-', label: 'PV -', kind: 'DC_NEGATIVE', direction: 'input', x: 0, y: 0.4 },
  { id: 'bat+', label: 'BAT +', kind: 'DC_POSITIVE', direction: 'bidirectional', x: 0, y: 0.6 },
  { id: 'bat-', label: 'BAT -', kind: 'DC_NEGATIVE', direction: 'bidirectional', x: 0, y: 0.8 },
  { id: 'grid_l', label: 'GRID L', kind: 'AC_LINE', direction: 'input', x: 1, y: 0.2 },
  { id: 'grid_n', label: 'GRID N', kind: 'AC_NEUTRAL', direction: 'input', x: 1, y: 0.4 },
  { id: 'load_l', label: 'LOAD L', kind: 'AC_LINE', direction: 'output', x: 1, y: 0.6 },
  { id: 'load_n', label: 'LOAD N', kind: 'AC_NEUTRAL', direction: 'output', x: 1, y: 0.8 },
  { id: 'gnd', label: 'GND', kind: 'GROUND', direction: 'bidirectional', x: 0.5, y: 1 },
];

export const gridTieInverterPins: PinDefinition[] = [
  { id: 'pv+', label: 'PV +', kind: 'DC_POSITIVE', direction: 'input', x: 0, y: 0.3 },
  { id: 'pv-', label: 'PV -', kind: 'DC_NEGATIVE', direction: 'input', x: 0, y: 0.7 },
  { id: 'ac_l', label: 'AC L', kind: 'AC_LINE', direction: 'output', x: 1, y: 0.3 },
  { id: 'ac_n', label: 'AC N', kind: 'AC_NEUTRAL', direction: 'output', x: 1, y: 0.7 },
  { id: 'gnd', label: 'GND', kind: 'GROUND', direction: 'bidirectional', x: 0.5, y: 1 },
];

export const offGridInverterPins: PinDefinition[] = [
  { id: 'bat+', label: 'BAT +', kind: 'DC_POSITIVE', direction: 'input', x: 0, y: 0.3 },
  { id: 'bat-', label: 'BAT -', kind: 'DC_NEGATIVE', direction: 'input', x: 0, y: 0.7 },
  { id: 'ac_l', label: 'AC L', kind: 'AC_LINE', direction: 'output', x: 1, y: 0.3 },
  { id: 'ac_n', label: 'AC N', kind: 'AC_NEUTRAL', direction: 'output', x: 1, y: 0.7 },
  { id: 'gnd', label: 'GND', kind: 'GROUND', direction: 'bidirectional', x: 0.5, y: 1 },
];

export const upsPins: PinDefinition[] = [
  { id: 'ac_in_l', label: 'AC IN L', kind: 'AC_LINE', direction: 'input', x: 0, y: 0.25 },
  { id: 'ac_in_n', label: 'AC IN N', kind: 'AC_NEUTRAL', direction: 'input', x: 0, y: 0.55 },
  { id: 'bat+', label: 'BAT +', kind: 'DC_POSITIVE', direction: 'bidirectional', x: 0.5, y: 1 },
  { id: 'bat-', label: 'BAT -', kind: 'DC_NEGATIVE', direction: 'bidirectional', x: 0.7, y: 1 },
  { id: 'ac_out_l', label: 'AC OUT L', kind: 'AC_LINE', direction: 'output', x: 1, y: 0.25 },
  { id: 'ac_out_n', label: 'AC OUT N', kind: 'AC_NEUTRAL', direction: 'output', x: 1, y: 0.55 },
  { id: 'gnd', label: 'GND', kind: 'GROUND', direction: 'bidirectional', x: 0.3, y: 1 },
];

export const acLoadSinglePhasePins: PinDefinition[] = [
  { id: 'l', label: 'L', kind: 'AC_LINE', direction: 'input', x: 0, y: 0.3 },
  { id: 'n', label: 'N', kind: 'AC_NEUTRAL', direction: 'input', x: 0, y: 0.6 },
  { id: 'gnd', label: 'GND', kind: 'GROUND', direction: 'bidirectional', x: 0, y: 0.9 },
];

export const acLoadThreePhasePins: PinDefinition[] = [
  { id: 'l1', label: 'L1', kind: 'AC_LINE_L1', direction: 'input', x: 0, y: 0.18 },
  { id: 'l2', label: 'L2', kind: 'AC_LINE_L2', direction: 'input', x: 0, y: 0.36 },
  { id: 'l3', label: 'L3', kind: 'AC_LINE_L3', direction: 'input', x: 0, y: 0.54 },
  { id: 'n', label: 'N', kind: 'AC_NEUTRAL', direction: 'input', x: 0, y: 0.72 },
  { id: 'gnd', label: 'GND', kind: 'GROUND', direction: 'bidirectional', x: 0, y: 0.9 },
];

export const dcLoadPins: PinDefinition[] = [
  { id: 'dc+', label: 'DC +', kind: 'DC_POSITIVE', direction: 'input', x: 0, y: 0.4 },
  { id: 'dc-', label: 'DC -', kind: 'DC_NEGATIVE', direction: 'input', x: 0, y: 0.7 },
];

export const dcBreakerPins: PinDefinition[] = [
  { id: 'in+', label: 'IN +', kind: 'DC_POSITIVE', direction: 'input', x: 0, y: 0.35 },
  { id: 'in-', label: 'IN -', kind: 'DC_NEGATIVE', direction: 'input', x: 0, y: 0.65 },
  { id: 'out+', label: 'OUT +', kind: 'DC_POSITIVE', direction: 'output', x: 1, y: 0.35 },
  { id: 'out-', label: 'OUT -', kind: 'DC_NEGATIVE', direction: 'output', x: 1, y: 0.65 },
];

export const acBreakerSinglePhasePins: PinDefinition[] = [
  { id: 'in_l', label: 'IN L', kind: 'AC_LINE', direction: 'input', x: 0, y: 0.35 },
  { id: 'in_n', label: 'IN N', kind: 'AC_NEUTRAL', direction: 'input', x: 0, y: 0.65 },
  { id: 'out_l', label: 'OUT L', kind: 'AC_LINE', direction: 'output', x: 1, y: 0.35 },
  { id: 'out_n', label: 'OUT N', kind: 'AC_NEUTRAL', direction: 'output', x: 1, y: 0.65 },
];

export const fusePins: PinDefinition[] = [
  { id: 'in', label: 'IN', kind: 'DC_POSITIVE', direction: 'input', x: 0, y: 0.5 },
  { id: 'out', label: 'OUT', kind: 'DC_POSITIVE', direction: 'output', x: 1, y: 0.5 },
];

export const spdPins: PinDefinition[] = [
  { id: 'line', label: 'LINE', kind: 'AC_LINE', direction: 'bidirectional', x: 0, y: 0.4 },
  { id: 'gnd', label: 'GND', kind: 'GROUND', direction: 'bidirectional', x: 1, y: 0.6 },
];

export const isolatorPins: PinDefinition[] = [
  { id: 'in', label: 'IN', kind: 'DC_POSITIVE', direction: 'input', x: 0, y: 0.5 },
  { id: 'out', label: 'OUT', kind: 'DC_POSITIVE', direction: 'output', x: 1, y: 0.5 },
];

export const groundingPins: PinDefinition[] = [
  { id: 'gnd', label: 'GND', kind: 'GROUND', direction: 'bidirectional', x: 0.5, y: 0 },
];

export const meterPins: PinDefinition[] = [
  { id: 'in_l', label: 'IN L', kind: 'AC_LINE', direction: 'input', x: 0, y: 0.35 },
  { id: 'in_n', label: 'IN N', kind: 'AC_NEUTRAL', direction: 'input', x: 0, y: 0.65 },
  { id: 'out_l', label: 'OUT L', kind: 'AC_LINE', direction: 'output', x: 1, y: 0.35 },
  { id: 'out_n', label: 'OUT N', kind: 'AC_NEUTRAL', direction: 'output', x: 1, y: 0.65 },
];

export const gridSinglePins: PinDefinition[] = [
  { id: 'l', label: 'L', kind: 'AC_LINE', direction: 'output', x: 1, y: 0.35 },
  { id: 'n', label: 'N', kind: 'AC_NEUTRAL', direction: 'output', x: 1, y: 0.65 },
  { id: 'gnd', label: 'GND', kind: 'GROUND', direction: 'bidirectional', x: 0.5, y: 1 },
];

export const gridThreePins: PinDefinition[] = [
  { id: 'l1', label: 'L1', kind: 'AC_LINE_L1', direction: 'output', x: 1, y: 0.2 },
  { id: 'l2', label: 'L2', kind: 'AC_LINE_L2', direction: 'output', x: 1, y: 0.4 },
  { id: 'l3', label: 'L3', kind: 'AC_LINE_L3', direction: 'output', x: 1, y: 0.6 },
  { id: 'n', label: 'N', kind: 'AC_NEUTRAL', direction: 'output', x: 1, y: 0.8 },
  { id: 'gnd', label: 'GND', kind: 'GROUND', direction: 'bidirectional', x: 0.5, y: 1 },
];

export const generatorPins = gridSinglePins.map((p) => ({ ...p })); // identical electrical role

export const distributionPins: PinDefinition[] = [
  { id: 'in_l', label: 'IN L', kind: 'AC_LINE', direction: 'input', x: 0, y: 0.25 },
  { id: 'in_n', label: 'IN N', kind: 'AC_NEUTRAL', direction: 'input', x: 0, y: 0.55 },
  { id: 'out_l', label: 'OUT L', kind: 'AC_LINE', direction: 'output', x: 1, y: 0.25 },
  { id: 'out_n', label: 'OUT N', kind: 'AC_NEUTRAL', direction: 'output', x: 1, y: 0.55 },
  { id: 'gnd', label: 'GND', kind: 'GROUND', direction: 'bidirectional', x: 0.5, y: 1 },
];

export function clonePins(pins: PinDefinition[]): PinDefinition[] {
  return pins.map((p) => ({ ...p }));
}
