"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useApp } from "@/context/AppProvider";
import { domains, links, nav, profile } from "@/data/content";
import { ROLL_EVENT } from "./RollButton";

interface Command {
  readonly id: string;
  readonly label: string;
  readonly group: string;
  readonly hint?: string;
  readonly run: () => void;
}

export function CommandPalette() {
  const app = useApp();
  const { paletteOpen, setPaletteOpen } = app;
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const [notice, setNotice] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);

  const commands = useMemo<Command[]>(() => {
    const close = () => setPaletteOpen(false);
    const go = (id: string) => () => {
      close();
      window.setTimeout(() => app.goTo(id), 60);
    };
    return [
      ...nav.map((n) => ({ id: `go-${n.id}`, label: `Go to ${n.label}`, group: "Navigate", hint: n.kanji, run: go(n.id) })),
      { id: "go-top", label: "Back to top", group: "Navigate", run: go("hero") },
      {
        id: "shrine",
        label: app.sealBroken ? `Expand ${domains.sukuna.name} (projects)` : "Go to the sealed case (projects)",
        group: "Actions",
        hint: "D",
        run: () => {
          close();
          app.openShrine();
        },
      },
      {
        id: "void",
        label: `Replay ${domains.gojo.name} (intro)`,
        group: "Actions",
        run: () => {
          close();
          app.replayIntro();
        },
      },
      {
        id: "sound",
        label: app.soundOn ? "Mute sound" : "Turn sound on",
        group: "Actions",
        hint: "M",
        run: () => {
          app.toggleSound();
          close();
        },
      },
      {
        id: "roll",
        label: "Roll for a project or fact",
        group: "Actions",
        run: () => {
          close();
          window.dispatchEvent(new Event(ROLL_EVENT));
        },
      },
      {
        id: "resume",
        label: "Download resume (PDF)",
        group: "Actions",
        run: () => {
          close();
          window.open(profile.resumeUrl, "_blank", "noopener");
        },
      },
      {
        id: "copy-email",
        label: "Copy email address",
        group: "Actions",
        run: () => {
          void navigator.clipboard
            ?.writeText(profile.email)
            .then(() => setNotice(`Copied ${profile.email}`))
            .catch(() => setNotice(`Email: ${profile.email}`));
        },
      },
      ...links
        .filter((l) => l.href.startsWith("https://"))
        .map((l) => ({
          id: `link-${l.label}`,
          label: `Open ${l.label}`,
          group: "Links",
          run: () => {
            close();
            window.open(l.href, "_blank", "noopener,noreferrer");
          },
        })),
    ];
  }, [app, setPaletteOpen]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter((c) => `${c.label} ${c.group}`.toLowerCase().includes(q));
  }, [commands, query]);

  useEffect(() => {
    if (paletteOpen) {
      restoreRef.current = document.activeElement as HTMLElement | null;
      setQuery("");
      setIndex(0);
      setNotice("");
      window.setTimeout(() => inputRef.current?.focus(), 20);
    } else {
      restoreRef.current?.focus?.({ preventScroll: true });
    }
  }, [paletteOpen]);

  useEffect(() => setIndex(0), [query]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      setPaletteOpen(false);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setIndex((i) => (filtered.length ? (i + 1) % filtered.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIndex((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      filtered[index]?.run();
    } else if (e.key === "Tab") {
      // Keep focus inside the dialog: the input is the only tab stop.
      e.preventDefault();
    }
  };

  const activeId = filtered[index] ? `cmd-${filtered[index].id}` : undefined;

  return (
    <AnimatePresence>
      {paletteOpen && (
        <motion.div
          className="fixed inset-0 z-[85] flex items-start justify-center bg-black/60 px-4 pt-[12vh] backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setPaletteOpen(false);
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Command menu"
            tabIndex={-1}
            onKeyDown={onKeyDown}
            // Keep focus in the search input when clicking options or padding.
            onMouseDown={(e) => {
              if (e.target !== inputRef.current) e.preventDefault();
            }}
            initial={{ y: -16, scale: 0.97, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: -10, scale: 0.98, opacity: 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className="w-full max-w-lg overflow-hidden rounded-[10px] border border-line/15 bg-surface p-0"
          >
            {/* The row shows focus with an accent underline; the input's own ring would spill past the panel. */}
            <div className="flex items-center gap-3 border-b border-line/10 px-4 transition-colors focus-within:border-accent/60 focus-within:bg-white/[0.02]">
              <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4 shrink-0 text-muted" fill="none" stroke="currentColor" strokeWidth="1.5">
                <circle cx="7" cy="7" r="4.5" />
                <path d="m10.5 10.5 3 3" strokeLinecap="round" />
              </svg>
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type a command or section…"
                className="h-14 w-full bg-transparent font-mono text-sm text-ink outline-none placeholder:text-muted focus-visible:outline-none"
                role="combobox"
                aria-expanded="true"
                aria-controls="cmd-list"
                aria-activedescendant={activeId}
                aria-label="Search commands"
              />
              <kbd className="rounded border border-line/20 px-1.5 py-0.5 font-mono text-[0.65rem] text-muted">ESC</kbd>
            </div>
            <ul id="cmd-list" role="listbox" aria-label="Commands" className="max-h-[50vh] overflow-y-auto p-2">
              {filtered.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted">Nothing matches.</li>}
              {filtered.map((c, i) => {
                const showGroup = i === 0 || filtered[i - 1].group !== c.group;
                return (
                  <li key={c.id} role="presentation">
                    {showGroup && (
                      <p className="px-3 pb-1 pt-3 font-mono text-[0.65rem] uppercase tracking-[0.2em] text-muted">{c.group}</p>
                    )}
                    <div
                      id={`cmd-${c.id}`}
                      role="option"
                      aria-selected={i === index}
                      onMouseEnter={() => setIndex(i)}
                      onClick={() => c.run()}
                      className={`flex cursor-pointer items-center justify-between rounded-lg px-3 py-2.5 text-sm ${
                        i === index ? "bg-line/10 text-ink" : "text-ink/85"
                      }`}
                    >
                      <span>{c.label}</span>
                      {c.hint && <span className="font-mono text-xs text-muted">{c.hint}</span>}
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="border-t border-line/10 px-4 py-2 font-mono text-[0.65rem] text-muted" aria-live="polite">
              {notice || "↑↓ to move · Enter to run"}
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
