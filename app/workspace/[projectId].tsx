import React from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { ActionBar } from '@/components/workspace/ActionBar';
import { WorkspaceCanvas } from '@/components/workspace/WorkspaceCanvas';
import { useWorkspaceController } from '@/screens/workspace/useWorkspaceController';
import { WorkspaceSheets, systemTypeLabel } from '@/screens/workspace/WorkspaceSheets';
import { useEstimateStore } from '@/store/estimateStore';
import { useProjectStore } from '@/store/projectStore';
import { hasBlockingErrors } from '@/engine/validationEngine';
import { useVisualSimulation } from '@/components/simulation-visual/useVisualSimulation';
import { VisualSimulationOverlay } from '@/components/simulation-visual/VisualSimulationOverlay';
import { SimulationControlBar } from '@/components/simulation-visual/SimulationControlBar';
import { colors, fontSize, fontWeight, radii, spacing } from '@/theme';

const WORKSPACE_WIDTH = 1400;
const WORKSPACE_HEIGHT = 1000;

export default function WorkspaceScreen() {
  const router = useRouter();
  const { projectId } = useLocalSearchParams<{ projectId: string }>();
  const insets = useSafeAreaInsets();
  const ctrl = useWorkspaceController(projectId!);
  const assumptions = useProjectStore((s) => s.assumptions);
  const setAssumptions = useProjectStore((s) => s.setAssumptions);

  // Visual simulation is an overlay mode on top of the same project. When
  // active, the edit canvas hides and the animated overlay takes the canvas
  // area; the action bar is replaced by the simulation control bar.
  const [visualMode, setVisualMode] = React.useState(false);
  const vis = useVisualSimulation({
    project: ctrl?.project ?? blankProject(),
    assumptions,
  });

  if (!ctrl) {
    return (
      <View style={styles.notFound}>
        <Text style={styles.notFoundText}>Project not found.</Text>
        <Button label="Back" onPress={() => router.push('/')} />
      </View>
    );
  }

  const onRunSimulation = () => {
    if (hasBlockingErrors(ctrl.validationIssues)) {
      ctrl.openSheet('validation');
      Alert.alert('Validation failed', 'Please fix the highlighted errors before running the simulation.');
      return;
    }
    setVisualMode(true);
    // Defer playback start so the overlay mounts first.
    setTimeout(() => vis.play(), 50);
  };

  const exitVisualMode = () => {
    vis.stop();
    setVisualMode(false);
  };

  const actions = [
    { key: 'add', label: 'Add', onPress: () => ctrl.openSheet('palette') },
    {
      key: 'connect',
      label: ctrl.connectMode ? 'Done' : 'Connect',
      active: ctrl.connectMode,
      onPress: () => ctrl.setConnectMode(!ctrl.connectMode),
    },
    {
      key: 'params',
      label: 'Parameters',
      onPress: () => {
        if (!ctrl.selectedNodeId) {
          Alert.alert('Select equipment first', 'Tap a component on the workspace, then open Parameters.');
          return;
        }
        ctrl.openSheet('editor');
      },
    },
    {
      key: 'validate',
      label: 'Validate',
      onPress: () => ctrl.openSheet('validation'),
      badge: ctrl.validationIssues.length || undefined,
    },
    {
      key: 'assumptions',
      label: 'Assumptions',
      onPress: () => ctrl.openSheet('assumptions'),
    },
    { key: 'run', label: 'Run', highlight: true, onPress: onRunSimulation },
    {
      key: 'estimate',
      label: 'Estimate',
      onPress: () => {
        const slot = useEstimateStore.getState().byProject[ctrl.project.id];
        if (!slot?.activeRevisionId) {
          useEstimateStore.getState().generateEstimate(ctrl.project, 'Draft');
        }
        router.push(`/estimate/${ctrl.project.id}`);
      },
    },
    { key: 'compare', label: 'Compare', onPress: () => router.push(`/compare/${ctrl.project.id}` as never) },
    { key: 'present', label: 'Present', onPress: ctrl.present },
  ];

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: visualMode ? `${ctrl.project.name} — Live` : ctrl.project.name,
          headerRight: () =>
            visualMode ? (
              <Pressable hitSlop={8} onPress={exitVisualMode}>
                <Text style={styles.headerAction}>Exit sim</Text>
              </Pressable>
            ) : (
              <View style={{ flexDirection: 'row', gap: 12, marginRight: 8 }}>
                <Pressable hitSlop={8} onPress={() => router.push(`/compare/${ctrl.project.id}` as never)}>
                  <Text style={styles.headerAction}>Compare</Text>
                </Pressable>
                <Pressable hitSlop={8} onPress={() => promptRename(ctrl.project.name, ctrl.renameProject)}>
                  <Text style={styles.headerAction}>Rename</Text>
                </Pressable>
              </View>
            ),
        }}
      />

      {!visualMode ? (
        <View style={styles.topBar}>
          <Pressable onPress={() => ctrl.openSheet('systemType')} style={styles.systemPill}>
            <Text style={styles.systemPillLabel}>System</Text>
            <Text style={styles.systemPillValue}>{systemTypeLabel(ctrl.project.systemType)}</Text>
          </Pressable>

          <View style={styles.toggleRow}>
            <ToggleChip label="Grid" active={ctrl.showGrid} onPress={ctrl.toggleGrid} />
            <ToggleChip label="Labels" active={ctrl.showLabels} onPress={ctrl.toggleLabels} />
            <ToggleChip
              label={ctrl.connectMode ? 'Connecting' : 'Connect'}
              active={ctrl.connectMode}
              onPress={() => ctrl.setConnectMode(!ctrl.connectMode)}
              color={colors.primary}
            />
          </View>
        </View>
      ) : null}

      <View style={{ flex: 1 }}>
        {visualMode ? (
          <VisualSimulationOverlay
            project={ctrl.project}
            canvasWidth={WORKSPACE_WIDTH}
            canvasHeight={WORKSPACE_HEIGHT}
            ctrl={vis}
          />
        ) : (
          <WorkspaceCanvas
            project={ctrl.project}
            canvasWidth={WORKSPACE_WIDTH}
            canvasHeight={WORKSPACE_HEIGHT}
            selectedNodeId={ctrl.selectedNodeId}
            selectedConnectionId={ctrl.selectedConnectionId}
            connectMode={ctrl.connectMode}
            showGrid={ctrl.showGrid}
            showLabels={ctrl.showLabels}
            validationIssues={ctrl.validationIssues}
            onNodeTap={ctrl.selectNode}
            onConnectionTap={ctrl.selectConnection}
            onMoveNode={ctrl.moveNode}
            onCreateConnection={ctrl.createConnection}
            onClearSelection={ctrl.clearSelection}
          />
        )}
      </View>

      {visualMode ? (
        <View style={{ paddingBottom: insets.bottom }}>
          <SimulationControlBar
            isRunning={vis.isRunning}
            isPaused={vis.isPaused}
            speed={vis.speed}
            viewMode={vis.viewMode}
            showValues={vis.showValues}
            showLosses={vis.showLosses}
            showFlowAnimation={vis.showFlowAnimation}
            showWarnings={vis.showWarnings}
            selectedTimeOfDay={vis.selectedTimeOfDay}
            onPlay={vis.play}
            onPause={vis.pause}
            onResume={vis.resume}
            onReplay={vis.replay}
            onStop={vis.stop}
            onSpeed={vis.setSpeed}
            onToggleValues={vis.toggleValues}
            onToggleLosses={vis.toggleLosses}
            onToggleFlow={vis.toggleFlow}
            onToggleWarnings={vis.toggleWarnings}
            onSelectHour={(h) => {
              vis.setHour(h);
              setAssumptions({ selectedHour: h });
            }}
            onToggleViewMode={vis.toggleViewMode}
          />
          <View style={styles.followUpRow}>
            <Button
              label="View full results"
              variant="primary"
              size="sm"
              onPress={() => router.push(`/results/${ctrl.project.id}`)}
            />
            <Button label="Go to estimate" variant="accent" size="sm" onPress={() => router.push(`/estimate/${ctrl.project.id}`)} />
            <Button label="Exit" variant="ghost" size="sm" onPress={exitVisualMode} />
          </View>
        </View>
      ) : (
        <View style={[styles.actionBarWrap, { paddingBottom: insets.bottom }]}>
          <ActionBar items={actions} />
        </View>
      )}

      <WorkspaceSheets ctrl={ctrl} />
    </View>
  );
}

function blankProject(): import('@/types').Project {
  return {
    id: '__blank',
    name: '',
    systemType: 'custom',
    createdAt: 0,
    updatedAt: 0,
    nodes: [],
    connections: [],
  };
}

function promptRename(current: string, onDone: (next: string) => void) {
  if (typeof Alert.prompt === 'function') {
    Alert.prompt('Rename project', 'Give this project a new name', (text) => {
      if (text && text.trim()) onDone(text.trim());
    }, 'plain-text', current);
  }
}

function ToggleChip({ label, active, onPress, color }: { label: string; active: boolean; onPress: () => void; color?: string }) {
  const c = color ?? colors.accent;
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && { backgroundColor: c, borderColor: c }]}>
      <Text style={[styles.chipLabel, active && { color: '#0B1722', fontWeight: fontWeight.semibold }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    gap: spacing.sm,
  },
  systemPill: {
    paddingVertical: 6,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.bgElevated,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  systemPillLabel: {
    color: colors.textFaint,
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  systemPillValue: {
    color: colors.text,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },
  toggleRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.bgSubtle,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipLabel: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
  },
  actionBarWrap: {
    backgroundColor: colors.bgElevated,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  followUpRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    backgroundColor: colors.bgElevated,
  },
  headerAction: {
    color: colors.accent,
    fontWeight: fontWeight.semibold,
    fontSize: fontSize.sm,
    marginRight: spacing.sm,
  },
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    backgroundColor: colors.bg,
  },
  notFoundText: {
    color: colors.textMuted,
    fontSize: fontSize.lg,
  },
});
