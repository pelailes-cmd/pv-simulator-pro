import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import { EquipmentSymbol } from '@/components/workspace/EquipmentSymbols';
import type { EquipmentDefinition } from '@/types';
import { colors, fontSize, fontWeight, spacing } from '@/theme';

interface Props {
  definition: EquipmentDefinition;
  onPress: (def: EquipmentDefinition) => void;
}

export function EquipmentCard({ definition, onPress }: Props) {
  return (
    <Card onPress={() => onPress(definition)} padded={false} style={styles.card}>
      <View style={styles.symbolWrap}>
        <EquipmentSymbol
          width={56}
          height={56}
          category={definition.category}
          subtype={definition.subtype}
        />
      </View>
      <View style={styles.textWrap}>
        <Text style={styles.title} numberOfLines={1}>
          {definition.name}
        </Text>
        <Text style={styles.description} numberOfLines={2}>
          {definition.description}
        </Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  symbolWrap: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: colors.bgSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    flex: 1,
  },
  title: {
    color: colors.text,
    fontSize: fontSize.md,
    fontWeight: fontWeight.semibold,
  },
  description: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
    marginTop: 2,
  },
});
