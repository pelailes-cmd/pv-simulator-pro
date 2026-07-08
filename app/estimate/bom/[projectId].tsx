import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { BOMTable } from '@/components/estimate/BOMTable';
import { useEstimateController } from '@/screens/estimate/useEstimateController';
import { colors, fontSize, fontWeight, spacing } from '@/theme';

export default function BOMScreen() {
  const insets = useSafeAreaInsets();
  const { projectId } = useLocalSearchParams<{ projectId: string }>();
  const ctrl = useEstimateController(projectId!);
  const [filter, setFilter] = React.useState('');

  if (!ctrl.activeRevision) {
    return (
      <View style={styles.empty}>
        <Stack.Screen options={{ title: 'BOM' }} />
        <Text style={styles.emptyText}>No estimate generated yet.</Text>
        <Button label="Generate estimate" onPress={() => ctrl.generate('Draft')} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen options={{ title: `BOM — ${ctrl.activeRevision.label}` }} />
      <ScrollView contentContainerStyle={[styles.container, { paddingBottom: insets.bottom + spacing.xxl }]}>
        <Card>
          <Text style={styles.title}>Bill of materials</Text>
          <Text style={styles.subtitle}>
            {ctrl.bom.length} item{ctrl.bom.length === 1 ? '' : 's'} • Material list only — no prices.
          </Text>
        </Card>
        <Card>
          <BOMTable items={ctrl.bom} filter={filter} onQuery={setFilter} />
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, gap: spacing.md },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, backgroundColor: colors.bg },
  emptyText: { color: colors.textMuted },
  title: { color: colors.text, fontWeight: fontWeight.bold, fontSize: fontSize.lg },
  subtitle: { color: colors.textMuted, fontSize: fontSize.sm, marginTop: 4 },
});
