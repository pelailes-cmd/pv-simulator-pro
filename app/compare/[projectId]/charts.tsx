import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { SavingsChart } from '@/components/compare/SavingsChart';
import { EnergyBreakdownChart } from '@/components/compare/EnergyBreakdownChart';
import { PaybackTimeline } from '@/components/compare/PaybackTimeline';
import { useCompareController } from '@/screens/compare/useCompareController';
import { buildPVCompareSource } from '@/compare/pvSource';
import { useProjectStore } from '@/store/projectStore';
import { colors, fontSize, spacing } from '@/theme';

export default function CompareChartsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { projectId } = useLocalSearchParams<{ projectId: string }>();
  const ctrl = useCompareController(projectId!);
  const assumptions = useProjectStore((s) => s.assumptions);
  const { input, result, assumptions: compareAssumptions, project } = ctrl;

  if (!input || !result || !compareAssumptions || !project) {
    return (
      <View style={styles.empty}>
        <Stack.Screen options={{ title: 'Charts' }} />
        <Text style={styles.emptyText}>Generate the comparison first.</Text>
        <Button label="Back" onPress={() => router.back()} />
      </View>
    );
  }

  const pv = buildPVCompareSource({
    project,
    assumptions,
    estimateGrandTotal: ctrl.estimateGrandTotal,
  });

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen options={{ title: 'Savings & payback' }} />
      <ScrollView contentContainerStyle={[styles.container, { paddingBottom: insets.bottom + spacing.xxl }]}>
        <SavingsChart input={input} result={result} />
        <EnergyBreakdownChart result={result} pv={pv} />
        <PaybackTimeline input={input} result={result} systemCost={compareAssumptions.systemCost} />
        <Button label="Show to customer" variant="accent" onPress={ctrl.goToPresentation} fullWidth />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, gap: spacing.md },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg, gap: spacing.md },
  emptyText: { color: colors.textMuted, fontSize: fontSize.md },
});
