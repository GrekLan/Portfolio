"use client";

// Motion primitives: the number counter and the chapter shell every section sits in.

import { animate, motion, useInView } from "framer-motion";
import { useEffect, useRef, type ReactNode } from "react";
import { useApp } from "@/context/AppProvider";
import type { Theme } from "@/data/content";
import { formatNumber } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;
/** The appear curve measured on melon.studio. */
export const APPEAR = [0.11, 0.06, 0.18, 1] as const;

export function Counter({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  className,
}: {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-5% 0px" });
  const { reducedMotion } = useApp();
  const final = `${prefix}${formatNumber(value, decimals)}${suffix}`;

  useEffect(() => {
    const el = ref.current;
    if (!el || !inView) return;
    if (reducedMotion) {
      el.textContent = final;
      return;
    }
    const controls = animate(0, value, {
      duration: 1.6,
      ease: EASE,
      onUpdate: (v) => {
        el.textContent = `${prefix}${formatNumber(v, decimals)}${suffix}`;
      },
    });
    return () => controls.stop();
  }, [inView, reducedMotion, value, decimals, prefix, suffix, final]);

  return (
    <span className={className}>
      <span className="sr-only">{final}</span>
      {/* Invisible final value reserves the width, so counting never shifts layout. */}
      <span aria-hidden className="relative inline-block tabular-nums">
        <span className="invisible">{final}</span>
        <span ref={ref} className="absolute inset-0 whitespace-nowrap">
          {`${prefix}${formatNumber(0, decimals)}${suffix}`}
        </span>
      </span>
    </span>
  );
}

/** Content that slides up into place as it enters. Transform only, so text keeps full contrast. */
export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const { reducedMotion } = useApp();
  return (
    <motion.div
      className={className}
      initial={reducedMotion ? false : { y: 28 }}
      whileInView={{ y: 0 }}
      viewport={{ once: true, margin: "-8% 0px" }}
      transition={{ duration: 0.85, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

/** Orvae's headline treatment: each word comes into focus in turn. */
export function BlurWords({ text, className }: { text: string; className?: string }) {
  const { reducedMotion } = useApp();
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  const words = text.split(" ");
  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {words.map((w, i) => (
          <span
            key={`${w}-${i}`}
            className={!inView ? "inline-block opacity-0" : reducedMotion ? "inline-block" : "blur-word"}
            style={{ ["--i" as string]: i }}
          >
            {w}
            {i < words.length - 1 ? "\u00a0" : ""}
          </span>
        ))}
      </span>
    </span>
  );
}

export function Section({
  id,
  chapter,
  kanji,
  title,
  theme = "void",
  children,
  className,
  aside,
}: {
  id: string;
  /** Chapter number shown in the Orvae-style tag. */
  chapter: number;
  kanji: string;
  title: string;
  theme?: Theme;
  children: ReactNode;
  className?: string;
  /** Optional element beside the title, such as a count or a link (melon's "All notes →"). */
  aside?: ReactNode;
}) {
  const { reducedMotion } = useApp();
  return (
    <section
      id={id}
      tabIndex={-1}
      aria-labelledby={`${id}-title`}
      className={`theme-${theme} relative z-10 scroll-mt-4 py-28 outline-none md:py-40 ${className ?? ""}`}
    >
      <div className="wrap">
        <header className="mb-14 flex flex-wrap items-end justify-between gap-6 md:mb-20">
          <div>
            <p className="chapter-tag">
              Chapter {String(chapter).padStart(2, "0")}
              <span aria-hidden className="font-jp normal-case tracking-[0.25em]">
                {kanji}
              </span>
            </p>
            <h2 id={`${id}-title`} className="title-xl mt-6 -mb-[0.16em] overflow-hidden pb-[0.22em]">
              <motion.span
                className="block"
                // Must stay under 125%: past that the title starts fully clipped and never counts as in view.
                initial={reducedMotion ? false : { y: "122%" }}
                whileInView={{ y: 0 }}
                viewport={{ once: true, margin: "-10% 0px" }}
                // Quick out, soft landing: the title is readable within a beat of scrolling in.
                transition={{ duration: 0.9, ease: EASE }}
              >
                {title}
              </motion.span>
            </h2>
          </div>
          {aside}
        </header>
        {children}
      </div>
    </section>
  );
}
