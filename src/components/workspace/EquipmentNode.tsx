import React from 'react';
import { G, Rect, Text as SvgText } from 'react-native-svg';
import type { EquipmentInstance } from '@/types';
import { EquipmentSymbol } from './EquipmentSymbols';
import { PinSvg } from './Pin';
import { colors, fontSize as fs } from '@/theme';
import { getDefinition } from '@/data/equipmentLibrary';
import { nodeBox, pinPosition } from '@/utils/geometry';

export { nodeBox, pinPosition };

interface Props {
  instance: EquipmentInstance;
  selected?: boolean;
  showLabel?: boolean;
  activePinId?: string;
  hasError?: boolean;
  hasWarning?: boolean;
  /** Live drag offset (pixels) applied without mutating the store. */
  dragOffsetX?: number;
  dragOffsetY?: number;
}

function EquipmentNodeImpl({
  instance,
  selected,
  showLabel = true,
  activePinId,
  hasError,
  hasWarning,
  dragOffsetX = 0,
  dragOffsetY = 0,
}: Props) {
  const def = getDefinition(instance.definitionId);
  const { w, h } = nodeBox(instance);
  const fill = selected ? `${colors.selection}1A` : colors.bgElevated;
  const border = hasError
    ? colors.danger
    : hasWarning
    ? colors.warning
    : selected
    ? colors.selection
    : colors.borderStrong;
  const tx = instance.x + dragOffsetX;
  const ty = instance.y + dragOffsetY;

  return (
    <G transform={`translate(${tx}, ${ty})`}>
      <Rect x={0} y={0} width={w} height={h} rx={8} ry={8} fill={fill} stroke={border} strokeWidth={1.5} />
      <G transform={`translate(${w * 0.15}, ${h * 0.1})`}>
        <EquipmentSymbol
          width={w * 0.7}
          height={h * 0.7}
          category={instance.category}
          subtype={def?.subtype ?? 'standard'}
          selected={selected}
        />
      </G>
      {showLabel && (
        <SvgText
          x={w / 2}
          y={h + 12}
          fill={colors.text}
          fontSize={Math.max(9, fs.xs)}
          fontWeight="600"
          textAnchor="middle"
        >
          {instance.name}
        </SvgText>
      )}
      {instance.pins.map((p) => (
        <PinSvg
          key={p.id}
          cx={p.x * w}
          cy={p.y * h}
          pin={p}
          active={activePinId === p.id}
        />
      ))}
    </G>
  );
}

/**
 * Memoized so the canvas only re-renders nodes whose props actually changed.
 * On a 50-node project this prevents an O(n) SVG redraw on every selection
 * toggle, label-flag flip, or unrelated store update.
 */
export const EquipmentNode = React.memo(EquipmentNodeImpl);
