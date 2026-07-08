import type { ChargeControllerParams, PvModuleParams, ValidationError } from '@/types';
import type { ValidationContext } from '../context';
import { err, warn } from '../context';
import { pvArrayPowerW, pvStringVoc } from '../../electricalFormulas';

export function pvVsControllerRule(ctx: ValidationContext): ValidationError[] {
  const issues: ValidationError[] = [];
  const controllers = ctx.byCategory.charge_controller;
  const pvNodes = ctx.byCategory.pv_module;
  if (controllers.length === 0 || pvNodes.length === 0) return issues;

  const stringVoc = Math.max(...pvNodes.map((n) => pvStringVoc(n.params as PvModuleParams)));
  const totalPvW = pvNodes.reduce((s, n) => s + pvArrayPowerW(n.params as PvModuleParams), 0);

  for (const cc of controllers) {
    const p = cc.params as ChargeControllerParams;
    if (stringVoc > p.maxPvInputVoltage) {
      issues.push(
        err(
          'CONTROLLER_OVERVOLTAGE',
          `PV string Voc (${stringVoc.toFixed(0)} V) exceeds ${cc.name} max input (${p.maxPvInputVoltage} V).`,
          { nodeId: cc.id },
        ),
      );
    }
    if (p.maxPvPowerW > 0 && totalPvW > p.maxPvPowerW * 1.1) {
      issues.push(
        warn(
          'CONTROLLER_OVERSIZED_PV',
          `PV array (${(totalPvW / 1000).toFixed(2)} kW) is larger than controller limit (${(p.maxPvPowerW / 1000).toFixed(2)} kW).`,
          { nodeId: cc.id },
        ),
      );
    }
  }
  return issues;
}
