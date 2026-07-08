import type { Project, ValidationError } from '@/types';
import { buildContext, type ValidationContext } from './context';
import { connectionsRule } from './rules/connections';
import { dcIsolatorRule } from './rules/dcIsolator';
import { batteryVoltageRule } from './rules/batteryVoltage';
import { floatingPinsRule } from './rules/floatingPins';
import { protectionSizingRule } from './rules/protectionSizing';
import { pvTopologyRule } from './rules/pvTopology';
import { pvVsControllerRule } from './rules/pvVsController';
import { pvVsInverterRule } from './rules/pvVsInverter';
import { systemRequirementsRule } from './rules/systemRequirements';

export type ValidationRule = (ctx: ValidationContext) => ValidationError[];

/**
 * Ordered rule registry. Earlier rules surface higher-level issues first
 * (missing equipment) so the user sees the most actionable error at the top
 * of the panel. Adding a new rule means appending one line here.
 */
export const DEFAULT_RULES: ValidationRule[] = [
  systemRequirementsRule,
  connectionsRule,
  floatingPinsRule,
  pvVsInverterRule,
  pvVsControllerRule,
  batteryVoltageRule,
  pvTopologyRule,
  dcIsolatorRule,
  protectionSizingRule,
];

export function runRules(project: Project, rules: ValidationRule[] = DEFAULT_RULES): ValidationError[] {
  const ctx = buildContext(project);
  const out: ValidationError[] = [];
  for (const rule of rules) {
    out.push(...rule(ctx));
  }
  return out;
}

export { buildContext, type ValidationContext } from './context';
