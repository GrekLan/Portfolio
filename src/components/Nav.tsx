"use client";

import { useApp } from "@/context/AppProvider";
import { chapters, nav, profile } from "@/data/content";
import { useActiveChapter } from "@/hooks/useActiveChapter";
import { useModKey } from "@/hooks/useModKey";

const BARS = [0, 1, 2, 3, 4];
const pad = (n: number) => String(n).padStart(2, "0");

/** Orvae's MUSIC pill: a small wave that only moves while sound is on. */
function MusicPill() {
  const { soundOn, toggleSound, reducedMotion } = useApp();
  return (
    <button
      type="button"
      className="pill"
      onClick={toggleSound}
      aria-pressed={soundOn}
      disabled={reducedMotion}
      aria-label={reducedMotion ? "Sound is off while reduced motion is on" : soundOn ? "Mute sound (M)" : "Turn sound on (M)"}
    >
      <span aria-hidden>Music</span>
      <span aria-hidden className="flex h-3 items-center gap-[2px]">
        {BARS.map((i) => (
          <span
            key={i}
            className={`h-full w-[2px] rounded-full bg-current ${soundOn ? "animate-wave" : "scale-y-[0.3]"}`}
            style={{ animationDelay: `${i * 0.11}s` }}
          />
        ))}
      </span>
    </button>
  );
}

/** Route 66's "Collect all" counter, here counting the chapters you have visited. */
function CollectCounter() {
  const { visited } = useActiveChapter();
  return (
    <p className="hidden items-center gap-3 rounded-[6px] border border-line/20 bg-bg/60 py-1 pl-3 pr-2 backdrop-blur md:flex" aria-live="polite">
      <span className="cond text-[0.62rem] leading-[1.05] text-muted">
        Chapters
        <br />
        visited
      </span>
      <span className="cond text-2xl leading-none tabular-nums">
        {visited}/{chapters.length}
      </span>
      <span className="sr-only">
        {pad(visited)} of {chapters.length} chapters visited
      </span>
    </p>
  );
}

/**
 * Top chrome. Left: Orvae's round monogram and About pill. Centre: melon-style links with superscript counts.
 * Right: Route 66's collect counter, Orvae's Music pill and the command menu.
 */
export function Nav() {
  const { setPaletteOpen, goTo, stage } = useApp();
  const modKey = useModKey();
  const { active } = useActiveChapter();
  if (stage !== "site") return null;

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50">
      <nav aria-label="Primary" className="wrap pointer-events-auto flex items-center gap-3 py-4">
        <a href="#hero" className="round-btn h-10 w-10 bg-bg/60 font-display text-sm backdrop-blur" aria-label={`${profile.name}, back to top`}>
          AG
        </a>
        <button type="button" className="pill" onClick={() => goTo("about")}>
          About
        </button>

        <ul className="mx-auto hidden h-10 items-center gap-7 rounded-full border border-line/15 bg-bg/60 px-6 text-[0.95rem] backdrop-blur xl:flex">
          {nav.slice(1).map((item) => {
            const isActive = active === item.id;
            return (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  aria-current={isActive ? "location" : undefined}
                  className={`link-draw lowercase ${isActive ? "[background-size:100%_1px]" : ""}`}
                >
                  {item.label}
                  {item.count !== undefined && <sup className="ml-0.5 font-mono text-[0.6rem] opacity-70">({item.count})</sup>}
                </a>
              </li>
            );
          })}
        </ul>

        <div className="ml-auto flex items-center gap-2 xl:ml-0">
          <CollectCounter />
          <MusicPill />
          <button type="button" className="pill px-3" onClick={() => setPaletteOpen(true)} aria-label={`Open command menu (${modKey === "⌘" ? "Command" : "Ctrl"}+K)`}>
            <span aria-hidden className="hidden sm:inline">
              {modKey === "⌘" ? "⌘K" : "Ctrl K"}
            </span>
            <span aria-hidden className="sm:hidden">Menu</span>
          </button>
        </div>
      </nav>
    </header>
  );
}
