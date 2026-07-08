import type {
  BatteryParams,
  ChargeControllerParams,
  InverterParams,
  ValidationError,
} from '@/types';
import type { ValidationContext } from '../context';
import { err } from '../context';
import { batteryBankVoltage } from '../../electricalFormulas';

export function batteryVoltageRule(ctx: ValidationContext): ValidationError[] {
  const issues: ValidationError[] = [];
  const batteries = ctx.byCategory.battery;
  if (batteries.length === 0) return issues;

  const bankV = Math.max(...batteries.map((b) => batteryBankVoltage(b.params as BatteryParams)));

  for (const inv of ctx.byCategory.inverter) {
    const p = inv.params as InverterParams;
    if (p.inverterType === 'grid_tie' || p.inverterType === 'direct') continue;
    if (!p.batteryVoltage) continue;
    if (Math.abs(p.batteryVoltage - bankV) > 1) {
      issues.push(
        err(
          'BATTERY_VOLTAGE_MISMATCH',
          `Battery bank voltage (${bankV} V) does not match ${inv.name} (${p.batteryVoltage} V).`,
          {
            nodeId: inv.id,
            hint: 'Add cells in series to raise the bank voltage, or pick a matching inverter.',
          },
        ),
      );
    }
  }

  for (const cc of ctx.byCategory.charge_controller) {
    const p = cc.params as ChargeControllerParams;
    if (Math.abs(p.nominalBatteryVoltage - bankV) > 1) {
      issues.push(
        err(
          'BATTERY_VOLTAGE_MISMATCH',
          `Battery bank voltage (${bankV} V) does not match ${cc.name} (${p.nominalBatteryVoltage} V).`,
          { nodeId: cc.id },
        ),
      );
    }
  }
  return issues;
}
