"use client";

import { useState, type FormEvent } from "react";
import { links, profile } from "@/data/content";
import { audio } from "@/lib/audio";
import { buildMailto, CONTACT_LIMITS, validateContact, type ContactErrors, type ContactInput } from "@/lib/utils";
import { CodeforcesIcon, DownloadIcon, LeetCodeIcon, LinkedInIcon, MailIcon } from "../ui/Icons";
import { Magnetic } from "../ui/Magnetic";
import { Section } from "../ui/Motion";

// Optional: set NEXT_PUBLIC_FORM_ENDPOINT (e.g. a Formspree URL) to POST submissions.
// Without it, the vow opens the visitor's mail client with everything pre-filled.
const FORM_ENDPOINT = process.env.NEXT_PUBLIC_FORM_ENDPOINT;

const LINK_ICONS = { Email: MailIcon, LinkedIn: LinkedInIcon, Codeforces: CodeforcesIcon, LeetCode: LeetCodeIcon } as const;

type Status = "idle" | "sending" | "sealed" | "mailto" | "error";

const fieldClass =
  "w-full border-0 border-b border-line/25 bg-transparent px-0 py-3 text-lg text-ink placeholder:text-muted/70 transition-colors focus:border-ink focus:outline-none focus:ring-0";

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="meta block">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-2 text-sm font-medium text-[#ff9b8f]">
          {error}
        </p>
      )}
    </div>
  );
}

export function Vow() {
  const [values, setValues] = useState<ContactInput>({ name: "", email: "", message: "" });
  const [errors, setErrors] = useState<ContactErrors>({});
  const [status, setStatus] = useState<Status>("idle");
  const [honeypot, setHoneypot] = useState("");

  const update = (key: keyof ContactInput) => (e: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const found = validateContact(values);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      const first = Object.keys(found)[0];
      document.getElementById(`vow-${first}`)?.focus();
      return;
    }
    if (honeypot) {
      setStatus("sealed"); // bots fill hidden fields; don't tell them it failed
      return;
    }
    audio.play("gamble");

    if (!FORM_ENDPOINT) {
      window.location.href = buildMailto(profile.email, values);
      setStatus("mailto");
      return;
    }
    setStatus("sending");
    try {
      const res = await fetch(FORM_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ name: values.name.trim(), email: values.email.trim(), message: values.message.trim() }),
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) throw new Error(`Form endpoint responded ${res.status}`);
      setStatus("sealed");
      setValues({ name: "", email: "", message: "" });
    } catch (err) {
      console.error("Contact form failed", err);
      setStatus("error");
    }
  };

  const describe = (key: keyof ContactInput) => (errors[key] ? `vow-${key}-error` : undefined);

  return (
    <Section id="vow" chapter={8} kanji="縛り" title="Contact">
      {/* melon's contact: the address itself is the headline. */}
      <a
        href={`mailto:${profile.email}`}
        className="link-draw block w-fit max-w-full break-all text-[clamp(2.2rem,6.6vw,6.2rem)] font-light leading-[0.95] tracking-[-0.055em]"
      >
        {profile.email}
      </a>
      <a href="#vow-name" className="mt-6 inline-flex items-center gap-2 text-[0.95rem] font-medium link-draw">
        Start a project →
      </a>
      <div className="mt-24 grid gap-14 lg:grid-cols-[1.4fr_1fr]">
        <form noValidate onSubmit={onSubmit} aria-describedby="vow-terms">
          <p id="vow-terms" className="max-w-prose leading-relaxed text-muted">
            Roles, projects or a collaboration: tell me what you’re building. I reply within two working days. Consider it
            a binding vow.
          </p>

          <div className="mt-10 grid gap-8 sm:grid-cols-2">
            <Field id="vow-name" label="Your name" error={errors.name}>
              <input
                id="vow-name"
                name="name"
                autoComplete="name"
                maxLength={CONTACT_LIMITS.name}
                value={values.name}
                onChange={update("name")}
                placeholder="Jane Doe"
                aria-invalid={Boolean(errors.name)}
                aria-describedby={describe("name")}
                className={fieldClass}
              />
            </Field>
            <Field id="vow-email" label="Email" error={errors.email}>
              <input
                id="vow-email"
                name="email"
                type="email"
                autoComplete="email"
                maxLength={CONTACT_LIMITS.email}
                value={values.email}
                onChange={update("email")}
                placeholder="you@company.com"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={describe("email")}
                className={fieldClass}
              />
            </Field>
          </div>
          <div className="mt-8">
            <Field id="vow-message" label="Message" error={errors.message}>
              <textarea
                id="vow-message"
                name="message"
                rows={4}
                maxLength={CONTACT_LIMITS.message}
                value={values.message}
                onChange={update("message")}
                placeholder="What would you like to build together?"
                aria-invalid={Boolean(errors.message)}
                aria-describedby={describe("message")}
                className={`${fieldClass} resize-y`}
              />
            </Field>
          </div>
          <div className="absolute -left-[9999px]" aria-hidden>
            <label htmlFor="vow-hp">Leave this empty</label>
            <input id="vow-hp" name="vow_hp_field" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-6">
            <Magnetic>
              <button type="submit" disabled={status === "sending"} aria-busy={status === "sending"} className="pill-solid h-12 px-6 disabled:opacity-70">
                {status === "sending" ? "Sending…" : "Send message"}
              </button>
            </Magnetic>
            <div aria-live="polite" className="min-h-[1.5rem] text-sm">
              {status === "sealed" && <p className="text-ink">Message sent. Talk soon.</p>}
              {status === "mailto" && (
                <p className="text-muted">
                  Your mail app should open with everything filled in. If it didn’t, write to{" "}
                  <a className="text-ink underline" href={`mailto:${profile.email}`}>
                    {profile.email}
                  </a>
                  .
                </p>
              )}
              {status === "error" && (
                <p className="text-[#ff9b8f]">
                  That didn’t go through. Please email{" "}
                  <a className="underline" href={`mailto:${profile.email}`}>
                    {profile.email}
                  </a>{" "}
                  directly.
                </p>
              )}
            </div>
          </div>
        </form>

        <aside aria-label="Other ways to reach me">
          <ul className="border-t border-line/12">
            {links.map((l) => {
              const Icon = LINK_ICONS[l.label as keyof typeof LINK_ICONS] ?? MailIcon;
              const external = l.href.startsWith("https://");
              return (
                <li key={l.label} className="border-b border-line/12">
                  <a
                    href={l.href}
                    {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className="group flex items-center gap-4 py-5"
                  >
                    <Icon size={18} className="text-muted transition-colors group-hover:text-ink" />
                    <span className="min-w-0 flex-1">
                      <span className="block font-mono text-[0.65rem] uppercase tracking-[0.2em] text-muted">{l.label}</span>
                      <span className="block truncate text-lg">{l.handle}</span>
                    </span>
                    <span aria-hidden className="text-muted transition-transform duration-300 group-hover:translate-x-1 group-hover:text-ink">
                      →
                    </span>
                    {external && <span className="sr-only"> (opens in a new tab)</span>}
                  </a>
                </li>
              );
            })}
          </ul>
          <a href={profile.resumeUrl} download onClick={() => audio.play("gamble")} className="pill mt-8 h-12 w-full justify-center">
            <DownloadIcon size={18} />
            Download résumé
          </a>
        </aside>
      </div>
    </Section>
  );
}
