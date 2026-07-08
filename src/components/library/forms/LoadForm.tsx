import React from 'react';
import { NumberField, SelectField, ToggleField } from '@/components/ui/InputField';
import type { LoadParams } from '@/types';
import { Section, type FormProps } from './common';

export function LoadForm({ params, onUpdate }: FormProps<LoadParams>) {
  return (
    <Section title="Load">
      <SelectField
        label="Current mode"
        value={params.currentMode}
        options={[
          { value: 'AC', label: 'AC' },
          { value: 'DC', label: 'DC' },
        ]}
        onChange={(v) => onUpdate({ currentMode: v })}
      />
      {params.currentMode === 'AC' ? (
        <SelectField
          label="AC phase"
          value={params.phase ?? 'single'}
          options={[
            { value: 'single', label: 'Single' },
            { value: 'three', label: 'Three' },
          ]}
          onChange={(v) => onUpdate({ phase: v })}
        />
      ) : null}
      <NumberField label="Voltage" unit="V" value={params.voltage} onChange={(v) => onUpdate({ voltage: v })} />
      <NumberField label="Power" unit="W" value={params.powerW} onChange={(v) => onUpdate({ powerW: v })} step={50} />
      <NumberField label="Power factor" unit="0–1" value={params.powerFactor} onChange={(v) => onUpdate({ powerFactor: v })} step={0.05} min={0.1} max={1} />
      <NumberField label="Daily operating hours" unit="h" value={params.dailyHours} onChange={(v) => onUpdate({ dailyHours: v })} step={0.5} />
      <ToggleField label="Critical load" hint="Backed up first when grid is lost." value={params.critical} onChange={(v) => onUpdate({ critical: v })} />
    </Section>
  );
}
