import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import type { CompareInput, CompareResult, Recommendation } from '@/types';
import { colors, fontSize, fontWeight, spacing } from '@/theme';
import { formatMoney } from '@/components/estimate/money';
import { round } from '@/utils/math';

interface Props {
  input: CompareInput;
  result: CompareResult;
}

/** Big before-vs-after headline card. */
export function CompareSummaryCard({ input, result }: Props) {
  const cur = input.currency;
  return (
    <View style={{ gap: spacing.sm }}>
      <View style={styles.pairRow}>
        <BigCard label="Current bill" value={formatMoney(result.gridOnlyMonthlyCost, cur)} tone="muted" />
        <BigCard label="With PV" value={formatMoney(result.withPVMonthlyGridCost, cur)} tone="accent" />
      </View>
      <Card style={[styles.savingsCard, recommendationCardStyle(result.recommendation)]}>
        <Text style={styles.savingsLabel}>Estimated monthly savings</Text>
        <Text style={styles.savingsValue}>{formatMoney(result.monthlySavings, cur)}</Text>
        <View style={styles.chipRow}>
          <Chip label={`${formatMoney(result.annualSavings, cur)} / year`} />
          <Chip label={`Payback ${round(result.paybackYears, 1)} yr`} />
          <Chip label={`Grid −${round(result.gridDependencyReductionPercent, 0)}%`} />
        </View>
        <Text style={[styles.recBadge, recommendationTextStyle(result.recommendation)]}>
          {recommendationBadge(result.recommendation)}
        </Text>
      </Card>
    </View>
  );
}

function BigCard({ label, value, tone }: { label: string; value: string; tone: 'accent' | 'muted' }) {
  return (
    <Card style={[styles.big, tone === 'accent' ? { borderColor: colors.accent } : null]}>
      <Text style={styles.bigLabel}>{label}</Text>
      <Text style={[styles.bigValue, tone === 'accent' ? { color: colors.accent } : null]} numberOfLines={1}>
        {value}
      </Text>
    </Card>
  );
}

function Chip({ label }: { label: string }) {
  return (
    <View style={styles.chip}>
      <Text style={styles.chipLabel}>{label}</Text>
    </View>
  );
}

function recommendationBadge(r: Recommendation): string {
  switch (r) {
    case 'excellent':
      return 'Excellent savings potential';
    case 'good':
      return 'Good savings potential';
    case 'moderate':
      return 'Moderate savings potential';
    case 'low':
      return 'Low savings potential';
    default:
      return 'Needs review';
  }
}

function recommendationCardStyle(r: Recommendation) {
  switch (r) {
    case 'excellent':
      return { borderColor: colors.success };
    case 'good':
      return { borderColor: colors.primary };
    case 'moderate':
      return { borderColor: colors.accent };
    case 'low':
      return { borderColor: colors.warning };
    default:
      return { borderColor: colors.border };
  }
}

function recommendationTextStyle(r: Recommendation) {
  switch (r) {
    case 'excellent':
      return { color: colors.success };
    case 'good':
      return { color: colors.primary };
    case 'moderate':
      return { color: colors.accent };
    case 'low':
      return { color: colors.warning };
    default:
      return { color: colors.textMuted };
  }
}

const styles = StyleSheet.create({
  pairRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  big: {
    flex: 1,
    paddingVertical: spacing.md,
  },
  bigLabel: {
    color: colors.textMuted,
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  bigValue: {
    color: colors.text,
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    marginTop: 4,
  },
  savingsCard: {
    padding: spacing.lg,
  },
  savingsLabel: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  savingsValue: {
    color: colors.accent,
    fontSize: fontSize.xxxl,
    fontWeight: fontWeight.bold,
    marginTop: 4,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    backgroundColor: colors.bgSubtle,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipLabel: {
    color: colors.text,
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
  },
  recBadge: {
    marginTop: spacing.md,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },
});
