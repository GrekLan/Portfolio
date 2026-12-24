"use client";

import { rankings } from "@/data/content";
import { Counter, Reveal, Section } from "../ui/Motion";

/**
 * Chapter 06, after melon's Pricing: columns with a hairline on top (the first one in the accent),
 * "01 Name", a small label, a big figure and a caption.
 */
export function Rankings() {
  return (
    <Section id="rankings" chapter={6} kanji="等級" title="Rankings">
      <p className="-mt-8 mb-16 max-w-md text-muted md:-mt-12">
        Four numbers from contests and practice. Each one links to its profile where there is one.
      </p>
      <ol className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
        {rankings.map((r, i) => {
          const body = (
            <>
              <span aria-hidden className={`block h-px w-full ${i === 0 ? "bg-accent" : "bg-line/20"}`} />
              <p className="mt-5 flex items-baseline gap-3 text-[1.2rem] font-medium">
                <span className="meta">{String(i + 1).padStart(2, "0")}</span>
                {r.label}
              </p>
              <p className="meta mt-8">{r.href ? "Verified profile" : "Self-reported"}</p>
              <p className="mt-1 text-[clamp(2.8rem,4.6vw,4.2rem)] font-light leading-none tracking-[-0.05em]">
                <Counter value={r.value} prefix={r.prefix} suffix={r.suffix} />
              </p>
              <p className="mt-3 text-sm text-muted">{r.detail}</p>
            </>
          );
          return (
            <li key={r.label}>
              <Reveal delay={i * 0.06}>
                {r.href ? (
                  <a href={r.href} target="_blank" rel="noopener noreferrer" className="group block">
                    {body}
                    <span className="mt-4 inline-block text-sm link-draw">
                      View profile ↗<span className="sr-only"> (opens in a new tab)</span>
                    </span>
                  </a>
                ) : (
                  body
                )}
              </Reveal>
            </li>
          );
        })}
      </ol>
    </Section>
  );
}
