"use client";

import { about, gradeCard } from "@/data/content";
import { Counter, Reveal, Section } from "../ui/Motion";

/**
 * Chapter 02, after melon.studio's About: the page turns light, a huge light-weight statement carries
 * an inline round avatar, then narrow columns sit offset to the right.
 */
export function About() {
  return (
    <Section id="about" chapter={2} kanji={about.kanji} theme="paper" title="About me">
      <Reveal>
        <p className="statement max-w-[22ch] sm:max-w-[28ch]">
          I’m Aryansh
          <span
            aria-hidden
            className="mx-[0.2em] inline-grid h-[0.92em] w-[0.92em] translate-y-[0.12em] place-items-center rounded-full bg-[#2f5fb8] align-baseline font-display text-[0.36em] tracking-normal text-[#f3ede6]"
          >
            AG
          </span>
          — a software engineer working where large language models meet rigorous engineering.
        </p>
      </Reveal>

      <div className="mt-20 grid gap-10 md:ml-[33%] md:grid-cols-3 md:gap-8">
        {about.body.map((p, i) => (
          <Reveal key={p.slice(0, 20)} delay={i * 0.08}>
            <p className="max-w-[30ch] text-[1.02rem] leading-[1.45]">{p}</p>
          </Reveal>
        ))}
        <Reveal delay={0.16}>
          <dl className="space-y-4 text-[0.95rem]">
            <div>
              <dt className="meta">Education</dt>
              <dd className="mt-1 font-medium">{about.education.school}</dd>
              <dd className="text-muted">{about.education.degree}</dd>
            </div>
            {about.quickFacts.map((f) => (
              <div key={f.label}>
                <dt className="meta">{f.label}</dt>
                <dd className="mt-1">{f.value}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </div>

      <dl className="mt-24 grid grid-cols-3 border-t border-line/15">
        {gradeCard.stats.map((s, i) => (
          <div key={s.label} className={`pt-5 ${i > 0 ? "border-l border-line/15 pl-4 sm:pl-6" : ""}`}>
            <dt className="meta">{s.label}</dt>
            <dd className="mt-3 text-[clamp(2.4rem,6vw,5rem)] font-light leading-none tracking-[-0.05em]">
              <Counter value={s.value} decimals={s.decimals} suffix={s.suffix} />
            </dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}
