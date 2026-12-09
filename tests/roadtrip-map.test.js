import test from "node:test";
import assert from "node:assert/strict";
import { compactCount, cullLabels, fitTransform, heatLevel, ISO2_TO_NUMERIC, shouldShowWorld, unionBounds } from "../roadtrip-map.js";

test("ISO-2 maps to world-atlas numeric ids", () => {
  assert.equal(ISO2_TO_NUMERIC.US, "840");
  assert.equal(ISO2_TO_NUMERIC.DE, "276");
  assert.equal(ISO2_TO_NUMERIC.MX, "484");
  assert.ok(Object.keys(ISO2_TO_NUMERIC).length > 170);
});

test("heat is 0 when idle, 0.4–1 sqrt-scaled when active", () => {
  assert.equal(heatLevel(0, 100), 0);
  assert.equal(heatLevel(100, 100), 1);
  assert.ok(Math.abs(heatLevel(25, 100) - 0.7) < 1e-9);
  assert.ok(heatLevel(1, 10000) >= 0.4);
});

test("fitTransform centres bounds and caps the zoom", () => {
  const { k, tx, ty } = fitTransform([[100, 100], [200, 150]], 1000, 500, { pad: 0 });
  assert.equal(k, 10);
  assert.equal(tx, 500 - 10 * 150);
  assert.equal(ty, 250 - 10 * 125);
  assert.equal(fitTransform([[0, 0], [1, 1]], 1000, 500).k, 12);
});

test("world view only when activity spans most of the map", () => {
  assert.equal(shouldShowWorld(null, 1000), true);
  assert.equal(shouldShowWorld([[100, 0], [300, 10]], 1000), false);
  assert.equal(shouldShowWorld([[50, 0], [800, 10]], 1000), true);
  assert.deepEqual(unionBounds([[[1, 2], [3, 4]], null, [[0, 5], [2, 9]]]), [[0, 2], [3, 9]]);
});

test("label culling keeps the bigger of two overlapping pills", () => {
  const kept = cullLabels([
    { id: "a", x: 100, y: 100, w: 40, h: 16, total: 10 },
    { id: "b", x: 110, y: 104, w: 40, h: 16, total: 50 },
    { id: "c", x: 300, y: 100, w: 40, h: 16, total: 5 },
  ]);
  assert.deepEqual(kept.map((l) => l.id), ["b", "c"]);
});

test("compact counts", () => {
  assert.equal(compactCount(950), "950");
  assert.equal(compactCount(5009), "5k");
  assert.equal(compactCount(5400), "5.4k");
  assert.equal(compactCount(14421), "14k");
  assert.equal(compactCount(1250000), "1.3M");
});

test("a crowded label moves to a fallback spot instead of disappearing", () => {
  const big = { id: "syd", x: 100, y: 100, w: 40, h: 16, total: 540 };
  const small = { id: "mel", x: 80, y: 110, w: 40, h: 16, total: 300, alts: [{ y: 150 }, { x: 30, y: 130 }] };
  const kept = cullLabels([small, big], 2, { obstacles: [{ id: "syd", x: 100, y: 130, w: 20, h: 20 }], bounds: { w: 400, h: 400 } });
  assert.deepEqual(kept.map((l) => [l.id, l.x, l.y]), [["syd", 100, 100], ["mel", 80, 150]]);
  // A fallback covering another dot is skipped; with none left the label is dropped.
  const crowded = cullLabels([{ ...small, alts: [{ x: 100, y: 130 }] }, big], 2, { obstacles: [{ id: "syd", x: 100, y: 130, w: 20, h: 20 }] });
  assert.deepEqual(crowded.map((l) => l.id), ["syd"]);
});

test("a label sitting on another city's dot moves off it when it can", () => {
  const kept = cullLabels([{ id: "a", x: 100, y: 100, w: 40, h: 16, total: 9, alts: [{ y: 140 }] }], 2, { obstacles: [{ id: "b", x: 100, y: 100, w: 20, h: 20 }], bounds: { w: 400, h: 400 } });
  assert.equal(kept[0].y, 140);
  const stuck = cullLabels([{ id: "a", x: 100, y: 100, w: 40, h: 16, total: 9 }], 2, { obstacles: [{ id: "b", x: 100, y: 100, w: 20, h: 20 }] });
  assert.equal(stuck[0].y, 100, "no fallback left: keep the preferred spot rather than drop it");
});

test("atlas state names slug like the Worker's city ids", async () => {
  const { stateSlug } = await import("../roadtrip-map.js");
  assert.equal(stateSlug("New York"), "new-york");
  assert.equal(stateSlug("District of Columbia"), "district-of-columbia");
  assert.equal(stateSlug("Texas"), "texas");
});
