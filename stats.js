import { hollandComponentSessions } from "./modes/holland.js";
import { chainOfPainComponentSessions } from "./modes/chain-of-pain.js";

export function weightedMultiplier(profile, bonusFactor = 2) {
  if (!profile?.bodyweightLbs || profile.bodyweightLbs <= 0) return 1;
  return (profile.bodyweightLbs + bonusFactor * Math.max(0, profile.addedWeightLbs || 0)) / profile.bodyweightLbs;
}

export function periodStart(period, now = new Date()) {
  if (period === "all") return new Date(0);
  const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (period === "week") {
    const day = dayStart.getDay();
    dayStart.setDate(dayStart.getDate() - (day === 0 ? 6 : day - 1));
  }
  if (period === "month") return new Date(now.getFullYear(), now.getMonth(), 1);
  if (period === "quarter") return new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1);
  if (period === "year") return new Date(now.getFullYear(), 0, 1);
  return dayStart;
}

// Makes a Holland session's pull-up/pushup/squat component reps visible to
// every mode-scoped aggregation below, alongside (never instead of) the
// canonical Holland session itself, so Holland reps are never omitted from
// the existing per-exercise totals/leaderboards nor double counted.
// Same idea for Chain of Pain's squat/pushup/plank component reps (see
// modes/chain-of-pain.js's chainOfPainComponentSessions) — kept alongside
// (never instead of) the canonical Chain of Pain session.
export function expandHollandProjections(sessions) {
  const expanded = [];
  for (const session of sessions) {
    expanded.push(session);
    if (session.type === "holland") expanded.push(...hollandComponentSessions(session));
    if (session.type === "chainofpain") expanded.push(...chainOfPainComponentSessions(session));
  }
  return expanded;
}

export function filterByMode(sessions, mode) {
  if (mode === "holland") return sessions.filter((session) => session.type === "holland");
  if (mode === "chainofpain") return sessions.filter((session) => session.type === "chainofpain");
  if (mode === "kettlebell") return sessions.filter((session) => session.type === "kettlebell");
  if (mode === "stretches") return sessions.filter((session) => session.type === "stretch");
  const pool = expandHollandProjections(sessions);
  if (mode === "planks") return pool.filter((session) => session.type === "plank");
  if (mode === "deadhang") return pool.filter((session) => session.type === "deadhang");
  if (mode === "grip") return pool.filter((session) => session.type === "grip");
  if (mode === "pullups") return pool.filter((session) => session.type === "pullup");
  if (mode === "dips") return pool.filter((session) => session.type === "dip");
  if (mode === "squats") return pool.filter((session) => session.type === "squat");
  if (mode === "situps") return pool.filter((session) => session.type === "situp");
  if (mode === "all") return pool.filter((session) => !session.type);
  if (mode === "classic") return pool.filter((session) => !session.type && !session.mode);
  return pool.filter((session) => !session.type && session.mode === mode);
}

export function computeStreakCore(sessions, now = new Date(), timestamp = (s) => Date.parse(s.timestamp)) {
  const daySet = new Set(sessions.map((session) => new Date(timestamp(session)).toDateString()));
  let earliest = null;
  for (const session of sessions) {
    const date = new Date(timestamp(session)); date.setHours(0, 0, 0, 0);
    if (earliest === null || date.getTime() < earliest) earliest = date.getTime();
  }
  let streak = 0; const restDays = []; let lastRestDay = null; const cursor = new Date(now);
  if (!daySet.has(cursor.toDateString())) cursor.setDate(cursor.getDate() - 1);
  while (true) {
    if (daySet.has(cursor.toDateString())) { streak++; cursor.setDate(cursor.getDate() - 1); continue; }
    const start = new Date(cursor); start.setHours(0, 0, 0, 0);
    if (earliest === null || start.getTime() < earliest) break;
    const daysSinceRest = lastRestDay ? (lastRestDay.getTime() - cursor.getTime()) / 86400000 : Infinity;
    if (!(streak > 0 && daysSinceRest >= 7)) break;
    streak++; restDays.push(new Date(cursor)); lastRestDay = new Date(cursor); cursor.setDate(cursor.getDate() - 1);
  }
  return { streak, restDays };
}

export function computeUserStats(sessions, now = new Date(), timestamp) {
  if (!sessions.length) return { streak: 0, allTime: 0, best: 0, avg: 0, count: 0 };
  const allTime = sessions.reduce((sum, session) => sum + session.count, 0);
  return { streak: computeStreakCore(sessions, now, timestamp).streak, allTime, best: Math.max(...sessions.map((s) => s.count)), avg: Math.round(allTime / sessions.length), count: sessions.length };
}

export function bestFor(sessions, user, predicate = () => true, field = "count") {
  return sessions.filter((s) => s.user === user && predicate(s)).reduce((max, s) => Math.max(max, s[field] || 0), 0);
}

// Goal pacing for the Home goal bars: how far through the goal's period we
// are (0..1), and whether progress is keeping up with that share of the
// target. Daily goals pace over a 7am–midnight waking window so an early
// morning doesn't already read as "behind". Streaks have no pace (null).
const DAILY_PACE_START_HOUR = 7;
export function goalPeriodFraction(period, now = new Date()) {
  const t = now.getTime();
  if (period === "daily") {
    const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const windowStart = dayStart.getTime() + DAILY_PACE_START_HOUR * 3600e3;
    const windowEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
    return Math.min(1, Math.max(0, (t - windowStart) / (windowEnd - windowStart)));
  }
  if (period === "weekly") {
    const start = periodStart("week", now);
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7);
    return Math.min(1, Math.max(0, (t - start.getTime()) / (end.getTime() - start.getTime())));
  }
  if (period === "monthly") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    return Math.min(1, Math.max(0, (t - start.getTime()) / (end.getTime() - start.getTime())));
  }
  return null;
}

// "reached" | "on-track" | "behind" | null (no pace, e.g. streaks).
export function goalPaceStatus(goal, now = new Date()) {
  if (goal.current >= goal.target) return "reached";
  const fraction = goalPeriodFraction(goal.period, now);
  if (fraction == null) return null;
  return goal.current >= goal.target * fraction ? "on-track" : "behind";
}
