import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { ConnectionSimulationValue, SimulationViewMode } from '@/types';
import { colors, fontWeight, radii, spacing } from '@/theme';
import { round } from '@/utils/math';

interface Props {
  centerX: number;
  centerY: number;
  value?: ConnectionSimulationValue;
  viewMode: SimulationViewMode;
  onPress?: () => void;
  compact?: boolean;
}

/**
 * Floating label drawn near the midpoint of a connection during the visual
 * simulation. Two density modes:
 *
 *   - engineer / non-compact → V / I / P / loss + connection type
 *   - customer / compact     → just power and connection type
 *
 * Background is solid so it stays readable when the line passes underneath.
 */
function SimulationValueLabelImpl({ centerX, centerY, value, viewMode, onPress, compact }: Props) {
  if (!value || value.status === 'idle') return null;
  const lines = formatLines(value, viewMode, !!compact);
  const statusColor = statusColorFor(value.status);
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.wrap,
        {
          left: centerX - 58,
          top: centerY - 14,
        },
      ]}
    >
      <View style={styles.body}>
        <Text style={[styles.head, { color: statusColor }]} numberOfLines={1}>
          {lines[0]}
        </Text>
        {lines.slice(1).map((line, i) => (
          <Text key={i} style={styles.line} numberOfLines={1}>
            {line}
          </Text>
        ))}
      </View>
    </Pressable>
  );
}

export const SimulationValueLabel = React.memo(SimulationValueLabelImpl);

function formatLines(v: ConnectionSimulationValue, mode: SimulationViewMode, compact: boolean): string[] {
  const kindLabel = labelForPowerType(v.powerType);
  const power = v.power !== undefined ? `${round(v.power, 0)} W` : '';
  const loss = v.lossPercent !== undefined && v.lossPercent > 0 ? `${v.lossPercent}%` : '';
  // Customer view: friendly 2-liner with kind + power on top and loss below.
  if (mode === 'customer' || compact) {
    const out = [`${kindLabel} ${power}`.trim()];
    if (loss) out.push(`Loss ${loss}`);
    return out;
  }
  // Engineer view: kind + loss on the header, V/I/P on the body row.
  const parts: string[] = [];
  if (v.voltage !== undefined) parts.push(`${round(v.voltage, 0)} V`);
  if (v.current !== undefined) parts.push(`${round(v.current, 1)} A`);
  if (v.power !== undefined) parts.push(`${round(v.power, 0)} W`);
  const head = loss ? `${kindLabel} • Loss ${loss}` : kindLabel;
  return [head, parts.join(' · ')];
}

function labelForPowerType(t: ConnectionSimulationValue['powerType']): string {
  switch (t) {
    case 'DC':
      return 'DC';
    case 'AC':
      return 'AC';
    case 'BATTERY':
      return 'BAT';
    case 'GRID':
      return 'GRID';
    case 'GROUND':
      return 'GND';
  }
}

function statusColorFor(s: ConnectionSimulationValue['status']): string {
  switch (s) {
    case 'overload':
      return colors.danger;
    case 'warning':
      return colors.warning;
    case 'idle':
      return colors.textFaint;
    default:
      return colors.accent;
  }
}

// Same translucent panel as ComponentSimulationBadge — no border, dark
// background at 78% opacity, so wires and grid remain partly visible.
const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    width: 116,
    alignItems: 'center',
  },
  body: {
    paddingHorizontal: 6,
    paddingVertical: 3,
    backgroundColor: 'rgba(18,24,38,0.78)',
    borderRadius: 6,
    alignSelf: 'stretch',
  },
  head: {
    fontSize: 8,
    fontWeight: fontWeight.bold,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    lineHeight: 10,
  },
  line: {
    color: colors.text,
    fontSize: 8,
    fontWeight: fontWeight.medium,
    lineHeight: 10,
  },
});

// Suppress unused imports.
void radii;
void spacing;
