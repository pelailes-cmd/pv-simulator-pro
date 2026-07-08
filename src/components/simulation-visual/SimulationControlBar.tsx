import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { SimulationSpeed, SimulationViewMode } from '@/types';
import { colors, fontSize, fontWeight, radii, spacing } from '@/theme';

interface Props {
  isRunning: boolean;
  isPaused: boolean;
  speed: SimulationSpeed;
  viewMode: SimulationViewMode;
  showValues: boolean;
  showLosses: boolean;
  showFlowAnimation: boolean;
  showWarnings: boolean;
  selectedTimeOfDay: number;
  onPlay: () => void;
  onPause: () => void;
  onResume: () => void;
  onReplay: () => void;
  onStop: () => void;
  onSpeed: (s: SimulationSpeed) => void;
  onToggleValues: () => void;
  onToggleLosses: () => void;
  onToggleFlow: () => void;
  onToggleWarnings: () => void;
  onSelectHour: (hour: number) => void;
  onToggleViewMode: () => void;
}

const SPEEDS: SimulationSpeed[] = [0.5, 1, 2];
const HOURS = [6, 8, 10, 12, 14, 16, 18];

/**
 * Sticky control bar shown while the visual simulation is active. Top row:
 * playback transport. Bottom row: view toggles. Both rows are individually
 * scrollable so the bar fits a 360-px screen.
 */
export function SimulationControlBar(props: Props) {
  const {
    isRunning,
    isPaused,
    speed,
    viewMode,
    showValues,
    showLosses,
    showFlowAnimation,
    showWarnings,
    selectedTimeOfDay,
    onPlay,
    onPause,
    onResume,
    onReplay,
    onStop,
    onSpeed,
    onToggleValues,
    onToggleLosses,
    onToggleFlow,
    onToggleWarnings,
    onSelectHour,
    onToggleViewMode,
  } = props;

  return (
    <View style={styles.container}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {!isRunning ? (
          <Btn label="▶ Run" highlight onPress={onPlay} />
        ) : isPaused ? (
          <Btn label="▶ Resume" highlight onPress={onResume} />
        ) : (
          <Btn label="❚❚ Pause" onPress={onPause} />
        )}
        <Btn label="↺ Replay" onPress={onReplay} />
        <Btn label="■ Stop" variant="danger" onPress={onStop} />
        <View style={styles.divider} />
        {SPEEDS.map((s) => (
          <Btn
            key={s}
            label={`${s}x`}
            active={speed === s}
            onPress={() => onSpeed(s)}
          />
        ))}
        <View style={styles.divider} />
        <Btn
          label={viewMode === 'engineer' ? '⚙ Engineer' : '🙂 Customer'}
          active
          onPress={onToggleViewMode}
        />
      </ScrollView>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        <Toggle label="Values" on={showValues} onPress={onToggleValues} />
        <Toggle label="Flow" on={showFlowAnimation} onPress={onToggleFlow} />
        <Toggle label="Losses" on={showLosses} onPress={onToggleLosses} />
        <Toggle label="Warnings" on={showWarnings} onPress={onToggleWarnings} />
        <View style={styles.divider} />
        <Text style={styles.hourLabel}>Hour</Text>
        {HOURS.map((h) => (
          <Btn
            key={h}
            label={`${h}h`}
            active={selectedTimeOfDay === h}
            onPress={() => onSelectHour(h)}
          />
        ))}
      </ScrollView>
    </View>
  );
}

function Btn({
  label,
  onPress,
  highlight,
  active,
  variant,
}: {
  label: string;
  onPress: () => void;
  highlight?: boolean;
  active?: boolean;
  variant?: 'danger';
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        highlight && styles.btnHighlight,
        active && styles.btnActive,
        variant === 'danger' && styles.btnDanger,
        pressed && { opacity: 0.85 },
      ]}
    >
      <Text
        style={[
          styles.btnLabel,
          highlight && styles.btnLabelHighlight,
          variant === 'danger' && styles.btnLabelDanger,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function Toggle({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.toggle, on ? styles.toggleOn : styles.toggleOff]}
    >
      <Text style={[styles.toggleLabel, on && { color: '#0B1722', fontWeight: fontWeight.semibold }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.bgElevated,
    paddingVertical: 6,
    gap: 4,
  },
  row: {
    paddingHorizontal: spacing.sm,
    gap: 6,
    alignItems: 'center',
  },
  divider: {
    width: 1,
    height: 18,
    backgroundColor: colors.border,
    marginHorizontal: 4,
  },
  btn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.sm,
    backgroundColor: colors.bgSubtle,
    borderColor: colors.border,
    borderWidth: 1,
  },
  btnHighlight: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  btnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  btnDanger: {
    backgroundColor: colors.danger,
    borderColor: colors.danger,
  },
  btnLabel: {
    color: colors.text,
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
  },
  btnLabelHighlight: {
    color: '#1F1500',
  },
  btnLabelDanger: {
    color: '#1A0606',
  },
  toggle: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  toggleOn: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  toggleOff: {
    backgroundColor: colors.bgSubtle,
    borderColor: colors.border,
  },
  toggleLabel: {
    color: colors.textMuted,
    fontSize: 11,
  },
  hourLabel: {
    color: colors.textFaint,
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginHorizontal: 4,
  },
});
