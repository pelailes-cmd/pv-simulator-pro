import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { G } from 'react-native-svg';
import type { EquipmentInstance, Project } from '@/types';
import { GridLayer } from '@/components/workspace/GridLayer';
import { EquipmentNode } from '@/components/workspace/EquipmentNode';
import { nodeBox, pinPosition } from '@/utils/geometry';
import { AnimatedFlowLine } from './AnimatedFlowLine';
import { SimulationValueLabel } from './SimulationValueLabel';
import { ComponentSimulationBadge } from './ComponentSimulationBadge';
import { SimulationStagePanel } from './SimulationStagePanel';
import { SimulationLegend } from './SimulationLegend';
import { SimulationWarningBadge } from './SimulationWarningBadge';
import type { useVisualSimulation } from './useVisualSimulation';
import { colors, spacing } from '@/theme';

interface Props {
  project: Project;
  canvasWidth: number;
  canvasHeight: number;
  ctrl: ReturnType<typeof useVisualSimulation>;
}

/**
 * Read-only animated rendering of the workspace driven by the visual
 * simulation controller. Layout mirrors WorkspaceCanvas: outer nested
 * ScrollViews for pan, SVG for the diagram, absolutely-positioned overlay
 * for badges & labels.
 */
export function VisualSimulationOverlay({ project, canvasWidth, canvasHeight, ctrl }: Props) {
  const { snapshot } = ctrl;
  const activeConnectionSet = React.useMemo(
    () => new Set(ctrl.activeConnectionIds),
    [ctrl.activeConnectionIds],
  );
  const completedConnectionSet = React.useMemo(
    () => new Set(ctrl.completedConnectionIds),
    [ctrl.completedConnectionIds],
  );
  const activeNodeSet = React.useMemo(() => new Set(ctrl.activeNodeIds), [ctrl.activeNodeIds]);

  // Compute badge callout positions.
  //
  // Layout goal: badge sits directly BELOW the node, under the equipment
  // name label. The name label lives at `y + h + 12` in the SVG, so the
  // badge starts at `y + h + 24` to leave a small gap.
  //
  // Collision handling: when two nodes stack close together vertically,
  // their badges will overlap. We iterate top-to-bottom and reserve
  // rectangles; if a preferred slot collides with an already-placed badge
  // horizontally, we push the new badge further down.
  //
  // Leader lines are no longer needed because the badge is directly under
  // the component — the visual association is obvious.
  const callouts = React.useMemo(() => {
    const BADGE_WIDTH = 116;
    const BADGE_HEIGHT = 40;
    const V_GAP = 6;
    const LABEL_GAP = 24; // clears the name label at y + h + 12

    const sorted = [...project.nodes].sort(
      (a, b) => a.instance.y - b.instance.y || a.instance.x - b.instance.x,
    );

    const reserved: Array<{ left: number; right: number; top: number; bottom: number }> = [];

    const positioned: Array<{
      instance: EquipmentInstance;
      badgeX: number;
      badgeY: number;
    }> = [];

    for (const n of sorted) {
      const { w, h } = nodeBox(n.instance);
      // Center the badge under the node's shape.
      let badgeX = n.instance.x + w / 2 - BADGE_WIDTH / 2;
      // Keep the badge inside the canvas bounds.
      badgeX = Math.max(4, Math.min(badgeX, canvasWidth - BADGE_WIDTH - 4));
      let badgeY = n.instance.y + h + LABEL_GAP;

      // Push down until this slot doesn't overlap any already-placed badge.
      // A badge only needs to move if it *horizontally* overlaps another,
      // which is when nodes are close together on the X axis.
      let moved = true;
      while (moved) {
        moved = false;
        for (const r of reserved) {
          const horizontallyOverlaps =
            badgeX < r.right && badgeX + BADGE_WIDTH > r.left;
          if (!horizontallyOverlaps) continue;
          const verticallyOverlaps =
            badgeY < r.bottom + V_GAP && badgeY + BADGE_HEIGHT + V_GAP > r.top;
          if (!verticallyOverlaps) continue;
          badgeY = r.bottom + V_GAP;
          moved = true;
        }
      }

      reserved.push({
        left: badgeX,
        right: badgeX + BADGE_WIDTH,
        top: badgeY,
        bottom: badgeY + BADGE_HEIGHT,
      });

      positioned.push({ instance: n.instance, badgeX, badgeY });
    }
    return positioned;
  }, [project.nodes, canvasWidth]);

  // Zoom for the simulation view — button-driven, same reliable pattern as
  // the editor canvas (no native pinch handler to fight the ScrollView).
  const [scale, setScale] = React.useState(1);
  const stepZoom = (delta: number) =>
    setScale((s) => Math.min(2.5, Math.max(0.5, Math.round((s + delta) * 100) / 100)));
  const scaledWidth = canvasWidth * scale;
  const scaledHeight = canvasHeight * scale;
  const tx = (canvasWidth * (scale - 1)) / 2;
  const ty = (canvasHeight * (scale - 1)) / 2;

  return (
    <View style={styles.container}>
      <SimulationStagePanel
        stages={snapshot.stages}
        currentIndex={ctrl.currentStageIndex}
        viewMode={ctrl.viewMode}
      />
      <View style={styles.legendRow}>
        <SimulationLegend compact={ctrl.viewMode === 'engineer'} />
      </View>
      {ctrl.showWarnings && snapshot.warnings.length > 0 ? (
        <SimulationWarningBadge warnings={snapshot.warnings} />
      ) : null}

      <View style={{ flex: 1 }}>
        <ScrollView
          horizontal
          bounces={false}
          showsHorizontalScrollIndicator
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ width: scaledWidth }}
        >
          <ScrollView
            bounces={false}
            showsVerticalScrollIndicator
            contentContainerStyle={{ height: scaledHeight }}
          >
            <View
              style={{
                width: canvasWidth,
                height: canvasHeight,
                transform: [{ translateX: tx }, { translateY: ty }, { scale }],
              }}
            >
              <Svg width={canvasWidth} height={canvasHeight}>
                <GridLayer width={canvasWidth} height={canvasHeight} visible />

                {/* Connections — animated when active, dim otherwise */}
                <G>
                  {project.connections.map((c) => {
                    const from = project.nodes.find((n) => n.instance.id === c.fromNodeId)?.instance;
                    const to = project.nodes.find((n) => n.instance.id === c.toNodeId)?.instance;
                    if (!from || !to) return null;
                    const a = pinPosition(from, c.fromPinId);
                    const b = pinPosition(to, c.toPinId);
                    if (!a || !b) return null;
                    const value = snapshot.connectionValues[c.id];
                    const active =
                      ctrl.isRunning &&
                      (activeConnectionSet.has(c.id) || completedConnectionSet.has(c.id));
                    return (
                      <AnimatedFlowLine
                        key={c.id}
                        fromX={a.x}
                        fromY={a.y}
                        toX={b.x}
                        toY={b.y}
                        value={value}
                        active={active}
                        speed={ctrl.speed}
                        flowAnimation={ctrl.showFlowAnimation}
                      />
                    );
                  })}
                </G>

                {/* Nodes — static, no drag/edit during simulation */}
                <G>
                  {project.nodes.map((n) => (
                    <EquipmentNode
                      key={n.instance.id}
                      instance={n.instance}
                      showLabel
                      hasWarning={snapshot.warnings.some(
                        (w) => w.nodeId === n.instance.id && w.severity === 'warning',
                      )}
                      hasError={snapshot.warnings.some(
                        (w) => w.nodeId === n.instance.id && w.severity === 'error',
                      )}
                    />
                  ))}
                </G>

                {/* Badges sit directly below each node so no leader lines
                    are needed — the vertical proximity is enough for the
                    user to associate a badge with its component. */}
              </Svg>

              {/* Overlay: connection labels (only for the current stage, so
                  the workspace doesn't drown in numbers) + component
                  badges. Labels are also perpendicular-offset from the line
                  and staggered along its length so parallel wires' labels
                  don't overlap. */}
              <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
                {ctrl.showValues
                  ? project.connections
                      .filter((c) => activeConnectionSet.has(c.id) || completedConnectionSet.has(c.id))
                      .map((c, idx) => {
                        const from = project.nodes.find((n) => n.instance.id === c.fromNodeId)?.instance;
                        const to = project.nodes.find((n) => n.instance.id === c.toNodeId)?.instance;
                        if (!from || !to) return null;
                        const a = pinPosition(from, c.fromPinId);
                        const b = pinPosition(to, c.toPinId);
                        if (!a || !b) return null;
                        // Place along the line at 30/50/70% based on
                        // the wire's position in the active set — spreads
                        // labels along the line instead of piling at midpoint.
                        const t = 0.3 + (idx % 3) * 0.2;
                        const cx = a.x + (b.x - a.x) * t;
                        const cy = a.y + (b.y - a.y) * t;
                        // Perpendicular offset: push each label off the
                        // line so it doesn't sit on the animated dashes.
                        const dx = b.x - a.x;
                        const dy = b.y - a.y;
                        const len = Math.max(1, Math.hypot(dx, dy));
                        const px = -dy / len;
                        const py = dx / len;
                        const off = 18;
                        return (
                          <SimulationValueLabel
                            key={`lbl-${c.id}`}
                            centerX={cx + px * off}
                            centerY={cy + py * off}
                            value={snapshot.connectionValues[c.id]}
                            viewMode={ctrl.viewMode}
                            compact={ctrl.viewMode === 'customer'}
                          />
                        );
                      })
                  : null}
                {callouts.map(({ instance, badgeX, badgeY }) => (
                  <ComponentSimulationBadge
                    key={`badge-${instance.id}`}
                    instance={instance}
                    x={badgeX}
                    y={badgeY}
                    value={snapshot.componentValues[instance.id]}
                    viewMode={ctrl.viewMode}
                    showValues={ctrl.showValues}
                    active={activeNodeSet.has(instance.id) || !ctrl.isRunning}
                  />
                ))}
              </View>
            </View>
          </ScrollView>
        </ScrollView>
      </View>

      <View style={styles.zoomStack} pointerEvents="box-none">
        <Pressable onPress={() => stepZoom(0.25)} style={styles.zoomBtn} hitSlop={4}>
          <Text style={styles.zoomBtnLabel}>+</Text>
        </Pressable>
        <Pressable onPress={() => setScale(1)} style={styles.zoomBtn} hitSlop={4}>
          <Text style={styles.zoomPercent}>{Math.round(scale * 100)}%</Text>
        </Pressable>
        <Pressable onPress={() => stepZoom(-0.25)} style={styles.zoomBtn} hitSlop={4}>
          <Text style={styles.zoomBtnLabel}>−</Text>
        </Pressable>
      </View>

      <SummaryStrip ctrl={ctrl} />
    </View>
  );
}

function SummaryStrip({ ctrl }: { ctrl: Props['ctrl'] }) {
  const { snapshot } = ctrl;
  const onSummary = ctrl.currentStageIndex >= snapshot.stages.length - 1;
  if (!onSummary && ctrl.isRunning) return null;
  const t = snapshot.totals;
  return (
    <View style={styles.summary}>
      <SummaryItem label="PV power" value={`${(t.pvW / 1000).toFixed(2)} kW`} />
      <SummaryItem label="Load" value={`${(t.loadW / 1000).toFixed(2)} kW`} />
      <SummaryItem label="Inverter out" value={`${(t.inverterOutW / 1000).toFixed(2)} kW`} />
      {t.batteryWh > 0 ? (
        <SummaryItem
          label="Battery"
          value={`${(t.batteryWh / 1000).toFixed(1)} kWh${t.backupHours ? ` • ${t.backupHours} h` : ''}`}
        />
      ) : null}
      <SummaryItem label="Efficiency" value={`${Math.round(t.systemEfficiency * 100)}%`} />
    </View>
  );
}

function SummaryItem({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summaryItem}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={styles.summaryValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  legendRow: {
    paddingHorizontal: spacing.sm,
    paddingBottom: 4,
  },
  summary: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    backgroundColor: colors.bgElevated,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  summaryItem: {
    flex: 1,
    minWidth: 90,
    backgroundColor: colors.bgSubtle,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  summaryLabel: {
    color: colors.textFaint,
    fontSize: 9,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  summaryValue: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '700',
  },
  zoomStack: {
    position: 'absolute',
    right: spacing.md,
    // Sit above the summary strip and control bar.
    bottom: 140,
    gap: 4,
  },
  zoomBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.bgElevated,
    borderColor: colors.primary,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomBtnLabel: {
    color: colors.primary,
    fontSize: 20,
    fontWeight: '700',
    lineHeight: 20,
  },
  zoomPercent: {
    color: colors.text,
    fontSize: 11,
    fontWeight: '700',
  },
});
