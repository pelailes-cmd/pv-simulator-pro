import React from 'react';
import { NumberField, SelectField } from '@/components/ui/InputField';
import type { BatteryParams } from '@/types';
import { Section, type FormProps } from './common';

export function BatteryForm({ params, onUpdate }: FormProps<BatteryParams>) {
  return (
    <Section title="Battery">
      <SelectField
        label="Chemistry"
        value={params.chemistry}
        options={[
          { value: 'lithium_ion', label: 'Li-ion' },
          { value: 'lifepo4', label: 'LiFePO4' },
          { value: 'lead_acid', label: 'Lead Acid' },
          { value: 'gel', label: 'Gel' },
          { value: 'agm', label: 'AGM' },
          { value: 'custom', label: 'Custom' },
        ]}
        onChange={(v) => onUpdate({ chemistry: v })}
      />
      <NumberField label="Nominal voltage" unit="V" value={params.nominalVoltage} onChange={(v) => onUpdate({ nominalVoltage: v })} />
      <NumberField label="Capacity" unit="Ah" value={params.capacityAh} onChange={(v) => onUpdate({ capacityAh: v })} step={10} />
      <NumberField label="Max charge current" unit="A" value={params.maxChargeCurrentA} onChange={(v) => onUpdate({ maxChargeCurrentA: v })} />
      <NumberField label="Max discharge current" unit="A" value={params.maxDischargeCurrentA} onChange={(v) => onUpdate({ maxDischargeCurrentA: v })} />
      <NumberField label="Depth of discharge" unit="0–1" value={params.depthOfDischarge} onChange={(v) => onUpdate({ depthOfDischarge: v })} step={0.05} min={0.1} max={1} />
      <NumberField label="Round-trip efficiency" unit="0–1" value={params.roundTripEfficiency} onChange={(v) => onUpdate({ roundTripEfficiency: v })} step={0.05} min={0.1} max={1} />
      <NumberField label="Quantity" value={params.quantity} onChange={(v) => onUpdate({ quantity: v })} min={1} />
      <NumberField label="Series count" value={params.seriesCount} onChange={(v) => onUpdate({ seriesCount: v })} min={1} />
      <NumberField label="Parallel count" value={params.parallelCount} onChange={(v) => onUpdate({ parallelCount: v })} min={1} />
    </Section>
  );
}
