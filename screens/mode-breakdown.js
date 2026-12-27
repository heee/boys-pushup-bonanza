import { expandHollandProjections } from "../stats.js";

// Ranked "which mode dominates" breakdown for the Bonanza stats screen.
// Plank sessions track hold-time in seconds, not reps, so they're excluded
// to avoid mixing units into the same reps bar. Squat and Situp sessions are
// their own buckets here even though they're deliberately kept out of the
// independent activity buckets elsewhere (see the exercise mode plans).
export const STATS_MODES = [
  { id: "classic", label: "Classic" },
  { id: "countdown", label: "Countdown" },
  { id: "cards", label: "Cards" },
  { id: "poker", label: "Poker" },
  { id: "dice", label: "Dice" },
  { id: "ladder", label: "Ladder" },
  { id: "fortune", label: "Fortune" },
  { id: "chase", label: "Chase" },
  { id: "sharpshooter", label: "Sharpshooter" },
  { id: "pyramid", label: "Pyramid" },
  { id: "wheel", label: "Wheel of pain" },
  { id: "zen", label: "Zen Mode" },
  { id: "squat", label: "Squat" },
  { id: "pullup", label: "Pull-ups" },
  { id: "dip", label: "Dips" },
  { id: "situp", label: "Crunch" },
];

const LABEL_BY_ID = new Map(STATS_MODES.map((mode) => [mode.id, mode.label]));

export function modeBreakdownModel(sessions) {
  const pool = expandHollandProjections(sessions);
  const byMode = new Map();
  for (const session of pool) {
    // Plank tracks hold-time (seconds) and Holland tracks normalized cycles —
    // neither shares the reps unit this breakdown bars by. Holland's own reps
    // still land here via its projected pullup/pushup/squat component
    // sessions above, so nothing is lost, just kept in the right unit.
    if (session.type === "plank" || session.type === "deadhang" || session.type === "grip" || session.type === "holland" || session.type === "chainofpain" || session.type === "kettlebell" || session.type === "stretch") continue;
    const id = session.type === "pullup" ? "pullup" : session.type === "dip" ? "dip" : session.type === "squat" ? "squat" : session.type === "situp" ? "situp" : (session.mode || "classic");
    if (!LABEL_BY_ID.has(id)) continue;
    if (!byMode.has(id)) byMode.set(id, { reps: 0, sessions: 0, users: new Set() });
    const bucket = byMode.get(id);
    bucket.reps += Number(session.count) || 0;
    bucket.sessions += 1;
    if (session.user) bucket.users.add(session.user);
  }
  return Array.from(byMode, ([id, bucket]) => ({
    id,
    label: LABEL_BY_ID.get(id),
    reps: bucket.reps,
    sessions: bucket.sessions,
    users: bucket.users.size,
  }))
    .filter((row) => row.reps > 0)
    .sort((a, b) => b.reps - a.reps);
}
