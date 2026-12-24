// Transcodes the domain-expansion clips in media-src/ into web-ready assets in public/media.
// Usage: npm run media   (uses the ffmpeg binary shipped by ffmpeg-static)
// Audio is stripped from every clip: each soundtrack plays from its own mp3.
import { spawnSync } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import path from "node:path";
import ffmpeg from "ffmpeg-static";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "..");
const out = (f) => path.join(root, "public", "media", f);
const MAX_BYTES = 3 * 1024 * 1024;

/** name → source file, output width, frame rate, poster time (s), bitrate */
const CLIPS = [
  { name: "domain", src: "domain-source.mp4", width: 1920, fps: null, poster: 1.2, rate: "2200k" },
  { name: "gojo", src: "gojo-source.mp4", width: 1280, fps: 30, poster: 0.6, rate: "1800k" },
  { name: "footer", src: "footer-source.mp4", width: 1920, fps: 30, poster: 2.4, rate: "2600k" },
  { name: "jogo", src: "jogo-source.mp4", width: 1280, fps: null, poster: 6, rate: "1600k" },
];
// Transcode one clip only: npm run media -- footer
const only = process.argv[2];

function run(args, label) {
  console.log(`> ${label}`);
  const r = spawnSync(ffmpeg, ["-y", "-hide_banner", "-loglevel", "error", ...args], { stdio: "inherit" });
  if (r.status !== 0) throw new Error(`ffmpeg failed: ${label}`);
}

for (const clip of CLIPS.filter((c) => !only || c.name === only)) {
  const src = path.join(root, "media-src", clip.src);
  if (!existsSync(src)) {
    console.warn(`Skipping ${clip.name}: missing ${src}`);
    continue;
  }
  const vf = [`scale=${clip.width}:-2:flags=lanczos`, clip.fps ? `fps=${clip.fps}` : null].filter(Boolean).join(",");
  const max = Number.parseInt(clip.rate, 10);

  run(["-i", src, "-an", "-vf", vf, "-c:v", "libx264", "-profile:v", "high", "-preset", "slow",
    "-crf", "27", "-maxrate", clip.rate, "-bufsize", `${max * 2}k`, "-pix_fmt", "yuv420p", "-movflags", "+faststart",
    out(`${clip.name}.mp4`)], `${clip.name}: H.264 MP4`);

  run(["-i", src, "-an", "-vf", vf, "-c:v", "libvpx-vp9", "-b:v", `${Math.round(max * 0.85)}k`, "-crf", "36",
    "-deadline", "good", "-cpu-used", "2", "-row-mt", "1", out(`${clip.name}.webm`)], `${clip.name}: VP9 WebM`);

  run(["-ss", String(clip.poster), "-i", src, "-frames:v", "1", "-vf", "scale=1280:-2", "-q:v", "4",
    out(`${clip.name}-poster.jpg`)], `${clip.name}: poster frame`);

  for (const f of [`${clip.name}.mp4`, `${clip.name}.webm`, `${clip.name}-poster.jpg`]) {
    const size = statSync(out(f)).size;
    const flag = f.endsWith("jpg") || size < MAX_BYTES ? "ok" : "OVER 3 MB";
    console.log(`${f.padEnd(20)} ${(size / 1024 / 1024).toFixed(2)} MB  ${flag}`);
  }
}
