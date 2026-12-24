"use client";

import { leadership } from "@/data/content";
import { HobbyGlyph } from "../ui/Icons";
import { BlurWords, Reveal, Section } from "../ui/Motion";

/**
 * Chapter 07. Story of Love's centred serif interstitial ("In every chamber, …") opens the chapter,
 * then the roles sit in two columns with their headline figure.
 */
export function Leadership() {
  return (
    <Section id="leadership" chapter={7} kanji="指導" theme="paper" title="Leadership">
      <p className="mx-auto max-w-3xl py-10 text-center font-display text-[clamp(1.7rem,3.4vw,2.8rem)] leading-[1.2]">
        <BlurWords text="In every team I join, I end up teaching someone something." />
      </p>

      <div className="mt-16 grid gap-x-10 border-t border-line/15 md:grid-cols-2">
        {leadership.roles.map((r, i) => (
          <Reveal key={r.title} delay={i * 0.08}>
            <article className={`py-10 ${i > 0 ? "md:border-l md:border-line/15 md:pl-10" : ""}`}>
              <p className="meta">{r.org}</p>
              <h3 className="mt-2 text-[1.6rem] font-medium leading-tight tracking-[-0.02em]">{r.title}</h3>
              <p className="mt-8 text-[clamp(3.2rem,6vw,5.4rem)] font-light leading-none tracking-[-0.05em]">{r.metric}</p>
              <p className="meta mt-1">{r.metricLabel}</p>
              <p className="mt-6 max-w-md leading-relaxed text-muted">{r.detail}</p>
            </article>
          </Reveal>
        ))}
      </div>

      <div className="mt-10 border-t border-line/15 pt-8">
        <p className="meta">Off the clock</p>
        <ul className="mt-4 flex flex-wrap gap-2">
          {leadership.hobbies.map((h) => (
            <li key={h.name} className="chip text-sm">
              <HobbyGlyph icon={h.icon} size={16} />
              {h.name}
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}
