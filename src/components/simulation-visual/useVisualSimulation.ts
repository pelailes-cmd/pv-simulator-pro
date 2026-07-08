import React from 'react';
import type {
  Project,
  SimulationAssumptions,
  SimulationSpeed,
  SimulationViewMode,
  VisualSimulationSnapshot,
  VisualSimulationState,
} from '@/types';
import { buildVisualSimulation } from '@/engine/visualSimulationEngine';

interface Inputs {
  project: Project;
  assumptions: SimulationAssumptions;
  defaultView?: SimulationViewMode;
}

interface Controller extends VisualSimulationState {
  snapshot: VisualSimulationSnapshot;
  setHour: (hour: number) => void;
  play: () => void;
  pause: () => void;
  resume: () => void;
  replay: () => void;
  stop: () => void;
  setSpeed: (s: SimulationSpeed) => void;
  toggleValues: () => void;
  toggleLosses: () => void;
  toggleFlow: () => void;
  toggleWarnings: () => void;
  toggleViewMode: () => void;
  setStage: (index: number) => void;
}

/**
 * Visual simulation playback controller.
 *
 * Owns:
 *   - the computed snapshot (lazily rebuilt when project/assumptions/hour
 *     change),
 *   - the playback state (current stage, speed, pause flag, …),
 *   - the per-stage timer that advances `currentStageIndex`.
 *
 * Animation of the lines themselves lives inside AnimatedFlowLine; this
 * hook just decides which connections are "active" at each tick.
 */
export function useVisualSimulation({ project, assumptions, defaultView = 'engineer' }: Inputs): Controller {
  // Local-only override for selected hour so the user can scrub time without
  // mutating the shared assumptions store.
  const [hour, setHour] = React.useState<number>(assumptions.selectedHour);
  const effectiveAssumptions = React.useMemo(
    () => ({ ...assumptions, selectedHour: hour }),
    [assumptions, hour],
  );

  const snapshot = React.useMemo<VisualSimulationSnapshot>(
    () => buildVisualSimulation({ project, assumptions: effectiveAssumptions }),
    [project, effectiveAssumptions],
  );

  const [isRunning, setIsRunning] = React.useState(false);
  const [isPaused, setIsPaused] = React.useState(false);
  const [currentStageIndex, setCurrentStageIndex] = React.useState(0);
  const [speed, setSpeed] = React.useState<SimulationSpeed>(1);
  const [showValues, setShowValues] = React.useState(true);
  const [showLosses, setShowLosses] = React.useState(true);
  const [showFlowAnimation, setShowFlowAnimation] = React.useState(true);
  const [showWarnings, setShowWarnings] = React.useState(true);
  const [viewMode, setViewMode] = React.useState<SimulationViewMode>(defaultView);

  // Stage timer
  React.useEffect(() => {
    if (!isRunning || isPaused) return;
    const stages = snapshot.stages;
    if (stages.length === 0) return;
    const stage = stages[currentStageIndex];
    if (!stage) return;
    if (currentStageIndex >= stages.length - 1) return; // hold on SUMMARY
    const duration = Math.max(400, stage.durationMs / speed);
    const t = setTimeout(() => {
      setCurrentStageIndex((i) => Math.min(i + 1, stages.length - 1));
    }, duration);
    return () => clearTimeout(t);
  }, [isRunning, isPaused, currentStageIndex, snapshot.stages, speed]);

  const currentStage = snapshot.stages[currentStageIndex];
  const activeConnectionIds = currentStage?.connectionIds ?? [];
  const activeNodeIds = currentStage?.nodeIds ?? [];
  const completedConnectionIds = React.useMemo(() => {
    const out = new Set<string>();
    for (let i = 0; i < currentStageIndex; i++) {
      for (const c of snapshot.stages[i]?.connectionIds ?? []) out.add(c);
    }
    return Array.from(out);
  }, [currentStageIndex, snapshot.stages]);

  return {
    snapshot,
    isRunning,
    isPaused,
    currentStageIndex,
    currentStageName: currentStage?.name ?? '',
    speed,
    activeConnectionIds,
    activeNodeIds,
    completedConnectionIds,
    warnings: snapshot.warnings,
    showValues,
    showLosses,
    showFlowAnimation,
    showWarnings,
    selectedTimeOfDay: hour,
    viewMode,

    setHour,
    play: () => {
      setCurrentStageIndex(0);
      setIsPaused(false);
      setIsRunning(true);
    },
    pause: () => setIsPaused(true),
    resume: () => setIsPaused(false),
    replay: () => {
      setCurrentStageIndex(0);
      setIsPaused(false);
      setIsRunning(true);
    },
    stop: () => {
      setIsRunning(false);
      setIsPaused(false);
      setCurrentStageIndex(0);
    },
    setSpeed,
    toggleValues: () => setShowValues((v) => !v),
    toggleLosses: () => setShowLosses((v) => !v),
    toggleFlow: () => setShowFlowAnimation((v) => !v),
    toggleWarnings: () => setShowWarnings((v) => !v),
    toggleViewMode: () => setViewMode((v) => (v === 'engineer' ? 'customer' : 'engineer')),
    setStage: setCurrentStageIndex,
  };
}
