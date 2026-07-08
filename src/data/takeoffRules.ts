import type { CostCategory } from '@/types';

/**
 * Static lookup tables consumed by `materialTakeoffEngine`. Centralised here
 * so a non-engineer can edit the relationship between equipment and BOM
 * without touching engine logic.
 */

/** Material id to consume when a workspace node of a given kind is placed. */
export interface NodeMaterialMapping {
  /** EquipmentDefinition.id from `equipmentLibrary.ts`. */
  definitionId: string;
  materialId: string;
  remarks?: string;
}

export const NODE_TO_MATERIAL: NodeMaterialMapping[] = [
  // PV
  { definitionId: 'pv_mono_400', materialId: 'mat_pv_mono_400' },
  { definitionId: 'pv_poly_330', materialId: 'mat_pv_poly_330' },
  { definitionId: 'pv_bifacial_540', materialId: 'mat_pv_bifacial_540' },
  { definitionId: 'pv_thin_film_120', materialId: 'mat_pv_thinfilm_120' },
  { definitionId: 'pv_custom', materialId: 'mat_pv_mono_400', remarks: 'Custom PV — using mono 400 Wp price as placeholder' },

  // Inverters
  { definitionId: 'inv_hybrid_5k', materialId: 'mat_inv_hybrid_5k' },
  { definitionId: 'inv_grid_tie_5k', materialId: 'mat_inv_grid_tie_5k' },
  { definitionId: 'inv_off_grid_3k', materialId: 'mat_inv_off_grid_3k' },
  { definitionId: 'inv_direct_2k', materialId: 'mat_inv_direct_2k' },
  { definitionId: 'ups_1k', materialId: 'mat_ups_1k' },
  { definitionId: 'inv_custom', materialId: 'mat_inv_hybrid_5k', remarks: 'Custom inverter — placeholder price' },

  // Charge controllers
  { definitionId: 'cc_mppt_60', materialId: 'mat_cc_mppt_60' },
  { definitionId: 'cc_pwm_30', materialId: 'mat_cc_pwm_30' },
  { definitionId: 'cc_custom', materialId: 'mat_cc_mppt_60' },

  // Batteries
  { definitionId: 'bat_lifepo4_48v_100ah', materialId: 'mat_bat_lifepo4_48v_100ah' },
  { definitionId: 'bat_liion_48v_100ah', materialId: 'mat_bat_liion_48v_100ah' },
  { definitionId: 'bat_lead_12v_200ah', materialId: 'mat_bat_lead_12v_200ah' },
  { definitionId: 'bat_gel_12v_150ah', materialId: 'mat_bat_gel_12v_150ah' },
  { definitionId: 'bat_agm_12v_200ah', materialId: 'mat_bat_agm_12v_200ah' },
  { definitionId: 'bat_custom', materialId: 'mat_bat_lifepo4_48v_100ah' },

  // Protection
  { definitionId: 'prot_dc_breaker_32a', materialId: 'mat_prot_dc_breaker_32a' },
  { definitionId: 'prot_ac_breaker_32a', materialId: 'mat_prot_ac_breaker_32a' },
  { definitionId: 'prot_dc_fuse_15a', materialId: 'mat_prot_dc_fuse_15a' },
  { definitionId: 'prot_ac_fuse_25a', materialId: 'mat_prot_ac_fuse_25a' },
  { definitionId: 'prot_spd_dc', materialId: 'mat_prot_spd' },
  { definitionId: 'prot_isolator', materialId: 'mat_prot_isolator' },
  { definitionId: 'prot_mccb_63', materialId: 'mat_prot_mccb_63' },
  { definitionId: 'prot_mcb_16', materialId: 'mat_prot_mcb_16' },
  { definitionId: 'prot_rcd_30ma', materialId: 'mat_prot_rcd_30ma' },
  { definitionId: 'prot_ground', materialId: 'mat_prot_ground_terminal' },

  // Combiner / distribution / meter
  { definitionId: 'combiner_4', materialId: 'mat_junction_box', remarks: 'Combiner box approximated with a junction-box price' },
  { definitionId: 'distribution_8', materialId: 'mat_prot_enclosure', remarks: 'Distribution panel placeholder pricing' },
  { definitionId: 'meter_energy', materialId: 'mat_prot_mcb_16', remarks: 'Meter pricing — replace with utility-issued meter rate' },
];

/** Pin-kind → cable material mapping (used by the cable takeoff). */
export const CONNECTION_TYPE_TO_CABLE: Record<string, string> = {
  DC_POSITIVE: 'mat_cable_pv_dc',
  DC_NEGATIVE: 'mat_cable_pv_dc',
  AC_LINE: 'mat_cable_ac_1ph',
  AC_NEUTRAL: 'mat_cable_ac_1ph',
  AC_THREE_PHASE: 'mat_cable_ac_3ph',
  GROUND: 'mat_cable_ground',
  DATA: 'mat_cable_data',
};

/** Categories that participate in the "tax: materials" filter. */
export const MATERIAL_CATEGORIES: CostCategory[] = [
  'pv_equipment',
  'inverter_ups',
  'battery',
  'protection',
  'cable',
  'conduit',
  'mounting',
  'grounding',
  'consumables',
];
