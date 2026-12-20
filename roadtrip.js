import { periodStart } from "./stats.js";
import { normalizeTerritoryLocation } from "./territory-location.js";

export const ROADTRIP_TIERS = ["neighborhood", "city", "country"];
export const ROADTRIP_PERIODS = ["day", "week", "month", "quarter", "year", "all"];

const flagEmoji = (code = "") => /^[A-Z]{2}$/.test(code)
  ? [...code].map((letter) => String.fromCodePoint(127397 + letter.charCodeAt(0))).join("")
  : "";

function sessionTime(session) {
  const value = Date.parse(session?.timestamp || session?.date || "");
  return Number.isFinite(value) ? value : 0;
}

// State/region isn't stored on the location, but the Worker bakes its slug
// into the city id ("city:us:texas:houston"), so recover a readable name
// from there. Missing states are slugged as "unknown".
const LOWERCASE_WORDS = new Set(["of", "and", "the", "de", "del", "la", "da", "do", "di"]);
export function stateSlugFromCityId(cityId = "") {
  const parts = String(cityId).split(":");
  // city:cc:state:city, or neighborhood:cc:state:city:neighborhood.
  const expected = { city: 4, neighborhood: 5 }[parts[0]];
  if (!expected || parts.length !== expected) return "";
  const slug = parts[2];
  return slug && slug !== "unknown" ? slug : "";
}

export function stateNameFromCityId(cityId = "") {
  const slug = stateSlugFromCityId(cityId);
  if (!slug) return "";
  return slug.split("-").filter(Boolean)
    .map((word, i) => (i > 0 && LOWERCASE_WORDS.has(word) ? word : word[0].toUpperCase() + word.slice(1)))
    .join(" ");
}

// US states aren't a list tier of their own — they're a map drill level
// between the US and its cities, recovered from the city id's state slug.
export const roadtripStateId = (slug) => `state:us:${slug}`;

function stateMeta(location) {
  if (location?.country?.code !== "US" || !location.city) return null;
  const slug = stateSlugFromCityId(location.city.id);
  if (!slug) return null;
  return { id: roadtripStateId(slug), slug, name: stateNameFromCityId(location.city.id), tier: "state", countryCode: "US", flag: "", parent: "" };
}

function locationMeta(location, tier) {
  if (tier === "state") return stateMeta(location);
  const place = location?.[tier];
  if (!place) return null;
  const countryCode = location.country?.code || "";
  const parentParts = tier === "neighborhood"
    ? [location.city?.name, stateNameFromCityId(place.id) || countryCode || location.country?.name]
    : tier === "city"
      // Cities are listed within a country, so the state says more than
      // repeating the country; fall back to the country when unknown.
      ? [stateNameFromCityId(place.id) || countryCode || location.country?.name]
      : [];
  return {
    id: place.id,
    name: place.name,
    tier,
    countryCode,
    flag: tier === "country" ? flagEmoji(countryCode) : "",
    parent: parentParts.filter(Boolean).join(" · "),
    // Lets the map drill-down list a city's neighborhoods.
    ...(tier === "neighborhood" ? { cityId: location.city?.id || "" } : {}),
  };
}

export function eligibleRoadtripSessions(sessions, period = "week", now = new Date()) {
  const start = period === "all" ? -Infinity : periodStart(period, now).getTime();
  return (sessions || []).filter((session) =>
    session?.type !== "plank" &&
    session?.type !== "deadhang" &&
    session?.type !== "grip" &&
    session?.type !== "stretch" &&
    Number(session?.count) > 0 &&
    sessionTime(session) >= start &&
    normalizeTerritoryLocation(session?.location)
  );
}

export function buildRoadtripTerritories(sessions, { tier = "city", period = "week", now = new Date() } = {}) {
  if (!ROADTRIP_TIERS.includes(tier) && tier !== "state") return [];
  const territories = new Map();
  const ordered = eligibleRoadtripSessions(sessions, period, now)
    .map((session, order) => ({ session, order, time: sessionTime(session) }))
    .sort((a, b) => a.time - b.time || a.order - b.order);

  for (const { session, time } of ordered) {
    const location = normalizeTerritoryLocation(session.location);
    const meta = locationMeta(location, tier);
    if (!meta || !session.user) continue;
    let territory = territories.get(meta.id);
    if (!territory) {
      territory = { ...meta, total: 0, users: new Map(), holder: null, claimedAt: null, conqueredAt: null };
      territories.set(meta.id, territory);
    }
    const user = territory.users.get(session.user) || { name: session.user, total: 0, avatar: session.avatar || "", firstAt: time, reachedAt: time };
    user.total += Number(session.count) || 0;
    user.reachedAt = time;
    if (session.avatar) user.avatar = session.avatar;
    territory.users.set(session.user, user);
    territory.total += Number(session.count) || 0;

    if (!territory.holder) {
      territory.holder = session.user;
      territory.claimedAt = time;
      territory.conqueredAt = time;
    } else if (territory.holder !== session.user) {
      const holderTotal = territory.users.get(territory.holder)?.total || 0;
      if (user.total > holderTotal) {
        territory.holder = session.user;
        territory.conqueredAt = time;
      }
    }
  }

  const rows = [...territories.values()].map((territory) => {
    const users = [...territory.users.values()].sort((a, b) =>
      b.total - a.total || (a.name === territory.holder ? -1 : b.name === territory.holder ? 1 : 0) || a.firstAt - b.firstAt || a.name.localeCompare(b.name)
    );
    return {
      ...territory,
      users,
      contributorCount: users.length,
      holderTotal: territory.users.get(territory.holder)?.total || 0,
    };
  });
  rows.sort((a, b) => b.total - a.total || a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
  return rows.map((row, index) => ({ ...row, rank: index + 1 }));
}

export function roadtripOverviewRows(territories, selectedLocation, tier, limit = 10) {
  const top = territories.slice(0, limit);
  const selected = normalizeTerritoryLocation(selectedLocation)?.[tier]?.id;
  const pinned = selected && !top.some((row) => row.id === selected)
    ? territories.find((row) => row.id === selected) || null
    : null;
  return {
    top: top.map((row) => (row.id === selected ? { ...row, current: true } : row)),
    pinned: pinned ? { ...pinned, current: true } : null,
  };
}

export function roadtripDetailRows(territory, currentUser, limit = 10) {
  if (!territory) return { top: [], pinned: null };
  const ranked = territory.users.map((user, index) => ({ ...user, rank: index + 1 }));
  const top = ranked.slice(0, limit);
  const pinned = currentUser && !top.some((row) => row.name === currentUser)
    ? ranked.find((row) => row.name === currentUser) || null
    : null;
  return { top, pinned };
}

export function detectRoadtripConquests(sessions, sessionId, { now } = {}) {
  const session = (sessions || []).find((item) => item.id === sessionId);
  const location = normalizeTerritoryLocation(session?.location);
  if (!session || !location || session.type === "plank" || session.type === "deadhang" || session.type === "grip" || session.type === "stretch" || Number(session.count) <= 0) return [];
  const moment = now || new Date(session.timestamp);
  const before = sessions.filter((item) => item.id !== sessionId);
  const wins = [];

  for (const tier of ROADTRIP_TIERS) {
    const place = location[tier];
    if (!place) continue;
    for (const period of ROADTRIP_PERIODS) {
      const prior = buildRoadtripTerritories(before, { tier, period, now: moment }).find((row) => row.id === place.id);
      const after = buildRoadtripTerritories(sessions, { tier, period, now: moment }).find((row) => row.id === place.id);
      // Only a steal counts — being first on an empty board isn't news.
      if (!after || !prior?.holder || after.holder !== session.user || prior.holder === session.user) continue;
      wins.push({
        tier,
        period,
        id: place.id,
        name: after.name,
        parent: after.parent,
        flag: flagEmoji(after.countryCode),
        kind: "conquered",
        overtaken: prior.holder,
        total: after.holderTotal,
      });
    }
  }
  return groupRoadtripConquests(wins);
}

export function groupRoadtripConquests(wins) {
  const grouped = new Map();
  for (const win of wins || []) {
    const key = `${win.tier}:${win.id}:${win.overtaken || ""}`;
    const existing = grouped.get(key) || { ...win, periods: [] };
    if (!existing.periods.includes(win.period)) existing.periods.push(win.period);
    grouped.set(key, existing);
  }
  return [...grouped.values()].map((win) => ({
    ...win,
    periods: ROADTRIP_PERIODS.filter((period) => win.periods.includes(period)),
  }));
}

const PERIOD_PHRASES = {
  day: "today",
  week: "this week",
  month: "this month",
  quarter: "this quarter",
  year: "this year",
  all: "all-time",
};

// ["day", "week", "month"] → "today, this week & this month"
export function roadtripPeriodPhrase(periods) {
  const phrases = (periods || []).map((period) => PERIOD_PHRASES[period] || period);
  return phrases.length > 1
    ? `${phrases.slice(0, -1).join(", ")} & ${phrases[phrases.length - 1]}`
    : phrases[0] || "";
}

export function roadtripConquestShareMessage(user, wins) {
  const blocks = (wins || []).map((win) =>
    `${win.flag ? `${win.flag} ` : ""}${win.name} — ${roadtripPeriodPhrase(win.periods)}\nRipped out of ${win.overtaken}'s sweaty little hands.`
  );
  return [
    `🚨 TERRITORY THEFT 🚨\n${user} just stole:`,
    ...blocks,
    "The Roadtrip map has a new landlord. Pay rent in pushups, losers. 🌍👑",
  ].join("\n\n");
}
