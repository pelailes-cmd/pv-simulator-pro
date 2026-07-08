import React from 'react';
import { NumberField, SelectField, TextField } from '@/components/ui/InputField';
import type { PvModuleParams } from '@/types';
import { Section, type FormProps } from './common';

export function PvForm({ params, onUpdate }: FormProps<PvModuleParams>) {
  return (
    <Section title="PV Module">
      <TextField label="Manufacturer" value={params.manufacturer ?? ''} onChangeText={(v) => onUpdate({ manufacturer: v })} />
      <SelectField
        label="Type"
        value={params.pvType}
        options={[
          { value: 'mono', label: 'Monocrystalline' },
          { value: 'poly', label: 'Polycrystalline' },
          { value: 'bifacial', label: 'Bifacial' },
          { value: 'thin_film', label: 'Thin Film' },
          { value: 'custom', label: 'Custom' },
        ]}
        onChange={(v) => onUpdate({ pvType: v })}
      />
      <NumberField label="Rated power" unit="Wp" value={params.ratedWp} onChange={(v) => onUpdate({ ratedWp: v })} step={10} />
      <NumberField label="Vmp" unit="V" value={params.vmp} onChange={(v) => onUpdate({ vmp: v })} step={0.5} />
      <NumberField label="Imp" unit="A" value={params.imp} onChange={(v) => onUpdate({ imp: v })} step={0.1} />
      <NumberField label="Voc" unit="V" value={params.voc} onChange={(v) => onUpdate({ voc: v })} step={0.5} />
      <NumberField label="Isc" unit="A" value={params.isc} onChange={(v) => onUpdate({ isc: v })} step={0.1} />
      <NumberField label="Efficiency" unit="%" value={params.efficiency} onChange={(v) => onUpdate({ efficiency: v })} step={0.5} />
      <NumberField label="Temp coefficient" unit="%/°C" value={params.tempCoefficient} onChange={(v) => onUpdate({ tempCoefficient: v })} step={0.05} />
      <NumberField label="Quantity (panels)" value={params.quantity} onChange={(v) => onUpdate({ quantity: v })} min={1} />
      <NumberField label="Series count" value={params.seriesCount} onChange={(v) => onUpdate({ seriesCount: v })} min={1} />
      <NumberField label="Parallel count" value={params.parallelCount} onChange={(v) => onUpdate({ parallelCount: v })} min={1} />
      <NumberField label="Bifacial gain" unit="%" value={params.bifacialGain} onChange={(v) => onUpdate({ bifacialGain: v })} step={1} />
      <NumberField label="Degradation" unit="%/yr" value={params.degradation} onChange={(v) => onUpdate({ degradation: v })} step={0.1} />
      <TextField label="Orientation" value={params.orientation ?? ''} onChangeText={(v) => onUpdate({ orientation: v })} placeholder="South 30°" />
    </Section>
  );
}
