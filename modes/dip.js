// Dips mode geometry and state transitions (parallel bars, phone propped to
// the side). Mirrors modes/pullup.js: pure functions over MediaPipe Pose
// landmarks so the rules stay replay-testable without a camera.
//
// A rep is straight arms -> elbows bent to ~90° with the shoulders dropped ->
// straight arms again. It counts on the return to the top, so a set stopped
// at the bottom can't bank a half rep.

const LEFT_SHOULDER = 11;
const RIGHT_SHOULDER = 12;
const LEFT_ELBOW = 13;
const RIGHT_ELBOW = 14;
const LEFT_WRIST = 15;
const RIGHT_WRIST = 16;

export const DIP_MIN_VISIBILITY = 0.45;
// Minimum shoulder travel (fraction of frame height) between top and bottom
// during calibration, so arm-waving without lowering the body isn't learned.
export const DIP_MIN_TRAVEL = 0.06;
// "Elbows ~90°": the bottom counts at or under this angle. A little above 90
// absorbs 2D projection and landmark jitter from a side view.
export const DIP_BOTTOM_ELBOW_DEGREES = 100;
// Straight arms at the top (lockout).
export const DIP_TOP_ELBOW_DEGREES = 155;

function visibility(point) {
  return point ? (point.visibility ?? 1) : 0;
}

function angleDegrees(a, b, c) {
  const ab = { x: a.x - b.x, y: a.y - b.y };
  const cb = { x: c.x - b.x, y: c.y - b.y };
  const denom = Math.hypot(ab.x, ab.y) * Math.hypot(cb.x, cb.y);
  if (!denom) return null;
  const cosine = Math.max(-1, Math.min(1, (ab.x * cb.x + ab.y * cb.y) / denom));
  return Math.acos(cosine) * 180 / Math.PI;
}

export function percentile(values, p) {
  if (!values?.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.max(0, Math.round((sorted.length - 1) * p)));
  return sorted[index];
}

// From the side the far arm is often hidden behind the body, so use whichever
// arm the camera sees best rather than requiring both.
function bestArm(landmarks) {
  const arms = [
    [landmarks?.[LEFT_SHOULDER], landmarks?.[LEFT_ELBOW], landmarks?.[LEFT_WRIST]],
    [landmarks?.[RIGHT_SHOULDER], landmarks?.[RIGHT_ELBOW], landmarks?.[RIGHT_WRIST]],
  ].map((points) => ({ points, score: Math.min(...points.map(visibility)) }));
  arms.sort((a, b) => b.score - a.score);
  return arms[0].score >= DIP_MIN_VISIBILITY ? arms[0].points : null;
}

export function dipFrameMetrics(landmarks) {
  const arm = bestArm(landmarks);
  if (!arm) return null;
  const [shoulder, elbow, wrist] = arm;
  // Hands are on the bars below the shoulders throughout a real dip.
  if (wrist.y <= shoulder.y) return null;
  const elbowAngle = angleDegrees(shoulder, elbow, wrist);
  if (!Number.isFinite(elbowAngle)) return null;
  return {
    elbowAngle,
    // How far the shoulder sits above the hands: large at the top, small at
    // the bottom. Works whatever the camera distance, after calibration.
    shoulderHeight: wrist.y - shoulder.y,
  };
}

export function estimateDipRange(samples) {
  const heights = (samples || []).map((sample) => sample.shoulderHeight).filter(Number.isFinite);
  return {
    bottomHeight: percentile(heights, 0.1),
    topHeight: percentile(heights, 0.9),
  };
}

export function dipCalibrationValid(samples) {
  if (!samples?.length) return false;
  const { bottomHeight, topHeight } = estimateDipRange(samples);
  const sawTop = samples.some((sample) => sample.elbowAngle >= DIP_TOP_ELBOW_DEGREES);
  const sawBottom = samples.some((sample) => sample.elbowAngle <= DIP_BOTTOM_ELBOW_DEGREES);
  return sawTop && sawBottom && topHeight - bottomHeight >= DIP_MIN_TRAVEL;
}

export function deriveDipThresholds(samples) {
  const { bottomHeight, topHeight } = estimateDipRange(samples);
  const span = topHeight - bottomHeight;
  return {
    bottomHeight: bottomHeight + span * 0.35,
    topHeight: bottomHeight + span * 0.7,
  };
}

export function createDipCounter(thresholds) {
  let phase = "waiting-for-top";
  let count = 0;
  return {
    advance(sample) {
      let counted = false;
      const atTop = sample.elbowAngle >= DIP_TOP_ELBOW_DEGREES && sample.shoulderHeight >= thresholds.topHeight;
      const atBottom = sample.elbowAngle <= DIP_BOTTOM_ELBOW_DEGREES && sample.shoulderHeight <= thresholds.bottomHeight;
      if (phase === "waiting-for-top" && atTop) phase = "lowering";
      else if (phase === "lowering" && atBottom) phase = "pressing";
      else if (phase === "pressing" && atTop) {
        count += 1;
        counted = true;
        phase = "lowering";
      }
      return { phase, count, counted, atTop, atBottom };
    },
    get count() { return count; },
    get phase() { return phase; },
  };
}

export function replayDipSamples(samples, thresholds = deriveDipThresholds(samples)) {
  const counter = createDipCounter(thresholds);
  for (const sample of samples || []) counter.advance(sample);
  return counter;
}
