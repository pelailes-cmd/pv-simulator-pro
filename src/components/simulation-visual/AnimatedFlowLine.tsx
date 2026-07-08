import React from 'react';
import { Animated, Easing } from 'react-native';
import { Path } from 'react-native-svg';
import type { ConnectionSimulationValue, FlowDirection, PowerType } from '@/types';
import { colors } from '@/theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);

interface Props {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  value?: ConnectionSimulationValue;
  active: boolean;
  speed: number; // 0.5 / 1 / 2
  /** Master toggle for the moving dashes — when false, only the base line is drawn. */
  flowAnimation: boolean;
}

/**
 * Visualises one connection during the simulation. Two layers:
 *   - a static "base" path drawn with a thicker, dim stroke
 *   - a moving "pulse" path on top, animating its strokeDashoffset
 *
 * `strokeDashoffset` is animatable from RN's plain Animated API with the
 * react-native-svg `createAnimatedComponent` wrapper, no worklets needed —
 * good for Expo Go.
 *
 * When `active` is false the pulse stops and the line dims. When the
 * connection isn't on a power path (status: idle) only the dim base is
 * drawn.
 */
function AnimatedFlowLineImpl({
  fromX,
  fromY,
  toX,
  toY,
  value,
  active,
  speed,
  flowAnimation,
}: Props) {
  const offset = React.useRef(new Animated.Value(0)).current;
  const direction = value?.direction ?? 'forward';
  const status = value?.status ?? 'idle';
  const powerType = value?.powerType ?? 'AC';

  const baseColor = colorForFlow(powerType, status);
  const pulseColor = pulseColorFor(powerType, status);
  const reversed = direction === 'reverse';

  React.useEffect(() => {
    offset.stopAnimation();
    // Ground never carries a "flowing" pulse — it's a reference potential,
    // not a power carrier. Skip animation, leave the base dashed line only.
    if (!active || !flowAnimation || status === 'idle' || powerType === 'GROUND') return;
    const baseDuration = 900 / speed;
    // Any wire *actually carrying AC* alternates — that includes lines
    // classified as AC, GRID, and the AC side of hybrid inverter/UPS
    // (identifiable by their AC_LINE / AC_NEUTRAL / AC_THREE_PHASE
    // connectionType). Only DC-carriers (DC + / DC - / battery DC) pulse
    // one-way.
    const isAcCarrier =
      powerType === 'AC' ||
      powerType === 'GRID' ||
      value?.connectionType === 'AC_LINE' ||
      value?.connectionType === 'AC_NEUTRAL' ||
      value?.connectionType === 'AC_THREE_PHASE';
    if (isAcCarrier) {
      offset.setValue(0);
      const seq = Animated.loop(
        Animated.sequence([
          Animated.timing(offset, {
            toValue: -24,
            duration: baseDuration / 2,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: false,
          }),
          Animated.timing(offset, {
            toValue: 24,
            duration: baseDuration / 2,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: false,
          }),
          Animated.timing(offset, {
            toValue: 0,
            duration: baseDuration / 2,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: false,
          }),
        ]),
      );
      seq.start();
      return () => seq.stop();
    }
    const sequence = Animated.loop(
      Animated.timing(offset, {
        toValue: reversed ? 24 : -24,
        duration: baseDuration,
        easing: Easing.linear,
        useNativeDriver: false,
      }),
    );
    sequence.start();
    return () => sequence.stop();
  }, [active, flowAnimation, status, speed, reversed, offset, powerType, value?.connectionType]);

  const d = makePath(fromX, fromY, toX, toY);

  // Ground line: always drawn dashed and dim, no pulse.
  if (powerType === 'GROUND') {
    return (
      <Path
        d={d}
        stroke={baseColor}
        strokeWidth={1.5}
        fill="none"
        strokeOpacity={0.5}
        strokeLinejoin="round"
        strokeDasharray="4,4"
      />
    );
  }

  if (status === 'idle' || !active) {
    return (
      <Path
        d={d}
        stroke={baseColor}
        strokeWidth={1.5}
        fill="none"
        strokeOpacity={0.45}
        strokeLinejoin="round"
      />
    );
  }

  return (
    <>
      <Path
        d={d}
        stroke={baseColor}
        strokeWidth={3}
        fill="none"
        strokeOpacity={0.35}
        strokeLinejoin="round"
      />
      <AnimatedPath
        d={d}
        stroke={pulseColor}
        strokeWidth={3}
        fill="none"
        strokeLinejoin="round"
        strokeDasharray="8,16"
        strokeDashoffset={offset as unknown as number}
      />
    </>
  );
}

export const AnimatedFlowLine = React.memo(AnimatedFlowLineImpl);

function makePath(fromX: number, fromY: number, toX: number, toY: number): string {
  const mx = (fromX + toX) / 2;
  return `M ${fromX} ${fromY} L ${mx} ${fromY} L ${mx} ${toY} L ${toX} ${toY}`;
}

function colorForFlow(power: PowerType, status: import('@/types').FlowStatus): string {
  if (status === 'overload') return colors.danger;
  if (status === 'warning') return colors.warning;
  switch (power) {
    case 'DC':
      return colors.dcPositive;
    case 'AC':
      return colors.acLine;
    case 'BATTERY':
      return colors.accent;
    case 'GRID':
      return colors.primary;
    case 'GROUND':
      return colors.ground;
  }
}

function pulseColorFor(power: PowerType, status: import('@/types').FlowStatus): string {
  if (status === 'overload') return colors.danger;
  if (status === 'warning') return colors.warning;
  switch (power) {
    case 'DC':
      return '#FFD8B5';
    case 'AC':
      return '#BFE6FF';
    case 'BATTERY':
      return '#FFE9A8';
    case 'GRID':
      return '#C9DDFF';
    case 'GROUND':
      return '#C7F4DC';
  }
}

// Kept for callers that want a non-animated direction indicator.
export type { FlowDirection };
