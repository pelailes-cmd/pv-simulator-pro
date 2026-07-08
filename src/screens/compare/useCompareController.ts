import React from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import type {
  CompareAssumptions,
  CompareInput,
  CompareResult,
  Project,
} from '@/types';
import { useProjectStore } from '@/store/projectStore';
import { useCompareStore } from '@/store/compareStore';
import { useEstimateStore } from '@/store/estimateStore';
import { isCompareReady } from '@/compare/compareValidation';

/**
 * Controller for the Compare screens. Owns the react/router glue so the
 * screens themselves stay JSX-only.
 */
export function useCompareController(projectId: string) {
  const router = useRouter();
  const project = useProjectStore((s) => s.projects[projectId]);
  const slot = useCompareStore((s) => s.byProject[projectId]);
  const getOrInit = useCompareStore((s) => s.getOrInit);
  const updateInput = useCompareStore((s) => s.updateInput);
  const updateAssumptions = useCompareStore((s) => s.updateAssumptions);
  const resetAssumptions = useCompareStore((s) => s.resetAssumptions);
  const generate = useCompareStore((s) => s.generate);
  const estimateSlot = useEstimateStore((s) => s.byProject[projectId]);

  React.useEffect(() => {
    if (project && !slot) getOrInit(projectId);
  }, [project, projectId, slot, getOrInit]);

  const readiness = React.useMemo(() => isCompareReady(project), [project]);

  const input: CompareInput | null = slot?.input ?? null;
  const assumptions: CompareAssumptions | null = slot?.assumptions ?? null;
  const result: CompareResult | null = slot?.lastResult ?? null;

  const estimateGrandTotal = React.useMemo(() => {
    if (!estimateSlot?.activeRevisionId) return undefined;
    return estimateSlot.revisions.find((r) => r.id === estimateSlot.activeRevisionId)?.summary.grandTotal;
  }, [estimateSlot]);

  const generateAndGo = (dest: 'results' | 'charts' | 'presentation') => {
    if (!project) return;
    if (!readiness.ready) {
      Alert.alert('Simulation required', readiness.blockingMessage ?? '');
      return;
    }
    generate(project);
    router.push(`/compare/${projectId}/${dest}` as never);
  };

  return {
    project,
    input,
    assumptions,
    result,
    readiness,
    estimateGrandTotal,
    updateInput: (patch: Partial<CompareInput>) => updateInput(projectId, patch),
    updateAssumptions: (patch: Partial<CompareAssumptions>) => updateAssumptions(projectId, patch),
    resetAssumptions: () => resetAssumptions(projectId),
    generate: (project: Project) => generate(project),

    goToSetup: () => router.push(`/compare/${projectId}/setup` as never),
    goToResults: () => generateAndGo('results'),
    goToCharts: () => generateAndGo('charts'),
    goToPresentation: () => generateAndGo('presentation'),
    goToSettings: () => router.push(`/compare/${projectId}/settings` as never),
  };
}
