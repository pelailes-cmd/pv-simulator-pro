import type { PvModuleParams, ValidationError } from '@/types';
import type { ValidationContext } from '../context';
import { warn } from '../context';

/**
 * Warn when the panel `quantity` field disagrees with `series × parallel`.
 * The electrical engine uses series × parallel; quantity is for the BOM. A
 * mismatch is usually a typo and worth flagging.
 */
export function pvTopologyRule(ctx: ValidationContext): ValidationError[] {
  const issues: ValidationError[] = [];
  for (const inst of ctx.byCategory.pv_module) {
    const p = inst.params as PvModuleParams;
    const topology = Math.max(1, p.seriesCount) * Math.max(1, p.parallelCount);
    if (p.quantity > 0 && p.quantity !== topology) {
      issues.push(
        warn(
          'PV_TOPOLOGY_MISMATCH',
          `${inst.name}: quantity (${p.quantity}) does not match series × parallel (${p.seriesCount} × ${p.parallelCount} = ${topology}).`,
          {
            nodeId: inst.id,
            hint: 'The simulator uses series × parallel for power. Update one of the two so they match.',
          },
        ),
      );
    }
  }
  return issues;
}
