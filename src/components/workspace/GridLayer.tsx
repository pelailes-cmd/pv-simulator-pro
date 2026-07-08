import React from 'react';
import { Line, Rect } from 'react-native-svg';
import { GRID_SIZE } from '@/utils/grid';
import { colors } from '@/theme';

interface Props {
  width: number;
  height: number;
  visible: boolean;
}

/**
 * Two-tier grid: light minor lines every GRID_SIZE, a bolder major line every
 * 5 cells. Rendered as a flat list of <Line>s so it stays Expo Go friendly.
 */
export function GridLayer({ width, height, visible }: Props) {
  if (!visible) return null;
  const lines: React.ReactElement[] = [];
  const minor = GRID_SIZE;
  const major = GRID_SIZE * 5;
  for (let x = 0; x <= width; x += minor) {
    const isMajor = x % major === 0;
    lines.push(
      <Line
        key={`v${x}`}
        x1={x}
        y1={0}
        x2={x}
        y2={height}
        stroke={isMajor ? colors.gridLineStrong : colors.gridLine}
        strokeWidth={isMajor ? 1 : 0.5}
      />,
    );
  }
  for (let y = 0; y <= height; y += minor) {
    const isMajor = y % major === 0;
    lines.push(
      <Line
        key={`h${y}`}
        x1={0}
        y1={y}
        x2={width}
        y2={y}
        stroke={isMajor ? colors.gridLineStrong : colors.gridLine}
        strokeWidth={isMajor ? 1 : 0.5}
      />,
    );
  }
  return (
    <>
      <Rect x={0} y={0} width={width} height={height} fill={colors.bg} />
      {lines}
    </>
  );
}
