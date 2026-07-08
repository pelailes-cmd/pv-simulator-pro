import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import { NumberField, SelectField } from '@/components/ui/InputField';
import type { SimulationAssumptions } from '@/types';
import { SUPPORTED_HOURS } from '@/data/defaultAssumptions';
import { colors, fontSize, fontWeight, spacing } from '@/theme';

interface Props {
  assumptions: SimulationAssumptions;
  onChange: (partial: Partial<SimulationAssumptions>) => void;
  onChangeIrradiance: (hour: number, value: number) => void;
  onReset: () => void;
}

export function AssumptionsEditor({ assumptions, onChange, onChangeIrradiance, onReset }: Props) {
  const hourOptions = SUPPORTED_HOURS.map((h) => ({
    value: String(h),
    label: `${h}:00`,
  }));

  return (
    <View style={{ gap: spacing.md }}>
      <Card>
        <Text style={styles.sectionTitle}>Time of Day</Text>
        <SelectField
          label="Selected hour"
          value={String(assumptions.selectedHour)}
          options={hourOptions}
          onChange={(v) => onChange({ selectedHour: Number(v) })}
        />
        <Text style={styles.sectionTitle}>Irradiance profile</Text>
        {SUPPORTED_HOURS.map((hour) => (
          <NumberField
            key={hour}
            label={`${hour}:00 irradiance factor`}
            unit="0–1"
            step={0.05}
            min={0}
            max={1.2}
            value={assumptions.irradianceByHour[hour] ?? 0}
            onChange={(v) => onChangeIrradiance(hour, v)}
          />
        ))}
        <Text style={styles.hint} onPress={onReset}>
          ⤺ Reset to default irradiance profile.
        </Text>
      </Card>
      <Card>
        <Text style={styles.sectionTitle}>System Losses</Text>
        <NumberField
          label="Base system efficiency"
          unit="0–1"
          step={0.01}
          min={0.1}
          max={1}
          value={assumptions.systemEfficiency}
          onChange={(v) => onChange({ systemEfficiency: v })}
          hint="Catch-all multiplier; account for everything not modelled below."
        />
        <NumberField label="Temperature loss" unit="0–1" step={0.01} min={0} max={0.5} value={assumptions.temperatureLoss} onChange={(v) => onChange({ temperatureLoss: v })} />
        <NumberField label="Soiling loss" unit="0–1" step={0.01} min={0} max={0.5} value={assumptions.soilingLoss} onChange={(v) => onChange({ soilingLoss: v })} />
        <NumberField label="Cable loss" unit="0–1" step={0.005} min={0} max={0.2} value={assumptions.cableLoss} onChange={(v) => onChange({ cableLoss: v })} />
        <NumberField label="Derating factor" unit="0–1" step={0.01} min={0} max={0.5} value={assumptions.derating} onChange={(v) => onChange({ derating: v })} />
        <NumberField label="Ambient temperature" unit="°C" step={1} value={assumptions.ambientTempC} onChange={(v) => onChange({ ambientTempC: v })} />
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    color: colors.accent,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.sm,
  },
  hint: {
    color: colors.primary,
    fontSize: fontSize.xs,
    marginTop: spacing.xs,
  },
});
