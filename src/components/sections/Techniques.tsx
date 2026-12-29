"use client";

import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { PROJECTS_ID, useApp } from "@/context/AppProvider";
import { domains, projects, type Project } from "@/data/content";
import { audio } from "@/lib/audio";
import { ArrowUpRightIcon } from "../ui/Icons";
import { Magnetic } from "../ui/Magnetic";
import { APPEAR, Section } from "../ui/Motion";

const ModelStage = dynamic(() => import("../three/ModelStage"), { ssr: false });

/** The broken seal: replay the domain, or put the work back in the case and play again. */
function ShrineStrip() {
  const { openShrine, reseal } = useApp();
  return (
    <div className="mb-20 flex flex-wrap items-center gap-x-8 gap-y-4 border-y border-line/12 py-6">
      <p aria-hidden className="font-jp text-3xl text-accent">
        {domains.sukuna.kanji}
      </p>
      <p className="meta max-w-sm">
        Seal broken. Domain Expansion: {domains.sukuna.name}. Every project here was cut to ship.
      </p>
      <div className="ml-auto flex flex-wrap gap-3">
        <button type="button" onClick={openShrine} className="pill">
          Expand again
        </button>
        <button type="button" onClick={reseal} className="pill">
          Seal it again
        </button>
      </div>
    </div>
  );
}

/** An original mock of Unsent's core screen: the message you got, and the reply it coaches you to. */
function ChatMock() {
  return (
    <div className="flex h-full flex-col justify-center gap-3 p-6 text-[0.85rem] sm:p-10" aria-hidden>
      <p className="meta">Incoming · 11:48 PM</p>
      <p className="max-w-[80%] rounded-2xl rounded-bl-sm bg-white/[0.07] px-4 py-3">we need to talk about tomorrow.</p>
      <p className="meta mt-3 text-accent">Unsent suggests</p>
      <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-[rgb(var(--accent))] px-4 py-3 text-[#0f0304]">
        Of course. Is everything okay? I’m free after 6 if you want to call.
      </p>
      <div className="mt-2 flex gap-2">
        {["Warmer", "Shorter", "Confident"].map((t) => (
          <span key={t} className="chip text-[0.7rem]">
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}

const SEATS = 50;

/** The load test as a seating plan: every contested seat sold, each exactly once. */
function SeatsMock() {
  return (
    <div className="flex h-full flex-col justify-center gap-4 p-6 text-[0.85rem] sm:p-10" aria-hidden>
      <p className="meta">Load test · {SEATS} contested seats</p>
      <div className="rounded-full border border-line/15 py-1.5 text-center font-mono text-[0.66rem] uppercase tracking-[0.3em] text-muted">
        Stage
      </div>
      <div className="grid grid-cols-10 gap-1.5 sm:gap-2">
        {Array.from({ length: SEATS }, (_, i) => (
          <span key={i} className="aspect-square rounded-t-[5px] rounded-b-[2px] bg-[rgb(var(--accent))]" />
        ))}
      </div>
      <p className="flex flex-wrap items-center justify-between gap-2 font-mono text-[0.72rem]">
        <span className="text-accent">50 sold</span>
        <span className="text-muted">0 double-booked</span>
      </p>
    </div>
  );
}

const TRACE = [
  { step: "Guardrails", detail: "Question passes the safety check" },
  { step: "Planner", detail: "Needs the documents: search" },
  { step: "Retriever", detail: "15 chunks from Qdrant, best 5 kept" },
  { step: "Responder", detail: "Answers from those 5 chunks" },
] as const;

/** One question's path through the RAG agent, in the order the graph runs it. */
function TraceMock() {
  return (
    <div className="flex h-full flex-col justify-center gap-4 p-6 text-[0.85rem] sm:p-10" aria-hidden>
      <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-white/[0.07] px-4 py-3">
        How do you start Redis for a Kubernetes work queue?
      </p>
      <ol className="mt-2 space-y-4 border-l border-accent/50 pl-5">
        {TRACE.map((t) => (
          <li key={t.step} className="relative">
            <span className="absolute -left-[1.55rem] top-1.5 h-2 w-2 rounded-full bg-[rgb(var(--accent))]" />
            <p className="font-mono text-[0.72rem] uppercase tracking-[0.12em] text-accent">{t.step}</p>
            <p className="mt-0.5">{t.detail}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** The project's headline numbers, two by two. */
function Metrics({ metrics }: { metrics: NonNullable<Project["metrics"]> }) {
  return (
    <dl className="grid h-full grid-cols-2 border-t border-line/15 md:border-l md:border-t-0">
      {metrics.map((m, i) => (
        <div
          key={m.label}
          className={`flex flex-col-reverse justify-end gap-2 p-5 sm:p-7 ${i % 2 ? "border-l border-line/15" : ""} ${i > 1 ? "border-t border-line/15" : ""}`}
        >
          <dt className="meta">{m.label}</dt>
          <dd className="whitespace-nowrap text-[clamp(1.7rem,3vw,2.7rem)] font-light leading-none tracking-[-0.04em]">{m.value}</dd>
        </div>
      ))}
    </dl>
  );
}

const VISUALS = { chat: ChatMock, seats: SeatsMock, trace: TraceMock } as const;

/** Itadori, Sukuna's vessel, stands inside the card. */
function Vessel() {
  const { lowEnd, stage } = useApp();
  return (
    <div className="relative min-h-[340px]">
      <span aria-hidden className="absolute inset-x-[12%] bottom-[5%] top-[6%] rounded-t-full border border-accent/25" />
      {!lowEnd && stage === "site" && (
        <ModelStage
          url="/models/itadori.glb"
          rim="#e5524a"
          turn={-0.35}
          className="absolute inset-0"
          label="Animated 3D model of Yuji Itadori, Sukuna's vessel"
        />
      )}
    </div>
  );
}

/** Node positions for the blueprint diagram, as % of a 16:9 frame. */
const NODES = [
  { x: 14, y: 30 },
  { x: 38, y: 18 },
  { x: 62, y: 30 },
  { x: 86, y: 18 },
  { x: 14, y: 70 },
  { x: 38, y: 82 },
  { x: 62, y: 70 },
  { x: 86, y: 82 },
] as const;

/**
 * Orvae's "Know more": the scene drops to a dark, outlined blueprint and a caption comes in word by
 * word, with CLOSE in the corner. Here the blueprint is the project's architecture.
 */
function Blueprint({ project, onClose }: { project: Project; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      previous?.focus({ preventScroll: true });
    };
  }, [onClose]);

  const nodes = project.stack.slice(0, NODES.length);
  const words = project.build.split(" ");

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`${project.name} architecture`}
      className="theme-shrine fixed inset-0 z-[88] flex flex-col bg-[#0b0203]/[0.97] p-5 sm:p-8"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="flex items-center justify-between">
        <p className="chapter-tag">Blueprint · {project.name}</p>
        <button ref={closeRef} type="button" onClick={onClose} className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] link-draw">
          Close
        </button>
      </div>

      <div className="relative mx-auto my-6 aspect-video w-full max-w-5xl flex-1">
        <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          {nodes.slice(1).map((_, i) => {
            const a = NODES[i];
            const b = NODES[i + 1];
            return (
              <line
                key={i}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke="rgb(229 82 74 / 0.7)"
                strokeWidth="0.25"
                vectorEffect="non-scaling-stroke"
                pathLength={1}
                className="draw-stroke"
                style={{ ["--draw-ms" as string]: "700ms", ["--draw-delay" as string]: `${200 + i * 120}ms` }}
              />
            );
          })}
        </svg>
        {nodes.map((name, i) => (
          <motion.span
            key={name}
            className="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-[4px] border border-accent/70 bg-[#0b0203] px-3 py-2 font-mono text-[0.7rem] text-ink shadow-[0_0_24px_-6px_rgba(229,82,74,0.6)] sm:text-xs"
            style={{ left: `${NODES[i].x}%`, top: `${NODES[i].y}%` }}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.15 + i * 0.12, duration: 0.5 }}
          >
            {name}
          </motion.span>
        ))}
      </div>

      <p className="mx-auto max-w-3xl text-center text-[0.95rem] leading-relaxed sm:text-base">
        {words.map((w, i) => (
          <span key={`${w}-${i}`} className="blur-word" style={{ ["--i" as string]: i * 0.5 + 6 }}>
            {w}&nbsp;
          </span>
        ))}
      </p>
    </motion.div>
  );
}

/** melon's work card: a framed screen tilted back in 3D that settles flat as it scrolls in. */
function ProjectCard({ project }: { project: Project }) {
  const { reducedMotion, shrineSeen } = useApp();
  const [blueprint, setBlueprint] = useState(false);
  // Portals need document.body, so they wait for the client (and avoid a hydration mismatch).
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const Visual = VISUALS[project.visual];
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const rotateX = useTransform(scrollYProgress, [0, 1], [reducedMotion ? 0 : 28, 0]);
  const rotateZ = useTransform(scrollYProgress, [0, 1], [reducedMotion ? 0 : -6, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [reducedMotion ? 1 : 0.86, 1]);

  return (
    <article aria-labelledby={`project-${project.name}`} className="grid gap-10 lg:grid-cols-[260px_1fr] lg:gap-14">
      {/* Sticky caption, as on melon's work list. */}
      <div className="lg:sticky lg:top-32 lg:self-start">
        <h3 id={`project-${project.name}`} className="text-[1.6rem] font-medium leading-tight">
          {project.name}
        </h3>
        <p className="mt-1 text-muted">
          {project.tagline}, {project.date.split(" ").pop()}
        </p>
        <div className="mt-6 flex flex-col items-start gap-4">
          <button type="button" onClick={() => setBlueprint(true)} className="group flex items-center gap-3">
            <span className="round-btn" aria-hidden>
              <svg width="12" height="14" viewBox="0 0 12 14" fill="currentColor">
                <path d="M0 0l12 7-12 7z" />
              </svg>
            </span>
            <span className="text-[0.72rem] font-semibold uppercase tracking-[0.14em]">Know more</span>
          </button>
          {project.liveUrl && (
            <Magnetic>
              <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className="pill-solid" onClick={() => audio.play("gamble")}>
                Visit {project.name}
                <ArrowUpRightIcon size={14} />
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </Magnetic>
          )}
          {project.repoUrl && (
            <a href={project.repoUrl} target="_blank" rel="noopener noreferrer" className={project.liveUrl ? "pill" : "pill-solid"}>
              View code
              <ArrowUpRightIcon size={14} />
              <span className="sr-only"> for {project.name} on GitHub (opens in a new tab)</span>
            </a>
          )}
        </div>
      </div>

      <div>
        <div ref={ref} className="[perspective:1400px]">
          <motion.div
            style={{ rotateX, rotateZ, scale, transformOrigin: "50% 100%" }}
            className="relative overflow-hidden rounded-[18px] border border-line/12 bg-surface p-2 shadow-[0_60px_120px_-40px_rgba(0,0,0,0.9)]"
          >
            <motion.span
              aria-hidden
              className="absolute left-0 top-0 z-10 h-px w-full origin-left bg-accent"
              initial={false}
              animate={{ scaleX: shrineSeen ? 1 : 0 }}
              transition={{ duration: 1.2, ease: APPEAR }}
            />
            <div className="grid overflow-hidden rounded-[12px] bg-[#170708] md:grid-cols-[1.1fr_0.9fr]">
              <Visual />
              {project.metrics ? <Metrics metrics={project.metrics} /> : <Vessel />}
            </div>
          </motion.div>
        </div>

        {/* melon's narrow text columns under the work. */}
        <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:max-w-3xl">
          <div>
            <p className="meta">The problem</p>
            <p className="mt-2 leading-relaxed">{project.problem}</p>
          </div>
          <div>
            <p className="meta">The build</p>
            <p className="mt-2 leading-relaxed text-muted">{project.build}</p>
          </div>
        </div>
        {project.highlights && (
          <div className="mt-10 lg:max-w-3xl">
            <p className="meta">What I achieved</p>
            <ul className="mt-3 space-y-3">
              {project.highlights.map((h) => (
                <li key={h} className="relative pl-5 leading-relaxed">
                  <span aria-hidden className="absolute left-0 top-[0.65em] h-1.5 w-1.5 rounded-full bg-[rgb(var(--accent))]" />
                  {h}
                </li>
              ))}
            </ul>
          </div>
        )}
        <ul className="mt-8 flex flex-wrap gap-2" aria-label="Stack">
          {project.stack.map((s) => (
            <li key={s} className="chip">
              {s}
            </li>
          ))}
        </ul>
      </div>

      {/* Portalled to <body>: the section's stacking context would otherwise trap it under the chrome. */}
      {mounted &&
        createPortal(
          <AnimatePresence>{blueprint && <Blueprint project={project} onClose={() => setBlueprint(false)} />}</AnimatePresence>,
          document.body,
        )}
    </article>
  );
}

/** Chapter 04: Sukuna's shrine. melon's work list with Orvae's "Know more" blueprint. */
export function Techniques() {
  return (
    <Section
      id={PROJECTS_ID}
      chapter={4}
      kanji={domains.sukuna.kanji}
      theme="shrine"
      title="Latest work"
      aside={<p className="meta">{String(projects.length).padStart(2, "0")} projects</p>}
    >
      <ShrineStrip />
      <div className="space-y-28">
        {projects.map((p) => (
          <ProjectCard key={p.name} project={p} />
        ))}
      </div>
    </Section>
  );
}
