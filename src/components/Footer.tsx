"use client";

import { motion } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useApp } from "@/context/AppProvider";
import { domains, links, nav, profile, projects } from "@/data/content";
import { audio } from "@/lib/audio";
import { formatIst } from "@/lib/utils";
import { CursedName } from "./ui/CursedName";

const CLIP_POSTER = "/media/footer-poster.jpg";
// The band's top and bottom edges are cut on a slant, like a cleave through the frame.
const SLASH = "polygon(0 7%, 100% 0, 100% 93%, 0 100%)";

/** Plays only while on screen; reduced motion keeps the still frame. */
function useInViewVideo(reducedMotion: boolean) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v || reducedMotion) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          if (v.preload === "none") v.preload = "auto";
          void v.play().catch(() => undefined);
        } else v.pause();
      },
      { threshold: 0.25 },
    );
    io.observe(v);
    return () => io.disconnect();
  }, [reducedMotion]);
  return ref;
}

/** The closing shot: Sukuna's domain behind a call to work together. */
function ClosingShot() {
  const { reducedMotion } = useApp();
  const videoRef = useInViewVideo(reducedMotion);
  return (
    <section aria-labelledby="closing-title" className="relative isolate overflow-hidden" style={{ clipPath: SLASH }}>
      <video
        ref={videoRef}
        muted
        loop
        playsInline
        preload="none"
        poster={CLIP_POSTER}
        aria-hidden
        className="absolute inset-0 -z-10 h-full w-full object-cover"
      >
        <source src="/media/footer.webm" type="video/webm" />
        <source src="/media/footer.mp4" type="video/mp4" />
      </video>
      {/* Darken the left for the text, and fade the frame into the page at the bottom. */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0a0204]/95 via-[#0a0204]/70 to-[#0a0204]/10" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-[#0a0b0d] via-transparent to-[#0a0b0d]/40" />
      {!reducedMotion && (
        <span
          aria-hidden
          className="absolute left-0 top-1/2 -z-10 h-px w-full origin-left bg-gradient-to-r from-transparent via-[#e5524a] to-transparent"
          style={{ animation: "cleave 3.2s 0.4s cubic-bezier(0.7,0,0.3,1) infinite", ["--r" as string]: "-8deg" }}
        />
      )}

      <div className="wrap flex min-h-[min(78svh,44rem)] flex-col justify-center py-28">
        <p className="chapter-tag w-fit">
          Domain Expansion
          <span aria-hidden className="font-jp normal-case tracking-[0.25em]">
            {domains.sukuna.kanji}
          </span>
        </p>
        <motion.h2
          id="closing-title"
          className="title-xl mt-6 max-w-[14ch]"
          initial={reducedMotion ? false : { opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        >
          Let’s build something that ships.
        </motion.h2>
        <p className="mt-8 max-w-md text-[1.05rem] text-text/85">
          Evaluation tooling, agents and full-stack products, from first commit to paying users. I reply within a day.
        </p>
        <div className="mt-9 flex flex-wrap items-center gap-3">
          <a href={`mailto:${profile.email}`} className="pill-solid" onClick={() => audio.slash()}>
            {profile.email}
          </a>
          <a href={profile.resumeUrl} target="_blank" rel="noopener noreferrer" className="pill">
            Résumé ↗<span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>
      </div>
    </section>
  );
}

function Clock() {
  const [time, setTime] = useState("");
  useEffect(() => {
    setTime(formatIst(new Date()));
    const t = window.setInterval(() => setTime(formatIst(new Date())), 30_000);
    return () => window.clearInterval(t);
  }, []);
  return <span className="tabular-nums">{time || "--:-- IST"}</span>;
}

/** What is being built right now. */
function Building() {
  const project = projects[0];
  return (
    <a
      href={project.liveUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex gap-4 rounded-md border border-line/10 bg-white/[0.02] p-4 transition-colors hover:border-accent/50"
    >
      <span aria-hidden className="grid h-16 w-14 shrink-0 place-items-center rounded-[3px] bg-[#f3ede6] font-jp text-xl text-[#121110]">
        {domains.sukuna.kanji[0]}
      </span>
      <span className="min-w-0">
        <span className="meta block">Currently building</span>
        <span className="mt-1 block font-medium">
          {project.name} <span className="text-muted">↗</span>
        </span>
        <span className="block text-sm text-muted">{project.tagline}</span>
        <span className="sr-only"> (opens in a new tab)</span>
      </span>
    </a>
  );
}

function Column({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <p className="meta">{title}</p>
      <div className="mt-4">{children}</div>
    </div>
  );
}

/** About me, in closing: the call to work together, then where to find me, then the name. */
export function Footer() {
  const { goTo, reducedMotion } = useApp();
  return (
    <footer className="theme-void relative z-10 pb-24">
      <ClosingShot />

      <div className="wrap mt-16 grid gap-12 sm:grid-cols-2 lg:grid-cols-[1.2fr_0.8fr_0.8fr_1.4fr]">
        <Column title="Status">
          <p className="inline-flex items-center gap-2 font-medium">
            <span aria-hidden className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gojo opacity-60 motion-reduce:hidden" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-gojo" />
            </span>
            Open to engineering roles
          </p>
          <p className="mt-2 text-sm text-muted">
            {profile.role} · {profile.subtitleParts.slice(1).join(" · ")}
          </p>
          <p className="meta mt-4">
            <Clock /> · {profile.location}
          </p>
        </Column>
        <Column title="Chapters">
          <ul className="space-y-1.5 text-[1.02rem]">
            {nav.map((n) => (
              <li key={n.id}>
                <a href={`#${n.id}`} className="link-draw">
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
        </Column>
        <Column title="Find me">
          <ul className="space-y-1.5 text-[1.02rem]">
            {links.map((l) => (
              <li key={l.label}>
                <a
                  href={l.href}
                  {...(l.href.startsWith("https://") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="link-draw"
                >
                  {l.label} <span aria-hidden className="text-muted">↗</span>
                </a>
              </li>
            ))}
          </ul>
        </Column>
        <Column title="Now">
          <Building />
        </Column>
      </div>

      {/* The name, cursed: hover and it fills with liquid cursed energy. */}
      <div className="wrap relative mt-20">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-1/3 -z-10 mx-auto h-48 max-w-4xl rounded-full bg-[#e5524a]/10 blur-3xl" />
        <div aria-hidden className="mb-10 flex items-center gap-4">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#e5524a]/50" />
          <span className="grid h-9 w-9 place-items-center rounded-full border border-[#e5524a]/60 font-jp text-sm text-[#e5524a]">呪</span>
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[#e5524a]/50" />
        </div>
        <CursedName text={profile.name} reducedMotion={reducedMotion} />
        <p aria-hidden className="meta mt-3 text-right text-[0.65rem] opacity-70">
          Cursed text · <span className="normal-case">
            <span className="hidden [@media(pointer:fine)]:inline">hover</span>
            <span className="[@media(pointer:fine)]:hidden">tap</span> to pour
          </span>
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-6 text-sm md:pr-16">
          <div className="flex items-center gap-4">
            {/* A hanko seal: the work, signed. */}
            <span
              aria-hidden
              className="grid h-12 w-12 shrink-0 -rotate-6 place-items-center rounded-[4px] border-2 border-[#c42d33] font-jp text-[0.95rem] leading-none text-[#e5524a] [writing-mode:vertical-rl]"
            >
              呪印
            </span>
            <div>
              <p className="meta">
                © {new Date().getFullYear()} {profile.name}
              </p>
              <p className="mt-1 text-[0.8rem] text-muted">
                <span className="text-[#e5524a]">Binding vow:</span> every line on this site, I wrote.
              </p>
            </div>
          </div>
          {/* Back to top as an ofuda talisman. */}
          <button
            type="button"
            onClick={() => goTo("hero")}
            className="group relative flex items-center gap-3 rounded-[3px] border border-[#1a0304]/40 bg-[#efe4cc] py-2.5 pl-3 pr-4 text-[#a3161f] shadow-[0_10px_30px_-12px_rgba(229,82,74,0.6)] transition-transform hover:-translate-y-0.5"
          >
            <span aria-hidden className="border-r border-[#a3161f]/30 pr-3 font-jp text-base">
              戻
            </span>
            <span className="font-mono text-[0.72rem] font-semibold uppercase tracking-[0.25em]">Back to top ↑</span>
          </button>
        </div>
        <p className="mt-6 pr-16 text-[0.7rem] text-muted">A Jujutsu Kaisen fan tribute; the characters belong to their creators.</p>
      </div>
    </footer>
  );
}
