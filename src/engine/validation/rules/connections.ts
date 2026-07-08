import type { ValidationError } from '@/types';
import type { ValidationContext } from '../context';
import { err, findPin } from '../context';
import { incompatibilityReason, pinsCompatible } from '../../connectionRules';

export function connectionsRule(ctx: ValidationContext): ValidationError[] {
  const issues: ValidationError[] = [];
  for (const c of ctx.project.connections) {
    const from = ctx.byId[c.fromNodeId];
    const to = ctx.byId[c.toNodeId];
    if (!from || !to) {
      issues.push(
        err('DANGLING_CONNECTION', 'A wire references a node that no longer exists.', {
          connectionId: c.id,
        }),
      );
      continue;
    }
    const fromPin = findPin(from, c.fromPinId);
    const toPin = findPin(to, c.toPinId);
    if (!fromPin || !toPin) {
      issues.push(
        err('PIN_NOT_FOUND', `Pin missing on ${!fromPin ? from.name : to.name}.`, {
          connectionId: c.id,
        }),
      );
      continue;
    }
    if (!pinsCompatible(fromPin, toPin)) {
      const reason = incompatibilityReason(fromPin, toPin) ?? 'Incompatible pins.';
      issues.push(
        err('INCOMPATIBLE_PINS', `${from.name} → ${to.name}: ${reason}`, {
          connectionId: c.id,
          hint: reason,
        }),
      );
    }
  }
  return issues;
}
