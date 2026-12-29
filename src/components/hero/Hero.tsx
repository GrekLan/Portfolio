"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useApp } from "@/context/AppProvider";
import { domains, gojoPoses, profile } from "@/data/content";
import { formatIst } from "@/lib/utils";
import { BlurWords } from "../ui/Motion";

// three.js and the model only load once the visitor is past the gate.
const ModelStage = dynamic(() => import("../three/ModelStage"), { ssr: false });

const CLOCK_MS = 30_000;

/** Choose which of the Gojo model's animations plays; clips crossfade in the stage. */
function PoseSwitcher({ pose, onPose }: { pose: number; onPose: (i: number) => void }) {
  return (
    <div role="group" aria-label="Gojo's animation" className="flex flex-wrap items-center gap-1.5">
      <span className="meta mr-1">Gojo</span>
      {gojoPoses.map((p, i) => (
        <button
          key={p.clip}
          type="button"
          aria-pressed={pose === i}
          onClick={() => onPose(i)}
          className={`rounded-full border px-3 py-1 font-mono text-[0.66rem] uppercase tracking-[0.12em] transition-colors ${
            pose === i ? "border-gojo bg-gojo text-[#07101f]" : "border-line/20 bg-bg/50 text-text/75 backdrop-blur hover:border-gojo/70"
          }`}
        >
          {p.label}
        </button>
      ))}
    </div>
  );
}

/** melon.studio's status block: live local time and location, then availability with a dot. */
function Status() {
  const [time, setTime] = useState("");
  useEffect(() => {
    const tick = () => setTime(formatIst(new Date()));
    tick();
    const t = window.setInterval(tick, CLOCK_MS);
    return () => window.clearInterval(t);
  }, []);
  return (
    <div className="text-[0.95rem] leading-snug md:text-right">
      <p className="font-medium tabular-nums">
        {time || "--:-- IST"} {profile.location}
      </p>
      <p className="mt-0.5 inline-flex items-center gap-2 font-medium">
        <span aria-hidden className="h-[7px] w-[7px] rounded-full bg-gojo" />
        Open to engineering roles.
      </p>
    </div>
  );
}

/**
 * Chapter 01. melon.studio's hero (a giant wordmark bleeding off the top, a one-line statement left,
 * a status block right) with Orvae's chapter block bottom-left (filled tag, serif headline that
 * focuses word by word, round "Know more" button). Gojo stands in front of the wordmark.
 */
export function Hero() {
  const { goTo, openShrine, lowEnd, stage } = useApp();
  const [pose, setPose] = useState(0);
  const showModel = !lowEnd && stage === "site";

  return (
    <section
      id="hero"
      tabIndex={-1}
      aria-labelledby="hero-title"
      className="theme-void relative z-10 flex min-h-[100svh] flex-col overflow-hidden outline-none"
    >
      {/* The wordmark: one line, wider than the screen, cropped at the top like melon's. */}
      <h1 id="hero-title" className="pointer-events-none select-none pt-20 text-center md:pt-14 font-display uppercase leading-[0.78] tracking-[-0.02em]">
        <span className="rise" style={{ ["--i" as string]: 0 }}>
          <span className="whitespace-nowrap text-[min(21.5vw,34svh)] md:text-[min(23.5vw,34svh)]">{profile.firstName}</span>
        </span>
        <span className="sr-only"> {profile.lastName}, {profile.role}</span>
      </h1>

      <div className="wrap relative z-20 mt-6 grid gap-6 md:grid-cols-[1fr_auto]">
        <p className="max-w-md text-[1.35rem] font-normal leading-[1.15] tracking-[-0.02em] md:text-[1.6rem]">
          {profile.name}. I build evaluation tooling for frontier models, and full-stack products.
        </p>
        <Status />
      </div>

      {/* Gojo. On phones he gets his own stage between the intro and the chapter block, so no text
          sits on him; from md up he stands in front of the wordmark, behind the text. */}
      <div
        className={`pointer-events-none relative z-0 mt-6 h-[54svh] w-full md:absolute md:inset-x-0 md:bottom-0 md:z-10 md:mx-auto md:mt-0 md:block md:h-[78svh] md:max-w-[720px] ${
          showModel ? "" : "hidden"
        }`}
      >
        <span aria-hidden className="absolute bottom-[6%] left-1/2 aspect-square w-[68%] -translate-x-1/2 rounded-full border border-line/10" />
        <p aria-hidden className="kanji-v absolute right-[8%] top-[22%] text-sm text-gojo/70">
          {domains.gojo.kanji}
        </p>
        {showModel && (
          <ModelStage
            url="/models/gojo.glb"
            clip={gojoPoses[pose].clip}
            rim="#8ab4ff"
            className="absolute inset-0"
            label="Animated 3D model of Satoru Gojo standing at ease"
          />
        )}
      </div>

      {/* Orvae's chapter block. */}
      <div className="wrap relative z-20 mt-auto pb-24 pt-4 md:pt-10">
        <div className="max-w-md">
          <p className="chapter-tag">Chapter 01</p>
          <p className="title-serif mt-4">
            <BlurWords text={profile.role} />
          </p>
          <p className="mt-2 text-muted">{profile.subtitleParts.slice(1).join(" · ")}</p>
          {/* Wide screens fit all three on one line; narrower ones drop "Know more" below. */}
          <div className="mt-6 flex flex-wrap items-center gap-4 xl:w-max">
            <button type="button" onClick={openShrine} className="pill">
              Open the projects
              <span aria-hidden className="hidden font-jp normal-case tracking-normal text-shrine-text sm:inline">
                {domains.sukuna.kanji}
              </span>
            </button>
            <a href={profile.resumeUrl} target="_blank" rel="noopener noreferrer" className="pill-solid">
              Résumé ↗<span className="sr-only"> (opens in a new tab)</span>
            </a>
            <button type="button" onClick={() => goTo("about")} className="group flex items-center gap-3">
              <span className="round-btn" aria-hidden>
                <svg width="12" height="14" viewBox="0 0 12 14" fill="currentColor">
                  <path d="M0 0l12 7-12 7z" />
                </svg>
              </span>
              <span className="text-[0.72rem] font-semibold uppercase tracking-[0.14em]">Know more</span>
            </button>
          </div>
          <p className="mt-5 text-[0.75rem] text-muted">
            The work is sealed in a cursed case:{" "}
            <span className="hidden [@media(pointer:fine)]:inline">
              press <kbd className="rounded border border-line/25 px-1.5 font-mono">D</kbd> to find it.
            </span>
            <span className="[@media(pointer:fine)]:hidden">open the projects to find it.</span>
          </p>
          {showModel && (
            <div className="mt-5 hidden sm:block">
              <PoseSwitcher pose={pose} onPose={setPose} />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
