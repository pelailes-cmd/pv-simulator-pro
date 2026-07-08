export function clamp(value: number, min: number, max: number): number {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

export function round(value: number, decimals = 2): number {
  const f = Math.pow(10, decimals);
  return Math.round(value * f) / f;
}

export function safeDiv(numerator: number, denominator: number): number {
  if (!denominator || !Number.isFinite(denominator)) return 0;
  return numerator / denominator;
}

export function formatW(value: number): string {
  if (value >= 1000) return `${round(value / 1000, 2)} kW`;
  return `${round(value, 1)} W`;
}

export function formatWh(value: number): string {
  if (value >= 1000) return `${round(value / 1000, 2)} kWh`;
  return `${round(value, 0)} Wh`;
}

export function formatA(value: number): string {
  return `${round(value, 2)} A`;
}

export function formatV(value: number): string {
  return `${round(value, 1)} V`;
}

export function formatHours(value: number): string {
  if (!Number.isFinite(value)) return '—';
  if (value >= 1) return `${round(value, 1)} h`;
  return `${round(value * 60, 0)} min`;
}
