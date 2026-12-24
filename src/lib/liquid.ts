// A 1D liquid surface: a row of columns joined by springs, so a disturbance at one point travels
// outward as real waves, reflects off the ends and dies away. Pure functions; the caller owns time.

export interface Surface {
  /** Height offset of each column (positive is down, as in SVG). */
  readonly h: readonly number[];
  /** Vertical speed of each column. */
  readonly v: readonly number[];
}

export const COLUMNS = 72;
const WAVE_SPEED2 = 2400; // how fast ripples spread, in columns² per s²
const RESTORE = 6; // pull of each column back to the rest level
const DAMPING = 1.4;
const SUBSTEPS = 4;
const MAX_HEIGHT = 34;

export function createSurface(n = COLUMNS): Surface {
  return { h: new Array<number>(n).fill(0), v: new Array<number>(n).fill(0) };
}

function substep(s: Surface, dt: number): Surface {
  const n = s.h.length;
  const v = s.v.map((vi, i) => {
    const left = s.h[Math.max(0, i - 1)];
    const right = s.h[Math.min(n - 1, i + 1)];
    const acc = WAVE_SPEED2 * (left + right - 2 * s.h[i]) - RESTORE * s.h[i] - DAMPING * vi;
    return vi + acc * dt;
  });
  const h = s.h.map((hi, i) => Math.max(-MAX_HEIGHT, Math.min(MAX_HEIGHT, hi + v[i] * dt)));
  return { h, v };
}

/** Advances the surface by dt seconds. */
export function stepSurface(s: Surface, dt: number): Surface {
  const sub = Math.min(dt, 0.05) / SUBSTEPS;
  let next = s;
  for (let i = 0; i < SUBSTEPS; i += 1) next = substep(next, sub);
  return next;
}

/** Pushes the surface at x (0..1 across its width): a positive impulse dips it, launching waves. */
export function splash(s: Surface, x: number, impulse: number, radius = 2): Surface {
  const n = s.h.length;
  const centre = Math.round(Math.max(0, Math.min(1, x)) * (n - 1));
  const v = s.v.map((vi, i) => {
    const d = Math.abs(i - centre);
    return d > radius ? vi : vi + impulse * (1 - d / (radius + 1));
  });
  return { h: s.h, v };
}

/** Column heights plus slow ambient swells, so a resting surface still breathes. */
export function heights(s: Surface, t: number, swell: number, phase = 0): number[] {
  const n = s.h.length;
  return s.h.map((hi, i) => {
    const u = i / (n - 1);
    return hi + swell * (5.5 * Math.sin(u * 9 + t * 1.6 + phase) + 3 * Math.sin(u * 23 - t * 2.4 + phase * 2) + 1.2 * Math.sin(u * 51 + t * 3.8));
  });
}

/** A smooth SVG path through the heights, spanning x0..x1; closed down to `bottom` when given. */
export function surfacePath(ys: readonly number[], x0: number, x1: number, bottom?: number): string {
  const n = ys.length;
  const dx = (x1 - x0) / (n - 1);
  const pt = (i: number) => `${(x0 + i * dx).toFixed(1)} ${ys[i].toFixed(2)}`;
  let d = `M ${pt(0)}`;
  for (let i = 1; i < n - 1; i += 1) {
    const mx = x0 + (i + 0.5) * dx;
    const my = (ys[i] + ys[i + 1]) / 2;
    d += ` Q ${pt(i)} ${mx.toFixed(1)} ${my.toFixed(2)}`;
  }
  d += ` L ${pt(n - 1)}`;
  return bottom === undefined ? d : `${d} L ${x1} ${bottom} L ${x0} ${bottom} Z`;
}
