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
  systemCost: number;
}

/** Horizontal timeline showing when cumulative savings cross the system cost. */
export function PaybackTimeline({ input, result, systemCost }: Props) {
  const cum = result.cumulativeSavingsByYear;
  if (cum.length === 0) return null;
  const crossoverIndex = cum.findIndex((r) => r.cumulative >= systemCost);
  const paybackYear = crossoverIndex >= 0 ? cum[crossoverIndex]!.year : null;
  const maxSavings = cum[cum.length - 1]!.cumulative;
  const scale = Math.max(systemCost, maxSavings);

  return (
    <Card>
      <Text style={styles.title}>Payback timeline</Text>
      <View style={styles.track}>
        {cum.map((row) => {
          const isReached = row.cumulative >= systemCost;
          const width = 100 / cum.length;
          return (
            <View
              key={row.year}
              style={{
                width: `${width}%`,
                height: 22,
                backgroundColor: isReached ? colors.success : colors.bgSubtle,
                borderRightWidth: StyleSheet.hairlineWidth,
                borderRightColor: colors.bg,
              }}
            />
          );
        })}
      </View>
      <View style={styles.legendRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.legendLabel}>System cost</Text>
          <Text style={styles.legendValue}>{formatMoney(systemCost, input.currency)}</Text>
        </View>
        <View style={{ flex: 1, alignItems: 'flex-end' }}>
          <Text style={styles.legendLabel}>Payback year</Text>
          <Text style={[styles.legendValue, { color: colors.success }]}>
            {paybackYear ?? `> ${cum.length} yr`}
          </Text>
        </View>
      </View>
      <View style={styles.legendRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.legendLabel}>End-of-period cumulative</Text>
          <Text style={styles.legendValue}>{formatMoney(cum[cum.length - 1]!.cumulative, input.currency)}</Text>
        </View>
        <View style={{ flex: 1, alignItems: 'flex-end' }}>
          <Text style={styles.legendLabel}>ROI</Text>
          <Text style={styles.legendValue}>{round(result.roiPercent, 0)}%</Text>
        </View>
      </View>
      <Text style={styles.note}>
        Every step represents one year of the analysis. Green means cumulative savings ≥ system cost.
      </Text>
      {/* Silences unused var when scale is 0 */}
      {scale === 0 ? <Text style={styles.note}>Set a system cost to compute payback.</Text> : null}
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
  track: {
    flexDirection: 'row',
    borderRadius: 6,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  legendRow: {
    flexDirection: 'row',
    marginTop: spacing.sm,
  },
  legendLabel: {
    color: colors.textFaint,
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  legendValue: {
    color: colors.text,
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    marginTop: 2,
  },
  note: {
    color: colors.textFaint,
    fontSize: fontSize.xs,
    marginTop: spacing.sm,
  },
});
