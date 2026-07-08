import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { EquipmentInstance, EquipmentParams } from '@/types';
import { colors, fontSize, fontWeight, spacing } from '@/theme';

export interface FormProps<P extends EquipmentParams> {
  instance: EquipmentInstance;
  params: P;
  onUpdate: (partial: Partial<P>) => void;
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: spacing.md,
  },
  sectionTitle: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.sm,
  },
});
