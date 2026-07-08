import type { LaborRole, Money } from '@/types';

/**
 * Sample labor day-rates. Placeholder figures only — the user MUST review
 * them in the Cost Settings sheet before quoting.
 */
export interface LaborRateRow {
  role: LaborRole;
  label: string;
  defaultDailyRate: Money;
  defaultCrew: number;
  remarks?: string;
}

export const DEFAULT_LABOR_RATES: LaborRateRow[] = [
  { role: 'project_manager', label: 'Project Manager', defaultDailyRate: 3500, defaultCrew: 1 },
  { role: 'electrical_engineer', label: 'Electrical Engineer', defaultDailyRate: 3000, defaultCrew: 1 },
  { role: 'site_engineer', label: 'Site Engineer', defaultDailyRate: 2500, defaultCrew: 1 },
  { role: 'safety_officer', label: 'Safety Officer', defaultDailyRate: 2000, defaultCrew: 1 },
  { role: 'foreman', label: 'Foreman', defaultDailyRate: 1800, defaultCrew: 1 },
  { role: 'electrician', label: 'Electrician', defaultDailyRate: 1500, defaultCrew: 2 },
  { role: 'installer', label: 'Installer', defaultDailyRate: 1200, defaultCrew: 2 },
  { role: 'helper', label: 'Helper', defaultDailyRate: 800, defaultCrew: 2 },
  { role: 'testing_engineer', label: 'Testing & Commissioning Engineer', defaultDailyRate: 2800, defaultCrew: 1 },
  { role: 'drafter', label: 'CAD / Drafting Personnel', defaultDailyRate: 1500, defaultCrew: 1 },
  { role: 'admin', label: 'Admin / Documentation', defaultDailyRate: 1000, defaultCrew: 1 },
];

export function findLaborRate(role: LaborRole): LaborRateRow | undefined {
  return DEFAULT_LABOR_RATES.find((r) => r.role === role);
}
