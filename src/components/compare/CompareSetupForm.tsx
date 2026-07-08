import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import { NumberField, SelectField, TextField, ToggleField } from '@/components/ui/InputField';
import type { CompareInput, CompareMode, CustomerConnectionType } from '@/types';
import { colors, fontSize, fontWeight, spacing } from '@/theme';

interface Props {
  input: CompareInput;
  onChange: (patch: Partial<CompareInput>) => void;
}

const MODE_OPTIONS: Array<{ value: CompareMode; label: string }> = [
  { value: 'simple', label: 'Simple' },
  { value: 'advanced', label: 'Advanced (12 months)' },
];

const CONNECTION_OPTIONS: Array<{ value: CustomerConnectionType; label: string }> = [
  { value: 'residential', label: 'Residential' },
  { value: 'commercial', label: 'Commercial' },
  { value: 'industrial', label: 'Industrial' },
  { value: 'custom', label: 'Custom' },
];

/**
 * Customer's current grid consumption form. Two modes:
 *  - Simple: monthly bill / kWh / rate averaged across 12 months
 *  - Advanced: full 12-month history, TOU rates, escalation, financing
 */
export function CompareSetupForm({ input, onChange }: Props) {
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Card>
        <Section title="Customer">
          <TextField label="Customer name" value={input.customerName} onChangeText={(v) => onChange({ customerName: v })} />
          <TextField label="Project location" value={input.projectLocation} onChangeText={(v) => onChange({ projectLocation: v })} />
          <SelectField
            label="Connection type"
            value={input.connectionType}
            options={CONNECTION_OPTIONS}
            onChange={(v) => onChange({ connectionType: v })}
          />
          <SelectField label="Mode" value={input.mode} options={MODE_OPTIONS} onChange={(v) => onChange({ mode: v })} />
        </Section>
      </Card>

      <Card>
        <Section title="Current grid usage">
          <TextField label="Currency label" value={input.currency} onChangeText={(v) => onChange({ currency: v })} />
          <NumberField label="Monthly bill" unit={input.currency} value={input.monthlyBill ?? 0} step={100} onChange={(v) => onChange({ monthlyBill: v })} />
          <NumberField label="Monthly consumption" unit="kWh" value={input.monthlyKWh ?? 0} step={10} onChange={(v) => onChange({ monthlyKWh: v })} />
          <NumberField label="Electricity rate" unit={`${input.currency}/kWh`} value={input.electricityRate} step={0.5} onChange={(v) => onChange({ electricityRate: v })} />
          <NumberField label="Fixed monthly charge" unit={input.currency} value={input.fixedMonthlyCharge} step={10} onChange={(v) => onChange({ fixedMonthlyCharge: v })} />
          <NumberField label="Demand charge" unit={input.currency} value={input.demandCharge} step={10} onChange={(v) => onChange({ demandCharge: v })} />
          <NumberField label="Other charges" unit={input.currency} value={input.otherCharges} step={10} onChange={(v) => onChange({ otherCharges: v })} />
          <ToggleField label="Tax / VAT already included in bill" value={input.taxIncluded} onChange={(v) => onChange({ taxIncluded: v })} />
        </Section>
      </Card>

      {input.mode === 'advanced' ? (
        <Card>
          <Section title="Monthly history">
            {Array.from({ length: 12 }).map((_, i) => (
              <View key={i} style={styles.monthRow}>
                <Text style={styles.monthLabel}>M{i + 1}</Text>
                <View style={{ flex: 1 }}>
                  <NumberField
                    label={`Month ${i + 1} kWh`}
                    value={input.monthlyKWhHistory[i] ?? 0}
                    step={10}
                    onChange={(v) => {
                      const next = [...input.monthlyKWhHistory];
                      next[i] = v;
                      onChange({ monthlyKWhHistory: next });
                    }}
                  />
                  <NumberField
                    label={`Month ${i + 1} bill`}
                    unit={input.currency}
                    value={input.monthlyBillHistory[i] ?? 0}
                    step={100}
                    onChange={(v) => {
                      const next = [...input.monthlyBillHistory];
                      next[i] = v;
                      onChange({ monthlyBillHistory: next });
                    }}
                  />
                </View>
              </View>
            ))}
          </Section>
          <Section title="Time of use">
            <ToggleField label="Enable TOU rates" value={input.timeOfUseEnabled} onChange={(v) => onChange({ timeOfUseEnabled: v })} />
            {input.timeOfUseEnabled ? (
              <>
                <NumberField label="Peak rate" unit={`${input.currency}/kWh`} value={input.peakRate} step={0.5} onChange={(v) => onChange({ peakRate: v })} />
                <NumberField label="Off-peak rate" unit={`${input.currency}/kWh`} value={input.offPeakRate} step={0.5} onChange={(v) => onChange({ offPeakRate: v })} />
                <NumberField label="Shoulder rate" unit={`${input.currency}/kWh`} value={input.shoulderRate} step={0.5} onChange={(v) => onChange({ shoulderRate: v })} />
                <NumberField label="Peak usage %" unit="%" value={input.peakUsagePercent} step={1} min={0} max={100} onChange={(v) => onChange({ peakUsagePercent: v })} />
                <NumberField label="Off-peak usage %" unit="%" value={input.offPeakUsagePercent} step={1} min={0} max={100} onChange={(v) => onChange({ offPeakUsagePercent: v })} />
                <NumberField label="Shoulder usage %" unit="%" value={input.shoulderUsagePercent} step={1} min={0} max={100} onChange={(v) => onChange({ shoulderUsagePercent: v })} />
              </>
            ) : null}
          </Section>
        </Card>
      ) : null}

      <Card>
        <Section title="Grid interaction">
          <ToggleField label="Export to grid allowed" hint="Net metering / feed-in tariff" value={input.exportAllowed} onChange={(v) => onChange({ exportAllowed: v })} />
          {input.exportAllowed ? (
            <NumberField label="Export rate" unit={`${input.currency}/kWh`} value={input.exportRate} step={0.25} onChange={(v) => onChange({ exportRate: v })} />
          ) : null}
        </Section>
      </Card>

      <Card>
        <Section title="Analysis assumptions">
          <NumberField label="Annual escalation" unit="%" value={input.annualEscalationPercent} step={0.5} min={0} max={20} onChange={(v) => onChange({ annualEscalationPercent: v })} />
          <NumberField label="Analysis period" unit="years" value={input.analysisYears} step={1} min={1} max={30} onChange={(v) => onChange({ analysisYears: v })} />
          <NumberField label="Discount rate" unit="%" value={input.discountRate} step={0.5} min={0} max={20} onChange={(v) => onChange({ discountRate: v })} />
        </Section>
      </Card>

      <Card>
        <Section title="Financing">
          <ToggleField label="Financing enabled" value={input.financingEnabled} onChange={(v) => onChange({ financingEnabled: v })} />
          {input.financingEnabled ? (
            <>
              <NumberField label="Loan amount" unit={input.currency} value={input.loanAmount} step={1000} onChange={(v) => onChange({ loanAmount: v })} />
              <NumberField label="Interest rate" unit="%" value={input.interestRate} step={0.25} min={0} max={40} onChange={(v) => onChange({ interestRate: v })} />
              <NumberField label="Loan term" unit="years" value={input.loanTermYears} step={1} min={1} max={30} onChange={(v) => onChange({ loanTermYears: v })} />
              <NumberField label="Monthly payment" unit={input.currency} value={input.monthlyLoanPayment} step={100} onChange={(v) => onChange({ monthlyLoanPayment: v })} />
            </>
          ) : null}
        </Section>
      </Card>

      <Card>
        <Section title="Notes">
          <TextField label="Notes" value={input.notes ?? ''} onChangeText={(v) => onChange({ notes: v })} multiline placeholder="Anything the customer mentioned" />
        </Section>
      </Card>
    </ScrollView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ marginBottom: spacing.md }}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  sectionTitle: {
    color: colors.accent,
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.sm,
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  monthLabel: {
    color: colors.textFaint,
    fontSize: fontSize.sm,
    width: 32,
    marginTop: spacing.md,
  },
});
