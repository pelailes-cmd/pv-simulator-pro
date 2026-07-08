import React from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import type { BOMItem } from '@/types';
import { COST_CATEGORY_LABELS } from '@/types';
import { colors, fontSize, fontWeight, radii, spacing } from '@/theme';

interface Props {
  items: BOMItem[];
  filter?: string;
  onQuery?: (q: string) => void;
}

/**
 * Stacked-card BOM list. Each item gets a code chip on the left, the
 * description as the headline, and a compact metadata row beneath. This
 * scales properly on phone widths where multi-column tables crush text
 * into vertical strips.
 */
export function BOMTable({ items, filter, onQuery }: Props) {
  const filtered = filter
    ? items.filter(
        (i) =>
          i.description.toLowerCase().includes(filter.toLowerCase()) ||
          (i.itemCode ?? '').toLowerCase().includes(filter.toLowerCase()),
      )
    : items;

  return (
    <View style={{ gap: spacing.sm }}>
      <TextInput
        value={filter ?? ''}
        onChangeText={onQuery}
        placeholder="Search BOM…"
        placeholderTextColor={colors.textFaint}
        style={styles.search}
      />
      <Text style={styles.count}>
        {filtered.length} of {items.length} item{items.length === 1 ? '' : 's'}
      </Text>
      <View style={{ gap: 6 }}>
        {filtered.map((it) => (
          <View key={it.id} style={styles.row}>
            <View style={styles.codeChip}>
              <Text style={styles.codeText}>{it.itemCode ?? '—'}</Text>
            </View>
            <View style={styles.body}>
              <Text style={styles.desc} numberOfLines={2}>{it.description}</Text>
              {it.specification ? (
                <Text style={styles.spec} numberOfLines={1}>{it.specification}</Text>
              ) : null}
              <View style={styles.metaRow}>
                <Text style={styles.metaQty}>{it.quantity} {it.unit}</Text>
                <Text style={styles.metaDot}>•</Text>
                <Text style={styles.metaCat} numberOfLines={1}>{COST_CATEGORY_LABELS[it.category]}</Text>
                {it.status !== 'included' && it.status !== 'auto_generated' && it.status !== 'manually_added' ? (
                  <>
                    <Text style={styles.metaDot}>•</Text>
                    <Text style={[styles.statusBadge, statusColor(it.status)]}>{it.status.replace('_', ' ')}</Text>
                  </>
                ) : null}
              </View>
              {it.remarks ? (
                <Text style={styles.remarks} numberOfLines={2}>{it.remarks}</Text>
              ) : null}
            </View>
          </View>
        ))}
      </View>
      {filtered.length === 0 ? <Text style={styles.empty}>No materials match.</Text> : null}
    </View>
  );
}

function statusColor(status: BOMItem['status']) {
  switch (status) {
    case 'excluded':
      return { color: colors.danger };
    case 'optional':
      return { color: colors.warning };
    case 'owner_supplied':
      return { color: colors.info };
    case 'needs_verification':
      return { color: colors.accent };
    default:
      return { color: colors.textMuted };
  }
}

const styles = StyleSheet.create({
  search: {
    backgroundColor: colors.bgSubtle,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.text,
    fontSize: fontSize.sm,
  },
  count: {
    color: colors.textFaint,
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.sm,
    backgroundColor: colors.bgSubtle,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  codeChip: {
    backgroundColor: colors.bg,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    minWidth: 70,
    alignSelf: 'flex-start',
  },
  codeText: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: fontWeight.bold,
    letterSpacing: 0.3,
  },
  body: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  desc: {
    color: colors.text,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    lineHeight: 18,
  },
  spec: {
    color: colors.textMuted,
    fontSize: 11,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
    flexWrap: 'wrap',
  },
  metaQty: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: fontWeight.semibold,
  },
  metaDot: {
    color: colors.textFaint,
    fontSize: 11,
  },
  metaCat: {
    color: colors.textMuted,
    fontSize: 11,
  },
  statusBadge: {
    fontSize: 10,
    fontWeight: fontWeight.semibold,
    textTransform: 'capitalize',
  },
  remarks: {
    color: colors.textFaint,
    fontSize: 10,
    fontStyle: 'italic',
    marginTop: 2,
  },
  empty: {
    color: colors.textMuted,
    textAlign: 'center',
    padding: spacing.lg,
  },
});
