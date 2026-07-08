import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Rect } from 'react-native-svg';
import { Card } from '@/components/ui/Card';
import type { CompareInput, CompareResult } from '@/types';
import { colors, fontSize, fontWeight, spacing } from '@/theme';
import { formatMoney } from '@/components/estimate/money';

interface Props {
  input: CompareInput;
  result: CompareResult;
}

/**
 * Two side-by-side bar charts:
 *   - Monthly bill before vs after
 *   - Cumulative savings over the analysis period
 *
 * Both are hand-drawn with react-native-svg to stay Expo Go compatible.
 */
export function SavingsChart({ input, result }: Props) {
  const cur = input.currency;
  const before = result.gridOnlyMonthlyCost;
  const after = result.withPVMonthlyGridCost;
  const maxBar = Math.max(1, before);

  const cum = result.cumulativeSavingsByYear;
  const maxCum = Math.max(1, cum[cum.length - 1]?.cumulative ?? 1);

  return (
    <View style={{ gap: spacing.md }}>
      <Card>
        <Text style={styles.title}>Monthly bill — before vs after</Text>
        <View style={styles.barsRow}>
          <BarColumn label="Before" value={before} maxValue={maxBar} color={colors.textMuted} currency={cur} />
          <BarColumn label="After" value={after} maxValue={maxBar} color={colors.accent} currency={cur} highlight />
        </View>
      </Card>

      <Card>
        <Text style={styles.title}>Cumulative savings ({cum.length} years)</Text>
        <Svg height={140} width="100%">
          {cum.map((row, i) => {
            const barW = 100 / cum.length;
            const h = (row.cumulative / maxCum) * 120;
            return (
              <Rect
                key={i}
                x={`${i * barW + barW * 0.15}%`}
                y={140 - h - 12}
                width={`${barW * 0.7}%`}
                height={h}
                fill={colors.success}
                opacity={0.85}
              />
            );
          })}
          <Line x1="0" y1="128" x2="100%" y2="128" stroke={colors.border} strokeWidth={1} />
        </Svg>
        <View style={styles.axisRow}>
          <Text style={styles.axisLabel}>Y1</Text>
          <Text style={styles.axisLabel}>Y{cum.length}</Text>
        </View>
        <Text style={styles.footnote}>
          Peak cumulative savings: {formatMoney(cum[cum.length - 1]?.cumulative ?? 0, cur)}
        </Text>
      </Card>
    </View>
  );
}

function BarColumn({
  label,
  value,
  maxValue,
  color,
  currency,
  highlight,
}: {
  label: string;
  value: number;
  maxValue: number;
  color: string;
  currency: string;
  highlight?: boolean;
}) {
  const ratio = Math.max(0.02, Math.min(1, value / maxValue));
  return (
    <View style={styles.barColumn}>
      <View style={styles.barTrack}>
        <View style={[styles.barFill, { height: `${ratio * 100}%`, backgroundColor: color }]} />
      </View>
      <Text style={styles.barLabel}>{label}</Text>
      <Text style={[styles.barValue, highlight && { color: colors.accent }]}>
        {formatMoney(value, currency)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.md,
    marginBottom: spacing.sm,
  },
  barsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    height: 160,
  },
  barColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  barTrack: {
    width: 40,
    flex: 1,
    backgroundColor: colors.bgSubtle,
    borderRadius: 6,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  barFill: {
    width: '100%',
    borderRadius: 6,
  },
  barLabel: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
    marginTop: 4,
  },
  barValue: {
    color: colors.text,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },
  axisRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  axisLabel: {
    color: colors.textFaint,
    fontSize: 10,
  },
  footnote: {
    color: colors.success,
    fontSize: fontSize.xs,
    marginTop: 4,
    fontWeight: fontWeight.semibold,
  },
});
