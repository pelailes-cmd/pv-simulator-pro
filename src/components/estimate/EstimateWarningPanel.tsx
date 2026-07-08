import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import type { EstimateWarning } from '@/types';
import { colors, fontSize, fontWeight, spacing } from '@/theme';

interface Props {
  warnings: EstimateWarning[];
}

const SEVERITY_COLOR: Record<EstimateWarning['severity'], string> = {
  info: colors.info,
  warning: colors.warning,
  error: colors.danger,
};

export function EstimateWarningPanel({ warnings }: Props) {
  if (warnings.length === 0) return null;
  return (
    <Card>
      <Text style={styles.title}>Heads-up</Text>
      <View style={styles.list}>
        {warnings.map((w) => (
          <View key={w.id} style={styles.row}>
            <View style={[styles.dot, { backgroundColor: SEVERITY_COLOR[w.severity] }]} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.severity, { color: SEVERITY_COLOR[w.severity] }]}>
                {w.severity.toUpperCase()} • {w.code}
              </Text>
              <Text style={styles.message}>{w.message}</Text>
              {w.hint ? <Text style={styles.hint}>{w.hint}</Text> : null}
            </View>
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
    fontSize: fontSize.lg,
    marginBottom: spacing.sm,
  },
  list: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 6,
    marginRight: spacing.sm,
  },
  severity: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    marginBottom: 2,
  },
  message: {
    color: colors.text,
    fontSize: fontSize.md,
  },
  hint: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    marginTop: 2,
    fontStyle: 'italic',
  },
});
