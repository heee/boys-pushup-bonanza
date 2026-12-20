// Makes the Stretches list thumbnails from the demo clips (see
// docs/stretch-mode-plan.md, phase 2). For every assets/stretch/<id>-<theme>.mp4
// it grabs one frame from the middle of the loop (the figure is fully in the
// stretch there) and writes assets/stretch/stills/<id>-<theme>.webp, 240 px
// wide. Then flag the stretch with `clip: true` in modes/stretch-routines.js.
//
// Usage: node scripts/stretch-stills.js [id ...]   (needs ffmpeg + ffprobe)

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";

const dir = "assets/stretch";
const outDir = join(dir, "stills");
const only = new Set(process.argv.slice(2));
if (!existsSync(dir)) {
  console.error(`No ${dir}/ folder yet — add the clips first.`);
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });

let made = 0;
for (const file of readdirSync(dir)) {
  const match = file.match(/^([a-z0-9-]+)-(dark|light)\.mp4$/);
  if (!match || (only.size && !only.has(match[1]))) continue;
  const input = join(dir, file);
  const duration = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", input]).toString().trim()) || 0;
  const output = join(outDir, `${match[1]}-${match[2]}.webp`);
  execFileSync("ffmpeg", ["-y", "-v", "error", "-ss", String(duration / 2), "-i", input, "-frames:v", "1", "-vf", "scale=240:-2", "-quality", "80", output]);
  console.log(`${output}`);
  made += 1;
}
console.log(made ? `Made ${made} still(s).` : "No matching clips found.");
