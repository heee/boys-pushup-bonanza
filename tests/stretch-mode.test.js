import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import {
  STRETCHES, STRETCH_ROUTINES, STRETCH_READY_SEC, STRETCH_SWITCH_SEC, STRETCH_DEFAULT_ROUTINE_ID,
  stretchBuildSession, stretchClampSec, stretchDecodeItems, stretchFormatClock, stretchItemHoldSec,
  stretchItemsCustomized, stretchRoutineById, stretchRoutineItems, stretchStepSec, stretchTimeLabel,
  stretchTimeline, stretchTotals,
} from "../modes/stretch-routines.js";
import { STRETCH_FIGURE_IDS, stretchFigureSvg } from "../modes/stretch-figures.js";
import { insertSession, sessionFromRow, validateSession } from "../worker/index.js";

test("library has the 16 planned stretches, every routine uses known ids", () => {
  assert.equal(Object.keys(STRETCHES).length, 16);
  for (const routine of STRETCH_ROUTINES) {
    for (const entry of routine.items) assert.ok(STRETCHES[entry.stretchId], `${routine.id}: ${entry.stretchId}`);
  }
  assert.ok(stretchRoutineById(STRETCH_DEFAULT_ROUTINE_ID));
  assert.equal(stretchRoutineById("nope"), null);
});

test("every stretch has a drawn figure", () => {
  assert.deepEqual([...STRETCH_FIGURE_IDS].sort(), Object.keys(STRETCHES).sort());
  for (const id of STRETCH_FIGURE_IDS) {
    const svg = stretchFigureSvg(id, { title: STRETCHES[id].name });
    assert.match(svg, /^<svg class="stretch-figure-svg"/);
    assert.match(svg, /<animate /, `${id} breathes`);
    assert.doesNotMatch(stretchFigureSvg(id, { still: true }), /<animate /);
  }
  assert.equal(stretchFigureSvg("nope"), "");
});

test("routine lengths match the plan: ~5, ~8 and a long weekend builder", () => {
  const minutes = Object.fromEntries(STRETCH_ROUTINES.map((r) => [r.id, stretchTotals(r.items).minutes]));
  assert.equal(minutes["quick-reset"], 5);
  assert.equal(minutes["morning-mobility"], 8);
  assert.ok(minutes["flexibility-builder"] >= 15 && minutes["flexibility-builder"] <= 16);
});

test("timeline: get-ready before each stretch, switch between sides", () => {
  const items = [{ stretchId: "cat-cow", sec: 40 }, { stretchId: "pigeon", sec: 30 }];
  const timeline = stretchTimeline(items);
  assert.deepEqual(timeline.map((s) => [s.kind, s.side, s.sec]), [
    ["ready", null, STRETCH_READY_SEC], ["hold", null, 40],
    ["ready", "first", STRETCH_READY_SEC], ["hold", "first", 30], ["switch", "second", STRETCH_SWITCH_SEC], ["hold", "second", 30],
  ]);
  const totals = stretchTotals(items);
  assert.equal(totals.holdSec, 100);
  assert.equal(totals.totalSec, 100 + 2 * STRETCH_READY_SEC + STRETCH_SWITCH_SEC);
  assert.equal(stretchItemHoldSec(items[1]), 60);
});

test("time steps snap to 15 s and stay in range", () => {
  assert.equal(stretchStepSec(20, 1), 30);
  assert.equal(stretchStepSec(20, -1), 15);
  assert.equal(stretchStepSec(30, 1), 45);
  assert.equal(stretchStepSec(15, -1), 15);
  assert.equal(stretchStepSec(120, 1), 120);
  assert.equal(stretchClampSec(500), 120);
  assert.equal(stretchClampSec(1), 15);
});

test("saved edits apply; malformed overrides fall back to the preset", () => {
  const routine = stretchRoutineById("quick-reset");
  const edited = routine.items.map((e, i) => (i === 0 ? { stretchId: "cobra", sec: 45 } : e));
  const items = stretchRoutineItems(routine, { items: edited });
  assert.equal(items[0].stretchId, "cobra");
  assert.ok(stretchItemsCustomized(routine, items));
  assert.ok(!stretchItemsCustomized(routine, stretchRoutineItems(routine, null)));
  assert.deepEqual(stretchRoutineItems(routine, { items: [{ stretchId: "bogus", sec: 30 }] }), routine.items);
  assert.deepEqual(stretchRoutineItems(routine, { items: [{ stretchId: "cobra", sec: 999 }] }), routine.items);
  assert.deepEqual(stretchRoutineItems(routine, { items: [] }), routine.items);
});

test("labels and clock", () => {
  assert.equal(stretchFormatClock(65), "1:05");
  assert.equal(stretchTimeLabel({ stretchId: "pigeon", sec: 45 }), "0:45 per side");
  assert.equal(stretchTimeLabel({ stretchId: "cat-cow", sec: 40 }), "0:40");
});

test("session counts only seconds held and drops skipped stretches", () => {
  const routine = stretchRoutineById("quick-reset");
  const items = routine.items;
  const session = stretchBuildSession({
    routine, items, heldByItem: [40, 0, 39.6, 60],
    startedAt: new Date("2026-12-20T07:00:00Z"), finishedAt: new Date("2026-12-20T07:03:10Z"),
  });
  assert.equal(session.type, "stretch");
  assert.equal(session.count, 140);
  assert.equal(session.stretchDurationSeconds, 190);
  assert.deepEqual(session.stretchItems, [{ s: "neck-side-tilt", t: 40 }, { s: "cat-cow", t: 40 }, { s: "low-lunge-reach", t: 60 }]);
  assert.deepEqual(stretchDecodeItems(session.stretchItems)[1], { stretchId: "cat-cow", sec: 40 });
});

test("worker validates stretch fields and round-trips stretch_json", async () => {
  const base = { id: "st-1", user: "Ann", timestamp: "2026-12-20T07:05:00.000Z", type: "stretch", stretchRoutineId: "quick-reset", stretchDurationSeconds: 330 };
  const good = { ...base, count: 70, stretchItems: [{ s: "cat-cow", t: 40 }, { s: "pigeon", t: 30 }] };
  assert.equal(validateSession({ ...good, stretchItems: undefined }), null);
  assert.equal(validateSession({ ...good, count: 71 }), null, "count must equal seconds held");
  assert.equal(validateSession({ ...good, stretchRoutineId: "Bad Id!" }), null);
  assert.equal(validateSession({ ...good, stretchItems: [{ s: "cat-cow", t: 0 }, { s: "pigeon", t: 70 }] }), null);
  const session = validateSession(good);
  assert.equal(session.type, "stretch");
  assert.deepEqual(session.stretchItems, good.stretchItems);

  const sqlite = new DatabaseSync(":memory:");
  try {
    for (const migration of ["0001_initial_schema.sql", "0003_holland_mode.sql", "0005_pulse_mode.sql", "0006_session_progression.sql", "0007_chain_of_pain.sql", "0008_kettlebell.sql"]) {
      sqlite.exec(readFileSync(new URL(`../worker/migrations/${migration}`, import.meta.url), "utf8"));
    }
    for (const column of ["cock_result", "cock_end_reason", "cock_median_rpm", "cock_final_cock_rpm"]) sqlite.exec(`ALTER TABLE sessions ADD COLUMN ${column}`);
    const db = { prepare(sql) {
      const statement = sqlite.prepare(sql);
      return { bind(...args) { return {
        async run() { return statement.run(...args); },
        async first(column) { const row = statement.get(...args); return column ? row?.[column] : row; },
      }; } };
    } };
    const readBack = () => sessionFromRow(sqlite.prepare("SELECT s.*, u.name AS user FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ?").get("st-1"));

    // Before the stretch_json column exists the session still saves.
    await insertSession(db, session);
    assert.equal(readBack().count, 70);
    assert.equal(readBack().stretchItems, undefined);

    sqlite.exec(readFileSync(new URL("../worker/migrations/0013_stretch.sql", import.meta.url), "utf8"));
    sqlite.exec("DELETE FROM sessions");
    await insertSession(db, session);
    const row = readBack();
    assert.equal(row.type, "stretch");
    assert.equal(row.stretchRoutineId, "quick-reset");
    assert.equal(row.stretchDurationSeconds, 330);
    assert.deepEqual(row.stretchItems, good.stretchItems);
  } finally {
    sqlite.close();
  }
});

test("every stretch has its demo clips and list stills on disk", async () => {
  const { existsSync } = await import("node:fs");
  const { STRETCHES } = await import("../modes/stretch-routines.js");
  for (const [id, stretch] of Object.entries(STRETCHES)) {
    if (!stretch.clip) continue;
    assert.ok(["portrait", "landscape"].includes(stretch.clip), `${id} clip orientation`);
    for (const theme of ["dark", "light"]) {
      assert.ok(existsSync(new URL(`../assets/stretch/${id}-${theme}.mp4`, import.meta.url)), `${id}-${theme}.mp4`);
      assert.ok(existsSync(new URL(`../assets/stretch/stills/${id}-${theme}.webp`, import.meta.url)), `${id}-${theme}.webp`);
    }
  }
});
