import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { LaborTable } from '@/components/estimate/LaborTable';
import { useEstimateController } from '@/screens/estimate/useEstimateController';
import { colors, fontSize, fontWeight, spacing } from '@/theme';
import { formatMoney } from '@/components/estimate/money';

export default function ManpowerScreen() {
  const insets = useSafeAreaInsets();
  const { projectId } = useLocalSearchParams<{ projectId: string }>();
  const ctrl = useEstimateController(projectId!);
  const revision = ctrl.activeRevision;

  if (!revision) {
    return (
      <View style={styles.empty}>
        <Stack.Screen options={{ title: 'Manpower' }} />
        <Text style={styles.emptyText}>No estimate generated yet.</Text>
        <Button label="Generate estimate" onPress={() => ctrl.generate('Draft')} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen options={{ title: `Manpower — ${revision.label}` }} />
      <ScrollView contentContainerStyle={[styles.container, { paddingBottom: insets.bottom + spacing.xxl }]}>
        <Card>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Manpower estimate</Text>
              <Text style={styles.subtitle}>
                Auto-seeded from workspace complexity. Override to lock or tweak any role.
              </Text>
            </View>
            <View style={styles.headlineWrap}>
              <Text style={styles.headlineLabel}>Labor subtotal</Text>
              <Text style={styles.headlineValue}>
                {formatMoney(revision.summary.laborSubtotal, revision.settings.currencyLabel)}
              </Text>
            </View>
          </View>
        </Card>
        <Card>
          <LaborTable
            items={revision.laborItems}
            currencyLabel={revision.settings.currencyLabel}
            onUpdate={ctrl.updateLaborRow}
            onRemove={ctrl.removeLaborRow}
          />
        </Card>
        <Button label="Add labor row" variant="secondary" onPress={() => ctrl.addLaborRow()} fullWidth />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, gap: spacing.md },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, backgroundColor: colors.bg },
  emptyText: { color: colors.textMuted },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  title: { color: colors.text, fontWeight: fontWeight.bold, fontSize: fontSize.lg },
  subtitle: { color: colors.textMuted, fontSize: fontSize.sm, marginTop: 2 },
  headlineWrap: { alignItems: 'flex-end' },
  headlineLabel: { color: colors.textMuted, fontSize: fontSize.xs, textTransform: 'uppercase', letterSpacing: 1 },
  headlineValue: { color: colors.accent, fontSize: fontSize.lg, fontWeight: fontWeight.bold },
});
