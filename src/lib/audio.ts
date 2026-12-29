// Global sound manager. Howler's code is fetched ahead of time (preload), but no audio context is
// created and no sound file loads until the visitor opts in.
//
// iPhone notes. Safari only lets audio start inside the tap itself, so enable() must reach
// ctx.resume() without awaiting anything first. And iOS mutes Web Audio while the phone is on silent
// unless the page declares itself "playback" through the Audio Session API (Safari 16.4+).
import type { Howl as HowlType } from "howler";

export type SoundName = "gamble" | "gojo" | "sukuna" | "move";

export const MASTER_VOLUME = 0.4;
const SOURCES: Record<SoundName, string> = {
  gamble: "/media/gambale.mp3",
  gojo: "/media/gojo-domain.mp3",
  sukuna: "/media/domain-expansion-sukuna.mp3",
  // Sukuna's move: the soundtrack for the muted Jogo clip in the shrine.
  move: "/media/sukuna-move.mp3",
};
const TICK_THROTTLE_MS = 70;
const WHOOSH_THROTTLE_MS = 500;
const POP_THROTTLE_MS = 40;
const CLICK_THROTTLE_MS = 45;
const DOMAIN_SOUNDS: readonly SoundName[] = ["gojo", "sukuna"];

type HowlerModule = typeof import("howler");

let mod: HowlerModule | null = null;
let loading: Promise<HowlerModule> | null = null;
let ready = false;
const sounds: Partial<Record<SoundName, HowlType>> = {};
let enabled = false;
let blocked = false;
let lastTick = 0;
let lastWhoosh = 0;
let lastPop = 0;
let lastClick = 0;
let noiseBuffer: AudioBuffer | null = null;

function fetchModule(): Promise<HowlerModule> {
  loading ??= import("howler").then(
    (m) => {
      mod = m;
      return m;
    },
    (err: unknown) => {
      loading = null; // let the next tap try again
      throw err;
    },
  );
  return loading;
}

/** iOS: "playback" sounds even on silent, as music apps do; "auto" gives the phone back its default. */
function setSession(type: "playback" | "auto"): void {
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (!session) return;
  try {
    session.type = type;
  } catch {
    /* unsupported value: keep the browser's default */
  }
}

/** iOS also parks the context as "interrupted" after a call or a trip to another app. */
function resume(): void {
  const ctx = mod?.Howler.ctx;
  if (enabled && ctx && ctx.state !== "running" && ctx.state !== "closed") void ctx.resume().catch(() => undefined);
}

/** Creates the context and the sounds. Synchronous, so it stays inside the visitor's tap. */
function start(m: HowlerModule): void {
  if (!ready) {
    ready = true;
    m.Howler.volume(MASTER_VOLUME);
    (Object.keys(SOURCES) as SoundName[]).forEach((name) => {
      sounds[name] = new m.Howl({ src: [SOURCES[name]], preload: true, volume: name === "gamble" ? 0.9 : 1 });
    });
    // Any later tap revives audio the phone has paused.
    ["touchend", "click", "keydown"].forEach((type) => document.addEventListener(type, resume, { capture: true, passive: true }));
  }
  enabled = true;
  m.Howler.mute(false);
  resume();
}

function context(): { ctx: AudioContext; out: AudioNode } | null {
  if (!enabled || !mod) return null;
  const { Howler } = mod;
  if (!Howler.usingWebAudio || !Howler.ctx || !Howler.masterGain) return null;
  resume();
  return { ctx: Howler.ctx, out: Howler.masterGain };
}

function getNoise(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer;
  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  noiseBuffer = buffer;
  return buffer;
}

function noiseBurst(opts: { duration: number; from: number; to: number; gain: number; type: BiquadFilterType; q?: number }) {
  const c = context();
  if (!c) return;
  const { ctx, out } = c;
  const now = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = getNoise(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = opts.type;
  filter.Q.value = opts.q ?? 1;
  filter.frequency.setValueAtTime(opts.from, now);
  filter.frequency.exponentialRampToValueAtTime(opts.to, now + opts.duration);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(opts.gain, now + opts.duration * 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, now + opts.duration);
  src.connect(filter).connect(g).connect(out);
  src.start(now);
  src.stop(now + opts.duration + 0.05);
}

export const audio = {
  isEnabled: () => enabled,

  /** Fetches the audio code early, so the first tap can start sound straight away. */
  preload(): void {
    if (!blocked) void fetchModule().catch(() => undefined);
  },

  /**
   * Call from a user gesture. `overSilent` lets an iPhone on silent play sound: pass it only when the
   * visitor asked for sound outright.
   */
  async enable(overSilent = false): Promise<boolean> {
    if (blocked) return false;
    if (overSilent) setSession("playback");
    try {
      // Awaiting even a finished promise would leave the tap, so only wait when the code isn't here yet.
      start(mod ?? (await fetchModule()));
      return true;
    } catch (err) {
      console.error("Audio failed to load", err);
      enabled = false;
      return false;
    }
  },

  disable(): void {
    enabled = false;
    DOMAIN_SOUNDS.forEach((n) => sounds[n]?.stop());
    mod?.Howler.mute(true);
    setSession("auto");
  },

  /** Reduced motion blocks all audio. */
  setBlocked(value: boolean): void {
    blocked = value;
    if (value) audio.disable();
  },

  play(name: SoundName): void {
    if (!enabled) return;
    const s = sounds[name];
    if (!s) return;
    s.stop();
    s.play();
  },

  stop(name: SoundName): void {
    sounds[name]?.fade(sounds[name]?.volume() ?? 1, 0, 400);
    window.setTimeout(() => {
      sounds[name]?.stop();
      sounds[name]?.volume(1);
    }, 420);
  },

  tick(): void {
    const t = performance.now();
    if (t - lastTick < TICK_THROTTLE_MS) return;
    lastTick = t;
    const c = context();
    if (!c) return;
    const { ctx, out } = c;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(2200, now);
    osc.frequency.exponentialRampToValueAtTime(1400, now + 0.03);
    g.gain.setValueAtTime(0.05, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
    osc.connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.05);
  },

  whoosh(): void {
    const t = performance.now();
    if (t - lastWhoosh < WHOOSH_THROTTLE_MS) return;
    lastWhoosh = t;
    noiseBurst({ duration: 0.32, from: 400, to: 5200, gain: 0.22, type: "bandpass", q: 2.5 });
  },

  /** Sukuna's cleave: a bright tearing hiss. */
  slash(): void {
    noiseBurst({ duration: 0.45, from: 7000, to: 900, gain: 0.3, type: "highpass", q: 0.7 });
  },

  /** A click: a short burning snap, sharper on buttons and links. */
  click(sharp = false): void {
    const t = performance.now();
    if (t - lastClick < CLICK_THROTTLE_MS) return;
    lastClick = t;
    noiseBurst({ duration: sharp ? 0.09 : 0.07, from: sharp ? 5200 : 3400, to: 1200, gain: sharp ? 0.2 : 0.12, type: "bandpass", q: 1.6 });
    const c = context();
    if (!c) return;
    const { ctx, out } = c;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(sharp ? 320 : 220, now);
    osc.frequency.exponentialRampToValueAtTime(70, now + 0.08);
    g.gain.setValueAtTime(sharp ? 0.16 : 0.1, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
    osc.connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.12);
  },

  /** A soap-bubble pop: a short sine blip that drops in pitch. */
  pop(): void {
    const t = performance.now();
    if (t - lastPop < POP_THROTTLE_MS) return;
    lastPop = t;
    const c = context();
    if (!c) return;
    const { ctx, out } = c;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(900 + Math.random() * 300, now);
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.08);
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    osc.connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.1);
  },
};
