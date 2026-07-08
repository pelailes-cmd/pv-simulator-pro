import type { LoadParams, ProtectionParams, ValidationError } from '@/types';
import type { ValidationContext } from '../context';
import { warn } from '../context';
import { loadCurrentA, suggestedBreakerA } from '../../electricalFormulas';

export function protectionSizingRule(ctx: ValidationContext): ValidationError[] {
  const issues: ValidationError[] = [];
  for (const load of ctx.byCategory.load) {
    const params = load.params as LoadParams;
    const continuous = loadCurrentA(params);
    const suggested = suggestedBreakerA(continuous);
    for (const prot of ctx.byCategory.protection) {
      const pp = prot.params as ProtectionParams;
      if (pp.protectionType === 'ground') continue;
      const sameDomain =
        (params.currentMode === 'AC' && (pp.acDcRating === 'AC' || pp.acDcRating === 'AC_DC')) ||
        (params.currentMode === 'DC' && (pp.acDcRating === 'DC' || pp.acDcRating === 'AC_DC'));
      if (!sameDomain) continue;
      if (pp.ratedCurrentA < suggested * 0.9) {
        issues.push(
          warn(
            'BREAKER_UNDERSIZED',
            `${prot.name} (${pp.ratedCurrentA} A) may be undersized for ${load.name} (continuous ${continuous.toFixed(1)} A, suggested ≥ ${suggested.toFixed(1)} A).`,
            { nodeId: prot.id, hint: 'Sized at continuous current × 1.25 per common practice.' },
          ),
        );
      }
    }
  }
  return issues;
}
