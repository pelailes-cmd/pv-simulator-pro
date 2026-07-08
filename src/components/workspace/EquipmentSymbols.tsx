import React from 'react';
import Svg, {
  Circle,
  G,
  Line,
  Path,
  Polygon,
  Polyline,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import type { EquipmentCategory } from '@/types';
import { colors } from '@/theme';

interface SymbolProps {
  width: number;
  height: number;
  category: EquipmentCategory;
  subtype: string;
  selected?: boolean;
}

/**
 * Vector symbol library. Each symbol renders inside a viewBox of 100×100 and
 * gets scaled to the node's pixel box by the caller, so the same artwork
 * works for any node size.
 */
export function EquipmentSymbol({
  width,
  height,
  category,
  subtype,
  selected,
}: SymbolProps) {
  const stroke = selected ? colors.selection : colors.text;
  return (
    <Svg width={width} height={height} viewBox="0 0 100 100">
      <SymbolBody category={category} subtype={subtype} stroke={stroke} />
    </Svg>
  );
}

interface BodyProps {
  category: EquipmentCategory;
  subtype: string;
  stroke: string;
}

function SymbolBody({ category, subtype, stroke }: BodyProps) {
  switch (category) {
    case 'pv_module':
      return <PvSymbol stroke={stroke} subtype={subtype} />;
    case 'inverter':
      return <InverterSymbol stroke={stroke} subtype={subtype} />;
    case 'charge_controller':
      return <ChargeControllerSymbol stroke={stroke} subtype={subtype} />;
    case 'battery':
      return <BatterySymbol stroke={stroke} />;
    case 'protection':
      return <ProtectionSymbol stroke={stroke} subtype={subtype} />;
    case 'load':
      return <LoadSymbol stroke={stroke} subtype={subtype} />;
    case 'grid':
      return <GridSymbol stroke={stroke} />;
    case 'generator':
      return <GeneratorSymbol stroke={stroke} />;
    case 'meter':
      return <MeterSymbol stroke={stroke} />;
    case 'combiner':
      return <CombinerSymbol stroke={stroke} />;
    case 'distribution':
      return <DistributionSymbol stroke={stroke} />;
    default:
      return <Rect x={10} y={10} width={80} height={80} stroke={stroke} fill="none" strokeWidth={2} />;
  }
}

// ----- individual symbols ---------------------------------------------------

function PvSymbol({ stroke, subtype }: { stroke: string; subtype: string }) {
  const tint =
    subtype === 'bifacial' ? '#3DDC97' :
    subtype === 'thin_film' ? '#7B9CFF' :
    subtype === 'poly' ? '#5BC0EB' :
    '#FFC857';
  return (
    <G>
      <Rect x={10} y={20} width={80} height={60} rx={4} ry={4} fill={`${tint}22`} stroke={stroke} strokeWidth={2} />
      {Array.from({ length: 4 }).map((_, i) => (
        <Line key={`v${i}`} x1={10 + ((i + 1) * 80) / 5} y1={20} x2={10 + ((i + 1) * 80) / 5} y2={80} stroke={stroke} strokeWidth={1} />
      ))}
      {Array.from({ length: 3 }).map((_, i) => (
        <Line key={`h${i}`} x1={10} y1={20 + ((i + 1) * 60) / 4} x2={90} y2={20 + ((i + 1) * 60) / 4} stroke={stroke} strokeWidth={1} />
      ))}
      <SvgText x={50} y={92} fill={stroke} fontSize={10} textAnchor="middle">PV</SvgText>
    </G>
  );
}

function InverterSymbol({ stroke, subtype }: { stroke: string; subtype: string }) {
  const label =
    subtype === 'hybrid' ? 'HYB' :
    subtype === 'grid_tie' ? 'GTI' :
    subtype === 'off_grid' ? 'OG' :
    subtype === 'ups' ? 'UPS' :
    subtype === 'direct' ? 'INV' :
    'INV';
  return (
    <G>
      <Rect x={12} y={12} width={76} height={76} rx={6} fill="none" stroke={stroke} strokeWidth={2} />
      {/* DC sine-flat */}
      <Line x1={22} y1={50} x2={42} y2={50} stroke={stroke} strokeWidth={2} />
      {/* AC sine */}
      <Path d="M 58 50 Q 66 38 74 50 T 90 50" fill="none" stroke={stroke} strokeWidth={2} />
      {/* Divider */}
      <Line x1={50} y1={20} x2={50} y2={80} stroke={stroke} strokeWidth={1} strokeDasharray="3,3" />
      <SvgText x={50} y={28} fill={stroke} fontSize={10} textAnchor="middle">{label}</SvgText>
    </G>
  );
}

function ChargeControllerSymbol({ stroke, subtype }: { stroke: string; subtype: string }) {
  return (
    <G>
      <Rect x={14} y={14} width={72} height={72} rx={6} fill="none" stroke={stroke} strokeWidth={2} />
      <Polyline points="22,68 36,42 50,58 64,30 78,46" fill="none" stroke={stroke} strokeWidth={2} />
      <SvgText x={50} y={84} fill={stroke} fontSize={10} textAnchor="middle">{subtype.toUpperCase()}</SvgText>
    </G>
  );
}

function BatterySymbol({ stroke }: { stroke: string }) {
  return (
    <G>
      <Rect x={16} y={28} width={64} height={48} rx={6} fill="none" stroke={stroke} strokeWidth={2} />
      <Rect x={28} y={22} width={12} height={8} fill={stroke} />
      <Rect x={60} y={22} width={12} height={8} fill={stroke} />
      <Line x1={26} y1={52} x2={36} y2={52} stroke={stroke} strokeWidth={2} />
      <Line x1={31} y1={47} x2={31} y2={57} stroke={stroke} strokeWidth={2} />
      <Line x1={62} y1={52} x2={72} y2={52} stroke={stroke} strokeWidth={2} />
      <SvgText x={50} y={88} fill={stroke} fontSize={10} textAnchor="middle">BAT</SvgText>
    </G>
  );
}

function ProtectionSymbol({ stroke, subtype }: { stroke: string; subtype: string }) {
  switch (subtype) {
    case 'dc_breaker':
    case 'ac_breaker':
    case 'mcb':
    case 'mccb':
    case 'rcd':
      return (
        <G>
          <Rect x={18} y={18} width={64} height={64} rx={4} fill="none" stroke={stroke} strokeWidth={2} />
          <Line x1={28} y1={70} x2={48} y2={32} stroke={stroke} strokeWidth={2} />
          <Circle cx={28} cy={70} r={3} fill={stroke} />
          <Circle cx={72} cy={32} r={3} fill={stroke} />
          <SvgText x={50} y={92} fill={stroke} fontSize={9} textAnchor="middle">{subtype.toUpperCase()}</SvgText>
        </G>
      );
    case 'dc_fuse':
    case 'ac_fuse':
      return (
        <G>
          <Rect x={20} y={40} width={60} height={20} rx={10} fill="none" stroke={stroke} strokeWidth={2} />
          <Line x1={10} y1={50} x2={20} y2={50} stroke={stroke} strokeWidth={2} />
          <Line x1={80} y1={50} x2={90} y2={50} stroke={stroke} strokeWidth={2} />
          <SvgText x={50} y={80} fill={stroke} fontSize={10} textAnchor="middle">FUSE</SvgText>
        </G>
      );
    case 'spd':
      return (
        <G>
          <Polygon points="50,16 80,80 20,80" fill="none" stroke={stroke} strokeWidth={2} />
          <Line x1={50} y1={32} x2={50} y2={64} stroke={stroke} strokeWidth={2} />
          <SvgText x={50} y={92} fill={stroke} fontSize={10} textAnchor="middle">SPD</SvgText>
        </G>
      );
    case 'isolator':
      return (
        <G>
          <Rect x={18} y={18} width={64} height={64} rx={6} fill="none" stroke={stroke} strokeWidth={2} />
          <Line x1={28} y1={50} x2={72} y2={50} stroke={stroke} strokeWidth={2} />
          <Line x1={50} y1={50} x2={60} y2={38} stroke={stroke} strokeWidth={2} />
          <Circle cx={28} cy={50} r={3} fill={stroke} />
          <Circle cx={72} cy={50} r={3} fill={stroke} />
          <SvgText x={50} y={84} fill={stroke} fontSize={9} textAnchor="middle">ISO</SvgText>
        </G>
      );
    case 'ground':
      return (
        <G>
          <Line x1={50} y1={20} x2={50} y2={50} stroke={stroke} strokeWidth={2} />
          <Line x1={26} y1={56} x2={74} y2={56} stroke={stroke} strokeWidth={3} />
          <Line x1={34} y1={66} x2={66} y2={66} stroke={stroke} strokeWidth={2} />
          <Line x1={42} y1={76} x2={58} y2={76} stroke={stroke} strokeWidth={2} />
          <SvgText x={50} y={92} fill={stroke} fontSize={9} textAnchor="middle">GND</SvgText>
        </G>
      );
    default:
      return <Rect x={18} y={18} width={64} height={64} rx={4} fill="none" stroke={stroke} strokeWidth={2} />;
  }
}

function LoadSymbol({ stroke, subtype }: { stroke: string; subtype: string }) {
  const label = subtype === 'dc' ? 'DC LOAD' : subtype === 'ac_three' ? '3Ø LOAD' : 'AC LOAD';
  return (
    <G>
      <Circle cx={50} cy={50} r={28} fill="none" stroke={stroke} strokeWidth={2} />
      <Line x1={36} y1={36} x2={64} y2={64} stroke={stroke} strokeWidth={2} />
      <Line x1={64} y1={36} x2={36} y2={64} stroke={stroke} strokeWidth={2} />
      <SvgText x={50} y={92} fill={stroke} fontSize={9} textAnchor="middle">{label}</SvgText>
    </G>
  );
}

function GridSymbol({ stroke }: { stroke: string }) {
  return (
    <G>
      <Line x1={20} y1={70} x2={50} y2={20} stroke={stroke} strokeWidth={2} />
      <Line x1={80} y1={70} x2={50} y2={20} stroke={stroke} strokeWidth={2} />
      <Line x1={20} y1={70} x2={80} y2={70} stroke={stroke} strokeWidth={2} />
      <Line x1={30} y1={70} x2={40} y2={56} stroke={stroke} strokeWidth={1} />
      <Line x1={70} y1={70} x2={60} y2={56} stroke={stroke} strokeWidth={1} />
      <SvgText x={50} y={90} fill={stroke} fontSize={10} textAnchor="middle">GRID</SvgText>
    </G>
  );
}

function GeneratorSymbol({ stroke }: { stroke: string }) {
  return (
    <G>
      <Circle cx={50} cy={50} r={30} fill="none" stroke={stroke} strokeWidth={2} />
      <SvgText x={50} y={56} fill={stroke} fontSize={20} fontWeight="bold" textAnchor="middle">G</SvgText>
      <SvgText x={50} y={92} fill={stroke} fontSize={9} textAnchor="middle">GEN</SvgText>
    </G>
  );
}

function MeterSymbol({ stroke }: { stroke: string }) {
  return (
    <G>
      <Rect x={18} y={18} width={64} height={64} rx={6} fill="none" stroke={stroke} strokeWidth={2} />
      <Circle cx={50} cy={48} r={18} fill="none" stroke={stroke} strokeWidth={2} />
      <Line x1={50} y1={48} x2={62} y2={36} stroke={stroke} strokeWidth={2} />
      <SvgText x={50} y={78} fill={stroke} fontSize={9} textAnchor="middle">kWh</SvgText>
    </G>
  );
}

function CombinerSymbol({ stroke }: { stroke: string }) {
  return (
    <G>
      <Rect x={18} y={18} width={64} height={64} rx={4} fill="none" stroke={stroke} strokeWidth={2} />
      <Line x1={26} y1={30} x2={50} y2={50} stroke={stroke} strokeWidth={1.5} />
      <Line x1={26} y1={50} x2={50} y2={50} stroke={stroke} strokeWidth={1.5} />
      <Line x1={26} y1={70} x2={50} y2={50} stroke={stroke} strokeWidth={1.5} />
      <Line x1={50} y1={50} x2={74} y2={50} stroke={stroke} strokeWidth={2} />
      <SvgText x={50} y={88} fill={stroke} fontSize={9} textAnchor="middle">COMB</SvgText>
    </G>
  );
}

function DistributionSymbol({ stroke }: { stroke: string }) {
  return (
    <G>
      <Rect x={20} y={18} width={60} height={64} rx={4} fill="none" stroke={stroke} strokeWidth={2} />
      <Line x1={30} y1={32} x2={70} y2={32} stroke={stroke} strokeWidth={1.5} />
      <Line x1={30} y1={46} x2={70} y2={46} stroke={stroke} strokeWidth={1.5} />
      <Line x1={30} y1={60} x2={70} y2={60} stroke={stroke} strokeWidth={1.5} />
      <Line x1={30} y1={74} x2={70} y2={74} stroke={stroke} strokeWidth={1.5} />
      <SvgText x={50} y={92} fill={stroke} fontSize={9} textAnchor="middle">DP</SvgText>
    </G>
  );
}
