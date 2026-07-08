import React from 'react';
import { Path } from 'react-native-svg';
import type { ConnectionType } from '@/types';
import { colors } from '@/theme';

interface Props {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  type: ConnectionType;
  selected?: boolean;
  warning?: boolean;
  error?: boolean;
}

/** Single-line-diagram-style elbow connection. Generates an L-shaped path
 *  with a midpoint that makes a 90° bend for clean orthogonal routing. */
function ConnectionLineImpl({
  fromX,
  fromY,
  toX,
  toY,
  type,
  selected,
  warning,
  error,
}: Props) {
  const mx = (fromX + toX) / 2;
  const d = `M ${fromX} ${fromY} L ${mx} ${fromY} L ${mx} ${toY} L ${toX} ${toY}`;
  const baseColor = colorForType(type);
  const stroke = error ? colors.danger : warning ? colors.warning : selected ? colors.selection : baseColor;
  const width = selected ? 3 : 2;
  return (
    <Path
      d={d}
      stroke={stroke}
      strokeWidth={width}
      fill="none"
      strokeLinejoin="round"
      strokeDasharray={type === 'DATA' ? '4,3' : undefined}
    />
  );
}

export const ConnectionLine = React.memo(ConnectionLineImpl);

export function colorForType(type: ConnectionType): string {
  switch (type) {
    case 'DC_POSITIVE':
      return colors.dcPositive;
    case 'DC_NEGATIVE':
      return colors.dcNegative;
    case 'AC_LINE':
    case 'AC_THREE_PHASE':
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
