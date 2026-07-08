import React from 'react';
import { View } from 'react-native';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { EquipmentPalette } from '@/components/library/EquipmentPalette';
import { EquipmentEditorSheet } from '@/components/library/EquipmentEditorSheet';
import { ValidationPanel } from '@/components/simulation/ValidationPanel';
import { AssumptionsEditor } from '@/components/simulation/AssumptionsEditor';
import { useProjectStore } from '@/store/projectStore';
import { spacing } from '@/theme';
import type { SystemType } from '@/types';
import type { WorkspaceController } from './useWorkspaceController';

const SYSTEM_TYPES: Array<{ value: SystemType; label: string }> = [
  { value: 'grid_tie', label: 'Grid-Tie' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'off_grid', label: 'Off-Grid' },
  { value: 'pv_ups', label: 'PV + UPS' },
  { value: 'pv_battery', label: 'PV + Battery' },
  { value: 'custom', label: 'Custom' },
];

interface Props {
  ctrl: WorkspaceController;
}

/**
 * All bottom-sheet UIs the workspace can show, in one component. Keeps the
 * screen JSX-only and lets us share sheet styling/animation tweaks.
 */
export function WorkspaceSheets({ ctrl }: Props) {
  const assumptions = useProjectStore((s) => s.assumptions);
  const setAssumptions = useProjectStore((s) => s.setAssumptions);
  const setIrradianceForHour = useProjectStore((s) => s.setIrradianceForHour);
  const resetAssumptions = useProjectStore((s) => s.resetAssumptions);

  const selectedNode = ctrl.selectedNodeId
    ? ctrl.project.nodes.find((n) => n.instance.id === ctrl.selectedNodeId)?.instance ?? null
    : null;

  const close = () => ctrl.openSheet(null);

  return (
    <>
      <BottomSheet
        visible={ctrl.sheet === 'palette'}
        onClose={close}
        title="Add equipment"
        subtitle="Tap an item to drop it onto the workspace."
        rawContent
      >
        <EquipmentPalette onSelect={ctrl.addEquipment} />
      </BottomSheet>

      <EquipmentEditorSheet
        visible={ctrl.sheet === 'editor'}
        instance={selectedNode}
        onClose={close}
        onRename={ctrl.renameSelected}
        onUpdate={ctrl.updateSelected}
        onDelete={ctrl.deleteSelected}
        onDuplicate={ctrl.duplicateSelected}
        onRotate={ctrl.rotateSelected}
      />

      <BottomSheet
        visible={ctrl.sheet === 'assumptions'}
        onClose={close}
        title="Simulation assumptions"
        subtitle="Tune irradiance and losses for this site."
      >
        <AssumptionsEditor
          assumptions={assumptions}
          onChange={setAssumptions}
          onChangeIrradiance={setIrradianceForHour}
          onReset={resetAssumptions}
        />
      </BottomSheet>

      <BottomSheet
        visible={ctrl.sheet === 'validation'}
        onClose={close}
        title="Validation"
        subtitle="Fix errors before running the simulation."
      >
        <ValidationPanel issues={ctrl.validationIssues} />
        <View style={{ marginTop: spacing.md }}>
          <Button label="Open assumptions" variant="ghost" onPress={() => ctrl.openSheet('assumptions')} />
        </View>
      </BottomSheet>

      <BottomSheet
        visible={ctrl.sheet === 'systemType'}
        onClose={close}
        title="System type"
        subtitle="Choose the architecture you're designing."
      >
        <View style={{ gap: spacing.sm }}>
          {SYSTEM_TYPES.map((opt) => (
            <Button
              key={opt.value}
              label={opt.label}
              variant={opt.value === ctrl.project.systemType ? 'primary' : 'secondary'}
              onPress={() => {
                ctrl.setSystemType(opt.value);
                close();
              }}
              fullWidth
            />
          ))}
        </View>
      </BottomSheet>
    </>
  );
}

export function systemTypeLabel(t: SystemType): string {
  return SYSTEM_TYPES.find((x) => x.value === t)?.label ?? t;
}
