import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { EquipmentCategory, EquipmentDefinition } from '@/types';
import { EQUIPMENT_LIBRARY } from '@/data/equipmentLibrary';
import { EquipmentCard } from './EquipmentCard';
import { colors, fontSize, fontWeight, radii, spacing } from '@/theme';

const CATEGORIES: Array<{ key: EquipmentCategory; title: string }> = [
  { key: 'pv_module', title: 'PV Modules' },
  { key: 'inverter', title: 'Inverters & UPS' },
  { key: 'charge_controller', title: 'Charge Controllers' },
  { key: 'battery', title: 'Batteries' },
  { key: 'protection', title: 'Protection' },
  { key: 'load', title: 'Loads' },
  { key: 'meter', title: 'Meters' },
  { key: 'grid', title: 'Grid' },
  { key: 'generator', title: 'Generators' },
  { key: 'combiner', title: 'Combiner / Distribution' },
];

interface Props {
  onSelect: (def: EquipmentDefinition) => void;
  initialCategory?: EquipmentCategory;
}

export function EquipmentPalette({ onSelect, initialCategory = 'pv_module' }: Props) {
  const [active, setActive] = React.useState<EquipmentCategory>(initialCategory);
  const items = React.useMemo(() => {
    if (active === 'combiner') {
      return EQUIPMENT_LIBRARY.filter((d) => d.category === 'combiner' || d.category === 'distribution');
    }
    return EQUIPMENT_LIBRARY.filter((d) => d.category === active);
  }, [active]);

  return (
    <View style={styles.container}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
        {CATEGORIES.map((c) => {
          const isActive = c.key === active;
          return (
            <Pressable key={c.key} onPress={() => setActive(c.key)} style={[styles.tab, isActive && styles.tabActive]}>
              <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>{c.title}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <ScrollView contentContainerStyle={styles.list}>
        {items.map((def) => (
          <EquipmentCard key={def.id} definition={def} onPress={onSelect} />
        ))}
        {items.length === 0 ? (
          <Text style={styles.empty}>No equipment in this category yet.</Text>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  tabs: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    gap: spacing.xs,
  },
  tab: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.bgSubtle,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  tabLabel: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
  },
  tabLabelActive: {
    color: '#0B1722',
    fontWeight: fontWeight.semibold,
  },
  list: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  empty: {
    color: colors.textMuted,
    textAlign: 'center',
    paddingVertical: spacing.xxl,
  },
});
