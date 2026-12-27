// Settings > Changelog — hand-written, newest first. One entry per major
// user-facing feature: a short plain-English line ("Added X", "Reordered Y"),
// not every fix or version bump. Add a new entry at the top when shipping one.

export const CHANGELOG = [
  { date: "2026-12-27", text: "Added Dips: camera-counted dips on parallel bars (phone to your side), with chest lean, upright, weighted, slow negative and pause variations — or count manually" },
  { date: "2026-12-23", text: "Choose male or female figures for all workout icons in Settings → Appearance" },
  { date: "2026-12-20", text: "Stretches now show a video demo for every stretch" },
  { date: "2026-12-20", text: "Added Stretches: guided Quick Reset, Morning Mobility and Flexibility Builder routines with a demo for every stretch — tweak times or swap stretches, and your minutes count on the Board" },
  { date: "2026-12-12", text: "Added Gun Show kettlebell workout" },
  { date: "2026-12-12", text: "Grip has a second trainer: pick Spring or Ring as the Mode on Home" },
  { date: "2026-12-09", text: "Roadtrip map: tap into the US to see states shaded by reps — tap a state to zoom in on its cities" },
  { date: "2026-11-27", text: "Added the Activity feed: swipe left on Home to see your group's sessions, PRs, milestones, trophies and game results — and react with emoji" },
  { date: "2026-11-20", text: "Added Trophies: a case of cards for every exercise, feat, mode and rival win that level up from Bronze to Diamond. Games moved to the top bar and show up while you have one going" },
  { date: "2026-11-19", text: "Board: tap any Group or Leader statistic to see everyone ranked on it" },
  { date: "2026-11-19", text: "Goal bars now show your pace: green when you're on track for the day/week/month, red when behind — reached goals shimmer in amber" },
  { date: "2026-11-19", text: "Ladder: race everyone's latest climb too — greyed-out markers (with how long ago) alongside their best, plus your own last climb" },
  { date: "2026-11-08", text: "Added Grip: time your hand-gripper sets, switch hands as you go, and confirm a squeeze count that learns your pace" },
  { date: "2026-10-30", text: "Head-to-head redesigned: its own period tabs, grouped stats with icons, and your Horse / Tug of War record against each other" },
  { date: "2026-10-30", text: "Squats, pull-ups, Holland and Chain of Pain: the camera now zooms in to frame you after warmup, and the body tracker loads much faster after first use" },
  { date: "2026-10-29", text: "Added Windmill kettlebell workout" },
  { date: "2026-10-29", text: "Settings → Preferences: pick how unhinged your share messages are — Chill, Spicy or Unhinged" },
  { date: "2026-10-29", text: "Roadtrip map: countries shaded by reps — tap one to see its cities" },
  { date: "2026-10-29", text: "Horse: type your own 3–8 letter word — its length sets everyone's lives" },
  { date: "2026-10-29", text: "Roadtrip alerts now only fire when you steal a territory, naming what, when and from whom" },
  { date: "2026-10-28", text: "Poker hands now shuffle and deal in, with the current card front and center" },
  { date: "2026-10-27", text: "Kettlebell workouts: one main bell weight, with per-move overrides" },
  { date: "2026-10-27", text: "Recap pop-ups are now opt-in, one switch each in Settings → Preferences" },
  { date: "2026-10-27", text: "Added modifiers for Pull-ups (chin-up, neutral, L-sit…), Squats (sumo, pause, jump…) and Dead hang (active, mixed, towel…)" },
  { date: "2026-10-27", text: "Added modifiers for Planks (side, RKC, long-lever and more) and Crunches (cross-body, pause, weighted)" },
  { date: "2026-10-27", text: "Added Dead hang: time your bar hangs with the camera or manually" },
  { date: "2026-10-27", text: "Simplified Board history to one line per session" },
  { date: "2026-10-27", text: "Redesigned the bottom menu as a floating glass bar" },
  { date: "2026-10-27", text: "Swipe left or right to flip between Settings pages, goals, challenges and Roadtrip places" },
  { date: "2026-10-27", text: "Back button moved to the top-left of the header" },
  { date: "2026-10-27", text: "Reached goals now shimmer gold on Home" },
  { date: "2026-10-27", text: "Added Changelog in Settings" },
  { date: "2026-10-27", text: "Reordered Settings options for efficiency, with your profile up top" },
  { date: "2026-10-27", text: "Removed viewing and deleting other users from Settings" },
  { date: "2026-10-27", text: "Added Poker collection: lifetime count of every hand you've hit" },
  { date: "2026-10-27", text: "Session complete actions now sit in one icon row" },
  { date: "2026-10-26", text: "Added Iron Grip kettlebell workout" },
  { date: "2026-10-26", text: "Added demo clips for every Five Alive kettlebell move" },
  { date: "2026-10-26", text: "Fixed shares dropping the message text" },
  { date: "2026-10-25", text: "Poker now deals seven cards and scores your best five" },
  { date: "2026-10-25", text: "Royal Flush is now a bonus hand in Royal Flush Rush" },
  { date: "2026-10-25", text: "Home: pick Type, Mode and Modifier from one selector row" },
  { date: "2026-10-25", text: "Swipe between periods and tabs on Leaderboard, Challenges and Roadtrip" },
  { date: "2026-10-25", text: "Past challenges nobody joined are now hidden" },
  { date: "2026-10-25", text: "Renamed the app to Bonanza with new mode icons" },
  { date: "2026-09-24", text: "Added kettlebell workouts: Five Alive, Throne Room and Core Ten" },
  { date: "2026-09-20", text: "Chain of Pain: correct your rep count during rest" },
  { date: "2026-09-13", text: "Added Royal Flush Rush poker hand challenge" },
  { date: "2026-09-12", text: "Added monthly Boys Bonanza recap" },
  { date: "2026-09-12", text: "Added Tug of War death match" },
  { date: "2026-09-12", text: "Added pace note (too fast/slow) to pushup summaries" },
  { date: "2026-09-12", text: "Leaderboard shows average and best pushups per session" },
  { date: "2026-09-12", text: "Redesigned Ladder mode" },
  { date: "2026-09-08", text: "Added Crunches personal goal" },
  { date: "2026-09-07", text: "Chain of Pain now tracks upright pushups" },
];

export function changelogEntryKey(entry) {
  return `${entry.date}|${entry.text}`;
}

// Entries newer than the last one this device has seen (list is newest
// first). Nothing seen yet means everything is new.
export function unseenChangelogCount(entries, lastSeenKey) {
  const i = entries.findIndex((e) => changelogEntryKey(e) === lastSeenKey);
  return i === -1 ? entries.length : i;
}

// [{ date, entries: [{ text, unseen }] }] in list order, one group per date.
export function changelogGroups(entries, lastSeenKey) {
  const unseen = unseenChangelogCount(entries, lastSeenKey);
  const groups = [];
  entries.forEach((e, i) => {
    let g = groups[groups.length - 1];
    if (!g || g.date !== e.date) groups.push((g = { date: e.date, entries: [] }));
    g.entries.push({ text: e.text, unseen: i < unseen });
  });
  return groups;
}
