"use client";

// Shared plumbing for the two full-screen domain sequences (Gojo's intro, Sukuna's shrine).
import { useCallback, useEffect, useMemo, useRef } from "react";

/** Timers that are cleared together and on unmount. Focus returns to where it was. */
export function useTimeline() {
  const timers = useRef<number[]>([]);

  const clear = useCallback(() => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  }, []);

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    return () => {
      clear();
      previousFocus?.focus?.({ preventScroll: true });
    };
  }, [clear]);

  return useMemo(() => ({ later, clear }), [later, clear]);
}

/** Any ordinary key skips; Tab, modifiers, shortcuts, F-keys and auto-repeat are left alone. */
export function useSequenceKeys(onSkip: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Tab" || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (["Shift", "Control", "Alt", "Meta"].includes(e.key) || /^F\d+$/.test(e.key)) return;
      e.preventDefault();
      e.stopPropagation();
      onSkip();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onSkip]);
}
