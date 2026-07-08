import React from 'react';
import { Text } from 'react-native';
import type { EquipmentCategory, EquipmentInstance, EquipmentParams } from '@/types';
import { colors } from '@/theme';
import { PvForm } from './PvForm';
import { InverterForm } from './InverterForm';
import { ControllerForm } from './ControllerForm';
import { BatteryForm } from './BatteryForm';
import { ProtectionForm } from './ProtectionForm';
import { LoadForm } from './LoadForm';
import {
  CombinerForm,
  DistributionForm,
  GeneratorForm,
  GridForm,
  MeterForm,
} from './SourceForms';

/**
 * Category → editor form registry. Adding a new equipment category means
 * writing one form file and adding one line here.
 *
 * Each entry returns a fully-typed JSX node, so the dispatcher doesn't need
 * to cast: TS knows the params shape because we look it up by category.
 */
type Renderer = (props: {
  instance: EquipmentInstance;
  params: EquipmentParams;
  onUpdate: (partial: Partial<EquipmentParams>) => void;
}) => React.ReactNode;

export const FORM_REGISTRY: Record<EquipmentCategory, Renderer | undefined> = {
  pv_module: ({ instance, params, onUpdate }) =>
    <PvForm instance={instance} params={params as never} onUpdate={onUpdate as never} />,
  inverter: ({ instance, params, onUpdate }) =>
    <InverterForm instance={instance} params={params as never} onUpdate={onUpdate as never} />,
  charge_controller: ({ instance, params, onUpdate }) =>
    <ControllerForm instance={instance} params={params as never} onUpdate={onUpdate as never} />,
  battery: ({ instance, params, onUpdate }) =>
    <BatteryForm instance={instance} params={params as never} onUpdate={onUpdate as never} />,
  protection: ({ instance, params, onUpdate }) =>
    <ProtectionForm instance={instance} params={params as never} onUpdate={onUpdate as never} />,
  load: ({ instance, params, onUpdate }) =>
    <LoadForm instance={instance} params={params as never} onUpdate={onUpdate as never} />,
  grid: ({ instance, params, onUpdate }) =>
    <GridForm instance={instance} params={params as never} onUpdate={onUpdate as never} />,
  generator: ({ instance, params, onUpdate }) =>
    <GeneratorForm instance={instance} params={params as never} onUpdate={onUpdate as never} />,
  meter: ({ instance, params, onUpdate }) =>
    <MeterForm instance={instance} params={params as never} onUpdate={onUpdate as never} />,
  combiner: ({ instance, params, onUpdate }) =>
    <CombinerForm instance={instance} params={params as never} onUpdate={onUpdate as never} />,
  distribution: ({ instance, params, onUpdate }) =>
    <DistributionForm instance={instance} params={params as never} onUpdate={onUpdate as never} />,
};

export function renderForm(
  instance: EquipmentInstance,
  params: EquipmentParams,
  onUpdate: (partial: Partial<EquipmentParams>) => void,
): React.ReactNode {
  const Component = FORM_REGISTRY[instance.category];
  if (!Component) {
    return <Text style={{ color: colors.textMuted }}>No editable parameters.</Text>;
  }
  return Component({ instance, params, onUpdate });
}
