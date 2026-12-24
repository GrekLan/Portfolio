import { describe, expect, it } from "vitest";
import { createSurface, heights, splash, stepSurface, surfacePath } from "./liquid";

const run = (s: ReturnType<typeof createSurface>, seconds: number) => {
  let next = s;
  for (let t = 0; t < seconds; t += 1 / 60) next = stepSurface(next, 1 / 60);
  return next;
};

describe("liquid surface", () => {
  it("stays flat when nothing disturbs it", () => {
    const s = run(createSurface(), 1);
    expect(s.h.every((h) => h === 0)).toBe(true);
  });

  it("dips where it is splashed, without changing the input", () => {
    const flat = createSurface();
    const hit = splash(flat, 0.5, 100);
    expect(flat.v.every((v) => v === 0)).toBe(true);
    const after = stepSurface(hit, 1 / 60);
    const mid = Math.round((after.h.length - 1) / 2);
    expect(after.h[mid]).toBeGreaterThan(0);
  });

  it("spreads a splash outward as a travelling wave", () => {
    const s = run(splash(createSurface(), 0.5, 200), 0.25);
    // About 49 columns/s: after a quarter second the ripple has reached 8 columns out.
    const mid = Math.round((s.h.length - 1) / 2);
    expect(Math.abs(s.h[mid - 8])).toBeGreaterThan(0.05);
    expect(s.h[mid - 8]).toBeCloseTo(s.h[mid + 8], 6);
  });

  it("settles back to rest", () => {
    const s = run(splash(createSurface(), 0.3, 300), 6);
    expect(Math.max(...s.h.map(Math.abs))).toBeLessThan(0.5);
  });

  it("keeps heights bounded under a huge impulse", () => {
    const s = run(splash(createSurface(), 0.5, 1e6), 0.5);
    expect(s.h.every((h) => Number.isFinite(h) && Math.abs(h) <= 34)).toBe(true);
  });

  it("adds ambient swell and draws a closed path", () => {
    const ys = heights(createSurface(8), 1, 1);
    expect(ys.some((y) => y !== 0)).toBe(true);
    const d = surfacePath(ys, 0, 100, 50);
    expect(d.startsWith("M 0.0")).toBe(true);
    expect(d.endsWith("Z")).toBe(true);
  });
});
