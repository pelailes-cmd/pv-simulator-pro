import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { CompareSetupForm } from '@/components/compare/CompareSetupForm';
import { useCompareController } from '@/screens/compare/useCompareController';
import { colors, fontSize, spacing } from '@/theme';

export default function CompareSetupScreen() {
  const insets = useSafeAreaInsets();
  const { projectId } = useLocalSearchParams<{ projectId: string }>();
  const ctrl = useCompareController(projectId!);

  if (!ctrl.input) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>Loading…</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen options={{ title: 'Grid usage' }} />
      <CompareSetupForm input={ctrl.input} onChange={ctrl.updateInput} />
      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.sm }]}>
        <Button label="See results" variant="primary" onPress={ctrl.goToResults} fullWidth />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
  emptyText: { color: colors.textMuted, fontSize: fontSize.md },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    backgroundColor: colors.bgElevated,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
});
