import React from 'react';
import {
  PanResponder,
  type PanResponderGestureState,
  type GestureResponderEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { G } from 'react-native-svg';
import { snap as snapToGridFn } from '@/utils/grid';
import { GridLayer } from './GridLayer';
import { EquipmentNode, nodeBox, pinPosition } from './EquipmentNode';
import { ConnectionLine } from './ConnectionLine';
import { PinHotspot } from './Pin';
import { SelectionOverlay } from './SelectionOverlay';
import type {
  Connection,
  EquipmentInstance,
  PinDefinition,
  Project,
  ValidationError,
} from '@/types';
import { colors, fontSize, fontWeight, radii, spacing } from '@/theme';
import { snap } from '@/utils/grid';
import { incompatibilityReason, pinsCompatible, resolveConnectionType } from '@/engine/connectionRules';

interface Props {
  project: Project;
  canvasWidth: number;
  canvasHeight: number;
  selectedNodeId?: string | null;
  selectedConnectionId?: string | null;
  connectMode: boolean;
  showGrid: boolean;
  showLabels: boolean;
  validationIssues: ValidationError[];
  onNodeTap: (nodeId: string) => void;
  onConnectionTap: (connectionId: string) => void;
  onMoveNode: (nodeId: string, x: number, y: number) => void;
  onCreateConnection: (
    fromNodeId: string,
    fromPin: PinDefinition,
    toNodeId: string,
    toPin: PinDefinition,
  ) => void;
  onClearSelection: () => void;
}

interface PendingConnect {
  nodeId: string;
  pin: PinDefinition;
}

/**
 * The interactive workspace.
 *
 * - Outer ScrollView gives us free pan/zoom-via-scroll in Expo Go without
 *   any native modules.
 * - SVG layer renders the grid, nodes, and connections.
 * - An absolutely-positioned overlay holds the pin hotspots and node tap
 *   targets so touch handling stays buttery on phones.
 */
export function WorkspaceCanvas({
  project,
  canvasWidth,
  canvasHeight,
  selectedNodeId,
  selectedConnectionId,
  connectMode,
  showGrid,
  showLabels,
  validationIssues,
  onNodeTap,
  onConnectionTap,
  onMoveNode,
  onCreateConnection,
  onClearSelection,
}: Props) {
  const [pending, setPending] = React.useState<PendingConnect | null>(null);
  const [connectError, setConnectError] = React.useState<string | null>(null);
  // Drag state lives at the canvas level so the SVG layer (nodes, wires,
  // selection outline) can apply the same offset as the touch overlay. If
  // we kept this inside NodeOverlay, only the overlay would move while the
  // equipment symbol stayed put.
  const [drag, setDrag] = React.useState<{ id: string; dx: number; dy: number } | null>(null);

  const dragOffsetFor = (nodeId: string): { dx: number; dy: number } =>
    drag && drag.id === nodeId ? { dx: drag.dx, dy: drag.dy } : { dx: 0, dy: 0 };

  const issueByNode = React.useMemo(() => {
    const out: Record<string, { error: boolean; warning: boolean }> = {};
    for (const i of validationIssues) {
      if (!i.nodeId) continue;
      const slot = out[i.nodeId] ?? { error: false, warning: false };
      if (i.severity === 'error') slot.error = true;
      else slot.warning = true;
      out[i.nodeId] = slot;
    }
    return out;
  }, [validationIssues]);

  const handlePinPress = (nodeId: string, pin: PinDefinition) => {
    setConnectError(null);
    if (!connectMode) return;
    if (!pending) {
      setPending({ nodeId, pin });
      return;
    }
    if (pending.nodeId === nodeId && pending.pin.id === pin.id) {
      setPending(null);
      return;
    }
    if (!pinsCompatible(pending.pin, pin)) {
      setConnectError(incompatibilityReason(pending.pin, pin) ?? 'Pins are not compatible.');
      return;
    }
    onCreateConnection(pending.nodeId, pending.pin, nodeId, pin);
    setPending(null);
  };

  const handleBlankTap = () => {
    setPending(null);
    setConnectError(null);
    onClearSelection();
  };

  // Zoom control.
  //
  // We avoid react-native-gesture-handler's Gesture.Pinch here because it
  // conflicts with the surrounding ScrollView on Android + new architecture
  // and can hard-crash Expo Go. Zoom is driven by explicit +/-/reset
  // buttons — reliable everywhere, no native module coordination.
  const [scale, setScale] = React.useState(1);
  const stepZoom = (delta: number) => {
    setScale((s) => Math.min(2.5, Math.max(0.5, Math.round((s + delta) * 100) / 100)));
  };

  const scaledSize = {
    width: canvasWidth * scale,
    height: canvasHeight * scale,
  };

  // Center-based scale in RN needs a matching translate to keep (0,0)
  // aligned with the ScrollView origin, otherwise the canvas shifts as you
  // pinch.
  const tx = (canvasWidth * (scale - 1)) / 2;
  const ty = (canvasHeight * (scale - 1)) / 2;

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        bounces={false}
        showsHorizontalScrollIndicator
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ width: scaledSize.width }}
      >
        <ScrollView
          bounces={false}
          showsVerticalScrollIndicator
          contentContainerStyle={{ height: scaledSize.height }}
        >
          <View
            style={{
              width: canvasWidth,
              height: canvasHeight,
              transform: [{ translateX: tx }, { translateY: ty }, { scale }],
            }}
          >
          <Pressable onPress={handleBlankTap} style={{ width: canvasWidth, height: canvasHeight }}>
            <Svg width={canvasWidth} height={canvasHeight}>
              <GridLayer width={canvasWidth} height={canvasHeight} visible={showGrid} />

              {/* Connections */}
              <G>
                {project.connections.map((c) => {
                  const from = findInstance(project, c.fromNodeId);
                  const to = findInstance(project, c.toNodeId);
                  if (!from || !to) return null;
                  const fromPos = pinPosition(from, c.fromPinId);
                  const toPos = pinPosition(to, c.toPinId);
                  if (!fromPos || !toPos) return null;
                  const fromDrag = dragOffsetFor(c.fromNodeId);
                  const toDrag = dragOffsetFor(c.toNodeId);
                  return (
                    <ConnectionLine
                      key={c.id}
                      fromX={fromPos.x + fromDrag.dx}
                      fromY={fromPos.y + fromDrag.dy}
                      toX={toPos.x + toDrag.dx}
                      toY={toPos.y + toDrag.dy}
                      type={c.connectionType}
                      selected={c.id === selectedConnectionId}
                      error={c.status === 'error'}
                      warning={c.status === 'warning'}
                    />
                  );
                })}
              </G>

              {/* Nodes */}
              <G>
                {project.nodes.map((n) => {
                  const d = dragOffsetFor(n.instance.id);
                  return (
                    <EquipmentNode
                      key={n.instance.id}
                      instance={n.instance}
                      selected={n.instance.id === selectedNodeId}
                      showLabel={showLabels}
                      activePinId={pending?.nodeId === n.instance.id ? pending.pin.id : undefined}
                      hasError={issueByNode[n.instance.id]?.error}
                      hasWarning={issueByNode[n.instance.id]?.warning}
                      dragOffsetX={d.dx}
                      dragOffsetY={d.dy}
                    />
                  );
                })}
              </G>

              {/* Selection overlay (follows the dragged node) */}
              {selectedNodeId
                ? renderSelection(project, selectedNodeId, dragOffsetFor(selectedNodeId))
                : null}
            </Svg>

            {/* Pin & node hotspots overlay */}
            <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
              {project.nodes.map((n) => {
                const d = dragOffsetFor(n.instance.id);
                return (
                  <NodeOverlay
                    key={n.instance.id}
                    instance={n.instance}
                    connectMode={connectMode}
                    selected={n.instance.id === selectedNodeId}
                    pendingPinId={pending?.nodeId === n.instance.id ? pending.pin.id : undefined}
                    dragOffsetX={d.dx}
                    dragOffsetY={d.dy}
                    onTap={() => onNodeTap(n.instance.id)}
                    onPinPress={(pin) => handlePinPress(n.instance.id, pin)}
                    onMove={(x, y) => onMoveNode(n.instance.id, x, y)}
                    onDragChange={(dx, dy) => {
                      if (dx === 0 && dy === 0) setDrag(null);
                      else setDrag({ id: n.instance.id, dx, dy });
                    }}
                  />
                );
              })}
              {/* Connection hit zones — only when NOT in connect mode.
                  In connect mode the wire tap-rect would overlap the pin
                  hotspots and steal pin-to-pin taps, popping the "delete
                  wire?" dialog instead of starting a connection. */}
              {!connectMode &&
                project.connections.map((c) => (
                  <ConnectionTap
                    key={`tap-${c.id}`}
                    project={project}
                    connection={c}
                    onTap={() => onConnectionTap(c.id)}
                  />
                ))}
            </View>
          </Pressable>
          </View>
        </ScrollView>
      </ScrollView>
      <ZoomControls
        scale={scale}
        onZoomIn={() => stepZoom(0.25)}
        onZoomOut={() => stepZoom(-0.25)}
        onReset={() => setScale(1)}
      />

      {connectMode ? (
        <View style={styles.connectBanner}>
          <Text style={styles.connectBannerText}>
            {pending
              ? `Connect from ${pending.pin.label} → tap a compatible pin`
              : 'Connect mode — tap a pin to start a wire'}
          </Text>
          {pending ? (
            <Pressable onPress={() => setPending(null)}>
              <Text style={styles.bannerCancel}>Cancel</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {connectError ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{connectError}</Text>
        </View>
      ) : null}
    </View>
  );
}

function findInstance(project: Project, id: string): EquipmentInstance | undefined {
  return project.nodes.find((n) => n.instance.id === id)?.instance;
}

function renderSelection(project: Project, nodeId: string, drag: { dx: number; dy: number }) {
  const inst = findInstance(project, nodeId);
  if (!inst) return null;
  const { w, h } = nodeBox(inst);
  return <SelectionOverlay x={inst.x + drag.dx} y={inst.y + drag.dy} width={w} height={h} />;
}

interface NodeOverlayProps {
  instance: EquipmentInstance;
  connectMode: boolean;
  selected: boolean;
  pendingPinId?: string;
  /** Live drag offset (pixels) — canvas owns this, NodeOverlay reads it. */
  dragOffsetX: number;
  dragOffsetY: number;
  onTap: () => void;
  onPinPress: (pin: PinDefinition) => void;
  onMove: (x: number, y: number) => void;
  /** Live drag offset reported to the parent so the SVG layer can apply it. */
  onDragChange: (dx: number, dy: number) => void;
}

/**
 * Hosts the node's main tap target (to select/edit), drag-to-move, and pin
 * hotspots.
 *
 * Interaction model:
 *  - Tap a node          → select it
 *  - Drag a selected node → move it (pan with minDistance so a brief tap
 *                           still registers as select, not drag)
 *  - In connect mode     → drag is disabled; tap pins to wire
 *
 * Drag uses Gesture.Pan().minDistance(8) — no long-press required. Composed
 * with a Gesture.Tap() so the tap fires when the finger doesn't move enough
 * to start a drag. Native-driven update of an animated offset would be nicer
 * but a plain setState is fine here and stays Expo Go friendly.
 *
 * Pin hotspots are sized off the distance to the nearest neighbouring pin so
 * two hotspots never overlap (fixes mis-tap between DC+ and DC-).
 */
/**
 * Node overlay: tap to select, drag (when selected) to move.
 *
 * Uses RN's built-in PanResponder rather than react-native-gesture-handler so
 * it composes cleanly with the surrounding ScrollView and doesn't fight the
 * new-architecture renderer in Expo Go.
 *
 *  - `onStartShouldSetPanResponder` returns false → taps still reach Pressable
 *  - `onMoveShouldSetPanResponder` activates only after ~6px of movement and
 *    only when the node is selected → ScrollView keeps panning the canvas
 *    when no node is selected
 *  - Position updates use a local state translate, committed (and snapped to
 *    the grid) on release
 *
 * Pin hotspot size is auto-shrunk to never overlap a neighbour.
 */
/**
 * Tap selects, drag moves (no prior selection required), pin taps wire.
 *
 * The drag offset is reported up to the canvas via `onDragChange` so the SVG
 * layer (node, connection lines, selection outline) can be translated in
 * lockstep. That way the whole equipment graphic — not just the touch
 * overlay — follows your finger.
 */
/**
 * Tap selects, drag moves, pin tap wires.
 *
 * Single source of truth for the drag offset lives in the canvas — this
 * overlay just emits `onDragChange` and reads back the resulting offset via
 * `dragOffsetX/Y`. That way the SVG node and the touch overlay can never
 * disagree, which is what caused the "wiggle" — two competing setState
 * cycles racing per finger-move.
 *
 * The PanResponder is created ONCE (empty deps) and reads the latest
 * callbacks/state via refs. Recreating the responder mid-gesture cancels
 * the touch on Android.
 */
function NodeOverlay({
  instance,
  connectMode,
  selected,
  pendingPinId,
  dragOffsetX,
  dragOffsetY,
  onTap,
  onPinPress,
  onMove,
  onDragChange,
}: NodeOverlayProps) {
  const { w, h } = nodeBox(instance);

  // Refs let onPanResponder* read fresh values without rebuilding the
  // responder. They are updated on every render.
  const selectedRef = React.useRef(selected);
  selectedRef.current = selected;
  const connectModeRef = React.useRef(connectMode);
  connectModeRef.current = connectMode;
  const posRef = React.useRef({ x: instance.x, y: instance.y });
  posRef.current = { x: instance.x, y: instance.y };
  const onMoveRef = React.useRef(onMove);
  onMoveRef.current = onMove;
  const onDragChangeRef = React.useRef(onDragChange);
  onDragChangeRef.current = onDragChange;
  const onTapRef = React.useRef(onTap);
  onTapRef.current = onTap;

  const startRef = React.useRef({ x: instance.x, y: instance.y });
  const movedRef = React.useRef(false);

  // Create the PanResponder once for this component's lifetime.
  //
  // Two interaction modes:
  //   - NOT selected → onStartShouldSetPanResponderCapture returns false, so
  //     the touch falls through to the inner Pressable. A tap selects.
  //   - SELECTED     → capture the touch immediately on press. No movement
  //     threshold, no timing — the moment the finger lands on a selected
  //     node, we own the gesture and the node tracks the finger.
  //
  // Release without any movement just keeps the node selected (treated like
  // a no-op tap). Release with movement commits the new grid-snapped pos.
  const responder = React.useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponderCapture: () => {
          return selectedRef.current && !connectModeRef.current;
        },
        onStartShouldSetPanResponder: () => {
          return selectedRef.current && !connectModeRef.current;
        },
        onMoveShouldSetPanResponderCapture: () => {
          return selectedRef.current && !connectModeRef.current;
        },
        onMoveShouldSetPanResponder: () => {
          return selectedRef.current && !connectModeRef.current;
        },
        onPanResponderGrant: () => {
          startRef.current = { x: posRef.current.x, y: posRef.current.y };
          movedRef.current = false;
        },
        onPanResponderMove: (_e, g) => {
          if (Math.abs(g.dx) > 1 || Math.abs(g.dy) > 1) movedRef.current = true;
          onDragChangeRef.current(g.dx, g.dy);
        },
        onPanResponderRelease: (_e, g) => {
          if (movedRef.current) {
            const nx = snapToGridFn(startRef.current.x + g.dx);
            const ny = snapToGridFn(startRef.current.y + g.dy);
            onDragChangeRef.current(0, 0);
            onMoveRef.current(nx, ny);
          } else {
            // No movement → behave as a tap (keeps selection, lets the
            // parent re-fire any side effects of selection).
            onDragChangeRef.current(0, 0);
            onTapRef.current();
          }
        },
        onPanResponderTerminate: () => onDragChangeRef.current(0, 0),
        onPanResponderTerminationRequest: () => false,
        onShouldBlockNativeResponder: () => true,
      }),
    [],
  );

  // Per-pin hotspot size — half the distance to the nearest neighbour, capped.
  const pinSizes = React.useMemo(() => {
    const out: Record<string, number> = {};
    for (const a of instance.pins) {
      let nearest = Infinity;
      const ax = a.x * w;
      const ay = a.y * h;
      for (const b of instance.pins) {
        if (a.id === b.id) continue;
        const d = Math.hypot(ax - b.x * w, ay - b.y * h);
        if (d < nearest) nearest = d;
      }
      out[a.id] = Math.max(22, Math.min(40, nearest - 4));
    }
    return out;
  }, [instance.pins, w, h]);

  const visualLeft = instance.x + dragOffsetX;
  const visualTop = instance.y + dragOffsetY;

  return (
    <View
      {...responder.panHandlers}
      style={{ position: 'absolute', left: visualLeft, top: visualTop, width: w, height: h }}
    >
      <Pressable
        onPress={onTap}
        style={{ width: w, height: h }}
        accessibilityLabel={`${instance.name}. Tap to select. Drag to move.`}
      />
      {connectMode
        ? instance.pins.map((pin) => (
            <PinHotspot
              key={pin.id}
              pin={pin}
              x={pin.x * w}
              y={pin.y * h}
              active={pendingPinId === pin.id}
              onPress={() => onPinPress(pin)}
              size={pinSizes[pin.id] ?? 28}
              alwaysShowLabel
            />
          ))
        : null}
    </View>
  );
}

function ZoomControls({
  scale,
  onZoomIn,
  onZoomOut,
  onReset,
}: {
  scale: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
}) {
  return (
    <View style={styles.zoomStack} pointerEvents="box-none">
      <Pressable onPress={onZoomIn} style={styles.zoomBtn} hitSlop={4}>
        <Text style={styles.zoomBtnLabel}>+</Text>
      </Pressable>
      <Pressable onPress={onReset} style={styles.zoomBtn} hitSlop={4}>
        <Text style={styles.zoomPercent}>{Math.round(scale * 100)}%</Text>
      </Pressable>
      <Pressable onPress={onZoomOut} style={styles.zoomBtn} hitSlop={4}>
        <Text style={styles.zoomBtnLabel}>−</Text>
      </Pressable>
    </View>
  );
}

function ConnectionTap({ project, connection, onTap }: { project: Project; connection: Connection; onTap: () => void }) {
  const from = findInstance(project, connection.fromNodeId);
  const to = findInstance(project, connection.toNodeId);
  if (!from || !to) return null;
  const a = pinPosition(from, connection.fromPinId);
  const b = pinPosition(to, connection.toPinId);
  if (!a || !b) return null;
  const left = Math.min(a.x, b.x) - 10;
  const top = Math.min(a.y, b.y) - 10;
  const width = Math.abs(a.x - b.x) + 20;
  const height = Math.abs(a.y - b.y) + 20;
  return (
    <Pressable
      onPress={onTap}
      style={{ position: 'absolute', left, top, width, height }}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
    overflow: 'hidden',
  },
  connectBanner: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    top: spacing.md,
    backgroundColor: colors.bgElevated,
    borderColor: colors.primary,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  connectBannerText: {
    color: colors.text,
    fontSize: fontSize.sm,
    flex: 1,
    paddingRight: spacing.md,
  },
  bannerCancel: {
    color: colors.primary,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },
  errorBanner: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.lg,
    backgroundColor: colors.bgElevated,
    borderColor: colors.danger,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
  },
  errorText: {
    color: colors.danger,
    fontSize: fontSize.sm,
  },
  zoomStack: {
    position: 'absolute',
    right: spacing.md,
    bottom: spacing.md,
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
    fontWeight: fontWeight.bold,
    lineHeight: 20,
  },
  zoomPercent: {
    color: colors.text,
    fontSize: 11,
    fontWeight: fontWeight.semibold,
  },
});

export { snap as snapToGrid };
