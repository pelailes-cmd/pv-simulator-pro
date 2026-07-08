import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { EstimateSummaryCard } from '@/components/estimate/EstimateSummaryCard';
import { EstimateWarningPanel } from '@/components/estimate/EstimateWarningPanel';
import { CostBreakdownCard } from '@/components/estimate/CostBreakdownCard';
import { useEstimateController } from '@/screens/estimate/useEstimateController';
import { ESTIMATE_DISCLAIMERS } from '@/data/estimateDefaults';
import { colors, fontSize, fontWeight, radii, spacing } from '@/theme';

export default function EstimateSummaryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { projectId } = useLocalSearchParams<{ projectId: string }>();
  const ctrl = useEstimateController(projectId!);

  if (!ctrl.project) {
    return (
      <View style={styles.notFound}>
        <Text style={styles.notFoundText}>Project not found.</Text>
        <Button label="Back" onPress={() => router.push('/')} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen options={{ title: 'Estimate' }} />
      <ScrollView contentContainerStyle={[styles.container, { paddingBottom: insets.bottom + spacing.xxl }]}>
        {ctrl.activeRevision ? (
          <>
            {ctrl.slot && ctrl.slot.revisions.length > 1 ? (
              <RevisionPicker
                revisions={ctrl.slot.revisions}
                activeId={ctrl.activeRevision.id}
                onSelect={ctrl.setActive}
              />
            ) : null}

            {ctrl.stale ? (
              <Card style={styles.staleCard}>
                <Text style={styles.staleTitle}>Workspace changed</Text>
                <Text style={styles.staleText}>
                  Refresh to bring the BOQ/BOM in sync with the latest diagram.
                </Text>
                <Button label="Refresh from workspace" variant="primary" onPress={() => ctrl.refresh()} fullWidth />
              </Card>
            ) : null}

            <EstimateSummaryCard revision={ctrl.activeRevision} />
            <EstimateWarningPanel warnings={ctrl.activeRevision.warnings} />
            <CostBreakdownCard revision={ctrl.activeRevision} />

            <View style={styles.actionGrid}>
              <ActionTile label="BOQ" sub="Bill of quantities" onPress={ctrl.openBOQ} />
              <ActionTile label="BOM" sub="Bill of materials" onPress={ctrl.openBOM} />
              <ActionTile label="Manpower" sub="Labor & crew" onPress={ctrl.openManpower} />
              <ActionTile label="Cost settings" sub="Tax, markup, allowances" onPress={ctrl.openSettings} />
            </View>

            <View style={styles.actions}>
              <Button label="Refresh from workspace" variant="secondary" onPress={() => ctrl.refresh()} fullWidth />
              <Button label="Save as new revision" variant="ghost" onPress={() => ctrl.cloneToRevision()} fullWidth />
              <Button
                label="Compare ROI"
                variant="secondary"
                onPress={() => router.push(`/compare/${projectId}` as never)}
                fullWidth
              />
              <Button label="Present to customer" variant="accent" onPress={ctrl.openPresentation} fullWidth />
            </View>

            <Card>
              <Text style={styles.title}>Disclaimers</Text>
              {ESTIMATE_DISCLAIMERS.map((d, i) => (
                <Text key={i} style={styles.disclaimer}>• {d}</Text>
              ))}
            </Card>
          </>
        ) : (
          <Card>
            <Text style={styles.title}>No estimate yet</Text>
            <Text style={styles.body}>
              Build your system in the workspace, run validation, then tap "Generate" to create the first
              draft estimate. You can edit unit costs, tax, markup, and labor afterwards.
            </Text>
            <Button label="Generate estimate" variant="primary" onPress={() => ctrl.generate('Draft')} fullWidth />
            <View style={{ height: spacing.sm }} />
            <Button label="Cost settings" variant="secondary" onPress={ctrl.openSettings} fullWidth />
          </Card>
        )}
      </ScrollView>
    </View>
  );
}

function ActionTile({ label, sub, onPress }: { label: string; sub: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.tile, pressed && { opacity: 0.85 }]}>
      <Text style={styles.tileLabel}>{label}</Text>
      <Text style={styles.tileSub}>{sub}</Text>
    </Pressable>
  );
}

function RevisionPicker({
  revisions,
  activeId,
  onSelect,
}: {
  revisions: { id: string; label: string }[];
  activeId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <Card>
      <Text style={styles.title}>Revisions</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: spacing.sm }}>
        <View style={{ flexDirection: 'row', gap: spacing.xs }}>
          {revisions.map((r) => {
            const active = r.id === activeId;
            return (
              <Pressable
                key={r.id}
                onPress={() => onSelect(r.id)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipLabel, active && styles.chipLabelActive]}>{r.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </Card>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    backgroundColor: colors.bg,
  },
  notFoundText: {
    color: colors.textMuted,
    fontSize: fontSize.lg,
  },
  staleCard: {
    borderColor: colors.warning,
  },
  staleTitle: {
    color: colors.warning,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.lg,
    marginBottom: 4,
  },
  staleText: {
    color: colors.text,
    fontSize: fontSize.md,
    marginBottom: spacing.sm,
  },
  actions: {
    gap: spacing.sm,
  },
  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  tile: {
    flexBasis: '48%',
    padding: spacing.lg,
    backgroundColor: colors.bgElevated,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tileLabel: {
    color: colors.text,
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
  },
  tileSub: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    marginTop: 4,
  },
  title: {
    color: colors.text,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.lg,
    marginBottom: spacing.sm,
  },
  body: {
    color: colors.textMuted,
    fontSize: fontSize.md,
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  disclaimer: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    marginVertical: 2,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bgSubtle,
  },
  chipActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  chipLabel: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
  },
  chipLabelActive: {
    color: '#1F1500',
    fontWeight: fontWeight.semibold,
  },
});
