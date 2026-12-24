"use client";

import { useEffect, useRef, useState } from "react";
import { useApp } from "@/context/AppProvider";
import { audio } from "@/lib/audio";

const POSTER = "/media/jogo-poster.jpg";
// Seconds before the move sound may play again on re-entry, so scrolling back and forth isn't noisy.
const REPLAY_GAP_MS = 8000;
const IN_VIEW = 0.45;

/**
 * Sukuna's flame arrow, closing the shrine. The clip is always muted: its sound is Sukuna's move
 * (sukuna-move.mp3), which plays when the reel comes into view with sound on, or on demand.
 */
export function FugaReel() {
  const { soundOn, toggleSound, reducedMotion } = useApp();
  const ref = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastPlayed = useRef(0);
  const soundRef = useRef(soundOn);
  const [inView, setInView] = useState(false);
  soundRef.current = soundOn;

  const playMove = () => {
    lastPlayed.current = performance.now();
    const v = videoRef.current;
    if (v && !reducedMotion) {
      v.currentTime = 0;
      void v.play().catch(() => undefined);
    }
    audio.play("move");
  };

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: IN_VIEW });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Play the clip only on screen; on entry, the move sound plays once (sound on, motion allowed).
  useEffect(() => {
    const v = videoRef.current;
    if (!inView) {
      v?.pause();
      audio.stop("move");
      return;
    }
    if (reducedMotion) return;
    if (v) {
      if (v.preload === "none") v.preload = "auto";
      void v.play().catch(() => undefined);
    }
    if (soundRef.current && performance.now() - lastPlayed.current > REPLAY_GAP_MS) playMove();
    // playMove reads refs only; re-running on its identity would replay the sound.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, reducedMotion]);

  const onSound = () => {
    if (!soundOn) {
      toggleSound();
      // Howler loads lazily on enable; give it a moment before the first play.
      window.setTimeout(playMove, 350);
      return;
    }
    playMove();
  };

  return (
    <section ref={ref} aria-labelledby="fuga-title" className="relative z-10 py-24 md:py-32">
      <div className="wrap grid items-center gap-10 lg:grid-cols-[0.8fr_1.4fr]">
        <div>
          <p className="chapter-tag w-fit">
            Technique
            <span aria-hidden className="font-jp normal-case tracking-[0.25em]">
              開
            </span>
          </p>
          <h2 id="fuga-title" className="title-serif mt-5">
            Open: <span className="text-accent">Fuga.</span>
          </h2>
          <p className="mt-5 max-w-sm text-text/80">
            Everything in the shrine ends the same way: lit, aimed and released. Ideas don&rsquo;t count until they ship.
          </p>
          {!reducedMotion && (
            <button type="button" onClick={onSound} className="pill mt-8 gap-2">
              <span aria-hidden className="flex h-3 items-end gap-[2px] text-accent">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="w-[2px] bg-current animate-wave" style={{ height: "100%", animationDelay: `${i * 0.15}s` }} />
                ))}
              </span>
              {soundOn ? "Replay the move" : "Play with sound"}
            </button>
          )}
        </div>

        <figure className="relative">
          {/* A cinema frame: letterboxed, red-edged, with corner ticks. */}
          <div className="relative overflow-hidden rounded-[6px] border border-accent/30 bg-black shadow-[0_30px_80px_-20px_rgba(229,82,74,0.35)]">
            <video
              ref={videoRef}
              muted
              loop
              playsInline
              preload="none"
              poster={POSTER}
              aria-hidden
              className="aspect-video w-full object-cover"
            >
              <source src="/media/jogo.webm" type="video/webm" />
              <source src="/media/jogo.mp4" type="video/mp4" />
            </video>
            <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(10,2,4,0.75))]" />
            {["left-2 top-2 border-l border-t", "right-2 top-2 border-r border-t", "left-2 bottom-2 border-l border-b", "right-2 bottom-2 border-r border-b"].map((c) => (
              <span key={c} aria-hidden className={`absolute h-4 w-4 border-accent/70 ${c}`} />
            ))}
          </div>
        </figure>
      </div>
    </section>
  );
}
