import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { SimulationStage, SimulationViewMode } from '@/types';
import { colors, fontSize, fontWeight, radii, spacing } from '@/theme';

interface Props {
  stages: SimulationStage[];
  currentIndex: number;
  viewMode: SimulationViewMode;
}

/**
 * Banner at the top of the workspace that shows which stage is playing.
 * Includes a tiny progress dot strip so the user can see how far along the
 * animation is without staring at the line.
 */
export function SimulationStagePanel({ stages, currentIndex, viewMode }: Props) {
  if (stages.length === 0) return null;
  const stage = stages[currentIndex] ?? stages[stages.length - 1]!;
  return (
    <View style={styles.container}>
      <View style={styles.dots}>
        {stages.map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              i === currentIndex && styles.dotActive,
              i < currentIndex && styles.dotDone,
            ]}
          />
        ))}
      </View>
      <Text style={styles.title}>{stage.name}</Text>
      <Text style={styles.body} numberOfLines={2}>
        {viewMode === 'customer' && stage.customerCopy ? stage.customerCopy : stage.description}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.bgElevated,
    borderRadius: radii.md,
    borderColor: colors.border,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    margin: spacing.sm,
    gap: 4,
  },
  dots: {
    flexDirection: 'row',
    gap: 4,
    alignItems: 'center',
    marginBottom: 2,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.border,
  },
  dotActive: {
    backgroundColor: colors.accent,
    width: 18,
    borderRadius: 3,
  },
  dotDone: {
    backgroundColor: colors.success,
  },
  title: {
    color: colors.text,
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
  },
  body: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    lineHeight: 18,
  },
});
