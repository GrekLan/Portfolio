"use client";

import { useEffect, useRef } from "react";
import { useApp } from "@/context/AppProvider";
import { audio } from "@/lib/audio";
import { baseRadius, nearest, seedBlobs, spawn, split, step, type Blob, type Pointer, type Tuning } from "@/lib/jelly";
import { isTap } from "@/lib/seal";

// Gojo's Unlimited Void behind the dark chapters: an endless starfield drifting in three parallax
// layers, and black holes that bend the starlight around them. Hover draws the holes toward the
// cursor; press and hold grows a new one; drag while holding leaves a trail of them; tap a hole
// to split it in two. Sukuna's zone draws its own jelly over this, and the paper chapters cover it.

const HOLES: Tuning = { cap: 10, flow: 7, push: -420, reach: 260, maxScale: 1.8 };
const MAX_HOLES = 12;
const SEED_HOLES = 3;
const SEED_SCALE = 0.55;
const HOLD_GROW_PER_S = 0.9;
const HOLD_MAX_SCALE = 1.5;
const TRAIL_EVERY_MS = 170;
const TRAIL_MIN_PX = 70;
const RENDER_SCALE = 0.75;
// Phones have dense screens and small GPUs: the soft space background renders at half size there.
const PHONE_RENDER_SCALE = 0.5;
const PHONE_MAX_WIDTH = 767;
const BREATH = 0.04;
const INTERACTIVE = "a, button, input, textarea, select, label, [role='dialog'], [data-no-void]";

const VERT = `
attribute vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }`;

const FRAG = `
precision highp float;
uniform vec2 u_res;
uniform float u_t;
uniform float u_scroll;
uniform float u_scale;
uniform vec3 u_h[${MAX_HOLES}];
uniform int u_n;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}
// One layer of stars: at most one per grid cell, twinkling at its own pace. The brightest few
// in a layer get four-point diffraction spikes.
vec3 stars(vec2 p, float cell, float density, float size, float spikes) {
  vec2 g = p / cell;
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float h = hash(id);
  if (h > density) return vec3(0.0);
  vec2 o = (vec2(hash(id + 3.1), hash(id + 7.7)) - 0.5) * 0.7;
  vec2 d = (f - o) * cell;
  float tw = 0.55 + 0.45 * sin(u_t * (0.8 + h * 3.0) + h * 40.0);
  vec3 tint = mix(vec3(0.7, 0.82, 1.0), vec3(1.0, 0.93, 0.84), hash(id + 1.3));
  float core = smoothstep(size, 0.0, length(d));
  float spike = 0.0;
  if (h < density * spikes) {
    spike = (exp(-abs(d.x) * 1.6) * exp(-abs(d.y) * 0.12) + exp(-abs(d.y) * 1.6) * exp(-abs(d.x) * 0.12)) * 0.45;
  }
  return tint * (core + spike) * tw;
}
// Faraway galaxies: a few soft, tilted ellipses with a bright core.
vec3 galaxies(vec2 p) {
  float cell = 620.0;
  vec2 id = floor(p / cell);
  float h = hash(id + 11.0);
  if (h > 0.3) return vec3(0.0);
  vec2 c = (id + 0.2 + 0.6 * vec2(hash(id + 2.0), hash(id + 5.0))) * cell;
  vec2 d = p - c;
  float a = h * 31.0;
  d = mat2(cos(a), -sin(a), sin(a), cos(a)) * d;
  float e = length(d * vec2(1.0, 3.2));
  float body = exp(-e / (7.0 + h * 10.0));
  return mix(vec3(0.55, 0.65, 1.0), vec3(1.0, 0.8, 0.7), hash(id + 9.0)) * (body * 0.35 + exp(-length(d) / 2.0) * 0.5);
}
// A shooting star every few seconds, from a random point in a random direction.
vec3 meteor(vec2 p) {
  float period = 6.5;
  float k = floor(u_t / period);
  float life = fract(u_t / period) * period;
  if (life > 0.9) return vec3(0.0);
  vec2 start = vec2(hash(vec2(k, 1.0)), hash(vec2(k, 2.0)) * 0.6) * u_res / u_scale;
  float ang = 0.35 + hash(vec2(k, 3.0)) * 0.6;
  vec2 dir = vec2(cos(ang), sin(ang));
  vec2 head = start + dir * life * 900.0;
  vec2 d = p - head;
  float along = dot(d, -dir);
  float across = abs(dot(d, vec2(-dir.y, dir.x)));
  float tail = smoothstep(220.0, 0.0, along) * step(0.0, along) * exp(-across * 1.4);
  return vec3(0.85, 0.92, 1.0) * tail * (1.0 - life / 0.9);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y) / u_scale;
  vec2 q = p;
  // The holes as one fluid field: nearby horizons bridge and merge like liquid.
  float field = 0.0;
  // Swirl direction and size, blended across holes by influence so the disk has no seams.
  vec2 dirSum = vec2(0.0);
  float rSum = 0.0;
  float wSum = 0.0;
  for (int i = 0; i < ${MAX_HOLES}; i++) {
    if (i >= u_n) break;
    vec3 h = u_h[i];
    vec2 d = p - h.xy;
    float d2 = dot(d, d) + 1.0;
    float r = max(h.z, 0.001);
    float v = r * r / d2;
    field += v;
    // Gravitational lensing: light from behind each hole is bent around it.
    q -= d * (r * r * 1.5) / d2;
    float wv = v * v;
    dirSum += d / sqrt(d2) * wv;
    rSum += r * wv;
    wSum += wv;
  }
  float shade = 1.0 - smoothstep(0.9, 1.05, field);

  vec2 sp = q + vec2(0.0, -u_scroll * 0.05);
  vec3 col = vec3(0.035, 0.04, 0.05);
  // Two-tone nebula, domain-warped so it flows, with darker dust lanes through it.
  vec2 w = sp * 0.0012 + vec2(u_t * 0.004, 0.0);
  vec2 warp = vec2(fbm(w + vec2(0.0, u_t * 0.01)), fbm(w + vec2(5.2, 1.3)));
  float neb = fbm(w + warp * 1.6);
  float lanes = fbm(w * 2.4 + warp * 2.0 + 7.0);
  vec3 nebCol = mix(vec3(0.05, 0.07, 0.2), vec3(0.11, 0.06, 0.2), warp.x);
  nebCol = mix(nebCol, vec3(0.04, 0.12, 0.16), smoothstep(0.5, 0.8, warp.y));
  col += nebCol * smoothstep(0.42, 0.95, neb) * (1.0 - 0.7 * smoothstep(0.5, 0.75, lanes));
  col += galaxies(sp + vec2(u_t * 1.5, 0.0));
  col += stars(q + vec2(u_t * 1.5, -u_scroll * 0.015), 26.0, 0.5, 0.7, 0.0) * 0.35;
  col += stars(q + vec2(u_t * 3.0, -u_scroll * 0.03), 70.0, 0.32, 1.1, 0.0);
  col += stars(q + vec2(u_t * 7.0, -u_scroll * 0.09), 140.0, 0.26, 1.5, 0.1) * 0.9;
  col += stars(q + vec2(u_t * 12.0, -u_scroll * 0.18), 260.0, 0.22, 2.2, 0.25);
  col += meteor(p);

  // Accretion: a turbulent disk that follows the merged shape, brighter where it spins toward us,
  // and a thin photon ring hugging the horizon.
  vec3 glow = vec3(0.0);
  if (u_n > 0) {
    float domR = rSum / max(wSum, 1e-6);
    float ang = atan(dirSum.y, dirSum.x);
    // Sampled on a circle, so the noise wraps around the hole without a seam; it turns over time.
    float spin = ang - u_t * (0.35 + 18.0 / domR);
    float flowN = fbm(vec2(cos(spin), sin(spin)) * 1.9 + vec2(field * 4.0 - u_t * 0.25, 0.0));
    float disk = exp(-pow((field - 0.42) / 0.16, 2.0)) * (0.35 + 0.9 * flowN);
    float beam = 0.55 + 0.45 * cos(ang + 0.7);
    glow += mix(vec3(0.3, 0.5, 1.0), vec3(0.85, 0.9, 1.0), flowN) * disk * beam * 0.75;
    glow += vec3(0.85, 0.93, 1.0) * exp(-pow((field - 0.86) / 0.05, 2.0)) * 0.7;
    glow += vec3(0.2, 0.35, 0.8) * smoothstep(0.05, 0.4, field) * 0.08;
  }
  gl_FragColor = vec4((col + glow) * shade, 1.0);
}`;

type UniformName = "res" | "t" | "scroll" | "scale" | "h" | "n";

interface GlState {
  readonly gl: WebGLRenderingContext;
  readonly u: Record<UniformName, WebGLUniformLocation | null>;
}

interface Hold {
  readonly born: number;
  readonly at: { x: number; y: number };
  readonly t: number;
  readonly id: number;
  /** Index of the hole the press started on, or -1 for empty space. */
  readonly onHole: number;
}

function compile(gl: WebGLRenderingContext, type: number, src: string): WebGLShader {
  const sh = gl.createShader(type);
  if (!sh) throw new Error("createShader failed");
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? "shader compile failed");
  return sh;
}

function setup(canvas: HTMLCanvasElement): GlState | null {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
  if (!gl) return null;
  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? "link failed");
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "a_pos");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const at = (n: string) => gl.getUniformLocation(prog, n);
  return { gl, u: { res: at("u_res"), t: at("u_t"), scroll: at("u_scroll"), scale: at("u_scale"), h: at("u_h"), n: at("u_n") } };
}

function render(s: GlState, holes: readonly Blob[], t: number, scale: number): void {
  const { gl, u } = s;
  const data = new Float32Array(MAX_HOLES * 3);
  const n = Math.min(holes.length, MAX_HOLES);
  for (let i = 0; i < n; i += 1) {
    data[i * 3] = holes[i].x;
    data[i * 3 + 1] = holes[i].y;
    // A slow breath, each hole on its own phase.
    data[i * 3 + 2] = Math.max(0, holes[i].r) * (1 + BREATH * Math.sin(t * 1.3 + holes[i].phase));
  }
  gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
  gl.uniform2f(u.res, gl.drawingBufferWidth, gl.drawingBufferHeight);
  gl.uniform1f(u.t, t);
  gl.uniform1f(u.scroll, window.scrollY);
  gl.uniform1f(u.scale, scale);
  gl.uniform3fv(u.h, data);
  gl.uniform1i(u.n, n);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

/** Interactions only count over Gojo's dark chapters, where the field is actually visible. */
const inVoid = () => (document.documentElement.dataset.zone ?? "void") === "void";

/** The hole being held grows and follows the pointer. */
function growHeld(holes: readonly Blob[], hold: Hold, pointer: Pointer, base: number, dt: number): Blob[] {
  const follow = Math.min(1, dt * 12);
  const max = base * HOLD_MAX_SCALE;
  return holes.map((b) =>
    b.born === hold.born && !b.seed
      ? {
          ...b,
          x: b.x + (pointer.x - b.x) * follow,
          y: b.y + (pointer.y - b.y) * follow,
          target: Math.min(max, b.target + base * HOLD_GROW_PER_S * dt),
        }
      : b,
  );
}

export function VoidField() {
  const { reducedMotion } = useApp();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let gls: GlState | null = null;
    try {
      gls = setup(canvas);
    } catch (err) {
      console.error("Void shader failed; the page keeps its plain background", err);
    }
    if (!gls) {
      canvas.style.display = "none";
      return;
    }
    const glState = gls;

    let bounds = { w: 1, h: 1 };
    // Where the canvas really sits on screen. On phones the window's size and the fixed canvas's
    // size differ by the address bar, so touches are mapped through this, never through window.
    let origin = { x: 0, y: 0 };
    let scale = RENDER_SCALE;
    let holes: Blob[] = [];
    let pointer: Pointer | null = null;
    let hold: Hold | null = null;
    let lastTrail = { x: 0, y: 0, t: 0 };
    let raf = 0;
    let last = performance.now();
    const t0 = performance.now();
    const seconds = () => (performance.now() - t0) / 1000;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      bounds = { w: Math.max(1, rect.width), h: Math.max(1, rect.height) };
      origin = { x: rect.left, y: rect.top };
      const phone = bounds.w <= PHONE_MAX_WIDTH;
      scale = Math.min(window.devicePixelRatio || 1, phone ? 1 : 1.5) * (phone ? PHONE_RENDER_SCALE : RENDER_SCALE);
      canvas.width = Math.round(bounds.w * scale);
      canvas.height = Math.round(bounds.h * scale);
      if (holes.length === 0) {
        holes = seedBlobs(bounds, SEED_HOLES).map((h) => ({ ...h, r: h.r * SEED_SCALE, target: h.target * SEED_SCALE }));
      }
      render(glState, holes, seconds(), scale);
    };

    const blocked = (e: PointerEvent) => !inVoid() || Boolean((e.target as HTMLElement | null)?.closest?.(INTERACTIVE));

    const at = (e: PointerEvent) => ({ x: e.clientX - origin.x, y: e.clientY - origin.y });

    const onMove = (e: PointerEvent) => {
      const p = at(e);
      pointer = inVoid() ? { x: p.x, y: p.y } : null;
      if (!hold || e.pointerId !== hold.id || hold.onHole >= 0) return;
      // Dragging while holding leaves new black holes along the path.
      const now = performance.now();
      if (now - lastTrail.t < TRAIL_EVERY_MS || Math.hypot(p.x - lastTrail.x, p.y - lastTrail.y) < TRAIL_MIN_PX) return;
      lastTrail = { x: p.x, y: p.y, t: now };
      holes = spawn(holes, { x: p.x, y: p.y }, baseRadius(bounds) * 0.32, seconds(), Math.random, HOLES);
      audio.pop();
    };

    const onDown = (e: PointerEvent) => {
      if (reducedMotion || e.button !== 0 || blocked(e)) return;
      const p = at(e);
      const i = nearest(holes, p.x, p.y);
      const onHole = i >= 0 && Math.hypot(holes[i].x - p.x, holes[i].y - p.y) < holes[i].r * 1.4 ? i : -1;
      const born = seconds();
      hold = { born, at: { x: p.x, y: p.y }, t: performance.now(), id: e.pointerId, onHole };
      // Holding and dragging through space should not select the text it passes over.
      document.documentElement.classList.add("void-holding");
      lastTrail = { x: p.x, y: p.y, t: performance.now() };
      // Pressing empty space starts a new hole that grows for as long as the press lasts.
      if (onHole < 0) holes = spawn(holes, { x: p.x, y: p.y }, baseRadius(bounds) * 0.3, born, Math.random, HOLES);
    };

    const onUp = (e: PointerEvent) => {
      const p = at(e);
      // A finger lifted off the glass is no longer anywhere: stop pulling holes toward it.
      if (e.pointerType !== "mouse") pointer = null;
      const h = hold;
      if (!h || e.pointerId !== h.id) return;
      hold = null;
      document.documentElement.classList.remove("void-holding");
      // A quick tap on a hole splits it in two.
      if (h.onHole >= 0 && isTap(h.at, { x: p.x, y: p.y }, performance.now() - h.t)) {
        holes = split(holes, p.x, p.y, seconds(), 0, Math.random, HOLES, 0);
        audio.pop();
      }
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      // Sukuna's zone covers the screen with its own jelly: skip the work underneath.
      if (document.documentElement.dataset.zone !== "shrine") {
        if (hold && hold.onHole < 0 && pointer) holes = growHeld(holes, hold, pointer, baseRadius(bounds), dt);
        // While growing a new hole, the others are not pulled into the cursor.
        holes = step(holes, dt, seconds(), bounds, hold && hold.onHole < 0 ? null : pointer, HOLES);
        render(glState, holes, seconds(), scale);
      }
      raf = requestAnimationFrame(frame);
    };
    const run = () => {
      cancelAnimationFrame(raf);
      if (document.hidden) return;
      if (reducedMotion) {
        render(glState, holes, 0, scale);
        return;
      }
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const onScroll = () => {
      if (reducedMotion) render(glState, holes, 0, scale);
    };

    resize();
    run();
    window.addEventListener("resize", resize);
    // The canvas also changes size without a window resize (the phone address bar sliding away).
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointercancel", onUp, { passive: true });
    document.addEventListener("visibilitychange", run);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      document.removeEventListener("visibilitychange", run);
      document.documentElement.classList.remove("void-holding");
      glState.gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [reducedMotion]);

  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none fixed inset-0 z-0 h-full w-full" />;
}
