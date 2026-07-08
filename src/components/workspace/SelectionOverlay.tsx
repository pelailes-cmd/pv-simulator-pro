import React from 'react';
import { Rect } from 'react-native-svg';
import { colors } from '@/theme';

interface Props {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function SelectionOverlay({ x, y, width, height }: Props) {
  return (
    <Rect
      x={x - 4}
      y={y - 4}
      width={width + 8}
      height={height + 8}
      rx={6}
      ry={6}
      stroke={colors.selection}
      strokeWidth={1.5}
      strokeDasharray="6,4"
      fill="none"
    />
  );
}
