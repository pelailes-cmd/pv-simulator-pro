import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import type { CompareResult, PVCompareSource } from '@/types';
import { colors, fontSize, fontWeight, spacing } from '@/theme';
import { round } from '@/utils/math';

interface Props {
  result: CompareResult;
  pv: PVCompareSource;
}

/** Stacked horizontal bar showing where each month's kWh comes from. */
export function EnergyBreakdownChart({ result, pv }: Props) {
  const total = Math.max(1, result.gridOnlyMonthlyKWh + result.pvExportedKWh);
  const slices = [
    { key: 'solar', label: 'Solar self-use', color: colors.accent, value: result.pvSelfConsumedKWh },
    { key: 'battery', label: 'Battery', color: colors.warning, value: pv.hasBattery ? Math.min(pv.usableBatteryKWh, result.pvSelfConsumedKWh * 0.2) : 0 },
    { key: 'grid', label: 'Grid import', color: colors.primary, value: result.withPVMonthlyGridKWh },
    { key: 'export', label: 'Exported', color: colors.success, value: result.pvExportedKWh },
  ].filter((s) => s.value > 0);

  return (
    <Card>
      <Text style={styles.title}>Energy source breakdown (monthly)</Text>
      <View style={styles.bar}>
        {slices.map((s) => (
          <View
            key={s.key}
            style={{
              backgroundColor: s.color,
              width: `${(s.value / total) * 100}%`,
              height: '100%',
            }}
          />
        ))}
      </View>
      <View style={{ marginTop: spacing.sm, gap: 4 }}>
        {slices.map((s) => (
          <View key={s.key} style={styles.row}>
            <View style={[styles.dot, { backgroundColor: s.color }]} />
            <Text style={styles.label}>{s.label}</Text>
            <Text style={styles.value}>{round(s.value, 1)} kWh</Text>
            <Text style={styles.pct}>{round((s.value / total) * 100, 0)}%</Text>
          </View>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.md,
    marginBottom: spacing.sm,
  },
  bar: {
    height: 16,
    borderRadius: 8,
    overflow: 'hidden',
    flexDirection: 'row',
    backgroundColor: colors.bgSubtle,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 3,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: spacing.sm,
  },
  label: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    flex: 1,
  },
  value: {
    color: colors.text,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    marginRight: spacing.sm,
  },
  pct: {
    color: colors.textFaint,
    fontSize: fontSize.xs,
    width: 48,
    textAlign: 'right',
  },
});
