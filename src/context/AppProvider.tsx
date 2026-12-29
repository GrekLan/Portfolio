"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { audio } from "@/lib/audio";
import { createKonamiMatcher, detectLowEnd, isEditableTarget } from "@/lib/utils";

/** gate: the Enter screen · gojo: the Unlimited Void intro · site: the portfolio itself. */
export type Stage = "gate" | "gojo" | "site";

export const PROJECTS_ID = "techniques";
const ENTERED_KEY = "entered";
const SHRINE_KEY = "shrine-seen";
const SEAL_KEY = "seal-broken";
const LONG_PRESS_MS = 700;
const LONG_PRESS_TOLERANCE_PX = 12;

interface AppState {
  readonly stage: Stage;
  readonly soundOn: boolean;
  /** Sukuna's sequence is on screen. */
  readonly shrineOpen: boolean;
  /** The sequence has played (or been skipped) this session. */
  readonly shrineSeen: boolean;
  readonly paletteOpen: boolean;
  /** All five fingers are back in the case: the projects are unsealed for this session. */
  readonly sealBroken: boolean;
  readonly reducedMotion: boolean;
  readonly lowEnd: boolean;
  readonly webgl: boolean;
  readonly enter: (withSound: boolean) => void;
  readonly skipIntro: () => void;
  readonly finishIntro: () => void;
  readonly replayIntro: () => void;
  /** Expands the shrine once the seal is broken; until then it leads to the sealed case. */
  readonly openShrine: () => void;
  /** The fifth finger is in: unseal the projects and expand the shrine. */
  readonly breakSeal: () => void;
  /** Put the work back in the case to play again. */
  readonly reseal: () => void;
  /** Called from a gesture in the game: loads audio so the domain plays with sound, unless muted. */
  readonly primeSound: () => void;
  readonly closeShrine: () => void;
  readonly toggleSound: () => void;
  readonly setPaletteOpen: (open: boolean) => void;
  readonly goTo: (id: string, instant?: boolean) => void;
}

const AppContext = createContext<AppState | null>(null);

export function useApp(): AppState {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside <AppProvider>");
  return ctx;
}

function probeWebGL(): { webgl: boolean; renderer?: string } {
  try {
    const canvas = document.createElement("canvas");
    const gl = (canvas.getContext("webgl2") ?? canvas.getContext("webgl")) as WebGLRenderingContext | null;
    if (!gl) return { webgl: false };
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : undefined;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return { webgl: true, renderer };
  } catch {
    return { webgl: false };
  }
}

function readFlag(key: string): boolean {
  try {
    return window.sessionStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function writeFlag(key: string): void {
  try {
    window.sessionStorage.setItem(key, "1");
  } catch {
    /* storage unavailable (private mode): the intro simply replays next time */
  }
}

/** Disable or restore page scrolling while a full-screen sequence runs. */
function lockScroll(locked: boolean): void {
  document.documentElement.style.overflow = locked ? "hidden" : "";
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [stage, setStage] = useState<Stage>("gate");
  const [soundOn, setSoundOn] = useState(false);
  const [shrineOpen, setShrineOpen] = useState(false);
  const [shrineSeen, setShrineSeen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [lowEnd, setLowEnd] = useState(true);
  const [webgl, setWebgl] = useState(true);
  const [sealBroken, setSealBroken] = useState(false);
  const sealRef = useRef(false);
  /** The visitor switched sound off themselves: never switch it back on for them. */
  const mutedByUser = useRef(false);
  const [press, setPress] = useState<{ x: number; y: number } | null>(null);
  const shrineRef = useRef(false);
  const restored = useRef(false);

  // Environment detection and state restored from this session.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    const gpu = probeWebGL();
    const update = () => {
      setReducedMotion(mq.matches);
      audio.setBlocked(mq.matches);
      if (mq.matches) setSoundOn(false);
      setLowEnd(
        detectLowEnd({
          reducedMotion: mq.matches,
          cores: nav.hardwareConcurrency,
          memory: nav.deviceMemory,
          saveData: nav.connection?.saveData,
          ...gpu,
        }),
      );
    };
    update();
    audio.preload();
    setWebgl(gpu.webgl);
    if (readFlag(ENTERED_KEY)) setStage("site");
    if (readFlag(SEAL_KEY)) {
      sealRef.current = true;
      setSealBroken(true);
    }
    setShrineSeen(readFlag(SHRINE_KEY));
    restored.current = true;
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Mirror the stage onto <html> for CSS. A return visit was already marked "site" by the
  // inline script in layout.tsx, so the first "gate" render must not undo it.
  useEffect(() => {
    if (!restored.current && stage === "gate") return;
    document.documentElement.dataset.stage = stage;
    lockScroll(stage !== "site" || shrineRef.current);
  }, [stage]);

  useEffect(() => {
    shrineRef.current = shrineOpen;
    lockScroll(shrineOpen || stage !== "site");
  }, [shrineOpen, stage]);

  const goTo = useCallback(
    (id: string, instant = false) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.scrollIntoView({ behavior: instant || reducedMotion ? "auto" : "smooth", block: "start" });
      // Move focus for keyboard and screen-reader users without a second scroll.
      el.focus({ preventScroll: true });
    },
    [reducedMotion],
  );

  const toggleSound = useCallback(() => {
    if (soundOn) {
      mutedByUser.current = true;
      audio.disable();
      setSoundOn(false);
      return;
    }
    mutedByUser.current = false;
    void audio.enable(true).then((ok) => {
      setSoundOn(ok);
      if (ok) audio.tick();
    });
  }, [soundOn]);

  const toSite = useCallback(() => {
    writeFlag(ENTERED_KEY);
    setStage("site");
  }, []);

  const enter = useCallback(
    (withSound: boolean) => {
      if (reducedMotion) {
        toSite();
        return;
      }
      setStage("gojo");
      if (!withSound) return;
      void audio.enable(true).then((ok) => {
        setSoundOn(ok);
        if (ok) audio.play("gojo");
      });
    },
    [reducedMotion, toSite],
  );

  const finishIntro = useCallback(() => {
    audio.stop("gojo");
    toSite();
  }, [toSite]);

  const replayIntro = useCallback(() => {
    if (reducedMotion) return;
    window.scrollTo({ top: 0 });
    setStage("gojo");
    audio.play("gojo");
  }, [reducedMotion]);

  const expandShrine = useCallback(() => {
    if (shrineRef.current) return;
    if (reducedMotion) {
      writeFlag(SHRINE_KEY);
      setShrineSeen(true);
      goTo(PROJECTS_ID);
      return;
    }
    shrineRef.current = true;
    setShrineOpen(true);
    audio.play("sukuna");
  }, [reducedMotion, goTo]);

  const openShrine = useCallback(() => {
    if (!sealRef.current) {
      goTo(PROJECTS_ID);
      return;
    }
    expandShrine();
  }, [goTo, expandShrine]);

  const primeSound = useCallback(() => {
    if (soundOn || mutedByUser.current || reducedMotion) return;
    void audio.enable().then(setSoundOn);
  }, [soundOn, reducedMotion]);

  const breakSeal = useCallback(() => {
    if (sealRef.current) return;
    sealRef.current = true;
    writeFlag(SEAL_KEY);
    setSealBroken(true);
    expandShrine();
  }, [expandShrine]);

  const reseal = useCallback(() => {
    sealRef.current = false;
    try {
      window.sessionStorage.removeItem(SEAL_KEY);
    } catch {
      /* storage unavailable: the seal resets on reload anyway */
    }
    setSealBroken(false);
    window.setTimeout(() => goTo(PROJECTS_ID), 60);
  }, [goTo]);

  const closeShrine = useCallback(() => {
    audio.stop("sukuna");
    writeFlag(SHRINE_KEY);
    setShrineSeen(true);
    setShrineOpen(false);
    shrineRef.current = false;
    lockScroll(false);
    goTo(PROJECTS_ID, true);
  }, [goTo]);

  // Global keyboard: D or the Konami code opens the shrine, M toggles sound, Ctrl/Cmd+K the palette.
  useEffect(() => {
    if (stage !== "site") return;
    const konami = createKonamiMatcher();
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((open) => !open);
        return;
      }
      if (isEditableTarget(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (konami(e.key)) {
        openShrine();
        return;
      }
      if (shrineRef.current || paletteOpen) return;
      const key = e.key.toLowerCase();
      if (key === "d") openShrine();
      if (key === "m") toggleSound();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stage, openShrine, toggleSound, paletteOpen]);

  // Every click makes a sound while sound is on: a sharper snap on buttons and links.
  useEffect(() => {
    if (!soundOn) return;
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      audio.click(Boolean((e.target as HTMLElement | null)?.closest?.("a, button, [role='option'], [role='button']")));
    };
    window.addEventListener("pointerdown", onDown, { passive: true });
    return () => window.removeEventListener("pointerdown", onDown);
  }, [soundOn]);

  // Soft hover ticks on interactive elements (mouse only).
  useEffect(() => {
    if (!soundOn) return;
    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const target = e.target as HTMLElement | null;
      const hit = target?.closest("a, button, [data-tick]");
      const from = (e.relatedTarget as HTMLElement | null)?.closest?.("a, button, [data-tick]");
      if (hit && hit !== from) audio.tick();
    };
    document.addEventListener("pointerover", onOver);
    return () => document.removeEventListener("pointerover", onOver);
  }, [soundOn]);

  // Long-press (touch) anywhere non-interactive opens the shrine.
  useEffect(() => {
    if (stage !== "site") return;
    let timer = 0;
    let origin: { x: number; y: number } | null = null;
    const cancel = () => {
      window.clearTimeout(timer);
      origin = null;
      setPress(null);
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "touch" || shrineRef.current) return;
      // A second finger (pinch) cancels rather than starting another timer.
      window.clearTimeout(timer);
      if (!e.isPrimary) {
        cancel();
        return;
      }
      if ((e.target as HTMLElement).closest("a, button, input, textarea, select, label, [role='dialog']")) return;
      origin = { x: e.clientX, y: e.clientY };
      setPress(origin);
      timer = window.setTimeout(() => {
        cancel();
        openShrine();
      }, LONG_PRESS_MS);
    };
    const onMove = (e: PointerEvent) => {
      if (!origin) return;
      if (Math.hypot(e.clientX - origin.x, e.clientY - origin.y) > LONG_PRESS_TOLERANCE_PX) cancel();
    };
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", cancel);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("scroll", cancel, { passive: true });
    return () => {
      cancel();
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", cancel);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("scroll", cancel);
    };
  }, [stage, openShrine]);

  const value = useMemo<AppState>(
    () => ({
      stage,
      soundOn,
      shrineOpen,
      shrineSeen,
      sealBroken,
      paletteOpen,
      reducedMotion,
      lowEnd,
      webgl,
      enter,
      skipIntro: toSite,
      finishIntro,
      replayIntro,
      openShrine,
      breakSeal,
      reseal,
      primeSound,
      closeShrine,
      toggleSound,
      setPaletteOpen,
      goTo,
    }),
    [
      stage, soundOn, shrineOpen, shrineSeen, sealBroken, paletteOpen, reducedMotion, lowEnd, webgl, enter, toSite,
      finishIntro, replayIntro, openShrine, breakSeal, reseal, primeSound, closeShrine, toggleSound, goTo,
    ],
  );

  return (
    <AppContext.Provider value={value}>
      {children}
      {press && (
        <span
          aria-hidden
          className="press-ring pointer-events-none fixed z-[90] h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ left: press.x, top: press.y, animationDuration: `${LONG_PRESS_MS}ms` }}
        />
      )}
    </AppContext.Provider>
  );
}
