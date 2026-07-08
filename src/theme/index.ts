/**
 * Single source of truth for visual styling. Keeping a tiny token system
 * (colors, spacing, radii, type scale) avoids ad-hoc styling in components.
 */

export const colors = {
  bg: '#0B0F1A',
  bgElevated: '#121826',
  bgSurface: '#1A2233',
  bgSubtle: '#0F1422',
  border: '#26314A',
  borderStrong: '#374466',

  text: '#F5F7FB',
  textMuted: '#9AA4BC',
  textFaint: '#6B7591',

  accent: '#FFC857',
  accentDim: '#A8841F',
  primary: '#5BC0EB',
  primaryDim: '#2C7A93',

  success: '#3DDC97',
  warning: '#F4B452',
  danger: '#F25F5C',
  info: '#7B9CFF',

  // Pin / wire colors
  dcPositive: '#F25F5C',
  dcNegative: '#1F2A45',
  acLine: '#5BC0EB',
  acNeutral: '#9AA4BC',
  ground: '#3DDC97',
  data: '#B388FF',

  gridLine: '#1B2335',
  gridLineStrong: '#243049',
  selection: '#FFC857',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  xxxl: 36,
};

export const radii = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  pill: 999,
};

export const fontSize = {
  xs: 11,
  sm: 12,
  md: 14,
  lg: 16,
  xl: 20,
  xxl: 26,
  xxxl: 34,
};

export const fontWeight = {
  regular: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
};

export const shadow = {
  card: {
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
};
