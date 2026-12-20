// Stretches mode — code-drawn demo figures (phase 1 of the animations, see
// docs/stretch-mode-plan.md; phase 2 swaps in video clips per stretch).
//
// Each stretch is a set of keyframe poses on a 120×100 stage (floor at
// y = 92). Side views face right. A pose names joints; the renderer draws a
// rounded-stroke figure and animates between keyframes with SMIL, so the
// "breathing" loop needs no JS timers. Colours come from CSS (the classes
// below), so the figure follows the theme.
//
// Joints: head, neck (also the shoulder unless sN/sF given), mid (spine
// curve control), hip (also the hip joint unless hN/hF given), elbows eN/eF,
// hands wN/wF, knees kN/kF, feet fN/fF. N = near limb (solid), F = far limb
// (faded). Optional: post (a door frame at x).

const P = (head, neck, mid, hip, limbs, extra = {}) => ({ head, neck, mid, hip, ...limbs, ...extra });

const STANDING_LEGS = { kN: [55, 73], fN: [55, 92], kF: [65, 73], fF: [65, 92], hN: [55, 54], hF: [65, 54] };

const POSES = {
  "neck-side-tilt": {
    view: "front",
    frames: [
      P([53, 17.5], [59, 25], [60, 40], [60, 54], { sN: [50, 27], eN: [47, 41], wN: [46, 55], sF: [70, 27.5], eF: [72, 41], wF: [73, 55], ...STANDING_LEGS }),
      P([52, 18.5], [59, 25], [60, 40], [60, 54], { sN: [50, 27], eN: [47, 41], wN: [46, 55], sF: [70, 28.5], eF: [72, 42], wF: [73, 56], ...STANDING_LEGS }),
    ],
  },
  "standing-side-reach": {
    view: "front",
    frames: [
      P([69, 18], [66, 27], [62, 40], [60, 54], { sN: [58, 25], eN: [63, 11], wN: [78, 7], sF: [73, 30], eF: [80, 41], wF: [67, 51], ...STANDING_LEGS }),
      P([72, 19.5], [68, 28], [63, 40], [60, 54], { sN: [59, 25.5], eN: [65, 11.5], wN: [82, 9], sF: [75, 31.5], eF: [81, 42], wF: [67, 51], ...STANDING_LEGS }),
    ],
  },
  "doorway-chest": {
    view: "front",
    post: 35,
    frames: [
      P([62, 15], [61, 25], [61.5, 40], [61, 54], { sN: [51, 27], eN: [38, 27], wN: [38, 12], sF: [71, 27], eF: [73, 41], wF: [73, 54], kN: [56, 73], fN: [55, 92], kF: [66, 73], fF: [67, 92], hN: [56, 54], hF: [66, 54] }),
      P([64, 15.5], [63, 25.5], [62.5, 40], [61.5, 54], { sN: [53, 27.5], eN: [38, 27], wN: [38, 12], sF: [73, 27], eF: [75, 41], wF: [75, 54], kN: [56, 73], fN: [55, 92], kF: [66, 73], fF: [67, 92], hN: [56, 54], hF: [66, 54] }),
    ],
  },
  "cat-cow": {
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
    view: "side",
    frames: [
      P([83, 85], [73, 83], [58, 68], [42, 58], { eN: [64, 89], wN: [50, 90], eF: [82, 70], wF: [86, 92], kN: [42, 92], fN: [20, 92], kF: [39, 92], fF: [17, 92] }),
      P([84, 85.5], [74, 84], [58, 70], [42, 59], { eN: [64, 89.5], wN: [48, 90], eF: [83, 71], wF: [86, 92], kN: [42, 92], fN: [20, 92], kF: [39, 92], fF: [17, 92] }),
    ],
  },
  "low-lunge-reach": {
    view: "side",
    frames: [
      P([54, 21], [53, 31], [52.5, 46], [52, 61], { eN: [54, 17], wN: [55, 3], eF: [56, 17], wF: [58, 4], kN: [38, 90], fN: [18, 91], kF: [73, 70], fF: [74, 92] }),
      P([57, 22], [56, 32], [55.5, 47], [55.5, 63], { eN: [57, 18], wN: [58, 4], eF: [59, 18], wF: [61, 5], kN: [38, 90], fN: [18, 91], kF: [73, 70], fF: [74, 92] }),
    ],
  },
  "half-kneeling-hamstring": {
    view: "side",
    frames: [
      P([78, 39], [70, 44], [57, 52], [44, 61], { eN: [72, 65], wN: [74, 88], eF: [75, 65], wF: [77, 88], kF: [44, 90], fF: [24, 91], kN: [65, 76], fN: [86, 90] }),
      P([80, 43], [72, 47], [58, 54], [44, 61], { eN: [73, 67], wN: [75, 89], eF: [76, 67], wF: [78, 89], kF: [44, 90], fF: [24, 91], kN: [65, 76], fN: [86, 90] }),
    ],
  },
  "downward-dog": {
    view: "side",
    frames: [
      P([78, 71], [73, 63], [64, 52], [55, 39], { eN: [80, 77], wN: [87, 92], eF: [83, 77], wF: [90, 92], kN: [43, 65], fN: [32, 90], kF: [41, 65], fF: [30, 90] }),
      P([78, 72], [73, 64], [64, 53], [54, 41], { eN: [80, 78], wN: [87, 92], eF: [83, 78], wF: [90, 92], kN: [42, 66], fN: [31, 92], kF: [40, 66], fF: [29, 92] }),
    ],
  },
  pigeon: {
    view: "side",
    frames: [
      P([53, 36], [52, 46], [50, 61], [48, 75], { eN: [58, 66], wN: [63, 90], eF: [61, 66], wF: [66, 90], kN: [30, 86], fN: [10, 91], kF: [67, 88], fF: [50, 91] }),
      P([53.5, 37.5], [52.5, 47.5], [50.5, 63], [48, 78], { eN: [58.5, 67], wN: [63, 90], eF: [61.5, 67], wF: [66, 90], kN: [30, 88], fN: [10, 91], kF: [67, 89], fF: [50, 91] }),
    ],
  },
  "lying-hamstring": {
    view: "side",
    frames: [
      P([16, 84], [26, 86], [40, 87], [55, 86], { eN: [40, 73], wN: [57, 67], eF: [42, 74], wF: [59, 68], kN: [59, 66], fN: [62, 46], kF: [75, 87], fF: [95, 87] }),
      P([16, 84], [26, 86], [40, 87], [55, 86], { eN: [39, 73], wN: [55, 67], eF: [41, 74], wF: [57, 68], kN: [57, 66], fN: [55, 46], kF: [75, 87], fF: [95, 87] }),
    ],
  },
  "lying-quad": {
    view: "side",
    frames: [
      P([18, 80], [28, 83], [44, 85], [58, 84], { eN: [44, 75], wN: [61, 73], eF: [16, 89], wF: [4, 90], kN: [77, 85], fN: [63, 73], kF: [78, 87], fF: [98, 88] }),
      P([18, 80], [28, 83], [44, 85], [59, 84], { eN: [44, 74], wN: [60, 71], eF: [16, 89], wF: [4, 90], kN: [78, 85], fN: [62, 71], kF: [78, 87], fF: [98, 88] }),
    ],
  },
  "childs-pose": {
    view: "side",
    frames: [
      P([83, 85], [74, 83], [56, 71], [38, 79], { eN: [90, 90], wN: [106, 91], eF: [92, 90], wF: [108, 91], kN: [62, 90], fN: [34, 91], kF: [60, 90], fF: [32, 91] }),
      P([83, 85.5], [74, 84], [56, 75], [38, 80], { eN: [90, 90], wN: [106, 91], eF: [92, 90], wF: [108, 91], kN: [62, 90], fN: [34, 91], kF: [60, 90], fF: [32, 91] }),
    ],
  },
  cobra: {
    view: "side",
    frames: [
      P([86, 52], [80, 62], [70, 84], [54, 88], { eN: [77, 77], wN: [80, 91], eF: [80, 77], wF: [83, 91], kN: [34, 90], fN: [13, 91], kF: [34, 90], fF: [13, 91] }),
      P([87, 50], [81, 60], [70, 84], [54, 88], { eN: [78, 76], wN: [80, 91], eF: [81, 76], wF: [83, 91], kN: [34, 90], fN: [13, 91], kF: [34, 90], fF: [13, 91] }),
    ],
  },
  "lying-figure-four": {
    view: "side",
    frames: [
      P([16, 84], [26, 86], [40, 87], [54, 86], { eN: [42, 75], wN: [58, 72], eF: [44, 76], wF: [60, 73], kN: [61, 64], fN: [79, 66], kF: [72, 77], fF: [61, 63] }),
      P([16, 84], [26, 86], [40, 87], [54, 86], { eN: [41, 74], wN: [56, 70], eF: [43, 75], wF: [58, 71], kN: [58, 64], fN: [76, 63], kF: [69, 77], fF: [58, 62] }),
    ],
  },
  "lying-spinal-twist": {
    view: "top",
    frames: [
      P([61, 14], [60, 24], [60, 40], [60, 56], { sN: [49, 26], eN: [36, 26], wN: [23, 26], sF: [71, 26], eF: [84, 26], wF: [97, 26], hN: [55, 56], kN: [55, 74], fN: [55, 92], hF: [65, 56], kF: [45, 66], fF: [58, 79] }),
      P([62, 14], [60, 24], [60, 40], [60.5, 56], { sN: [49, 26], eN: [36, 26], wN: [23, 26], sF: [71, 26], eF: [84, 26], wF: [97, 26], hN: [55.5, 56], kN: [55, 74], fN: [55, 92], hF: [65.5, 56], kF: [43, 68], fF: [57, 80] }),
    ],
  },
  butterfly: {
    view: "front",
    frames: [
      P([60, 37], [60, 47], [60, 62], [60, 77], { sN: [51, 49], eN: [49, 67], wN: [57, 85], sF: [69, 49], eF: [71, 67], wF: [63, 85], hN: [54, 79], kN: [37, 75], fN: [57, 88], hF: [66, 79], kF: [83, 75], fF: [63, 88] }),
      P([60, 37.5], [60, 47.5], [60, 62], [60, 77], { sN: [51, 49.5], eN: [49, 67.5], wN: [57, 85], sF: [69, 49.5], eF: [71, 67.5], wF: [63, 85], hN: [54, 79], kN: [36, 78], fN: [57, 88], hF: [66, 79], kF: [84, 78], fF: [63, 88] }),
    ],
  },
};

export const STRETCH_FIGURE_IDS = Object.keys(POSES);

const pt = ([x, y]) => `${x} ${y}`;

function paths(pose) {
  const sN = pose.sN || pose.neck;
  const sF = pose.sF || pose.neck;
  const hN = pose.hN || pose.hip;
  const hF = pose.hF || pose.hip;
  return {
    armF: `M${pt(sF)} L${pt(pose.eF)} L${pt(pose.wF)}`,
    legF: `M${pt(hF)} L${pt(pose.kF)} L${pt(pose.fF)}`,
    torso: `M${pt(pose.neck)} Q${pt(pose.mid)} ${pt(pose.hip)}`,
    girdle: `M${pt(sF)} L${pt(sN)} M${pt(hF)} L${pt(hN)}`,
    legN: `M${pt(hN)} L${pt(pose.kN)} L${pt(pose.fN)}`,
    armN: `M${pt(sN)} L${pt(pose.eN)} L${pt(pose.wN)}`,
  };
}

function animate(attr, values, dur, n) {
  if (values.every((v) => v === values[0])) return "";
  // Breathing poses go A → B → A; multi-frame poses (cat-cow) already loop.
  const loop = n === 2 ? [...values, values[0]] : values;
  const keyTimes = loop.map((_, i) => (i / (loop.length - 1)).toFixed(3)).join(";");
  const splines = loop.slice(1).map(() => "0.45 0 0.55 1").join(";");
  return `<animate attributeName="${attr}" values="${loop.join(";")}" keyTimes="${keyTimes}" calcMode="spline" keySplines="${splines}" dur="${dur}s" repeatCount="indefinite"/>`;
}

// Inline SVG for a stretch (empty string for an unknown id). `still` renders
// the first keyframe without animation (thumbnails, reduced motion).
export function stretchFigureSvg(id, { still = false, title = "" } = {}) {
  const def = POSES[id];
  if (!def) return "";
  const frames = still ? [def.frames[0]] : def.frames;
  const dur = def.dur || 5;
  const n = frames.length;
  const framePaths = frames.map(paths);
  const part = (key, cls) => {
    const values = framePaths.map((p) => p[key]);
    return `<path class="${cls}" d="${values[0]}">${animate("d", values, dur, n)}</path>`;
  };
  const heads = frames.map((f) => f.head);
  const head = `<circle class="sf-head" cx="${heads[0][0]}" cy="${heads[0][1]}" r="7">${animate("cx", heads.map((h) => h[0]), dur, n)}${animate("cy", heads.map((h) => h[1]), dur, n)}</circle>`;
  const floor = def.view === "top" ? "" : `<path class="sf-floor" d="M6 95.5 H114"/>`;
  const post = def.post ? `<rect class="sf-post" x="${def.post - 4}" y="2" width="5" height="93" rx="1.5"/>` : "";
  const label = title ? `<title>${title.replace(/[<&]/g, "")}</title>` : "";
  return `<svg class="stretch-figure-svg" viewBox="0 0 120 100" role="img" aria-label="${(title || id).replace(/["<&]/g, "")}">${label}${floor}${post}`
    // Front/top views show both sides equally; side views fade the far limbs.
    + `<g class="${def.view === "side" ? "sf-far" : "sf-both"}">${part("armF", "sf-limb")}${part("legF", "sf-limb")}</g>`
    + `<g class="sf-near">${part("torso", "sf-torso")}${part("girdle", "sf-limb")}${part("legN", "sf-limb")}${part("armN", "sf-limb")}${head}</g></svg>`;
}
