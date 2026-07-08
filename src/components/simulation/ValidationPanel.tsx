import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import type { ValidationError } from '@/types';
import { colors, fontSize, fontWeight, spacing } from '@/theme';

interface Props {
  issues: ValidationError[];
  title?: string;
}

const SEVERITY_COLOR: Record<ValidationError['severity'], string> = {
  info: colors.info,
  warning: colors.warning,
  error: colors.danger,
};

const SEVERITY_LABEL: Record<ValidationError['severity'], string> = {
  info: 'Info',
  warning: 'Warning',
  error: 'Error',
};

export function ValidationPanel({ issues, title = 'Validation' }: Props) {
  const errors = issues.filter((i) => i.severity === 'error');
  const warnings = issues.filter((i) => i.severity === 'warning');

  if (issues.length === 0) {
    return (
      <Card style={styles.cleanCard}>
        <Text style={styles.cleanTitle}>{title}</Text>
        <Text style={styles.cleanMessage}>No errors or warnings. The design is ready to present.</Text>
      </Card>
    );
  }

  return (
    <Card>
      <View style={styles.headerRow}>
        <Text style={styles.title}>{title}</Text>
        <View style={styles.badgeRow}>
          {errors.length > 0 ? <Badge label={`${errors.length} error${errors.length > 1 ? 's' : ''}`} color={colors.danger} /> : null}
          {warnings.length > 0 ? <Badge label={`${warnings.length} warning${warnings.length > 1 ? 's' : ''}`} color={colors.warning} /> : null}
        </View>
      </View>
      <View style={styles.list}>
        {issues.map((issue) => (
          <View key={issue.id} style={styles.row}>
            <View style={[styles.dot, { backgroundColor: SEVERITY_COLOR[issue.severity] }]} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.severity, { color: SEVERITY_COLOR[issue.severity] }]}>
                {SEVERITY_LABEL[issue.severity]} • {issue.code}
              </Text>
              <Text style={styles.message}>{issue.message}</Text>
              {issue.hint ? <Text style={styles.hint}>{issue.hint}</Text> : null}
            </View>
          </View>
        ))}
      </View>
    </Card>
  );
}

function Badge({ label, color }: { label: string; color: string }) {
  return (
    <View style={[styles.badge, { borderColor: color }]}>
      <Text style={[styles.badgeText, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  title: {
    color: colors.text,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.lg,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 12,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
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
  cleanCard: {
    borderColor: colors.success,
  },
  cleanTitle: {
    color: colors.success,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.lg,
  },
  cleanMessage: {
    color: colors.text,
    fontSize: fontSize.md,
    marginTop: spacing.xs,
  },
});
