// Rules for the sealed case in Sukuna's zone: five fingers roam the arena; each one dropped into
// the case burns one seal, and the fifth breaks it. Pure helpers, shared by the 3D scene and the HUD.

/** free: roaming · held: being dragged · flying: on its way into the case · sealed: inside. */
export type FingerState = "free" | "held" | "flying" | "sealed";

export interface Vec2 {
  readonly x: number;
  readonly y: number;
}

/** A tap is a press that barely moved and was released quickly. */
export const TAP_MAX_PX = 10;
export const TAP_MAX_MS = 350;

export function initialFingers(count: number): FingerState[] {
  return Array.from({ length: count }, () => "free" as const);
}

export function sealedCount(states: readonly FingerState[]): number {
  return states.filter((s) => s === "sealed").length;
}

export function isBroken(states: readonly FingerState[]): boolean {
  return states.length > 0 && states.every((s) => s === "sealed");
}

/** A copy with one finger's state changed; unknown indices change nothing. */
export function withState(states: readonly FingerState[], i: number, next: FingerState): FingerState[] {
  return states.map((s, j) => (j === i ? next : s));
}

/** The next finger that can still be summoned into the case (keyboard and "skip"), or -1. */
export function nextFree(states: readonly FingerState[]): number {
  return states.findIndex((s) => s === "free" || s === "held");
}

export function isTap(downAt: Vec2, upAt: Vec2, ms: number): boolean {
  return ms <= TAP_MAX_MS && Math.hypot(upAt.x - downAt.x, upAt.y - downAt.y) <= TAP_MAX_PX;
}

/** Whether a dragged finger is close enough to the case's mouth to drop in. */
export function inMouth(p: Vec2, mouth: Vec2, radius: number): boolean {
  return Math.hypot(p.x - mouth.x, p.y - mouth.y) <= radius;
}

/**
 * The cursed fingers shy away from a nearby pointer: a push away from it, strongest when close
 * and zero beyond `reach`. Kept gentle so a patient visitor always catches them.
 */
export function dodge(p: Vec2, pointer: Vec2 | null, reach: number, strength: number): Vec2 {
  if (!pointer) return { x: 0, y: 0 };
  const dx = p.x - pointer.x;
  const dy = p.y - pointer.y;
  const d = Math.hypot(dx, dy);
  if (d >= reach || d === 0) return { x: 0, y: 0 };
  const k = (1 - d / reach) * strength;
  return { x: (dx / d) * k, y: (dy / d) * k };
}

/** Point on a quadratic Bézier from a to b that arcs `lift` above their midpoint, at t in [0, 1]. */
export function arc(a: Vec2, b: Vec2, lift: number, t: number): Vec2 {
  const c = { x: (a.x + b.x) / 2, y: Math.max(a.y, b.y) + lift };
  const u = 1 - t;
  return {
    x: u * u * a.x + 2 * u * t * c.x + t * t * b.x,
    y: u * u * a.y + 2 * u * t * c.y + t * t * b.y,
  };
}
