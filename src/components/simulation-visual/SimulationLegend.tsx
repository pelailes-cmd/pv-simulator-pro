import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fontWeight, spacing } from '@/theme';

interface Props {
  compact?: boolean;
}

/**
 * Color-key for the animated flow lines. Drawn collapsed by default so it
 * doesn't crowd the workspace; gets larger in customer-view mode.
 */
export function SimulationLegend({ compact = true }: Props) {
  const ENTRIES: Array<{ label: string; color: string }> = [
    { label: 'DC', color: colors.dcPositive },
    { label: 'AC', color: colors.acLine },
    { label: 'Battery', color: colors.accent },
    { label: 'Grid', color: colors.primary },
    { label: 'Ground', color: colors.ground },
    { label: 'Warning', color: colors.warning },
    { label: 'Overload', color: colors.danger },
  ];
  return (
    <View style={styles.wrap}>
      {ENTRIES.map((e) => (
        <View key={e.label} style={styles.row}>
          <View style={[styles.swatch, { backgroundColor: e.color }]} />
          {!compact ? <Text style={styles.label}>{e.label}</Text> : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    backgroundColor: colors.bgElevated,
    borderColor: colors.border,
    borderWidth: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  swatch: {
    width: 14,
    height: 4,
    borderRadius: 2,
  },
  label: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: fontWeight.medium,
  },
});
