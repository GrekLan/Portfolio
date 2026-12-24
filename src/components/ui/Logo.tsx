"use client";

import { useEffect, useId, useRef, useState } from "react";

// The site's mark: a red seal ring around a mitsudomoe (a traditional Japanese crest of three
// commas), with the name in jagged, gold-outlined lettering across it. An original design in the
// spirit of shōnen title cards; it does not reuse any series logo.

// The site's own palette: Sukuna red for the seal, bone lettering, a Gojo-blue glow.
const RED = "#e5524a";
const RED_DEEP = "#7a1418";
const BONE = "#eee9e1";
const GLOW = "#8ab4ff";
const INK = "#0a0b0d";
const EASE_PER_S = 4;
const W = 760;
const H = 300;
const CX = W / 2;
const CY = H / 2;

/** One comma of the crest, pointing up; three are rotated 120° apart. */
const TOMOE = "M0,-78 A78,78 0 0 1 76.8,13.5 A64,64 0 0 0 0,0 A39,39 0 0 1 0,-78 Z";

export interface LogoProps {
  /** "full": crest and name · "mark": the crest alone (small screens). */
  readonly variant?: "full" | "mark";
  /** 0–1: draws the ring and reveals the name; the loader drives it. */
  readonly progress?: number;
  readonly className?: string;
  readonly title?: string;
}

/** Follows a jumpy target (asset downloads arrive in bursts) smoothly and never goes backwards. */
function useSmooth(target: number): number {
  const [value, setValue] = useState(target);
  const current = useRef(target);
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const next = Math.max(current.current, current.current + (target - current.current) * Math.min(1, dt * EASE_PER_S));
      current.current = target - next < 0.002 ? target : next;
      setValue(current.current);
      if (current.current !== target) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return value;
}

export function Logo({ variant = "full", progress = 1, className, title = "Aryansh Gupta" }: LogoProps) {
  const id = useId().replace(/:/g, "");
  const p = useSmooth(Math.max(0, Math.min(1, progress)));
  const mark = variant === "mark";
  const box = mark ? `${CX - 140} ${CY - 140} 280 280` : `0 0 ${W} ${H}`;
  const text = {
    x: CX,
    y: CY + 44,
    textAnchor: "middle" as const,
    fontSize: 150,
    letterSpacing: 2,
    style: { fontFamily: "var(--font-logo), Impact, sans-serif" },
  };

  return (
    <svg viewBox={box} className={className} {...(title ? { role: "img", "aria-label": title } : { "aria-hidden": true })}>
      <defs>
        <radialGradient id={`${id}-ring`} cx="50%" cy="45%" r="60%">
          <stop offset="0%" stopColor={RED} />
          <stop offset="100%" stopColor={RED_DEEP} />
        </radialGradient>
        {/* Rough, brush-cut edges for the lettering. */}
        <filter id={`${id}-rough`} x="-5%" y="-20%" width="110%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" />
          <feDisplacementMap in="SourceGraphic" scale="4" />
        </filter>
        <filter id={`${id}-blur`} x="-30%" y="-40%" width="160%" height="180%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
      </defs>

      <g transform={`translate(${CX} ${CY})`}>
        <circle r="128" fill={RED} opacity={0.3 * p} filter={`url(#${id}-blur)`} />
        <circle
          r="118"
          fill="none"
          stroke={`url(#${id}-ring)`}
          strokeWidth="22"
          pathLength={1}
          strokeDasharray="1"
          strokeDashoffset={1 - p}
          transform="rotate(-90)"
        />
        <circle r="104" fill={INK} />
        <g style={{ opacity: 0.25 + p * 0.75 }}>
          <g>
            {[0, 120, 240].map((deg) => (
              <path
                key={deg}
                d={TOMOE}
                fill={`url(#${id}-ring)`}
                stroke={INK}
                strokeWidth="8"
                transform={`rotate(${deg}) translate(0 -30) scale(0.72)`}
              />
            ))}
          </g>
        </g>
      </g>

      {!mark && (
        <g style={{ clipPath: `inset(-20% ${(1 - p) * 100}% -20% 0)` }}>
          {/* A soft Gojo-blue glow behind, then ink letters with a bone outline. */}
          <text {...text} fill="none" stroke={GLOW} strokeWidth="10" opacity="0.4" filter={`url(#${id}-blur)`}>
            {title || "Aryansh Gupta"}
          </text>
          <text
            {...text}
            fill={INK}
            stroke={BONE}
            strokeWidth="7"
            strokeLinejoin="round"
            paintOrder="stroke"
            filter={`url(#${id}-rough)`}
          >
            {title || "Aryansh Gupta"}
          </text>
        </g>
      )}
    </svg>
  );
}
