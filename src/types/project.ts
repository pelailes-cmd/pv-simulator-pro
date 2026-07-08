import type { EquipmentInstance, PinKind } from './equipment';

export type SystemType =
  | 'grid_tie'
  | 'hybrid'
  | 'off_grid'
  | 'pv_ups'
  | 'pv_battery'
  | 'custom';

export type ConnectionType =
  | 'DC_POSITIVE'
  | 'DC_NEGATIVE'
  | 'AC_LINE'
  | 'AC_NEUTRAL'
  | 'AC_THREE_PHASE'
  | 'GROUND'
  | 'DATA';

export interface Connection {
  id: string;
  fromNodeId: string;
  fromPinId: string;
  toNodeId: string;
  toPinId: string;
  connectionType: ConnectionType;
  status?: 'ok' | 'warning' | 'error';
  calculatedVoltage?: number;
  calculatedCurrent?: number;
  errorMessage?: string;
}

export interface WorkspaceNode {
  instance: EquipmentInstance;
}

export interface Project {
  id: string;
  name: string;
  systemType: SystemType;
  createdAt: number;
  updatedAt: number;
  nodes: WorkspaceNode[];
  connections: Connection[];
  description?: string;
  customerName?: string;
  location?: string;
}

/** Mapping of pin kinds that are considered compatible for an electrical
 *  connection. Used both by the validator and the connect-mode UI. */
export const PIN_TO_CONNECTION_TYPE: Record<PinKind, ConnectionType> = {
  DC_POSITIVE: 'DC_POSITIVE',
  DC_NEGATIVE: 'DC_NEGATIVE',
  AC_LINE: 'AC_LINE',
  AC_NEUTRAL: 'AC_NEUTRAL',
  AC_LINE_L1: 'AC_THREE_PHASE',
  AC_LINE_L2: 'AC_THREE_PHASE',
  AC_LINE_L3: 'AC_THREE_PHASE',
  GROUND: 'GROUND',
  DATA: 'DATA',
};
