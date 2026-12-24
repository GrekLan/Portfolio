"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { useApp } from "@/context/AppProvider";
import { rollPool, type RollItem } from "@/data/content";
import { audio } from "@/lib/audio";
import { CloseIcon, DiceIcon } from "./ui/Icons";

export const ROLL_EVENT = "portfolio:roll";
const REEL_STEPS = 14;

function pick(exclude?: RollItem): RollItem {
  const pool = rollPool.filter((r) => r !== exclude);
  return pool[Math.floor(Math.random() * pool.length)];
}

/** "Roll": plays the gamble sting and spins a reel to a random project or fact. */
export function RollButton() {
  const { goTo, reducedMotion } = useApp();
  const [result, setResult] = useState<RollItem | null>(null);
  const [reel, setReel] = useState<RollItem | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [turns, setTurns] = useState(0);
  const timers = useRef<number[]>([]);

  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  const roll = useCallback(() => {
    clear();
    audio.play("gamble");
    const final = pick(result ?? undefined);
    setTurns((t) => t + 1);
    if (reducedMotion) {
      setReel(final);
      setResult(final);
      return;
    }
    setSpinning(true);
    setResult(null);
    let elapsed = 0;
    for (let i = 0; i < REEL_STEPS; i += 1) {
      elapsed += 40 + i * i * 2.2; // decelerating reel
      const last = i === REEL_STEPS - 1;
      timers.current.push(
        window.setTimeout(() => {
          setReel(last ? final : pick());
          if (last) {
            setSpinning(false);
            setResult(final);
          }
        }, elapsed),
      );
    }
  }, [reducedMotion, result]);

  useEffect(() => {
    const onRoll = () => roll();
    window.addEventListener(ROLL_EVENT, onRoll);
    return () => window.removeEventListener(ROLL_EVENT, onRoll);
  }, [roll]);

  useEffect(() => clear, []);

  const shown = reel;

  return (
    <div className="fixed bottom-20 right-4 z-40 flex flex-col items-end gap-3 sm:bottom-24 sm:right-6">
      <AnimatePresence>
        {shown && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            className="w-[min(20rem,calc(100vw-2rem))] rounded-[10px] border border-line/15 bg-surface p-4"
          >
            {/* Announce only the landed result, not every reel frame. */}
            <p className="sr-only" role="status" aria-live="polite">
              {result && !spinning ? `${result.kind === "project" ? "Project" : "Fact"}: ${result.title}. ${result.body}` : ""}
            </p>
            <div className="flex items-start justify-between gap-3">
              <p className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-accent">
                {spinning ? "Rolling…" : shown.kind === "project" ? "Project" : "Fact"}
              </p>
              <button
                type="button"
                onClick={() => {
                  clear();
                  setReel(null);
                  setResult(null);
                  setSpinning(false);
                }}
                className="-m-1 rounded p-1 text-muted hover:text-ink"
                aria-label="Close roll result"
              >
                <CloseIcon size={16} />
              </button>
            </div>
            <div aria-hidden={spinning}>
              <p className={`mt-1 font-display text-3xl ${spinning ? "blur-[1px]" : ""}`}>{shown.title}</p>
              <p className="mt-1 text-sm text-muted">{shown.body}</p>
            </div>
            {result && !spinning && (
              <button
                type="button"
                onClick={() => goTo(result.target)}
                className="link-draw mt-3 font-mono text-xs uppercase tracking-[0.18em] text-accent"
              >
                Go there →
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <motion.button
        type="button"
        onClick={roll}
        className="grid h-12 w-12 place-items-center rounded-full border border-bone/20 bg-void text-bone shadow-lg transition-colors hover:border-bone/60"
        aria-label="Roll for a random project or fact"
        title="Roll"
        animate={{ rotate: turns * 720 }}
        transition={reducedMotion ? { duration: 0 } : { duration: 1.1, ease: [0.2, 0.8, 0.2, 1] }}
      >
        <DiceIcon size={20} />
      </motion.button>
    </div>
  );
}
