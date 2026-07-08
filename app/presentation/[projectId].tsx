import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg from 'react-native-svg';
import { EquipmentNode } from '@/components/workspace/EquipmentNode';
import { ConnectionLine } from '@/components/workspace/ConnectionLine';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useProjectStore } from '@/store/projectStore';
import { runSimulation } from '@/engine/simulationEngine';
import { pinPosition } from '@/components/workspace/EquipmentNode';
import { colors, fontSize, fontWeight, spacing } from '@/theme';
import { formatHours, formatW, formatWh, round } from '@/utils/math';

const PRESENTATION_WIDTH = 1100;
const PRESENTATION_HEIGHT = 600;

/**
 * Clean, customer-facing presentation. Shows the diagram, headline KPIs, and
 * a friendly explanation of what the system does, without exposing engineer
 * controls.
 */
export default function PresentationScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ projectId: string }>();
  const projectId = params.projectId!;

  const project = useProjectStore((s) => s.projects[projectId]);
  const assumptions = useProjectStore((s) => s.assumptions);

  const result = React.useMemo(
    () => (project ? runSimulation({ project, assumptions }) : null),
    [project, assumptions],
  );

  if (!project || !result) {
    return (
      <View style={styles.notFound}>
        <Text style={styles.notFoundText}>Project not found.</Text>
        <Button label="Back" onPress={() => router.push('/')} />
      </View>
    );
  }

  const equipmentList = summarizeEquipment(project);
  const benefits = buildBenefits(project.systemType);

  return (
    <ScrollView
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={[styles.container, { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xxl }]}
    >
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>← Back to editor</Text>
        </Pressable>
        <Text style={styles.eyebrow}>Presentation</Text>
      </View>

      <Text style={styles.title}>{project.name}</Text>
      <Text style={styles.subtitle}>{systemTitle(project.systemType)}</Text>

      <Card style={styles.kpiCard}>
        <KpiRow label="System size" value={formatW(result.pv.totalPvW)} />
        <KpiRow label="Peak usable output" value={formatW(result.netUsableOutputW)} />
        {result.battery ? (
          <>
            <KpiRow label="Battery capacity" value={formatWh(result.battery.bankCapacityWh)} />
            <KpiRow label="Backup time" value={formatHours(result.battery.estimatedBackupHours)} />
          </>
        ) : null}
        <KpiRow label="System efficiency" value={`${round((1 - result.systemLossPercent / 100) * 100, 0)}%`} />
      </Card>

      <Card>
        <Text style={styles.sectionTitle}>What you get</Text>
        {benefits.map((b, i) => (
          <View key={i} style={styles.benefit}>
            <Text style={styles.benefitDot}>✦</Text>
            <Text style={styles.benefitText}>{b}</Text>
          </View>
        ))}
      </Card>

      <Card>
        <Text style={styles.sectionTitle}>System diagram</Text>
        <View style={styles.diagramFrame}>
          <ScrollView horizontal showsHorizontalScrollIndicator>
            <View style={{ width: PRESENTATION_WIDTH }}>
              <Svg width={PRESENTATION_WIDTH} height={PRESENTATION_HEIGHT}>
                {project.connections.map((c) => {
                  const from = project.nodes.find((n) => n.instance.id === c.fromNodeId)?.instance;
                  const to = project.nodes.find((n) => n.instance.id === c.toNodeId)?.instance;
                  if (!from || !to) return null;
                  const a = pinPosition(from, c.fromPinId);
                  const b = pinPosition(to, c.toPinId);
                  if (!a || !b) return null;
                  return (
                    <ConnectionLine
                      key={c.id}
                      fromX={a.x}
                      fromY={a.y}
                      toX={b.x}
                      toY={b.y}
                      type={c.connectionType}
                    />
                  );
                })}
                {project.nodes.map((n) => (
                  <EquipmentNode key={n.instance.id} instance={n.instance} />
                ))}
              </Svg>
            </View>
          </ScrollView>
        </View>
      </Card>

      <Card>
        <Text style={styles.sectionTitle}>Main equipment</Text>
        {equipmentList.map((row) => (
          <View key={row.label} style={styles.equipRow}>
            <Text style={styles.equipLabel}>{row.label}</Text>
            <Text style={styles.equipValue}>{row.value}</Text>
          </View>
        ))}
      </Card>

      <Card style={styles.summaryCard}>
        <Text style={styles.sectionTitle}>Summary</Text>
        <Text style={styles.summaryText}>{result.customerSummary}</Text>
        {result.errors.length > 0 ? (
          <Text style={styles.warning}>
            ⚠︎ This design still has unresolved issues. The presentation may not represent a deliverable system.
          </Text>
        ) : null}
      </Card>

      <Button
        label="View estimate"
        variant="accent"
        onPress={() => router.push(`/estimate/${projectId}`)}
        fullWidth
      />
      <Button
        label="Show savings comparison"
        variant="secondary"
        onPress={() => router.push(`/compare/${projectId}` as never)}
        fullWidth
      />
      <Button label="Back to editor" variant="primary" onPress={() => router.back()} fullWidth />
    </ScrollView>
  );
}

function KpiRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.kpiRow}>
      <Text style={styles.kpiLabel}>{label}</Text>
      <Text style={styles.kpiValue}>{value}</Text>
    </View>
  );
}

function summarizeEquipment(project: import('@/types').Project) {
  const buckets: Record<string, number> = {};
  for (const n of project.nodes) {
    buckets[n.instance.name] = (buckets[n.instance.name] ?? 0) + 1;
  }
  return Object.entries(buckets).map(([label, qty]) => ({ label, value: `× ${qty}` }));
}

function systemTitle(sys: import('@/types').SystemType): string {
  switch (sys) {
    case 'grid_tie':
      return 'Direct / Grid-Tie Solar System';
    case 'hybrid':
      return 'Hybrid Solar System with Battery Backup';
    case 'off_grid':
      return 'Fully Off-Grid Solar System';
    case 'pv_ups':
      return 'PV-Assisted UPS Backup';
    case 'pv_battery':
      return 'PV + Battery Backup System';
    case 'custom':
      return 'Custom Solar Solution';
    default:
      return 'Solar System';
  }
}

function buildBenefits(sys: import('@/types').SystemType): string[] {
  switch (sys) {
    case 'grid_tie':
      return [
        'Lower electricity bills during sunny hours.',
        'Clean, silent operation with minimal maintenance.',
        'Optional net-metering for export credit.',
      ];
    case 'hybrid':
      return [
        'Solar by day, battery by night, grid when needed.',
        'Critical loads stay powered during outages.',
        'Smart self-consumption maximises savings.',
      ];
    case 'off_grid':
      return [
        'No grid required — full energy independence.',
        'Battery bank sized for overnight and cloudy-day reserve.',
        'Add a generator for extended autonomy if you wish.',
      ];
    case 'pv_ups':
      return [
        'Solar reduces the energy drawn from the grid.',
        'UPS protects critical loads from outages and sags.',
        'Quick switchover keeps sensitive equipment online.',
      ];
    case 'pv_battery':
      return [
        'Battery-backed solar for AC and DC loads.',
        'MPPT charging extracts maximum energy from panels.',
        'Quiet, scalable backup power.',
      ];
    default:
      return [
        'A solar setup tailored to your site and load profile.',
        'Modular and upgradable as your needs grow.',
      ];
  }
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  back: {
    color: colors.primary,
    fontWeight: fontWeight.semibold,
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
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    marginTop: spacing.md,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: fontSize.md,
  },
  kpiCard: {
    gap: spacing.xs,
    borderColor: colors.accent,
  },
  kpiRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  kpiLabel: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
  },
  kpiValue: {
    color: colors.accent,
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    marginBottom: spacing.sm,
  },
  diagramFrame: {
    backgroundColor: colors.bg,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    height: PRESENTATION_HEIGHT,
    overflow: 'hidden',
  },
  benefit: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  benefitDot: {
    color: colors.accent,
    fontSize: fontSize.md,
  },
  benefitText: {
    color: colors.text,
    fontSize: fontSize.md,
    flex: 1,
  },
  equipRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  equipLabel: {
    color: colors.text,
    fontSize: fontSize.sm,
  },
  equipValue: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
  },
  summaryCard: {
    borderColor: colors.primary,
  },
  summaryText: {
    color: colors.text,
    fontSize: fontSize.md,
    lineHeight: 22,
  },
  warning: {
    marginTop: spacing.sm,
    color: colors.warning,
    fontSize: fontSize.sm,
  },
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
    gap: spacing.md,
  },
  notFoundText: {
    color: colors.textMuted,
  },
});
