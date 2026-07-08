import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { CostSettingsSheet } from '@/components/estimate/CostSettingsSheet';
import { useEstimateController } from '@/screens/estimate/useEstimateController';
import { colors, fontSize, fontWeight, spacing } from '@/theme';

/**
 * The settings sheet is the canonical editor; this screen is a thin host so
 * the settings can also live at a route (and be deep-linkable). It opens the
 * sheet on mount.
 */
export default function CostSettingsScreen() {
  const insets = useSafeAreaInsets();
  const { projectId } = useLocalSearchParams<{ projectId: string }>();
  const ctrl = useEstimateController(projectId!);
  const [open, setOpen] = React.useState(true);

  if (!ctrl.settings) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>Project not found.</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen options={{ title: 'Cost settings' }} />
      <ScrollView contentContainerStyle={[styles.container, { paddingBottom: insets.bottom + spacing.xxl }]}>
        <Card>
          <Text style={styles.title}>Cost settings</Text>
          <Text style={styles.subtitle}>Configure tax, markup, allowances, and takeoff scale.</Text>
          <Text style={styles.body}>
            Settings are stored per project. Changes apply to the next estimate refresh.
          </Text>
          <Button label="Open settings" variant="primary" onPress={() => setOpen(true)} fullWidth />
          <View style={{ height: spacing.sm }} />
          <Button label="Back to estimate" variant="ghost" onPress={ctrl.openSummary} fullWidth />
        </Card>
      </ScrollView>
      <CostSettingsSheet
        visible={open}
        onClose={() => setOpen(false)}
        settings={ctrl.settings}
        onChange={ctrl.updateSettings}
        onReset={ctrl.resetSettings}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, gap: spacing.md },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
  emptyText: { color: colors.textMuted },
  title: { color: colors.text, fontWeight: fontWeight.bold, fontSize: fontSize.lg },
  subtitle: { color: colors.textMuted, fontSize: fontSize.sm, marginTop: 4 },
  body: { color: colors.text, fontSize: fontSize.md, marginVertical: spacing.md },
});
