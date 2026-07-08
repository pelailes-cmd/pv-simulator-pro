import React from 'react';
import { NumberField, SelectField } from '@/components/ui/InputField';
import type { InverterParams } from '@/types';
import { Section, type FormProps } from './common';

export function InverterForm({ params, onUpdate }: FormProps<InverterParams>) {
  return (
    <Section title="Inverter / UPS">
      <SelectField
        label="Type"
        value={params.inverterType}
        options={[
          { value: 'hybrid', label: 'Hybrid' },
          { value: 'grid_tie', label: 'Grid-Tie' },
          { value: 'off_grid', label: 'Off-Grid' },
          { value: 'ups', label: 'UPS' },
          { value: 'direct', label: 'Direct' },
        ]}
        onChange={(v) => onUpdate({ inverterType: v })}
      />
      <NumberField label="Rated AC output" unit="W" value={params.ratedAcOutputW} onChange={(v) => onUpdate({ ratedAcOutputW: v })} step={100} />
      <NumberField label="DC input min" unit="V" value={params.dcInputVoltageMin} onChange={(v) => onUpdate({ dcInputVoltageMin: v })} />
      <NumberField label="DC input max" unit="V" value={params.dcInputVoltageMax} onChange={(v) => onUpdate({ dcInputVoltageMax: v })} />
      <NumberField label="MPPT min" unit="V" value={params.mpptVoltageMin} onChange={(v) => onUpdate({ mpptVoltageMin: v })} />
      <NumberField label="MPPT max" unit="V" value={params.mpptVoltageMax} onChange={(v) => onUpdate({ mpptVoltageMax: v })} />
      <NumberField label="Max PV input power" unit="W" value={params.maxPvInputPowerW} onChange={(v) => onUpdate({ maxPvInputPowerW: v })} step={100} />
      <NumberField label="Max PV input current" unit="A" value={params.maxPvInputCurrentA} onChange={(v) => onUpdate({ maxPvInputCurrentA: v })} step={0.5} />
      <NumberField label="AC output voltage" unit="V" value={params.acOutputVoltage} onChange={(v) => onUpdate({ acOutputVoltage: v })} />
      <SelectField
        label="AC phase"
        value={params.acPhase}
        options={[
          { value: 'single', label: 'Single Phase' },
          { value: 'three', label: 'Three Phase' },
        ]}
        onChange={(v) => onUpdate({ acPhase: v })}
      />
      <NumberField label="Frequency" unit="Hz" value={params.frequency} onChange={(v) => onUpdate({ frequency: v })} />
      <NumberField label="Efficiency" unit="%" value={params.efficiency} onChange={(v) => onUpdate({ efficiency: v })} step={0.5} />
      <NumberField label="Surge rating" unit="W" value={params.surgeRatingW ?? 0} onChange={(v) => onUpdate({ surgeRatingW: v })} />
      <NumberField label="Battery voltage" unit="V" value={params.batteryVoltage ?? 0} onChange={(v) => onUpdate({ batteryVoltage: v })} />
    </Section>
  );
}
