import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { ComponentSimulationValue, EquipmentInstance, SimulationViewMode } from '@/types';
import { colors, fontWeight, radii, spacing } from '@/theme';
import { round } from '@/utils/math';

interface Props {
  instance: EquipmentInstance;
  /** Absolute px position for the badge's top-left corner. Computed by the
   *  overlay so the leader line can anchor to the same point. */
  x: number;
  y: number;
  value?: ComponentSimulationValue;
  viewMode: SimulationViewMode;
  active: boolean;
  showValues: boolean;
  onPress?: () => void;
}

/**
 * Floating KPI badge anchored to the right of a workspace node.
 *
 * Two density modes:
 *   - engineer → headline metric + 2 detail lines (V/I/P/η/etc.)
 *   - customer → headline metric only, in friendly language
 *
 * The badge dims when the node isn't part of the current animation stage so
 * the eye is drawn to the active components.
 */
function ComponentSimulationBadgeImpl({
  instance,
  x,
  y,
  value,
  viewMode,
  active,
  showValues,
  onPress,
}: Props) {
  if (!showValues) return null;
  const statusColor = borderForStatus(value?.status);
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.wrap,
        {
          left: x,
          top: y,
          opacity: active ? 1 : 0.55,
        },
      ]}
    >
      <Text style={[styles.title, { color: statusColor }]} numberOfLines={1}>
        {customerTitle(instance)}
      </Text>
      {viewMode === 'customer' ? (
        <Text style={styles.customer} numberOfLines={2}>
          {customerSummary(instance, value)}
        </Text>
      ) : (
        <View style={styles.engineerLines}>
          {formatEngineerLines(value).map((line, i) => (
            <Text key={i} style={styles.line} numberOfLines={1}>
              {line}
            </Text>
          ))}
        </View>
      )}
    </Pressable>
  );
}

export const ComponentSimulationBadge = React.memo(ComponentSimulationBadgeImpl);

function customerTitle(inst: EquipmentInstance): string {
  switch (inst.category) {
    case 'pv_module':
      return 'Solar array';
    case 'inverter':
      return 'Inverter';
    case 'charge_controller':
      return 'Charge controller';
    case 'battery':
      return 'Battery bank';
    case 'load':
      return 'Load';
    case 'grid':
      return 'Grid';
    case 'generator':
      return 'Generator';
    case 'meter':
      return 'Meter';
    case 'combiner':
      return 'Combiner';
    case 'distribution':
      return 'Panel';
    case 'protection':
      return 'Protection';
  }
}

function customerSummary(inst: EquipmentInstance, v?: ComponentSimulationValue): string {
  const kw = v?.power !== undefined ? `${round((v.power ?? 0) / 1000, 2)} kW` : '0 kW';
  switch (inst.category) {
    case 'pv_module':
      return `Generating ${kw}`;
    case 'inverter':
      return `Delivering ${kw}`;
    case 'battery':
      if (v?.mode === 'charging') return `Charging at ${kw}`;
      if (v?.mode === 'discharging') return `Discharging ${kw}`;
      return 'Standby';
    case 'load':
      return `Consuming ${kw}`;
    case 'grid':
      return v?.mode === 'export' ? 'Exporting power' : 'Supplying when needed';
    default:
      return kw;
  }
}

function formatEngineerLines(v?: ComponentSimulationValue): string[] {
  if (!v) return ['—'];
  const out: string[] = [];
  if (v.voltage !== undefined && v.current !== undefined) {
    out.push(`${round(v.voltage, 1)} V • ${round(v.current, 2)} A`);
  } else if (v.voltage !== undefined) {
    out.push(`${round(v.voltage, 1)} V`);
  }
  if (v.power !== undefined) out.push(`${round(v.power, 0)} W`);
  if (v.efficiency !== undefined) out.push(`η ${v.efficiency}%`);
  if (v.loadPercentage !== undefined) out.push(`Load ${v.loadPercentage}%`);
  if (v.mode) out.push(String(v.mode));
  return out.slice(0, 3);
}

function borderForStatus(s?: ComponentSimulationValue['status']): string {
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

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    width: 116,
    // Translucent panel so components underneath stay partly visible.
    // Colour picked from the elevated surface at 78% opacity — matches the
    // rest of the UI so badges feel native, not sticky-note glued on top.
    backgroundColor: 'rgba(18,24,38,0.78)',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  title: {
    fontSize: 8,
    fontWeight: fontWeight.bold,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    lineHeight: 10,
  },
  customer: {
    color: colors.text,
    fontSize: 8,
    lineHeight: 10,
    marginTop: 1,
  },
  engineerLines: {
    marginTop: 1,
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
