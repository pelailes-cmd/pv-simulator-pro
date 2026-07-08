import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import { NumberField, ToggleField } from '@/components/ui/InputField';
import { Button } from '@/components/ui/Button';
import type { CompareAssumptions } from '@/types';
import { colors, fontSize, fontWeight, spacing } from '@/theme';

interface Props {
  assumptions: CompareAssumptions;
  onChange: (patch: Partial<CompareAssumptions>) => void;
  onReset?: () => void;
}

/** Compact editor for the compare-side assumptions (tariff, degradation,
 *  maintenance, etc.). Same UX pattern as the estimate settings sheet. */
export function CompareAssumptionsPanel({ assumptions, onChange, onReset }: Props) {
  return (
    <View style={{ gap: spacing.md }}>
      <Card>
        <Section title="Tariff">
          <NumberField label="Electricity rate" value={assumptions.electricityRate} step={0.5} onChange={(v) => onChange({ electricityRate: v })} />
          <NumberField label="Export rate" value={assumptions.exportRate} step={0.25} onChange={(v) => onChange({ exportRate: v })} />
          <NumberField label="Fixed monthly charge" value={assumptions.fixedMonthlyCharge} step={10} onChange={(v) => onChange({ fixedMonthlyCharge: v })} />
          <NumberField label="Demand charge" value={assumptions.demandCharge} step={10} onChange={(v) => onChange({ demandCharge: v })} />
          <ToggleField label="Tax included in tariff" value={assumptions.taxIncluded} onChange={(v) => onChange({ taxIncluded: v })} />
        </Section>
      </Card>
      <Card>
        <Section title="System behaviour">
          <NumberField label="Self-consumption ratio" unit="0–1" step={0.05} min={0} max={1} value={assumptions.selfConsumptionRatio} onChange={(v) => onChange({ selfConsumptionRatio: v })} />
          <NumberField label="Export ratio" unit="0–1" step={0.05} min={0} max={1} value={assumptions.exportRatio} onChange={(v) => onChange({ exportRatio: v })} />
          <NumberField label="Inverter efficiency" unit="0–1" step={0.01} min={0.5} max={1} value={assumptions.inverterEfficiency} onChange={(v) => onChange({ inverterEfficiency: v })} />
          <NumberField label="Battery efficiency" unit="0–1" step={0.01} min={0.5} max={1} value={assumptions.batteryEfficiency} onChange={(v) => onChange({ batteryEfficiency: v })} />
        </Section>
      </Card>
      <Card>
        <Section title="Long-term">
          <NumberField label="Analysis period" unit="years" step={1} min={1} max={30} value={assumptions.analysisYears} onChange={(v) => onChange({ analysisYears: v })} />
          <NumberField label="Annual escalation" unit="%" step={0.5} min={0} max={20} value={assumptions.annualEscalationPercent} onChange={(v) => onChange({ annualEscalationPercent: v })} />
          <NumberField label="PV degradation" unit="%/yr" step={0.1} min={0} max={5} value={assumptions.pvDegradationPercent} onChange={(v) => onChange({ pvDegradationPercent: v })} />
          <NumberField label="Maintenance cost" unit="%/yr" step={0.1} min={0} max={5} value={assumptions.maintenanceCostPercent} onChange={(v) => onChange({ maintenanceCostPercent: v })} />
          <NumberField label="Discount rate" unit="%" step={0.5} min={0} max={20} value={assumptions.discountRate} onChange={(v) => onChange({ discountRate: v })} />
        </Section>
      </Card>
      <Card>
        <Section title="System cost & carbon">
          <NumberField label="System cost" step={1000} min={0} value={assumptions.systemCost} onChange={(v) => onChange({ systemCost: v })} hint="Auto-populated from the Estimate module if available." />
          <NumberField label="CO₂ emission factor" unit="kg/kWh" step={0.05} min={0} max={2} value={assumptions.co2EmissionFactor} onChange={(v) => onChange({ co2EmissionFactor: v })} />
        </Section>
      </Card>
      {onReset ? <Button label="Reset assumptions" variant="secondary" onPress={onReset} fullWidth /> : null}
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ marginBottom: spacing.sm }}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    color: colors.accent,
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.sm,
  },
});
