import type { ProtectionParams, ValidationError } from '@/types';
import type { ValidationContext } from '../context';
import { warn } from '../context';

/**
 * Most installation standards require a lockable DC isolator on the PV side
 * of an inverter. If PV and an inverter exist but no DC isolator/breaker
 * does, raise a warning (not an error — installer may handle it externally).
 */
export function dcIsolatorRule(ctx: ValidationContext): ValidationError[] {
  if (ctx.byCategory.pv_module.length === 0) return [];
  if (ctx.byCategory.inverter.length === 0 && ctx.byCategory.charge_controller.length === 0) return [];

  const hasDcIsolation = ctx.byCategory.protection.some((p) => {
    const pp = p.params as ProtectionParams;
    return (
      pp.acDcRating === 'DC' || pp.acDcRating === 'AC_DC'
    ) && (
      pp.protectionType === 'isolator' ||
      pp.protectionType === 'dc_breaker' ||
      pp.protectionType === 'dc_fuse'
    );
  });
  if (hasDcIsolation) return [];

  return [
    warn('MISSING_DC_ISOLATOR', 'No DC isolator or breaker between PV and the inverter/controller.', {
      hint: 'Most codes require a lockable DC isolator on the PV side for safe servicing.',
    }),
  ];
}
