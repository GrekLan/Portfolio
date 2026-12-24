"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { skillGroups, skills, type SkillGroup } from "@/data/content";
import { APPEAR, Section } from "../ui/Motion";

const BLURBS: Record<SkillGroup, string> = {
  "Languages & Tools": "The languages I think in, and the agent tooling I build evaluation pipelines with.",
  "Frameworks & Data": "What ships the products: APIs, frontends, queues and the stores behind them.",
};

/**
 * Chapter 05, after melon's Insights: a dark feature card for the chosen group on the left, and a list
 * with mono metadata on the right. Picking a group swaps both.
 */
export function TechniqueScroll() {
  const [group, setGroup] = useState<SkillGroup>(skillGroups[0]);
  const list = skills.filter((s) => s.group === group);

  return (
    <Section
      id="scroll"
      chapter={5}
      kanji="術式"
      theme="shrine"
      title="Techniques"
      aside={
        <div role="group" aria-label="Skill group" className="flex gap-2">
          {skillGroups.map((g) => (
            <button key={g} type="button" onClick={() => setGroup(g)} aria-pressed={group === g} className="pill aria-pressed:bg-ink aria-pressed:text-bg">
              {g}
            </button>
          ))}
        </div>
      }
    >
      <div className="grid gap-8 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:gap-12">
        <div className="relative flex min-h-[340px] flex-col justify-between overflow-hidden rounded-[6px] bg-[#121316] p-7 text-bone md:sticky md:top-28 md:self-start">
          <span aria-hidden className="kanji-v absolute right-5 top-6 text-[2.6rem] text-bone/15">
            術式
          </span>
          {/* A scan line passes over the card, as on melon's feature card. */}
          <span aria-hidden className="absolute inset-x-0 top-1/2 h-px bg-[#8ab4ff]/70 shadow-[0_0_16px_#8ab4ff]" />
          <p className="meta text-bone/70">
            {String(list.length).padStart(2, "0")} techniques
          </p>
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={group}
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -20, opacity: 0 }}
              transition={{ duration: 0.5, ease: APPEAR }}
              className="max-w-[14ch] text-[2.2rem] font-light leading-[1] tracking-[-0.04em]"
            >
              {group}
            </motion.p>
          </AnimatePresence>
          <p className="max-w-[34ch] text-sm leading-relaxed text-bone/70">{BLURBS[group]}</p>
        </div>

        <ol className="border-t border-line/15" aria-live="polite">
          {list.map((s, i) => (
            <motion.li
              key={`${group}-${s.name}`}
              initial={{ y: 14, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.5, delay: i * 0.035, ease: APPEAR }}
              className="group grid grid-cols-[1fr_auto] items-baseline gap-4 border-b border-line/15 py-5"
            >
              <span className="text-[1.4rem] font-normal leading-tight tracking-[-0.02em] transition-transform duration-500 group-hover:translate-x-2">
                {s.name}
              </span>
              <span className="meta">
                {String(i + 1).padStart(2, "0")} · {group.split(" ")[0]} →
              </span>
            </motion.li>
          ))}
        </ol>
      </div>
    </Section>
  );
}
