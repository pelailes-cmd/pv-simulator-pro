import React from 'react';
import { NumberField, SelectField, TextField } from '@/components/ui/InputField';
import type {
  CombinerParams,
  DistributionParams,
  GeneratorParams,
  GridParams,
  MeterParams,
} from '@/types';
import { Section, type FormProps } from './common';

const PHASE_OPTIONS = [
  { value: 'single' as const, label: 'Single' },
  { value: 'three' as const, label: 'Three' },
];

export function GridForm({ params, onUpdate }: FormProps<GridParams>) {
  return (
    <Section title="Grid">
      <SelectField label="Phase" value={params.acPhase} options={PHASE_OPTIONS} onChange={(v) => onUpdate({ acPhase: v })} />
      <NumberField label="Voltage" unit="V" value={params.voltage} onChange={(v) => onUpdate({ voltage: v })} />
      <NumberField label="Frequency" unit="Hz" value={params.frequency} onChange={(v) => onUpdate({ frequency: v })} />
    </Section>
  );
}

export function GeneratorForm({ params, onUpdate }: FormProps<GeneratorParams>) {
  return (
    <Section title="Generator">
      <SelectField label="Phase" value={params.acPhase} options={PHASE_OPTIONS} onChange={(v) => onUpdate({ acPhase: v })} />
      <NumberField label="Rated AC output" unit="W" value={params.ratedAcOutputW} onChange={(v) => onUpdate({ ratedAcOutputW: v })} step={500} />
      <NumberField label="Voltage" unit="V" value={params.voltage} onChange={(v) => onUpdate({ voltage: v })} />
      <NumberField label="Frequency" unit="Hz" value={params.frequency} onChange={(v) => onUpdate({ frequency: v })} />
      <TextField label="Fuel type" value={params.fuelType ?? ''} onChangeText={(v) => onUpdate({ fuelType: v })} />
    </Section>
  );
}

export function MeterForm({ params, onUpdate }: FormProps<MeterParams>) {
  return (
    <Section title="Meter">
      <NumberField label="Voltage" unit="V" value={params.voltage} onChange={(v) => onUpdate({ voltage: v })} />
      <NumberField label="Current rating" unit="A" value={params.currentRating} onChange={(v) => onUpdate({ currentRating: v })} />
      <SelectField label="Phase" value={params.acPhase} options={PHASE_OPTIONS} onChange={(v) => onUpdate({ acPhase: v })} />
    </Section>
  );
}

export function CombinerForm({ params, onUpdate }: FormProps<CombinerParams>) {
  return (
    <Section title="Combiner Box">
      <NumberField label="Inputs" value={params.inputs} onChange={(v) => onUpdate({ inputs: v })} min={1} />
      <NumberField label="Rated current" unit="A" value={params.ratedCurrentA} onChange={(v) => onUpdate({ ratedCurrentA: v })} />
      <NumberField label="Rated voltage" unit="V" value={params.ratedVoltageV} onChange={(v) => onUpdate({ ratedVoltageV: v })} />
    </Section>
  );
}

export function DistributionForm({ params, onUpdate }: FormProps<DistributionParams>) {
  return (
    <Section title="Distribution Panel">
      <NumberField label="Ways" value={params.ways} onChange={(v) => onUpdate({ ways: v })} min={1} />
      <NumberField label="Rated current" unit="A" value={params.ratedCurrentA} onChange={(v) => onUpdate({ ratedCurrentA: v })} />
      <SelectField label="Phase" value={params.acPhase} options={PHASE_OPTIONS} onChange={(v) => onUpdate({ acPhase: v })} />
    </Section>
  );
}
