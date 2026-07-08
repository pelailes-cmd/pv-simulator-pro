import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import type { CompareInput, CompareResult } from '@/types';
import { colors, fontSize, fontWeight, spacing } from '@/theme';
import { formatMoney } from '@/components/estimate/money';
import { round } from '@/utils/math';

interface Props {
  input: CompareInput;
  result: CompareResult;
}

/**
 * Metric-by-metric comparison: grid-only, with-PV, and the delta. Rendered
 * as stacked rows (not a wide table) so it reads clean on a phone.
 */
export function CompareMetricTable({ input, result }: Props) {
  const cur = input.currency;
  const money = (v: number) => formatMoney(v, cur);
  const kWh = (v: number) => `${round(v, 1)} kWh`;

  const rows: Row[] = [
    row('Monthly consumption from grid', kWh(result.gridOnlyMonthlyKWh), kWh(result.withPVMonthlyGridKWh), delta(result.gridOnlyMonthlyKWh - result.withPVMonthlyGridKWh, 'kWh')),
    row('Monthly electricity cost', money(result.gridOnlyMonthlyCost), money(result.withPVMonthlyGridCost), deltaMoney(result.monthlySavings, cur)),
    row('Annual electricity cost', money(result.gridOnlyAnnualCost), money(result.gridOnlyAnnualCost - result.annualSavings), deltaMoney(result.annualSavings, cur)),
    row('PV generation', '—', kWh(result.pvMonthlyGenerationKWh), '+'),
    row('Self-consumed PV energy', '—', kWh(result.pvSelfConsumedKWh), '+'),
    row('Exported PV energy', '—', kWh(result.pvExportedKWh), '+'),
    row('Grid dependency', '100%', `${round(100 - result.gridDependencyReductionPercent, 0)}%`, `−${round(result.gridDependencyReductionPercent, 0)}%`),
    row('Monthly savings', '—', money(result.monthlySavings), deltaMoney(result.monthlySavings, cur)),
    row('Annual savings', '—', money(result.annualSavings), deltaMoney(result.annualSavings, cur)),
    row('5-year savings', '—', money(result.annualSavings * 5), deltaMoney(result.annualSavings * 5, cur)),
    row('10-year savings', '—', money(result.annualSavings * 10), deltaMoney(result.annualSavings * 10, cur)),
    row('Payback', '—', `${round(result.paybackYears, 1)} yr`, '+'),
    row('ROI over analysis', '—', `${round(result.roiPercent, 0)}%`, '+'),
  ];

  return (
    <Card>
      <Text style={styles.title}>Grid-only vs With PV</Text>
      <View style={styles.header}>
        <Text style={[styles.headerCell, styles.metric]}>Metric</Text>
        <Text style={[styles.headerCell, styles.value]}>Grid only</Text>
        <Text style={[styles.headerCell, styles.value]}>With PV</Text>
        <Text style={[styles.headerCell, styles.delta]}>Δ</Text>
      </View>
      {rows.map((r) => (
        <View key={r.metric} style={styles.row}>
          <Text style={[styles.cell, styles.metric]}>{r.metric}</Text>
          <Text style={[styles.cell, styles.value]}>{r.gridOnly}</Text>
          <Text style={[styles.cell, styles.value, styles.pvValue]}>{r.withPV}</Text>
          <Text style={[styles.cell, styles.delta, styles.deltaValue]}>{r.delta}</Text>
        </View>
      ))}
    </Card>
  );
}

interface Row {
  metric: string;
  gridOnly: string;
  withPV: string;
  delta: string;
}

function row(metric: string, gridOnly: string, withPV: string, delta: string): Row {
  return { metric, gridOnly, withPV, delta };
}

function delta(v: number, unit: string): string {
  return v > 0 ? `−${round(v, 1)} ${unit}` : v < 0 ? `+${round(-v, 1)} ${unit}` : '—';
}

function deltaMoney(v: number, cur: string): string {
  return v > 0 ? `+${formatMoney(v, cur)}` : v < 0 ? `−${formatMoney(-v, cur)}` : '—';
}

const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.md,
    marginBottom: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderStrong,
  },
  row: {
    flexDirection: 'row',
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  headerCell: {
    color: colors.textFaint,
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  cell: {
    color: colors.text,
    fontSize: 11,
  },
  metric: {
    flex: 1.3,
    paddingRight: 4,
  },
  value: {
    flex: 1,
    textAlign: 'right',
  },
  delta: {
    flex: 0.9,
    textAlign: 'right',
  },
  pvValue: {
    color: colors.text,
    fontWeight: fontWeight.semibold,
  },
  deltaValue: {
    color: colors.accent,
    fontWeight: fontWeight.semibold,
  },
});
