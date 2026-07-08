import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import type { EstimateRevision } from '@/types';
import { colors, fontSize, fontWeight, spacing } from '@/theme';
import { formatMoney } from './money';

interface Props {
  revision: EstimateRevision;
}

export function EstimateSummaryCard({ revision }: Props) {
  const { summary, settings } = revision;
  const cur = settings.currencyLabel;
  return (
    <Card style={styles.card}>
      <Text style={styles.eyebrow}>{revision.label}</Text>
      <Text style={styles.title}>{summary.projectName}</Text>
      <Text style={styles.subtitle}>
        {summary.systemType.replace('_', ' ')} • {(summary.totalPvW / 1000).toFixed(2)} kW
        {summary.batteryWh > 0 ? ` • ${(summary.batteryWh / 1000).toFixed(2)} kWh storage` : ''}
      </Text>

      <View style={styles.headlineRow}>
        <HeadlineFigure label="Grand total" value={formatMoney(summary.grandTotal, cur)} highlight />
        <HeadlineFigure label="Cost / watt" value={formatMoney(summary.costPerWatt, cur)} />
      </View>

      <View style={styles.subtotalGrid}>
        <SubtotalRow label="Materials" value={formatMoney(summary.materialSubtotal, cur)} />
        <SubtotalRow label="Labor" value={formatMoney(summary.laborSubtotal, cur)} />
        <SubtotalRow label="Tools" value={formatMoney(summary.toolsSubtotal, cur)} />
        <SubtotalRow label="Indirect" value={formatMoney(summary.indirectCost, cur)} />
        <SubtotalRow label="Markup" value={formatMoney(summary.markup, cur)} />
        {summary.discount > 0 ? (
          <SubtotalRow label="Discount" value={`- ${formatMoney(summary.discount, cur)}`} />
        ) : null}
        <SubtotalRow label={`${settings.tax.name} (${(settings.tax.rate * 100).toFixed(0)}%)`} value={formatMoney(summary.tax, cur)} />
      </View>

      <Text style={styles.taxBadge}>
        {settings.tax.mode === 'inclusive'
          ? `Tax inclusive — tax embedded in totals`
          : settings.tax.mode === 'exclusive'
          ? `Tax exclusive — added on top`
          : 'Non-taxable'}
      </Text>
    </Card>
  );
}

function HeadlineFigure({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <View style={styles.headline}>
      <Text style={styles.headlineLabel}>{label}</Text>
      <Text style={[styles.headlineValue, highlight && styles.headlineValueHighlight]}>{value}</Text>
    </View>
  );
}

function SubtotalRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.subtotalRow}>
      <Text style={styles.subtotalLabel}>{label}</Text>
      <Text style={styles.subtotalValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderColor: colors.accent,
    gap: spacing.sm,
  },
  eyebrow: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: fontWeight.semibold,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  title: {
    color: colors.text,
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
  },
  headlineRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  headline: {
    flex: 1,
    backgroundColor: colors.bgSubtle,
    padding: spacing.md,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  headlineLabel: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  headlineValue: {
    color: colors.text,
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    marginTop: 4,
  },
  headlineValueHighlight: {
    color: colors.accent,
  },
  subtotalGrid: {
    gap: 2,
  },
  subtotalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  subtotalLabel: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
  },
  subtotalValue: {
    color: colors.text,
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
  },
  taxBadge: {
    color: colors.textFaint,
    fontSize: fontSize.xs,
    marginTop: spacing.xs,
  },
});
