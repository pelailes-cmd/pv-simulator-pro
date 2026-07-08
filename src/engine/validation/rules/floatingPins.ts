import type { PinKind, ProtectionParams, ValidationError } from '@/types';
import type { ValidationContext } from '../context';
import { warn } from '../context';

const REQUIRED_KINDS = new Set<PinKind>([
  'DC_POSITIVE',
  'DC_NEGATIVE',
  'AC_LINE',
  'AC_LINE_L1',
  'AC_LINE_L2',
  'AC_LINE_L3',
  'AC_NEUTRAL',
]);

export function floatingPinsRule(ctx: ValidationContext): ValidationError[] {
  const issues: ValidationError[] = [];
  for (const node of ctx.project.nodes) {
    const inst = node.instance;
    // Earthing terminals dangle by definition — they're already grounded.
    if (inst.category === 'protection' && (inst.params as ProtectionParams).protectionType === 'ground') {
      continue;
    }
    for (const pin of inst.pins) {
      if (!REQUIRED_KINDS.has(pin.kind)) continue;
      const key = `${inst.id}::${pin.id}`;
      if (!ctx.connectedPinKeys.has(key)) {
        issues.push(
          warn('FLOATING_PIN', `Unconnected pin "${pin.label}" on ${inst.name}.`, {
            nodeId: inst.id,
            pinId: pin.id,
            hint: 'Required electrical pins should be wired before running the simulation.',
          }),
        );
      }
    }
  }
  return issues;
}
