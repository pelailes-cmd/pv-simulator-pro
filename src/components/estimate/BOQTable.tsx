import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { BOQItem, CostItemStatus } from '@/types';
import { colors, fontSize, fontWeight, radii, spacing } from '@/theme';
import { formatMoney } from './money';

interface Props {
  items: BOQItem[];
  currencyLabel: string;
  onChangeUnitCost?: (id: string, unitCost: number) => void;
  onChangeStatus?: (id: string, status: CostItemStatus) => void;
}

/**
 * Mobile-friendly BOQ list. Each row is a stacked card rather than a
 * cramped multi-column table — the description gets a full line, then a
 * compact metrics row underneath (Qty • Unit cost • Amount).
 *
 * Rows are grouped under their work section so a long BOQ scans like a
 * proper construction document.
 */
export function BOQTable({ items, currencyLabel, onChangeUnitCost, onChangeStatus }: Props) {
  const grouped = React.useMemo(() => groupBySection(items), [items]);
  if (items.length === 0) {
    return <Text style={styles.empty}>No BOQ rows yet. Tap "Generate Estimate" first.</Text>;
  }
  return (
    <View style={{ gap: spacing.md }}>
      {grouped.map((section) => (
        <View key={section.title} style={styles.section}>
          <Text style={styles.sectionTitle}>{section.title}</Text>
          {section.rows.map((row) => (
            <Row
              key={row.id}
              row={row}
              currencyLabel={currencyLabel}
              onChangeUnitCost={onChangeUnitCost}
              onChangeStatus={onChangeStatus}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

function Row({
  row,
  currencyLabel,
  onChangeUnitCost,
  onChangeStatus,
}: {
  row: BOQItem;
  currencyLabel: string;
  onChangeUnitCost?: (id: string, unitCost: number) => void;
  onChangeStatus?: (id: string, status: CostItemStatus) => void;
}) {
  const [text, setText] = React.useState(String(row.unitCost));
  React.useEffect(() => setText(String(row.unitCost)), [row.unitCost]);

  return (
    <View style={styles.row}>
      <View style={styles.titleLine}>
        <Text style={styles.itemNumber}>{row.itemNumber}</Text>
        <Text style={styles.description} numberOfLines={2}>
          {row.description}
        </Text>
      </View>
      {row.specification ? <Text style={styles.spec}>{row.specification}</Text> : null}

      <View style={styles.metricsRow}>
        <Metric label="Qty" value={`${row.quantity} ${row.unit}`} />
        <View style={styles.metric}>
          <Text style={styles.metricLabel}>Unit cost</Text>
          <TextInput
            value={text}
            onChangeText={(v) => {
              setText(v);
              const n = Number(v.replace(',', '.'));
              if (Number.isFinite(n) && onChangeUnitCost) onChangeUnitCost(row.id, n);
            }}
            keyboardType="numeric"
            style={styles.unitInput}
          />
        </View>
        <View style={styles.metric}>
          <Text style={styles.metricLabel}>Amount</Text>
          <Text style={styles.amount} numberOfLines={1}>
            {formatMoney(row.amount, currencyLabel)}
          </Text>
        </View>
      </View>

      <View style={styles.footerRow}>
        <StatusChip row={row} onChange={onChangeStatus} />
        {row.remarks ? (
          <Text style={styles.remarks} numberOfLines={2}>
            {row.remarks}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const STATUS_OPTIONS: CostItemStatus[] = [
  'included',
  'optional',
  'excluded',
  'owner_supplied',
  'needs_verification',
];

function StatusChip({ row, onChange }: { row: BOQItem; onChange?: (id: string, s: CostItemStatus) => void }) {
  const next = STATUS_OPTIONS[(STATUS_OPTIONS.indexOf(row.status) + 1) % STATUS_OPTIONS.length] as CostItemStatus;
  return (
    <Pressable onPress={() => onChange?.(row.id, next)} style={[styles.chip, statusStyle(row.status)]}>
      <Text style={styles.chipLabel}>{row.status.replace('_', ' ')}</Text>
    </Pressable>
  );
}

function statusStyle(status: CostItemStatus) {
  switch (status) {
    case 'excluded':
      return { borderColor: colors.danger, backgroundColor: `${colors.danger}20` };
    case 'optional':
      return { borderColor: colors.warning, backgroundColor: `${colors.warning}20` };
    case 'owner_supplied':
      return { borderColor: colors.info, backgroundColor: `${colors.info}20` };
    case 'needs_verification':
      return { borderColor: colors.accent, backgroundColor: `${colors.accent}20` };
    default:
      return { borderColor: colors.border, backgroundColor: colors.bgSubtle };
  }
}

function groupBySection(items: BOQItem[]): Array<{ title: string; rows: BOQItem[] }> {
  const map = new Map<string, BOQItem[]>();
  for (const it of items) {
    const list = map.get(it.workSection) ?? [];
    list.push(it);
    map.set(it.workSection, list);
  }
  return Array.from(map.entries()).map(([title, rows]) => ({ title, rows }));
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.sm,
  },
  sectionTitle: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: fontWeight.semibold,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 2,
  },
  row: {
    backgroundColor: colors.bgSubtle,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
    gap: 6,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  itemNumber: {
    color: colors.textFaint,
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    minWidth: 28,
  },
  description: {
    flex: 1,
    color: colors.text,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    lineHeight: 18,
  },
  spec: {
    color: colors.textMuted,
    fontSize: 11,
    marginLeft: 36,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: 2,
  },
  metric: {
    flex: 1,
    backgroundColor: colors.bg,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 6,
    minWidth: 0,
  },
  metricLabel: {
    color: colors.textFaint,
    fontSize: 9,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  metricValue: {
    color: colors.text,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
  },
  unitInput: {
    color: colors.text,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    padding: 0,
    margin: 0,
  },
  amount: {
    color: colors.accent,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: 4,
  },
  chip: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipLabel: {
    color: colors.text,
    fontSize: 10,
    fontWeight: fontWeight.medium,
    textTransform: 'capitalize',
  },
  remarks: {
    color: colors.textFaint,
    fontSize: 10,
    flex: 1,
    fontStyle: 'italic',
  },
  empty: {
    color: colors.textMuted,
    padding: spacing.lg,
    textAlign: 'center',
  },
});
