import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import type { SimulationResult } from '@/types';
import { colors, fontSize, fontWeight, spacing } from '@/theme';
import { formatA, formatHours, formatV, formatW, formatWh } from '@/utils/math';

interface Props {
  result: SimulationResult;
}

interface Row {
  label: string;
  value: string;
  emphasised?: boolean;
}

export function ResultsCard({ result }: Props) {
  const pvRows: Row[] = [
    { label: 'Total PV wattage', value: formatW(result.pv.totalPvW), emphasised: true },
    { label: 'String voltage (Vmp)', value: formatV(result.pv.stringVoltageVmp) },
    { label: 'String voltage (Voc)', value: formatV(result.pv.stringVoltageVoc) },
    { label: 'String current (Imp)', value: formatA(result.pv.stringCurrentImp) },
    { label: 'String current (Isc)', value: formatA(result.pv.stringCurrentIsc) },
    { label: 'Array current (Imp)', value: formatA(result.pv.arrayCurrentImp) },
    { label: 'Array current (Isc)', value: formatA(result.pv.arrayCurrentIsc) },
    { label: 'Array power', value: formatW(result.pv.arrayPowerW) },
    { label: 'Selected-hour output', value: formatW(result.pv.selectedHourW), emphasised: true },
  ];

  return (
    <View style={styles.wrapper}>
      <Card style={styles.section}>
        <SectionTitle title="Solar Array" />
        {pvRows.map((row) => <DataRow key={row.label} {...row} />)}
        <View style={styles.profileWrap}>
          <Text style={styles.profileTitle}>Generation by hour</Text>
          <View style={styles.profileBars}>
            {Object.entries(result.pv.hourlyEstimateW)
              .map(([h, w]) => ({ hour: Number(h), w }))
              .sort((a, b) => a.hour - b.hour)
              .map(({ hour, w }) => {
                const maxValue = Math.max(1, ...Object.values(result.pv.hourlyEstimateW));
                const ratio = w / maxValue;
                return (
                  <View key={hour} style={styles.profileColumn}>
                    <View style={[styles.profileBar, { height: 60 * ratio }]} />
                    <Text style={styles.profileHour}>{hour}h</Text>
                    <Text style={styles.profileValue}>{formatW(w)}</Text>
                  </View>
                );
              })}
          </View>
        </View>
      </Card>

      {result.inverter ? (
        <Card style={styles.section}>
          <SectionTitle title="Inverter" />
          <DataRow label="Rated" value={formatW(result.inverter.ratedW)} />
          <DataRow label="PV input @ selected hour" value={formatW(result.inverter.pvInputPowerW)} />
          <DataRow label="AC output" value={formatW(result.inverter.outputW)} emphasised />
          <DataRow label="Loading" value={`${result.inverter.loadingPercent}%`} />
          <DataRow label="Efficiency loss" value={formatW(result.inverter.efficiencyLossW)} />
        </Card>
      ) : null}

      {result.battery ? (
        <Card style={styles.section}>
          <SectionTitle title="Battery Bank" />
          <DataRow label="Bank voltage" value={formatV(result.battery.bankVoltage)} />
          <DataRow label="Capacity (Ah)" value={`${result.battery.bankCapacityAh} Ah`} />
          <DataRow label="Capacity (Wh)" value={formatWh(result.battery.bankCapacityWh)} />
          <DataRow label="Usable capacity" value={formatWh(result.battery.usableWh)} emphasised />
          <DataRow label="Estimated backup" value={formatHours(result.battery.estimatedBackupHours)} emphasised />
        </Card>
      ) : null}

      <Card style={styles.section}>
        <SectionTitle title="Loads" />
        <DataRow label="Total load" value={formatW(result.loads.totalLoadW)} />
        <DataRow label="Critical load" value={formatW(result.loads.criticalLoadW)} />
        <DataRow label="AC load" value={formatW(result.loads.acLoadW)} />
        <DataRow label="DC load" value={formatW(result.loads.dcLoadW)} />
        {result.loads.primaryLoadCurrentA !== undefined ? (
          <DataRow label="Primary load current" value={formatA(result.loads.primaryLoadCurrentA)} />
        ) : null}
      </Card>

      {result.protections.length > 0 ? (
        <Card style={styles.section}>
          <SectionTitle title="Protection Sizing" />
          {result.protections.map((p) => (
            <View key={p.forNodeId} style={styles.protRow}>
              <Text style={styles.protTitle}>{p.forNodeName}</Text>
              <Text style={styles.protMsg}>{p.message}</Text>
              {p.meetsSpec === false ? (
                <Text style={styles.protWarn}>⚠︎ Current breaker may be undersized.</Text>
              ) : p.meetsSpec ? (
                <Text style={styles.protOk}>✓ Matched protection found.</Text>
              ) : (
                <Text style={styles.protMute}>No matching protection device placed yet.</Text>
              )}
            </View>
          ))}
        </Card>
      ) : null}

      <Card style={styles.section}>
        <SectionTitle title="System Output" />
        <DataRow label="System losses" value={`${result.systemLossPercent}%`} />
        <DataRow label="Net usable output" value={formatW(result.netUsableOutputW)} emphasised />
      </Card>

      <Card style={[styles.section, styles.customerCard]}>
        <SectionTitle title="Customer Summary" />
        <Text style={styles.customerText}>{result.customerSummary}</Text>
      </Card>
    </View>
  );
}

function SectionTitle({ title }: { title: string }) {
  return <Text style={styles.sectionTitle}>{title}</Text>;
}

function DataRow({ label, value, emphasised }: Row) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, emphasised && styles.rowValueEmphasised]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.md,
  },
  section: {
    gap: spacing.xs,
  },
  sectionTitle: {
    color: colors.accent,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rowLabel: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    flex: 1,
    paddingRight: spacing.md,
  },
  rowValue: {
    color: colors.text,
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
  },
  rowValueEmphasised: {
    color: colors.accent,
    fontWeight: fontWeight.bold,
  },
  protRow: {
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  protTitle: {
    color: colors.text,
    fontWeight: fontWeight.semibold,
  },
  protMsg: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
    marginTop: 2,
  },
  protWarn: {
    color: colors.warning,
    fontSize: fontSize.xs,
    marginTop: 2,
  },
  protOk: {
    color: colors.success,
    fontSize: fontSize.xs,
    marginTop: 2,
  },
  protMute: {
    color: colors.textFaint,
    fontSize: fontSize.xs,
    marginTop: 2,
  },
  profileWrap: {
    marginTop: spacing.md,
  },
  profileTitle: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
    marginBottom: spacing.sm,
  },
  profileBars: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: spacing.xs,
  },
  profileColumn: {
    alignItems: 'center',
    flex: 1,
  },
  profileBar: {
    width: 14,
    backgroundColor: colors.accent,
    borderRadius: 4,
  },
  profileHour: {
    color: colors.textMuted,
    fontSize: 10,
    marginTop: 4,
  },
  profileValue: {
    color: colors.textFaint,
    fontSize: 9,
  },
  customerCard: {
    borderColor: colors.primary,
  },
  customerText: {
    color: colors.text,
    fontSize: fontSize.md,
    lineHeight: 22,
  },
});
