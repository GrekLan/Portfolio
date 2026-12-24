"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createSurface, heights, splash, stepSurface, surfacePath } from "@/lib/liquid";

// The footer's name, cursed: hover and red cursed liquid pours from the pointer into the hollow
// letters. Its surface is simulated: the pour and the pointer's movement make waves that travel,
// reflect and settle. Once brimming it drips from the letters' feet; leave and it drains away.
const W = 1000;
const TOP = -30;
const H = 230;
const BASELINE = 150;
const EMPTY_Y = BASELINE + 8;
// Brimming sits just under the cap height, so the waves stay visible inside the letters.
const FULL_Y = 64;
const FONT_SIZE = 150;
const NAME_WIDTH = W - 20;
// How far inside the outline the inner border sits.
const INSET = 5;
// Heavy condensed capitals, drawn hollow: an outer outline and a second line inset inside it.
const NAME_FONT = { fontFamily: "var(--font-cond), Impact, sans-serif", fontWeight: 800, textTransform: "uppercase" } as const;
const FILL_PER_S = 0.75;
const DRAIN_PER_S = 1.1;
const DRIP_X = [48, 152, 262, 371, 468, 652, 768, 905];
const X0 = -20;
const X1 = W + 20;
const DEPTH = H; // the liquid body reaches well below the letters
const POUR_FORCE = 620; // per second, where the stream lands
const STIR = 0.12; // pointer speed (units/s) to splash impulse
const MAX_STIR = 160;
const ENTRY_SPLASH = 320;
// Bubbles suspended in the liquid: x, radius, rise duration (s), delay (s).
const BUBBLES: readonly [number, number, number, number][] = [
  [70, 3, 3.4, 0], [190, 2, 4.1, 1.2], [300, 4, 3.8, 0.6], [420, 2.5, 4.6, 2], [540, 3, 3.2, 1.6],
  [610, 2, 4.4, 0.3], [720, 3.5, 3.6, 2.4], [830, 2, 4.2, 0.9], [940, 3, 3.9, 1.9],
];

export function CursedName({ text, reducedMotion }: { text: string; reducedMotion: boolean }) {
  const id = useId().replace(/:/g, "");
  const svgRef = useRef<SVGSVGElement>(null);
  const liquidRef = useRef<SVGGElement>(null);
  const streamRef = useRef<SVGRectElement>(null);
  const target = useRef(0);
  const pointerX = useRef(W / 2);
  const wakeRef = useRef<() => void>(() => undefined);
  const kickRef = useRef(0);
  const frontRef = useRef<SVGPathElement>(null);
  const backRef = useRef<SVGPathElement>(null);
  const lineRef = useRef<SVGPathElement>(null);
  const sheenRef = useRef<SVGPathElement>(null);
  const [awake, setAwake] = useState(false);

  useEffect(() => {
    const svg = svgRef.current;
    const liquid = liquidRef.current;
    const stream = streamRef.current;
    const front = frontRef.current;
    const back = backRef.current;
    const line = lineRef.current;
    const sheen = sheenRef.current;
    if (!svg || !liquid || !stream || !front || !back || !line || !sheen) return;
    let fill = 0;
    let streamX = pointerX.current;
    let lastPointer = pointerX.current;
    let surf = createSurface();
    let last = performance.now();
    let raf = 0;
    const toU = (x: number) => (x - X0) / (X1 - X0);
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const goal = target.current;
      fill = goal > fill ? Math.min(goal, fill + FILL_PER_S * dt) : Math.max(goal, fill - DRAIN_PER_S * dt);
      // Ease the surface: slow at the start of a pour, quick as it brims.
      const eased = fill * fill * (3 - 2 * fill);
      const surface = EMPTY_Y + (FULL_Y - EMPTY_Y) * eased;
      liquid.setAttribute("transform", `translate(0 ${surface.toFixed(2)})`);
      streamX += (pointerX.current - streamX) * Math.min(1, dt * 10);
      const pouring = goal > 0 && fill < 0.999 && !reducedMotion;

      if (!reducedMotion) {
        // Waves: the pour hammers the surface where it lands; moving the pointer stirs it.
        if (pouring) surf = splash(surf, toU(streamX), POUR_FORCE * dt, 1);
        const speed = Math.abs(pointerX.current - lastPointer) / Math.max(dt, 1e-3);
        if (goal > 0 && speed > 30) surf = splash(surf, toU(pointerX.current), Math.min(MAX_STIR, speed * STIR) * dt * 6, 2);
        if (kickRef.current) {
          surf = splash(surf, toU(pointerX.current), kickRef.current, 3);
          kickRef.current = 0;
        }
        surf = stepSurface(surf, dt);
      }
      lastPointer = pointerX.current;
      const swell = reducedMotion ? 0 : Math.min(1, fill * 1.5);
      const t = now / 1000;
      const ys = heights(surf, t, swell);
      front.setAttribute("d", surfacePath(ys, X0, X1, DEPTH));
      line.setAttribute("d", surfacePath(ys, X0, X1));
      sheen.setAttribute("d", surfacePath(ys.map((y) => y + 5), X0, X1));
      // The back layer lags and rides a little higher: depth through the translucency.
      back.setAttribute("d", surfacePath(heights(surf, t - 0.35, swell * 1.3, 1.7).map((y) => y * 0.8 - 5), X0, X1, DEPTH));
      stream.setAttribute("x", (streamX - 3).toFixed(1));
      stream.setAttribute("height", Math.max(0, surface - TOP).toFixed(1));
      stream.style.opacity = pouring ? "1" : "0";
      svg.classList.toggle("is-full", fill > 0.92);
      svg.style.filter = fill > 0.01 ? `drop-shadow(0 0 ${Math.round(28 * fill)}px rgba(229,82,74,${(0.4 * fill).toFixed(2)}))` : "";
      const settling = Math.max(...surf.h.map(Math.abs)) > 0.05;
      if (fill !== goal || goal > 0 || (fill > 0 && settling)) raf = requestAnimationFrame(tick);
      else raf = 0;
    };
    const start = () => {
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    wakeRef.current = start;
    return () => cancelAnimationFrame(raf);
  }, [reducedMotion]);

  const wake = () => wakeRef.current();
  const letters = {
    x: W / 2,
    y: BASELINE,
    textAnchor: "middle" as const,
    textLength: NAME_WIDTH,
    lengthAdjust: "spacing" as const,
    fontSize: FONT_SIZE,
    style: NAME_FONT,
    children: text,
  };
  const track = (clientX: number) => {
    const r = svgRef.current?.getBoundingClientRect();
    if (r) pointerX.current = ((clientX - r.left) / r.width) * W;
  };

  return (
    <svg
      ref={svgRef}
      viewBox={`0 ${TOP} ${W} ${H}`}
      aria-hidden
      className="curse-name block w-full select-none overflow-visible transition-[filter] duration-300"
      onPointerEnter={(e) => {
        if (e.pointerType === "touch") return;
        track(e.clientX);
        target.current = 1;
        kickRef.current = ENTRY_SPLASH;
        setAwake(true);
        wake();
      }}
      onPointerMove={(e) => track(e.clientX)}
      onPointerLeave={(e) => {
        if (e.pointerType === "touch") return;
        target.current = 0;
        wake();
      }}
      onPointerDown={(e) => {
        if (e.pointerType !== "touch") return;
        track(e.clientX);
        target.current = target.current > 0 ? 0 : 1;
        setAwake(true);
        wake();
      }}
    >
      <defs>
        <linearGradient id={`${id}-bone`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#eee9e1" />
          <stop offset="100%" stopColor="#eee9e1" stopOpacity="0.22" />
        </linearGradient>
        {/* Translucent red liquid: thin and bright near the surface, deep and denser below. */}
        <linearGradient id={`${id}-blood`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ff4d4f" stopOpacity="0.62" />
          <stop offset="12%" stopColor="#e0242f" stopOpacity="0.7" />
          <stop offset="60%" stopColor="#a8101c" stopOpacity="0.82" />
          <stop offset="100%" stopColor="#4a0309" stopOpacity="0.92" />
        </linearGradient>
        <radialGradient id={`${id}-drip`} cx="0.35" cy="0.7" r="0.7">
          <stop offset="0%" stopColor="#ff8a80" stopOpacity="0.95" />
          <stop offset="45%" stopColor="#d01f2b" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#6a0710" stopOpacity="0.9" />
        </radialGradient>
        <linearGradient id={`${id}-stream`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#8e0b18" stopOpacity="0.8" />
          <stop offset="35%" stopColor="#ff7a70" stopOpacity="0.9" />
          <stop offset="60%" stopColor="#d01f2b" stopOpacity="0.75" />
          <stop offset="100%" stopColor="#6a0710" stopOpacity="0.85" />
        </linearGradient>
        <mask id={`${id}-inset`} maskUnits="userSpaceOnUse" x={0} y={TOP} width={W} height={H}>
          <rect x={0} y={TOP} width={W} height={H} fill="#fff" />
          <text {...letters} fill="none" stroke="#000" strokeWidth={INSET * 2} />
        </mask>
        <clipPath id={`${id}-letters`}>
          <text {...letters} />
        </clipPath>
      </defs>

      {/* A faint body so the hollow letters still read before the pour. */}
      <text {...letters} fill="#eee9e1" fillOpacity="0.04" />

      {/* The liquid, seen only through the letters. Paths are redrawn every frame from the simulation. */}
      <g clipPath={`url(#${id}-letters)`}>
        <g ref={liquidRef} transform={`translate(0 ${EMPTY_Y})`}>
          <path ref={backRef} d={surfacePath(new Array(8).fill(-5), X0, X1, DEPTH)} fill="#7a0a14" opacity="0.5" />
          <path ref={frontRef} d={surfacePath(new Array(8).fill(0), X0, X1, DEPTH)} fill={`url(#${id}-blood)`} />
          {/* A soft sheen just under the surface, and the bright line where the light catches it. */}
          <path ref={sheenRef} d="" fill="none" stroke="#ffd9d4" strokeOpacity="0.28" strokeWidth="8" style={{ filter: "blur(3px)" }} />
          <path ref={lineRef} d="" fill="none" stroke="#ffb3aa" strokeOpacity="0.9" strokeWidth="2" />
          {/* Bubbles rising through the liquid and popping at the surface. */}
          {awake &&
            !reducedMotion &&
            BUBBLES.map(([x, r, dur, delay]) => (
              <circle key={x} cx={x} cy="120" r={r} fill="#ffd0ca" fillOpacity="0.18" stroke="#ffd0ca" strokeOpacity="0.55" strokeWidth="0.8">
                <animate attributeName="cy" values="130;12" dur={`${dur}s`} begin={`${delay}s`} repeatCount="indefinite" />
                <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.15;0.85;1" dur={`${dur}s`} begin={`${delay}s`} repeatCount="indefinite" />
              </circle>
            ))}
        </g>
      </g>

      {/* The hollow letters' inner border: a stroke clipped to the inside, with its outer part masked away. */}
      <g clipPath={`url(#${id}-letters)`} mask={`url(#${id}-inset)`}>
        <text {...letters} fill="none" stroke="#eee9e1" strokeOpacity="0.55" strokeWidth={INSET * 2 + 3} />
      </g>
      {/* ...and the outer border, crisp on top of everything. */}
      <text {...letters} fill="none" stroke={`url(#${id}-bone)`} strokeWidth="2.6" strokeLinejoin="round" />

      {/* The pour, from above the name down to the surface, following the pointer. */}
      <rect ref={streamRef} x={W / 2} y={TOP} width="6" height="0" rx="3" fill={`url(#${id}-stream)`} style={{ opacity: 0, transition: "opacity 250ms" }} />

      {/* Drips from the letters' feet once they brim. */}
      {!reducedMotion &&
        DRIP_X.map((x, i) => (
          <path
            key={x}
            className="curse-drip"
            style={{ animationDelay: `${(i * 0.37) % 2.4}s` }}
            d={`M ${x} ${BASELINE - 4} c -4 8 -6 14 -6 19 a 6 6 0 0 0 12 0 c 0 -5 -2 -11 -6 -19 z M ${x - 2.5} ${BASELINE + 13} a 1.6 2.4 0 1 0 0.01 0 z`}
            fill={`url(#${id}-drip)`}
            fillRule="evenodd"
          />
        ))}
    </svg>
  );
}
