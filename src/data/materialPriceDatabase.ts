import type { MaterialDatabaseItem } from '@/types';

/**
 * Sample material price database.
 *
 * Every price here is a PLACEHOLDER. The whole point of the Cost Settings
 * sheet and the per-row "unit cost" inputs is that the installer overrides
 * these for their local market. Do not treat any value as authoritative.
 *
 * `builtIn: true` distinguishes shipped rows from user-added rows so we can
 * preserve user edits across app updates.
 */
export const MATERIAL_PRICE_DATABASE: MaterialDatabaseItem[] = [
  // ---------- PV Equipment ----------
  { id: 'mat_pv_mono_400', itemCode: 'PV-MONO-400', name: 'Monocrystalline PV Panel, 400 Wp', category: 'pv_equipment', specification: '400 Wp class', unit: 'pc', defaultUnitCost: 8500, taxable: true, builtIn: true },
  { id: 'mat_pv_poly_330', itemCode: 'PV-POLY-330', name: 'Polycrystalline PV Panel, 330 Wp', category: 'pv_equipment', specification: '330 Wp class', unit: 'pc', defaultUnitCost: 6800, taxable: true, builtIn: true },
  { id: 'mat_pv_bifacial_540', itemCode: 'PV-BIF-540', name: 'Bifacial PV Panel, 540 Wp', category: 'pv_equipment', specification: '540 Wp', unit: 'pc', defaultUnitCost: 12500, taxable: true, builtIn: true },
  { id: 'mat_pv_thinfilm_120', itemCode: 'PV-TF-120', name: 'Thin Film PV Panel, 120 Wp', category: 'pv_equipment', specification: '120 Wp', unit: 'pc', defaultUnitCost: 3200, taxable: true, builtIn: true },

  // ---------- Inverters / UPS ----------
  { id: 'mat_inv_hybrid_5k', itemCode: 'INV-HYB-5K', name: 'Hybrid Inverter, 5 kW', category: 'inverter_ups', specification: 'Single phase, 48V battery', unit: 'pc', defaultUnitCost: 85000, taxable: true, builtIn: true },
  { id: 'mat_inv_grid_tie_5k', itemCode: 'INV-GTI-5K', name: 'Grid-Tie Inverter, 5 kW', category: 'inverter_ups', specification: 'Single phase', unit: 'pc', defaultUnitCost: 55000, taxable: true, builtIn: true },
  { id: 'mat_inv_off_grid_3k', itemCode: 'INV-OG-3K', name: 'Off-Grid Inverter, 3 kW', category: 'inverter_ups', unit: 'pc', defaultUnitCost: 32000, taxable: true, builtIn: true },
  { id: 'mat_inv_direct_2k', itemCode: 'INV-DIR-2K', name: 'Direct Inverter, 2 kW', category: 'inverter_ups', unit: 'pc', defaultUnitCost: 22000, taxable: true, builtIn: true },
  { id: 'mat_ups_1k', itemCode: 'UPS-1K', name: 'UPS, 1 kVA', category: 'inverter_ups', unit: 'pc', defaultUnitCost: 14000, taxable: true, builtIn: true },

  // ---------- Charge controllers ----------
  { id: 'mat_cc_mppt_60', itemCode: 'CC-MPPT-60', name: 'MPPT Charge Controller, 60A', category: 'pv_equipment', unit: 'pc', defaultUnitCost: 18000, taxable: true, builtIn: true },
  { id: 'mat_cc_pwm_30', itemCode: 'CC-PWM-30', name: 'PWM Charge Controller, 30A', category: 'pv_equipment', unit: 'pc', defaultUnitCost: 2400, taxable: true, builtIn: true },

  // ---------- Batteries ----------
  { id: 'mat_bat_lifepo4_48v_100ah', itemCode: 'BAT-LFP-48-100', name: 'LiFePO4 Battery, 48V 100Ah', category: 'battery', specification: '~5 kWh', unit: 'pc', defaultUnitCost: 95000, taxable: true, builtIn: true },
  { id: 'mat_bat_liion_48v_100ah', itemCode: 'BAT-LI-48-100', name: 'Li-ion Battery, 48V 100Ah', category: 'battery', unit: 'pc', defaultUnitCost: 78000, taxable: true, builtIn: true },
  { id: 'mat_bat_lead_12v_200ah', itemCode: 'BAT-PB-12-200', name: 'Lead-Acid Battery, 12V 200Ah', category: 'battery', unit: 'pc', defaultUnitCost: 9500, taxable: true, builtIn: true },
  { id: 'mat_bat_gel_12v_150ah', itemCode: 'BAT-GEL-12-150', name: 'Gel Battery, 12V 150Ah', category: 'battery', unit: 'pc', defaultUnitCost: 11000, taxable: true, builtIn: true },
  { id: 'mat_bat_agm_12v_200ah', itemCode: 'BAT-AGM-12-200', name: 'AGM Battery, 12V 200Ah', category: 'battery', unit: 'pc', defaultUnitCost: 13000, taxable: true, builtIn: true },

  // ---------- Protection ----------
  { id: 'mat_prot_dc_breaker_32a', itemCode: 'PR-DCB-32', name: 'DC Breaker, 32 A, 600 V', category: 'protection', unit: 'pc', defaultUnitCost: 950, taxable: true, builtIn: true },
  { id: 'mat_prot_ac_breaker_32a', itemCode: 'PR-ACB-32', name: 'AC Breaker, 32 A, 230 V', category: 'protection', unit: 'pc', defaultUnitCost: 480, taxable: true, builtIn: true },
  { id: 'mat_prot_dc_fuse_15a', itemCode: 'PR-DCF-15', name: 'DC Fuse, 15 A, 1000 V', category: 'protection', unit: 'pc', defaultUnitCost: 280, taxable: true, builtIn: true },
  { id: 'mat_prot_ac_fuse_25a', itemCode: 'PR-ACF-25', name: 'AC Fuse, 25 A', category: 'protection', unit: 'pc', defaultUnitCost: 220, taxable: true, builtIn: true },
  { id: 'mat_prot_spd', itemCode: 'PR-SPD-T2', name: 'SPD Type 2, DC/AC', category: 'protection', unit: 'pc', defaultUnitCost: 1800, taxable: true, builtIn: true },
  { id: 'mat_prot_isolator', itemCode: 'PR-ISO-25', name: 'DC Isolator / Disconnect Switch, 25 A', category: 'protection', unit: 'pc', defaultUnitCost: 1400, taxable: true, builtIn: true },
  { id: 'mat_prot_mccb_63', itemCode: 'PR-MCCB-63', name: 'MCCB, 63 A', category: 'protection', unit: 'pc', defaultUnitCost: 2400, taxable: true, builtIn: true },
  { id: 'mat_prot_mcb_16', itemCode: 'PR-MCB-16', name: 'MCB, 16 A', category: 'protection', unit: 'pc', defaultUnitCost: 320, taxable: true, builtIn: true },
  { id: 'mat_prot_rcd_30ma', itemCode: 'PR-RCD-30', name: 'RCD / RCCB, 30 mA', category: 'protection', unit: 'pc', defaultUnitCost: 1700, taxable: true, builtIn: true },
  { id: 'mat_prot_ground_terminal', itemCode: 'PR-GND-TERM', name: 'Grounding Terminal', category: 'protection', unit: 'pc', defaultUnitCost: 180, taxable: true, builtIn: true },
  { id: 'mat_prot_enclosure', itemCode: 'PR-ENCL', name: 'Protection Enclosure, IP65', category: 'protection', unit: 'pc', defaultUnitCost: 2200, taxable: true, builtIn: true },

  // ---------- Cables ----------
  { id: 'mat_cable_pv_dc', itemCode: 'CBL-PV-6', name: 'PV DC Cable, 6 mm² (red/black)', category: 'cable', specification: '1500 V DC', unit: 'm', defaultUnitCost: 95, taxable: true, wasteFactor: 0.1, builtIn: true },
  { id: 'mat_cable_battery', itemCode: 'CBL-BAT-25', name: 'Battery Cable, 25 mm²', category: 'cable', unit: 'm', defaultUnitCost: 320, taxable: true, wasteFactor: 0.1, builtIn: true },
  { id: 'mat_cable_ac_1ph', itemCode: 'CBL-AC-10', name: 'AC Cable, 10 mm², 1Ø', category: 'cable', unit: 'm', defaultUnitCost: 135, taxable: true, wasteFactor: 0.1, builtIn: true },
  { id: 'mat_cable_ac_3ph', itemCode: 'CBL-AC-4C-10', name: 'AC Cable, 4C × 10 mm², 3Ø', category: 'cable', unit: 'm', defaultUnitCost: 420, taxable: true, wasteFactor: 0.1, builtIn: true },
  { id: 'mat_cable_ground', itemCode: 'CBL-GND-10', name: 'Grounding Cable, 10 mm² (green)', category: 'cable', unit: 'm', defaultUnitCost: 110, taxable: true, wasteFactor: 0.1, builtIn: true },
  { id: 'mat_cable_data', itemCode: 'CBL-CTRL-1.5', name: 'Control / Comms Cable, 1.5 mm²', category: 'cable', unit: 'm', defaultUnitCost: 55, taxable: true, wasteFactor: 0.1, builtIn: true },

  // ---------- Conduit and trays ----------
  { id: 'mat_conduit_pvc_20', itemCode: 'CND-PVC-20', name: 'PVC Conduit, 20 mm', category: 'conduit', unit: 'm', defaultUnitCost: 65, taxable: true, wasteFactor: 0.1, builtIn: true },
  { id: 'mat_conduit_flex_20', itemCode: 'CND-FLEX-20', name: 'Flexible Conduit, 20 mm', category: 'conduit', unit: 'm', defaultUnitCost: 85, taxable: true, wasteFactor: 0.1, builtIn: true },
  { id: 'mat_cable_tray_100', itemCode: 'CT-100', name: 'Cable Tray, 100 mm wide (placeholder)', category: 'conduit', unit: 'm', defaultUnitCost: 380, taxable: true, builtIn: true },
  { id: 'mat_junction_box', itemCode: 'JB-IP65', name: 'Junction Box, IP65', category: 'conduit', unit: 'pc', defaultUnitCost: 280, taxable: true, builtIn: true },
  { id: 'mat_terminal_block', itemCode: 'TB-12', name: 'Terminal Block, 12-pole', category: 'conduit', unit: 'pc', defaultUnitCost: 220, taxable: true, builtIn: true },

  // ---------- Mounting ----------
  { id: 'mat_rail', itemCode: 'MNT-RAIL', name: 'Aluminum Mounting Rail (per meter)', category: 'mounting', unit: 'm', defaultUnitCost: 380, taxable: true, builtIn: true },
  { id: 'mat_mid_clamp', itemCode: 'MNT-MID', name: 'Mid Clamp', category: 'mounting', unit: 'pc', defaultUnitCost: 120, taxable: true, builtIn: true },
  { id: 'mat_end_clamp', itemCode: 'MNT-END', name: 'End Clamp', category: 'mounting', unit: 'pc', defaultUnitCost: 140, taxable: true, builtIn: true },
  { id: 'mat_rail_splice', itemCode: 'MNT-SPLICE', name: 'Rail Splice', category: 'mounting', unit: 'pc', defaultUnitCost: 220, taxable: true, builtIn: true },
  { id: 'mat_l_foot', itemCode: 'MNT-LFOOT', name: 'L-Foot / Roof Hook', category: 'mounting', unit: 'pc', defaultUnitCost: 180, taxable: true, builtIn: true },
  { id: 'mat_ground_rack', itemCode: 'MNT-GRACK', name: 'Ground-mounted rack (placeholder)', category: 'mounting', unit: 'set', defaultUnitCost: 12000, taxable: true, builtIn: true },

  // ---------- Grounding ----------
  { id: 'mat_ground_rod', itemCode: 'GND-ROD', name: 'Ground Rod, 2.4 m, copper-clad', category: 'grounding', unit: 'pc', defaultUnitCost: 950, taxable: true, builtIn: true },
  { id: 'mat_ground_clamp', itemCode: 'GND-CLP', name: 'Ground Clamp', category: 'grounding', unit: 'pc', defaultUnitCost: 240, taxable: true, builtIn: true },
  { id: 'mat_busbar', itemCode: 'GND-BUS', name: 'Grounding Busbar', category: 'grounding', unit: 'pc', defaultUnitCost: 850, taxable: true, builtIn: true },
  { id: 'mat_bonding_jumper', itemCode: 'GND-JUMP', name: 'Bonding Jumper', category: 'grounding', unit: 'pc', defaultUnitCost: 180, taxable: true, builtIn: true },
  { id: 'mat_earth_pit', itemCode: 'GND-PIT', name: 'Earth Pit (placeholder)', category: 'grounding', unit: 'set', defaultUnitCost: 4500, taxable: true, builtIn: true },
  { id: 'mat_exo_weld', itemCode: 'GND-EXO', name: 'Exothermic Welding Kit (placeholder)', category: 'grounding', unit: 'pc', defaultUnitCost: 1200, taxable: true, builtIn: true },

  // ---------- Consumables ----------
  { id: 'mat_cable_lug', itemCode: 'CON-LUG', name: 'Cable Lug', category: 'consumables', unit: 'pc', defaultUnitCost: 25, taxable: true, builtIn: true },
  { id: 'mat_cable_gland', itemCode: 'CON-GLD', name: 'Cable Gland', category: 'consumables', unit: 'pc', defaultUnitCost: 45, taxable: true, builtIn: true },
  { id: 'mat_cable_tie', itemCode: 'CON-TIE', name: 'Cable Tie (per 100)', category: 'consumables', unit: 'pack', defaultUnitCost: 120, taxable: true, builtIn: true },
  { id: 'mat_heat_shrink', itemCode: 'CON-HS', name: 'Heat Shrink Tubing', category: 'consumables', unit: 'm', defaultUnitCost: 35, taxable: true, builtIn: true },
  { id: 'mat_electrical_tape', itemCode: 'CON-TAPE', name: 'Electrical Tape, PVC', category: 'consumables', unit: 'roll', defaultUnitCost: 35, taxable: true, builtIn: true },
  { id: 'mat_label_set', itemCode: 'CON-LBL', name: 'Wire / Equipment Label Set', category: 'consumables', unit: 'set', defaultUnitCost: 250, taxable: true, builtIn: true },
  { id: 'mat_sealant', itemCode: 'CON-SLT', name: 'Silicone Sealant', category: 'consumables', unit: 'tube', defaultUnitCost: 180, taxable: true, builtIn: true },
  { id: 'mat_screws_bolts', itemCode: 'CON-FAST', name: 'Screws / Bolts / Nuts / Washers (allowance)', category: 'consumables', unit: 'set', defaultUnitCost: 1200, taxable: true, builtIn: true },
  { id: 'mat_misc_consumables', itemCode: 'CON-MISC', name: 'Misc. Consumables (allowance)', category: 'consumables', unit: 'set', defaultUnitCost: 1500, taxable: true, builtIn: true },
  { id: 'mat_pvc_solvent', itemCode: 'CON-SOLV', name: 'PVC Solvent Cement', category: 'consumables', unit: 'can', defaultUnitCost: 240, taxable: true, builtIn: true },
  { id: 'mat_drill_bit', itemCode: 'CON-DRILL', name: 'Drill Bits Allowance', category: 'consumables', unit: 'set', defaultUnitCost: 600, taxable: true, builtIn: true },
  { id: 'mat_cutting_disc', itemCode: 'CON-CUT', name: 'Cutting Disc Allowance', category: 'consumables', unit: 'set', defaultUnitCost: 500, taxable: true, builtIn: true },

  // ---------- Tools / equipment rental ----------
  { id: 'mat_tool_general', itemCode: 'TOOL-GEN', name: 'General Hand & Power Tools (allowance)', category: 'tools', unit: 'day', defaultUnitCost: 600, taxable: true, builtIn: true },
  { id: 'mat_tool_scaffold', itemCode: 'TOOL-SCAF', name: 'Scaffolding Rental (placeholder)', category: 'tools', unit: 'day', defaultUnitCost: 800, taxable: true, builtIn: true },

  // ---------- Services / Permits / Misc ----------
  { id: 'mat_svc_perm', itemCode: 'SVC-PERMIT', name: 'Permit Processing (placeholder)', category: 'permits', unit: 'lot', defaultUnitCost: 5000, taxable: false, builtIn: true },
  { id: 'mat_svc_misc', itemCode: 'SVC-MISC', name: 'Miscellaneous Services', category: 'miscellaneous', unit: 'lot', defaultUnitCost: 0, taxable: true, builtIn: true },
];

export function findMaterial(id: string): MaterialDatabaseItem | undefined {
  return MATERIAL_PRICE_DATABASE.find((m) => m.id === id);
}

export function findMaterialByCode(code: string): MaterialDatabaseItem | undefined {
  return MATERIAL_PRICE_DATABASE.find((m) => m.itemCode === code);
}
