"use client";

import { useEffect, useRef } from "react";
import { useApp } from "@/context/AppProvider";

// Cursed cursor: a burning arrow, and a clawed hand over anything clickable. Embers trail the
// arrow and burst on click. It sits above every layer (the loader included), and the system
// cursor stays visible until the first mouse move, so there is never a moment with no cursor.

const INTERACTIVE = "a, button, [role='option'], [role='button'], [data-tick], label, summary, select";
const TEXT_INPUT = "input, textarea, [contenteditable='true']";
const ARROW = { src: "/cursors/arrow.png", w: 38.5, h: 56, hx: 8, hy: 13.5 };
const HAND = { src: "/cursors/hand.png", w: 42, h: 56, hx: 15, hy: 15 };
const EMBER_LIFE_MS = 520;
const MAX_EMBERS = 90;
const TRAIL_EVERY_PX = 7;
const BURST = 14;

interface Ember {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  t: number;
}

export function Cursor() {
  const { reducedMotion } = useApp();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const arrowRef = useRef<HTMLImageElement>(null);
  const handRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    const arrow = arrowRef.current;
    const hand = handRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !wrap || !arrow || !hand || !ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const embers: Ember[] = [];
    const last = { x: -999, y: -999 };
    let raf = 0;
    let running = false;
    let pressed = false;
    let mode: "arrow" | "hand" | "text" = "arrow";

    const emit = (x: number, y: number, speed: number, count: number) => {
      if (reducedMotion) return;
      for (let i = 0; i < count; i += 1) {
        const a = Math.random() * Math.PI * 2;
        const s = speed * (0.4 + Math.random() * 0.8);
        embers.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, r: 1 + Math.random() * 2.2, t: performance.now() });
      }
      if (embers.length > MAX_EMBERS) embers.splice(0, embers.length - MAX_EMBERS);
    };

    const draw = () => {
      const now = performance.now();
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      for (let i = embers.length - 1; i >= 0; i -= 1) {
        const e = embers[i];
        const life = 1 - (now - e.t) / EMBER_LIFE_MS;
        if (life <= 0) {
          embers.splice(i, 1);
          continue;
        }
        e.x += e.vx / 60;
        e.y += e.vy / 60;
        e.vy -= 0.6;
        const g = Math.round(40 + life * 60);
        ctx.fillStyle = `rgba(${200 + Math.round(life * 55)},${g},${g - 10},${life * 0.85})`;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r * life, 0, Math.PI * 2);
        ctx.fill();
      }
      if (embers.length === 0) {
        running = false;
        return;
      }
      raf = requestAnimationFrame(draw);
    };
    const kick = () => {
      if (running) return;
      running = true;
      raf = requestAnimationFrame(draw);
    };

    const place = () => {
      const look = mode === "hand" ? HAND : ARROW;
      const scale = pressed ? 0.88 : 1;
      wrap.style.transform = `translate3d(${last.x - look.hx * scale}px, ${last.y - look.hy * scale}px, 0) scale(${scale})`;
      arrow.style.opacity = mode === "arrow" ? "1" : "0";
      hand.style.opacity = mode === "hand" ? "1" : "0";
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      // Only now hide the system cursor: the custom one has a position to draw at.
      document.documentElement.classList.add("has-cursor");
      wrap.style.visibility = "visible";
      const target = e.target as HTMLElement | null;
      mode = target?.closest?.(TEXT_INPUT) ? "text" : target?.closest?.(INTERACTIVE) ? "hand" : "arrow";
      const moved = Math.hypot(e.clientX - last.x, e.clientY - last.y);
      last.x = e.clientX;
      last.y = e.clientY;
      place();
      if (moved > TRAIL_EVERY_PX && moved < 300) {
        emit(e.clientX, e.clientY, 25, 1);
        kick();
      }
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pressed = true;
      place();
      emit(e.clientX, e.clientY, 140, BURST);
      kick();
    };
    const onUp = () => {
      pressed = false;
      place();
    };
    const onLeave = () => {
      wrap.style.visibility = "hidden";
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(raf);
      document.documentElement.classList.remove("has-cursor");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("resize", resize);
    };
  }, [reducedMotion]);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[200] hidden [@media(pointer:fine)]:block">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      <div ref={wrapRef} className="absolute left-0 top-0 origin-top-left" style={{ visibility: "hidden", willChange: "transform" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- a small sprite that must not lazy-load */}
        <img ref={arrowRef} src={ARROW.src} alt="" width={ARROW.w} height={ARROW.h} className="absolute left-0 top-0 max-w-none select-none drop-shadow-[0_2px_6px_rgba(0,0,0,0.5)]" draggable={false} />
        {/* eslint-disable-next-line @next/next/no-img-element -- as above */}
        <img ref={handRef} src={HAND.src} alt="" width={HAND.w} height={HAND.h} className="absolute left-0 top-0 max-w-none select-none opacity-0 drop-shadow-[0_2px_6px_rgba(0,0,0,0.5)]" draggable={false} />
      </div>
    </div>
  );
}
