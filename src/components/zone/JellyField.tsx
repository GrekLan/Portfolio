"use client";

import { useEffect, useRef, type RefObject } from "react";
import { useApp } from "@/context/AppProvider";
import { MAX_BLOBS, baseRadius, seedBlobs, spawn, split, step, type Blob, type Pointer } from "@/lib/jelly";

// Glossy red jelly drawn as metaballs in one fragment shader. The canvas renders at a fraction
// of the screen's resolution (the field is smooth, so nobody can tell) and sticks to the viewport
// only while Sukuna's zone is on screen.

const RENDER_SCALE = 0.5;
const MAX_RENDER_WIDTH = 1100;
const SEED_COUNT = 11;
const HOVER_EVERY_MS = 120;
const DRAG_EVERY_MS = 45;
const MIN_TRAIL_PX = 18;
const BG = [15 / 255, 3 / 255, 4 / 255] as const;
const INTERACTIVE = "a, button, input, textarea, select, label, [role='dialog'], [data-no-jelly]";

const VERT = `
attribute vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }`;

const FRAG = `
precision highp float;
uniform vec2 u_res;
uniform vec3 u_b[${MAX_BLOBS}];
uniform int u_n;
uniform float u_mix;
uniform vec3 u_bg;
void main() {
  vec2 p = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y);
  float f = 0.0;
  vec2 g = vec2(0.0);
  for (int i = 0; i < ${MAX_BLOBS}; i++) {
    if (i >= u_n) break;
    vec3 b = u_b[i];
    vec2 d = p - b.xy;
    float d2 = dot(d, d) + 1.0;
    float v = (b.z * b.z) / d2;
    f += v;
    g -= 2.0 * v / d2 * d;
  }
  // Surface normal of the field seen as a height map; light from the top left (y grows down).
  vec3 n = normalize(vec3(-g * 26.0, 1.0));
  vec3 L = normalize(vec3(-0.45, -0.65, 0.75));
  float diff = max(dot(n, L), 0.0);
  float spec = pow(max(dot(n, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 70.0);
  float rim = pow(1.0 - n.z, 2.0);
  float thick = clamp((f - 1.0) / 3.5, 0.0, 1.0);
  vec3 body = mix(vec3(0.52, 0.03, 0.07), vec3(0.16, 0.005, 0.02), thick);
  vec3 jelly = body * (0.45 + 0.7 * diff) + vec3(1.0, 0.6, 0.58) * spec * 0.9 + vec3(0.9, 0.12, 0.16) * rim * 0.4;
  float edge = smoothstep(0.94, 1.06, f);
  vec3 halo = u_bg + vec3(0.42, 0.02, 0.05) * smoothstep(0.3, 1.0, f) * 0.16;
  vec3 col = mix(halo, jelly, edge);
  gl_FragColor = vec4(mix(u_bg, col, u_mix), 1.0);
}`;

interface GlState {
  readonly gl: WebGLRenderingContext;
  readonly uRes: WebGLUniformLocation | null;
  readonly uB: WebGLUniformLocation | null;
  readonly uN: WebGLUniformLocation | null;
  readonly uMix: WebGLUniformLocation | null;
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
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: "low-power" });
  if (!gl) return null;
  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? "link failed");
  gl.useProgram(prog);
  // One triangle that covers the screen.
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "a_pos");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.uniform3f(gl.getUniformLocation(prog, "u_bg"), BG[0], BG[1], BG[2]);
  return {
    gl,
    uRes: gl.getUniformLocation(prog, "u_res"),
    uB: gl.getUniformLocation(prog, "u_b"),
    uN: gl.getUniformLocation(prog, "u_n"),
    uMix: gl.getUniformLocation(prog, "u_mix"),
  };
}

function render(s: GlState, blobs: readonly Blob[], scale: number, mix: number): void {
  const { gl } = s;
  const data = new Float32Array(MAX_BLOBS * 3);
  const n = Math.min(blobs.length, MAX_BLOBS);
  for (let i = 0; i < n; i += 1) {
    data[i * 3] = blobs[i].x * scale;
    data[i * 3 + 1] = blobs[i].y * scale;
    data[i * 3 + 2] = Math.max(0, blobs[i].r) * scale;
  }
  gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
  gl.uniform2f(s.uRes, gl.drawingBufferWidth, gl.drawingBufferHeight);
  gl.uniform3fv(s.uB, data);
  gl.uniform1i(s.uN, n);
  gl.uniform1f(s.uMix, mix);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

/**
 * The jelly layer. Put it first inside a `relative` zone: it sticks to the viewport for the
 * zone's height. Pointer input is read from `zoneRef`, so content above it stays clickable:
 * hovering sheds droplets, dragging leaves a trail, and a click splits the nearest blob.
 */
export function JellyField({ zoneRef, intensity }: { zoneRef: RefObject<HTMLElement>; intensity: number }) {
  const { reducedMotion } = useApp();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mixRef = useRef(intensity);
  mixRef.current = intensity;

  useEffect(() => {
    const canvas = canvasRef.current;
    const zone = zoneRef.current;
    if (!canvas || !zone) return;
    let gls: GlState | null = null;
    try {
      gls = setup(canvas);
    } catch (err) {
      console.error("Jelly shader failed; the zone keeps its plain background", err);
    }
    if (!gls) {
      canvas.style.display = "none";
      return;
    }
    const glState = gls;

    let bounds = { w: 1, h: 1 };
    let scale = RENDER_SCALE;
    let blobs: Blob[] = [];
    let pointer: Pointer | null = null;
    let lastSpawn = performance.now();
    let lastTrail = { x: -999, y: -999 };
    let down = false;
    let visible = false;
    let raf = 0;
    let last = performance.now();
    let mix = mixRef.current;
    const t0 = performance.now();
    const seconds = () => (performance.now() - t0) / 1000;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      bounds = { w: Math.max(1, rect.width), h: Math.max(1, rect.height) };
      scale = Math.min(RENDER_SCALE, MAX_RENDER_WIDTH / bounds.w);
      canvas.width = Math.round(bounds.w * scale);
      canvas.height = Math.round(bounds.h * scale);
      if (blobs.length === 0) blobs = seedBlobs(bounds, SEED_COUNT);
      render(glState, blobs, scale, mix);
    };

    const local = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    const blocked = (e: PointerEvent) => Boolean((e.target as HTMLElement | null)?.closest?.(INTERACTIVE));

    const onMove = (e: PointerEvent) => {
      const p = local(e);
      pointer = p;
      if (reducedMotion || blocked(e)) return;
      const now = performance.now();
      const every = down ? DRAG_EVERY_MS : HOVER_EVERY_MS;
      if (now - lastSpawn < every || Math.hypot(p.x - lastTrail.x, p.y - lastTrail.y) < MIN_TRAIL_PX) return;
      const secs = (now - lastSpawn) / 1000;
      const fresh = lastTrail.x < -900;
      const vx = fresh ? 0 : (p.x - lastTrail.x) / secs;
      const vy = fresh ? 0 : (p.y - lastTrail.y) / secs;
      lastSpawn = now;
      lastTrail = p;
      const r = baseRadius(bounds) * (down ? 0.42 : 0.3);
      blobs = spawn(blobs, { x: p.x, y: p.y, vx, vy }, r, seconds());
    };
    const onDown = (e: PointerEvent) => {
      down = true;
      if (reducedMotion || blocked(e)) return;
      const p = local(e);
      lastTrail = p;
      blobs = split(blobs, p.x, p.y, seconds(), baseRadius(bounds) * 0.32);
    };
    const onUp = () => {
      down = false;
    };
    const onLeave = () => {
      pointer = null;
      down = false;
      lastTrail = { x: -999, y: -999 };
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      mix += (mixRef.current - mix) * Math.min(1, dt * 2.5);
      blobs = step(blobs, dt, seconds(), bounds, pointer);
      render(glState, blobs, scale, mix);
      raf = requestAnimationFrame(frame);
    };
    const run = () => {
      cancelAnimationFrame(raf);
      if (!visible || document.hidden || reducedMotion) {
        mix = mixRef.current;
        render(glState, blobs, scale, mix);
        return;
      }
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      run();
    });
    io.observe(zone);
    resize();
    zone.addEventListener("pointermove", onMove, { passive: true });
    zone.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    zone.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", run);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      zone.removeEventListener("pointermove", onMove);
      zone.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      zone.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", run);
      glState.gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [zoneRef, reducedMotion]);

  return (
    // The absolute track is exactly as tall as the zone, so the sticky canvas stops at the zone's end.
    // (A negative margin on the sticky box would let it run a full screen into the next chapter.)
    <div aria-hidden className="pointer-events-none absolute inset-0 z-0">
      <div className="sticky top-0 h-screen max-h-full w-full overflow-hidden">
        <canvas ref={canvasRef} className="block h-full w-full" />
      </div>
    </div>
  );
}
