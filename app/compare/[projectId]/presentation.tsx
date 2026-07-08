import React from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { ComparePresentationCard } from '@/components/compare/ComparePresentationCard';
import { useCompareController } from '@/screens/compare/useCompareController';
import { buildPVCompareSource } from '@/compare/pvSource';
import { useProjectStore } from '@/store/projectStore';
import { customerLines } from '@/compare/comparePresentationText';
import { colors, fontSize, fontWeight, spacing } from '@/theme';

export default function ComparePresentationScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { projectId } = useLocalSearchParams<{ projectId: string }>();
  const ctrl = useCompareController(projectId!);
  const assumptions = useProjectStore((s) => s.assumptions);
  const { input, result, project } = ctrl;

  if (!input || !result || !project) {
    return (
      <View style={styles.empty}>
        <Stack.Screen options={{ headerShown: false }} />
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

  const share = async () => {
    const lines = customerLines(input, pv, result);
    const text = [
      `PV proposal for ${input.customerName || project.name}`,
      ...lines,
    ].join('\n');
    try {
      await Share.share({ message: text, title: 'PV Savings Proposal' });
    } catch {
      // ignore
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[styles.topBar, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>← Back</Text>
        </Pressable>
        <Text style={styles.eyebrow}>Customer view</Text>
      </View>
      <ScrollView contentContainerStyle={[styles.container, { paddingBottom: insets.bottom + spacing.xxl }]}>
        <ComparePresentationCard input={input} pv={pv} result={result} />
        <Button label="Share proposal" variant="primary" onPress={share} fullWidth />
        <Button label="Back to comparison" variant="secondary" onPress={() => router.back()} fullWidth />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, gap: spacing.md },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg, gap: spacing.md },
  emptyText: { color: colors.textMuted, fontSize: fontSize.md },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  back: { color: colors.primary, fontWeight: fontWeight.semibold },
  eyebrow: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: fontWeight.semibold,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
});
