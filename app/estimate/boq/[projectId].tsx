import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { BOQTable } from '@/components/estimate/BOQTable';
import { useEstimateController } from '@/screens/estimate/useEstimateController';
import { colors, fontSize, fontWeight, spacing } from '@/theme';
import { formatMoney } from '@/components/estimate/money';

export default function BOQScreen() {
  const insets = useSafeAreaInsets();
  const { projectId } = useLocalSearchParams<{ projectId: string }>();
  const ctrl = useEstimateController(projectId!);

  const revision = ctrl.activeRevision;
  if (!revision) {
    return (
      <View style={styles.empty}>
        <Stack.Screen options={{ title: 'BOQ' }} />
        <Text style={styles.emptyText}>No estimate generated yet.</Text>
        <Button label="Generate estimate" onPress={() => ctrl.generate('Draft')} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen options={{ title: `BOQ — ${revision.label}` }} />
      <ScrollView
        contentContainerStyle={[styles.container, { paddingBottom: insets.bottom + spacing.xxl }]}
      >
        <Card>
          <View style={styles.summaryRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Bill of quantities</Text>
              <Text style={styles.subtitle}>
                {revision.summary.projectName} • {revision.label}
              </Text>
            </View>
            <View style={styles.headlineWrap}>
              <Text style={styles.headlineLabel}>Grand total</Text>
              <Text style={styles.headlineValue}>
                {formatMoney(revision.summary.grandTotal, revision.settings.currencyLabel)}
              </Text>
            </View>
          </View>
        </Card>
        <Card>
          <BOQTable
            items={ctrl.boq}
            currencyLabel={revision.settings.currencyLabel}
            onChangeUnitCost={(id, unitCost) => {
              const row = revision.costItems.find((r) => r.id === id);
              if (row) ctrl.editUnitCost(row, unitCost);
            }}
            onChangeStatus={(id, status) => {
              const row = revision.costItems.find((r) => r.id === id);
              if (row) ctrl.editStatus(row, status);
            }}
          />
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, gap: spacing.md },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, backgroundColor: colors.bg },
  emptyText: { color: colors.textMuted },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  title: { color: colors.text, fontWeight: fontWeight.bold, fontSize: fontSize.lg },
  subtitle: { color: colors.textMuted, fontSize: fontSize.sm },
  headlineWrap: { alignItems: 'flex-end' },
  headlineLabel: { color: colors.textMuted, fontSize: fontSize.xs, textTransform: 'uppercase', letterSpacing: 1 },
  headlineValue: { color: colors.accent, fontSize: fontSize.xl, fontWeight: fontWeight.bold },
});
