import test from "node:test";
import assert from "node:assert/strict";
import {
  createDipCounter,
  deriveDipThresholds,
  dipCalibrationValid,
  dipFrameMetrics,
  estimateDipRange,
  replayDipSamples,
} from "../modes/dip.js";

const TOP = { shoulderHeight: 0.30, elbowAngle: 172 };
const MID = { shoulderHeight: 0.22, elbowAngle: 130 };
const BOTTOM = { shoulderHeight: 0.14, elbowAngle: 88 };
const WARMUP = [TOP, TOP, MID, BOTTOM, BOTTOM, MID, TOP, TOP];

test("calibration learns a meaningful top-to-bottom range", () => {
  assert.equal(dipCalibrationValid(WARMUP), true);
  const range = estimateDipRange(WARMUP);
  assert.ok(range.bottomHeight < range.topHeight);
  const thresholds = deriveDipThresholds(WARMUP);
  assert.ok(thresholds.bottomHeight > range.bottomHeight);
  assert.ok(thresholds.topHeight < range.topHeight);
});

test("calibration rejects arm bends without the body lowering", () => {
  const armsOnly = [TOP, { ...BOTTOM, shoulderHeight: 0.28 }, TOP];
  assert.equal(dipCalibrationValid(armsOnly), false);
});

test("buffered calibration rep is replayed and counted", () => {
  assert.equal(replayDipSamples(WARMUP).count, 1);
});

test("counts a straight-arm to ~90° to straight-arm cycle", () => {
  const counter = createDipCounter(deriveDipThresholds(WARMUP));
  for (const sample of [TOP, MID, BOTTOM, MID, TOP, MID, BOTTOM, MID, TOP]) counter.advance(sample);
  assert.equal(counter.count, 2);
});

test("rejects a shallow dip and a press that doesn't lock out", () => {
  const counter = createDipCounter(deriveDipThresholds(WARMUP));
  const shallow = { shoulderHeight: 0.18, elbowAngle: 115 };
  const softTop = { shoulderHeight: 0.29, elbowAngle: 140 };
  for (const sample of [TOP, shallow, TOP, BOTTOM, softTop]) counter.advance(sample);
  assert.equal(counter.count, 0);
});

test("a set stopped at the bottom banks nothing extra", () => {
  const counter = createDipCounter(deriveDipThresholds(WARMUP));
  for (const sample of [TOP, BOTTOM, TOP, BOTTOM]) counter.advance(sample);
  assert.equal(counter.count, 1);
});

function pose({ shoulder, elbow, wrist, far = 0.2 }) {
  const lm = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 }));
  lm[11] = { ...shoulder, visibility: 0.95 };
  lm[13] = { ...elbow, visibility: 0.95 };
  lm[15] = { ...wrist, visibility: 0.95 };
  // Far arm partly hidden from the side.
  lm[12] = { ...shoulder, visibility: far };
  lm[14] = { ...elbow, visibility: far };
  lm[16] = { ...wrist, visibility: far };
  return lm;
}

test("frame metrics use the visible arm from a side view", () => {
  const top = dipFrameMetrics(pose({ shoulder: { x: 0.5, y: 0.3 }, elbow: { x: 0.5, y: 0.45 }, wrist: { x: 0.5, y: 0.6 } }));
  assert.ok(top.elbowAngle > 170);
  assert.ok(Math.abs(top.shoulderHeight - 0.3) < 1e-9);
  const bottom = dipFrameMetrics(pose({ shoulder: { x: 0.45, y: 0.5 }, elbow: { x: 0.6, y: 0.5 }, wrist: { x: 0.6, y: 0.65 } }));
  assert.ok(Math.abs(bottom.elbowAngle - 90) < 1);
});

test("frame metrics ignore poses with hands above the shoulders or no visible arm", () => {
  assert.equal(dipFrameMetrics(pose({ shoulder: { x: 0.5, y: 0.5 }, elbow: { x: 0.5, y: 0.35 }, wrist: { x: 0.5, y: 0.2 } })), null);
  assert.equal(dipFrameMetrics(Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0.1 }))), null);
});
