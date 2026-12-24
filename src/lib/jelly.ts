// Physics for the red jelly behind Sukuna's zone. Blobs drift through a slow flow field, shy away
// from the pointer, split when clicked and shed droplets when hovered or dragged through. Small
// droplets that touch a larger blob are absorbed back into it, so the jelly keeps "breathing".
// Pure functions over plain data: the renderer (JellyField) only uploads the result.

export interface Blob {
  readonly x: number;
  readonly y: number;
  readonly vx: number;
  readonly vy: number;
  /** Current radius, easing toward `target`. */
  readonly r: number;
  readonly target: number;
  readonly phase: number;
  readonly born: number;
  /** Seed blobs are the permanent body of the jelly; droplets come and go. */
  readonly seed: boolean;
}

export interface Bounds {
  readonly w: number;
  readonly h: number;
}

export interface Pointer {
  readonly x: number;
  readonly y: number;
}

/** The shader loops over a fixed-size uniform array. */
export const MAX_BLOBS = 44;
const DAMPING = 0.9;
const GROW_RATE = 3.2;
const DEAD_RADIUS = 0.8;
const ABSORB_AGE_S = 1.6;
const SPEED_LIMIT = 260;

/**
 * Per-field tuning. The red jelly is repelled by the pointer; Gojo's black holes use the same
 * physics with a negative push (they are drawn toward the cursor), less flow and a smaller cap.
 */
export interface Tuning {
  readonly cap: number;
  readonly flow: number;
  /** Positive pushes blobs away from the pointer, negative pulls them in. */
  readonly push: number;
  readonly reach: number;
  /** Largest a blob may grow by absorbing others, as a multiple of the base radius. */
  readonly maxScale: number;
}

export const JELLY: Tuning = { cap: MAX_BLOBS, flow: 26, push: 900, reach: 150, maxScale: 1.35 };
const SPLIT_KICK = 160;
const BURST_SPEED = 420;

type Rand = () => number;

/** Base radius for the viewport, so a phone and a 4K screen both look full. */
export function baseRadius(b: Bounds): number {
  return Math.max(28, Math.min(b.w, b.h) / 12);
}

export function seedBlobs(b: Bounds, count: number, rand: Rand = Math.random): Blob[] {
  const base = baseRadius(b);
  return Array.from({ length: count }, (_, i) => {
    const r = base * (0.55 + rand() * 0.7);
    return {
      x: rand() * b.w,
      y: ((i + rand()) / count) * b.h,
      vx: 0,
      vy: 0,
      r,
      target: r,
      phase: rand() * Math.PI * 2,
      born: 0,
      seed: true,
    };
  });
}

/** How many blobs are alive (not shrinking away). */
export function liveCount(blobs: readonly Blob[]): number {
  return blobs.filter((b) => b.target > 0).length;
}

/** Marks the oldest droplets (then the oldest seeds) to shrink away until the cap holds. */
function enforceCap(blobs: readonly Blob[], cap: number): Blob[] {
  let excess = liveCount(blobs) - cap;
  if (excess <= 0) return [...blobs];
  const order = blobs
    .map((b, i) => ({ b, i }))
    .filter(({ b }) => b.target > 0)
    .sort((a, c) => Number(a.b.seed) - Number(c.b.seed) || a.b.born - c.b.born);
  const doomed = new Set<number>();
  for (const { i } of order) {
    if (excess <= 0) break;
    doomed.add(i);
    excess -= 1;
  }
  return blobs.map((b, i) => (doomed.has(i) ? { ...b, target: 0 } : b));
}

/** A new droplet at a point, carrying some of the pointer's velocity. */
export function spawn(
  blobs: readonly Blob[],
  at: { x: number; y: number; vx?: number; vy?: number },
  radius: number,
  now: number,
  rand: Rand = Math.random,
  tuning: Tuning = JELLY,
): Blob[] {
  const drop: Blob = {
    x: at.x,
    y: at.y,
    vx: (at.vx ?? 0) * 0.35 + (rand() - 0.5) * 40,
    vy: (at.vy ?? 0) * 0.35 + (rand() - 0.5) * 40,
    r: radius * 0.25,
    target: radius,
    phase: rand() * Math.PI * 2,
    born: now,
    seed: false,
  };
  return enforceCap([...blobs, drop], tuning.cap);
}

/** Index of the live blob whose edge is nearest a point, or -1. */
export function nearest(blobs: readonly Blob[], x: number, y: number): number {
  let best = -1;
  let bestD = Infinity;
  blobs.forEach((b, i) => {
    if (b.target <= 0) return;
    const d = Math.hypot(b.x - x, b.y - y) - b.r;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  return best;
}

/**
 * A click: the nearest blob splits into two halves of equal total area that fly apart,
 * and a burst of droplets sprays from the click point.
 */
export function split(
  blobs: readonly Blob[],
  x: number,
  y: number,
  now: number,
  dropRadius: number,
  rand: Rand = Math.random,
  tuning: Tuning = JELLY,
  drops = 3,
): Blob[] {
  const i = nearest(blobs, x, y);
  let next = [...blobs];
  if (i >= 0) {
    const src = blobs[i];
    const angle = rand() * Math.PI * 2;
    const piece = (sign: number): Blob => ({
      ...src,
      r: src.r / Math.SQRT2,
      target: src.target / Math.SQRT2,
      vx: src.vx + Math.cos(angle) * SPLIT_KICK * sign,
      vy: src.vy + Math.sin(angle) * SPLIT_KICK * sign,
      born: now,
    });
    next = [...blobs.slice(0, i), piece(1), ...blobs.slice(i + 1), piece(-1)];
  }
  for (let k = 0; k < drops; k += 1) {
    const a = (k / drops) * Math.PI * 2 + rand();
    const at = { x, y, vx: Math.cos(a) * BURST_SPEED, vy: Math.sin(a) * BURST_SPEED };
    next = spawn(next, at, dropRadius * (0.7 + rand() * 0.6), now, rand, tuning);
  }
  return enforceCap(next, tuning.cap);
}

function clampSpeed(vx: number, vy: number): [number, number] {
  const s = Math.hypot(vx, vy);
  if (s <= SPEED_LIMIT) return [vx, vy];
  return [(vx / s) * SPEED_LIMIT, (vy / s) * SPEED_LIMIT];
}

function flowAt(blob: Blob, t: number, flow: number): [number, number] {
  const ax = Math.cos(blob.y * 0.0035 + t * 0.35 + blob.phase) * flow;
  const ay = Math.sin(blob.x * 0.003 - t * 0.28 + blob.phase) * flow - Math.sin(t * 0.21 + blob.phase) * flow * 0.6;
  return [ax, ay];
}

function pushFrom(blob: Blob, pointer: Pointer | null, tuning: Tuning): [number, number] {
  if (!pointer) return [0, 0];
  const dx = blob.x - pointer.x;
  const dy = blob.y - pointer.y;
  const d = Math.hypot(dx, dy) || 1;
  const reach = tuning.reach + blob.r * 0.5;
  if (d >= reach) return [0, 0];
  // An attracting pointer eases off at the very centre, so holes settle under it instead of overshooting.
  const near = tuning.push < 0 ? Math.min(1, d / (blob.r + 1)) : 1;
  const push = (1 - d / reach) * tuning.push * near;
  return [(dx / d) * push, (dy / d) * push];
}

function moveOne(blob: Blob, dt: number, t: number, b: Bounds, pointer: Pointer | null, keep: number, tuning: Tuning): Blob {
  const [fx, fy] = flowAt(blob, t, tuning.flow);
  const [px, py] = pushFrom(blob, pointer, tuning);
  let [vx, vy] = clampSpeed((blob.vx + (fx + px) * dt) * keep, (blob.vy + (fy + py) * dt) * keep);
  let x = blob.x + vx * dt;
  let y = blob.y + vy * dt;
  // Soft walls: a blob may bulge past the edge by half its size, then bounces back.
  const m = blob.r * 0.5;
  if (x < -m) [x, vx] = [-m, Math.abs(vx)];
  if (x > b.w + m) [x, vx] = [b.w + m, -Math.abs(vx)];
  if (y < -m) [y, vy] = [-m, Math.abs(vy)];
  if (y > b.h + m) [y, vy] = [b.h + m, -Math.abs(vy)];
  const r = blob.r + (blob.target - blob.r) * Math.min(1, dt * GROW_RATE);
  return { ...blob, x, y, vx, vy, r };
}

/** Advance the jelly by dt seconds at time t (seconds). */
export function step(
  blobs: readonly Blob[],
  dt: number,
  t: number,
  b: Bounds,
  pointer: Pointer | null,
  tuning: Tuning = JELLY,
): Blob[] {
  const keep = Math.pow(DAMPING, dt * 60);
  const moved = blobs.map((blob) => moveOne(blob, dt, t, b, pointer, keep, tuning));
  return absorb(moved, t, b, tuning.maxScale).filter((blob) => blob.target > 0 || blob.r > DEAD_RADIUS);
}

/** Old droplets inside a bigger blob melt into it, growing it a little (area is conserved). */
function absorb(blobs: readonly Blob[], t: number, b: Bounds, maxScale: number): Blob[] {
  const maxSeed = baseRadius(b) * maxScale;
  const out = [...blobs];
  out.forEach((drop, i) => {
    if (drop.seed || drop.target <= 0 || t - drop.born < ABSORB_AGE_S) return;
    const host = out.findIndex(
      (o, j) => j !== i && o.target > drop.target && Math.hypot(o.x - drop.x, o.y - drop.y) < o.r * 0.7,
    );
    if (host < 0) return;
    const h = out[host];
    out[host] = { ...h, target: Math.min(maxSeed, Math.hypot(h.target, drop.target)) };
    out[i] = { ...drop, target: 0 };
  });
  return out;
}
