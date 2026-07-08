import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useCompareController } from '@/screens/compare/useCompareController';
import { colors, fontSize, fontWeight, radii, spacing } from '@/theme';

/**
 * Compare hub screen: check readiness, offer the Setup / Results / Charts /
 * Presentation entry points.
 */
export default function CompareHub() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { projectId } = useLocalSearchParams<{ projectId: string }>();
  const ctrl = useCompareController(projectId!);

  if (!ctrl.project) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>Project not found.</Text>
        <Button label="Back" onPress={() => router.push('/')} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen options={{ title: 'Compare vs Grid' }} />
      <ScrollView contentContainerStyle={[styles.container, { paddingBottom: insets.bottom + spacing.xxl }]}>
        <Card>
          <Text style={styles.eyebrow}>Compare</Text>
          <Text style={styles.title}>{ctrl.project.name}</Text>
          <Text style={styles.subtitle}>
            Compare grid-only cost with the proposed PV system for a customer-friendly proposal.
          </Text>
        </Card>

        {!ctrl.readiness.ready ? (
          <Card style={styles.warning}>
            <Text style={styles.warningTitle}>Simulation required</Text>
            <Text style={styles.warningBody}>{ctrl.readiness.blockingMessage}</Text>
            <Button
              label="Back to workspace"
              variant="primary"
              onPress={() => router.push(`/workspace/${projectId}` as never)}
              fullWidth
            />
          </Card>
        ) : null}

        <View style={styles.grid}>
          <Tile label="Setup" desc="Enter customer bill / usage details" onPress={ctrl.goToSetup} />
          <Tile label="Results" desc="See the full comparison" disabled={!ctrl.readiness.ready} onPress={ctrl.goToResults} />
          <Tile label="Charts" desc="Savings + payback graphs" disabled={!ctrl.readiness.ready} onPress={ctrl.goToCharts} />
          <Tile label="Presentation" desc="Customer-facing view" disabled={!ctrl.readiness.ready} onPress={ctrl.goToPresentation} />
        </View>

        <Card>
          <Text style={styles.eyebrow}>Assumptions</Text>
          <Text style={styles.body}>
            Cost, tariff, escalation, and payback assumptions live in the Compare settings sheet. The system cost is
            pulled from the Estimate module automatically when a revision exists.
          </Text>
          <Button label="Open compare settings" variant="secondary" onPress={ctrl.goToSettings} fullWidth />
        </Card>
      </ScrollView>
    </View>
  );
}

function Tile({ label, desc, onPress, disabled }: { label: string; desc: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      style={({ pressed }) => [styles.tile, disabled && { opacity: 0.4 }, pressed && !disabled && { opacity: 0.85 }]}
    >
      <Text style={styles.tileLabel}>{label}</Text>
      <Text style={styles.tileDesc}>{desc}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, gap: spacing.md },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg, gap: spacing.md },
  emptyText: { color: colors.textMuted },
  eyebrow: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: fontWeight.semibold,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  title: { color: colors.text, fontSize: fontSize.xl, fontWeight: fontWeight.bold, marginTop: 4 },
  subtitle: { color: colors.textMuted, fontSize: fontSize.sm, marginTop: 4 },
  warning: { borderColor: colors.warning },
  warningTitle: { color: colors.warning, fontWeight: fontWeight.bold, fontSize: fontSize.md, marginBottom: 4 },
  warningBody: { color: colors.text, fontSize: fontSize.sm, marginBottom: spacing.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: {
    flexBasis: '48%',
    padding: spacing.lg,
    backgroundColor: colors.bgElevated,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tileLabel: { color: colors.text, fontSize: fontSize.lg, fontWeight: fontWeight.bold },
  tileDesc: { color: colors.textMuted, fontSize: fontSize.sm, marginTop: 4 },
  body: { color: colors.textMuted, fontSize: fontSize.sm, lineHeight: 20, marginVertical: spacing.sm },
});
