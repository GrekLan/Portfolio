"use client";

import { AnimatePresence, motion, useInView } from "framer-motion";
import { useRef, useState } from "react";
import { useApp } from "@/context/AppProvider";
import { missions, type Agent, type Mission } from "@/data/content";
import { APPEAR, Section } from "../ui/Motion";

// Triangle layout in a 360x300 box: top, bottom-left, bottom-right.
const NODE_POS = [
  { x: 180, y: 46 },
  { x: 56, y: 252 },
  { x: 304, y: 252 },
] as const;

function TrinityTriad({ agents }: { agents: readonly Agent[] }) {
  const [active, setActive] = useState(0);
  const { reducedMotion } = useApp();
  const box = useRef<HTMLDivElement>(null);
  // stroke-dashoffset can't run on the compositor, so only animate while on screen.
  const inView = useInView(box);
  const current = agents[active];

  return (
    <div ref={box} className="mt-6 grid items-center gap-5 rounded-xl border border-line/12 p-4 sm:grid-cols-[minmax(0,220px)_1fr]">
      <div className="relative mx-auto aspect-[6/5] w-full max-w-[220px]">
        <svg viewBox="0 0 360 300" className="absolute inset-0 h-full w-full" aria-hidden>
          {NODE_POS.map((a, i) => {
            const b = NODE_POS[(i + 1) % 3];
            return (
              <g key={i}>
                <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="rgb(var(--line) / 0.14)" strokeWidth="1.5" />
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke="rgb(var(--accent))"
                  strokeWidth="1.5"
                  strokeDasharray="4 16"
                  className={reducedMotion || !inView ? "" : "[animation:triad-flow_1.8s_linear_infinite]"}
                />
              </g>
            );
          })}
          <circle cx="180" cy="183" r="34" fill="none" stroke="rgb(var(--line) / 0.25)" strokeDasharray="2 5" />
          <text x="180" y="187" textAnchor="middle" fill="rgb(var(--text))" fontSize="11" letterSpacing="3" fontFamily="var(--font-mono)">
            TRINITY
          </text>
        </svg>
        {agents.map((agent, i) => (
          <button
            key={agent.name}
            type="button"
            onClick={() => setActive(i)}
            onMouseEnter={() => setActive(i)}
            onFocus={() => setActive(i)}
            aria-pressed={active === i}
            className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border px-3 py-1.5 font-mono text-[0.7rem] tracking-[0.15em] transition-colors ${
              active === i ? "border-ink bg-ink text-bg" : "border-line/25 bg-bg text-ink hover:border-line/60"
            }`}
            style={{ left: `${(NODE_POS[i].x / 360) * 100}%`, top: `${(NODE_POS[i].y / 300) * 100}%` }}
          >
            {agent.name}
          </button>
        ))}
      </div>
      <motion.div key={current.name} initial={{ x: 10 }} animate={{ x: 0 }} aria-live="polite">
        <p className="font-mono text-[0.68rem] uppercase tracking-[0.2em] text-accent">Agent · {current.role}</p>
        <p className="cond mt-1 text-4xl">{current.name}</p>
        <p className="mt-2 leading-relaxed text-muted">{current.detail}</p>
        <p className="mt-4 font-mono text-[0.68rem] text-muted">Select an agent to see its role in the loop.</p>
      </motion.div>
    </div>
  );
}

const monogram = (org: string) =>
  org
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

/** Route 66's map pin: a star in a rounded badge. */
function StarPin({ on }: { on: boolean }) {
  return (
    <svg aria-hidden width="30" height="36" viewBox="0 0 30 36">
      <path
        d="M15 35c-1-4-13-11-13-21A13 13 0 0 1 28 14c0 10-12 17-13 21z"
        fill={on ? "rgb(var(--text))" : "rgb(var(--bg))"}
        stroke="rgb(var(--text))"
        strokeWidth="1.3"
      />
      <path
        d="M15 7.5l2 4.2 4.6.6-3.4 3.2.9 4.5-4.1-2.3-4.1 2.3.9-4.5-3.4-3.2 4.6-.6z"
        fill={on ? "rgb(var(--bg))" : "rgb(var(--text))"}
      />
    </svg>
  );
}

/** Left column: melon's experience rows, strung on a Route 66 dashed route with one pin per stop. */
function Route({ active, onPick }: { active: number; onPick: (i: number) => void }) {
  return (
    <ol className="relative" aria-label="Roles on the route">
      <span aria-hidden className="absolute bottom-8 left-[15px] top-8 w-0 border-l border-dashed border-line/30" />
      {missions.map((m, i) => {
        const on = i === active;
        return (
          <li key={m.id} className="relative">
            <button
              type="button"
              onClick={() => onPick(i)}
              aria-pressed={on}
              className={`group grid w-full grid-cols-[30px_44px_1fr] items-center gap-4 border-b border-line/12 py-6 text-left transition-colors ${
                on ? "" : "hover:bg-line/[0.03]"
              }`}
            >
              <span className="relative z-10 transition-transform duration-500 group-hover:-translate-y-0.5">
                <StarPin on={on} />
              </span>
              <span
                aria-hidden
                className={`grid h-11 w-11 place-items-center rounded-[4px] font-cond text-lg font-semibold transition-colors ${
                  on ? "bg-ink text-bg" : "bg-line/10"
                }`}
              >
                {monogram(m.org)}
              </span>
              <span className="grid gap-1 sm:grid-cols-[1fr_auto] sm:items-baseline sm:gap-4">
                <span>
                  <span className="block text-[1.15rem] font-medium leading-tight">{m.org}</span>
                  <span className="block text-sm text-muted">{m.title}</span>
                </span>
                <span className="meta whitespace-nowrap">{m.period}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

/** Route 66's postcard: tilted, framed, a script kicker over a big condensed name, then the details. */
function Postcard({ mission, index }: { mission: Mission; index: number }) {
  const { reducedMotion } = useApp();
  const tilt = index % 2 === 0 ? -1.6 : 1.4;
  return (
    <motion.article
      key={mission.id}
      aria-labelledby={`stop-${mission.id}`}
      initial={reducedMotion ? false : { y: 60, rotate: tilt * 4, opacity: 0 }}
      animate={{ y: 0, rotate: tilt, opacity: 1 }}
      exit={reducedMotion ? undefined : { y: -40, rotate: -tilt * 3, opacity: 0 }}
      transition={{ duration: 0.75, ease: APPEAR }}
      className="theme-paper relative rounded-[14px] p-3 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8)] sm:p-4"
    >
      {/* The "photo": a dark panel with the stop's name set like a state postcard. */}
      <div className="relative overflow-hidden rounded-[8px] bg-[#121316] px-6 pb-7 pt-16 text-bone sm:px-8">
        <svg aria-hidden viewBox="0 0 400 160" className="absolute inset-x-0 top-0 h-full w-full opacity-[0.12]" preserveAspectRatio="none">
          {[30, 55, 80, 105, 130].map((y, i) => (
            <path key={y} d={`M0 ${y} C 90 ${y - 20 + i * 4}, 160 ${y + 26}, 250 ${y - 6} S 360 ${y - 24}, 400 ${y}`} fill="none" stroke="#eee9e1" />
          ))}
        </svg>
        <p className="meta absolute left-6 top-5 text-bone/70 sm:left-8">
          Stop {String(index + 1).padStart(2, "0")} · {mission.location}
        </p>
        <p className="relative font-script text-4xl leading-none text-gojo">{mission.title.includes("Intern") ? "Intern" : "Role"}</p>
        <h3 id={`stop-${mission.id}`} className="cond relative mt-1 text-[clamp(3rem,6vw,5rem)] leading-[0.85]">
          {mission.org}
        </h3>
        <p className="relative mt-3 text-sm text-bone/80">
          {mission.title} · {mission.period}
        </p>
      </div>

      <div className="px-3 pb-3 pt-6 sm:px-4">
        <p className="text-[1.05rem] leading-relaxed">{mission.summary}</p>
        <ul className="mt-4 space-y-2.5">
          {mission.bullets.map((b) => (
            <li key={b.slice(0, 30)} className="flex gap-3 text-[0.95rem] leading-relaxed text-muted">
              <span aria-hidden className="mt-[0.7em] h-px w-4 shrink-0 bg-line/40" />
              <span>{b}</span>
            </li>
          ))}
        </ul>
        {mission.stats && (
          <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3 border-t border-line/12 pt-5">
            {mission.stats.map((s) => (
              <div key={s.label}>
                <dt className="meta">{s.label}</dt>
                <dd className="cond text-4xl leading-none">{s.value}</dd>
              </div>
            ))}
          </dl>
        )}
        {mission.triad && <TrinityTriad agents={mission.triad} />}
      </div>
    </motion.article>
  );
}

/**
 * Chapter 03, after Route 66's map: every role is a stop on a route. Picking a stop (or the
 * Prev/Next diamonds) brings up its postcard, and the counter collects the stops you have seen.
 */
export function Missions() {
  const [active, setActive] = useState(0);
  const [seen, setSeen] = useState<ReadonlySet<number>>(() => new Set([0]));
  const pick = (i: number) => {
    setActive(i);
    setSeen((prev) => new Set(prev).add(i));
  };
  const last = missions.length - 1;

  return (
    <Section
      id="missions"
      chapter={3}
      kanji="経歴"
      title="Experience"
      aside={
        <p className="flex items-center gap-3 rounded-[6px] border border-line/20 py-1 pl-3 pr-2" aria-live="polite">
          <span className="cond text-[0.62rem] leading-[1.05] text-muted">
            Stops
            <br />
            collected
          </span>
          <span className="cond text-3xl leading-none tabular-nums">
            {seen.size}/{missions.length}
          </span>
        </p>
      }
    >
      <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-16">
        <div className="lg:sticky lg:top-28">
          <Route active={active} onPick={pick} />
          <div className="mt-8 flex items-center justify-between">
            <button type="button" onClick={() => pick(Math.max(0, active - 1))} disabled={active === 0} className="group flex items-center gap-4 disabled:opacity-30">
              <span className="diamond" aria-hidden>
                <span>←</span>
              </span>
              <span className="cond text-sm tracking-[0.12em]">Prev. stop</span>
            </button>
            <button type="button" onClick={() => pick(Math.min(last, active + 1))} disabled={active === last} className="group flex items-center gap-4 disabled:opacity-30">
              <span className="cond text-sm tracking-[0.12em]">Next stop</span>
              <span className="diamond" aria-hidden>
                <span>→</span>
              </span>
            </button>
          </div>
        </div>
        <div aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <Postcard key={missions[active].id} mission={missions[active]} index={active} />
          </AnimatePresence>
        </div>
      </div>
    </Section>
  );
}
