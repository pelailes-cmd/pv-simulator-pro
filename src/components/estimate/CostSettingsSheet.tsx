import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { NumberField, SelectField, TextField, ToggleField } from '@/components/ui/InputField';
import type { Currency, EstimateSettings, TaxBase, TaxMode } from '@/types';
import { colors, fontSize, fontWeight, spacing } from '@/theme';

interface Props {
  visible: boolean;
  onClose: () => void;
  settings: EstimateSettings;
  onChange: (partial: Partial<EstimateSettings>) => void;
  onReset: () => void;
}

const CURRENCY_OPTIONS: Array<{ value: Currency; label: string }> = [
  { value: 'PHP', label: 'PHP' },
  { value: 'USD', label: 'USD' },
  { value: 'EUR', label: 'EUR' },
  { value: 'CUSTOM', label: 'Custom' },
];

const TAX_MODE_OPTIONS: Array<{ value: TaxMode; label: string }> = [
  { value: 'exclusive', label: 'Tax exclusive' },
  { value: 'inclusive', label: 'Tax inclusive' },
  { value: 'non_taxable', label: 'Non-taxable' },
];

const TAX_BASE_OPTIONS: Array<{ value: TaxBase; label: string }> = [
  { value: 'all', label: 'Entire project' },
  { value: 'materials', label: 'Materials only' },
  { value: 'labor', label: 'Labor only' },
  { value: 'equipment', label: 'Equipment only' },
  { value: 'custom', label: 'Custom' },
];

/**
 * One sheet for every cost-side knob. Grouped into legible sections so the
 * user isn't overwhelmed; each field calls `onChange` with a single key so
 * the store can apply atomic updates.
 */
export function CostSettingsSheet({ visible, onClose, settings, onChange, onReset }: Props) {
  return (
    <BottomSheet visible={visible} onClose={onClose} title="Cost settings" subtitle="Tax, markup, and allowance configuration.">
      <Section title="Currency">
        <SelectField
          label="Currency"
          value={settings.currency}
          options={CURRENCY_OPTIONS}
          onChange={(v) => onChange({ currency: v })}
        />
        <TextField
          label="Display label"
          value={settings.currencyLabel}
          onChangeText={(v) => onChange({ currencyLabel: v })}
          autoCorrect={false}
        />
      </Section>

      <Section title="Tax">
        <SelectField
          label="Tax mode"
          value={settings.tax.mode}
          options={TAX_MODE_OPTIONS}
          onChange={(v) => onChange({ tax: { ...settings.tax, mode: v } })}
        />
        <TextField
          label="Tax name"
          value={settings.tax.name}
          onChangeText={(v) => onChange({ tax: { ...settings.tax, name: v } })}
        />
        <NumberField
          label="Tax rate"
          unit="%"
          value={settings.tax.rate * 100}
          step={0.5}
          min={0}
          max={50}
          onChange={(v) => onChange({ tax: { ...settings.tax, rate: v / 100 } })}
        />
        <SelectField
          label="Apply tax to"
          value={settings.tax.base}
          options={TAX_BASE_OPTIONS}
          onChange={(v) => onChange({ tax: { ...settings.tax, base: v } })}
        />
      </Section>

      <Section title="Markup, overhead & profit">
        <NumberField label="Markup" unit="%" value={settings.markup.markupRate * 100} step={1} min={0} max={100}
          onChange={(v) => onChange({ markup: { ...settings.markup, markupRate: v / 100 } })} />
        <NumberField label="Profit" unit="%" value={settings.markup.profitRate * 100} step={1} min={0} max={100}
          onChange={(v) => onChange({ markup: { ...settings.markup, profitRate: v / 100 } })} />
        <NumberField label="Overhead" unit="%" value={settings.markup.overheadRate * 100} step={1} min={0} max={100}
          onChange={(v) => onChange({ markup: { ...settings.markup, overheadRate: v / 100 } })} />
        <NumberField label="Contingency" unit="%" value={settings.markup.contingencyRate * 100} step={1} min={0} max={50}
          onChange={(v) => onChange({ markup: { ...settings.markup, contingencyRate: v / 100 } })} />
        <NumberField label="Discount" unit="%" value={settings.markup.discountRate * 100} step={1} min={0} max={50}
          onChange={(v) => onChange({ markup: { ...settings.markup, discountRate: v / 100 } })} />
        <ToggleField
          label="Apply markup after tax"
          hint="Off = markup is added before tax; On = tax applies to the markup-included total."
          value={settings.markup.applyAfterTax}
          onChange={(v) => onChange({ markup: { ...settings.markup, applyAfterTax: v } })}
        />
        <ToggleField
          label="Show markup separately"
          hint="If off, markup is rolled into unit costs in customer view."
          value={settings.markup.showSeparately}
          onChange={(v) => onChange({ markup: { ...settings.markup, showSeparately: v } })}
        />
      </Section>

      <Section title="Indirect cost rates (% of direct cost)">
        <NumberField label="Project management" unit="%" value={settings.projectManagementRate * 100} step={0.5} min={0} max={20}
          onChange={(v) => onChange({ projectManagementRate: v / 100 })} />
        <NumberField label="Engineering / design" unit="%" value={settings.engineeringRate * 100} step={0.5} min={0} max={20}
          onChange={(v) => onChange({ engineeringRate: v / 100 })} />
        <NumberField label="Testing & commissioning" unit="%" value={settings.testingCommissioningRate * 100} step={0.5} min={0} max={20}
          onChange={(v) => onChange({ testingCommissioningRate: v / 100 })} />
        <NumberField label="Documentation" unit="%" value={settings.documentationRate * 100} step={0.5} min={0} max={20}
          onChange={(v) => onChange({ documentationRate: v / 100 })} />
        <NumberField label="Safety" unit="%" value={settings.safetyRate * 100} step={0.5} min={0} max={20}
          onChange={(v) => onChange({ safetyRate: v / 100 })} />
        <NumberField label="Tools & equipment allowance" unit="%" value={settings.toolsAllowanceRate * 100} step={0.5} min={0} max={20}
          onChange={(v) => onChange({ toolsAllowanceRate: v / 100 })} />
        <NumberField label="Misc allowance" unit="%" value={settings.miscAllowanceRate * 100} step={0.5} min={0} max={20}
          onChange={(v) => onChange({ miscAllowanceRate: v / 100 })} />
      </Section>

      <Section title="Flat allowances">
        <NumberField label="Mobilization" value={settings.mobilizationCost} step={500} min={0}
          onChange={(v) => onChange({ mobilizationCost: v })} />
        <NumberField label="Demobilization" value={settings.demobilizationCost} step={500} min={0}
          onChange={(v) => onChange({ demobilizationCost: v })} />
        <NumberField label="Delivery / hauling" value={settings.deliveryCost} step={500} min={0}
          onChange={(v) => onChange({ deliveryCost: v })} />
        <NumberField label="Permit allowance" value={settings.permitAllowance} step={500} min={0}
          onChange={(v) => onChange({ permitAllowance: v })} />
      </Section>

      <Section title="Takeoff & site assumptions">
        <NumberField label="Grid scale" unit="m / cell" step={0.01} min={0.01} max={10}
          value={settings.gridScaleMetersPerCell}
          onChange={(v) => onChange({ gridScaleMetersPerCell: v })} />
        <NumberField label="Cable waste factor" unit="%" value={settings.cableWasteFactor * 100} step={1} min={0} max={50}
          onChange={(v) => onChange({ cableWasteFactor: v / 100 })} />
        <NumberField label="Mounting hardware waste" unit="%" value={settings.mountingHardwareWasteFactor * 100} step={1} min={0} max={50}
          onChange={(v) => onChange({ mountingHardwareWasteFactor: v / 100 })} />
        <NumberField label="Consumables allowance" unit="%" value={settings.consumablesAllowanceRate * 100} step={0.5} min={0} max={30}
          onChange={(v) => onChange({ consumablesAllowanceRate: v / 100 })} />
        <NumberField label="Labor productivity factor" unit="0.5–2" value={settings.laborProductivityFactor} step={0.05} min={0.25} max={2}
          onChange={(v) => onChange({ laborProductivityFactor: v })} />
        <NumberField label="Site difficulty factor" unit="0.5–3" value={settings.siteDifficultyFactor} step={0.05} min={0.5} max={3}
          onChange={(v) => onChange({ siteDifficultyFactor: v })} />
        <NumberField label="Working hours / day" unit="h" value={settings.workingHoursPerDay} step={0.5} min={1} max={16}
          onChange={(v) => onChange({ workingHoursPerDay: v })} />
        <NumberField label="Default crew size" value={settings.defaultCrewSize} step={1} min={1} max={50}
          onChange={(v) => onChange({ defaultCrewSize: v })} />
      </Section>

      <Section title="Estimate metadata">
        <NumberField label="Validity" unit="days" value={settings.validityDays} step={1} min={1} max={365}
          onChange={(v) => onChange({ validityDays: v })} />
        <TextField label="Notes / payment terms" value={settings.notes ?? ''} onChangeText={(v) => onChange({ notes: v })} multiline />
      </Section>

      <View style={{ marginTop: spacing.md }}>
        <Button label="Reset to defaults" variant="secondary" onPress={onReset} fullWidth />
      </View>
    </BottomSheet>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    color: colors.accent,
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: spacing.sm,
  },
});

void ScrollView;
