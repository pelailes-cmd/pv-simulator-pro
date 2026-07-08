import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { CompareSummaryCard } from '@/components/compare/CompareSummaryCard';
import { CompareMetricTable } from '@/components/compare/CompareMetricTable';
import { useCompareController } from '@/screens/compare/useCompareController';
import { COMPARE_DISCLAIMERS } from '@/compare/compareDefaults';
import { colors, fontSize, fontWeight, spacing } from '@/theme';

/**
 * Full comparison — summary card, warning banners, and the detailed
 * metric-by-metric table.
 */
export default function CompareResultsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { projectId } = useLocalSearchParams<{ projectId: string }>();
  const ctrl = useCompareController(projectId!);
  const { input, result } = ctrl;

  if (!input || !result) {
    return (
      <View style={styles.empty}>
        <Stack.Screen options={{ title: 'Compare Results' }} />
        <Text style={styles.emptyText}>Generate a comparison from the Compare hub first.</Text>
        <Button label="Back" onPress={() => router.back()} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen options={{ title: 'Compare Results' }} />
      <ScrollView contentContainerStyle={[styles.container, { paddingBottom: insets.bottom + spacing.xxl }]}>
        <CompareSummaryCard input={input} result={result} />

        {result.warnings.length > 0 ? (
          <Card>
            <Text style={styles.title}>Assumptions & caveats</Text>
            {result.warnings.map((w) => (
              <View key={w.code} style={styles.warnRow}>
                <View
                  style={[
                    styles.dot,
                    { backgroundColor: w.severity === 'error' ? colors.danger : w.severity === 'warning' ? colors.warning : colors.info },
                  ]}
                />
                <Text style={styles.warnMessage}>{w.message}</Text>
              </View>
            ))}
          </Card>
        ) : null}

        <CompareMetricTable input={input} result={result} />

        <View style={styles.actions}>
          <Button label="Open charts" variant="secondary" onPress={ctrl.goToCharts} fullWidth />
          <Button label="Customer presentation" variant="accent" onPress={ctrl.goToPresentation} fullWidth />
          <Button label="Compare settings" variant="ghost" onPress={ctrl.goToSettings} fullWidth />
        </View>

        <Card>
          <Text style={styles.title}>Disclaimers</Text>
          {COMPARE_DISCLAIMERS.map((d, i) => (
            <Text key={i} style={styles.disclaimer}>• {d}</Text>
          ))}
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, gap: spacing.md },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg, gap: spacing.md },
  emptyText: { color: colors.textMuted, fontSize: fontSize.md },
  title: { color: colors.text, fontWeight: fontWeight.bold, fontSize: fontSize.md, marginBottom: spacing.sm },
  warnRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, marginVertical: 4 },
  dot: { width: 8, height: 8, borderRadius: 4, marginTop: 6 },
  warnMessage: { color: colors.text, fontSize: fontSize.sm, flex: 1 },
  actions: { gap: spacing.sm },
  disclaimer: { color: colors.textMuted, fontSize: fontSize.sm, marginVertical: 2 },
});
