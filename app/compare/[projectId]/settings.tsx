import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CompareAssumptionsPanel } from '@/components/compare/CompareAssumptionsPanel';
import { Button } from '@/components/ui/Button';
import { useCompareController } from '@/screens/compare/useCompareController';
import { colors, fontSize, spacing } from '@/theme';

export default function CompareSettingsScreen() {
  const insets = useSafeAreaInsets();
  const { projectId } = useLocalSearchParams<{ projectId: string }>();
  const ctrl = useCompareController(projectId!);

  if (!ctrl.assumptions) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>Loading…</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen options={{ title: 'Compare settings' }} />
      <ScrollView contentContainerStyle={[styles.container, { paddingBottom: insets.bottom + spacing.xxl }]}>
        <CompareAssumptionsPanel
          assumptions={ctrl.assumptions}
          onChange={ctrl.updateAssumptions}
          onReset={ctrl.resetAssumptions}
        />
        <Button label="Refresh comparison" variant="primary" onPress={ctrl.goToResults} fullWidth />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, gap: spacing.md },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
  emptyText: { color: colors.textMuted, fontSize: fontSize.md },
});
