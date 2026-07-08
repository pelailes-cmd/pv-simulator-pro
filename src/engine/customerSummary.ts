import type { Project, SimulationResult } from '@/types';
import { round } from '@/utils/math';

/**
 * Build a human-readable, customer-friendly explanation of the result.
 * Lives outside the engine on purpose — it's presentation, not calculation,
 * and we don't want copy changes to invalidate engine tests.
 */
export function buildCustomerSummary(
  project: Project,
  result: Omit<SimulationResult, 'customerSummary'>,
): string {
  if (!result.ok) {
    return 'Design has unresolved errors. Please fix them before presenting the system to a customer.';
  }
  const out: string[] = [];
  switch (project.systemType) {
    case 'grid_tie':
      out.push('A grid-tied solar system that offsets your electric bill during the day.');
      break;
    case 'hybrid':
      out.push('A hybrid solar system that runs on solar, recharges a battery, and stays connected to the grid for backup.');
      break;
    case 'off_grid':
      out.push('A fully off-grid solar system that runs without any utility connection.');
      break;
    case 'pv_ups':
      out.push('A solar-assisted UPS that protects critical loads from outages.');
      break;
    case 'pv_battery':
      out.push('A battery-backed solar system with both DC and AC loads.');
      break;
    case 'custom':
      out.push('A custom solar system tailored to this site.');
      break;
  }

  out.push(`Total PV capacity: ${round(result.pv.totalPvW / 1000, 2)} kW.`);
  out.push(`Estimated peak usable output: ${round(result.netUsableOutputW, 0)} W at solar noon.`);
  if (result.battery) {
    out.push(
      `Battery bank: ${round(result.battery.bankCapacityWh / 1000, 2)} kWh (~${round(result.battery.usableWh / 1000, 2)} kWh usable). Estimated backup: ${result.battery.estimatedBackupHours} h.`,
    );
  }
  out.push('Assumptions: clear-sky irradiance profile and the loss factors set in the Assumptions panel.');
  return out.join(' ');
}
