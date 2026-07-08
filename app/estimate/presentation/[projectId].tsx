import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { EstimateSummaryCard } from '@/components/estimate/EstimateSummaryCard';
import { CostBreakdownCard } from '@/components/estimate/CostBreakdownCard';
import { EstimateExportPreview } from '@/components/estimate/EstimateExportPreview';
import { useEstimateController } from '@/screens/estimate/useEstimateController';
import { ESTIMATE_DISCLAIMERS } from '@/data/estimateDefaults';
import { colors, fontSize, fontWeight, spacing } from '@/theme';

/**
 * Customer-facing estimate presentation. Mirrors the simulation presentation
 * mode's structure: KPIs, benefits/inclusions, the diagram (already in the
 * sim-presentation), then totals + disclaimers + a one-tap share/export.
 */
export default function EstimatePresentationScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { projectId } = useLocalSearchParams<{ projectId: string }>();
  const ctrl = useEstimateController(projectId!);
  const [showExport, setShowExport] = React.useState(false);
  const revision = ctrl.activeRevision;

  if (!ctrl.project || !revision) {
    return (
      <View style={styles.empty}>
        <Stack.Screen options={{ headerShown: false }} />
        <Text style={styles.emptyText}>No estimate to present.</Text>
        <Button label="Back" onPress={() => router.back()} />
      </View>
    );
  }

  if (showExport) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <Stack.Screen options={{ title: 'Export Preview' }} />
        <View style={[styles.bar, { paddingTop: insets.top + spacing.sm }]}>
          <Pressable onPress={() => setShowExport(false)}>
            <Text style={styles.back}>← Back to presentation</Text>
          </Pressable>
        </View>
        <EstimateExportPreview project={ctrl.project} revision={revision} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView
        contentContainerStyle={[styles.container, { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xxl }]}
      >
        <View style={styles.bar}>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.back}>← Back to editor</Text>
          </Pressable>
          <Text style={styles.eyebrow}>Estimate</Text>
        </View>

        <EstimateSummaryCard revision={revision} />

        <Card>
          <Text style={styles.title}>What is included</Text>
          {inclusionList(revision).map((line, i) => (
            <Text key={i} style={styles.bullet}>✦ {line}</Text>
          ))}
        </Card>

        {exclusionList(revision).length > 0 ? (
          <Card>
            <Text style={styles.title}>Exclusions and add-ons</Text>
            {exclusionList(revision).map((line, i) => (
              <Text key={i} style={styles.bullet}>• {line}</Text>
            ))}
          </Card>
        ) : null}

        <CostBreakdownCard revision={revision} />

        <Card>
          <Text style={styles.title}>Assumptions</Text>
          <Text style={styles.body}>
            Estimate valid for {revision.settings.validityDays} days from{' '}
            {new Date(revision.summary.estimateDate).toLocaleDateString()}.
          </Text>
          {revision.settings.notes ? <Text style={styles.body}>{revision.settings.notes}</Text> : null}
          {ESTIMATE_DISCLAIMERS.map((d, i) => (
            <Text key={i} style={styles.disclaimer}>• {d}</Text>
          ))}
        </Card>

        <View style={styles.actions}>
          <Button label="Export preview" variant="primary" onPress={() => setShowExport(true)} fullWidth />
          <Button label="Back to estimate" variant="secondary" onPress={() => router.back()} fullWidth />
        </View>
      </ScrollView>
    </View>
  );
}

function inclusionList(revision: import('@/types').EstimateRevision): string[] {
  const counted = revision.costItems.filter(
    (i) => i.status === 'included' || i.status === 'auto_generated' || i.status === 'manually_added',
  );
  const groups = new Map<string, number>();
  for (const ci of counted) {
    groups.set(ci.description, (groups.get(ci.description) ?? 0) + ci.quantity);
  }
  return Array.from(groups.entries()).slice(0, 12).map(([desc, qty]) => `${desc} × ${qty}`);
}

function exclusionList(revision: import('@/types').EstimateRevision): string[] {
  const result = revision.costItems
    .filter((i) => i.status === 'optional' || i.status === 'excluded' || i.status === 'owner_supplied')
    .map((i) => `${i.description} (${i.status.replace('_', ' ')})`);
  return result;
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, gap: spacing.md },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, backgroundColor: colors.bg },
  emptyText: { color: colors.textMuted },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
  },
  back: { color: colors.primary, fontWeight: fontWeight.semibold },
  eyebrow: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: fontWeight.semibold,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  title: { color: colors.text, fontWeight: fontWeight.bold, fontSize: fontSize.lg, marginBottom: spacing.sm },
  bullet: { color: colors.text, fontSize: fontSize.md, marginVertical: 2 },
  body: { color: colors.text, fontSize: fontSize.md, marginVertical: 2 },
  disclaimer: { color: colors.textMuted, fontSize: fontSize.sm, marginVertical: 2 },
  actions: { gap: spacing.sm },
});
