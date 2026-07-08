import React from 'react';
import { Circle, G } from 'react-native-svg';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { PinDefinition, PinKind } from '@/types';
import { colors, fontSize } from '@/theme';

interface PinSvgProps {
  cx: number;
  cy: number;
  pin: PinDefinition;
  active?: boolean;
  showLabel?: boolean;
}

export function pinColor(kind: PinKind): string {
  switch (kind) {
    case 'DC_POSITIVE':
      return colors.dcPositive;
    case 'DC_NEGATIVE':
      return colors.dcNegative;
    case 'AC_LINE':
    case 'AC_LINE_L1':
    case 'AC_LINE_L2':
    case 'AC_LINE_L3':
      return colors.acLine;
    case 'AC_NEUTRAL':
      return colors.acNeutral;
    case 'GROUND':
      return colors.ground;
    case 'DATA':
      return colors.data;
    default:
      return colors.text;
  }
}

/**
 * Renders the visual portion of a pin inside the workspace SVG. Touch
 * handling lives in `PinHotspot` below — overlay-driven so the tap target
 * stays large enough on small phone screens.
 */
export function PinSvg({ cx, cy, pin, active }: PinSvgProps) {
  const color = pinColor(pin.kind);
  return (
    <G>
      {active ? (
        <Circle cx={cx} cy={cy} r={10} fill={`${color}33`} stroke={color} strokeWidth={1.5} />
      ) : null}
      <Circle cx={cx} cy={cy} r={5} fill={color} stroke={colors.bg} strokeWidth={1.5} />
    </G>
  );
}

interface HotspotProps {
  pin: PinDefinition;
  x: number;
  y: number;
  active: boolean;
  onPress: (pin: PinDefinition) => void;
  /** Maximum hotspot size in px. Auto-shrunk if neighbouring pins are
   *  closer than this so two hotspots never overlap. */
  size?: number;
  /** Show the label tag above the hotspot at all times. */
  alwaysShowLabel?: boolean;
}

/**
 * Touch hotspot rendered above the SVG so that it stays tappable even when
 * the pin marker is small. Centered on (x,y) which is in screen pixels.
 *
 * `size` is treated as a *cap*. The caller passes in the distance to the
 * nearest neighbouring pin so the hotspot can shrink to avoid stealing
 * neighbour taps — fixes the "DC+ keeps registering as DC-" bug.
 */
export function PinHotspot({
  pin,
  x,
  y,
  active,
  onPress,
  size = 34,
  alwaysShowLabel,
}: HotspotProps) {
  const effective = Math.max(20, Math.min(40, size));
  const color = pinColor(pin.kind);
  // Decide which side of the pin the label sits on so it never overlaps
  // the next pin in line:
  //   left-edge pin  (pin.x ~ 0) → label on the LEFT, right-aligned
  //   right-edge pin (pin.x ~ 1) → label on the RIGHT, left-aligned
  //   top-edge pin   (pin.y ~ 0) → label ABOVE
  //   else                       → label BELOW
  // Pins are placed at 0..1 fractions of the node body in pinTemplates.ts,
  // so these thresholds catch every pin used in the catalog.
  const side: 'left' | 'right' | 'top' | 'bottom' =
    pin.x <= 0.2 ? 'left'
      : pin.x >= 0.8 ? 'right'
      : pin.y <= 0.2 ? 'top'
      : 'bottom';
  const LABEL_GAP = 4;
  const LABEL_WIDTH = 60; // wide enough for "BAT +", "OUT N", "GRID L"
  const LABEL_HEIGHT = 12;
  const labelStyle = (() => {
    switch (side) {
      case 'left':
        return {
          left: x - effective / 2 - LABEL_GAP - LABEL_WIDTH,
          top: y - LABEL_HEIGHT / 2,
          width: LABEL_WIDTH,
          textAlign: 'right' as const,
        };
      case 'right':
        return {
          left: x + effective / 2 + LABEL_GAP,
          top: y - LABEL_HEIGHT / 2,
          width: LABEL_WIDTH,
          textAlign: 'left' as const,
        };
      case 'top':
        return {
          left: x - LABEL_WIDTH / 2,
          top: y - effective / 2 - LABEL_GAP - LABEL_HEIGHT,
          width: LABEL_WIDTH,
          textAlign: 'center' as const,
        };
      case 'bottom':
        return {
          left: x - LABEL_WIDTH / 2,
          top: y + effective / 2 + LABEL_GAP,
          width: LABEL_WIDTH,
          textAlign: 'center' as const,
        };
    }
  })();

  return (
    <>
      <Pressable
        onPress={() => onPress(pin)}
        style={({ pressed }) => [
          styles.hotspot,
          {
            left: x - effective / 2,
            top: y - effective / 2,
            width: effective,
            height: effective,
            borderColor: color,
            borderWidth: active ? 2 : 1,
            backgroundColor: active ? `${color}33` : `${color}11`,
            opacity: pressed ? 0.6 : 1,
          },
        ]}
      />
      {(active || alwaysShowLabel) ? (
        <Text
          pointerEvents="none"
          numberOfLines={1}
          style={[styles.label, labelStyle, { color }]}
        >
          {pin.label}
        </Text>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  hotspot: {
    position: 'absolute',
    borderRadius: 999,
  },
  label: {
    position: 'absolute',
    fontSize: 9,
    fontWeight: '600',
    letterSpacing: 0.3,
    // No background — clean plain text so neighbouring labels can sit
    // close without visually overlapping.
  },
});

// Suppress unused imports the labels used to need.
void View;
void fontSize;
