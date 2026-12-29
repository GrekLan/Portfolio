# Aryansh Gupta · Portfolio

A single-page portfolio whose UI is rebuilt from patterns studied on four sites: the Route 66 centennial site,
melon.studio, Story of Love and Orvae. **[docs/redesign-spec.md](docs/redesign-spec.md)** maps every section to
the pattern it borrows. Two Domain Expansions frame it: **Gojo's Unlimited Void** opens the site, and
**Sukuna's Malevolent Shrine** reveals the projects. The page stays plain, static and dark, with light "paper"
chapters, and a recruiter can still scan it in 30 seconds.

**Stack:** Next.js 14 (App Router) · TypeScript · Tailwind CSS · Framer Motion · React Three Fiber (GLB models) ·
Howler.js (audio) · Vitest

## Quick start

```bash
npm install
npm run dev          # http://localhost:3000
```

| Script              | What it does                                              |
| ------------------- | --------------------------------------------------------- |
| `npm run dev`       | Dev server                                                |
| `npm run build`     | Production build (type-checks and lints)                  |
| `npm test`          | Unit tests (Vitest) for helpers and content integrity     |
| `npm run typecheck` | `tsc --noEmit`                                            |
| `npm run media`     | Re-transcode both video clips (see *Media pipeline*)      |

## Editing content

All copy lives in **`src/data/content.ts`**:
- profile, links, chapters (nav label, kanji, theme, superscript count) and loader facts
- missions, projects, skills, rankings, leadership and roll results
- domain names, model credits and SEO text

## Flow

1. **Loader → gate** (Route 66 + Orvae). Contour rings sit behind a big condensed counter, with "Loading *the*
   domain" beneath. A route between two endpoints fills in as the Gojo clip, the voice line and the model preload,
   and "Did you know" résumé facts rotate below. Then the name appears as a title card with Orvae's hairline
   "Enter the domain", "Enter without audio" and "Skip the intro". Return visits within the session skip the gate.
2. **Unlimited Void.** An eye draws itself. The iris opens as a circular mask onto the Gojo clip, and 領域展開 turns
   into 無量空処 while the voice line plays. Void rings pulse. It ends as Route 66's transition: an organic hole tears open and the site shows through.
3. **Site.** The chrome works like this:
   - **Top bar:** Orvae's monogram and About pill, melon's links with superscript counts, Route 66's
     "Chapters visited 3/8" counter, and Orvae's Music pill.
   - **Bottom bar:** Story of Love's "Replay intro ↻", and a centred hint per chapter. The Résumé pill sits in the hero.
   - **Right rail:** Orvae's hairline with one kanji per chapter.

   The chapters:
   - **Hero:** melon's giant wordmark and status block, with Orvae's chapter block and Gojo.
   - **About:** melon's light statement page.
   - **Experience:** Route 66's route of star pins, with a tilted postcard per stop and Prev/Next diamonds.
   - **Sukuna's zone (Projects + Skills):** sealed in a cursed suitcase. Five Sukuna fingers roam the
     arena and dodge the cursor; drag one into the case (or tap it) to burn one of five talismans. The fifth
     opens the lid, then the Sukuna domain video plays with sound and reveals the work. "Skip the game"
     and a keyboard button do the same; without WebGL it falls back to five buttons. Red WebGL metaball
     jelly replaces the bubbles here: hover sheds droplets, drag leaves a trail, click splits a blob.
     Logic lives in `src/lib/seal.ts` and `src/lib/jelly.ts` (tested in `zone.test.ts`).
   - **Projects:** a tilted work card per project with its numbers and achievements, plus Orvae's "Know more" blueprint of the architecture.
   - **Skills:** melon's Insights layout.
   - **Rankings:** melon's Pricing columns.
   - **Leadership:** a Story of Love interstitial.
   - **Contact:** melon's giant email.
   - **Footer:** melon's footer with "Last played" and "Currently building" cards.
4. **Malevolent Shrine** runs the first time Projects scrolls into view. It also runs on *Open the projects*, `D`,
   long-press on touch or the Konami code. Two black panels cut in on a red slash, then 伏魔御廚子 appears. The
   Sukuna clip opens through a diagonal sliver mask, with a red tint, cleave lines and a letterbox. The frozen last
   frame shatters into three shards that fly apart over the project card.

| Trigger                        | Effect                                                   |
| ------------------------------ | -------------------------------------------------------- |
| `D`, long-press, Konami, CTA   | Malevolent Shrine → Projects                             |
| Any key / Skip in a sequence   | Ends it immediately                                      |
| `Ctrl/⌘ + K`                   | Command palette (chapters, both domains, links)          |
| `M`                            | Toggle sound                                             |
| Move / click near a bubble     | "Infinity": bubbles drift away from the cursor; click pops one |
| Dice button                    | Roll: gamble sting + reel to a random project or fact    |

**Sound** is off by default and only starts from a user gesture, at master volume 0.4.
On iPhone, asking for sound also plays it while the phone is on silent (Audio Session API, Safari 16.4+).
**Reduced motion** means no intro, no videos, no audio and no 3D. The bubbles are drawn once and the shrine button
just scrolls to Projects.

## 3D models

`public/models/gojo.glb` (1.15 MB) and `public/models/itadori.glb` (0.84 MB) were compressed from the Sketchfab
downloads (kept in `media-src/`, not deployed):

```bash
npx @gltf-transform/cli@4.5.1 optimize media-src/gojo.glb public/models/gojo.glb \
  --compress meshopt --texture-compress webp --texture-size 1024
```

`ModelStage` lazy-loads three.js only on capable devices. It fits each model to a fixed height, plays an
animation clip, tilts toward the pointer and pauses rendering off screen.

| Model                         | Author            | License       |
| ----------------------------- | ----------------- | ------------- |
| Satoru Gojo                   | Witsanu Superball | CC BY 4.0     |
| Itadori (Mixamo, Cursed Clash) | Catholomew       | CC BY-NC 4.0 (non-commercial) |

Attribution is shown under each model and in the footer. **The Itadori model is non-commercial only.** Replace it
if the site is ever used commercially.

## Media pipeline

`npm run media` runs `scripts/transcode.mjs` (ffmpeg-static) over the sources in `media-src/`:

| Output                         | Notes                                        |
| ------------------------------ | -------------------------------------------- |
| `domain.webm` / `.mp4`         | Sukuna clip, 1920 wide, 2.1 / 2.6 MB, no audio |
| `gojo.webm` / `.mp4`           | Gojo clip, 1280 wide, 30 fps, 1.3 / 1.6 MB, no audio |
| `*-poster.jpg`                 | Poster frames                                |

The audio files are `gojo-domain.mp3` (voice line), `domain-expansion-sukuna.mp3` and `gambale.mp3`.

## Fonts

All are open licence, via `next/font/google`:
- **Marcellus**, Orvae's chapter serif, for display.
- **Inter Tight**, the light, tightly tracked statements in the melon style.
- **Barlow Condensed**, for Route 66's counters and labels.
- **Pinyon Script**, for single accent words.
- **IBM Plex Mono**, for metadata.

The kanji use a 10 KB self-hosted **Shippori Mincho** subset (SIL OFL, `app/fonts/ShipporiMincho-subset.woff2`). If
you add kanji, regenerate it from
`https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@600&text=<all kanji>` with a modern browser user agent.

## Environment variables

Copy `.env.example` to `.env.local`.

| Variable                    | Purpose                                                                      |
| --------------------------- | ---------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`      | Canonical URL for metadata, Open Graph, sitemap and robots                   |
| `NEXT_PUBLIC_FORM_ENDPOINT` | Optional JSON POST endpoint for the contact form; without it, a pre-filled email opens |

## Deploy to Vercel

Import the repo in Vercel, set `NEXT_PUBLIC_SITE_URL`, and deploy. `/media/*` and `/models/*` are served with
immutable cache headers (`next.config.mjs`).

## Project structure

```
app/                  layout (fonts, SEO, stage script), page, OG image, robots, sitemap, icon
src/data/content.ts   all copy, typed
src/context/          AppProvider: stage machine (gate → gojo → site), shrine, sound, shortcuts
src/hooks/            active chapter observer, sequence timers/keys
src/lib/              utils (pure, tested), audio
src/components/
  intro/              EnterGate, GojoSequence
  domain/             SukunaSequence
  three/              ModelStage (GLB loader, animation, parallax)
  hero/               Hero
  sections/           About, Missions, Techniques (projects), TechniqueScroll (skills), Rankings, Leadership, Vow
  ui/                 icons, magnetic wrapper, Section / Reveal / Counter
  VoidField (black-hole space), Nav (top chrome), BottomBar, ChapterRail, Footer, CommandPalette, RollButton, Cursor, Portfolio
scripts/transcode.mjs ffmpeg pipeline for both clips
```

## A note on the media

The video clips, audio and 3D models feature Jujutsu Kaisen characters and were supplied by the site owner. Make
sure you have the right to publish them before putting the site online.

## Model credits

The 3D models are not credited on the page itself. Their licence attribution (CC BY 4.0, and CC BY-NC 4.0 for the Itadori model) lives in [`public/credits.txt`](public/credits.txt), served at `/credits.txt`. Keep that file if you keep the models.
