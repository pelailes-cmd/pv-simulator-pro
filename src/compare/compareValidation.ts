import type {
  CompareAssumptions,
  CompareInput,
  CompareWarning,
  PVCompareSource,
  Project,
  ValidationError,
} from '@/types';
import { hasBlockingErrors, validateProject } from '@/engine/validationEngine';

export interface CompareReadyResult {
  ready: boolean;
  blockingMessage?: string;
  simulationErrors: ValidationError[];
}

/**
 * Guard rail for the Compare feature. The customer-facing screen shouldn't
 * open until the underlying PV project passes validation, otherwise the
 * savings numbers are meaningless.
 */
export function isCompareReady(project: Project | undefined): CompareReadyResult {
  if (!project) {
    return { ready: false, blockingMessage: 'Open a project first.', simulationErrors: [] };
  }
  if (project.nodes.length === 0) {
    return {
      ready: false,
      blockingMessage: 'Please run a valid PV system simulation first before comparing with grid consumption.',
      simulationErrors: [],
    };
  }
  const issues = validateProject(project);
  if (hasBlockingErrors(issues)) {
    return {
      ready: false,
      blockingMessage: 'Please run a valid PV system simulation first before comparing with grid consumption.',
      simulationErrors: issues.filter((i) => i.severity === 'error'),
    };
  }
  return { ready: true, simulationErrors: [] };
}

/**
 * Pre-flight warnings shown as info/warning banners on the Results screen.
 * These do not block generation; they just make the assumptions visible so
 * the estimate stays transparent for the customer.
 */
export function buildInputWarnings(
  input: CompareInput,
  pv: PVCompareSource,
  assumptions: CompareAssumptions,
): CompareWarning[] {
  const out: CompareWarning[] = [];

  if (!input.monthlyKWh && !input.monthlyBill) {
    out.push({
      code: 'MISSING_USAGE',
      severity: 'warning',
      message: 'Enter either a monthly bill or a monthly kWh so the comparison uses real numbers.',
    });
  }
  if (input.electricityRate <= 0 && !input.monthlyBill) {
    out.push({
      code: 'MISSING_RATE',
      severity: 'warning',
      message: 'Electricity rate is 0. Enter your utility rate for accurate savings.',
    });
  }
  if (input.electricityRate <= 0 && input.monthlyBill && input.monthlyKWh) {
    out.push({
      code: 'RATE_DERIVED',
      severity: 'info',
      message: 'Electricity rate was derived from your bill and kWh — verify with your latest utility invoice.',
    });
  }
  if (input.monthlyBill && !input.monthlyKWh) {
    out.push({
      code: 'KWH_DERIVED',
      severity: 'info',
      message: 'Monthly kWh was estimated from your bill only — real usage may differ.',
    });
  }
  if (assumptions.systemCost <= 0) {
    out.push({
      code: 'NO_SYSTEM_COST',
      severity: 'warning',
      message: 'No system cost provided. Payback and ROI will be blank until you set a cost.',
    });
  }
  if (input.exportAllowed && input.exportRate <= 0) {
    out.push({
      code: 'NO_EXPORT_RATE',
      severity: 'info',
      message: 'Export is allowed but the export credit rate is 0. Any exported kWh will not add to savings.',
    });
  }
  if (pv.simulatedMonthlyPVKWh <= 0 && pv.simulatedAnnualPVKWh <= 0 && pv.simulatedDailyPVKWh <= 0) {
    out.push({
      code: 'ESTIMATED_PV',
      severity: 'info',
      message: 'PV energy is estimated from system size × peak sun hours — verify with real simulation.',
    });
  }
  out.push({
    code: 'ESTIMATE_ONLY',
    severity: 'info',
    message:
      'These figures are marketing estimates. Actual savings depend on usage, weather, tariff changes, and installation quality.',
  });
  return out;
}
