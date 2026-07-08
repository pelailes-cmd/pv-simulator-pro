import type { SimulationAssumptions } from '@/types';

export const DEFAULT_IRRADIANCE: Record<number, number> = {
  6: 0.15,
  8: 0.45,
  10: 0.75,
  12: 1.0,
  14: 0.85,
  16: 0.45,
  18: 0.1,
};

export const DEFAULT_ASSUMPTIONS: SimulationAssumptions = {
  irradianceByHour: { ...DEFAULT_IRRADIANCE },
  selectedHour: 12,
  systemEfficiency: 0.85,
  temperatureLoss: 0.05,
  soilingLoss: 0.03,
  cableLoss: 0.02,
  derating: 0.05,
  ambientTempC: 30,
};

export const SUPPORTED_HOURS = [6, 8, 10, 12, 14, 16, 18] as const;
