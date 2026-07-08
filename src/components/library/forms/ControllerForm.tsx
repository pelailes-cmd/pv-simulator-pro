import React from 'react';
import { NumberField, SelectField } from '@/components/ui/InputField';
import type { ChargeControllerParams } from '@/types';
import { Section, type FormProps } from './common';

export function ControllerForm({ params, onUpdate }: FormProps<ChargeControllerParams>) {
  return (
    <Section title="Charge Controller">
      <SelectField
        label="Type"
        value={params.controllerType}
        options={[
          { value: 'mppt', label: 'MPPT' },
          { value: 'pwm', label: 'PWM' },
          { value: 'custom', label: 'Custom' },
        ]}
        onChange={(v) => onUpdate({ controllerType: v })}
      />
      <NumberField label="Rated current" unit="A" value={params.ratedCurrentA} onChange={(v) => onUpdate({ ratedCurrentA: v })} />
      <NumberField label="Nominal battery voltage" unit="V" value={params.nominalBatteryVoltage} onChange={(v) => onUpdate({ nominalBatteryVoltage: v })} />
      <NumberField label="Max PV input voltage" unit="V" value={params.maxPvInputVoltage} onChange={(v) => onUpdate({ maxPvInputVoltage: v })} />
      <NumberField label="Max PV power" unit="W" value={params.maxPvPowerW} onChange={(v) => onUpdate({ maxPvPowerW: v })} step={100} />
      <NumberField label="Efficiency" unit="%" value={params.efficiency} onChange={(v) => onUpdate({ efficiency: v })} />
    </Section>
  );
}
