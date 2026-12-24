import { describe, expect, it } from "vitest";
import { MAX_BLOBS, baseRadius, liveCount, nearest, seedBlobs, spawn, split, step, type Blob } from "./jelly";
import {
  arc,
  dodge,
  inMouth,
  initialFingers,
  isBroken,
  isTap,
  nextFree,
  sealedCount,
  withState,
} from "./seal";

const BOUNDS = { w: 1200, h: 800 };

/** Deterministic pseudo-random sequence for repeatable tests. */
function seeded(start = 1): () => number {
  let s = start;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

describe("jelly", () => {
  it("seeds blobs spread down the whole height", () => {
    const blobs = seedBlobs(BOUNDS, 10, seeded());
    expect(blobs).toHaveLength(10);
    expect(blobs.every((b) => b.seed && b.y >= 0 && b.y <= BOUNDS.h)).toBe(true);
    expect(Math.max(...blobs.map((b) => b.y))).toBeGreaterThan(BOUNDS.h / 2);
  });

  it("spawns a droplet that grows from small toward its target radius", () => {
    const before = seedBlobs(BOUNDS, 4, seeded());
    const after = spawn(before, { x: 100, y: 100 }, 20, 1, seeded(3));
    expect(after).toHaveLength(5);
    expect(before).toHaveLength(4);
    const drop = after[4];
    expect(drop.seed).toBe(false);
    expect(drop.r).toBeLessThan(drop.target);
  });

  it("never keeps more live blobs than the shader can draw", () => {
    let blobs: Blob[] = seedBlobs(BOUNDS, 12, seeded());
    const rand = seeded(7);
    for (let i = 0; i < 80; i += 1) blobs = spawn(blobs, { x: i, y: i }, 18, i, rand);
    expect(liveCount(blobs)).toBe(MAX_BLOBS);
    // Seeds outlive droplets when the cap bites.
    expect(blobs.filter((b) => b.seed && b.target > 0)).toHaveLength(12);
  });

  it("splits the nearest blob into two halves with the same total area", () => {
    const blobs = seedBlobs(BOUNDS, 6, seeded());
    const i = nearest(blobs, 300, 300);
    const src = blobs[i];
    const after = split(blobs, 300, 300, 2, 12, seeded(5));
    const halves = after.filter((b) => b.born === 2 && b.seed);
    expect(halves).toHaveLength(2);
    const area = halves.reduce((sum, b) => sum + b.target ** 2, 0);
    expect(area).toBeCloseTo(src.target ** 2, 6);
    expect(after.length).toBe(blobs.length + 1 + 3);
  });

  it("keeps blobs near the bounds and pushes them away from the pointer", () => {
    const blob: Blob = { x: 600, y: 400, vx: 0, vy: 0, r: 60, target: 60, phase: 0, born: 0, seed: true };
    let blobs: Blob[] = [blob];
    for (let i = 0; i < 120; i += 1) blobs = step(blobs, 1 / 60, i / 60, BOUNDS, { x: 560, y: 400 });
    expect(blobs[0].x).toBeGreaterThan(600);
    for (let i = 0; i < 2000; i += 1) blobs = step(blobs, 1 / 30, i / 30, BOUNDS, null);
    const m = blobs[0].r * 0.5;
    expect(blobs[0].x).toBeGreaterThanOrEqual(-m);
    expect(blobs[0].x).toBeLessThanOrEqual(BOUNDS.w + m);
    expect(blobs[0].y).toBeGreaterThanOrEqual(-m);
    expect(blobs[0].y).toBeLessThanOrEqual(BOUNDS.h + m);
  });

  it("absorbs an old droplet into a bigger blob it sits inside", () => {
    const host: Blob = { x: 500, y: 400, vx: 0, vy: 0, r: 80, target: 80, phase: 0, born: 0, seed: true };
    const drop: Blob = { ...host, r: 20, target: 20, born: 0, seed: false };
    const after = step([host, drop], 1 / 60, 5, BOUNDS, null);
    expect(after[0].target).toBeCloseTo(Math.min(baseRadius(BOUNDS) * 1.35, Math.hypot(80, 20)), 6);
    expect(after[1]?.target ?? 0).toBe(0);
  });

  it("removes blobs that have shrunk away", () => {
    const gone: Blob = { x: 1, y: 1, vx: 0, vy: 0, r: 0.5, target: 0, phase: 0, born: 0, seed: false };
    expect(step([gone], 1 / 60, 0, BOUNDS, null)).toHaveLength(0);
  });
});

describe("seal", () => {
  it("breaks only when all five fingers are sealed", () => {
    let states = initialFingers(5);
    expect(isBroken(states)).toBe(false);
    for (let i = 0; i < 4; i += 1) states = withState(states, i, "sealed");
    expect(sealedCount(states)).toBe(4);
    expect(isBroken(states)).toBe(false);
    expect(nextFree(states)).toBe(4);
    states = withState(states, 4, "sealed");
    expect(isBroken(states)).toBe(true);
    expect(nextFree(states)).toBe(-1);
  });

  it("does not mutate the states it is given", () => {
    const states = initialFingers(3);
    withState(states, 1, "flying");
    expect(states).toEqual(["free", "free", "free"]);
  });

  it("skips fingers already flying when summoning the next one", () => {
    expect(nextFree(["sealed", "flying", "free"])).toBe(2);
    expect(nextFree(["sealed", "held", "free"])).toBe(1);
  });

  it("tells a tap from a drag", () => {
    expect(isTap({ x: 0, y: 0 }, { x: 4, y: 3 }, 120)).toBe(true);
    expect(isTap({ x: 0, y: 0 }, { x: 40, y: 0 }, 120)).toBe(false);
    expect(isTap({ x: 0, y: 0 }, { x: 0, y: 0 }, 900)).toBe(false);
  });

  it("accepts a drop only inside the case's mouth", () => {
    expect(inMouth({ x: 0.3, y: 0.2 }, { x: 0, y: 0 }, 0.5)).toBe(true);
    expect(inMouth({ x: 0.6, y: 0 }, { x: 0, y: 0 }, 0.5)).toBe(false);
  });

  it("makes fingers dodge away from a near pointer and ignore a far one", () => {
    const push = dodge({ x: 1, y: 0 }, { x: 0.5, y: 0 }, 1, 2);
    expect(push.x).toBeGreaterThan(0);
    expect(push.y).toBe(0);
    expect(dodge({ x: 3, y: 0 }, { x: 0, y: 0 }, 1, 2)).toEqual({ x: 0, y: 0 });
    expect(dodge({ x: 0, y: 0 }, null, 1, 2)).toEqual({ x: 0, y: 0 });
  });

  it("flies along an arc that starts and ends on its endpoints and rises in between", () => {
    const a = { x: -2, y: 0 };
    const b = { x: 0, y: -1 };
    expect(arc(a, b, 1, 0)).toEqual(a);
    expect(arc(a, b, 1, 1)).toEqual(b);
    expect(arc(a, b, 1, 0.5).y).toBeGreaterThan(0);
  });
});

describe("black holes (jelly physics, attracting tuning)", () => {
  const HOLES = { cap: 6, flow: 6, push: -500, reach: 300, maxScale: 2 };

  it("pulls holes toward the pointer instead of pushing them away", () => {
    const hole: Blob = { x: 600, y: 400, vx: 0, vy: 0, r: 30, target: 30, phase: 0, born: 0, seed: true };
    let holes: Blob[] = [hole];
    for (let i = 0; i < 60; i += 1) holes = step(holes, 1 / 60, i / 60, BOUNDS, { x: 760, y: 400 }, HOLES);
    expect(holes[0].x).toBeGreaterThan(600);
  });

  it("caps the number of holes by the tuning, not the jelly's cap", () => {
    let holes: Blob[] = seedBlobs(BOUNDS, 3, seeded());
    const rand = seeded(9);
    for (let i = 0; i < 20; i += 1) holes = spawn(holes, { x: i, y: i }, 10, i, rand, HOLES);
    expect(liveCount(holes)).toBe(6);
  });

  it("splits a clicked hole without spraying droplets when asked for none", () => {
    const holes = seedBlobs(BOUNDS, 3, seeded());
    expect(split(holes, 200, 200, 1, 10, seeded(2), HOLES, 0)).toHaveLength(4);
  });
});
