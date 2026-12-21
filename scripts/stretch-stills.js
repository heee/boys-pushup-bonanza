// Makes the Stretches list thumbnails from the demo clips (see
// docs/stretch-mode-plan.md, phase 2). For every assets/stretch/<id>-<theme>.mp4
// it grabs one frame from the middle of the loop (the figure is fully in the
// stretch there), crops it to the figure (plus a little air) at the list
// thumbnail's shape, keys out the background (transparent WebP), and writes assets/stretch/stills/<id>-<theme>.webp,
// 240 px wide. Then flag the stretch with `clip: "portrait"` / `"landscape"`
// in modes/stretch-routines.js.
//
// Usage: node scripts/stretch-stills.js [id ...]   (needs ffmpeg + ffprobe)

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";

const dir = "assets/stretch";
const outDir = join(dir, "stills");
const THUMB_RATIO = 3.4 / 2.85; // .st-thumb box in style.css
const AIR = 1.12; // margin around the figure's bounding box
const only = new Set(process.argv.slice(2));
if (!existsSync(dir)) {
  console.error(`No ${dir}/ folder yet — add the clips first.`);
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });

// Bounding box of everything that isn't the flat background (sampled from
// the top-left corner), on a downscaled frame for speed.
function figureBox(input, at, width, height) {
  const step = 4;
  const w = Math.floor(width / step);
  const h = Math.floor(height / step);
  const raw = execFileSync("ffmpeg", ["-v", "error", "-ss", String(at), "-i", input, "-frames:v", "1", "-vf", `scale=${w}:${h}`, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]);
  const bg = [raw[0], raw[1], raw[2]];
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 3;
      const d = Math.abs(raw[i] - bg[0]) + Math.abs(raw[i + 1] - bg[1]) + Math.abs(raw[i + 2] - bg[2]);
      if (d > 36) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  const color = bg.map((c) => c.toString(16).padStart(2, "0")).join("");
  if (x1 < 0) return { x: 0, y: 0, w: width, h: height, color };
  return { x: x0 * step, y: y0 * step, w: (x1 - x0 + 1) * step, h: (y1 - y0 + 1) * step, color };
}

// Grow the box to the thumbnail's shape around its centre. Where that runs
// past the frame (tall standing figures), crop what's there and pad the rest
// with the background colour, so the whole figure stays in the thumbnail.
function fitFilter(box, width, height) {
  let w = box.w * AIR;
  let h = box.h * AIR;
  if (w / h > THUMB_RATIO) h = w / THUMB_RATIO; else w = h * THUMB_RATIO;
  w = Math.round(w);
  h = Math.round(h);
  const cw = Math.min(w, width);
  const ch = Math.min(h, height);
  const cx = Math.round(Math.min(Math.max(box.x + box.w / 2 - cw / 2, 0), width - cw));
  const cy = Math.round(Math.min(Math.max(box.y + box.h / 2 - ch / 2, 0), height - ch));
  const pad = w > cw || h > ch ? `,pad=${w}:${h}:${Math.floor((w - cw) / 2)}:${Math.floor((h - ch) / 2)}:color=0x${box.color}` : "";
  // Key out the flat background so the thumbnail sits straight on the page
  // (its colour is a shade off the app's, which read as a box).
  return `crop=${cw}:${ch}:${cx}:${cy}${pad},colorkey=0x${box.color}:0.07:0.05,format=yuva420p`;
}

let made = 0;
for (const file of readdirSync(dir)) {
  const match = file.match(/^([a-z0-9-]+)-(dark|light)\.mp4$/);
  if (!match || (only.size && !only.has(match[1]))) continue;
  const input = join(dir, file);
  const [width, height, duration] = execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:format=duration", "-of", "default=nw=1:nk=1", input])
    .toString().trim().split(/\s+/).map(Number);
  const at = (duration || 0) / 2;
  const fit = fitFilter(figureBox(input, at, width, height), width, height);
  const output = join(outDir, `${match[1]}-${match[2]}.webp`);
  execFileSync("ffmpeg", ["-y", "-v", "error", "-ss", String(at), "-i", input, "-frames:v", "1", "-vf", `${fit},scale=240:-2`, "-quality", "80", output]);
  console.log(`${output}`);
  made += 1;
}
console.log(made ? `Made ${made} still(s).` : "No matching clips found.");
