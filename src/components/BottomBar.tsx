"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useApp } from "@/context/AppProvider";
import { chapters, profile } from "@/data/content";
import { useActiveChapter } from "@/hooks/useActiveChapter";
import { audio } from "@/lib/audio";

/**
 * Story of Love's fixed bottom chrome: "Restart" on the left, a hint that changes with the chapter in the
 * middle, and a pill on the right ("View the book" there, the résumé here).
 */
export function BottomBar() {
  const { stage, replayIntro, reducedMotion } = useApp();
  const { active } = useActiveChapter();
  if (stage !== "site") return null;
  const hint = chapters.find((c) => c.id === active)?.hint ?? "";

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40">
      <div className="wrap grid grid-cols-[1fr_auto] items-center gap-4 py-4 md:grid-cols-[1fr_auto_1fr]">
        <div className="pointer-events-auto mix-blend-difference">
          {!reducedMotion && (
            <button type="button" onClick={replayIntro} className="link-draw text-[0.8rem] text-bone">
              Replay intro ↻
            </button>
          )}
        </div>
        <p className="hidden text-center text-[0.8rem] text-bone mix-blend-difference md:block" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={hint}
              className="inline-block"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.35 }}
            >
              {hint}
            </motion.span>
          </AnimatePresence>
        </p>
        <a
          href={profile.resumeUrl}
          download
          onClick={() => audio.play("gamble")}
          className="pill-solid pointer-events-auto h-9 justify-self-end normal-case tracking-normal"
        >
          Résumé ↗
        </a>
      </div>
    </div>
  );
}
