import type { ConnectionType, PinDefinition, PinKind } from '@/types';

/**
 * Pure rules for what pins can connect to what. Centralised so both the UI
 * (connect mode) and the validator agree.
 */

const AC_LINE_KINDS = new Set<PinKind>([
  'AC_LINE',
  'AC_LINE_L1',
  'AC_LINE_L2',
  'AC_LINE_L3',
]);

const DC_KINDS = new Set<PinKind>(['DC_POSITIVE', 'DC_NEGATIVE']);

export function isAcLine(kind: PinKind): boolean {
  return AC_LINE_KINDS.has(kind);
}

export function isDc(kind: PinKind): boolean {
  return DC_KINDS.has(kind);
}

/** Whether two pins can legally be wired together. */
export function pinsCompatible(a: PinDefinition, b: PinDefinition): boolean {
  if (a === b) return false;
  if (a.kind === b.kind) return true;

  // DC+ ↔ DC- is allowed: that's how PV panels and batteries are wired in
  // series (panel A's DC- becomes the upstream of panel B's DC+). A true
  // "short" is a same-node tie, which is a topology question we leave to
  // the user — pin-kind compatibility shouldn't block series strings.
  if (DC_KINDS.has(a.kind) && DC_KINDS.has(b.kind)) return true;

  // AC lines can mix only when one side is a generic AC_LINE pin (single
  // phase) — three-phase pins must match by phase to remain useful.
  if (AC_LINE_KINDS.has(a.kind) && AC_LINE_KINDS.has(b.kind)) {
    if (a.kind === 'AC_LINE' || b.kind === 'AC_LINE') return true;
    return false;
  }

  // Ground accepts only ground.
  if (a.kind === 'GROUND' || b.kind === 'GROUND') {
    return a.kind === 'GROUND' && b.kind === 'GROUND';
  }

  return false;
}

/** Resolve the connection type when wiring two pins. */
export function resolveConnectionType(
  a: PinDefinition,
  b: PinDefinition,
): ConnectionType | null {
  if (!pinsCompatible(a, b)) return null;
  if (a.kind === 'GROUND' && b.kind === 'GROUND') return 'GROUND';
  // Mixed DC+/DC- (series-string wiring) is labelled with whichever side is
  // positive — keeps the cable colour-coding consistent with the rest of
  // the diagram, and the takeoff maps both DC types to the same PV cable.
  if (DC_KINDS.has(a.kind) && DC_KINDS.has(b.kind)) {
    return a.kind === 'DC_POSITIVE' || b.kind === 'DC_POSITIVE' ? 'DC_POSITIVE' : 'DC_NEGATIVE';
  }
  if (a.kind === 'AC_NEUTRAL') return 'AC_NEUTRAL';
  if (AC_LINE_KINDS.has(a.kind) && AC_LINE_KINDS.has(b.kind)) {
    if (a.kind === 'AC_LINE' || b.kind === 'AC_LINE') return 'AC_LINE';
    return 'AC_THREE_PHASE';
  }
  if (a.kind === 'DATA' && b.kind === 'DATA') return 'DATA';
  return null;
}

/** Helpful reason string when a pin pair is not compatible. */
export function incompatibilityReason(
  a: PinDefinition,
  b: PinDefinition,
): string | null {
  if (pinsCompatible(a, b)) return null;
  if (
    (isDc(a.kind) && AC_LINE_KINDS.has(b.kind)) ||
    (isDc(b.kind) && AC_LINE_KINDS.has(a.kind))
  ) {
    return 'DC cannot connect directly to AC. Insert an inverter or UPS.';
  }
  if (a.kind === 'AC_LINE' && b.kind === 'AC_NEUTRAL') {
    return 'AC line cannot wire directly to neutral.';
  }
  if (a.kind === 'GROUND' || b.kind === 'GROUND') {
    return 'Ground pins can only connect to other ground pins.';
  }
  return 'These pins are not compatible.';
}
