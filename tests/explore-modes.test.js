import test from "node:test";
import assert from "node:assert/strict";
import { exploreModesModel, modePickerModel, mostUsedOrder, usageByMode } from "../screens/explore-modes.js";

const sessions = [
  { user: "A", count: 10, mode: "dice" },
  { user: "A", count: 12, mode: "dice" },
  { user: "A", count: 8, mode: "cards" },
  { user: "A", count: 30, type: "plank" },
  { user: "B", count: 20, mode: "ladder" },
];

test("Explore ordering preserves Chase priority, locks, and roadmap", () => {
  const checking = exploreModesModel({ sessions, hasPR: false, refresh: true, chasePrepared: null, chaseLeaderLabel: () => "B" });
  assert.equal(checking.find((item) => item.mode.id === "countdown").status, "Log a session first");
  assert.equal(checking.find((item) => item.mode.id === "chase").status, "Checking…");
  const ready = exploreModesModel({ sessions, hasPR: true, refresh: false, chasePrepared: { eligible: true }, chaseLeaderLabel: () => "B" });
  assert.equal(ready[0].mode.id, "chase");
  assert.equal(ready.find((item) => item.mode.id === "sharpshooter").playable, true);
  assert.equal(ready.find((item) => item.mode.id === "pyramid").playable, true);
  // Plank, Squat, Situp, Holland, and Chain of Pain sit in their own "Other
  // exercises" bucket at the very bottom, below every pushup mode including
  // the roadmap ones — tied on zero usage, Chain of Pain sorts last since
  // it's the final entry in that bucket in EXPLORE_MODES (ties break by
  // list order).
  const otherIds = ready.filter((item) => item.section === "other").map((item) => item.mode.id);
  assert.equal(otherIds.at(-1), "chainofpain");
  // The Kettlebell section, one card per preset in preset order.
  assert.deepEqual(ready.filter((item) => item.section === "kettlebell").map((item) => item.mode.id), ["kb-five-alive", "kb-throne-room", "kb-core-ten", "kb-iron-grip", "kb-windmill", "kb-gun-show"]);
  // Stretches routines follow, in routine order.
  assert.deepEqual(ready.filter((item) => item.section === "stretch").map((item) => item.mode.id), ["st-quick-reset", "st-morning-mobility", "st-flexibility-builder"]);
  assert.equal(ready.at(-1).mode.id, "st-flexibility-builder");
  const pushupIds = ready.filter((item) => item.section === "pushups").map((item) => item.mode.id);
  assert.equal(pushupIds.at(-1), "tow");
  assert.ok(!pushupIds.includes("fortune") && !pushupIds.includes("boss"));
});

test("Pulse is locked with a visible progress count until enough Classic sessions are logged", () => {
  const locked = exploreModesModel({ sessions, hasPR: true, refresh: false, chasePrepared: { eligible: true }, chaseLeaderLabel: () => "B", pulseUnlock: { unlocked: false, validCount: 2, needed: 3 } });
  const pulse = locked.find((item) => item.mode.id === "pulse");
  assert.equal(pulse.playable, false);
  assert.equal(pulse.status, "2/3 Classic sessions logged");

  const unlocked = exploreModesModel({ sessions, hasPR: true, refresh: false, chasePrepared: { eligible: true }, chaseLeaderLabel: () => "B", pulseUnlock: { unlocked: true, validCount: 3, needed: 3 } });
  assert.equal(unlocked.find((item) => item.mode.id === "pulse").playable, true);
});

test("Cock Mode is locked with a visible progress count until enough Classic sessions are logged", () => {
  const locked = exploreModesModel({ sessions, hasPR: true, refresh: false, chasePrepared: { eligible: true }, chaseLeaderLabel: () => "B", cockUnlock: { unlocked: false, validCount: 1, needed: 3 } });
  const cock = locked.find((item) => item.mode.id === "cock");
  assert.equal(cock.playable, false);
  assert.equal(cock.status, "1/3 Classic sessions logged");

  const unlocked = exploreModesModel({ sessions, hasPR: true, refresh: false, chasePrepared: { eligible: true }, chaseLeaderLabel: () => "B", cockUnlock: { unlocked: true, validCount: 3, needed: 3 } });
  assert.equal(unlocked.find((item) => item.mode.id === "cock").playable, true);
});

test("Mode picker filters to one type and sections Pushups", async () => {
  const { modePickerModel, workoutTypeForMode, WORKOUT_TYPES, HOME_START_MODES } = await import("../screens/explore-modes.js");
  const args = { sessions: [], hasPR: true, refresh: false, chasePrepared: { eligible: true }, chaseLeaderLabel: () => "B", pulseUnlock: { unlocked: true }, cockUnlock: { unlocked: true } };
  const pushups = modePickerModel("pushups", args);
  assert.deepEqual([...new Set(pushups.map((i) => i.sectionLabel))], ["Solo", "Games of chance", "Progressions", "Pace", "Rivals"]);
  assert.ok(pushups.every((i) => workoutTypeForMode(i.mode.id) === "pushups"));
  assert.deepEqual(modePickerModel("circuits", args).map((i) => i.mode.id), ["holland", "chainofpain"]);
  assert.deepEqual(modePickerModel("squats", args).map((i) => i.mode.id), ["squat"]);
  assert.equal(modePickerModel("kettlebell", args).length, 6);
  for (const type of WORKOUT_TYPES) assert.equal(workoutTypeForMode(type.defaultMode), type.id);
  assert.ok(HOME_START_MODES.has("classic") && !HOME_START_MODES.has("pyramid"));
});

test("mostUsedOrder ranks played modes by count, then unplayed in catalog order", () => {
  const catalog = modePickerModel("pushups", { sessions: [], hasPR: true, refresh: false });
  const counts = usageByMode(sessions.filter((s) => s.user === "A"));
  const ordered = mostUsedOrder(catalog, counts);
  assert.deepEqual(ordered.slice(0, 2).map((i) => [i.mode.id, i.count, i.sectionLabel]), [["dice", 2, "Most used"], ["cards", 1, "Most used"]]);
  assert.equal(ordered.length, catalog.length);
  const rest = ordered.slice(2);
  assert.ok(rest.every((i) => i.count === 0 && i.sectionLabel === "Not played yet"));
  assert.deepEqual(rest.map((i) => i.mode.id), catalog.filter((i) => !["dice", "cards"].includes(i.mode.id)).map((i) => i.mode.id));
});
