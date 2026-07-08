import React from 'react';
import { NumberField, SelectField, TextField } from '@/components/ui/InputField';
import type { ProtectionParams } from '@/types';
import { Section, type FormProps } from './common';

export function ProtectionForm({ params, onUpdate }: FormProps<ProtectionParams>) {
  return (
    <Section title="Protection">
      <SelectField
        label="Type"
        value={params.protectionType}
        options={[
          { value: 'dc_breaker', label: 'DC Breaker' },
          { value: 'ac_breaker', label: 'AC Breaker' },
          { value: 'dc_fuse', label: 'DC Fuse' },
          { value: 'ac_fuse', label: 'AC Fuse' },
          { value: 'spd', label: 'SPD' },
          { value: 'isolator', label: 'Isolator' },
          { value: 'mccb', label: 'MCCB' },
          { value: 'mcb', label: 'MCB' },
          { value: 'rcd', label: 'RCD/RCCB' },
          { value: 'ground', label: 'Ground' },
        ]}
        onChange={(v) => onUpdate({ protectionType: v })}
      />
      <NumberField label="Rated voltage" unit="V" value={params.ratedVoltage} onChange={(v) => onUpdate({ ratedVoltage: v })} />
      <NumberField label="Rated current" unit="A" value={params.ratedCurrentA} onChange={(v) => onUpdate({ ratedCurrentA: v })} />
      <NumberField label="Breaking capacity" unit="kA" value={params.breakingCapacityKA ?? 0} onChange={(v) => onUpdate({ breakingCapacityKA: v })} />
      <SelectField
        label="AC/DC rating"
        value={params.acDcRating}
        options={[
          { value: 'AC', label: 'AC' },
          { value: 'DC', label: 'DC' },
          { value: 'AC_DC', label: 'AC + DC' },
        ]}
        onChange={(v) => onUpdate({ acDcRating: v })}
      />
      <NumberField label="Poles" value={params.poles} onChange={(v) => onUpdate({ poles: v })} min={1} max={4} />
      <TextField label="Standard / reference" value={params.standardRef ?? ''} onChangeText={(v) => onUpdate({ standardRef: v })} />
    </Section>
  );
}
