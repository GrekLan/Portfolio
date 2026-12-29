"use client";

import { AnimatePresence, motion } from "framer-motion";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { PROJECTS_ID, useApp } from "@/context/AppProvider";
import { domains, projects, seal } from "@/data/content";
import { audio } from "@/lib/audio";

const SealScene = dynamic(() => import("./SealScene"), { ssr: false });

const FALLBACK_BREAK_MS = 700;
// Plain-HTML fingers for browsers without WebGL: where they sit in the arena (percent).
const FALLBACK_SPOTS = [
  [14, 30], [80, 26], [22, 62], [74, 60], [48, 18],
] as const;

/** Five talisman slots: blank paper until a finger comes home, then burnt red. */
function Slots({ sealed }: { sealed: number }) {
  return (
    <ol className="flex gap-2" aria-hidden>
      {Array.from({ length: seal.fingers }, (_, i) => {
        const done = i < sealed;
        return (
          <li
            key={i}
            className={`flex h-12 w-5 items-center justify-center rounded-[2px] border font-jp text-[0.7rem] transition-colors duration-500 sm:h-14 sm:w-6 ${
              done ? "border-accent bg-accent text-[#1a0304]" : "border-[#efe4cc]/50 bg-[#efe4cc]/90 text-[#a3161f]"
            }`}
          >
            {done ? "指" : "封"}
          </li>
        );
      })}
    </ol>
  );
}

/** No WebGL, or the models failed: the same game with five buttons and a drawn case. */
function FallbackArena({ sealed, onCatch }: { sealed: boolean[]; onCatch: (i: number) => void }) {
  return (
    <div className="absolute inset-0">
      <div
        aria-hidden
        className="absolute bottom-[18%] left-1/2 flex h-[22%] w-[min(60%,22rem)] -translate-x-1/2 items-center justify-center rounded-xl border-2 border-[#5b1a1c] bg-[#2a0b0c] shadow-[0_0_80px_rgba(229,82,74,0.35)]"
      >
        <span className="font-jp text-4xl text-accent">封</span>
      </div>
      {FALLBACK_SPOTS.map(([x, y], i) =>
        sealed[i] ? null : (
          <button
            key={i}
            type="button"
            onClick={() => onCatch(i)}
            className="absolute flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-accent/60 bg-black/40 font-jp text-xl text-bone motion-safe:animate-[twinkle_3s_ease-in-out_infinite]"
            style={{ left: `${x}%`, top: `${y}%` }}
          >
            指<span className="sr-only">Return finger {i + 1} to the case</span>
          </button>
        ),
      )}
    </div>
  );
}

/**
 * Chapter 04 while sealed: the work is locked in a cursed suitcase. Five of Sukuna's fingers
 * roam the arena; returning all five breaks the seal and expands the domain over the projects.
 */
export function SealedSuitcase() {
  const { webgl, reducedMotion, soundOn, toggleSound, primeSound, breakSeal } = useApp();
  const [sealed, setSealed] = useState(0);
  const [summon, setSummon] = useState(0);
  const [skip, setSkip] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [fallbackSealed, setFallbackSealed] = useState<boolean[]>(() => Array.from({ length: seal.fingers }, () => false));
  const done = useRef(false);
  const use3d = webgl && !failed;

  const finish = useCallback(() => {
    if (done.current) return;
    done.current = true;
    breakSeal();
  }, [breakSeal]);

  const onReady = useCallback(() => setReady(true), []);
  const onError = useCallback(() => setFailed(true), []);
  const onSealed = useCallback((n: number) => setSealed(n), []);

  const catchFallback = (i: number) => {
    primeSound();
    audio.pop();
    setFallbackSealed((prev) => prev.map((v, j) => v || j === i));
  };

  // The fallback has no lid to open: break the seal a beat after the fifth finger.
  useEffect(() => {
    if (use3d) return;
    const n = fallbackSealed.filter(Boolean).length;
    setSealed(n);
    if (n < seal.fingers) return;
    const id = window.setTimeout(finish, FALLBACK_BREAK_MS);
    return () => window.clearTimeout(id);
  }, [fallbackSealed, use3d, finish]);

  const skipGame = () => {
    primeSound();
    if (!use3d) {
      setFallbackSealed((prev) => prev.map(() => true));
      return;
    }
    setSkip(true);
  };

  const summonOne = () => {
    primeSound();
    if (!use3d) {
      const i = fallbackSealed.findIndex((v) => !v);
      if (i >= 0) catchFallback(i);
      return;
    }
    setSummon((n) => n + 1);
  };

  const left = seal.fingers - sealed;
  const status =
    sealed === 0 ? "" : left > 0 ? `Finger ${sealed} of ${seal.fingers} sealed. ${left} left.` : "The seal is broken.";

  return (
    <section
      id={PROJECTS_ID}
      tabIndex={-1}
      aria-labelledby="seal-title"
      className="theme-shrine relative z-10 flex min-h-[100svh] flex-col overflow-hidden outline-none"
    >
      {/* The arena. From md up the case and fingers fill the whole chapter, under the text; on
          phones they get their own stage between the title and the counter, so no text covers the
          game and every touch there belongs to it. */}
      <div className="relative order-2 h-[58svh] shrink-0 md:absolute md:inset-0 md:order-none md:h-auto">
        {use3d ? (
          <SealScene
            fingers={seal.fingers}
            summon={summon}
            skip={skip}
            reducedMotion={reducedMotion}
            onReady={onReady}
            onError={onError}
            onGrab={primeSound}
            onSealed={onSealed}
            onOpened={finish}
          />
        ) : (
          <FallbackArena sealed={fallbackSealed} onCatch={catchFallback} />
        )}
        <AnimatePresence>
          {use3d && !ready && (
            <motion.p
              key="loading"
              aria-hidden
              className="absolute inset-0 flex items-center justify-center font-jp text-6xl text-accent/60"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0.3, 0.8, 0.3] }}
              exit={{ opacity: 0, transition: { duration: 0.3 } }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              封
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      <div className="wrap pointer-events-none relative z-10 order-1 pt-28 md:order-none md:pt-36">
        <p className="chapter-tag">
          Chapter 04
          <span aria-hidden className="font-jp normal-case tracking-[0.25em]">
            {domains.sukuna.kanji}
          </span>
        </p>
        <h2 id="seal-title" className="title-xl mt-6">
          {seal.title}
        </h2>
        <p className="meta mt-4">{seal.kicker}</p>
        <p className="mt-5 max-w-md text-[0.95rem] leading-relaxed text-text/85">{seal.brief}</p>
      </div>

      <div className="wrap relative z-10 order-3 mt-auto flex flex-wrap items-end justify-between gap-6 pb-28 pt-4 md:order-none md:pb-24 md:pt-10">
        <div className="pointer-events-none flex items-end gap-5">
          <Slots sealed={sealed} />
          <p className="leading-none">
            <span className="cond block text-[3.4rem] leading-[0.85] md:text-[4.2rem]">
              {String(sealed).padStart(2, "0")}
              <span className="text-text/40">/{String(seal.fingers).padStart(2, "0")}</span>
            </span>
            <span className="meta mt-2 block">Fingers returned</span>
          </p>
        </div>
        <div className="flex flex-col items-start gap-3 sm:items-end md:pr-16">
          <button type="button" onClick={summonOne} className="pill sr-only focus:not-sr-only">
            Return a finger to the case
          </button>
          <button type="button" onClick={skipGame} disabled={skip} className="pill disabled:opacity-40">
            Skip the game · open the work
          </button>
          {!reducedMotion && (
            <p className="meta flex items-center gap-2">
              {soundOn ? "Sound on: the domain opens loud." : "Breaking the seal turns sound on."}
              <button type="button" onClick={toggleSound} className="link-draw normal-case">
                {soundOn ? "Mute" : "Sound on"}
              </button>
            </p>
          )}
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {status}
      </p>
      {/* What is sealed inside, for screen readers and search engines. */}
      <div className="sr-only">
        <h3>Sealed inside</h3>
        <ul>
          {projects.map((p) => (
            <li key={p.name}>
              <a href={p.liveUrl ?? p.repoUrl}>{p.name}</a>: {p.tagline}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
