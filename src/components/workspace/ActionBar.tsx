import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, fontWeight, radii, spacing } from '@/theme';

export interface ActionBarItem {
  key: string;
  label: string;
  onPress: () => void;
  highlight?: boolean;
  active?: boolean;
  badge?: number;
}

interface Props {
  items: ActionBarItem[];
}

/**
 * Horizontally scrollable action bar. Each button is fixed-min-width so the
 * row stays legible on a 360-px Android phone but expands to a fitted row on
 * tablets.
 */
export function ActionBar({ items }: Props) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {items.map((item) => (
        <Pressable
          key={item.key}
          onPress={item.onPress}
          style={({ pressed }) => [
            styles.btn,
            item.highlight && styles.btnHighlight,
            item.active && styles.btnActive,
            pressed && { opacity: 0.85 },
          ]}
        >
          <Text style={[styles.label, item.highlight && styles.labelHighlight]}>{item.label}</Text>
          {item.badge ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{item.badge}</Text>
            </View>
          ) : null}
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    gap: spacing.xs,
    alignItems: 'center',
  },
  btn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    minWidth: 78,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  btnHighlight: {
    backgroundColor: colors.accent,
  },
  btnActive: {
    backgroundColor: colors.primary,
  },
  label: {
    color: colors.text,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },
  labelHighlight: {
    color: '#1F1500',
  },
  badge: {
    position: 'absolute',
    top: 0,
    right: 0,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.danger,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: colors.text,
    fontSize: 10,
    fontWeight: fontWeight.bold,
  },
});
