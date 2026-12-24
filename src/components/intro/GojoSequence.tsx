"use client";

import { AnimatePresence, animate, motion, useMotionTemplate, useMotionValue } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { useApp } from "@/context/AppProvider";
import { domains } from "@/data/content";
import { useSequenceKeys, useTimeline } from "@/hooks/useSequence";

type Phase = "open" | "void" | "close";

// Tuned to the 4.2 s voice line: "Domain Expansion" lands on the eye, the clip follows.
const T_NAME = 1100;
const T_VOID = 1700;
const CLOSE_MS = 1400;
const VIDEO_WAIT_MS = 3500;
const RINGS = 6;
const EASE = [0.65, 0, 0.35, 1] as const;

/** The eye that opens the void: a hairline circle drawing itself around a blue iris. */
function Eye() {
  return (
    <motion.svg viewBox="0 0 100 100" className="h-28 w-28" aria-hidden initial={{ scale: 0.85 }} animate={{ scale: 1 }} transition={{ duration: 1.6, ease: EASE }}>
      <circle
        cx="50"
        cy="50"
        r="46"
        fill="none"
        stroke="#ece8e0"
        strokeWidth="0.8"
        pathLength={1}
        className="draw-stroke"
        style={{ ["--draw-ms" as string]: "1000ms" }}
      />
      <motion.circle
        cx="50"
        cy="50"
        r="9"
        fill="#8ab4ff"
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.6, duration: 0.6 }}
        style={{ transformOrigin: "50px 50px" }}
      />
    </motion.svg>
  );
}

function VoidRings() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center">
      {Array.from({ length: RINGS }, (_, i) => (
        <span
          key={i}
          className="absolute aspect-square w-[60vmax] rounded-full border border-bone/30"
          style={{ animation: `void-ring 4.2s ${i * 0.7}s cubic-bezier(0.22,1,0.36,1) infinite` }}
        />
      ))}
    </div>
  );
}

// Route 66's transition: an organic hole tears open in the scene and the next one shows through it.
const HOLE_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path fill="#000" d="M50 6c9 0 13 7 21 9s16 4 18 14-5 14-3 23 9 16 3 24-15 6-22 11-10 9-19 8-12-7-20-10-17-3-20-12 4-15 3-24-8-16-2-24 15-5 22-10S41 6 50 6z"/></svg>`,
);
const HOLE_MASK = `url("data:image/svg+xml,${HOLE_SVG}"), linear-gradient(#000, #000)`;

/**
 * Gojo's Unlimited Void opens the site: the eye draws, the clip opens through an iris mask,
 * then an organic hole tears open (after Route 66) and the page shows through. Any key skips.
 */
export function GojoSequence() {
  const { finishIntro, soundOn } = useApp();
  const [phase, setPhase] = useState<Phase>("open");
  const [named, setNamed] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const skipRef = useRef<HTMLButtonElement>(null);
  const { later, clear } = useTimeline();
  const closing = useRef(false);
  const hole = useMotionValue(0);
  const maskSize = useMotionTemplate`${hole}vmax ${hole}vmax, 100% 100%`;

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    clear();
    setPhase("close");
    animate(hole, 320, { duration: CLOSE_MS / 1000, ease: [0.7, 0, 0.84, 0] });
    later(() => videoRef.current?.pause(), CLOSE_MS * 0.8);
    later(finishIntro, CLOSE_MS);
  }, [clear, later, finishIntro, hole]);

  useSequenceKeys(close);

  useEffect(() => {
    videoRef.current?.load();
    skipRef.current?.focus({ preventScroll: true });
    later(() => setNamed(true), T_NAME);
    later(() => setPhase("void"), T_VOID);
  }, [later]);

  // Play the clip, holding briefly for slow networks, otherwise close.
  useEffect(() => {
    if (phase !== "void") return;
    const v = videoRef.current;
    if (!v) return close();
    const start = () => void v.play().catch(close);
    if (v.readyState >= 3) start();
    else {
      v.addEventListener("canplay", start, { once: true });
      later(() => {
        if (v.paused) close();
      }, VIDEO_WAIT_MS);
    }
    v.addEventListener("ended", close, { once: true });
    v.addEventListener("error", close, { once: true });
    return () => {
      v.removeEventListener("canplay", start);
      v.removeEventListener("ended", close);
      v.removeEventListener("error", close);
    };
  }, [phase, close, later]);

  const open = phase !== "open";
  const clip = open ? "circle(75% at 50% 50%)" : "circle(0% at 50% 50%)";

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`Domain expansion: ${domains.gojo.name}`}
      className="fixed inset-0 z-[90] overflow-hidden bg-black text-bone"
      style={
        phase === "close"
          ? {
              maskImage: HOLE_MASK,
              WebkitMaskImage: HOLE_MASK,
              maskComposite: "exclude",
              WebkitMaskComposite: "xor",
              maskRepeat: "no-repeat",
              WebkitMaskRepeat: "no-repeat",
              maskPosition: "center",
              WebkitMaskPosition: "center",
              maskSize,
              WebkitMaskSize: maskSize,
            }
          : undefined
      }
    >
      <p className="sr-only" aria-live="assertive">
        {domains.gojo.owner}’s domain expansion, {domains.gojo.name}. Press any key to skip.
      </p>

      {/* The clip, opened through an iris and closed to a line. */}
      <motion.div
        className="absolute inset-0"
        initial={{ clipPath: "circle(0% at 50% 50%)" }}
        animate={{ clipPath: clip }}
        transition={{ duration: 1.6, ease: EASE }}
      >
        <video
          ref={videoRef}
          muted
          playsInline
          preload="auto"
          poster="/media/gojo-poster.jpg"
          className="h-full w-full object-cover"
          aria-hidden
        >
          <source src="/media/gojo.webm" type="video/webm" />
          <source src="/media/gojo.mp4" type="video/mp4" />
        </video>
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(0,0,0,0.85)_100%)]" />
        {open && <VoidRings />}
      </motion.div>

      <AnimatePresence>
        {phase === "open" && (
          <motion.div key="eye" className="absolute inset-0 grid place-items-center" exit={{ opacity: 0, scale: 1.4 }} transition={{ duration: 0.5 }}>
            <Eye />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Title block: kanji first, then the name in serif. */}
      {phase !== "close" && (
        <div className="pointer-events-none absolute inset-x-0 bottom-[14%] flex flex-col items-center gap-3 px-6 text-center">
          <motion.p
            key={named ? "name" : "expand"}
            className="font-jp text-2xl tracking-[0.5em] text-bone md:text-3xl"
            initial={{ opacity: 0, letterSpacing: "1em" }}
            animate={{ opacity: 1, letterSpacing: "0.5em" }}
            transition={{ duration: 0.8 }}
          >
            {named ? domains.gojo.kanji : "領域展開"}
          </motion.p>
          <motion.p
            className="font-display text-lg uppercase tracking-[0.14em] text-bone/90 md:text-xl"
            initial={{ opacity: 0 }}
            animate={{ opacity: named ? 1 : 0 }}
            transition={{ duration: 0.6 }}
          >
            Domain Expansion: {domains.gojo.name}
          </motion.p>
        </div>
      )}

      {phase !== "close" && (
        <div className="absolute bottom-6 left-0 right-0 flex flex-col items-center gap-2 px-4">
          {!soundOn && <p className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-bone/70">Playing muted</p>}
          <button
            ref={skipRef}
            type="button"
            onClick={close}
            className="rounded-full border border-bone/30 bg-black/50 px-4 py-2 font-mono text-[0.68rem] uppercase tracking-[0.2em] text-bone backdrop-blur"
          >
            Skip · any key
          </button>
        </div>
      )}
    </motion.div>
  );
}
