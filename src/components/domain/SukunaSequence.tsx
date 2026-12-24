"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { PROJECTS_ID, useApp } from "@/context/AppProvider";
import { domains } from "@/data/content";
import { useSequenceKeys, useTimeline } from "@/hooks/useSequence";
import { audio } from "@/lib/audio";

type Phase = "cut" | "title" | "video" | "shatter";

// Tuned to the 12.3 s soundtrack: 2.4 s build-up, then the 9.9 s clip.
const T_TITLE = 700;
const T_VIDEO = 2400;
const SHATTER_MS = 1150;
const VIDEO_WAIT_MS = 3500;
const EASE = [0.7, 0, 0.3, 1] as const;
const RED = "#e0464e";
const SHRINE_BG = "#0c0405";
const POSTER = "/media/domain-poster.jpg";
const SLIVER = "polygon(55% 0%, 56% 0%, 45% 100%, 44% 100%)";
const FULL = "polygon(-30% 0%, 130% 0%, 130% 100%, -30% 100%)";

// Cleave lines: angle (deg), vertical position (%), delay (s).
const CLEAVES = [
  [-18, 22, 0], [12, 38, 0.5], [-26, 55, 0.9], [8, 70, 1.4],
  [-14, 30, 1.9], [20, 62, 2.3], [-30, 46, 2.8], [16, 80, 3.2],
] as const;

// The final slashes cut the screen along these two lines into three shards.
const CUTS = [
  [0, 52, 100, 18],
  [0, 92, 100, 62],
] as const;
const SHARDS = [
  { clip: "polygon(0 0, 100% 0, 100% 18%, 0 52%)", to: { x: "-6%", y: "-70%", rotate: -5 } },
  { clip: "polygon(0 52%, 100% 18%, 100% 62%, 0 92%)", to: { x: "40%", y: "8%", rotate: 3 } },
  { clip: "polygon(0 92%, 100% 62%, 100% 100%, 0 100%)", to: { x: "-12%", y: "75%", rotate: 4 } },
] as const;

/** Freezes the current video frame so every shard shows the same image as it falls. */
function captureFrame(v: HTMLVideoElement | null): string {
  if (!v || v.readyState < 2 || !v.videoWidth) return POSTER;
  try {
    const c = document.createElement("canvas");
    c.width = Math.min(1280, v.videoWidth);
    c.height = Math.round((c.width / v.videoWidth) * v.videoHeight);
    c.getContext("2d")?.drawImage(v, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.75);
  } catch {
    return POSTER;
  }
}

/** The opening cut: one red hairline, then two shutters close along it. */
function OpeningCut() {
  return (
    <div aria-hidden className="absolute inset-0">
      {[
        { clip: "polygon(0 0, 100% 0, 0 100%)", from: "-100%" },
        { clip: "polygon(100% 0, 100% 100%, 0 100%)", from: "100%" },
      ].map((s) => (
        <motion.div
          key={s.clip}
          className="absolute inset-0"
          style={{ clipPath: s.clip, background: SHRINE_BG }}
          initial={{ x: s.from, y: s.from }}
          animate={{ x: 0, y: 0 }}
          transition={{ delay: 0.25, duration: 0.45, ease: EASE }}
        />
      ))}
      <SlashLines lines={[[0, 100, 100, 0]]} width={0.6} />
    </div>
  );
}

function SlashLines({ lines, width }: { lines: readonly (readonly number[])[]; width: number }) {
  return (
    <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full">
      {lines.map(([x1, y1, x2, y2], i) => (
        <motion.line
          key={i}
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke={RED}
          strokeWidth={width}
          vectorEffect="non-scaling-stroke"
          pathLength={1}
          className="draw-stroke"
          style={{ ["--draw-ms" as string]: "380ms", ["--draw-delay" as string]: `${i * 80}ms` }}
          initial={{ opacity: 1 }}
          animate={{ opacity: [1, 1, 0] }}
          transition={{ duration: 0.7, delay: i * 0.08, times: [0, 0.6, 1] }}
        />
      ))}
    </svg>
  );
}

function Cleaves() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {CLEAVES.map(([r, top, delay]) => (
        <span
          key={`${r}-${top}`}
          className="absolute left-0 h-px w-full opacity-0"
          style={{
            top: `${top}%`,
            background: `linear-gradient(90deg, transparent, ${RED} 45%, #fff 50%, ${RED} 55%, transparent)`,
            ["--r" as string]: `${r}deg`,
            animation: `cleave 1.1s ${delay}s cubic-bezier(0.7,0,0.3,1) infinite`,
          }}
        />
      ))}
    </div>
  );
}

function Letterbox() {
  return (
    <>
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 flex h-[9vh] items-end justify-between px-6 pb-2 font-mono text-[0.62rem] uppercase tracking-[0.3em] text-bone/70"
        style={{ background: SHRINE_BG }}
      >
        <span>{domains.sukuna.kanji}</span>
        <span>Chapter 04 · Projects</span>
      </div>
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-[9vh]" style={{ background: SHRINE_BG }} />
    </>
  );
}

function Title() {
  return (
    <motion.div
      className="absolute inset-0 flex items-center justify-center gap-10 px-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.06 }}
      transition={{ duration: 0.4 }}
    >
      <p className="font-jp text-lg text-bone/70 [writing-mode:vertical-rl] md:text-2xl" style={{ letterSpacing: "0.5em" }}>
        領域展開
      </p>
      <div className="text-center">
        <motion.p
          className="font-jp text-5xl md:text-8xl"
          style={{ color: RED }}
          initial={{ letterSpacing: "0.6em", opacity: 0 }}
          animate={{ letterSpacing: "0.15em", opacity: 1 }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
        >
          {domains.sukuna.kanji}
        </motion.p>
        <p className="mt-5 font-display text-xl uppercase tracking-[0.12em] text-bone/90 md:text-2xl">Domain Expansion: {domains.sukuna.name}</p>
      </div>
    </motion.div>
  );
}

/**
 * Sukuna's Malevolent Shrine opens the projects: a slash closes the screen, the title burns in,
 * the clip opens through a widening cut, and three final slashes shatter it to reveal the work.
 */
export function SukunaSequence() {
  const { closeShrine, soundOn, goTo } = useApp();
  const [phase, setPhase] = useState<Phase>("cut");
  const [frame, setFrame] = useState(POSTER);
  const videoRef = useRef<HTMLVideoElement>(null);
  const skipRef = useRef<HTMLButtonElement>(null);
  const { later, clear } = useTimeline();
  const ending = useRef(false);

  const shatter = useCallback(() => {
    if (ending.current) return;
    ending.current = true;
    clear();
    setFrame(captureFrame(videoRef.current));
    videoRef.current?.pause();
    audio.slash();
    audio.stop("sukuna");
    // Programmatic scroll still works while page scrolling is locked: the shards fall onto the projects.
    goTo(PROJECTS_ID, true);
    setPhase("shatter");
    later(closeShrine, SHATTER_MS);
  }, [clear, later, closeShrine, goTo]);

  useSequenceKeys(shatter);

  useEffect(() => {
    videoRef.current?.load();
    skipRef.current?.focus({ preventScroll: true });
    audio.slash();
    later(() => setPhase("title"), T_TITLE);
    later(() => setPhase("video"), T_VIDEO);
  }, [later]);

  useEffect(() => {
    if (phase !== "video") return;
    const v = videoRef.current;
    if (!v) return shatter();
    const start = () => void v.play().catch(shatter);
    if (v.readyState >= 3) start();
    else {
      v.addEventListener("canplay", start, { once: true });
      later(() => {
        if (v.paused) shatter();
      }, VIDEO_WAIT_MS);
    }
    v.addEventListener("ended", shatter, { once: true });
    v.addEventListener("error", shatter, { once: true });
    return () => {
      v.removeEventListener("canplay", start);
      v.removeEventListener("ended", shatter);
      v.removeEventListener("error", shatter);
    };
  }, [phase, shatter, later]);

  const shattering = phase === "shatter";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Domain expansion: ${domains.sukuna.name}`}
      className="fixed inset-0 z-[90] overflow-hidden text-bone"
    >
      <p className="sr-only" aria-live="assertive">
        {domains.sukuna.owner}’s domain expansion, {domains.sukuna.name}, opens the projects. Press any key to skip.
      </p>

      {/* Live layer: the clip opening through a widening diagonal cut. */}
      <div className="absolute inset-0" style={{ background: SHRINE_BG, visibility: shattering ? "hidden" : "visible" }}>
        <motion.div
          className="absolute inset-0"
          initial={{ clipPath: SLIVER }}
          animate={{ clipPath: phase === "video" ? FULL : SLIVER }}
          transition={{ duration: 1.3, ease: EASE }}
        >
          <video ref={videoRef} muted playsInline preload="auto" poster={POSTER} className="h-full w-full object-cover" aria-hidden>
            <source src="/media/domain.webm" type="video/webm" />
            <source src="/media/domain.mp4" type="video/mp4" />
          </video>
          <div aria-hidden className="absolute inset-0 bg-[#a3161f] opacity-20 mix-blend-multiply" />
          <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(12,4,5,0.9)_100%)]" />
        </motion.div>
        {phase === "video" && <Cleaves />}
        <Letterbox />
      </div>

      {/* Shatter: the frozen frame, cut into three shards that fall away onto the projects. */}
      {shattering &&
        SHARDS.map((shard, i) => (
          <motion.div
            key={shard.clip}
            aria-hidden
            className="absolute inset-0 bg-cover bg-center"
            style={{ clipPath: shard.clip, backgroundImage: `url(${frame})`, backgroundColor: SHRINE_BG }}
            initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
            animate={{ ...shard.to, opacity: 0 }}
            transition={{ duration: SHATTER_MS / 1000 - 0.25, delay: 0.25 + i * 0.05, ease: EASE }}
          >
            <Letterbox />
          </motion.div>
        ))}
      {shattering && <SlashLines lines={CUTS} width={2} />}

      {phase === "cut" && <OpeningCut />}
      <AnimatePresence>{phase === "title" && <Title key="title" />}</AnimatePresence>

      {!shattering && (
        <div className="absolute bottom-[2.5vh] left-0 right-0 flex flex-col items-center gap-2 px-4">
          {!soundOn && <p className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-bone/70">Playing muted</p>}
          <button
            ref={skipRef}
            type="button"
            onClick={shatter}
            className="rounded-full border border-bone/30 bg-black/50 px-4 py-2 font-mono text-[0.68rem] uppercase tracking-[0.2em] text-bone"
          >
            Skip to projects · any key
          </button>
        </div>
      )}
    </div>
  );
}
