import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/InputField';
import type { EquipmentCategory, EquipmentInstance, EquipmentParams } from '@/types';
import { renderForm } from './forms';
import { colors, fontSize, fontWeight, spacing } from '@/theme';

interface Props {
  visible: boolean;
  instance: EquipmentInstance | null;
  onClose: () => void;
  onRename: (name: string) => void;
  onUpdate: (params: Partial<EquipmentParams>) => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onRotate: () => void;
}

/**
 * Thin sheet that wraps the per-category form chosen from the registry.
 * Adding a new category does not require touching this file.
 */
export function EquipmentEditorSheet({
  visible,
  instance,
  onClose,
  onRename,
  onUpdate,
  onDelete,
  onDuplicate,
  onRotate,
}: Props) {
  if (!instance) {
    return <BottomSheet visible={visible} onClose={onClose} title="Equipment" />;
  }

  const notes = (instance.params as { notes?: string }).notes ?? '';

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={instance.name}
      subtitle={`${categoryLabel(instance.category)} • ${instance.x}, ${instance.y}`}
    >
      <TextField label="Name" value={instance.name} onChangeText={onRename} autoCorrect={false} />
      {renderForm(instance, instance.params, onUpdate)}
      <TextField
        label="Notes"
        value={notes}
        onChangeText={(v) => onUpdate({ notes: v } as Partial<EquipmentParams>)}
        multiline
        placeholder="Installer notes, datasheet refs, etc."
      />
      <View style={styles.actions}>
        <Button label="Rotate" variant="secondary" size="md" onPress={onRotate} />
        <Button label="Duplicate" variant="secondary" size="md" onPress={onDuplicate} />
        <Button label="Delete" variant="danger" size="md" onPress={onDelete} />
      </View>
    </BottomSheet>
  );
}

const CATEGORY_LABELS: Record<EquipmentCategory, string> = {
  pv_module: 'PV Module',
  inverter: 'Inverter / UPS',
  charge_controller: 'Charge Controller',
  battery: 'Battery',
  protection: 'Protection',
  load: 'Load',
  meter: 'Meter',
  grid: 'Grid',
  generator: 'Generator',
  combiner: 'Combiner',
  distribution: 'Distribution Panel',
};

function categoryLabel(cat: EquipmentCategory): string {
  return CATEGORY_LABELS[cat] ?? cat;
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  // kept for future use; referenced by per-category section headers
  sectionTitle: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.sm,
  },
});
