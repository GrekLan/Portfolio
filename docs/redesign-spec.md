# Redesign spec: what each reference site contributes

Studied on 18 Dec 2026 in the browser: layout, type, colour, components and motion. The components are rebuilt from
scratch in this codebase. No source code, images, 3D scenes or commercial fonts are copied from these sites. Only
patterns, measured timings and their open-licence fonts are reused.

## What the four sites do

| Site | Signature patterns observed |
| --- | --- |
| **Route 66** (expedia.com/route66) | **Loader:** faint topographic contour rings, a huge condensed counter, "LOADING *the* EXPERIENCE" with a script word, a route line between two endpoint circles, and a "DID YOU KNOW" fact. **Gate:** a "START YOUR JOURNEY" pill plus a tiny "ENTER WITHOUT AUDIO". **Transition:** an organic hole tears open in the scene. **Map:** the route has star pins; a pin opens a tilted postcard (script kicker + big condensed name + pill CTA), with diamond "Prev stop / Next stop" buttons. The top bar has a "COLLECT ALL … 0/8" counter. Bottom left: "Turn on *Sound*". Fonts: Barlow Condensed, Krona One, a script face. |
| **melon.studio** | **Hero:** a giant display wordmark bleeding off the top, a statement on the left and a status block on the right (local time · ● Open to new projects). **Nav:** links with superscript counts. **Work:** perspective-tilted cards that flatten on scroll, with sticky captions. **About:** a light page; a huge light-weight statement with an inline avatar, then narrow columns. **Experience:** rows of logo square, company, role and dates on the right. **Insights:** a dark feature card plus a list with mono metadata. **Pricing:** three columns with a hairline top (the active one red), "01 Audit", label, big figure, caption. **Contact:** a giant email address. **Footer:** "Last played" and "Reading" media cards. Type: light grotesk with tight negative tracking, plus mono metadata. Easing: `cubic-bezier(.11,.06,.18,1)` for appear and `cubic-bezier(.18,.66,.18,1)` for reveal. |
| **Story of Love** | Monochrome line art on #080a0d and a serif wordmark. A circular sound button. A fixed bottom chrome: "Restart ↻" on the left, a centred per-room hint, and a "View the book ↗ / Skip →" pill on the right. Scroll dollies through gates into "Chamber 01" (with ‹ › arrows). Centred serif interstitials. Twinkling specks. |
| **Orvae** | "— Enter Orvae World —" between hairlines. A round monogram button plus an "ABOUT" pill top left, a "MUSIC ∿" pill top right. Full-screen chapter scenes with a "CHAPTER 01" pill and a Marcellus title bottom left, plus a round ▶ "KNOW MORE" button. That button opens a dark, outlined blueprint view with a word-by-word caption and "CLOSE". A right-edge rail of chapter icons on a hairline. Fonts: Marcellus, Sora. |

## How the portfolio uses them

| Part of the site | Taken from | Design |
| --- | --- | --- |
| Loader | Route 66 | Contour rings, a huge condensed counter, "Loading *the* domain", a route between endpoint circles, "Did you know" facts |
| Gate | Route 66 + Orvae | "— Enter the domain —" between hairlines; "Enter without audio" beneath |
| Gojo intro end | Route 66 | An organic hole tears open from the centre and reveals the site |
| Top chrome | Orvae + melon + Route 66 | Round "AG" monogram + "About" pill; links with superscript counts; a "Chapters 3/8" collect counter; a Music pill with a wave; ⌘K |
| Bottom chrome | Story of Love | "Replay intro ↻", a centred per-chapter hint, a "Résumé ↗" pill |
| Right rail | Orvae | Hairline with a kanji glyph per chapter; the active one lights up |
| Hero | melon + Orvae | Giant serif wordmark behind the Gojo model; statement plus IST time and availability; chapter pill and a "Know more" round button |
| About | melon | Paper page, huge light statement with an inline monogram, narrow columns |
| Experience | Route 66 | A route with star pins per role; a tilted postcard shows the selected stop; Prev/Next diamonds; "Stops 1/3" |
| Projects | melon + Orvae | Shrine page; a perspective card that flattens on scroll with a sticky caption; "Know more" opens the blueprint overlay |
| Skills | melon Insights | Dark feature card for the selected group plus a mono-meta list |
| Rankings | melon Pricing | Columns with hairline tops ("01 LeetCode", label, big figure, caption) |
| Leadership | Story of Love | A centred serif interstitial, then the roles |
| Contact + footer | melon | Giant email, form; footer with "Now playing" (the Gojo voice line) and "Currently building" (Unsent) cards |

**Type:** Marcellus (display, as on Orvae), Inter Tight light (melon-style grotesk), Barlow Condensed (Route 66
counters and labels), Pinyon Script (single script words), IBM Plex Mono (metadata) and the Shippori Mincho kanji
subset.

**Colour:** a plain #0a0b0d page and #f3ede6 paper chapters. Gojo blue appears only around the intro and hero,
shrine red only in Projects. There are no background gradients.
