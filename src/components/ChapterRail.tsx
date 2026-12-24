"use client";

import { useApp } from "@/context/AppProvider";
import { chapters } from "@/data/content";
import { useActiveChapter } from "@/hooks/useActiveChapter";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Orvae's right-edge rail: a hairline with one small glyph per chapter (a kanji here, line icons there).
 * The active glyph sits in a ring; the label slides out on hover.
 */
export function ChapterRail() {
  const { goTo, stage } = useApp();
  const { active } = useActiveChapter();
  if (stage !== "site") return null;

  return (
    <nav aria-label="Chapters" className="fixed right-4 top-1/2 z-40 hidden -translate-y-1/2 mix-blend-difference lg:block">
      <ol className="relative flex flex-col items-center gap-4">
        <span aria-hidden className="absolute bottom-2 top-2 left-1/2 w-px -translate-x-1/2 bg-bone/30" />
        {chapters.map((c, i) => {
          const isActive = c.id === active;
          return (
            <li key={c.id} className="relative">
              <button
                type="button"
                onClick={() => goTo(c.id)}
                aria-current={isActive ? "step" : undefined}
                aria-label={`Chapter ${pad(i + 1)}: ${c.label}`}
                className="group relative grid h-8 w-8 place-items-center text-bone"
              >
                <span
                  aria-hidden
                  className={`grid h-7 w-7 place-items-center rounded-full bg-void font-jp text-[0.72rem] transition-all duration-500 ${
                    isActive ? "scale-110 border border-bone opacity-100" : "opacity-55 group-hover:opacity-100"
                  }`}
                >
                  {c.kanji[0]}
                </span>
                <span
                  aria-hidden
                  className="pointer-events-none absolute right-10 whitespace-nowrap font-mono text-[0.65rem] uppercase tracking-[0.18em] opacity-0 transition-all duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
                >
                  {pad(i + 1)} · {c.label}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
