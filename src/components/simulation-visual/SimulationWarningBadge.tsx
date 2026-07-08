import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fontWeight, radii, spacing } from '@/theme';
import type { VisualSimulationWarning } from '@/types';

interface Props {
  warnings: VisualSimulationWarning[];
}

const SEVERITY_COLOR: Record<VisualSimulationWarning['severity'], string> = {
  info: colors.info,
  warning: colors.warning,
  error: colors.danger,
};

/**
 * Stack of pill-shaped warning badges shown when warnings exist. Sorted so
 * errors appear first.
 */
export function SimulationWarningBadge({ warnings }: Props) {
  if (warnings.length === 0) return null;
  const sorted = [...warnings].sort((a, b) => severityRank(b.severity) - severityRank(a.severity));
  return (
    <View style={styles.wrap}>
      {sorted.slice(0, 4).map((w) => (
        <View key={w.id} style={[styles.row, { borderColor: SEVERITY_COLOR[w.severity] }]}>
          <View style={[styles.dot, { backgroundColor: SEVERITY_COLOR[w.severity] }]} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.code, { color: SEVERITY_COLOR[w.severity] }]}>{w.code}</Text>
            <Text style={styles.message} numberOfLines={2}>{w.message}</Text>
          </View>
        </View>
      ))}
      {sorted.length > 4 ? (
        <Text style={styles.more}>+ {sorted.length - 4} more</Text>
      ) : null}
    </View>
  );
}

function severityRank(s: VisualSimulationWarning['severity']): number {
  return s === 'error' ? 2 : s === 'warning' ? 1 : 0;
}

const styles = StyleSheet.create({
  wrap: {
    gap: 4,
    paddingHorizontal: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 4,
  },
  code: {
    fontSize: 10,
    fontWeight: fontWeight.bold,
  },
  message: {
    color: colors.text,
    fontSize: 11,
  },
  more: {
    color: colors.textFaint,
    fontSize: 10,
    paddingHorizontal: spacing.sm,
  },
});
