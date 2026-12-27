// Stroke-only mode icons (24px grid, currentColor) for the Explore Modes list
// and the Home mode picker. Keyed by explore-mode id; anything missing falls
// back to that mode's emoji. Previewed in docs/mode-icons-preview.html.
const S = (body) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const DOT = (x, y) => `<circle cx="${x}" cy="${y}" r="1.25" fill="currentColor" stroke="none"/>`;
export const MODE_ICONS = {
  // Pushup: diagonal body, straight arm, floor.
  classic: S('<circle cx="4.5" cy="8.5" r="2"/><path d="M7 10.5 21 15"/><path d="M8.5 11v6.5"/><path d="M3 18h19"/>'),
  countdown: S('<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 2"/><path d="M10 2.5h4"/><path d="M12 2.5V6"/>'),
  cards: S('<rect x="9" y="3" width="11" height="15" rx="2"/><path d="M6.2 6.5 4.1 17.4a2 2 0 0 0 1.6 2.3l7.4 1.4"/>'),
  dice: S('<rect x="3.5" y="3.5" width="17" height="17" rx="3.5"/>' + DOT(8.5, 8.5) + DOT(12, 12) + DOT(15.5, 15.5)),
  // Forearm plank: flat body, bent arm on the floor.
  plank: S('<circle cx="4.5" cy="9.5" r="2"/><path d="M7 11.5l14 4"/><path d="M8.5 12 7.5 18h4.5"/><path d="M3 18h19"/>'),
  squat: S('<circle cx="11" cy="3.8" r="2"/><path d="M11 6.5 9.5 12h6.5l-1 8"/><path d="M10.5 8.5H18"/><path d="M5 20.5h15"/>'),
  // Dead hang: straight arms from the bar, body hanging still.
  deadhang: S('<path d="M2.5 3h19"/><path d="M8.5 3l1.5 8"/><path d="M15.5 3l-1.5 8"/><circle cx="12" cy="7.6" r="1.9"/><path d="M10 11h4"/><path d="M12 10v7"/><path d="m12 17-1.2 4.5"/><path d="m12 17 1.2 4.5"/>'),
  // Grip ring: thick silicone oval.
  gripring: S('<ellipse cx="12" cy="12" rx="7.5" ry="9"/><ellipse cx="12" cy="12" rx="3.2" ry="4.6"/>'),
  // Grip: hand gripper, coil spring on top, two handles.
  grip: S('<circle cx="12" cy="4.5" r="2.2"/><path d="M10.3 6.3 6 20.5h2.8l3-12.8"/><path d="M13.7 6.3l4.3 14.2h-2.8l-3-12.8"/>'),
  pullup: S('<path d="M2.5 3h19"/><path d="M7 3l3 8"/><path d="M17 3l-3 8"/><circle cx="12" cy="8.3" r="2"/><path d="M12 10.5V16"/><path d="m12 16-2 5"/><path d="m12 16 2 5"/>'),
  situp: S('<circle cx="5.5" cy="9.5" r="2"/><path d="M7.3 12 12 17.5 16 11.5l4 6"/><path d="M3 20.5h18"/>'),
  // Holland: windmill.
  holland: S('<path d="M9.5 21 11 11.5h2l1.5 9.5"/><path d="M7 21h10"/><path d="M5.5 3.5 18.5 15"/><path d="M18.5 3.5 5.5 15"/>' + DOT(12, 9.2)),
  chainofpain: S('<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>'),
  ladder: S('<path d="M7 2.5v19"/><path d="M17 2.5v19"/><path d="M7 7h10"/><path d="M7 12h10"/><path d="M7 17h10"/>'),
  // Folded cookie with a fortune slip poking out.
  chase: S('<path d="M3 7.5 5.5 17h13L21 7.5l-5 4.5L12 5l-4 7Z"/><path d="M5.5 20.5h13"/>'),
  poker: S('<path d="M12 3c-2.7 3.6-7.5 5.8-7.5 9.7a3.8 3.8 0 0 0 6.6 2.5"/><path d="M12 3c2.7 3.6 7.5 5.8 7.5 9.7a3.8 3.8 0 0 1-6.6 2.5"/><path d="m12 13.5-1.8 7.5h3.6Z"/>'),
  wheel: S('<circle cx="12" cy="13" r="8.5"/><circle cx="12" cy="13" r="1.8"/><path d="M12 4.5v6.7"/><path d="M12 14.8v6.7"/><path d="M3.5 13h6.7"/><path d="M13.8 13h6.7"/><path d="m10 1.5 2 3 2-3Z"/>'),
  sharpshooter: S('<circle cx="12" cy="12" r="8"/><path d="M12 2v5"/><path d="M12 17v5"/><path d="M2 12h5"/><path d="M17 12h5"/>' + DOT(12, 12)),
  pyramid: S('<path d="M12 3 22 20H2Z"/><path d="M5.5 14h13"/><path d="M8.5 9h7"/>'),
  pulse: S('<path d="M2 12h4l2.5-6 4 13 3-9 1.5 2H22"/>'),
  // Rooster: comb, beak, wattle, round body, sweeping tail, legs.
  cock: S('<path d="M8 4.8c-.2-1.3 1.2-2 2-1 .5-1 2.1-.7 2 .6"/><path d="M8.2 9.6V7a2.2 2.2 0 0 1 4.4 0v3.5c2 .9 4 .6 5.6-1.4"/><path d="M8.2 6.6 6 7.6l2.2 1"/><path d="M8.2 9.6c-.8 3.4.5 6.9 4.3 7.6 4 .7 7.6-2.4 7.3-7.7-.1-1.6-.6-3-1.4-4.2"/><path d="M18.4 5.3c-1.2 1.6-2.7 2.5-4.4 2.8"/><path d="m11.5 17.2-.8 3.8"/><path d="m14.5 17.2.6 3.8"/>'),
  zen: S('<path d="M12 20c-2.4-2-3.5-4.8-3.5-7.8S9.8 6.2 12 4c2.2 2.2 3.5 5.2 3.5 8.2S14.4 18 12 20Z"/><path d="M12 20c-3.8 0-7.3-2.3-8.7-6.3 2.6-.6 4.8-.1 6.3 1.2"/><path d="M12 20c3.8 0 7.3-2.3 8.7-6.3-2.6-.6-4.8-.1-6.3 1.2"/>'),
  // Horse: chess-knight silhouette.
  horse: S('<path d="M7 21h11"/><path d="M8.5 21c0-3.5 1-5.8 3.3-7.8-1.8.2-3.5.9-4.7 2.1L5 13.4c.7-3.5 2.9-6.6 6-8.4l.8-2 1.5 2c3.5 1.4 5.2 5 5.2 9.2V21"/>' + DOT(11.5, 8.3)),
  // Tug of war: rope pulled both ways with a centre flag.
  tow: S('<path d="M2.5 12h19"/><path d="m5.5 9-3 3 3 3"/><path d="m18.5 9 3 3-3 3"/><path d="M12 12v6.5"/><path d="M12 12.5h3.5L14.5 14l1 1.5H12"/>'),
  "kb-five-alive": S('<path d="M18 11V6a1.5 1.5 0 0 0-3 0"/><path d="M15 10V4.5a1.5 1.5 0 0 0-3 0V10"/><path d="M12 10V5.5a1.5 1.5 0 0 0-3 0V12"/><path d="M9 12V8.5a1.5 1.5 0 0 0-3 0V14a7 7 0 0 0 7 7h.5a6.5 6.5 0 0 0 4.5-1.8c1-1 1.6-2.4 2-3.7l1.3-4.2a1.5 1.5 0 0 0-2.8-1L18 13"/>'),
  "kb-throne-room": S('<path d="M7 11V4a1.5 1.5 0 0 1 1.5-1.5h7A1.5 1.5 0 0 1 17 4v7"/><path d="M5 11h14v4H5Z"/><path d="M6.5 15v6"/><path d="M17.5 15v6"/><path d="M5 11V9"/><path d="M19 11V9"/>'),
  // Iron Grip: clenched fist, knuckles up.
  "kb-iron-grip": S('<path d="M7 11V8.5a1.5 1.5 0 0 1 3 0V10"/><path d="M10 10V7.5a1.5 1.5 0 0 1 3 0V10"/><path d="M13 10V8a1.5 1.5 0 0 1 3 0v2"/><path d="M16 10.5V9.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1.5A5.5 5.5 0 0 1 6 15.5V13a2 2 0 0 1 2-2h3.5a1.5 1.5 0 0 1 0 3H9.5"/>'),
  // Windmill: four blades on a hub atop a tapered tower.
  "kb-windmill": S('<circle cx="12" cy="9" r="1.2"/><path d="M11.2 8.2 7.5 3.5l2.5-1 2 5.4"/><path d="M12.8 8.2l4.7-3.7 1 2.5-5.4 2"/><path d="M12.8 9.8l3.7 4.7-2.5 1-2-5.4"/><path d="M11.2 9.8l-4.7 3.7-1-2.5 5.4-2"/><path d="m10.6 21 .9-10.8"/><path d="m13.4 21-.9-10.8"/><path d="M8.5 21h7"/>'),
  // Gun Show: flexed arm, biceps up.
  "kb-gun-show": S('<path d="M4 19c4.5 2 11 2 14.5-1 2.5-2.200 2.500-6-.200-7.500-2-1.100-4.200-.500-5.500 1l-1.300-5.500 1.500-.800c.700-1.300 0-2.700-1.500-2.700H9C6.500 5 4 9.500 4 14Z"/><path d="M9.500 14c1-1.800 2.200-2.500 3.300-2.500"/>'),
  "kb-core-ten": S('<path d="M8.5 9.5V8a3.5 3.5 0 0 1 7 0v1.5"/><path d="M7.5 9.5h9c1.6 1.4 2.5 3.5 2.5 5.7 0 2.3-1 4.3-2.6 5.8H7.6C6 19.5 5 17.5 5 15.2c0-2.2.9-4.3 2.5-5.7Z"/><path d="M10 13v5"/><circle cx="13.6" cy="15.5" r="1.6"/>'),
  // Stretches routines (docs/stretch-mode-plan.md).
  "st-quick-reset": S('<path d="M13 2 4 14h8l-1 8 9-12h-8l1-8Z"/>'),
  "st-morning-mobility": S('<path d="M3.5 18h17"/><path d="M7 18a5 5 0 0 1 10 0"/><path d="M12 6.5v3"/><path d="m5.8 9.8 2 2"/><path d="m18.2 9.8-2 2"/><path d="M7.5 21.5h9"/>'),
  "st-flexibility-builder": S('<circle cx="12" cy="4.8" r="2"/><path d="M12 7.8v6"/><path d="M12 10 7.5 13"/><path d="m12 10 4.5 3"/><path d="M4 19c2.5-3 5.5-4 8-4s5.5 1 8 4"/><path d="M3.5 19h17"/>'),
};

export function modeIconSvg(id) {
  return MODE_ICONS[id] || "";
}

// Home Type selector icons — the single-exercise types reuse their mode's
// drawing; Circuits gets a loop and Kettlebell a plain bell.
const TYPE_ICONS = {
  pushups: MODE_ICONS.classic,
  squats: MODE_ICONS.squat,
  pullups: MODE_ICONS.pullup,
  deadhang: MODE_ICONS.deadhang,
  grip: MODE_ICONS.grip,
  situps: MODE_ICONS.situp,
  planks: MODE_ICONS.plank,
  circuits: S('<path d="M20 11a8 8 0 0 0-14.9-4"/><path d="M4 3.5V7.5h4"/><path d="M4 13a8 8 0 0 0 14.9 4"/><path d="M20 20.5v-4h-4"/>'),
  kettlebell: S('<path d="M8.5 9.5V8a3.5 3.5 0 0 1 7 0v1.5"/><path d="M7.5 9.5h9c1.6 1.4 2.5 3.5 2.5 5.7 0 2.3-1 4.3-2.6 5.8H7.6C6 19.5 5 17.5 5 15.2c0-2.2.9-4.3 2.5-5.7Z"/>'),
  // Standing side reach.
  stretches: S('<circle cx="13.5" cy="4.5" r="2"/><path d="M12 7.5q-2.5 3.5-1.5 7"/><path d="M12.3 8.3 19 4"/><path d="M11.4 9.6 8 13"/><path d="M10.5 14.5 8 21"/><path d="m10.5 14.5 3 6.5"/>'),
};

export function typeIconSvg(id) {
  return TYPE_ICONS[id] || "";
}

// Clay icons (assets/type-icons/<id>-<theme>.png), used wherever a workout
// type is shown. Both themes are in the markup; CSS shows the one matching
// data-theme. Circuit activities (holland, chainofpain) share the Circuits
// icon; anything unknown falls back to the stroke drawing.
const CLAY_TYPE_IDS = new Set(["pushups", "squats", "pullups", "deadhang", "grip", "situps", "planks", "circuits", "kettlebell", "stretches"]);
// dips borrows the pull-up figure until its own clay icon is delivered.
const CLAY_ALIASES = { holland: "circuits", chainofpain: "circuits", dips: "pullups" };
// Figures setting (Settings → Appearance): "female" swaps every clay icon for
// its female counterpart in assets/<folder>/female/ (same filenames).
let iconFigures = "male";
export function setIconFigures(figures) {
  iconFigures = figures === "female" ? "female" : "male";
}
export function figureIconSrc(src) {
  const male = src.replace("/female/", "/");
  return iconFigures === "female" ? male.replace(/^(assets\/(?:type|mode)-icons)\//, "$1/female/") : male;
}
const clayHTML = (src) => {
  const img = (theme) => `<img class="type-clay-${theme}" src="${figureIconSrc(src(theme))}" alt="" decoding="async">`;
  return `<span class="type-clay">${img("dark")}${img("light")}</span>`;
};
export function typeIconHTML(id) {
  const clayId = CLAY_ALIASES[id] || id;
  if (!CLAY_TYPE_IDS.has(clayId)) return typeIconSvg(id);
  return clayHTML((theme) => `assets/type-icons/${clayId}-${theme}.png`);
}

// Clay mode icons (assets/mode-icons/<id>-<theme>.webp). Single-exercise
// modes show their workout type's clay icon; anything else unknown returns
// "" so callers keep their emoji fallback.
const CLAY_MODE_IDS = new Set([
  "classic", "countdown", "cards", "dice", "ladder", "chase", "poker", "wheel", "sharpshooter", "pyramid", "pulse", "cock", "zen", "horse", "tow",
  "gripring", "holland", "chainofpain",
  "kb-five-alive", "kb-throne-room", "kb-core-ten", "kb-iron-grip", "kb-windmill", "kb-gun-show",
  "st-quick-reset", "st-morning-mobility", "st-flexibility-builder",
]);
const MODE_TYPE_ICON = { plank: "planks", squat: "squats", pullup: "pullups", dip: "dips", deadhang: "deadhang", situp: "situps", grip: "grip" };
export function modeIconHTML(id) {
  if (CLAY_MODE_IDS.has(id)) return clayHTML((theme) => `assets/mode-icons/${id}-${theme}.webp`);
  if (MODE_TYPE_ICON[id]) return typeIconHTML(MODE_TYPE_ICON[id]);
  return "";
}

const CLAY_MODIFIER_IDS = new Set([
  "standard", "wide", "close", "diamond", "staggered", "archer", "incline", "decline", "random",
  "plank-standard", "plank-high", "plank-side", "plank-rkc", "plank-longlever", "plank-taps",
  "crunch-standard", "crunch-crossbody", "crunch-pause", "crunch-weighted",
  "pullup-overhand", "pullup-chinup", "pullup-neutral", "pullup-lsit", "pullup-weighted",
  "squat-standard", "squat-sumo", "squat-narrow", "squat-pause", "squat-jump",
  "deadhang-passive", "deadhang-active", "deadhang-mixed", "deadhang-towel",
]);
// Trophy "feats" / Challenges stat icons, keyed by the trophy icon's stat id.
const CLAY_TROPHY_STATS = new Set(["award", "flame", "hash", "layers", "pin", "target"]);
export function trophyStatIconHTML(id) {
  return CLAY_TROPHY_STATS.has(id) ? clayHTML((theme) => `assets/mode-icons/stat-${id}-${theme}.webp`) : "";
}

export function modifierIconHTML(id) {
  return CLAY_MODIFIER_IDS.has(id) ? clayHTML((theme) => `assets/mode-icons/mod-${id}-${theme}.webp`) : "";
}

// Stroke-only modifier icons (same grid/weight as the mode icons), keyed by
// modifier id from screens/modifiers.js. Used in the modifier picker, the
// Home Modifier selector and the in-session cue; badges/share text keep the
// emoji. Anything missing falls back to the modifier's emoji.
const FLOOR = '<path d="M3 20h18"/>';
const PAUSE = S('<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>');
const DUMBBELL = S('<path d="M2 12h2"/><path d="M20 12h2"/><path d="M8 12h8"/><rect x="4" y="7" width="4" height="10" rx="1"/><rect x="16" y="7" width="4" height="10" rx="1"/>');
const FLAME = S('<path d="M12 10.9c2.3-3.3.2-7.8-1-8.9 0 3.4-2.2 5.3-3.7 6.7C5.9 10.1 5 12.3 5 14.3 5 18 8.1 21 12 21s7-3 7-6.7c0-1.7-1.2-4.4-2.3-5.6-2.1 3.4-3.3 3.4-4.7 2.2"/>');
const SHUFFLE = S('<path d="m18 14 4 4-4 4"/><path d="m18 2 4 4-4 4"/><path d="M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.7-1.1 2-1.7 3.3-1.7H22"/><path d="M2 6h1.9c1.5 0 2.9.9 3.6 2.2"/><path d="M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8"/>');
const MODIFIER_ICONS = {
  // Pushup grips, drawn as shoulders + arms down to the floor.
  standard: S('<path d="M6 7h12"/><path d="M8 7v13"/><path d="M16 7v13"/>' + FLOOR),
  wide: S('<path d="M8.5 7h7"/><path d="M8.5 7 4.5 20"/><path d="m15.5 7 4 13"/>' + FLOOR),
  close: S('<path d="M5 7h14"/><path d="m5 7 5 13"/><path d="m19 7-5 13"/>' + FLOOR),
  diamond: S('<path d="M12 3.5 19.5 12 12 20.5 4.5 12Z"/>'),
  staggered: S('<path d="m3 8 4-4 4 4"/><path d="M7 4v16"/><path d="m21 16-4 4-4-4"/><path d="M17 20V4"/>'),
  archer: S('<path d="M6 3c5.5 4 5.5 14 0 18"/><path d="M6 3v18"/><path d="M3 12h18"/><path d="m18 9 3 3-3 3"/>'),
  incline: S('<path d="M7 17 17 7"/><path d="M8 7h9v9"/>'),
  decline: S('<path d="m7 7 10 10"/><path d="M17 8v9H8"/>'),
  random: MODE_ICONS.dice,
  // Plank variations.
  "plank-standard": MODE_ICONS.plank,
  "plank-high": MODE_ICONS.classic,
  "plank-side": S('<circle cx="18" cy="5" r="2"/><path d="M16.5 7.5 4 19.5"/><path d="M14.5 9.5V20"/>' + FLOOR),
  "plank-rkc": FLAME,
  "plank-longlever": S('<path d="M3 12h18"/><path d="m6 8-4 4 4 4"/><path d="m18 8 4 4-4 4"/>'),
  "plank-taps": MODE_ICONS["kb-five-alive"],
  // Crunch variations.
  "crunch-standard": MODE_ICONS.situp,
  "crunch-crossbody": S('<path d="M6 6 18 18"/><path d="M18 6 6 18"/>'),
  "crunch-pause": PAUSE,
  "crunch-weighted": DUMBBELL,
  // Pull-up grips: bar with hands over (overhand), cupped under (chin-up),
  // or on parallel handles (neutral).
  "pullup-overhand": S('<path d="M2 11h20"/><path d="M5.5 11V7.5a2 2 0 0 1 4 0V11"/><path d="M14.5 11V7.5a2 2 0 0 1 4 0V11"/>'),
  "pullup-chinup": S('<path d="M2 8h20"/><path d="M5.5 8v3.5a2 2 0 0 0 4 0V8"/><path d="M14.5 8v3.5a2 2 0 0 0 4 0V8"/>'),
  "pullup-neutral": S('<path d="M3 5h18"/><path d="M8 5v12"/><path d="M16 5v12"/>'),
  "pullup-lsit": S('<path d="M2.5 3h19"/><circle cx="8" cy="7.5" r="2"/><path d="M8 10v7h11"/><path d="m8 3 0 2.5"/>'),
  "pullup-weighted": DUMBBELL,
  // Squat stances and tempos.
  "squat-standard": MODE_ICONS.squat,
  "squat-sumo": S('<circle cx="12" cy="4" r="2"/><path d="M12 6.5V12"/><path d="m12 12-6 3-1.5 5"/><path d="m12 12 6 3 1.5 5"/>'),
  "squat-narrow": S('<circle cx="12" cy="4" r="2"/><path d="M12 6.5V12"/><path d="m12 12-2.5 3.5 1.5 4.5"/><path d="m12 12 2.5 3.5-1.5 4.5"/>'),
  "squat-pause": PAUSE,
  "squat-jump": S('<path d="M12 3v13"/><path d="m7 8 5-5 5 5"/>' + FLOOR),
  // Dead hang styles.
  "deadhang-passive": MODE_ICONS.deadhang,
  "deadhang-active": S('<path d="M13 2 4 14h8l-1 8 9-12h-8l1-8Z"/>'),
  "deadhang-mixed": SHUFFLE,
  "deadhang-towel": S('<path d="M2.5 4h19"/><path d="M9 4v13a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2V4"/><path d="M9 9.5h6"/>'),
};

export function modifierIconSvg(id) {
  return MODIFIER_ICONS[id] || "";
}
