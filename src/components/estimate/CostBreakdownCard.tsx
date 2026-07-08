import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import type { EstimateRevision } from '@/types';
import { COST_CATEGORY_LABELS } from '@/types';
import { colors, fontSize, fontWeight, spacing } from '@/theme';
import { formatMoney } from './money';

interface Props {
  revision: EstimateRevision;
}

/**
 * Plain-RN "stacked bar" + category list. Avoids charting libraries that
 * pull in Skia or Reanimated worklets so it stays Expo-Go friendly.
 */
export function CostBreakdownCard({ revision }: Props) {
  const slices = buildSlices(revision);
  const total = Math.max(1, slices.reduce((s, x) => s + x.amount, 0));
  return (
    <Card>
      <Text style={styles.title}>Cost breakdown</Text>
      <View style={styles.bar}>
        {slices.map((s, i) => (
          <View
            key={s.key}
            style={{
              backgroundColor: PALETTE[i % PALETTE.length],
              width: `${(s.amount / total) * 100}%`,
              height: '100%',
            }}
          />
        ))}
      </View>
      <View style={{ marginTop: spacing.md }}>
        {slices.map((s, i) => (
          <View key={s.key} style={styles.row}>
            <View style={[styles.dot, { backgroundColor: PALETTE[i % PALETTE.length] }]} />
            <Text style={styles.rowLabel}>{s.label}</Text>
            <Text style={styles.rowValue}>{formatMoney(s.amount, revision.settings.currencyLabel)}</Text>
            <Text style={styles.rowPct}>{((s.amount / total) * 100).toFixed(1)}%</Text>
          </View>
        ))}
      </View>
    </Card>
  );
}

function buildSlices(revision: EstimateRevision): Array<{ key: string; label: string; amount: number }> {
  // Group cost items by category for the stacked bar.
  const byCategory: Record<string, number> = {};
  for (const ci of revision.costItems) {
    if (ci.status === 'excluded' || ci.status === 'optional' || ci.status === 'owner_supplied') continue;
    byCategory[ci.category] = (byCategory[ci.category] ?? 0) + ci.quantity * ci.unitCost;
  }
  const out = Object.entries(byCategory).map(([k, v]) => ({
    key: k,
    label: COST_CATEGORY_LABELS[k as keyof typeof COST_CATEGORY_LABELS] ?? k,
    amount: v,
  }));
  out.push({ key: 'labor', label: 'Labor', amount: revision.summary.laborSubtotal });
  out.push({ key: 'tools', label: 'Tools & equipment', amount: revision.summary.toolsSubtotal });
  out.push({ key: 'indirect', label: 'Indirect & services', amount: revision.summary.indirectCost });
  out.push({ key: 'markup', label: 'Markup & profit', amount: revision.summary.markup });
  if (revision.summary.tax > 0) out.push({ key: 'tax', label: revision.settings.tax.name, amount: revision.summary.tax });
  return out.filter((s) => s.amount > 0).sort((a, b) => b.amount - a.amount);
}

const PALETTE = [
  colors.accent,
  colors.primary,
  colors.success,
  colors.info,
  colors.warning,
  '#FF8FA3',
  '#A0E7E5',
  '#B3CDE0',
  '#F6B26B',
  '#9D72FF',
];

const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.lg,
    marginBottom: spacing.md,
  },
  bar: {
    height: 14,
    borderRadius: 7,
    overflow: 'hidden',
    flexDirection: 'row',
    backgroundColor: colors.bgSubtle,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: spacing.sm,
  },
  rowLabel: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    flex: 1,
  },
  rowValue: {
    color: colors.text,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    marginRight: spacing.sm,
  },
  rowPct: {
    color: colors.textFaint,
    fontSize: fontSize.xs,
    width: 48,
    textAlign: 'right',
  },
});
