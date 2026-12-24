"use client";

// One IntersectionObserver for the whole page, shared by the nav, the chapter rail and the
// bubble layer. It also mirrors the active chapter's theme onto <html data-zone>.
import { useEffect, useSyncExternalStore } from "react";
import { chapters, type SectionId, type Theme } from "@/data/content";
import { audio } from "@/lib/audio";

interface Snapshot {
  readonly active: SectionId;
  readonly visited: number;
}

const SPY_MARGIN = "-45% 0px -50% 0px";
const themeOf = new Map<SectionId, Theme>(chapters.map((c) => [c.id, c.theme]));

let snapshot: Snapshot = { active: "hero", visited: 1 };
const visited = new Set<SectionId>(["hero"]);
const listeners = new Set<() => void>();
let observer: IntersectionObserver | null = null;
let users = 0;

function setActive(id: SectionId) {
  if (id === snapshot.active) return;
  visited.add(id);
  snapshot = { active: id, visited: visited.size };
  document.documentElement.dataset.zone = themeOf.get(id) ?? "void";
  audio.whoosh();
  listeners.forEach((l) => l());
}

function start() {
  users += 1;
  if (observer) return;
  observer = new IntersectionObserver(
    (entries) => {
      const hit = entries.find((e) => e.isIntersecting);
      if (hit) setActive(hit.target.id as SectionId);
    },
    { rootMargin: SPY_MARGIN },
  );
  observeAll();
}

function observeAll() {
  chapters.forEach((c) => {
    const el = document.getElementById(c.id);
    if (el) observer?.observe(el);
  });
}

/** Re-observe the chapters after some were swapped out (the sealed case opening into the projects). */
export function refreshChapters(): void {
  if (!observer) return;
  observer.disconnect();
  observeAll();
}

function stop() {
  users -= 1;
  if (users > 0 || !observer) return;
  observer.disconnect();
  observer = null;
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const getSnapshot = () => snapshot;
const getServerSnapshot = () => snapshot;

export function useActiveChapter(): Snapshot {
  useEffect(() => {
    start();
    return stop;
  }, []);
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
