import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { ResultsCard } from '@/components/simulation/ResultsCard';
import { ValidationPanel } from '@/components/simulation/ValidationPanel';
import { AssumptionsEditor } from '@/components/simulation/AssumptionsEditor';
import { runSimulation } from '@/engine/simulationEngine';
import { useProjectStore } from '@/store/projectStore';
import { colors, fontSize, fontWeight, spacing } from '@/theme';

export default function ResultsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ projectId: string }>();
  const projectId = params.projectId!;

  const project = useProjectStore((s) => s.projects[projectId]);
  const assumptions = useProjectStore((s) => s.assumptions);
  const setAssumptions = useProjectStore((s) => s.setAssumptions);
  const setIrradianceForHour = useProjectStore((s) => s.setIrradianceForHour);
  const resetAssumptions = useProjectStore((s) => s.resetAssumptions);

  const [showAssumptions, setShowAssumptions] = React.useState(false);

  const result = React.useMemo(
    () => (project ? runSimulation({ project, assumptions }) : null),
    [project, assumptions],
  );

  if (!project || !result) {
    return (
      <View style={styles.notFound}>
        <Text style={styles.notFoundText}>Project not found.</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={[styles.container, { paddingBottom: insets.bottom + spacing.xxl }]}>
        <View style={styles.headlineRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.eyebrow}>Simulation Result</Text>
            <Text style={styles.title}>{project.name}</Text>
            <Text style={styles.subtitle}>
              Selected hour {assumptions.selectedHour}:00 • system efficiency factor{' '}
              {(assumptions.systemEfficiency * 100).toFixed(0)}%
            </Text>
          </View>
          <View style={[styles.statusBadge, { borderColor: result.ok ? colors.success : colors.danger }]}>
            <Text style={[styles.statusText, { color: result.ok ? colors.success : colors.danger }]}>
              {result.ok ? 'PASSING' : 'BLOCKED'}
            </Text>
          </View>
        </View>

        <ValidationPanel issues={[...result.errors, ...result.warnings]} />
        <View style={{ height: spacing.md }} />
        <ResultsCard result={result} />

        <View style={styles.actions}>
          <Button label="Adjust assumptions" variant="secondary" onPress={() => setShowAssumptions(true)} fullWidth />
          <Button label="Back to workspace" variant="ghost" onPress={() => router.back()} fullWidth />
          <Button
            label="Generate / open estimate"
            variant="primary"
            onPress={() => router.push(`/estimate/${projectId}`)}
            fullWidth
          />
          <Button
            label="Compare with Grid"
            variant="secondary"
            onPress={() => router.push(`/compare/${projectId}` as never)}
            fullWidth
          />
          <Button
            label="Customer presentation"
            variant="accent"
            onPress={() => router.push(`/presentation/${projectId}`)}
            fullWidth
          />
        </View>
      </ScrollView>

      <BottomSheet
        visible={showAssumptions}
        onClose={() => setShowAssumptions(false)}
        title="Simulation assumptions"
      >
        <AssumptionsEditor
          assumptions={assumptions}
          onChange={setAssumptions}
          onChangeIrradiance={setIrradianceForHour}
          onReset={resetAssumptions}
        />
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.md,
  },
  headlineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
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
    marginTop: 4,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    marginTop: 4,
  },
  statusBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1.5,
    backgroundColor: colors.bgElevated,
  },
  statusText: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    letterSpacing: 1,
  },
  actions: {
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notFoundText: {
    color: colors.textMuted,
  },
});
