import type { Project, SystemType } from '@/types';
import { getDefinition } from './equipmentLibrary';
import { clonePins } from './pinTemplates';
import { makeId } from '@/utils/ids';

interface PlacedDef {
  defId: string;
  x: number;
  y: number;
  overrides?: Record<string, unknown>;
  /** Stable label so connections can reference nodes by name. */
  ref: string;
}

interface WiredDef {
  from: string;
  fromPin: string;
  to: string;
  toPin: string;
  connectionType: import('@/types').ConnectionType;
}

function buildProject(
  name: string,
  systemType: SystemType,
  placed: PlacedDef[],
  wired: WiredDef[],
): Project {
  const idByRef: Record<string, string> = {};
  const nodes = placed
    .map((p) => {
      const def = getDefinition(p.defId);
      if (!def) return null;
      const id = makeId('node');
      idByRef[p.ref] = id;
      const params = { ...def.defaultParams, ...(p.overrides ?? {}) } as typeof def.defaultParams;
      return {
        instance: {
          id,
          definitionId: def.id,
          category: def.category,
          name: def.name,
          x: p.x,
          y: p.y,
          rotation: 0 as const,
          params,
          pins: clonePins(def.pins),
        },
      };
    })
    .filter((n): n is NonNullable<typeof n> => n !== null);

  const connections = wired
    .map((w) => {
      const fromId = idByRef[w.from];
      const toId = idByRef[w.to];
      if (!fromId || !toId) return null;
      return {
        id: makeId('conn'),
        fromNodeId: fromId,
        fromPinId: w.fromPin,
        toNodeId: toId,
        toPinId: w.toPin,
        connectionType: w.connectionType,
        status: 'ok' as const,
      };
    })
    .filter((c): c is NonNullable<typeof c> => c !== null);

  return {
    id: makeId('proj'),
    name,
    systemType,
    createdAt: 1_700_000_000_000,
    updatedAt: 1_700_000_000_000,
    nodes,
    connections,
  };
}

// ---------------------------------------------------------------------------
// Templates
// ---------------------------------------------------------------------------

export interface ProjectTemplate {
  key: string;
  title: string;
  subtitle: string;
  systemType: SystemType;
  build: () => Project;
}

export const PROJECT_TEMPLATES: ProjectTemplate[] = [
  {
    key: 'grid_tie',
    title: 'Direct / Grid-Tie PV',
    subtitle: 'Panels → grid-tie inverter → meter → grid',
    systemType: 'grid_tie',
    build: () =>
      buildProject(
        'Grid-Tie PV — Demo',
        'grid_tie',
        [
          { defId: 'pv_mono_400', ref: 'pv', x: 60, y: 120, overrides: { quantity: 10, seriesCount: 10, parallelCount: 1 } },
          { defId: 'prot_isolator', ref: 'iso', x: 220, y: 140 },
          { defId: 'inv_grid_tie_5k', ref: 'inv', x: 340, y: 120 },
          { defId: 'prot_ac_breaker_32a', ref: 'acb', x: 500, y: 140 },
          { defId: 'meter_energy', ref: 'mtr', x: 620, y: 140 },
          { defId: 'grid_single', ref: 'grid', x: 760, y: 120 },
          { defId: 'load_ac_single', ref: 'load', x: 620, y: 280, overrides: { powerW: 1500 } },
        ],
        [
          { from: 'pv', fromPin: 'dc+', to: 'iso', toPin: 'in', connectionType: 'DC_POSITIVE' },
          { from: 'iso', fromPin: 'out', to: 'inv', toPin: 'pv+', connectionType: 'DC_POSITIVE' },
          { from: 'pv', fromPin: 'dc-', to: 'inv', toPin: 'pv-', connectionType: 'DC_NEGATIVE' },
          { from: 'inv', fromPin: 'ac_l', to: 'acb', toPin: 'in_l', connectionType: 'AC_LINE' },
          { from: 'inv', fromPin: 'ac_n', to: 'acb', toPin: 'in_n', connectionType: 'AC_NEUTRAL' },
          { from: 'acb', fromPin: 'out_l', to: 'mtr', toPin: 'in_l', connectionType: 'AC_LINE' },
          { from: 'acb', fromPin: 'out_n', to: 'mtr', toPin: 'in_n', connectionType: 'AC_NEUTRAL' },
          { from: 'mtr', fromPin: 'out_l', to: 'grid', toPin: 'l', connectionType: 'AC_LINE' },
          { from: 'mtr', fromPin: 'out_n', to: 'grid', toPin: 'n', connectionType: 'AC_NEUTRAL' },
          { from: 'mtr', fromPin: 'out_l', to: 'load', toPin: 'l', connectionType: 'AC_LINE' },
          { from: 'mtr', fromPin: 'out_n', to: 'load', toPin: 'n', connectionType: 'AC_NEUTRAL' },
          { from: 'inv', fromPin: 'gnd', to: 'grid', toPin: 'gnd', connectionType: 'GROUND' },
        ],
      ),
  },
  {
    key: 'hybrid',
    title: 'Hybrid PV',
    subtitle: 'PV + battery + grid, hybrid inverter',
    systemType: 'hybrid',
    build: () =>
      buildProject(
        'Hybrid PV — Demo',
        'hybrid',
        [
          { defId: 'pv_mono_400', ref: 'pv', x: 60, y: 120, overrides: { quantity: 10, seriesCount: 10, parallelCount: 1 } },
          { defId: 'prot_isolator', ref: 'iso', x: 220, y: 140 },
          { defId: 'inv_hybrid_5k', ref: 'inv', x: 340, y: 120 },
          { defId: 'bat_lifepo4_48v_100ah', ref: 'bat', x: 340, y: 320, overrides: { quantity: 2, parallelCount: 2 } },
          { defId: 'prot_ac_breaker_32a', ref: 'acb', x: 540, y: 120 },
          { defId: 'grid_single', ref: 'grid', x: 680, y: 100 },
          { defId: 'load_ac_single', ref: 'load', x: 540, y: 300, overrides: { powerW: 2000, critical: true } },
        ],
        [
          { from: 'pv', fromPin: 'dc+', to: 'iso', toPin: 'in', connectionType: 'DC_POSITIVE' },
          { from: 'iso', fromPin: 'out', to: 'inv', toPin: 'pv+', connectionType: 'DC_POSITIVE' },
          { from: 'pv', fromPin: 'dc-', to: 'inv', toPin: 'pv-', connectionType: 'DC_NEGATIVE' },
          { from: 'bat', fromPin: 'bat+', to: 'inv', toPin: 'bat+', connectionType: 'DC_POSITIVE' },
          { from: 'bat', fromPin: 'bat-', to: 'inv', toPin: 'bat-', connectionType: 'DC_NEGATIVE' },
          { from: 'grid', fromPin: 'l', to: 'inv', toPin: 'grid_l', connectionType: 'AC_LINE' },
          { from: 'grid', fromPin: 'n', to: 'inv', toPin: 'grid_n', connectionType: 'AC_NEUTRAL' },
          { from: 'inv', fromPin: 'load_l', to: 'acb', toPin: 'in_l', connectionType: 'AC_LINE' },
          { from: 'inv', fromPin: 'load_n', to: 'acb', toPin: 'in_n', connectionType: 'AC_NEUTRAL' },
          { from: 'acb', fromPin: 'out_l', to: 'load', toPin: 'l', connectionType: 'AC_LINE' },
          { from: 'acb', fromPin: 'out_n', to: 'load', toPin: 'n', connectionType: 'AC_NEUTRAL' },
          { from: 'inv', fromPin: 'gnd', to: 'grid', toPin: 'gnd', connectionType: 'GROUND' },
        ],
      ),
  },
  {
    key: 'off_grid',
    title: 'Off-Grid PV',
    subtitle: 'PV + MPPT + battery + off-grid inverter',
    systemType: 'off_grid',
    build: () =>
      buildProject(
        'Off-Grid PV — Demo',
        'off_grid',
        [
          { defId: 'pv_mono_400', ref: 'pv', x: 60, y: 120, overrides: { quantity: 6, seriesCount: 3, parallelCount: 2 } },
          { defId: 'cc_mppt_60', ref: 'cc', x: 240, y: 120 },
          { defId: 'bat_lifepo4_48v_100ah', ref: 'bat', x: 240, y: 320, overrides: { quantity: 2, parallelCount: 2 } },
          { defId: 'inv_off_grid_3k', ref: 'inv', x: 440, y: 200 },
          { defId: 'prot_ac_breaker_32a', ref: 'acb', x: 600, y: 220 },
          { defId: 'load_ac_single', ref: 'load_ac', x: 740, y: 200, overrides: { powerW: 1200, critical: true } },
          { defId: 'load_dc', ref: 'load_dc', x: 60, y: 320, overrides: { voltage: 48, powerW: 200 } },
        ],
        [
          { from: 'pv', fromPin: 'dc+', to: 'cc', toPin: 'pv+', connectionType: 'DC_POSITIVE' },
          { from: 'pv', fromPin: 'dc-', to: 'cc', toPin: 'pv-', connectionType: 'DC_NEGATIVE' },
          { from: 'cc', fromPin: 'bat+', to: 'bat', toPin: 'bat+', connectionType: 'DC_POSITIVE' },
          { from: 'cc', fromPin: 'bat-', to: 'bat', toPin: 'bat-', connectionType: 'DC_NEGATIVE' },
          { from: 'bat', fromPin: 'bat+', to: 'inv', toPin: 'bat+', connectionType: 'DC_POSITIVE' },
          { from: 'bat', fromPin: 'bat-', to: 'inv', toPin: 'bat-', connectionType: 'DC_NEGATIVE' },
          { from: 'inv', fromPin: 'ac_l', to: 'acb', toPin: 'in_l', connectionType: 'AC_LINE' },
          { from: 'inv', fromPin: 'ac_n', to: 'acb', toPin: 'in_n', connectionType: 'AC_NEUTRAL' },
          { from: 'acb', fromPin: 'out_l', to: 'load_ac', toPin: 'l', connectionType: 'AC_LINE' },
          { from: 'acb', fromPin: 'out_n', to: 'load_ac', toPin: 'n', connectionType: 'AC_NEUTRAL' },
          { from: 'cc', fromPin: 'load+', to: 'load_dc', toPin: 'dc+', connectionType: 'DC_POSITIVE' },
          { from: 'cc', fromPin: 'load-', to: 'load_dc', toPin: 'dc-', connectionType: 'DC_NEGATIVE' },
        ],
      ),
  },
  {
    key: 'pv_ups',
    title: 'PV + UPS',
    subtitle: 'PV-fed UPS backup for critical loads',
    systemType: 'pv_ups',
    build: () =>
      buildProject(
        'PV + UPS — Demo',
        'pv_ups',
        [
          { defId: 'pv_mono_400', ref: 'pv', x: 60, y: 120, overrides: { quantity: 4, seriesCount: 4, parallelCount: 1 } },
          { defId: 'inv_grid_tie_5k', ref: 'inv', x: 240, y: 120 },
          { defId: 'grid_single', ref: 'grid', x: 60, y: 320 },
          { defId: 'ups_1k', ref: 'ups', x: 420, y: 220 },
          { defId: 'bat_lead_12v_200ah', ref: 'bat', x: 420, y: 420, overrides: { quantity: 2, seriesCount: 2 } },
          { defId: 'load_ac_single', ref: 'load', x: 620, y: 220, overrides: { powerW: 600, critical: true } },
        ],
        [
          { from: 'pv', fromPin: 'dc+', to: 'inv', toPin: 'pv+', connectionType: 'DC_POSITIVE' },
          { from: 'pv', fromPin: 'dc-', to: 'inv', toPin: 'pv-', connectionType: 'DC_NEGATIVE' },
          { from: 'inv', fromPin: 'ac_l', to: 'ups', toPin: 'ac_in_l', connectionType: 'AC_LINE' },
          { from: 'inv', fromPin: 'ac_n', to: 'ups', toPin: 'ac_in_n', connectionType: 'AC_NEUTRAL' },
          { from: 'grid', fromPin: 'l', to: 'ups', toPin: 'ac_in_l', connectionType: 'AC_LINE' },
          { from: 'grid', fromPin: 'n', to: 'ups', toPin: 'ac_in_n', connectionType: 'AC_NEUTRAL' },
          { from: 'bat', fromPin: 'bat+', to: 'ups', toPin: 'bat+', connectionType: 'DC_POSITIVE' },
          { from: 'bat', fromPin: 'bat-', to: 'ups', toPin: 'bat-', connectionType: 'DC_NEGATIVE' },
          { from: 'ups', fromPin: 'ac_out_l', to: 'load', toPin: 'l', connectionType: 'AC_LINE' },
          { from: 'ups', fromPin: 'ac_out_n', to: 'load', toPin: 'n', connectionType: 'AC_NEUTRAL' },
        ],
      ),
  },
  {
    key: 'pv_battery',
    title: 'PV + Battery Backup',
    subtitle: 'PV + charge controller + battery + DC/AC loads',
    systemType: 'pv_battery',
    build: () =>
      buildProject(
        'PV + Battery Backup — Demo',
        'pv_battery',
        [
          { defId: 'pv_mono_400', ref: 'pv', x: 60, y: 120, overrides: { quantity: 4, seriesCount: 2, parallelCount: 2 } },
          { defId: 'cc_mppt_60', ref: 'cc', x: 240, y: 120 },
          { defId: 'bat_lifepo4_48v_100ah', ref: 'bat', x: 240, y: 320 },
          { defId: 'inv_off_grid_3k', ref: 'inv', x: 440, y: 220 },
          { defId: 'load_ac_single', ref: 'load_ac', x: 640, y: 220, overrides: { powerW: 800 } },
          { defId: 'load_dc', ref: 'load_dc', x: 60, y: 320, overrides: { voltage: 48, powerW: 100 } },
        ],
        [
          { from: 'pv', fromPin: 'dc+', to: 'cc', toPin: 'pv+', connectionType: 'DC_POSITIVE' },
          { from: 'pv', fromPin: 'dc-', to: 'cc', toPin: 'pv-', connectionType: 'DC_NEGATIVE' },
          { from: 'cc', fromPin: 'bat+', to: 'bat', toPin: 'bat+', connectionType: 'DC_POSITIVE' },
          { from: 'cc', fromPin: 'bat-', to: 'bat', toPin: 'bat-', connectionType: 'DC_NEGATIVE' },
          { from: 'bat', fromPin: 'bat+', to: 'inv', toPin: 'bat+', connectionType: 'DC_POSITIVE' },
          { from: 'bat', fromPin: 'bat-', to: 'inv', toPin: 'bat-', connectionType: 'DC_NEGATIVE' },
          { from: 'inv', fromPin: 'ac_l', to: 'load_ac', toPin: 'l', connectionType: 'AC_LINE' },
          { from: 'inv', fromPin: 'ac_n', to: 'load_ac', toPin: 'n', connectionType: 'AC_NEUTRAL' },
          { from: 'cc', fromPin: 'load+', to: 'load_dc', toPin: 'dc+', connectionType: 'DC_POSITIVE' },
          { from: 'cc', fromPin: 'load-', to: 'load_dc', toPin: 'dc-', connectionType: 'DC_NEGATIVE' },
        ],
      ),
  },
  {
    key: 'custom',
    title: 'Custom System',
    subtitle: 'Blank canvas — design your own',
    systemType: 'custom',
    build: () => buildProject('Custom System', 'custom', [], []),
  },
];

// ---------------------------------------------------------------------------
// Invalid examples — handy for QA/demos.
// ---------------------------------------------------------------------------

export const INVALID_EXAMPLES: ProjectTemplate[] = [
  {
    key: 'invalid_no_battery_hybrid',
    title: 'Hybrid — Missing Battery',
    subtitle: 'Hybrid system without a battery; should fail validation.',
    systemType: 'hybrid',
    build: () =>
      buildProject(
        'Invalid: Hybrid Missing Battery',
        'hybrid',
        [
          { defId: 'pv_mono_400', ref: 'pv', x: 60, y: 120, overrides: { quantity: 10 } },
          { defId: 'inv_hybrid_5k', ref: 'inv', x: 260, y: 120 },
          { defId: 'load_ac_single', ref: 'load', x: 480, y: 220 },
        ],
        [
          { from: 'pv', fromPin: 'dc+', to: 'inv', toPin: 'pv+', connectionType: 'DC_POSITIVE' },
          { from: 'pv', fromPin: 'dc-', to: 'inv', toPin: 'pv-', connectionType: 'DC_NEGATIVE' },
          { from: 'inv', fromPin: 'load_l', to: 'load', toPin: 'l', connectionType: 'AC_LINE' },
          { from: 'inv', fromPin: 'load_n', to: 'load', toPin: 'n', connectionType: 'AC_NEUTRAL' },
        ],
      ),
  },
  {
    key: 'invalid_dc_to_ac',
    title: 'PV → AC Load Directly',
    subtitle: 'DC bus tied to AC load with no inverter.',
    systemType: 'custom',
    build: () =>
      buildProject(
        'Invalid: DC connected to AC',
        'custom',
        [
          { defId: 'pv_mono_400', ref: 'pv', x: 60, y: 120 },
          { defId: 'load_ac_single', ref: 'load', x: 280, y: 120 },
        ],
        [
          { from: 'pv', fromPin: 'dc+', to: 'load', toPin: 'l', connectionType: 'AC_LINE' },
          { from: 'pv', fromPin: 'dc-', to: 'load', toPin: 'n', connectionType: 'AC_NEUTRAL' },
        ],
      ),
  },
  {
    key: 'invalid_voltage_mismatch',
    title: 'PV Voltage > Inverter MPPT',
    subtitle: 'String voltage exceeds inverter MPPT range.',
    systemType: 'grid_tie',
    build: () =>
      buildProject(
        'Invalid: Overvoltage',
        'grid_tie',
        [
          {
            defId: 'pv_mono_400',
            ref: 'pv',
            x: 60,
            y: 120,
            overrides: { quantity: 20, seriesCount: 20, parallelCount: 1 },
          },
          { defId: 'inv_grid_tie_5k', ref: 'inv', x: 260, y: 120 },
          { defId: 'grid_single', ref: 'grid', x: 480, y: 120 },
        ],
        [
          { from: 'pv', fromPin: 'dc+', to: 'inv', toPin: 'pv+', connectionType: 'DC_POSITIVE' },
          { from: 'pv', fromPin: 'dc-', to: 'inv', toPin: 'pv-', connectionType: 'DC_NEGATIVE' },
          { from: 'inv', fromPin: 'ac_l', to: 'grid', toPin: 'l', connectionType: 'AC_LINE' },
          { from: 'inv', fromPin: 'ac_n', to: 'grid', toPin: 'n', connectionType: 'AC_NEUTRAL' },
        ],
      ),
  },
];
