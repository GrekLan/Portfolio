// Pure helpers shared across the app. Kept free of React so they are unit-testable.

export const KONAMI_SEQUENCE: readonly string[] = [
  "arrowup", "arrowup", "arrowdown", "arrowdown",
  "arrowleft", "arrowright", "arrowleft", "arrowright",
  "b", "a",
];

/** Returns a stateful matcher: feed it each key, it returns true when the full code is entered. */
export function createKonamiMatcher(sequence: readonly string[] = KONAMI_SEQUENCE) {
  let progress = 0;
  return (key: string): boolean => {
    const k = key.toLowerCase();
    if (k === sequence[progress]) {
      progress += 1;
    } else {
      progress = k === sequence[0] ? 1 : 0;
    }
    if (progress === sequence.length) {
      progress = 0;
      return true;
    }
    return false;
  };
}

export interface ContactInput {
  readonly name: string;
  readonly email: string;
  readonly message: string;
}

export type ContactErrors = Partial<Record<keyof ContactInput, string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const CONTACT_LIMITS = { name: 80, email: 120, message: 2000, minMessage: 10 } as const;

export function validateContact(input: ContactInput): ContactErrors {
  const errors: ContactErrors = {};
  const name = input.name.trim();
  const email = input.email.trim();
  const message = input.message.trim();

  if (!name) errors.name = "Please add your name.";
  else if (name.length > CONTACT_LIMITS.name) errors.name = `Keep the name under ${CONTACT_LIMITS.name} characters.`;

  if (!email) errors.email = "An email is needed to reply to you.";
  else if (email.length > CONTACT_LIMITS.email || !EMAIL_RE.test(email)) errors.email = "That email doesn't look right.";

  if (message.length < CONTACT_LIMITS.minMessage) errors.message = "Write at least a sentence.";
  else if (message.length > CONTACT_LIMITS.message) errors.message = `Keep it under ${CONTACT_LIMITS.message} characters.`;

  return errors;
}

export function buildMailto(to: string, input: ContactInput): string {
  const subject = `Hello from ${input.name.trim()}`;
  const body = `${input.message.trim()}\n\n— ${input.name.trim()} (${input.email.trim()})`;
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function formatNumber(value: number, decimals = 0): string {
  return value.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

export function isEditableTarget(target: EventTarget | null): boolean {
  if (!target || typeof (target as HTMLElement).tagName !== "string") return false;
  const el = target as HTMLElement;
  const tag = el.tagName.toLowerCase();
  return tag === "input" || tag === "textarea" || tag === "select" || el.isContentEditable;
}

interface DeviceHints {
  readonly cores?: number;
  readonly memory?: number;
  readonly saveData?: boolean;
  readonly reducedMotion?: boolean;
  readonly webgl?: boolean;
  /** WebGL renderer string, when the debug extension exposes it. */
  readonly renderer?: string;
}

const SOFTWARE_RENDERERS = /swiftshader|llvmpipe|softpipe|software|basic render/i;

/** Decides whether to skip the 3D models in favour of static artwork. */
export function detectLowEnd(h: DeviceHints): boolean {
  if (h.reducedMotion || h.saveData || h.webgl === false) return true;
  // No GPU: WebGL would run on the CPU and block the main thread.
  if (h.renderer && SOFTWARE_RENDERERS.test(h.renderer)) return true;
  if (typeof h.cores === "number" && h.cores <= 2) return true;
  if (typeof h.memory === "number" && h.memory < 4) return true;
  return false;
}

export interface Transfer {
  readonly loaded: number;
  /** Expected size in bytes; 0 when the server sent no Content-Length. */
  readonly total: number;
}

/**
 * Overall progress (0–1) across several downloads. Each download counts equally, so one
 * large file can't make the bar sit still; unknown sizes count as done only when finished.
 */
export function combineProgress(parts: readonly Transfer[], done: readonly boolean[] = []): number {
  if (parts.length === 0) return 1;
  const sum = parts.reduce((acc, p, i) => {
    if (done[i]) return acc + 1;
    if (p.total <= 0) return acc;
    return acc + Math.min(1, Math.max(0, p.loaded / p.total));
  }, 0);
  return sum / parts.length;
}

/**
 * "Infinity" push: the velocity change a bubble receives from the cursor. Zero outside the
 * radius, growing smoothly to `strength` as the distance approaches zero.
 */
export function repel(dx: number, dy: number, radius: number, strength: number): { x: number; y: number } {
  const d = Math.hypot(dx, dy);
  if (d >= radius || d === 0) return { x: 0, y: 0 };
  const falloff = 1 - d / radius;
  const k = strength * falloff * falloff;
  return { x: (dx / d) * k, y: (dy / d) * k };
}

/** Local time in India for the "open to work" status line, e.g. "14:05 IST". */
export function formatIst(date: Date): string {
  const time = date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });
  return `${time} IST`;
}
