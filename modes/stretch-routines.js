// Stretches mode — stretch library, preset routines and pure timeline rules
// (see docs/stretch-mode-plan.md). No DOM/storage here: app.js owns the
// screens, timers, voice and localStorage.
//
// Routine items: { stretchId, sec } where sec is the hold time PER SIDE for
// two-sided stretches. The player runs a timeline of steps:
//   ready  — get into position (not counted as stretch time)
//   hold   — the stretch itself (side: "first" | "second" | null)
//   switch — short changeover between sides (not counted)

export const STRETCH_READY_SEC = 5;
export const STRETCH_SWITCH_SEC = 4;
export const STRETCH_TIME_STEP_SEC = 15;
export const STRETCH_MIN_SEC = 15;
export const STRETCH_MAX_SEC = 120;
const MAX_ITEMS = 20;

// sides: 2 = two-sided (time is per side, demo mirrored for the second side).
// clip: orientation of its demo video (assets/stretch/<id>-<theme>.mp4); the
// player falls back to the drawn figure (modes/stretch-figures.js) without one.
export const STRETCHES = {
  "neck-side-tilt": { name: "Neck side tilt", spoken: "Neck side tilt", sides: 2, area: "Neck", cue: "Ear toward shoulder, opposite shoulder down", clip: "portrait" },
  "standing-side-reach": { name: "Standing side reach", spoken: "Standing side reach", sides: 2, area: "Lats · side body", cue: "Reach up and over, hips square", clip: "portrait" },
  "doorway-chest": { name: "Doorway chest stretch", spoken: "Doorway chest stretch", sides: 2, area: "Chest · front shoulder", cue: "Forearm on the frame, turn the chest away", clip: "portrait" },
  "cat-cow": { name: "Cat-cow", spoken: "Cat cow", sides: 1, area: "Spine warm-up", cue: "Slowly arch, then round — move with the breath", clip: "landscape" },
  "thread-the-needle": { name: "Thread the needle", spoken: "Thread the needle", sides: 2, area: "Upper back rotation", cue: "Slide the arm under, shoulder to the floor", clip: "landscape" },
  "low-lunge-reach": { name: "Low lunge reach", spoken: "Low lunge reach", sides: 2, area: "Hip flexors", cue: "Hips forward, tuck the tail, reach up", clip: "landscape" },
  "half-kneeling-hamstring": { name: "Half-kneeling hamstring", spoken: "Half kneeling hamstring", sides: 2, area: "Hamstrings", cue: "Hips back, front leg straight, flat back", clip: "landscape" },
  "downward-dog": { name: "Downward Dog", spoken: "Downward dog", sides: 1, area: "Hamstrings · calves · shoulders", cue: "Hips high, heels reach for the floor", clip: "landscape" },
  pigeon: { name: "Pigeon", spoken: "Pigeon", sides: 2, area: "Glutes · hip rotators", cue: "Front shin across, back leg long, hips square", clip: "landscape" },
  "lying-hamstring": { name: "Lying hamstring stretch", spoken: "Lying hamstring stretch", sides: 2, area: "Hamstrings", cue: "Leg up, hands behind the thigh, back flat", clip: "landscape" },
  "lying-quad": { name: "Lying quad stretch", spoken: "Lying quad stretch", sides: 2, area: "Quads · hip flexors", cue: "Heel to glute, knees level, hips forward", clip: "landscape" },
  "childs-pose": { name: "Child's Pose", spoken: "Child's pose", sides: 1, area: "Back · lats", cue: "Hips to heels, arms long, breathe into the back", clip: "landscape" },
  cobra: { name: "Cobra", spoken: "Cobra", sides: 1, area: "Spine extension · chest", cue: "Hips down, press the chest up, shoulders low", clip: "landscape" },
  "lying-figure-four": { name: "Lying figure four", spoken: "Lying figure four", sides: 2, area: "Glutes", cue: "Ankle over knee, pull the legs in", clip: "landscape" },
  "lying-spinal-twist": { name: "Lying spinal twist", spoken: "Lying spinal twist", sides: 2, area: "Spine rotation", cue: "Knee across, both shoulders down", clip: "landscape" },
  butterfly: { name: "Butterfly", spoken: "Butterfly", sides: 1, area: "Inner thighs", cue: "Soles together, sit tall, knees drop", clip: "landscape" },
};

export const STRETCH_IDS = Object.keys(STRETCHES);

const item = (stretchId, sec) => ({ stretchId, sec });

export const STRETCH_ROUTINES = [
  {
    id: "quick-reset",
    name: "Quick Reset",
    icon: "⚡",
    tagline: "Head to hamstrings, fast",
    items: [
      item("neck-side-tilt", 20), item("doorway-chest", 20), item("cat-cow", 40),
      item("low-lunge-reach", 30), item("half-kneeling-hamstring", 30), item("downward-dog", 40),
    ],
  },
  {
    id: "morning-mobility",
    name: "Morning Mobility",
    icon: "🌅",
    tagline: "Standing, then floor",
    items: [
      item("neck-side-tilt", 20), item("standing-side-reach", 20), item("doorway-chest", 30), item("cat-cow", 45),
      item("thread-the-needle", 30), item("low-lunge-reach", 45), item("half-kneeling-hamstring", 30), item("downward-dog", 45),
    ],
  },
  {
    id: "flexibility-builder",
    name: "Flexibility Builder",
    icon: "🧘",
    tagline: "Long holds, real range",
    items: [
      item("cat-cow", 45), item("neck-side-tilt", 30), item("doorway-chest", 45), item("thread-the-needle", 45),
      item("low-lunge-reach", 60), item("half-kneeling-hamstring", 60), item("pigeon", 45),
      item("lying-hamstring", 60), item("lying-quad", 45), item("childs-pose", 45),
    ],
  },
];

export const STRETCH_DEFAULT_ROUTINE_ID = "morning-mobility";

export function stretchById(id) {
  return STRETCHES[id] || null;
}

export function stretchRoutineById(id) {
  return STRETCH_ROUTINES.find((routine) => routine.id === id) || null;
}

export function stretchClampSec(sec) {
  const n = Math.round(Number(sec) / STRETCH_TIME_STEP_SEC) * STRETCH_TIME_STEP_SEC;
  if (!Number.isFinite(n)) return STRETCH_MIN_SEC;
  return Math.min(STRETCH_MAX_SEC, Math.max(STRETCH_MIN_SEC, n));
}

// One −/+ tap. Preset times like 0:20 snap onto the 15 s grid (20 → 30 / 15).
export function stretchStepSec(sec, dir) {
  const current = Math.max(STRETCH_MIN_SEC, Math.min(STRETCH_MAX_SEC, Math.round(Number(sec)) || STRETCH_MIN_SEC));
  const next = dir > 0
    ? (Math.floor(current / STRETCH_TIME_STEP_SEC) + 1) * STRETCH_TIME_STEP_SEC
    : (Math.ceil(current / STRETCH_TIME_STEP_SEC) - 1) * STRETCH_TIME_STEP_SEC;
  return Math.min(STRETCH_MAX_SEC, Math.max(STRETCH_MIN_SEC, next));
}

// The routine's items after the user's saved edits (times + swaps). A
// malformed or stale override falls back to the preset.
export function stretchRoutineItems(routine, override) {
  const preset = routine.items.map((entry) => ({ ...entry }));
  const items = override?.items;
  if (!Array.isArray(items) || items.length < 1 || items.length > MAX_ITEMS) return preset;
  const clean = [];
  for (const entry of items) {
    if (!entry || !STRETCHES[entry.stretchId]) return preset;
    const sec = Math.round(Number(entry.sec));
    if (!Number.isFinite(sec) || sec < STRETCH_MIN_SEC || sec > STRETCH_MAX_SEC) return preset;
    clean.push({ stretchId: entry.stretchId, sec });
  }
  return clean;
}

export function stretchItemsCustomized(routine, items) {
  if (items.length !== routine.items.length) return true;
  return items.some((entry, i) => entry.stretchId !== routine.items[i].stretchId || entry.sec !== routine.items[i].sec);
}

export function stretchItemHoldSec(entry) {
  return entry.sec * (STRETCHES[entry.stretchId]?.sides === 2 ? 2 : 1);
}

// Ordered steps for the player.
export function stretchTimeline(items) {
  const steps = [];
  items.forEach((entry, itemIndex) => {
    const twoSided = STRETCHES[entry.stretchId]?.sides === 2;
    steps.push({ kind: "ready", itemIndex, stretchId: entry.stretchId, sec: STRETCH_READY_SEC, side: twoSided ? "first" : null });
    steps.push({ kind: "hold", itemIndex, stretchId: entry.stretchId, sec: entry.sec, side: twoSided ? "first" : null });
    if (twoSided) {
      steps.push({ kind: "switch", itemIndex, stretchId: entry.stretchId, sec: STRETCH_SWITCH_SEC, side: "second" });
      steps.push({ kind: "hold", itemIndex, stretchId: entry.stretchId, sec: entry.sec, side: "second" });
    }
  });
  return steps;
}

export function stretchTotals(items) {
  const timeline = stretchTimeline(items);
  const holdSec = timeline.filter((step) => step.kind === "hold").reduce((sum, step) => sum + step.sec, 0);
  const totalSec = timeline.reduce((sum, step) => sum + step.sec, 0);
  return { holdSec, totalSec, minutes: Math.max(1, Math.round(totalSec / 60)) };
}

// First step index of the item before/after the one `stepIndex` belongs to
// (prev/next buttons). Prev within the first few seconds of an item goes to
// the previous item; later it restarts the current one.
export function stretchItemStartStep(timeline, itemIndex) {
  return timeline.findIndex((step) => step.itemIndex === itemIndex);
}

export function stretchFormatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function stretchTimeLabel(entry) {
  const clock = stretchFormatClock(entry.sec);
  return STRETCHES[entry.stretchId]?.sides === 2 ? `${clock} per side` : clock;
}

// heldByItem: seconds actually held per routine item (index-aligned with items).
export function stretchBuildSession({ routine, items, heldByItem, startedAt, finishedAt }) {
  const done = items
    .map((entry, i) => ({ s: entry.stretchId, t: Math.max(0, Math.round(heldByItem[i] || 0)) }))
    .filter((entry) => entry.t > 0);
  const count = done.reduce((sum, entry) => sum + entry.t, 0);
  const durationSeconds = startedAt && finishedAt
    ? Math.max(0, Math.round((finishedAt.getTime() - startedAt.getTime()) / 1000))
    : count;
  return {
    type: "stretch",
    count,
    stretchRoutineId: routine.id,
    stretchDurationSeconds: durationSeconds,
    stretchItems: done,
  };
}

// For history views: [{ stretchId, sec }] from a saved session.
export function stretchDecodeItems(encoded) {
  if (!Array.isArray(encoded)) return [];
  return encoded
    .filter((entry) => entry && typeof entry.s === "string")
    .map((entry) => ({ stretchId: entry.s, sec: Number(entry.t) || 0 }));
}
