/**
 * Public validation engine API.
 *
 * The orchestrator is intentionally tiny: it builds the shared context once
 * and runs each rule from the registry in order. To add a rule, write a new
 * file under `validation/rules/` and append it to DEFAULT_RULES.
 */
import type { Connection, PinDefinition, Project, ValidationError } from '@/types';
import { DEFAULT_RULES, runRules } from './validation';
import { pinsCompatible } from './connectionRules';

export function validateProject(project: Project): ValidationError[] {
  return runRules(project, DEFAULT_RULES);
}

export function hasBlockingErrors(issues: ValidationError[]): boolean {
  return issues.some((i) => i.severity === 'error');
}

/** Re-exported for the connect-mode UI. */
export function canConnect(a: PinDefinition, b: PinDefinition): boolean {
  return pinsCompatible(a, b);
}

/** Same-connection helper used to dedup wires. */
export function sameConnection(
  c: Connection,
  fromNodeId: string,
  fromPinId: string,
  toNodeId: string,
  toPinId: string,
): boolean {
  return (
    (c.fromNodeId === fromNodeId && c.fromPinId === fromPinId && c.toNodeId === toNodeId && c.toPinId === toPinId) ||
    (c.fromNodeId === toNodeId && c.fromPinId === toPinId && c.toNodeId === fromNodeId && c.toPinId === fromPinId)
  );
}

export { DEFAULT_RULES };
export type { ValidationRule } from './validation';
