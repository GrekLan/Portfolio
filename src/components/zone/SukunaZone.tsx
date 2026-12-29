"use client";

import { useEffect, useRef } from "react";
import { useApp } from "@/context/AppProvider";
import { seal } from "@/data/content";
import { refreshChapters } from "@/hooks/useActiveChapter";
import { useMedia } from "@/hooks/useMedia";
import { Rankings } from "../sections/Rankings";
import { TechniqueScroll } from "../sections/TechniqueScroll";
import { Techniques } from "../sections/Techniques";
import { FugaReel } from "./FugaReel";
import { JellyField } from "./JellyField";
import { SealedSuitcase } from "./SealedSuitcase";

const TAPE_REPEAT = 6;

/** Talisman tape across the zone's threshold: "sealed" until the fingers are home. */
function SealTape({ broken }: { broken: boolean }) {
  const words = broken ? seal.broken : seal.tape;
  const run = Array.from({ length: TAPE_REPEAT }, () => words).flat();
  return (
    <div aria-hidden className="relative z-20 -rotate-1 overflow-hidden border-y border-[#1a0304]/40 bg-[#efe4cc] py-2 text-[#a3161f]">
      <div className="seal-tape flex w-max gap-8 whitespace-nowrap font-mono text-[0.72rem] font-semibold uppercase tracking-[0.3em]">
        {[0, 1].map((copy) => (
          <span key={copy} className="flex gap-8">
            {run.map((w, i) => (
              <span key={i} className={/[぀-鿿]/.test(w) ? "font-jp tracking-[0.2em]" : ""}>
                {w} <span className="opacity-50">✕</span>
              </span>
            ))}
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * Sukuna's zone: the projects and skills, sealed in a cursed case until five fingers come home,
 * then the rankings. Red jelly replaces the bubbles for the zone's whole height.
 */
export function SukunaZone() {
  const { sealBroken } = useApp();
  const zone = useRef<HTMLDivElement>(null);
  // On phones the blobs sit right behind the text: keep them dimmer there.
  const phone = useMedia("(max-width: 767px)");

  // The chapters inside were swapped: point the scroll spy at the new sections.
  useEffect(() => {
    const id = window.setTimeout(refreshChapters, 0);
    return () => window.clearTimeout(id);
  }, [sealBroken]);

  return (
    <div ref={zone} className="zone-sukuna theme-shrine relative">
      <JellyField zoneRef={zone} intensity={(sealBroken ? 0.6 : 1) * (phone ? 0.55 : 1)} />
      <SealTape broken={sealBroken} />
      {sealBroken ? (
        <>
          <Techniques />
          <TechniqueScroll />
        </>
      ) : (
        <SealedSuitcase />
      )}
      <FugaReel />
      <Rankings />
    </div>
  );
}
