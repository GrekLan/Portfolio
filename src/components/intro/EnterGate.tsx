"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { Logo } from "../ui/Logo";
import { useApp } from "@/context/AppProvider";
import { loaderFacts, profile } from "@/data/content";
import { combineProgress, type Transfer } from "@/lib/utils";

const MIN_SHOW_MS = 1400;
const MAX_WAIT_MS = 8000;
const FACT_MS = 3400;

/** The intro's heavy assets, fetched once so the browser cache serves them to the sequence. */
function introAssets(withModel: boolean): string[] {
  const probe = document.createElement("video");
  const video = probe.canPlayType("video/webm") ? "/media/gojo.webm" : "/media/gojo.mp4";
  return [video, "/media/gojo-domain.mp3", ...(withModel ? ["/models/gojo.glb"] : [])];
}

async function download(url: string, onProgress: (t: Transfer) => void, signal: AbortSignal): Promise<void> {
  const res = await fetch(url, { signal });
  if (!res.ok || !res.body) throw new Error(`${url} responded ${res.status}`);
  const total = Number(res.headers.get("content-length") ?? 0);
  const reader = res.body.getReader();
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    loaded += value.byteLength;
    onProgress({ loaded, total });
  }
}

/** Preloads the intro and reports 0–1. Failures count as done: the sequence has its own fallbacks. */
function usePreload(enabled: boolean, withModel: boolean): number {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const urls = introAssets(withModel);
    const parts: Transfer[] = urls.map(() => ({ loaded: 0, total: 0 }));
    const done = urls.map(() => false);
    const report = () => setProgress(combineProgress(parts, done));
    const timeout = window.setTimeout(() => {
      done.fill(true);
      report();
    }, MAX_WAIT_MS);

    urls.forEach((url, i) => {
      download(url, (t) => {
        parts[i] = t;
        report();
      }, controller.signal)
        .catch((err: unknown) => {
          if (!controller.signal.aborted) console.warn("Intro preload failed", url, err);
        })
        .finally(() => {
          done[i] = true;
          report();
        });
    });
    return () => {
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, [enabled, withModel]);

  return progress;
}

const ROUTE =
  "M60 120 C 150 118, 190 150, 270 132 S 380 60, 470 84 S 600 150, 690 110 S 830 40, 940 36";

/** Route 66's loader route: a dashed line between two endpoint circles that fills in as assets arrive. */
function RouteLine({ progress }: { progress: number }) {
  return (
    <svg aria-hidden viewBox="0 0 1000 160" className="mx-auto h-auto w-full max-w-3xl overflow-visible">
      <path d={ROUTE} fill="none" stroke="rgb(238 233 225 / 0.16)" strokeWidth="1.2" strokeDasharray="5 7" />
      <path
        d={ROUTE}
        fill="none"
        stroke="rgb(238 233 225 / 0.85)"
        strokeWidth="1.4"
        pathLength={1}
        strokeDasharray="1"
        strokeDashoffset={1 - progress}
        style={{ transition: "stroke-dashoffset 0.5s var(--ease-reveal)" }}
      />
      <circle cx="60" cy="120" r="6" fill="#0a0b0d" stroke="#eee9e1" strokeWidth="1.4" />
      <circle
        cx="940"
        cy="36"
        r="6"
        stroke="#eee9e1"
        strokeWidth="1.4"
        fill={progress >= 1 ? "#8ab4ff" : "#0a0b0d"}
        style={{ transition: "fill 0.4s" }}
      />
    </svg>
  );
}

/** Route 66's faint topographic rings behind the counter. */
function Contours() {
  return (
    <svg aria-hidden viewBox="-300 -200 600 400" className="pointer-events-none absolute left-1/2 top-1/2 h-[70vmin] w-[105vmin] -translate-x-1/2 -translate-y-1/2 opacity-[0.07]">
      {[40, 70, 100, 132, 166, 200, 236].map((r, i) => (
        <path
          key={r}
          fill="none"
          stroke="#eee9e1"
          strokeWidth="1"
          d={`M ${-r * 1.4} 0 C ${-r * 1.4} ${-r * 0.8}, ${-r * 0.4} ${-r * (0.95 + (i % 2) * 0.1)}, ${r * 0.3} ${-r * 0.8} S ${r * 1.45} ${-r * 0.2}, ${r * 1.35} ${r * 0.25} S ${r * 0.2} ${r * (0.9 + (i % 3) * 0.06)}, ${-r * 0.5} ${r * 0.78} S ${-r * 1.4} ${r * 0.5}, ${-r * 1.4} 0 Z`}
        />
      ))}
    </svg>
  );
}

function Facts() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setI((n) => (n + 1) % loaderFacts.length), FACT_MS);
    return () => window.clearInterval(t);
  }, []);
  return (
    <div className="mx-auto max-w-md text-center">
      <p className="cond text-[0.78rem] tracking-[0.12em] text-bone">Did you know</p>
      <div className="relative mt-1 h-12">
        <AnimatePresence mode="wait">
          <motion.p
            key={i}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.4 }}
            className="text-[0.82rem] leading-relaxed text-bone/70"
          >
            {loaderFacts[i]}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  );
}

/** Orvae's entry: the action sits between two hairlines. */
function EnterLine({ onEnter, buttonRef }: { onEnter: () => void; buttonRef: React.RefObject<HTMLButtonElement> }) {
  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={onEnter}
      className="enter-cta group relative flex items-center gap-4 rounded-full bg-bone px-7 py-4 text-void transition-transform duration-300 hover:scale-[1.04] active:scale-[0.98] sm:px-9"
    >
      <span className="whitespace-nowrap font-display text-[0.95rem] uppercase tracking-[0.16em] sm:text-[1.05rem] sm:tracking-[0.2em]">Enter the domain</span>
      <span aria-hidden className="text-lg leading-none transition-transform duration-300 group-hover:translate-x-1">→</span>
    </button>
  );
}

/**
 * Loader and gate. Route 66: contour rings, a big condensed counter, "Loading the domain" with a
 * script word, a route between two endpoints, "Did you know" facts. Then Route 66's title card with
 * a solid "Enter" button and a quiet "Enter without audio".
 */
export function EnterGate() {
  const { stage, enter, skipIntro, lowEnd, reducedMotion } = useApp();
  const [mounted, setMounted] = useState(false);
  const [minElapsed, setMinElapsed] = useState(false);
  const progress = usePreload(mounted && stage === "gate" && !reducedMotion, !lowEnd);
  const ready = reducedMotion || (minElapsed && progress >= 1);
  const enterRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setMounted(true);
    const t = window.setTimeout(() => setMinElapsed(true), MIN_SHOW_MS);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (ready) enterRef.current?.focus({ preventScroll: true });
  }, [ready]);

  if (stage !== "gate") return null;
  const pct = Math.round((reducedMotion ? 1 : progress) * 100);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-labelledby="gate-title"
      className="enter-gate fixed inset-0 z-[95] flex flex-col overflow-hidden bg-void px-6 py-6 text-bone sm:px-10"
      exit={{ opacity: 0 }}
    >
      <Contours />

      <div className="relative flex items-center justify-between">
        <Logo variant="mark" className="h-10 w-10" title="" />
        <span className="cond text-[0.72rem] tracking-[0.14em] text-bone/70">Best with sound</span>
      </div>

      <div className="relative flex flex-1 flex-col items-center justify-center text-center">
        {/* The logo loads with the site: the ring draws and the name wipes in, then it stays as the title card. */}
        <h1 id="gate-title" className="w-[min(92vw,44rem)]">
          <Logo progress={pct / 100} className="h-auto w-full" title={profile.name} />
        </h1>
        {/* Fixed height below the logo, so swapping the counter for the buttons never moves it. */}
        <div className="flex h-[15rem] w-full items-start justify-center sm:h-[13rem]">
        <AnimatePresence mode="wait" initial={false}>
          {!ready ? (
            <motion.div key="load" exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.4 }} className="mt-2 flex flex-col items-center">
              <p className="cond text-[2.4rem] leading-none tabular-nums" aria-live="polite">
                {pct}
                <span className="sr-only"> percent loaded</span>
              </p>
              <p className="cond mt-2 flex items-center gap-2 text-[0.82rem] tracking-[0.14em]">
                Loading <span className="font-script text-[1.45rem] normal-case tracking-normal text-gojo">the</span> domain
              </p>
            </motion.div>
          ) : (
            <motion.div
              key="ready"
              initial={{ opacity: 0, y: 16, filter: "blur(8px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.9, ease: [0.18, 0.66, 0.18, 1] }}
              className="flex flex-col items-center"
            >
              <p className="font-jp text-xs tracking-[0.7em] text-bone/60" aria-hidden>
                領域展開
              </p>
              <p className="mt-3 flex flex-col items-center gap-1 text-bone/80 sm:flex-row sm:items-baseline sm:gap-3">
                <span className="flex items-baseline gap-3">
                  <span className="font-script text-3xl text-bone">Software</span>
                  <span className="cond text-xl tracking-[0.1em]">Engineer</span>
                </span>
                <span className="cond text-xs tracking-[0.18em] text-bone/60">
                  <span className="hidden sm:inline">· </span>LLM evaluation · Full-stack
                </span>
              </p>
              <div className="mt-7 flex flex-col items-center gap-5">
                <EnterLine onEnter={() => enter(true)} buttonRef={enterRef} />
                <div className="flex gap-6">
                  <button type="button" onClick={() => enter(false)} className="cond link-draw text-[0.75rem] tracking-[0.14em] text-bone/75">
                    Enter without audio
                  </button>
                  <button type="button" onClick={skipIntro} className="cond link-draw text-[0.75rem] tracking-[0.14em] text-bone/75">
                    Skip the intro
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        </div>
      </div>

      <div className="relative space-y-6 pb-2">
        <RouteLine progress={reducedMotion ? 1 : progress} />
        <Facts />
      </div>
    </motion.div>
  );
}
