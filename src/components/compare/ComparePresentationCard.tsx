import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import type { CompareInput, CompareResult, PVCompareSource } from '@/types';
import { colors, fontSize, fontWeight, spacing } from '@/theme';
import { formatMoney } from '@/components/estimate/money';
import { round } from '@/utils/math';

interface Props {
  input: CompareInput;
  pv: PVCompareSource;
  result: CompareResult;
}

/**
 * Customer-facing "here's your before / after" hero card. Used by the
 * Compare Presentation screen and the main Presentation Mode entry point.
 */
export function ComparePresentationCard({ input, pv, result }: Props) {
  const cur = input.currency;
  return (
    <View style={{ gap: spacing.md }}>
      <Card style={styles.hero}>
        <Text style={styles.customer}>{input.customerName || 'Your home'}</Text>
        <Text style={styles.location}>{input.projectLocation || 'PV proposal'}</Text>
        <Text style={styles.headline}>
          Save {formatMoney(result.monthlySavings, cur)} / month
        </Text>
        <Text style={styles.subhead}>
          Estimated payback in {round(result.paybackYears, 1)} years · ROI {round(result.roiPercent, 0)}%
        </Text>
      </Card>

      <View style={styles.threeRow}>
        <PillCard label="Current bill" value={formatMoney(result.gridOnlyMonthlyCost, cur)} />
        <PillCard label="With PV" value={formatMoney(result.withPVMonthlyGridCost, cur)} highlight />
        <PillCard label="Grid savings" value={`${round(result.gridDependencyReductionPercent, 0)}%`} highlight />
      </View>

      <Card>
        <Text style={styles.title}>What you get</Text>
        <Text style={styles.body}>• Lower monthly electricity expense.</Text>
        <Text style={styles.body}>• Protection against future electricity rate increases (~{round(input.annualEscalationPercent, 0)}%/yr).</Text>
        <Text style={styles.body}>• Reduced grid dependency — {round(result.gridDependencyReductionPercent, 0)}% of your usage covered by solar.</Text>
        {pv.hasBattery ? (
          <Text style={styles.body}>• Battery backup ({round(pv.usableBatteryKWh, 2)} kWh usable) so critical loads stay on during outages.</Text>
        ) : null}
        <Text style={styles.body}>• Cleaner energy — less fossil-fuel electricity consumed.</Text>
      </Card>

      <Card>
        <Text style={styles.title}>Assumptions</Text>
        <Text style={styles.body}>PV size: {round(pv.pvSystemSizeKw, 2)} kW · Monthly PV: {round(pv.simulatedMonthlyPVKWh, 0)} kWh</Text>
        <Text style={styles.body}>System efficiency: {round(pv.systemEfficiency * 100, 0)}%</Text>
        <Text style={styles.body}>Tariff: {formatMoney(input.electricityRate, cur)}/kWh · escalation {round(input.annualEscalationPercent, 1)}%/yr</Text>
        <Text style={styles.body}>Analysis period: {input.analysisYears} years</Text>
      </Card>
    </View>
  );
}

function PillCard({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <Card style={[styles.pill, highlight ? { borderColor: colors.accent } : null]}>
      <Text style={styles.pillLabel}>{label}</Text>
      <Text style={[styles.pillValue, highlight ? { color: colors.accent } : null]} numberOfLines={1}>
        {value}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderColor: colors.accent,
    padding: spacing.lg,
  },
  customer: {
    color: colors.accent,
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 1,
    fontWeight: fontWeight.semibold,
  },
  location: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    marginTop: 2,
  },
  headline: {
    color: colors.text,
    fontSize: fontSize.xxxl,
    fontWeight: fontWeight.bold,
    marginTop: spacing.sm,
  },
  subhead: {
    color: colors.textMuted,
    fontSize: fontSize.md,
    marginTop: 4,
  },
  threeRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  pill: {
    flex: 1,
    paddingVertical: spacing.sm,
  },
  pillLabel: {
    color: colors.textMuted,
    fontSize: 9,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  pillValue: {
    color: colors.text,
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    marginTop: 4,
  },
  title: {
    color: colors.text,
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    marginBottom: spacing.sm,
  },
  body: {
    color: colors.text,
    fontSize: fontSize.sm,
    lineHeight: 20,
    marginVertical: 2,
  },
});
