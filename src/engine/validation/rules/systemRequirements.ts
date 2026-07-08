import type { InverterParams, SystemType, ValidationError } from '@/types';
import type { ValidationContext } from '../context';
import { err, warn } from '../context';

interface Requirement {
  pv?: boolean;
  inverter?: boolean;
  controller?: boolean;
  battery?: boolean;
  load?: boolean;
}

const REQUIREMENTS: Record<SystemType, Requirement> = {
  grid_tie: { pv: true, inverter: true },
  hybrid: { pv: true, inverter: true, battery: true, load: true },
  off_grid: { pv: true, inverter: true, battery: true, load: true },
  pv_ups: { pv: true, inverter: true, battery: true, load: true },
  pv_battery: { pv: true, controller: true, battery: true, load: true },
  custom: {},
};

export function systemRequirementsRule(ctx: ValidationContext): ValidationError[] {
  const issues: ValidationError[] = [];
  const req = REQUIREMENTS[ctx.project.systemType];

  if (req.pv && ctx.byCategory.pv_module.length === 0) {
    issues.push(
      err('MISSING_PV', 'No PV source found.', {
        hint: 'Drop at least one PV module onto the workspace.',
      }),
    );
  }
  if (req.inverter && ctx.byCategory.inverter.length === 0) {
    issues.push(
      err('MISSING_INVERTER', 'No inverter/UPS found.', {
        hint: "This system type needs an inverter, hybrid inverter, or UPS to convert DC into AC.",
      }),
    );
  }
  if (req.controller && ctx.byCategory.charge_controller.length === 0) {
    issues.push(
      err('MISSING_CONTROLLER', 'A charge controller is required for this system type.', {
        hint: 'Add an MPPT or PWM charge controller between PV and the battery.',
      }),
    );
  }
  if (req.battery && ctx.byCategory.battery.length === 0) {
    issues.push(
      err('MISSING_BATTERY', 'This system type needs a battery bank.', {
        hint: "Off-grid, hybrid, and UPS systems can't back up loads without a battery.",
      }),
    );
  }
  if (req.load && ctx.byCategory.load.length === 0) {
    issues.push(
      err('MISSING_LOAD', 'No load defined.', {
        hint: "Drop at least one AC or DC load so the simulator knows what you're powering.",
      }),
    );
  }

  if (
    ctx.project.systemType === 'pv_ups' &&
    !ctx.byCategory.inverter.some((i) => (i.params as InverterParams).inverterType === 'ups')
  ) {
    issues.push(
      warn('UPS_RECOMMENDED', 'PV + UPS system without a UPS unit.', {
        hint: 'Add a UPS so loads stay on during grid loss.',
      }),
    );
  }
  return issues;
}
