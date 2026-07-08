import React from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import type {
  EquipmentDefinition,
  EquipmentParams,
  PinDefinition,
  Project,
  SystemType,
  ValidationError,
} from '@/types';
import { useProjectStore } from '@/store/projectStore';
import { resolveConnectionType } from '@/engine/connectionRules';
import { hasBlockingErrors, validateProject } from '@/engine/validationEngine';

export type WorkspaceSheet = 'palette' | 'editor' | 'assumptions' | 'validation' | 'systemType' | null;

export interface WorkspaceController {
  project: Project;
  selectedNodeId: string | null;
  selectedConnectionId: string | null;
  connectMode: boolean;
  showGrid: boolean;
  showLabels: boolean;
  sheet: WorkspaceSheet;
  validationIssues: ValidationError[];

  // sheet management
  openSheet: (s: WorkspaceSheet) => void;

  // selection
  selectNode: (id: string | null) => void;
  selectConnection: (id: string) => void;
  clearSelection: () => void;

  // toggles
  setConnectMode: (v: boolean) => void;
  toggleGrid: () => void;
  toggleLabels: () => void;

  // mutations
  addEquipment: (def: EquipmentDefinition) => void;
  moveNode: (nodeId: string, x: number, y: number) => void;
  renameSelected: (name: string) => void;
  updateSelected: (params: Partial<EquipmentParams>) => void;
  rotateSelected: () => void;
  duplicateSelected: () => void;
  deleteSelected: () => void;
  setSystemType: (s: SystemType) => void;
  renameProject: (name: string) => void;

  // connections
  createConnection: (fromNodeId: string, fromPin: PinDefinition, toNodeId: string, toPin: PinDefinition) => void;
  deleteConnection: (id: string) => void;

  // navigation
  runSimulation: () => void;
  present: () => void;
}

/**
 * All workspace state + handlers in one place. The screen consumes this and
 * stays a thin JSX layer. Easy to test (pass a mock router) and easy to
 * extend (add a method, not a useState in the screen).
 */
export function useWorkspaceController(projectId: string): WorkspaceController | null {
  const router = useRouter();
  const project = useProjectStore((s) => s.projects[projectId]);

  const addNode = useProjectStore((s) => s.addNode);
  const moveNodeAction = useProjectStore((s) => s.moveNode);
  const rotateNodeAction = useProjectStore((s) => s.rotateNode);
  const duplicateNodeAction = useProjectStore((s) => s.duplicateNode);
  const deleteNodeAction = useProjectStore((s) => s.deleteNode);
  const updateNodeParamsAction = useProjectStore((s) => s.updateNodeParams);
  const renameNodeAction = useProjectStore((s) => s.renameNode);
  const renameProjectAction = useProjectStore((s) => s.renameProject);
  const setSystemTypeAction = useProjectStore((s) => s.setSystemType);
  const addConnectionAction = useProjectStore((s) => s.addConnection);
  const deleteConnectionAction = useProjectStore((s) => s.deleteConnection);

  const [sheet, setSheet] = React.useState<WorkspaceSheet>(null);
  const [selectedNodeId, setSelectedNodeId] = React.useState<string | null>(null);
  const [selectedConnectionId, setSelectedConnectionId] = React.useState<string | null>(null);
  const [connectMode, setConnectMode] = React.useState(false);
  const [showGrid, setShowGrid] = React.useState(true);
  const [showLabels, setShowLabels] = React.useState(true);

  const validationIssues = React.useMemo(
    () => (project ? validateProject(project) : []),
    [project],
  );

  if (!project) return null;

  const selectNode = (id: string | null) => {
    setSelectedNodeId(id);
    setSelectedConnectionId(null);
  };

  const selectConnection = (id: string) => {
    setSelectedConnectionId(id);
    setSelectedNodeId(null);
    Alert.alert('Wire selected', 'Delete this wire?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteConnectionAction(project.id, id);
          setSelectedConnectionId(null);
        },
      },
    ]);
  };

  const addEquipment = (def: EquipmentDefinition) => {
    // Drop near the visible top-left, snapped to grid, with a small jitter
    // so successive drops don't overlap perfectly.
    const x = 80 + ((project.nodes.length % 5) * 40);
    const y = 120 + (Math.floor(project.nodes.length / 5) * 40);
    const inst = addNode(project.id, def.id, x, y);
    if (inst) {
      setSelectedNodeId(inst.id);
      setSelectedConnectionId(null);
    }
    setSheet(null);
  };

  const renameSelected = (name: string) => {
    if (selectedNodeId) renameNodeAction(project.id, selectedNodeId, name);
  };
  const updateSelected = (params: Partial<EquipmentParams>) => {
    if (selectedNodeId) updateNodeParamsAction(project.id, selectedNodeId, params);
  };
  const rotateSelected = () => {
    if (selectedNodeId) rotateNodeAction(project.id, selectedNodeId);
  };
  const duplicateSelected = () => {
    if (!selectedNodeId) return;
    const dup = duplicateNodeAction(project.id, selectedNodeId);
    if (dup) setSelectedNodeId(dup.id);
  };
  const deleteSelected = () => {
    if (!selectedNodeId) return;
    deleteNodeAction(project.id, selectedNodeId);
    setSelectedNodeId(null);
    setSheet(null);
  };

  const createConnection = (fromNodeId: string, fromPin: PinDefinition, toNodeId: string, toPin: PinDefinition) => {
    const t = resolveConnectionType(fromPin, toPin);
    if (!t) return;
    addConnectionAction(project.id, fromNodeId, fromPin.id, toNodeId, toPin.id, t);
  };

  const runSimulation = () => {
    if (hasBlockingErrors(validationIssues)) {
      setSheet('validation');
      Alert.alert('Validation failed', 'Please fix the highlighted errors before running the simulation.');
      return;
    }
    router.push(`/results/${project.id}`);
  };

  const present = () => router.push(`/presentation/${project.id}`);

  return {
    project,
    selectedNodeId,
    selectedConnectionId,
    connectMode,
    showGrid,
    showLabels,
    sheet,
    validationIssues,

    openSheet: setSheet,

    selectNode,
    selectConnection,
    clearSelection: () => {
      setSelectedNodeId(null);
      setSelectedConnectionId(null);
    },

    setConnectMode,
    toggleGrid: () => setShowGrid((v) => !v),
    toggleLabels: () => setShowLabels((v) => !v),

    addEquipment,
    moveNode: (id, x, y) => moveNodeAction(project.id, id, x, y),
    renameSelected,
    updateSelected,
    rotateSelected,
    duplicateSelected,
    deleteSelected,
    setSystemType: (s) => setSystemTypeAction(project.id, s),
    renameProject: (name) => renameProjectAction(project.id, name),

    createConnection,
    deleteConnection: (id) => deleteConnectionAction(project.id, id),

    runSimulation,
    present,
  };
}
