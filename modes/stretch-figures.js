// Stretches mode — code-drawn demo figures (phase 1 of the animations, see
// docs/stretch-mode-plan.md; phase 2 swaps in video clips per stretch).
//
// Each stretch is a set of keyframe poses on a 120×100 stage (floor at
// y = 92). Side views face right. A pose names joints; the renderer draws a
// filled body and animates between keyframes with SMIL, so the "breathing"
// loop needs no JS timers. Colours come from CSS (.sf-* classes).
//
// Joints: head, neck (also the shoulder unless sN/sF given), mid (spine
// curve control), hip (also the hip joint unless hN/hF given), elbows eN/eF,
// hands wN/wF, knees kN/kF, feet fN/fF. N = near limb (solid), F = far limb
// (faded). Optional: post (a door frame at x).

const P = (head, neck, mid, hip, limbs, extra = {}) => ({ head, neck, mid, hip, ...limbs, ...extra });

const STANDING_LEGS = { kN: [55, 73], fN: [55, 92], kF: [65, 73], fF: [65, 92], hN: [55, 54], hF: [65, 54] };

const POSES = {
  "neck-side-tilt": {
    toes: { N: [-2.6, 0.6], F: [2.6, 0.6] },
    view: "front",
    frames: [
      P([53, 17.5], [59, 25], [60, 40], [60, 54], { sN: [50, 27], eN: [47, 41], wN: [46, 55], sF: [70, 27.5], eF: [72, 41], wF: [73, 55], ...STANDING_LEGS }),
      P([52, 18.5], [59, 25], [60, 40], [60, 54], { sN: [50, 27], eN: [47, 41], wN: [46, 55], sF: [70, 28.5], eF: [72, 42], wF: [73, 56], ...STANDING_LEGS }),
    ],
  },
  "standing-side-reach": {
    toes: { N: [-2.6, 0.6], F: [2.6, 0.6] },
    view: "front",
    frames: [
      P([69, 18], [66, 27], [62, 40], [60, 54], { sN: [58, 25], eN: [63, 11], wN: [78, 7], sF: [73, 30], eF: [80, 41], wF: [67, 51], ...STANDING_LEGS }),
      P([72, 19.5], [68, 28], [63, 40], [60, 54], { sN: [59, 25.5], eN: [65, 11.5], wN: [82, 9], sF: [75, 31.5], eF: [81, 42], wF: [67, 51], ...STANDING_LEGS }),
    ],
  },
  "doorway-chest": {
    toes: { N: [-2.6, 0.6], F: [2.6, 0.6] },
    view: "front",
    post: 35,
    frames: [
      P([62, 15], [61, 25], [61.5, 40], [61, 54], { sN: [51, 27], eN: [38, 27], wN: [38, 12], sF: [71, 27], eF: [73, 41], wF: [73, 54], kN: [56, 73], fN: [55, 92], kF: [66, 73], fF: [67, 92], hN: [56, 54], hF: [66, 54] }),
      P([64, 15.5], [63, 25.5], [62.5, 40], [61.5, 54], { sN: [53, 27.5], eN: [38, 27], wN: [38, 12], sF: [73, 27], eF: [75, 41], wF: [75, 54], kN: [56, 73], fN: [55, 92], kF: [66, 73], fF: [67, 92], hN: [56, 54], hF: [66, 54] }),
    ],
  },
  "cat-cow": {
    toes: { N: [-3.5, 0], F: [-3.5, 0] },
    view: "side",
    dur: 7,
    frames: [
      // neutral → cow → neutral → cat → neutral
      P([89, 53], [80, 58], [62, 58], [45, 58], { eN: [80, 75], wN: [80, 92], eF: [77, 75], wF: [77, 92], kN: [45, 92], fN: [23, 92], kF: [42, 92], fF: [20, 92] }),
      P([89, 47], [80, 57], [62, 72], [45, 56], { eN: [80, 75], wN: [80, 92], eF: [77, 75], wF: [77, 92], kN: [45, 92], fN: [23, 92], kF: [42, 92], fF: [20, 92] }),
      P([89, 53], [80, 58], [62, 58], [45, 58], { eN: [80, 75], wN: [80, 92], eF: [77, 75], wF: [77, 92], kN: [45, 92], fN: [23, 92], kF: [42, 92], fF: [20, 92] }),
      P([85, 65], [80, 60], [62, 40], [45, 60], { eN: [80, 76], wN: [80, 92], eF: [77, 76], wF: [77, 92], kN: [45, 92], fN: [23, 92], kF: [42, 92], fF: [20, 92] }),
      P([89, 53], [80, 58], [62, 58], [45, 58], { eN: [80, 75], wN: [80, 92], eF: [77, 75], wF: [77, 92], kN: [45, 92], fN: [23, 92], kF: [42, 92], fF: [20, 92] }),
    ],
  },
  "thread-the-needle": {
    toes: { N: [-3.5, 0], F: [-3.5, 0] },
    view: "side",
    frames: [
      P([83, 85], [73, 83], [58, 68], [42, 58], { eN: [64, 89], wN: [50, 90], eF: [82, 70], wF: [86, 92], kN: [42, 92], fN: [20, 92], kF: [39, 92], fF: [17, 92] }),
      P([84, 85.5], [74, 84], [58, 70], [42, 59], { eN: [64, 89.5], wN: [48, 90], eF: [83, 71], wF: [86, 92], kN: [42, 92], fN: [20, 92], kF: [39, 92], fF: [17, 92] }),
    ],
  },
  "low-lunge-reach": {
    toes: { N: [-3.5, 0], F: [5, 0] },
    view: "side",
    frames: [
      P([54, 21], [53, 31], [52.5, 46], [52, 61], { eN: [54, 17], wN: [55, 3], eF: [56, 17], wF: [58, 4], kN: [38, 90], fN: [18, 91], kF: [73, 70], fF: [74, 92] }),
      P([57, 22], [56, 32], [55.5, 47], [55.5, 63], { eN: [57, 18], wN: [58, 4], eF: [59, 18], wF: [61, 5], kN: [38, 90], fN: [18, 91], kF: [73, 70], fF: [74, 92] }),
    ],
  },
  "half-kneeling-hamstring": {
    toes: { N: [0.5, -5], F: [-3.5, 0] },
    view: "side",
    frames: [
      P([78, 39], [70, 44], [57, 52], [44, 61], { eN: [72, 65], wN: [74, 88], eF: [75, 65], wF: [77, 88], kF: [44, 90], fF: [24, 91], kN: [65, 76], fN: [86, 90] }),
      P([80, 43], [72, 47], [58, 54], [44, 61], { eN: [73, 67], wN: [75, 89], eF: [76, 67], wF: [78, 89], kF: [44, 90], fF: [24, 91], kN: [65, 76], fN: [86, 90] }),
    ],
  },
  "downward-dog": {
    toes: { N: [5, 1.2], F: [5, 1.2] },
    view: "side",
    frames: [
      P([78, 71], [73, 63], [64, 52], [55, 39], { eN: [80, 77], wN: [87, 92], eF: [83, 77], wF: [90, 92], kN: [43, 65], fN: [32, 90], kF: [41, 65], fF: [30, 90] }),
      P([78, 72], [73, 64], [64, 53], [54, 41], { eN: [80, 78], wN: [87, 92], eF: [83, 78], wF: [90, 92], kN: [42, 66], fN: [31, 92], kF: [40, 66], fF: [29, 92] }),
    ],
  },
  pigeon: {
    toes: { N: [-3.5, 0.3], F: [-3.5, 0] },
    view: "side",
    frames: [
      P([53, 36], [52, 46], [50, 61], [48, 75], { eN: [58, 66], wN: [63, 90], eF: [61, 66], wF: [66, 90], kN: [30, 86], fN: [10, 91], kF: [67, 88], fF: [50, 91] }),
      P([53.5, 37.5], [52.5, 47.5], [50.5, 63], [48, 78], { eN: [58.5, 67], wN: [63, 90], eF: [61.5, 67], wF: [66, 90], kN: [30, 88], fN: [10, 91], kF: [67, 89], fF: [50, 91] }),
    ],
  },
  "lying-hamstring": {
    toes: { N: [-4.5, 0], F: [0, -4.5] },
    view: "side",
    frames: [
      P([16, 84], [26, 86], [40, 87], [55, 86], { eN: [40, 73], wN: [57, 67], eF: [42, 74], wF: [59, 68], kN: [59, 66], fN: [62, 46], kF: [75, 87], fF: [95, 87] }),
      P([16, 84], [26, 86], [40, 87], [55, 86], { eN: [39, 73], wN: [55, 67], eF: [41, 74], wF: [57, 68], kN: [57, 66], fN: [55, 46], kF: [75, 87], fF: [95, 87] }),
    ],
  },
  "lying-quad": {
    toes: { N: [-1, -4], F: [4, 0] },
    view: "side",
    frames: [
      P([18, 80], [28, 83], [44, 85], [58, 84], { eN: [44, 75], wN: [61, 73], eF: [16, 89], wF: [4, 90], kN: [77, 85], fN: [63, 73], kF: [78, 87], fF: [98, 88] }),
      P([18, 80], [28, 83], [44, 85], [59, 84], { eN: [44, 74], wN: [60, 71], eF: [16, 89], wF: [4, 90], kN: [78, 85], fN: [62, 71], kF: [78, 87], fF: [98, 88] }),
    ],
  },
  "childs-pose": {
    toes: { N: [-4, 0], F: [-4, 0] },
    view: "side",
    frames: [
      P([83, 85], [74, 83], [56, 71], [38, 79], { eN: [90, 90], wN: [106, 91], eF: [92, 90], wF: [108, 91], kN: [62, 90], fN: [34, 91], kF: [60, 90], fF: [32, 91] }),
      P([83, 85.5], [74, 84], [56, 75], [38, 80], { eN: [90, 90], wN: [106, 91], eF: [92, 90], wF: [108, 91], kN: [62, 90], fN: [34, 91], kF: [60, 90], fF: [32, 91] }),
    ],
  },
  cobra: {
    toes: { N: [-4, 0], F: [-4, 0] },
    view: "side",
    frames: [
      P([86, 52], [80, 62], [70, 84], [54, 88], { eN: [77, 77], wN: [80, 91], eF: [80, 77], wF: [83, 91], kN: [34, 90], fN: [13, 91], kF: [34, 90], fF: [13, 91] }),
      P([87, 50], [81, 60], [70, 84], [54, 88], { eN: [78, 76], wN: [80, 91], eF: [81, 76], wF: [83, 91], kN: [34, 90], fN: [13, 91], kF: [34, 90], fF: [13, 91] }),
    ],
  },
  "lying-figure-four": {
    toes: { N: [2, -4], F: [2, -4] },
    view: "side",
    frames: [
      P([16, 84], [26, 86], [40, 87], [54, 86], { eN: [42, 75], wN: [58, 72], eF: [44, 76], wF: [60, 73], kN: [61, 64], fN: [79, 66], kF: [72, 77], fF: [61, 63] }),
      P([16, 84], [26, 86], [40, 87], [54, 86], { eN: [41, 74], wN: [56, 70], eF: [43, 75], wF: [58, 71], kN: [58, 64], fN: [76, 63], kF: [69, 77], fF: [58, 62] }),
    ],
  },
  "lying-spinal-twist": {
    toes: { N: [0, 2.5], F: [1.5, 2] },
    view: "top",
    frames: [
      P([61, 14], [60, 24], [60, 40], [60, 56], { sN: [49, 26], eN: [36, 26], wN: [23, 26], sF: [71, 26], eF: [84, 26], wF: [97, 26], hN: [55, 56], kN: [55, 74], fN: [55, 92], hF: [65, 56], kF: [45, 66], fF: [58, 79] }),
      P([62, 14], [60, 24], [60, 40], [60.5, 56], { sN: [49, 26], eN: [36, 26], wN: [23, 26], sF: [71, 26], eF: [84, 26], wF: [97, 26], hN: [55.5, 56], kN: [55, 74], fN: [55, 92], hF: [65.5, 56], kF: [43, 68], fF: [57, 80] }),
    ],
  },
  butterfly: {
    toes: { N: [3, -1], F: [-3, -1] },
    view: "front",
    frames: [
      P([60, 41], [60, 51], [60, 66], [60, 81], { sN: [51, 53], eN: [49, 71], wN: [57, 89], sF: [69, 53], eF: [71, 71], wF: [63, 89], hN: [54, 83], kN: [37, 79], fN: [57, 92], hF: [66, 83], kF: [83, 79], fF: [63, 92] }),
      P([60, 41.5], [60, 51.5], [60, 66], [60, 81], { sN: [51, 53.5], eN: [49, 71.5], wN: [57, 89], sF: [69, 53.5], eF: [71, 71.5], wF: [63, 89], hN: [54, 83], kN: [36, 82], fN: [57, 92], hF: [66, 83], kF: [84, 82], fF: [63, 92] }),
    ],
  },
};

export const STRETCH_FIGURE_IDS = Object.keys(POSES);


// ---- renderer --------------------------------------------------------------
// Filled, clay-toy style body: tapered capsules for torso and limbs (skin,
// orange top, darker shorts), hands, feet, hair and a soft contact shadow.
// Far-side limbs use a darker shade. Every part is one <path> whose `d` has
// the same command structure in every keyframe, so SMIL can morph it.

const r2 = (n) => Math.round(n * 100) / 100;
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// Tapered capsule from a (radius ra) to b (radius rb).
function capsule(a, b, ra, rb) {
  let dx = b[0] - a[0];
  let dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 0.001;
  dx /= len; dy /= len;
  const nx = -dy;
  const ny = dx;
  const p = (c, r, s) => `${r2(c[0] + nx * r * s)} ${r2(c[1] + ny * r * s)}`;
  return `M${p(a, ra, 1)} L${p(b, rb, 1)} A${r2(rb)} ${r2(rb)} 0 0 0 ${p(b, rb, -1)} L${p(a, ra, -1)} A${r2(ra)} ${r2(ra)} 0 0 0 ${p(a, ra, 1)}Z`;
}

function circle(c, r) {
  return `M${r2(c[0] - r)} ${r2(c[1])} A${r} ${r} 0 1 0 ${r2(c[0] + r)} ${r2(c[1])} A${r} ${r} 0 1 0 ${r2(c[0] - r)} ${r2(c[1])}Z`;
}

const add = (a, d) => [a[0] + d[0], a[1] + d[1]];

function parts(pose, def) {
  const front = def.view !== "side";
  const sN = pose.sN || pose.neck;
  const sF = pose.sF || pose.neck;
  const hN = pose.hN || pose.hip;
  const hF = pose.hF || pose.hip;
  const waist = lerp(lerp(pose.neck, pose.mid, 0.5), lerp(pose.mid, pose.hip, 0.5), 0.5);
  const toes = def.toes || { N: [3, 0], F: [3, 0] };
  const leg = (h, k, f, toe) => ({
    thigh: capsule(h, k, 4.7, 3.7),
    shin: capsule(k, f, 3.6, 2.5),
    foot: capsule(f, add(f, toe), 2.4, 1.9),
    shorts: capsule(h, lerp(h, k, 0.42), 5.9, 4.9),
  });
  const arm = (sh, e, w) => ({
    upper: capsule(sh, e, 3.3, 2.8),
    fore: capsule(e, w, 2.7, 2.1),
    hand: circle(w, 2.5),
  });
  const hairShift = front ? [0, -1.5] : [-1.4, -1.3];
  const faceShift = front ? [0, 0.7] : [0.7, 0.6];
  return {
    legF: leg(hF, pose.kF, pose.fF, toes.F),
    legN: leg(hN, pose.kN, pose.fN, toes.N),
    armF: arm(sF, pose.eF, pose.wF),
    armN: arm(sN, pose.eN, pose.wN),
    neckPart: capsule(pose.neck, lerp(pose.neck, pose.head, 0.7), 2.5, 2.3),
    // Front/top views see the torso's full width.
    chest: front ? capsule(pose.neck, waist, 8.4, 7) : capsule(pose.neck, waist, 6.4, 5.6),
    belly: front ? capsule(waist, pose.hip, 7, 7.4) : capsule(waist, pose.hip, 5.6, 6),
    shoulders: capsule(sF, sN, 4.2, 4.2),
    pelvis: capsule(hF, hN, 6.1, 6.1),
    hair: circle(add(pose.head, hairShift), 6.6),
    face: circle(add(pose.head, faceShift), 6.4),
  };
}

function animate(values, dur, n) {
  if (values.every((v) => v === values[0])) return "";
  // Breathing poses go A → B → A; multi-frame poses (cat-cow) already loop.
  const loop = n === 2 ? [...values, values[0]] : values;
  const keyTimes = loop.map((_, i) => (i / (loop.length - 1)).toFixed(3)).join(";");
  const splines = loop.slice(1).map(() => "0.45 0 0.55 1").join(";");
  return `<animate attributeName="d" values="${loop.join(";")}" keyTimes="${keyTimes}" calcMode="spline" keySplines="${splines}" dur="${dur}s" repeatCount="indefinite"/>`;
}

// Soft contact shadow under whatever touches the floor in the first frame.
function shadow(def) {
  if (def.view === "top") return "";
  const f = def.frames[0];
  const pts = [f.head, f.neck, f.hip, f.wN, f.wF, f.kN, f.kF, f.fN, f.fF, f.eN, f.eF].filter((p) => p[1] >= 82);
  if (!pts.length) return "";
  const xs = pts.map((p) => p[0]);
  const lo = Math.min(...xs) - 4;
  const hi = Math.max(...xs) + 4;
  return `<ellipse class="sf-shadow" cx="${r2((lo + hi) / 2)}" cy="94.5" rx="${r2((hi - lo) / 2)}" ry="2.4"/>`;
}

// Crop the stage to the pose (all keyframes), kept at the stage's 6:5 shape
// with a minimum size, so each figure fills its frame without small poses
// being blown up.
function poseBounds(def) {
  const xs = [];
  const ys = [];
  for (const f of def.frames) {
    for (const [key, value] of Object.entries(f)) {
      if (!Array.isArray(value)) continue;
      const pad = key === "head" ? 9 : 7;
      xs.push(value[0] - pad, value[0] + pad);
      ys.push(value[1] - pad, value[1] + pad);
    }
  }
  if (def.post) { xs.push(def.post - 5); ys.push(2); }
  if (def.view !== "top") ys.push(97.5);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  return { x0, x1, y0, y1 };
}

// Standing poses are taller than wide → portrait demo panel (3:4), floor
// poses landscape (4:3) — the same framing the clip brief asks for.
export function stretchDemoAspect(id) {
  const def = POSES[id];
  if (!def) return 4 / 3;
  const { x0, x1, y0, y1 } = poseBounds(def);
  return y1 - y0 > (x1 - x0) * 1.1 ? 3 / 4 : 4 / 3;
}

function viewBox(def, ratio, margin) {
  const { x0, x1, y0, y1 } = poseBounds(def);
  let w = Math.max(x1 - x0, 55);
  let h = Math.max(y1 - y0, 55);
  if (w / h > ratio) h = w / ratio; else w = h * ratio;
  w *= margin;
  h *= margin;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  return `${r2(cx - w / 2)} ${r2(cy - h / 2)} ${r2(w)} ${r2(h)}`;
}

// Inline SVG for a stretch (empty string for an unknown id). `still` renders
// the first keyframe without animation (thumbnails, reduced motion).
// `aspect` (width ÷ height) is the shape of the box it fills.
// `margin` (≥ 1) adds room around the pose, e.g. for a panel with soft edges.
export function stretchFigureSvg(id, { still = false, title = "", aspect = 1.2, margin = 1 } = {}) {
  const def = POSES[id];
  if (!def) return "";
  const frames = still ? [def.frames[0]] : def.frames;
  const dur = def.dur || 5;
  const n = frames.length;
  const all = frames.map((f) => parts(f, def));
  const get = (path) => all.map((p) => path.split(".").reduce((o, k) => o[k], p));
  const part = (path, cls) => {
    const values = get(path);
    return `<path class="${cls}" d="${values[0]}">${animate(values, dur, n)}</path>`;
  };
  const front = def.view !== "side";
  const legParts = (side, far) => `${part(`leg${side}.foot`, far ? "sf-skin-far" : "sf-skin")}${part(`leg${side}.shin`, far ? "sf-skin-far" : "sf-skin")}${part(`leg${side}.thigh`, far ? "sf-skin-far" : "sf-skin")}${part(`leg${side}.shorts`, far ? "sf-shorts-far" : "sf-shorts")}`;
  const armParts = (side, far) => `${part(`arm${side}.upper`, far ? "sf-skin-far" : "sf-skin")}${part(`arm${side}.fore`, far ? "sf-skin-far" : "sf-skin")}${part(`arm${side}.hand`, far ? "sf-skin-far" : "sf-skin")}`;
  // Front/top views show both sides at full tone; side views shade the far limbs.
  const body = front
    ? legParts("F", false) + legParts("N", false) + part("pelvis", "sf-shorts") + part("neckPart", "sf-skin") + part("chest", "sf-top") + part("belly", "sf-top") + part("shoulders", "sf-top") + armParts("F", false) + armParts("N", false)
    : armParts("F", true) + legParts("F", true) + legParts("N", false) + part("neckPart", "sf-skin") + part("chest", "sf-top") + part("belly", "sf-top") + armParts("N", false);
  const head = part("hair", "sf-hair") + part("face", "sf-skin");
  const post = def.post ? `<rect class="sf-post" x="${def.post - 4}" y="2" width="5" height="93" rx="1.5"/>` : "";
  const label = title ? `<title>${title.replace(/[<&]/g, "")}</title>` : "";
  return `<svg class="stretch-figure-svg" viewBox="${viewBox(def, aspect, margin)}" role="img" aria-label="${(title || id).replace(/["<&]/g, "")}">${label}${shadow(def)}${post}<g class="sf-body">${body}${head}</g></svg>`;
}
