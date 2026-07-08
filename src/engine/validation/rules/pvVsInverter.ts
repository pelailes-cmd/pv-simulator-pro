import type { InverterParams, PvModuleParams, ValidationError } from '@/types';
import type { ValidationContext } from '../context';
import { err, warn } from '../context';
import {
  inverterDcVoltageOk,
  inverterMpptOk,
  pvArrayIsc,
  pvArrayPowerW,
  pvStringVmp,
  pvStringVoc,
} from '../../electricalFormulas';

export function pvVsInverterRule(ctx: ValidationContext): ValidationError[] {
  const issues: ValidationError[] = [];
  const pvNodes = ctx.byCategory.pv_module;
  const inverters = ctx.byCategory.inverter;
  if (pvNodes.length === 0 || inverters.length === 0) return issues;

  const stringVmp = Math.max(...pvNodes.map((n) => pvStringVmp(n.params as PvModuleParams)));
  const stringVoc = Math.max(...pvNodes.map((n) => pvStringVoc(n.params as PvModuleParams)));
  const totalPvW = pvNodes.reduce((s, n) => s + pvArrayPowerW(n.params as PvModuleParams), 0);
  const arrayIsc = pvNodes.reduce((s, n) => s + pvArrayIsc(n.params as PvModuleParams), 0);

  for (const inv of inverters) {
    const p = inv.params as InverterParams;
    if (p.inverterType === 'off_grid' || p.inverterType === 'ups') continue;

    if (!inverterMpptOk(stringVmp, p)) {
      issues.push(
        err(
          'VOLTAGE_OUT_OF_RANGE',
          `String voltage (${stringVmp.toFixed(0)} V) is outside the MPPT range of ${inv.name} (${p.mpptVoltageMin}–${p.mpptVoltageMax} V).`,
          { nodeId: inv.id, hint: 'Adjust the panel series count or pick an inverter with a wider MPPT window.' },
        ),
      );
    }
    if (!inverterDcVoltageOk(stringVoc, p)) {
      issues.push(
        err(
          'OVERVOLTAGE',
          `Open-circuit voltage (${stringVoc.toFixed(0)} V) exceeds the inverter's max DC input (${p.dcInputVoltageMax} V).`,
          { nodeId: inv.id, hint: 'Reduce series-wired panels — Voc rises at cold temperatures and can damage the inverter.' },
        ),
      );
    }
    if (p.maxPvInputPowerW > 0 && totalPvW > p.maxPvInputPowerW * 1.3) {
      issues.push(
        err(
          'PV_OVERSIZED',
          `PV array (${(totalPvW / 1000).toFixed(2)} kW) far exceeds inverter limit (${(p.maxPvInputPowerW / 1000).toFixed(2)} kW).`,
          { nodeId: inv.id, hint: 'Either reduce panel count or move to a larger inverter.' },
        ),
      );
    } else if (p.maxPvInputPowerW > 0 && totalPvW > p.maxPvInputPowerW) {
      issues.push(
        warn(
          'PV_OVERSIZED_OK',
          `PV array is slightly larger than inverter — that's normal as long as it stays below ~130%.`,
          { nodeId: inv.id },
        ),
      );
    }
    if (p.maxPvInputCurrentA > 0 && arrayIsc > p.maxPvInputCurrentA) {
      issues.push(
        err(
          'OVERCURRENT',
          `Array Isc (${arrayIsc.toFixed(1)} A) exceeds inverter max PV input current (${p.maxPvInputCurrentA} A).`,
          { nodeId: inv.id, hint: 'Reduce parallel strings or split the array across multiple MPPT inputs.' },
        ),
      );
    }
  }
  return issues;
}
