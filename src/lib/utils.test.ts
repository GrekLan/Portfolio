import { describe, expect, it } from "vitest";
import {
  buildMailto,
  createKonamiMatcher,
  detectLowEnd,
  formatNumber,
  combineProgress,
  formatIst,
  KONAMI_SEQUENCE,
  repel,
  validateContact,
} from "./utils";
import { chapters, credits, links, missions, nav, rankings, rollPool, skills } from "@/data/content";

describe("createKonamiMatcher", () => {
  it("fires only after the full sequence", () => {
    const match = createKonamiMatcher();
    const results = KONAMI_SEQUENCE.map((k) => match(k));
    expect(results.slice(0, -1).every((r) => r === false)).toBe(true);
    expect(results.at(-1)).toBe(true);
  });

  it("recovers from a wrong key and restarts on the first key", () => {
    const match = createKonamiMatcher();
    match("ArrowUp");
    match("x");
    const results = KONAMI_SEQUENCE.map((k) => match(k));
    expect(results.at(-1)).toBe(true);
  });

  it("handles a repeated first key mid-sequence", () => {
    const match = createKonamiMatcher();
    match("ArrowUp");
    match("ArrowUp");
    match("ArrowUp"); // breaks the sequence but counts as a fresh start
    const rest = KONAMI_SEQUENCE.slice(1).map((k) => match(k));
    expect(rest.at(-1)).toBe(true);
  });
});

describe("validateContact", () => {
  const good = { name: "Test User", email: "test@example.com", message: "Let's build something sharp." };

  it("accepts a valid vow", () => {
    expect(validateContact(good)).toEqual({});
  });

  it("flags each invalid field", () => {
    const errors = validateContact({ name: " ", email: "bad@", message: "hi" });
    expect(Object.keys(errors).sort()).toEqual(["email", "message", "name"]);
  });

  it("rejects overly long messages", () => {
    expect(validateContact({ ...good, message: "x".repeat(2001) }).message).toBeDefined();
  });
});

describe("buildMailto", () => {
  it("encodes subject and body", () => {
    const url = buildMailto("a@b.co", { name: "A & B", email: "x@y.io", message: "Hi?" });
    expect(url.startsWith("mailto:a@b.co?subject=")).toBe(true);
    expect(url).toContain(encodeURIComponent("A & B"));
    expect(url).not.toContain(" ");
  });
});

describe("detectLowEnd", () => {
  it("treats reduced motion, save-data and missing WebGL as low end", () => {
    expect(detectLowEnd({ reducedMotion: true })).toBe(true);
    expect(detectLowEnd({ saveData: true })).toBe(true);
    expect(detectLowEnd({ webgl: false })).toBe(true);
  });

  it("treats software WebGL renderers as low end", () => {
    expect(detectLowEnd({ cores: 8, memory: 8, webgl: true, renderer: "Google SwiftShader" })).toBe(true);
    expect(detectLowEnd({ cores: 8, memory: 8, webgl: true, renderer: "llvmpipe (LLVM 15)" })).toBe(true);
    expect(detectLowEnd({ cores: 8, memory: 8, webgl: true, renderer: "ANGLE (NVIDIA GeForce RTX 3060)" })).toBe(false);
  });

  it("uses cores and memory thresholds", () => {
    expect(detectLowEnd({ cores: 2, memory: 8 })).toBe(true);
    expect(detectLowEnd({ cores: 8, memory: 2 })).toBe(true);
    expect(detectLowEnd({ cores: 8, memory: 8, webgl: true })).toBe(false);
  });
});

describe("formatNumber", () => {
  it("formats with grouping and fixed decimals", () => {
    expect(formatNumber(28969)).toBe("28,969");
    expect(formatNumber(8.2, 2)).toBe("8.20");
  });
});

describe("combineProgress", () => {
  it("weights each download equally", () => {
    expect(combineProgress([{ loaded: 50, total: 100 }, { loaded: 1, total: 1000 }])).toBeCloseTo(0.2505);
  });

  it("counts unknown sizes only once finished", () => {
    expect(combineProgress([{ loaded: 500, total: 0 }])).toBe(0);
    expect(combineProgress([{ loaded: 500, total: 0 }], [true])).toBe(1);
  });

  it("is complete with nothing to load and clamps overshoot", () => {
    expect(combineProgress([])).toBe(1);
    expect(combineProgress([{ loaded: 150, total: 100 }])).toBe(1);
  });
});

describe("repel", () => {
  it("does nothing outside the radius or at the exact centre", () => {
    expect(repel(200, 0, 100, 1)).toEqual({ x: 0, y: 0 });
    expect(repel(0, 0, 100, 1)).toEqual({ x: 0, y: 0 });
  });

  it("pushes away from the cursor, harder when closer", () => {
    const near = repel(10, 0, 100, 1);
    const far = repel(80, 0, 100, 1);
    expect(near.x).toBeGreaterThan(far.x);
    expect(far.x).toBeGreaterThan(0);
    expect(repel(0, -30, 100, 1).y).toBeLessThan(0);
  });
});

describe("formatIst", () => {
  it("formats India time with a 24-hour clock", () => {
    expect(formatIst(new Date("2026-01-01T00:00:00Z"))).toBe("05:30 IST");
  });
});

describe("content integrity", () => {
  it("gives every chapter a bottom-bar hint and a rail glyph", () => {
    for (const c of chapters) {
      expect(c.hint.trim().length).toBeGreaterThan(0);
      expect(c.kanji.length).toBeGreaterThan(0);
    }
  });

  it("starts the chapters with the hero and follows the nav order", () => {
    expect(chapters[0].id).toBe("hero");
    expect(chapters.slice(1).map((c) => c.id)).toEqual(nav.map((n) => n.id));
  });

  it("puts projects in Sukuna's shrine and credits both models", () => {
    expect(nav.find((n) => n.id === "techniques")?.theme).toBe("shrine");
    expect(credits.every((c) => c.href.startsWith("https://sketchfab.com/") && c.license.startsWith("CC BY"))).toBe(true);
  });

  it("has unique nav ids", () => {
    expect(new Set(nav.map((n) => n.id)).size).toBe(nav.length);
  });

  it("points every roll result at a real section", () => {
    const ids = new Set(nav.map((n) => n.id));
    expect(rollPool.every((r) => ids.has(r.target))).toBe(true);
  });

  it("lists all 19 skills once, matching the nav count", () => {
    expect(skills).toHaveLength(19);
    expect(nav.find((n) => n.id === "scroll")?.count).toBe(skills.length);
    expect(new Set(skills.map((s) => s.name)).size).toBe(19);
  });

  it("keeps the resume's key numbers", () => {
    expect(rankings.find((r) => r.label.startsWith("LeetCode"))?.value).toBe(1579);
    expect(missions[0].triad?.map((a) => a.name).sort()).toEqual(["CRUCIBLE", "ENGRAM", "FORGE"]);
    expect(links.every((l) => l.href.startsWith("https://") || l.href.startsWith("mailto:"))).toBe(true);
  });
});
