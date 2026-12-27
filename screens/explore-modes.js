import { KETTLEBELL_WORKOUTS } from "../modes/kettlebell-workouts.js";
import { STRETCH_ROUTINES, stretchTotals } from "../modes/stretch-routines.js";

export const EXPLORE_MODES = [
  { id: "classic", icon: "💪", title: "Classic", tagline: "Straight sets, no gimmicks", live: true },
  { id: "countdown", icon: "⏱️", title: "Countdown", tagline: "Beat your own personal best", live: true },
  { id: "cards", icon: "🃏", title: "Cards", tagline: "Flip a card, match the move", live: true },
  { id: "dice", icon: "🎲", title: "Dice roll", tagline: "Hit the number before next roll", live: true },
  { id: "plank", icon: "🪵", title: "Plank", tagline: "Hold your ground, beat your own time", live: true },
  { id: "squat", icon: "🦵", title: "Squat", tagline: "Camera-counted squats, own your reps", live: true },
  { id: "pullup", icon: "💪", title: "Pull-ups", tagline: "Camera-counted pull-ups, own your reps", live: true },
  { id: "dip", icon: "🤸", title: "Dips", tagline: "Camera-counted dips on parallel bars", live: true },
  { id: "deadhang", icon: "🙌", title: "Dead hang", tagline: "Hang on, beat your own time", live: true },
  { id: "grip", icon: "✊", title: "Spring", tagline: "Metal hand gripper squeezes", live: true },
  { id: "gripring", icon: "⭕", title: "Ring", tagline: "Silicone ring squeezes", live: true },
  { id: "situp", icon: "🙇", title: "Crunch", tagline: "Camera-counted crunches, own your reps", live: true },
  { id: "holland", icon: "🇳🇱", title: "Holland Mode", tagline: "Pull-ups, pushups, squats — nonstop", live: true },
  { id: "chainofpain", icon: "⛓️", title: "Chain of Pain", tagline: "Squats, pushups, planks — nonstop", live: true },
  { id: "ladder", icon: "🪜", title: "Ladder", tagline: "Climb the ladder, cash out anytime", live: true },
  { id: "chase", icon: "👑", title: "Chase the leader", tagline: "Pass the first leader you can catch", live: true },
  { id: "poker", icon: "♠️", title: "Poker hands", tagline: "Clear seven cards, play your best five", live: true },
  { id: "wheel", icon: "🎯", title: "Wheel of pain", tagline: "Spin every set for your next number", live: true },
  { id: "sharpshooter", icon: "🏹", title: "Sharpshooter", tagline: "Destroy targets, one shot at a time", live: true },
  { id: "pyramid", icon: "🔺", title: "Pyramid", tagline: "Descend the base, conquer the apex", live: true },
  { id: "pulse", icon: "❤️‍🔥", title: "Pulse", tagline: "Hold your pace, not your reps", live: true },
  { id: "cock", icon: "🐓", title: "Cock Mode", tagline: "Outpace the cock before it wins", live: true },
  { id: "zen", icon: "🧘", title: "Zen Mode", tagline: "No counters, no noise — just push", live: true },
  { id: "horse", icon: "🐴", title: "Horse", tagline: "Beat the last set or take a letter", live: true },
  { id: "tow", icon: "🪢", title: "Tug of war", tagline: "Two teams race to the target, together", live: true },
  // One card per preset kettlebell workout, in their own "Kettlebell" section
  // (see docs/kettlebell-mode-plan.md). Ids are "kb-<workout id>".
  ...KETTLEBELL_WORKOUTS.map((workout) => ({ id: `kb-${workout.id}`, icon: workout.icon, title: workout.name, tagline: workout.tagline, live: true, kettlebellWorkoutId: workout.id })),
  // One card per Stretches routine (docs/stretch-mode-plan.md). Ids are "st-<routine id>".
  ...STRETCH_ROUTINES.map((routine) => ({ id: `st-${routine.id}`, icon: routine.icon, title: routine.name, tagline: `~${stretchTotals(routine.items).minutes} min · ${routine.tagline}`, live: true, stretchRoutineId: routine.id })),
];

export function usageByMode(sessions) {
  const counts = new Map();
  for (const session of sessions) {
    const id = session.type === "plank" ? "plank" : session.type === "deadhang" ? "deadhang" : session.type === "grip" ? (session.gripTrainer === "ring" ? "gripring" : "grip") : session.type === "pullup" ? "pullup" : session.type === "dip" ? "dip" : session.type === "squat" ? "squat" : session.type === "situp" ? "situp" : session.type === "holland" ? "holland" : session.type === "chainofpain" ? "chainofpain" : session.type === "kettlebell" ? `kb-${session.kettlebellWorkoutId}` : session.type === "stretch" ? `st-${session.stretchRoutineId}` : (session.mode || "classic");
    if (id) counts.set(id, (counts.get(id) || 0) + 1);
  }
  return counts;
}

// Plank, Pull-ups, Squat, and Situp are separate activities, not pushup modes —
// they get their own "Other exercises" bucket below the "Pushups" bucket.
const OTHER_EXERCISE_IDS = new Set(["plank", "deadhang", "grip", "gripring", "pullup", "dip", "squat", "situp", "holland", "chainofpain"]);

function orderBucket(bucket) {
  const playable = bucket.filter((item) => item.playable).sort((a, b) => {
    if (a.mode.id === "chase") return -1;
    if (b.mode.id === "chase") return 1;
    return b.usage - a.usage || a.index - b.index;
  });
  const locked = bucket.filter((item) => item.mode.live && !item.playable).sort((a, b) => a.index - b.index);
  const roadmap = bucket.filter((item) => !item.mode.live).sort((a, b) => a.index - b.index);
  return [...playable, ...locked, ...roadmap];
}

export function exploreModesModel({ sessions, hasPR, refresh, chasePrepared, chaseLeaderLabel, pulseUnlock, cockUnlock }) {
  const usage = usageByMode(sessions);
  const decorated = EXPLORE_MODES.map((mode, index) => {
    const lockedForPR = (mode.id === "countdown" || mode.id === "wheel") && !hasPR;
    const checkingChase = mode.id === "chase" && refresh;
    const lockedForChase = mode.id === "chase" && chasePrepared && !chasePrepared.eligible;
    // Pulse needs a real pace history to draw a band from — locked (not
    // hidden) until the boy has logged enough valid Classic sessions, shown
    // as a visible progress count rather than a plain "coming soon" (see
    // docs/pulse-mode-plan.md's Locked-state UI decision).
    const lockedForPulse = mode.id === "pulse" && pulseUnlock && !pulseUnlock.unlocked;
    // Cock Mode's bot pace is drawn from the same history median as Pulse's
    // band, so it uses the identical unlock gate (see docs/cock-mode-plan.md).
    const lockedForCock = mode.id === "cock" && cockUnlock && !cockUnlock.unlocked;
    const playable = mode.live && !lockedForPR && !lockedForChase && !checkingChase && !lockedForPulse && !lockedForCock;
    let tagline = mode.tagline;
    if (mode.id === "chase" && chasePrepared?.first) {
      const first = chasePrepared.first;
      tagline = `${first.pointsNeeded} point${first.pointsNeeded === 1 ? "" : "s"} to pass ${chaseLeaderLabel(first)} on ${first.label.toLowerCase()}${chasePrepared.offline ? " · offline target" : ""}`;
    }
    const status = checkingChase ? "Checking…"
      : lockedForChase ? "You’re leading every board"
      : lockedForPR ? "Log a session first"
      : lockedForPulse ? `${pulseUnlock.validCount}/${pulseUnlock.needed} Classic sessions logged`
      : lockedForCock ? `${cockUnlock.validCount}/${cockUnlock.needed} Classic sessions logged`
      : "Coming soon";
    const section = mode.kettlebellWorkoutId ? "kettlebell" : mode.stretchRoutineId ? "stretch" : OTHER_EXERCISE_IDS.has(mode.id) ? "other" : "pushups";
    return { mode, index, playable, tagline, status, section, usage: usage.get(mode.id) || 0 };
  });
  const pushups = orderBucket(decorated.filter((item) => item.section === "pushups"));
  const other = orderBucket(decorated.filter((item) => item.section === "other"));
  // Kettlebell keeps its preset order (no usage re-sorting) so the list reads
  // the same every visit.
  const kettlebell = decorated.filter((item) => item.section === "kettlebell");
  const stretch = decorated.filter((item) => item.section === "stretch");
  return [...pushups, ...other, ...kettlebell, ...stretch];
}

// ------------------- Home Type → Mode → Modifier -------------------
// Home picks a Type first, then a Mode within it. Pushups is the only type
// with real mode choice; single-exercise types have exactly one mode, and
// Circuits/Kettlebell narrow to their circuit or preset.
export const WORKOUT_TYPES = [
  { id: "pushups", title: "Pushups", tagline: "Classic sets plus every pushup game", defaultMode: "classic" },
  { id: "squats", title: "Squats", tagline: "Camera-counted squats", defaultMode: "squat" },
  { id: "pullups", title: "Pull-ups", tagline: "Camera-counted pull-ups", defaultMode: "pullup" },
  { id: "dips", title: "Dips", tagline: "Camera-counted dips on parallel bars", defaultMode: "dip" },
  { id: "deadhang", title: "Dead hang", tagline: "Hang on, beat your time", defaultMode: "deadhang" },
  { id: "grip", title: "Grip", tagline: "Spring gripper or ring squeezes", defaultMode: "grip" },
  { id: "situps", title: "Crunches", tagline: "Camera-counted crunches", defaultMode: "situp" },
  { id: "planks", title: "Planks", tagline: "Hold your ground, beat your time", defaultMode: "plank" },
  { id: "circuits", title: "Circuits", tagline: "Holland Mode, Chain of Pain", defaultMode: "holland" },
  { id: "kettlebell", title: "Kettlebell", tagline: "Five Alive, Throne Room, Core Ten, Iron Grip, Windmill, Gun Show", defaultMode: "kb-five-alive" },
  { id: "stretches", title: "Stretches", tagline: "Quick Reset, Morning Mobility, Flexibility Builder", defaultMode: "st-morning-mobility" },
];

const TYPE_BY_SINGLE_MODE = { squat: "squats", pullup: "pullups", dip: "dips", deadhang: "deadhang", grip: "grip", gripring: "grip", situp: "situps", plank: "planks", holland: "circuits", chainofpain: "circuits" };

export function workoutTypeForMode(modeId) {
  if (!modeId) return "pushups";
  if (modeId.startsWith("kb-")) return "kettlebell";
  if (modeId.startsWith("st-")) return "stretches";
  return TYPE_BY_SINGLE_MODE[modeId] || "pushups";
}

export function workoutTypeById(id) {
  return WORKOUT_TYPES.find((type) => type.id === id) || WORKOUT_TYPES[0];
}

// Pushup modes that run on Home itself — Let's go starts the camera. Every
// other mode (and every non-pushup type) opens its own screen instead.
export const HOME_START_MODES = new Set(["classic", "countdown", "cards", "dice", "poker", "wheel", "ladder", "chase", "sharpshooter", "zen"]);

export const PUSHUP_MODE_SECTIONS = [
  { id: "solo", label: "Solo", modes: ["classic", "countdown", "zen"] },
  { id: "chance", label: "Games of chance", modes: ["cards", "dice", "poker", "wheel"] },
  { id: "progressions", label: "Progressions", modes: ["ladder", "pyramid", "sharpshooter"] },
  { id: "pace", label: "Pace", modes: ["pulse", "cock"] },
  { id: "rivals", label: "Rivals", modes: ["chase", "horse", "tow"] },
];

// Mode picker list for one type: same decorated items as exploreModesModel
// (locks, taglines, usage ordering), filtered to the type and — for
// Pushups — regrouped into PUSHUP_MODE_SECTIONS. Each item gets `sectionLabel`.
export function modePickerModel(type, args) {
  const items = exploreModesModel(args).filter((item) => workoutTypeForMode(item.mode.id) === type);
  if (type !== "pushups") {
    const label = workoutTypeById(type).title;
    return items.map((item) => ({ ...item, sectionLabel: label }));
  }
  return PUSHUP_MODE_SECTIONS.flatMap((section) => orderBucket(items.filter((item) => section.modes.includes(item.mode.id)))
    .map((item) => ({ ...item, sectionLabel: section.label })));
}

// "Most used" flip of the mode picker: modes you've played, by your own
// session count (desc, ties keep catalog order), then everything you haven't
// played in its usual order. Each item gets `count` for the row.
export function mostUsedOrder(items, counts) {
  const decorated = items.map((item, i) => ({ ...item, count: counts.get(item.mode.id) || 0, i }));
  const used = decorated.filter((item) => item.count > 0).sort((a, b) => b.count - a.count || a.i - b.i)
    .map(({ i, ...item }) => ({ ...item, sectionLabel: "Most used" }));
  const unused = decorated.filter((item) => item.count === 0)
    .map(({ i, ...item }) => ({ ...item, sectionLabel: used.length ? "Not played yet" : "No sessions yet" }));
  return [...used, ...unused];
}
