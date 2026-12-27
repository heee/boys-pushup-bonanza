// Boys Push Up Bonanza — Cloudflare Worker proxy.
//
// Stores app data in a bound Cloudflare D1 database. The client only ever
// talks to this Worker and the public API contract remains unchanged.
//
//   GET  /data         -> current app data (no auth required to read)
//   POST /resolve-location -> { latitude, longitude, accuracyM } -> sanitized Geoapify reverse-geocode result
//   POST /search-location  -> { query } -> sanitized Geoapify forward-geocode results
//   POST /geocode-city     -> { query } -> { lat, lon } for the top Geoapify forward-geocode
//                              match, rounded to ~3 decimals — used by the group monthly
//                              recap's "miles from Houston" tile, which needs coordinates
//                              rather than the name/id sanitizeGeoapifyResult normally returns
//   POST /session      -> validates and stores a completed session in D1
//                          (type: omit or "pushup" for a normal session, "plank" for a plank-hold session,
//                          "deadhang" for a timed bar hang (camera- or manually-timed, count = seconds),
//                          "squat" for a camera-counted squat set, "situp" for a camera-counted situp set,
//                          "holland" for a continuous pull-up/pushup/squat circuit, "chainofpain" for a
//                          continuous TIME-driven squat/pushup/plank circuit (see AGENTS.md), "kettlebell" for a
//                          timer-driven preset kettlebell workout with user-confirmed reps, "grip" for a
//                          hand-gripper set (count = user-confirmed squeezes; gripDurationSeconds/gripLaps/
//                          gripSuggested/gripTrainer ("ring", absent = spring) stored as one grip_json column, see docs/grip-mode-plan.md);
//                          "stretch" for a guided Stretches routine (count = seconds actually held;
//                          stretchRoutineId/stretchDurationSeconds/stretchItems ([{s: stretch id, t: seconds}],
//                          Σt must equal count) stored as one stretch_json column, see docs/stretch-mode-plan.md);
//                          mode "chase" also carries chasePeriod/chaseRival/chasePointsNeeded/chaseOvertaken/
//                          chaseRemaining/chaseFinalLead, stored as one chase_json column (0012_chase.sql);
//                          count is reps for pushups, pull-ups, squats, and situps, seconds held for planks, dead hangs and stretches,
//                          total raw reps across all three exercises for Holland, squats+pushups for Chain of
//                          Pain (plank has its own chainOfPainPlankSeconds field instead), seconds held in
//                          band for Pulse (mode: "pulse" — the actual rep count lives in pulseReps instead);
//                          hollandDifficulty/hollandPullups/hollandPushups/hollandSquats: Holland-mode-only —
//                          "normal"/"medium"/"hard" and the nonnegative-integer per-exercise component reps,
//                          which must sum to `count` (aggregate consistency, enforced server-side);
//                          hollandCycles/hollandCircuits/hollandAchievement: Holland-mode-only — normalized
//                          cycles (server-derived from count, not client-trusted), full physical circuits
//                          completed, and "holland27" once 27.0 normalized cycles is reached;
//                          chainOfPainSquats/chainOfPainPushups/chainOfPainPlankSeconds: Chain of Pain-only —
//                          nonnegative-integer per-exercise totals; squats+pushups must sum to `count`
//                          (same aggregate-consistency rule as Holland); chainOfPainSegments is the raw count
//                          of fully-completed (timer-expired) segments, chainOfPainCycles is that divided by
//                          3 (server-derived, not client-trusted) — a segment-granular fractional cycle value;
//                          chainOfPainDurationSeconds is the fixed per-segment duration picked (30/60/150/300);
//                          kettlebellWorkoutId/kettlebellSets/kettlebellDurationSeconds: Kettlebell-only — the
//                          preset id, the compact per-set log ({e,r,k,t,s,a,w,b,d}; see modes/kettlebell.js),
//                          and wall-clock seconds; count must equal the logged reps; kettlebellVolumeLbs is
//                          server-derived (Σ reps × weight × bells). Stored as one kettlebell_json column;
//                          rawCount/weightLbs are optional weighted-mode transparency fields — the actual
//                          physical reps and added weight behind an already-scaled-up `count`;
//                          mode: omit for Classic, "countdown", "cards", "dice", "ladder", "fortune", "chase",
//                          "pyramid", "pulse", or "cock" for the other pushup modes — logged identically to
//                          Classic otherwise, this is just a tag;
//                          ladderMaxRung: Ladder-mode-only — highest rung fully cleared that session;
//                          pyramidSize/pyramidDirection/pyramidPeakReached/pyramidCompleted: Pyramid-mode-only —
//                          the chosen base size (5/8/10/12/15), direction ("up"/"updown"), whether the apex was
//                          reached, and whether the full pattern was completed that session;
//                          pulseBandWidth/pulseBandLow/pulseBandHigh/pulseEndReason/pulseBreakRpm/pulseReps:
//                          Pulse-mode-only — the band-width tier played ("wide"/"standard"/"razor"), the rpm
//                          bounds locked in at start, how the run ended ("ceiling"/"floor"/"banked"), the rolling
//                          rpm at the moment of a ceiling/floor break (null when banked), and the actual rep count;
//                          cockResult/cockEndReason/cockMedianRpm/cockFinalCockRpm: Cock-mode-only — the pace-duel
//                          outcome ("win"/"loss"), how it ended ("nerve_zero"/"resolve_zero"/"fab_ahead"/
//                          "fab_behind"), the boy's historical median rpm locked in at start, and the bot's own
//                          pace at the moment the run ended;
//                          sessionProgression: optional compact, validated ten-second buckets used by the
//                          Session Detail interval graph (absent on historical sessions);
//                          modifier: cross-mode, any mode except Zen — how the pushup was physically executed
//                          ("standard", "wide", "close", "diamond", "staggered", "archer", "incline", "decline");
//                          fortuneChallengeId/fortuneGripSide: Fortune-Cookie-mode-only — which challenge was
//                          drawn, and (Staggered Grip only) which side was assigned)
//   POST /delete-user     -> { user } -> removes that user's D1 records
//   POST /delete-session  -> { id } -> removes a single D1 session
//   POST /set-avatar      -> { user, avatar } -> sets/overrides that user's avatar
//   POST /rename-user     -> { oldName, newName } -> renames a user across sessions,
//                             avatars, and challenge participant lists; rejects if
//                             newName collides with a different existing user
//   POST /join-challenge  -> { user, challengeId } -> adds user to that challenge's participant list
//   POST /create-challenge -> { title, tagline, emoji, goalType, goal, start, end, gradient?, createdBy }
//                              -> stores a user-created challenge in D1, server-assigns the id
//   POST /group-action -> { action, user, ... } -> create/join/leave/rename/promote/remove/delete
//                          a group (see groupAction below; docs/groups-plan.md). /data
//                          returns `groups` (with members + inviteCode) and each custom
//                          challenge's `visibility`/`groupId`; /create-challenge accepts
//                          visibility ("personal"/"group"/"public") + groupId
//   POST /horse-create -> { id?, word, sessionType, createdBy, players, timeLimitKey? } -> creates
//                          a Horse game; timeLimitKey is one of "24h"/"48h"/"72h"/"unlimited"
//                          (defaults to "unlimited" if omitted/unrecognized)
//   POST /horse-join   -> { gameId, user } -> joins an Open game's lobby (max 8, before start)
//   POST /horse-start  -> { gameId, user } -> host starts an Open game once 1+ challenger has
//                          joined; locks the roster (horse-join rejects after this)
//   POST /horse-cancel -> { gameId, user } -> host cancels an Open game before starting it
//   POST /horse-turn   -> { gameId, user, reps, modifier? } -> applies the current player's
//                          completed set; modifier is recorded as the new target's
//                          targetModifier, which the next player has to match. A set that
//                          meets/beats an existing bar leaves the game on pendingChoice
//                          instead of finalizing the target — see /horse-choose-target
//   POST /horse-choose-target -> { gameId, user, mode: "match"|"custom", customTarget? } ->
//                          resolves game.pendingChoice (only the shooter who beat the bar
//                          may call this); "match" forces the shooter's exact reps, "custom"
//                          sets any whole number from 1 up to those reps
//   POST /horse-tally  -> { gameId } -> once the match timer has expired, ends the game and
//                          crowns whoever has the fewest letters (ties share the win); any
//                          player may call this. Replaces the old per-turn 48h skip.
//   POST /horse-decline -> { gameId, user } -> removes an invited player who hasn't taken a set yet
//                          (voids the game if fewer than 2 players remain)
//   Async "Invite friends" Horse games are the reason /data below also returns `horseGames` —
//   see HORSE_PLAN.md. The rules engine (createHorseGame/applyTurn/chooseHorseTarget/
//   tallyGame/declinePlayer below) is a deliberate duplicate of horse.js: this file is deployed by
//   pasting it whole into the Cloudflare dashboard, so it can't import sibling modules.
//   Keep the two in sync — both are covered by tests (tests/horse-mode.test.js and
//   tests/worker-horse.test.js).
//   POST /react      -> { itemId, owners, user, emoji, on } -> adds (on: true) or removes an
//                          Activity Feed reaction (docs/activity-feed-plan.md). /data returns
//                          `reactions` + `reactionsEnabled` (false until 0011_reactions.sql runs).
//   POST /tow-create -> { id?, target, rounds, sessionType, createdBy, teams?, rosterSize? } ->
//                          creates a Tug of War game. Live/Online supply full team rosters up
//                          front (teams: { a: { name, players }, b: { name, players } }) and the
//                          game starts "active" immediately; Open supplies no teams (the host is
//                          auto-seated on team A) and the game starts "lobby" until /tow-start.
//   POST /tow-join     -> { gameId, user } -> joins an Open game's lobby, auto-balanced onto
//                          whichever team has fewer players, capped at rosterSize
//   POST /tow-cancel   -> { gameId, user } -> host cancels an Open game while still in lobby
//   POST /tow-start    -> { gameId, user } -> host starts an Open game early (or once full),
//                          locking the roster and moving it from "lobby" to "active"
//   POST /tow-turn     -> { gameId, user, reps } -> applies the current player's completed
//                          burst to their team's running total; ends the match instantly if
//                          either team reaches the target, otherwise advances the strictly
//                          alternating turn order (see turnSequenceForTowRound)
//   POST /tow-decline  -> { gameId, user } -> removes a player who hasn't taken a burst yet
//                          (voids the game if it empties their team)
//   Async Tug of War games are the reason /data below also returns `towGames`. The rules engine
//   (createTowGame/applyTowBurst/etc. below) is a deliberate duplicate of tug-of-war.js for the
//   same pasted-into-the-dashboard reason as Horse's. Keep the two in sync — both are covered by
//   tests (tests/tug-of-war-mode.test.js and tests/worker-tug-of-war.test.js).
//
// Required Worker binding/secrets/variables (set in the Cloudflare dashboard under
// Settings -> Variables and Secrets):
//   DB             (D1)      boys-pushup-bonanza database binding
//   APP_KEY        (secret)  any string; must match APP_KEY in app.js — a casual
//                            deterrent only, not real auth (it's visible in client source)
//   GEOAPIFY_API_KEY (secret) Geoapify Geocoding API key; never sent to the browser
//   ALLOWED_ORIGIN (var)     e.g. "https://heee.github.io" (or "*" to allow any origin)

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = corsHeaders(env);

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: cors });
    }

    if (url.pathname === "/data" && request.method === "GET") {
      try {
        const data = await fetchData(env.DB);
        return json(data, 200, cors);
      } catch (e) {
        return json({ error: e.message }, 502, cors);
      }
    }

    if (url.pathname === "/resolve-location" && request.method === "POST") {
      if (env.APP_KEY && request.headers.get("X-App-Key") !== env.APP_KEY) {
        return json({ error: "unauthorized" }, 401, cors);
      }
      if (!env.GEOAPIFY_API_KEY) return json({ error: "location service not configured" }, 503, cors);
      let body;
      try { body = await request.json(); } catch (e) {
        return json({ error: "invalid JSON body" }, 400, cors);
      }
      const latitude = Number(body?.latitude);
      const longitude = Number(body?.longitude);
      const accuracyM = Math.round(Number(body?.accuracyM));
      if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
          !Number.isFinite(longitude) || longitude < -180 || longitude > 180 ||
          !Number.isFinite(accuracyM) || accuracyM < 0 || accuracyM > 100000) {
        return json({ error: "invalid coordinates" }, 400, cors);
      }
      try {
        const endpoint = new URL("https://api.geoapify.com/v1/geocode/reverse");
        endpoint.searchParams.set("lat", String(latitude));
        endpoint.searchParams.set("lon", String(longitude));
        endpoint.searchParams.set("format", "json");
        endpoint.searchParams.set("lang", "en");
        endpoint.searchParams.set("limit", "1");
        endpoint.searchParams.set("apiKey", env.GEOAPIFY_API_KEY);
        const payload = await fetchGeoapify(endpoint);
        const raw = geoapifyRows(payload)[0];
        const location = sanitizeGeoapifyResult(raw, { accuracyM, allowNeighborhood: accuracyM <= 500 });
        if (!location) return json({ error: "location could not be resolved" }, 422, cors);
        return json({ location }, 200, cors);
      } catch (e) {
        return json({ error: "location service unavailable" }, 502, cors);
      }
    }

    if (url.pathname === "/search-location" && request.method === "POST") {
      if (env.APP_KEY && request.headers.get("X-App-Key") !== env.APP_KEY) {
        return json({ error: "unauthorized" }, 401, cors);
      }
      if (!env.GEOAPIFY_API_KEY) return json({ error: "location service not configured" }, 503, cors);
      let body;
      try { body = await request.json(); } catch (e) {
        return json({ error: "invalid JSON body" }, 400, cors);
      }
      const query = typeof body?.query === "string" ? body.query.trim().slice(0, 120) : "";
      if (query.length < 2) return json({ error: "invalid search query" }, 400, cors);
      try {
        const endpoint = new URL("https://api.geoapify.com/v1/geocode/search");
        endpoint.searchParams.set("text", query);
        endpoint.searchParams.set("format", "json");
        endpoint.searchParams.set("lang", "en");
        endpoint.searchParams.set("limit", "5");
        endpoint.searchParams.set("apiKey", env.GEOAPIFY_API_KEY);
        const payload = await fetchGeoapify(endpoint);
        const seen = new Set();
        const results = [];
        for (const row of geoapifyRows(payload)) {
          const location = sanitizeGeoapifyResult(row);
          if (!location) continue;
          const key = [location.neighborhood?.id, location.city?.id, location.country.id].filter(Boolean).join("|");
          if (seen.has(key)) continue;
          seen.add(key);
          results.push(location);
        }
        return json({ results }, 200, cors);
      } catch (e) {
        return json({ error: "location service unavailable" }, 502, cors);
      }
    }

    if (url.pathname === "/geocode-city" && request.method === "POST") {
      if (env.APP_KEY && request.headers.get("X-App-Key") !== env.APP_KEY) {
        return json({ error: "unauthorized" }, 401, cors);
      }
      if (!env.GEOAPIFY_API_KEY) return json({ error: "location service not configured" }, 503, cors);
      let body;
      try { body = await request.json(); } catch (e) {
        return json({ error: "invalid JSON body" }, 400, cors);
      }
      const query = typeof body?.query === "string" ? body.query.trim().slice(0, 120) : "";
      if (query.length < 2) return json({ error: "invalid search query" }, 400, cors);
      try {
        const endpoint = new URL("https://api.geoapify.com/v1/geocode/search");
        endpoint.searchParams.set("text", query);
        endpoint.searchParams.set("format", "json");
        endpoint.searchParams.set("lang", "en");
        endpoint.searchParams.set("limit", "1");
        endpoint.searchParams.set("apiKey", env.GEOAPIFY_API_KEY);
        const payload = await fetchGeoapify(endpoint);
        const raw = geoapifyRows(payload)[0];
        const coords = sanitizeGeoapifyCoords(raw);
        if (!coords) return json({ error: "location could not be resolved" }, 422, cors);
        return json(coords, 200, cors);
      } catch (e) {
        return json({ error: "location service unavailable" }, 502, cors);
      }
    }

    if (url.pathname === "/session" && request.method === "POST") {
      if (env.APP_KEY && request.headers.get("X-App-Key") !== env.APP_KEY) {
        return json({ error: "unauthorized" }, 401, cors);
      }
      let body;
      try {
        body = await request.json();
      } catch (e) {
        return json({ error: "invalid JSON body" }, 400, cors);
      }
      const session = validateSession(body);
      if (!session) return json({ error: "invalid session payload" }, 400, cors);

      try {
        await insertSession(env.DB, session);
        return json({ ok: true, session }, 200, cors);
      } catch (e) {
        return json({ error: e.message }, 502, cors);
      }
    }

    if (url.pathname === "/delete-user" && request.method === "POST") {
      if (env.APP_KEY && request.headers.get("X-App-Key") !== env.APP_KEY) {
        return json({ error: "unauthorized" }, 401, cors);
      }
      let body;
      try {
        body = await request.json();
      } catch (e) {
        return json({ error: "invalid JSON body" }, 400, cors);
      }
      const user = typeof body?.user === "string" ? body.user.trim().slice(0, 40) : "";
      if (!user) return json({ error: "invalid user" }, 400, cors);

      try {
        await deleteUser(env.DB, user);
        return json({ ok: true }, 200, cors);
      } catch (e) {
        return json({ error: e.message }, 502, cors);
      }
    }

    if (url.pathname === "/delete-session" && request.method === "POST") {
      if (env.APP_KEY && request.headers.get("X-App-Key") !== env.APP_KEY) {
        return json({ error: "unauthorized" }, 401, cors);
      }
      let body;
      try {
        body = await request.json();
      } catch (e) {
        return json({ error: "invalid JSON body" }, 400, cors);
      }
      const id = typeof body?.id === "string" ? body.id.trim().slice(0, 64) : "";
      if (!id) return json({ error: "invalid id" }, 400, cors);

      try {
        await deleteSession(env.DB, id);
        return json({ ok: true }, 200, cors);
      } catch (e) {
        return json({ error: e.message }, 502, cors);
      }
    }

    if (url.pathname === "/set-avatar" && request.method === "POST") {
      if (env.APP_KEY && request.headers.get("X-App-Key") !== env.APP_KEY) {
        return json({ error: "unauthorized" }, 401, cors);
      }
      let body;
      try {
        body = await request.json();
      } catch (e) {
        return json({ error: "invalid JSON body" }, 400, cors);
      }
      const user = typeof body?.user === "string" ? body.user.trim().slice(0, 40) : "";
      const avatar = typeof body?.avatar === "string" ? body.avatar.trim().slice(0, 20) : "";
      if (!user || !avatar) return json({ error: "invalid payload" }, 400, cors);

      try {
        await setAvatar(env.DB, user, avatar);
        return json({ ok: true }, 200, cors);
      } catch (e) {
        return json({ error: e.message }, 502, cors);
      }
    }

    if (url.pathname === "/set-goals" && request.method === "POST") {
      if (env.APP_KEY && request.headers.get("X-App-Key") !== env.APP_KEY) {
        return json({ error: "unauthorized" }, 401, cors);
      }
      let body;
      try {
        body = await request.json();
      } catch (e) {
        return json({ error: "invalid JSON body" }, 400, cors);
      }
      const user = typeof body?.user === "string" ? body.user.trim().slice(0, 40) : "";
      const goals = validateGoals(body?.goals);
      if (!user || !goals) return json({ error: "invalid payload" }, 400, cors);

      try {
        await setGoals(env.DB, user, goals);
        return json({ ok: true }, 200, cors);
      } catch (e) {
        return json({ error: e.message }, 502, cors);
      }
    }

    if (url.pathname === "/rename-user" && request.method === "POST") {
      if (env.APP_KEY && request.headers.get("X-App-Key") !== env.APP_KEY) {
        return json({ error: "unauthorized" }, 401, cors);
      }
      let body;
      try {
        body = await request.json();
      } catch (e) {
        return json({ error: "invalid JSON body" }, 400, cors);
      }
      const oldName = typeof body?.oldName === "string" ? body.oldName.trim().slice(0, 40) : "";
      const newName = typeof body?.newName === "string" ? body.newName.trim().slice(0, 40) : "";
      if (!oldName || !newName) return json({ error: "invalid payload" }, 400, cors);
      if (oldName === newName) return json({ ok: true }, 200, cors);

      try {
        await renameUser(env.DB, oldName, newName);
        return json({ ok: true }, 200, cors);
      } catch (e) {
        if (e instanceof RenameCollisionError) return json({ error: e.message }, 409, cors);
        return json({ error: e.message }, 502, cors);
      }
    }

    if (url.pathname === "/join-challenge" && request.method === "POST") {
      if (env.APP_KEY && request.headers.get("X-App-Key") !== env.APP_KEY) {
        return json({ error: "unauthorized" }, 401, cors);
      }
      let body;
      try {
        body = await request.json();
      } catch (e) {
        return json({ error: "invalid JSON body" }, 400, cors);
      }
      const user = typeof body?.user === "string" ? body.user.trim().slice(0, 40) : "";
      const challengeId = typeof body?.challengeId === "string" ? body.challengeId.trim().slice(0, 64) : "";
      if (!user || !challengeId || !/^[a-z0-9-]+$/.test(challengeId)) {
        return json({ error: "invalid payload" }, 400, cors);
      }

      try {
        await joinChallenge(env.DB, user, challengeId);
        return json({ ok: true }, 200, cors);
      } catch (e) {
        return json({ error: e.message }, 502, cors);
      }
    }

    if (url.pathname === "/react" && request.method === "POST") {
      if (env.APP_KEY && request.headers.get("X-App-Key") !== env.APP_KEY) {
        return json({ error: "unauthorized" }, 401, cors);
      }
      let body;
      try {
        body = await request.json();
      } catch (e) {
        return json({ error: "invalid JSON body" }, 400, cors);
      }
      const reaction = validateReaction(body);
      if (!reaction) return json({ error: "invalid payload" }, 400, cors);
      try {
        await setReaction(env.DB, reaction);
        return json({ ok: true }, 200, cors);
      } catch (e) {
        return json({ error: e.message }, 502, cors);
      }
    }

    if (url.pathname === "/create-challenge" && request.method === "POST") {
      if (env.APP_KEY && request.headers.get("X-App-Key") !== env.APP_KEY) {
        return json({ error: "unauthorized" }, 401, cors);
      }
      let body;
      try {
        body = await request.json();
      } catch (e) {
        return json({ error: "invalid JSON body" }, 400, cors);
      }
      const challenge = validateChallenge(body);
      if (!challenge) return json({ error: "invalid challenge payload" }, 400, cors);

      try {
        await assertChallengeScope(env.DB, challenge);
        await createChallenge(env.DB, challenge);
        return json({ ok: true, challenge }, 200, cors);
      } catch (e) {
        return json({ error: e.message }, 502, cors);
      }
    }

    if (url.pathname === "/group-action" && request.method === "POST") {
      if (env.APP_KEY && request.headers.get("X-App-Key") !== env.APP_KEY) {
        return json({ error: "unauthorized" }, 401, cors);
      }
      let body;
      try {
        body = await request.json();
      } catch (e) {
        return json({ error: "invalid JSON body" }, 400, cors);
      }
      try {
        const result = await groupAction(env.DB, body);
        return json({ ok: true, ...result }, 200, cors);
      } catch (e) {
        return json({ error: e.message }, e instanceof GroupError ? 400 : 502, cors);
      }
    }

    if (url.pathname === "/horse-create" && request.method === "POST") {
      if (env.APP_KEY && request.headers.get("X-App-Key") !== env.APP_KEY) {
        return json({ error: "unauthorized" }, 401, cors);
      }
      let body;
      try {
        body = await request.json();
      } catch (e) {
        return json({ error: "invalid JSON body" }, 400, cors);
      }
      const input = validateHorseCreate(body);
      if (!input) return json({ error: "invalid game payload" }, 400, cors);

      try {
        const game = withLobbyAudience(createHorseGame(input), input);
        await assertLobbyAudience(env.DB, game, input.createdBy);
        await upsertHorseGame(env.DB, game);
        return json({ ok: true, game }, 200, cors);
      } catch (e) {
        return json({ error: e.message }, 400, cors);
      }
    }

    if (url.pathname === "/horse-turn" && request.method === "POST") {
      if (env.APP_KEY && request.headers.get("X-App-Key") !== env.APP_KEY) {
        return json({ error: "unauthorized" }, 401, cors);
      }
      let body;
      try {
        body = await request.json();
      } catch (e) {
        return json({ error: "invalid JSON body" }, 400, cors);
      }
      const gameId = typeof body?.gameId === "string" ? body.gameId.trim().slice(0, 64) : "";
      const user = typeof body?.user === "string" ? body.user.trim().slice(0, 40) : "";
      const reps = Math.floor(Number(body?.reps));
      const modifier = VALID_MODIFIERS.includes(body?.modifier) ? body.modifier : null;
      if (!gameId || !user || !Number.isFinite(reps) || reps < 0 || reps > 2000) {
        return json({ error: "invalid payload" }, 400, cors);
      }

      try {
        for (let attempt = 0; attempt < 3; attempt += 1) {
          const game = await loadHorseGame(env.DB, gameId);
          if (!game) return json({ error: "game not found" }, 404, cors);
          if (game.status !== "active") return json({ error: "game is not active" }, 409, cors);
          if (currentTurnPlayer(game) !== user) return json({ error: "not this player's turn" }, 403, cors);
          const updated = applyTurn(game, { user, reps, modifier, now: Date.now() });
          if (await replaceHorseGameIfUnchanged(env.DB, game, updated)) {
            return json({ ok: true, game: updated }, 200, cors);
          }
        }
        return json({ error: "game changed while posting the turn; try again" }, 409, cors);
      } catch (e) {
        return json({ error: e.message }, 502, cors);
      }
    }

    if (url.pathname === "/horse-choose-target" && request.method === "POST") {
      if (env.APP_KEY && request.headers.get("X-App-Key") !== env.APP_KEY) {
        return json({ error: "unauthorized" }, 401, cors);
      }
      let body;
      try {
        body = await request.json();
      } catch (e) {
        return json({ error: "invalid JSON body" }, 400, cors);
      }
      const gameId = typeof body?.gameId === "string" ? body.gameId.trim().slice(0, 64) : "";
      const user = typeof body?.user === "string" ? body.user.trim().slice(0, 40) : "";
      const mode = body?.mode === "custom" ? "custom" : body?.mode === "match" ? "match" : "";
      const customTarget = body?.customTarget;
      if (!gameId || !user || !mode) return json({ error: "invalid payload" }, 400, cors);

      try {
        for (let attempt = 0; attempt < 3; attempt += 1) {
          const game = await loadHorseGame(env.DB, gameId);
          if (!game) return json({ error: "game not found" }, 404, cors);
          if (game.status !== "active") return json({ error: "game is not active" }, 409, cors);
          if (!game.pendingChoice) return json({ error: "no target choice is pending" }, 409, cors);
          if (game.pendingChoice.user !== user) return json({ error: "not this player's choice to make" }, 403, cors);
          const updated = chooseHorseTarget(game, { user, mode, customTarget, now: Date.now() });
          if (await replaceHorseGameIfUnchanged(env.DB, game, updated)) {
            return json({ ok: true, game: updated }, 200, cors);
          }
        }
        return json({ error: "game changed while resolving the choice; try again" }, 409, cors);
      } catch (e) {
        return json({ error: e.message }, 400, cors);
      }
    }

    if (url.pathname === "/horse-join" && request.method === "POST") {
      if (env.APP_KEY && request.headers.get("X-App-Key") !== env.APP_KEY) {
        return json({ error: "unauthorized" }, 401, cors);
      }
      let body;
      try {
        body = await request.json();
      } catch (e) {
        return json({ error: "invalid JSON body" }, 400, cors);
      }
      const gameId = typeof body?.gameId === "string" ? body.gameId.trim().slice(0, 64) : "";
      const user = typeof body?.user === "string" ? body.user.trim().slice(0, 40) : "";
      if (!gameId || !user) return json({ error: "invalid payload" }, 400, cors);

      try {
        for (let attempt = 0; attempt < 3; attempt += 1) {
          const game = await loadHorseGame(env.DB, gameId);
          if (!game) return json({ error: "game not found" }, 404, cors);
          await assertLobbyAudience(env.DB, game, user);
          const updated = joinOpenPlayer(game, { user, now: Date.now() });
          if (updated === game || await replaceHorseGameIfUnchanged(env.DB, game, updated)) {
            return json({ ok: true, game: updated }, 200, cors);
          }
        }
        return json({ error: "game changed while joining; try again" }, 409, cors);
      } catch (e) {
        const status = /full|not active/i.test(e.message) ? 409 : 400;
        return json({ error: e.message }, status, cors);
      }
    }

    if (url.pathname === "/horse-start" && request.method === "POST") {
      if (env.APP_KEY && request.headers.get("X-App-Key") !== env.APP_KEY) {
        return json({ error: "unauthorized" }, 401, cors);
      }
      let body;
      try {
        body = await request.json();
      } catch (e) {
        return json({ error: "invalid JSON body" }, 400, cors);
      }
      const gameId = typeof body?.gameId === "string" ? body.gameId.trim().slice(0, 64) : "";
      const user = typeof body?.user === "string" ? body.user.trim().slice(0, 40) : "";
      if (!gameId || !user) return json({ error: "invalid payload" }, 400, cors);

      try {
        for (let attempt = 0; attempt < 3; attempt += 1) {
          const game = await loadHorseGame(env.DB, gameId);
          if (!game) return json({ error: "game not found" }, 404, cors);
          const updated = startOpenGame(game, { user, now: Date.now() });
          if (await replaceHorseGameIfUnchanged(env.DB, game, updated)) {
            return json({ ok: true, game: updated }, 200, cors);
          }
        }
        return json({ error: "game changed while starting; try again" }, 409, cors);
      } catch (e) {
        return json({ error: e.message }, /already started/i.test(e.message) ? 409 : 403, cors);
      }
    }

    if (url.pathname === "/horse-cancel" && request.method === "POST") {
      if (env.APP_KEY && request.headers.get("X-App-Key") !== env.APP_KEY) {
        return json({ error: "unauthorized" }, 401, cors);
      }
      let body;
      try {
        body = await request.json();
      } catch (e) {
        return json({ error: "invalid JSON body" }, 400, cors);
      }
      const gameId = typeof body?.gameId === "string" ? body.gameId.trim().slice(0, 64) : "";
      const user = typeof body?.user === "string" ? body.user.trim().slice(0, 40) : "";
      if (!gameId || !user) return json({ error: "invalid payload" }, 400, cors);

      try {
        for (let attempt = 0; attempt < 3; attempt += 1) {
          const game = await loadHorseGame(env.DB, gameId);
          if (!game) return json({ error: "game not found" }, 404, cors);
          const updated = cancelOpenGame(game, { user, now: Date.now() });
          if (await replaceHorseGameIfUnchanged(env.DB, game, updated)) {
            return json({ ok: true, game: updated }, 200, cors);
          }
        }
        return json({ error: "game changed while cancelling; try again" }, 409, cors);
      } catch (e) {
        return json({ error: e.message }, /already started|not active/i.test(e.message) ? 409 : 403, cors);
      }
    }

    if (url.pathname === "/horse-tally" && request.method === "POST") {
      if (env.APP_KEY && request.headers.get("X-App-Key") !== env.APP_KEY) {
        return json({ error: "unauthorized" }, 401, cors);
      }
      let body;
      try {
        body = await request.json();
      } catch (e) {
        return json({ error: "invalid JSON body" }, 400, cors);
      }
      const gameId = typeof body?.gameId === "string" ? body.gameId.trim().slice(0, 64) : "";
      if (!gameId) return json({ error: "invalid payload" }, 400, cors);

      try {
        const game = await loadHorseGame(env.DB, gameId);
        if (!game) return json({ error: "game not found" }, 404, cors);
        if (game.status !== "active") return json({ error: "game is not active" }, 409, cors);
        if (!isTimeUp(game, Date.now())) return json({ error: "timer has not expired yet" }, 409, cors);
        const updated = tallyGame(game, Date.now());
        await upsertHorseGame(env.DB, updated);
        return json({ ok: true, game: updated }, 200, cors);
      } catch (e) {
        return json({ error: e.message }, 502, cors);
      }
    }

    if (url.pathname === "/horse-decline" && request.method === "POST") {
      if (env.APP_KEY && request.headers.get("X-App-Key") !== env.APP_KEY) {
        return json({ error: "unauthorized" }, 401, cors);
      }
      let body;
      try {
        body = await request.json();
      } catch (e) {
        return json({ error: "invalid JSON body" }, 400, cors);
      }
      const gameId = typeof body?.gameId === "string" ? body.gameId.trim().slice(0, 64) : "";
      const user = typeof body?.user === "string" ? body.user.trim().slice(0, 40) : "";
      if (!gameId || !user) return json({ error: "invalid payload" }, 400, cors);

      try {
        const game = await loadHorseGame(env.DB, gameId);
        if (!game) return json({ error: "game not found" }, 404, cors);
        const updated = declinePlayer(game, { user, now: Date.now() });
        await upsertHorseGame(env.DB, updated);
        return json({ ok: true, game: updated }, 200, cors);
      } catch (e) {
        return json({ error: e.message }, 400, cors);
      }
    }

    if (url.pathname === "/tow-create" && request.method === "POST") {
      if (env.APP_KEY && request.headers.get("X-App-Key") !== env.APP_KEY) {
        return json({ error: "unauthorized" }, 401, cors);
      }
      let body;
      try {
        body = await request.json();
      } catch (e) {
        return json({ error: "invalid JSON body" }, 400, cors);
      }
      const input = validateTowCreate(body);
      if (!input) return json({ error: "invalid game payload" }, 400, cors);

      try {
        const game = withLobbyAudience(createTowGame(input), input);
        await assertLobbyAudience(env.DB, game, input.createdBy);
        await upsertTowGame(env.DB, game);
        return json({ ok: true, game }, 200, cors);
      } catch (e) {
        return json({ error: e.message }, 400, cors);
      }
    }

    if (url.pathname === "/tow-join" && request.method === "POST") {
      if (env.APP_KEY && request.headers.get("X-App-Key") !== env.APP_KEY) {
        return json({ error: "unauthorized" }, 401, cors);
      }
      let body;
      try {
        body = await request.json();
      } catch (e) {
        return json({ error: "invalid JSON body" }, 400, cors);
      }
      const gameId = typeof body?.gameId === "string" ? body.gameId.trim().slice(0, 64) : "";
      const user = typeof body?.user === "string" ? body.user.trim().slice(0, 40) : "";
      if (!gameId || !user) return json({ error: "invalid payload" }, 400, cors);

      try {
        for (let attempt = 0; attempt < 3; attempt += 1) {
          const game = await loadTowGame(env.DB, gameId);
          if (!game) return json({ error: "game not found" }, 404, cors);
          await assertLobbyAudience(env.DB, game, user);
          const updated = joinTowOpenPlayer(game, { user, now: Date.now() });
          if (updated === game || await replaceTowGameIfUnchanged(env.DB, game, updated)) {
            return json({ ok: true, game: updated }, 200, cors);
          }
        }
        return json({ error: "game changed while joining; try again" }, 409, cors);
      } catch (e) {
        const status = /full|no longer accepting/i.test(e.message) ? 409 : 400;
        return json({ error: e.message }, status, cors);
      }
    }

    if (url.pathname === "/tow-cancel" && request.method === "POST") {
      if (env.APP_KEY && request.headers.get("X-App-Key") !== env.APP_KEY) {
        return json({ error: "unauthorized" }, 401, cors);
      }
      let body;
      try {
        body = await request.json();
      } catch (e) {
        return json({ error: "invalid JSON body" }, 400, cors);
      }
      const gameId = typeof body?.gameId === "string" ? body.gameId.trim().slice(0, 64) : "";
      const user = typeof body?.user === "string" ? body.user.trim().slice(0, 40) : "";
      if (!gameId || !user) return json({ error: "invalid payload" }, 400, cors);

      try {
        for (let attempt = 0; attempt < 3; attempt += 1) {
          const game = await loadTowGame(env.DB, gameId);
          if (!game) return json({ error: "game not found" }, 404, cors);
          const updated = cancelTowOpenGame(game, { user, now: Date.now() });
          if (await replaceTowGameIfUnchanged(env.DB, game, updated)) {
            return json({ ok: true, game: updated }, 200, cors);
          }
        }
        return json({ error: "game changed while cancelling; try again" }, 409, cors);
      } catch (e) {
        return json({ error: e.message }, /already started/i.test(e.message) ? 409 : 403, cors);
      }
    }

    if (url.pathname === "/tow-start" && request.method === "POST") {
      if (env.APP_KEY && request.headers.get("X-App-Key") !== env.APP_KEY) {
        return json({ error: "unauthorized" }, 401, cors);
      }
      let body;
      try {
        body = await request.json();
      } catch (e) {
        return json({ error: "invalid JSON body" }, 400, cors);
      }
      const gameId = typeof body?.gameId === "string" ? body.gameId.trim().slice(0, 64) : "";
      const user = typeof body?.user === "string" ? body.user.trim().slice(0, 40) : "";
      if (!gameId || !user) return json({ error: "invalid payload" }, 400, cors);

      try {
        for (let attempt = 0; attempt < 3; attempt += 1) {
          const game = await loadTowGame(env.DB, gameId);
          if (!game) return json({ error: "game not found" }, 404, cors);
          const updated = startTowOpenMatch(game, { user, now: Date.now() });
          if (await replaceTowGameIfUnchanged(env.DB, game, updated)) {
            return json({ ok: true, game: updated }, 200, cors);
          }
        }
        return json({ error: "game changed while starting; try again" }, 409, cors);
      } catch (e) {
        return json({ error: e.message }, /already started/i.test(e.message) ? 409 : 403, cors);
      }
    }

    if (url.pathname === "/tow-turn" && request.method === "POST") {
      if (env.APP_KEY && request.headers.get("X-App-Key") !== env.APP_KEY) {
        return json({ error: "unauthorized" }, 401, cors);
      }
      let body;
      try {
        body = await request.json();
      } catch (e) {
        return json({ error: "invalid JSON body" }, 400, cors);
      }
      const gameId = typeof body?.gameId === "string" ? body.gameId.trim().slice(0, 64) : "";
      const user = typeof body?.user === "string" ? body.user.trim().slice(0, 40) : "";
      const reps = Math.floor(Number(body?.reps));
      if (!gameId || !user || !Number.isFinite(reps) || reps < 0 || reps > 2000) {
        return json({ error: "invalid payload" }, 400, cors);
      }

      try {
        for (let attempt = 0; attempt < 3; attempt += 1) {
          const game = await loadTowGame(env.DB, gameId);
          if (!game) return json({ error: "game not found" }, 404, cors);
          if (game.status !== "active") return json({ error: "game is not active" }, 409, cors);
          if (currentTowTurnPlayer(game) !== user) return json({ error: "not this player's turn" }, 403, cors);
          const updated = applyTowBurst(game, { user, reps, now: Date.now() });
          if (await replaceTowGameIfUnchanged(env.DB, game, updated)) {
            return json({ ok: true, game: updated }, 200, cors);
          }
        }
        return json({ error: "game changed while posting the burst; try again" }, 409, cors);
      } catch (e) {
        return json({ error: e.message }, 502, cors);
      }
    }

    if (url.pathname === "/tow-decline" && request.method === "POST") {
      if (env.APP_KEY && request.headers.get("X-App-Key") !== env.APP_KEY) {
        return json({ error: "unauthorized" }, 401, cors);
      }
      let body;
      try {
        body = await request.json();
      } catch (e) {
        return json({ error: "invalid JSON body" }, 400, cors);
      }
      const gameId = typeof body?.gameId === "string" ? body.gameId.trim().slice(0, 64) : "";
      const user = typeof body?.user === "string" ? body.user.trim().slice(0, 40) : "";
      if (!gameId || !user) return json({ error: "invalid payload" }, 400, cors);

      try {
        const game = await loadTowGame(env.DB, gameId);
        if (!game) return json({ error: "game not found" }, 404, cors);
        const updated = declineTowPlayer(game, { user, now: Date.now() });
        await upsertTowGame(env.DB, updated);
        return json({ ok: true, game: updated }, 200, cors);
      } catch (e) {
        return json({ error: e.message }, 400, cors);
      }
    }

    return json({ error: "not found" }, 404, cors);
  },
};

function corsHeaders(env) {
  return {
    "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-App-Key",
  };
}

function json(obj, status, cors) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json", ...cors },
  });
}

// Cross-mode Modifier ids (how a pushup is physically executed) — module
// scope so both validateSession and the /horse-turn handler can reuse it.
const VALID_MODIFIERS = ["standard", "wide", "close", "diamond", "staggered", "archer", "incline", "decline",
  "plank-standard", "plank-high", "plank-side", "plank-rkc", "plank-longlever", "plank-taps",
  "crunch-standard", "crunch-crossbody", "crunch-pause", "crunch-weighted",
  "pullup-overhand", "pullup-chinup", "pullup-neutral", "pullup-lsit", "pullup-weighted",
  "dip-chest-lean", "dip-upright", "dip-weighted", "dip-negative", "dip-pause",
  "squat-standard", "squat-sumo", "squat-narrow", "squat-pause", "squat-jump",
  "deadhang-passive", "deadhang-active", "deadhang-mixed", "deadhang-towel"];

function sanitizeSessionProgression(raw, session) {
  if (!raw || raw.v !== 1 || raw.i !== 10 || !Array.isArray(raw.b) || raw.b.length < 1 || raw.b.length > 1080) return null;
  const validCount = (value) => Number.isInteger(value) && value >= 0 && value <= 2000;
  const expectedKind = session.type === "holland" ? "holland"
    : session.type === "plank" ? "plank"
      : session.mode === "pulse" ? "pulse" : "reps";
  if (raw.k !== expectedKind) return null;
  if (raw.k === "holland") {
    if (!raw.b.every((bucket) => Array.isArray(bucket) && bucket.length === 3 && bucket.every(validCount))) return null;
    const totals = raw.b.reduce((sum, bucket) => [sum[0] + bucket[0], sum[1] + bucket[1], sum[2] + bucket[2]], [0, 0, 0]);
    if (totals[0] !== session.hollandPullups || totals[1] !== session.hollandPushups || totals[2] !== session.hollandSquats) return null;
  } else {
    if (!raw.b.every(validCount)) return null;
    const total = raw.b.reduce((sum, value) => sum + value, 0);
    const expected = raw.k === "pulse" ? session.pulseReps : raw.k === "plank" ? session.count : (session.rawCount ?? session.count);
    if (total !== expected) return null;
  }
  return { v: 1, i: 10, k: raw.k, b: raw.b };
}

function sanitizeKettlebell(body, count) {
  const workoutId = typeof body.kettlebellWorkoutId === "string" && /^[a-z0-9-]{1,40}$/.test(body.kettlebellWorkoutId) ? body.kettlebellWorkoutId : null;
  const durationSeconds = Math.floor(Number(body.kettlebellDurationSeconds));
  if (!workoutId || !Array.isArray(body.kettlebellSets) || body.kettlebellSets.length < 1 || body.kettlebellSets.length > 100) return null;
  if (!Number.isFinite(durationSeconds) || durationSeconds < 0 || durationSeconds > 4 * 3600) return null;
  const smallInt = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
  const nullableInt = (n, max) => n === null || smallInt(n, max);
  const sets = [];
  let reps = 0;
  let volumeLbs = 0;
  for (const raw of body.kettlebellSets) {
    if (!raw || typeof raw !== "object") return null;
    const set = { e: raw.e, r: raw.r, k: raw.k, t: raw.t ?? null, s: raw.s ?? null, a: raw.a ?? null, w: raw.w, b: raw.b, d: raw.d };
    if (typeof set.e !== "string" || !/^[a-z0-9-]{1,40}$/.test(set.e)) return null;
    if (!["reps", "max", "hold"].includes(set.k)) return null;
    if (!smallInt(set.r, 100) || !nullableInt(set.t, 1000) || !nullableInt(set.s, 1000) || !smallInt(set.w, 1000) || !smallInt(set.d, 3600)) return null;
    if (set.b !== 1 && set.b !== 2) return null;
    if (set.k === "hold" ? set.a !== null : !smallInt(set.a, 1000)) return null;
    reps += set.a || 0;
    volumeLbs += (set.a || 0) * set.w * set.b;
    sets.push(set);
  }
  if (reps !== count) return null;
  return { kettlebellWorkoutId: workoutId, kettlebellVolumeLbs: volumeLbs, kettlebellDurationSeconds: durationSeconds, kettlebellSets: sets };
}

export function sanitizeGrip(body) {
  const duration = Math.floor(Number(body.gripDurationSeconds));
  if (!Number.isFinite(duration) || duration < 1 || duration > 4 * 3600) return null;
  const laps = Array.isArray(body.gripLaps) ? body.gripLaps : [];
  if (laps.length > 200 || !laps.every((n) => Number.isInteger(n) && n >= 0 && n <= 4 * 3600)) return null;
  const suggested = Math.floor(Number(body.gripSuggested));
  return {
    gripDurationSeconds: duration,
    gripLaps: laps,
    ...(body.gripTrainer === "ring" ? { gripTrainer: "ring" } : {}),
    ...(Number.isFinite(suggested) && suggested >= 0 && suggested <= 100000 ? { gripSuggested: suggested } : {}),
  };
}

// Chase mode's result (docs/activity-feed-plan.md): which period's #1 was
// targeted, the rival being chased, and whether they were passed. Stored as
// one chase_json column (migrations/0012_chase.sql).
const CHASE_PERIOD_IDS = ["day", "week", "month", "quarter", "year"];
export function sanitizeChase(body) {
  if (!CHASE_PERIOD_IDS.includes(body.chasePeriod)) return null;
  const int = (v, max) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n >= 0 && n <= max ? n : 0; };
  return {
    chasePeriod: body.chasePeriod,
    chaseRival: typeof body.chaseRival === "string" ? body.chaseRival.trim().slice(0, 40) : "",
    chasePointsNeeded: int(body.chasePointsNeeded, 100000),
    chaseOvertaken: body.chaseOvertaken === true,
    chaseRemaining: int(body.chaseRemaining, 100000),
    chaseFinalLead: int(body.chaseFinalLead, 100000),
  };
}

// Stretches mode (docs/stretch-mode-plan.md): the routine, wall-clock time
// and seconds held per stretch. Ids are validated by shape so new routines or
// stretches don't need a Worker redeploy. count (seconds held) must equal Σt.
const STRETCH_ID_RE = /^[a-z0-9-]{1,40}$/;
export function sanitizeStretch(body, count) {
  const routineId = typeof body.stretchRoutineId === "string" && STRETCH_ID_RE.test(body.stretchRoutineId) ? body.stretchRoutineId : null;
  const duration = Math.floor(Number(body.stretchDurationSeconds));
  if (!routineId || !Number.isFinite(duration) || duration < 1 || duration > 4 * 3600) return null;
  if (!Array.isArray(body.stretchItems) || body.stretchItems.length < 1 || body.stretchItems.length > 40) return null;
  const items = [];
  let held = 0;
  for (const raw of body.stretchItems) {
    const t = Number(raw?.t);
    if (typeof raw?.s !== "string" || !STRETCH_ID_RE.test(raw.s) || !Number.isInteger(t) || t < 1 || t > 2000) return null;
    items.push({ s: raw.s, t });
    held += t;
  }
  if (held !== count) return null;
  return { stretchRoutineId: routineId, stretchDurationSeconds: duration, stretchItems: items };
}

export function validateSession(body) {
  if (!body || typeof body !== "object") return null;
  const user = String(body.user || "").trim().slice(0, 40);
  const count = Math.floor(Number(body.count));
  if (!user) return null;
  // Stretches count seconds held, and a long routine can pass 2000 s.
  if (!Number.isFinite(count) || count <= 0 || count > (body.type === "stretch" ? 4 * 3600 : 2000)) return null;

  const id = typeof body.id === "string" && body.id.length > 0 && body.id.length <= 64
    ? body.id
    : crypto.randomUUID();

  let timestamp = typeof body.timestamp === "string" ? body.timestamp : "";
  if (!timestamp || isNaN(new Date(timestamp).getTime())) {
    timestamp = new Date().toISOString();
  }

  const session = { id, user, timestamp, count };
  if (typeof body.avatar === "string" && body.avatar.length > 0 && body.avatar.length <= 20) {
    session.avatar = body.avatar;
  }
  if (typeof body.startedAt === "string" && !isNaN(new Date(body.startedAt).getTime())) {
    session.startedAt = body.startedAt;
  }
  if (body.type === "plank" || body.type === "deadhang" || body.type === "pullup" || body.type === "dip" || body.type === "squat" || body.type === "situp" || body.type === "holland" || body.type === "chainofpain" || body.type === "kettlebell" || body.type === "grip" || body.type === "stretch") {
    session.type = body.type;
  }
  // Kettlebell's own fields (see docs/kettlebell-mode-plan.md): the set log is
  // user-confirmed (timer-driven, no camera). Workout ids are validated by
  // shape only so new presets don't need a Worker redeploy. `count` must equal
  // the logged reps and the volume is re-derived here, never client-trusted.
  if (body.type === "kettlebell") {
    const kettlebell = sanitizeKettlebell(body, count);
    if (!kettlebell) return null;
    Object.assign(session, kettlebell);
  }
  // Grip's own fields: wall-clock duration, per-hand lap splits, and the
  // suggestion shown before the player confirmed `count`. The duration is
  // what the client's learned seconds-per-squeeze rate is derived from.
  if (body.type === "grip") {
    const grip = sanitizeGrip(body);
    if (!grip) return null;
    Object.assign(session, grip);
  }
  if (body.type === "stretch") {
    const stretch = sanitizeStretch(body, count);
    if (!stretch) return null;
    Object.assign(session, stretch);
  }
  // Holland mode's own fields: difficulty catalog + per-exercise component
  // reps that also feed the existing pull-up/pushup/squat aggregations
  // client-side. Reject the whole session (not just the extra fields) if the
  // difficulty is unrecognized or the components don't sum to `count` —
  // partial/inconsistent Holland data is worse than none, since it would
  // silently under- or double-count reps in those shared aggregations.
  if (body.type === "holland") {
    const HOLLAND_VALID_DIFFICULTIES = ["normal", "medium", "hard"];
    const validComponent = (n) => Number.isFinite(n) && n >= 0 && n <= 100000;
    const difficulty = HOLLAND_VALID_DIFFICULTIES.includes(body.hollandDifficulty) ? body.hollandDifficulty : null;
    const pullups = Math.floor(Number(body.hollandPullups));
    const pushups = Math.floor(Number(body.hollandPushups));
    const squats = Math.floor(Number(body.hollandSquats));
    if (!difficulty || !validComponent(pullups) || !validComponent(pushups) || !validComponent(squats)) return null;
    if (pullups + pushups + squats !== count) return null;
    session.hollandDifficulty = difficulty;
    session.hollandPullups = pullups;
    session.hollandPushups = pushups;
    session.hollandSquats = squats;
    session.hollandCycles = count / 30;
    const circuits = Math.floor(Number(body.hollandCircuits));
    if (Number.isFinite(circuits) && circuits >= 0 && circuits <= 100000) session.hollandCircuits = circuits;
    if (body.hollandAchievement === "holland27") session.hollandAchievement = "holland27";
  }
  // Chain of Pain's own fields: same aggregate-consistency shape as Holland
  // (component reps must sum to `count`) but time-driven — segments/cycles
  // are derived server-side from the completed-segment count, not trusted
  // from the client, and the duration must be one of the fixed picker values.
  if (body.type === "chainofpain") {
    const validComponent = (n) => Number.isFinite(n) && n >= 0 && n <= 100000;
    const squats = Math.floor(Number(body.chainOfPainSquats));
    const pushups = Math.floor(Number(body.chainOfPainPushups));
    const plankSeconds = Math.floor(Number(body.chainOfPainPlankSeconds));
    if (!validComponent(squats) || !validComponent(pushups) || !validComponent(plankSeconds)) return null;
    if (squats + pushups !== count) return null;
    const segments = Math.floor(Number(body.chainOfPainSegments));
    if (!Number.isFinite(segments) || segments < 0 || segments > 100000) return null;
    const VALID_CHAIN_OF_PAIN_DURATIONS = [30, 60, 150, 300];
    const durationSeconds = Math.floor(Number(body.chainOfPainDurationSeconds));
    if (!VALID_CHAIN_OF_PAIN_DURATIONS.includes(durationSeconds)) return null;
    session.chainOfPainSquats = squats;
    session.chainOfPainPushups = pushups;
    session.chainOfPainPlankSeconds = plankSeconds;
    session.chainOfPainSegments = segments;
    session.chainOfPainCycles = segments / 3;
    session.chainOfPainDurationSeconds = durationSeconds;
  }
  // Weighted-mode transparency fields: the raw physical rep count and the
  // added weight used to scale it up into `count`. Optional and pushup-only.
  const rawCount = Math.floor(Number(body.rawCount));
  if (Number.isFinite(rawCount) && rawCount > 0 && rawCount <= 2000) {
    session.rawCount = rawCount;
  }
  const weightLbs = Math.floor(Number(body.weightLbs));
  if (Number.isFinite(weightLbs) && weightLbs >= 0 && weightLbs <= 1000) {
    session.weightLbs = weightLbs;
  }
  const VALID_MODES = ["countdown", "cards", "poker", "dice", "ladder", "fortune", "chase", "pyramid", "zen", "sharpshooter", "wheel", "pulse", "cock"];
  if (VALID_MODES.includes(body.mode)) session.mode = body.mode;
  if (body.mode === "chase") {
    const chase = sanitizeChase(body);
    if (chase) Object.assign(session, chase);
  }
  // Ladder mode's own record field: the highest rung fully cleared that session.
  const ladderMaxRung = Math.floor(Number(body.ladderMaxRung));
  if (Number.isFinite(ladderMaxRung) && ladderMaxRung > 0 && ladderMaxRung <= 2000) {
    session.ladderMaxRung = ladderMaxRung;
  }
  // Pyramid mode's own fields: which size/direction tier was chosen and
  // whether the apex/full pattern was reached that session.
  if (body.mode === "pyramid") {
    const PYRAMID_VALID_SIZES = [5, 8, 10, 12, 15];
    const pyramidSize = Math.floor(Number(body.pyramidSize));
    if (PYRAMID_VALID_SIZES.includes(pyramidSize)) session.pyramidSize = pyramidSize;
    if (body.pyramidDirection === "up" || body.pyramidDirection === "updown") {
      session.pyramidDirection = body.pyramidDirection;
    }
    if (typeof body.pyramidPeakReached === "boolean") session.pyramidPeakReached = body.pyramidPeakReached;
    if (typeof body.pyramidCompleted === "boolean") session.pyramidCompleted = body.pyramidCompleted;
  }
  // Pulse mode's own fields: `count` above is already seconds held in band
  // (mirroring Plank's overload of the same field), so the actual rep count
  // is carried separately here. Reject the whole session if the band width
  // or end reason is missing/unrecognized — that data can't be reconstructed
  // after the fact and is required for the leaderboard/results to make sense.
  if (body.mode === "pulse") {
    const PULSE_VALID_WIDTHS = ["wide", "standard", "razor"];
    const PULSE_VALID_END_REASONS = ["ceiling", "floor", "banked"];
    const bandWidth = PULSE_VALID_WIDTHS.includes(body.pulseBandWidth) ? body.pulseBandWidth : null;
    const endReason = PULSE_VALID_END_REASONS.includes(body.pulseEndReason) ? body.pulseEndReason : null;
    const bandLow = Math.round(Number(body.pulseBandLow));
    const bandHigh = Math.round(Number(body.pulseBandHigh));
    const reps = Math.floor(Number(body.pulseReps));
    const validBand = Number.isFinite(bandLow) && Number.isFinite(bandHigh) && bandLow >= 0 && bandHigh > bandLow && bandHigh <= 500;
    const validReps = Number.isFinite(reps) && reps >= 0 && reps <= 5000;
    if (!bandWidth || !endReason || !validBand || !validReps) return null;
    session.pulseBandWidth = bandWidth;
    session.pulseBandLow = bandLow;
    session.pulseBandHigh = bandHigh;
    session.pulseEndReason = endReason;
    session.pulseReps = reps;
    if (endReason !== "banked") {
      const breakRpm = Math.round(Number(body.pulseBreakRpm));
      if (Number.isFinite(breakRpm) && breakRpm >= 0 && breakRpm <= 500) session.pulseBreakRpm = breakRpm;
    }
  }
  // Cock mode's own fields: the pace-duel outcome and how it ended. Reject
  // the whole session if the result/end-reason combo doesn't make sense —
  // this data can't be reconstructed after the fact (see docs/cock-mode-plan.md).
  if (body.mode === "cock") {
    const COCK_VALID_RESULTS = ["win", "loss"];
    const COCK_VALID_END_REASONS = ["nerve_zero", "resolve_zero", "fab_ahead", "fab_behind"];
    const COCK_WIN_REASONS = ["nerve_zero", "fab_ahead"];
    const COCK_LOSS_REASONS = ["resolve_zero", "fab_behind"];
    const result = COCK_VALID_RESULTS.includes(body.cockResult) ? body.cockResult : null;
    const endReason = COCK_VALID_END_REASONS.includes(body.cockEndReason) ? body.cockEndReason : null;
    const medianRpm = Math.round(Number(body.cockMedianRpm));
    const finalCockRpm = Math.round(Number(body.cockFinalCockRpm));
    const resultMatchesReason = result === "win" ? COCK_WIN_REASONS.includes(endReason) : result === "loss" ? COCK_LOSS_REASONS.includes(endReason) : false;
    const validMedian = Number.isFinite(medianRpm) && medianRpm >= 0 && medianRpm <= 500;
    const validFinalRpm = Number.isFinite(finalCockRpm) && finalCockRpm >= 0 && finalCockRpm <= 500;
    if (!result || !endReason || !resultMatchesReason || !validMedian || !validFinalRpm) return null;
    session.cockResult = result;
    session.cockEndReason = endReason;
    session.cockMedianRpm = medianRpm;
    session.cockFinalCockRpm = finalCockRpm;
  }
  if (body.mode === "poker") {
    const hands = Math.floor(Number(body.pokerHandsCompleted));
    const best = Math.floor(Number(body.pokerBestRank));
    const premium = Math.floor(Number(body.pokerPremiumHands));
    if (Number.isFinite(hands) && hands >= 0 && hands <= 500) session.pokerHandsCompleted = hands;
    if (Number.isFinite(best) && best >= 0 && best <= 9) session.pokerBestRank = best;
    if (Number.isFinite(premium) && premium >= 0 && premium <= 500) session.pokerPremiumHands = premium;
    if (Array.isArray(body.pokerHandRanks)) session.pokerHandRanks = body.pokerHandRanks.map(Number).filter((rank) => Number.isInteger(rank) && rank >= 0 && rank <= 9).slice(0, 500);
    if (Array.isArray(body.pokerAchievementsUnlocked)) session.pokerAchievementsUnlocked = body.pokerAchievementsUnlocked.filter((id) => typeof id === "string" && /^[a-z-]{1,30}$/.test(id)).slice(0, 9);
  }
  // Fortune Cookie's own fields: which challenge was drawn, and (Staggered
  // Grip only) which side was assigned — used client-side to balance sides
  // and avoid repetition over time, not for any server-side logic.
  if (typeof body.fortuneChallengeId === "string" && /^[a-z_]{1,40}$/.test(body.fortuneChallengeId)) {
    session.fortuneChallengeId = body.fortuneChallengeId;
  }
  if (body.fortuneGripSide === "left" || body.fortuneGripSide === "right") {
    session.fortuneGripSide = body.fortuneGripSide;
  }
  // Cross-mode Modifier (how the pushup was physically executed) — applies
  // to any mode except Zen. "random" never reaches here; the client always
  // resolves it to one of these concrete values first.
  if (body.mode !== "zen" && VALID_MODIFIERS.includes(body.modifier)) session.modifier = body.modifier;
  const location = sanitizeTerritoryLocation(body.location);
  if (location) session.location = location;
  if (body.sessionProgression !== undefined) {
    const progression = sanitizeSessionProgression(body.sessionProgression, session);
    if (!progression) return null;
    session.sessionProgression = progression;
  }
  return session;
}

async function fetchGeoapify(endpoint) {
  const response = await fetch(endpoint.toString(), { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`Geoapify request failed (${response.status})`);
  return response.json();
}

function geoapifyRows(payload) {
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload?.features)) return payload.features.map((feature) => feature?.properties || {});
  return [];
}

function cleanLocationText(value, maxLength) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function territorySlug(value) {
  return cleanLocationText(value, 100)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70) || "unknown";
}

function territoryId(level, parts) {
  return `${level}:${parts.map(territorySlug).join(":")}`.slice(0, 180);
}

export function sanitizeGeoapifyResult(raw, { accuracyM, allowNeighborhood = true, now = new Date() } = {}) {
  const data = raw?.properties && typeof raw.properties === "object" ? raw.properties : raw;
  if (!data || typeof data !== "object") return null;
  const countryName = cleanLocationText(data.country, 100);
  const countryCode = cleanLocationText(data.country_code, 2).toUpperCase();
  if (!countryName || !countryCode) return null;

  const cityName = cleanLocationText(data.city || data.town || data.village || data.municipality, 100);
  const neighborhoodName = allowNeighborhood
    ? cleanLocationText(data.neighbourhood || data.neighborhood || data.suburb || data.district, 100)
    : "";
  const stateName = cleanLocationText(data.state, 100);
  const location = {
    provider: "geoapify",
    country: {
      id: territoryId("country", [countryCode]),
      name: countryName,
      code: countryCode,
    },
    resolvedAt: now.toISOString(),
  };
  const sourceId = cleanLocationText(data.place_id || data.datasource?.raw?.osm_id, 180);
  if (sourceId) location.sourceId = sourceId;
  if (cityName) {
    location.city = {
      id: territoryId("city", [countryCode, stateName, cityName]),
      name: cityName,
    };
  }
  if (neighborhoodName && cityName && neighborhoodName.toLowerCase() !== cityName.toLowerCase()) {
    location.neighborhood = {
      id: territoryId("neighborhood", [countryCode, stateName, cityName, neighborhoodName]),
      name: neighborhoodName,
    };
  }
  const roundedAccuracy = Math.round(Number(accuracyM));
  if (Number.isFinite(roundedAccuracy) && roundedAccuracy >= 0 && roundedAccuracy <= 100000) {
    location.accuracyM = roundedAccuracy;
  }
  return location;
}

// Minimal sibling to sanitizeGeoapifyResult above — that one strips
// coordinates entirely (reverse/search-location never need to leak lat/lon
// to the client), but the group recap's miles-from-Houston tile needs
// exactly that and nothing else, so this returns only rounded coordinates.
function sanitizeGeoapifyCoords(raw) {
  const data = raw?.properties && typeof raw.properties === "object" ? raw.properties : raw;
  const lat = Number(data?.lat);
  const lon = Number(data?.lon);
  if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lon) || lon < -180 || lon > 180) return null;
  return { lat: Math.round(lat * 1000) / 1000, lon: Math.round(lon * 1000) / 1000 };
}

function cleanTerritory(value) {
  if (!value || typeof value !== "object") return null;
  const id = cleanLocationText(value.id, 180);
  const name = cleanLocationText(value.name, 100);
  return id && name ? { id, name } : null;
}

export function sanitizeTerritoryLocation(value) {
  if (!value || typeof value !== "object" || value.provider !== "geoapify") return null;
  const country = cleanTerritory(value.country);
  if (!country) return null;
  const location = { provider: "geoapify", country };
  const countryCode = cleanLocationText(value.country?.code, 2).toUpperCase();
  if (countryCode) location.country.code = countryCode;
  const sourceId = cleanLocationText(value.sourceId, 180);
  const city = cleanTerritory(value.city);
  const neighborhood = cleanTerritory(value.neighborhood);
  if (sourceId) location.sourceId = sourceId;
  if (city) location.city = city;
  if (neighborhood) location.neighborhood = neighborhood;
  const accuracyM = Math.round(Number(value.accuracyM));
  if (Number.isFinite(accuracyM) && accuracyM >= 0 && accuracyM <= 100000) location.accuracyM = accuracyM;
  const resolvedAt = cleanLocationText(value.resolvedAt, 40);
  if (resolvedAt && Number.isFinite(new Date(resolvedAt).getTime())) location.resolvedAt = resolvedAt;
  return location;
}

function isHexColor(s) {
  return typeof s === "string" && /^#[0-9a-fA-F]{6}$/.test(s);
}

function slugify(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
}

const GOAL_TYPES = ["pushups", "planks", "deadhang", "grip", "squats", "pullups", "dips", "situps"];
const GOAL_PERIODS = ["daily", "weekly", "monthly", "streak"];

function validateTypeGoal(value) {
  const period = GOAL_PERIODS.includes(value?.period) ? value.period : "daily";
  const target = Math.floor(Number(value?.target));
  return {
    enabled: Boolean(value?.enabled),
    period,
    target: Number.isFinite(target) && target > 0 && target <= 1000000 ? target : 0,
  };
}

function validateGoals(body) {
  if (!body || typeof body !== "object") return null;
  const result = {};
  for (const type of GOAL_TYPES) result[type] = validateTypeGoal(body[type]);
  return result;
}

function validateChallenge(body) {
  if (!body || typeof body !== "object") return null;
  const title = String(body.title || "").trim().slice(0, 60);
  const tagline = String(body.tagline || "").trim().slice(0, 200);
  const emoji = String(body.emoji || "").trim().slice(0, 8) || "🎯";
  const goalType = body.goalType === "collective" ? "collective" : "individual";
  const goal = Math.floor(Number(body.goal));
  const createdBy = String(body.createdBy || "").trim().slice(0, 40);
  if (!title || !tagline || !createdBy) return null;
  if (!Number.isFinite(goal) || goal <= 0 || goal > 100000) return null;

  const start = typeof body.start === "string" && !isNaN(new Date(body.start).getTime()) ? body.start : "";
  const end = typeof body.end === "string" && !isNaN(new Date(body.end).getTime()) ? body.end : "";
  if (!start || !end || new Date(end) < new Date(start)) return null;

  const gradient = Array.isArray(body.gradient) && body.gradient.length === 2 && body.gradient.every(isHexColor)
    ? body.gradient
    : ["#4a2a5e", "#e8762e"];

  const slug = slugify(title) || "challenge";
  const requestedId = typeof body.id === "string" && /^[a-z0-9-]{1,64}$/.test(body.id) ? body.id : "";
  const id = requestedId || `${slug}-${Date.now().toString(36)}`;

  // Scope (docs/groups-plan.md): personal = creator only, group = one
  // group's members, public = everyone. Omitted (older cached clients) =
  // public, matching what they did before groups existed.
  const visibility = ["personal", "group", "public"].includes(body.visibility) ? body.visibility : "public";
  const groupId = visibility === "group" && typeof body.groupId === "string" ? body.groupId.trim().slice(0, 40) : null;
  if (visibility === "group" && !groupId) return null;

  return { id, title, tagline, emoji, goalType, goal, start, end, gradient, createdBy, visibility, groupId };
}

class RenameCollisionError extends Error {}

// Thrown from inside a commitMutation mutator to signal /rename-user found
// the new name already taken — commitMutation's retry loop doesn't
// distinguish error types, so this still retries a few times against fresh
// data before surfacing, which is fine for a rare, non-hot-path action.
async function ensureUser(db, name) {
  await db.prepare("INSERT OR IGNORE INTO users (name) VALUES (?)").bind(name).run();
  return db.prepare("SELECT id FROM users WHERE name = ?").bind(name).first("id");
}

function parseStoredJson(value, fallback) {
  if (typeof value !== "string") return fallback;
  try { return JSON.parse(value); } catch { return fallback; }
}

export function sessionFromRow(row) {
  const session = { id: row.id, user: row.user, timestamp: row.timestamp, count: row.count };
  const fields = { avatar: "avatar", started_at: "startedAt", type: "type", raw_count: "rawCount", weight_lbs: "weightLbs", mode: "mode", ladder_max_rung: "ladderMaxRung", pyramid_size: "pyramidSize", pyramid_direction: "pyramidDirection", poker_hands_completed: "pokerHandsCompleted", poker_best_rank: "pokerBestRank", poker_premium_hands: "pokerPremiumHands", fortune_challenge_id: "fortuneChallengeId", fortune_grip_side: "fortuneGripSide", modifier: "modifier", holland_difficulty: "hollandDifficulty", holland_pullups: "hollandPullups", holland_pushups: "hollandPushups", holland_squats: "hollandSquats", holland_cycles: "hollandCycles", holland_circuits: "hollandCircuits", holland_achievement: "hollandAchievement", chain_of_pain_squats: "chainOfPainSquats", chain_of_pain_pushups: "chainOfPainPushups", chain_of_pain_plank_seconds: "chainOfPainPlankSeconds", chain_of_pain_segments: "chainOfPainSegments", chain_of_pain_duration_seconds: "chainOfPainDurationSeconds", pulse_band_width: "pulseBandWidth", pulse_band_low: "pulseBandLow", pulse_band_high: "pulseBandHigh", pulse_end_reason: "pulseEndReason", pulse_break_rpm: "pulseBreakRpm", pulse_reps: "pulseReps", cock_result: "cockResult", cock_end_reason: "cockEndReason", cock_median_rpm: "cockMedianRpm", cock_final_cock_rpm: "cockFinalCockRpm" };
  for (const [column, key] of Object.entries(fields)) if (row[column] !== null) session[key] = row[column];
  if (row.pyramid_peak_reached !== null) session.pyramidPeakReached = Boolean(row.pyramid_peak_reached);
  if (row.pyramid_completed !== null) session.pyramidCompleted = Boolean(row.pyramid_completed);
  if (row.poker_hand_ranks_json !== null) session.pokerHandRanks = parseStoredJson(row.poker_hand_ranks_json, []);
  if (row.poker_achievements_json !== null) session.pokerAchievementsUnlocked = parseStoredJson(row.poker_achievements_json, []);
  if (row.location_json !== null) session.location = parseStoredJson(row.location_json, undefined);
  if (row.session_progression_json !== null) session.sessionProgression = parseStoredJson(row.session_progression_json, undefined);
  if (session.type === "chainofpain" && Number.isInteger(session.chainOfPainSegments)) session.chainOfPainCycles = session.chainOfPainSegments / 3;
  if (row.kettlebell_json != null) {
    const kettlebell = parseStoredJson(row.kettlebell_json, null);
    if (kettlebell) {
      session.kettlebellWorkoutId = kettlebell.w;
      session.kettlebellVolumeLbs = kettlebell.v;
      session.kettlebellDurationSeconds = kettlebell.d;
      session.kettlebellSets = kettlebell.s;
    }
  }
  if (row.chase_json != null) {
    const chase = parseStoredJson(row.chase_json, null);
    if (chase) {
      session.chasePeriod = chase.p;
      session.chaseRival = chase.r || "";
      session.chasePointsNeeded = chase.n || 0;
      session.chaseOvertaken = chase.o === 1;
      session.chaseRemaining = chase.m || 0;
      session.chaseFinalLead = chase.l || 0;
    }
  }
  if (row.stretch_json != null) {
    const stretch = parseStoredJson(row.stretch_json, null);
    if (stretch) {
      session.stretchRoutineId = stretch.r;
      session.stretchDurationSeconds = stretch.d;
      session.stretchItems = stretch.i || [];
    }
  }
  if (row.grip_json != null) {
    const grip = parseStoredJson(row.grip_json, null);
    if (grip) {
      session.gripDurationSeconds = grip.d;
      session.gripLaps = grip.l || [];
      if (grip.e != null) session.gripSuggested = grip.e;
      if (grip.t) session.gripTrainer = grip.t;
    }
  }
  return session;
}

export async function fetchData(db) {
  if (!db) throw new Error("D1 database binding is not configured");
  const [sessionRows, avatarRows, membershipRows, challengeRows, horseGameRows, towGameRows, goalRows] = await db.batch([
    db.prepare("SELECT s.*, u.name AS user FROM sessions s JOIN users u ON u.id = s.user_id ORDER BY s.rowid"),
    db.prepare("SELECT u.name, a.avatar FROM avatars a JOIN users u ON u.id = a.user_id ORDER BY a.rowid"),
    db.prepare("SELECT m.challenge_id, u.name FROM challenge_memberships m JOIN users u ON u.id = m.user_id ORDER BY m.rowid"),
    db.prepare("SELECT * FROM custom_challenges ORDER BY rowid"),
    db.prepare("SELECT data_json FROM horse_games ORDER BY updated_at DESC LIMIT 50"),
    db.prepare("SELECT data_json FROM tow_games ORDER BY updated_at DESC LIMIT 50"),
    db.prepare("SELECT u.name, g.data_json FROM goals g JOIN users u ON u.id = g.user_id"),
  ]);
  const avatars = {};
  for (const row of avatarRows.results) avatars[row.name] = row.avatar;
  const challengeParticipants = {};
  for (const row of membershipRows.results) (challengeParticipants[row.challenge_id] ||= []).push(row.name);
  const { groupsEnabled, groups, scopes } = await fetchGroupData(db);
  const { reactionsEnabled, reactions } = await fetchReactionData(db);
  const challengeJoins = await fetchChallengeJoins(db);
  const customChallenges = challengeRows.results.map((row) => ({ id: row.id, title: row.title, tagline: row.tagline, emoji: row.emoji, goalType: row.goal_type, goal: row.goal, start: row.start, end: row.end, gradient: parseStoredJson(row.gradient_json, ["#4a2a5e", "#e8762e"]), createdBy: row.created_by, visibility: scopes[row.id]?.visibility || "personal", groupId: scopes[row.id]?.groupId || null }));
  const horseGames = horseGameRows.results.map((row) => parseStoredJson(row.data_json, null)).filter(Boolean);
  const towGames = towGameRows.results.map((row) => parseStoredJson(row.data_json, null)).filter(Boolean);
  const goals = {};
  for (const row of goalRows.results) goals[row.name] = parseStoredJson(row.data_json, null);
  return { sessions: sessionRows.results.map(sessionFromRow), avatars, challengeParticipants, customChallenges, horseGames, towGames, goals, groups, groupsEnabled, reactions, reactionsEnabled, challengeJoins };
}

async function loadHorseGame(db, id) {
  const row = await db.prepare("SELECT data_json FROM horse_games WHERE id = ?").bind(id).first();
  return row ? parseStoredJson(row.data_json, null) : null;
}

async function upsertHorseGame(db, game) {
  await db.prepare(
    "INSERT INTO horse_games (id, data_json, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET data_json = excluded.data_json, updated_at = CURRENT_TIMESTAMP"
  ).bind(game.id, JSON.stringify(game)).run();
}

async function loadTowGame(db, id) {
  const row = await db.prepare("SELECT data_json FROM tow_games WHERE id = ?").bind(id).first();
  return row ? parseStoredJson(row.data_json, null) : null;
}

async function upsertTowGame(db, game) {
  await db.prepare(
    "INSERT INTO tow_games (id, data_json, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET data_json = excluded.data_json, updated_at = CURRENT_TIMESTAMP"
  ).bind(game.id, JSON.stringify(game)).run();
}

// Same optimistic-concurrency pattern as replaceHorseGameIfUnchanged — Open
// joins/starts can race, so compare the exact JSON read above before
// replacing it; callers retry from fresh state on conflict.
async function replaceTowGameIfUnchanged(db, before, after) {
  const result = await db.prepare(
    "UPDATE tow_games SET data_json = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND data_json = ?"
  ).bind(JSON.stringify(after), before.id, JSON.stringify(before)).run();
  return Number(result.meta?.changes || 0) === 1;
}

export async function insertSession(db, session) {
  const userId = await ensureUser(db, session.user);
  await db.prepare(`INSERT OR IGNORE INTO sessions (id,user_id,timestamp,count,avatar,started_at,type,raw_count,weight_lbs,mode,ladder_max_rung,pyramid_size,pyramid_direction,pyramid_peak_reached,pyramid_completed,poker_hands_completed,poker_best_rank,poker_premium_hands,poker_hand_ranks_json,poker_achievements_json,fortune_challenge_id,fortune_grip_side,modifier,location_json,holland_difficulty,holland_pullups,holland_pushups,holland_squats,holland_cycles,holland_circuits,holland_achievement,pulse_band_width,pulse_band_low,pulse_band_high,pulse_end_reason,pulse_break_rpm,pulse_reps,cock_result,cock_end_reason,cock_median_rpm,cock_final_cock_rpm,session_progression_json,chain_of_pain_squats,chain_of_pain_pushups,chain_of_pain_plank_seconds,chain_of_pain_segments,chain_of_pain_duration_seconds,kettlebell_json) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(
    session.id, userId, session.timestamp, session.count, session.avatar ?? null, session.startedAt ?? null, session.type ?? null, session.rawCount ?? null, session.weightLbs ?? null, session.mode ?? null, session.ladderMaxRung ?? null, session.pyramidSize ?? null, session.pyramidDirection ?? null, session.pyramidPeakReached === undefined ? null : Number(session.pyramidPeakReached), session.pyramidCompleted === undefined ? null : Number(session.pyramidCompleted), session.pokerHandsCompleted ?? null, session.pokerBestRank ?? null, session.pokerPremiumHands ?? null, session.pokerHandRanks ? JSON.stringify(session.pokerHandRanks) : null, session.pokerAchievementsUnlocked ? JSON.stringify(session.pokerAchievementsUnlocked) : null, session.fortuneChallengeId ?? null, session.fortuneGripSide ?? null, session.modifier ?? null, session.location ? JSON.stringify(session.location) : null, session.hollandDifficulty ?? null, session.hollandPullups ?? null, session.hollandPushups ?? null, session.hollandSquats ?? null, session.hollandCycles ?? null, session.hollandCircuits ?? null, session.hollandAchievement ?? null, session.pulseBandWidth ?? null, session.pulseBandLow ?? null, session.pulseBandHigh ?? null, session.pulseEndReason ?? null, session.pulseBreakRpm ?? null, session.pulseReps ?? null, session.cockResult ?? null, session.cockEndReason ?? null, session.cockMedianRpm ?? null, session.cockFinalCockRpm ?? null, session.sessionProgression ? JSON.stringify(session.sessionProgression) : null, session.chainOfPainSquats ?? null, session.chainOfPainPushups ?? null, session.chainOfPainPlankSeconds ?? null, session.chainOfPainSegments ?? null, session.chainOfPainDurationSeconds ?? null,
    session.type === "kettlebell" ? JSON.stringify({ w: session.kettlebellWorkoutId, v: session.kettlebellVolumeLbs, d: session.kettlebellDurationSeconds, s: session.kettlebellSets }) : null,
  ).run();
  // Separate write so a database without the grip_json column yet (pending
  // the manual ALTER TABLE, migrations/0010_grip.sql) still keeps the session.
  if (session.type === "grip") {
    try {
      await db.prepare("UPDATE sessions SET grip_json = ? WHERE id = ?")
        .bind(JSON.stringify({ d: session.gripDurationSeconds, l: session.gripLaps, e: session.gripSuggested ?? null, t: session.gripTrainer }), session.id)
        .run();
    } catch { /* column not migrated yet */ }
  }
  if (session.type === "stretch") {
    try {
      await db.prepare("UPDATE sessions SET stretch_json = ? WHERE id = ?")
        .bind(JSON.stringify({ r: session.stretchRoutineId, d: session.stretchDurationSeconds, i: session.stretchItems }), session.id)
        .run();
    } catch { /* column not migrated yet (0013_stretch.sql) */ }
  }
  if (session.mode === "chase" && session.chasePeriod) {
    try {
      await db.prepare("UPDATE sessions SET chase_json = ? WHERE id = ?")
        .bind(JSON.stringify({ p: session.chasePeriod, r: session.chaseRival, n: session.chasePointsNeeded, o: session.chaseOvertaken ? 1 : 0, m: session.chaseRemaining, l: session.chaseFinalLead }), session.id)
        .run();
    } catch { /* column not migrated yet (0012_chase.sql) */ }
  }
}

async function deleteUser(db, name) {
  const user = await db.prepare("SELECT id FROM users WHERE name = ?").bind(name).first();
  if (!user) return;
  // Tolerates a database without the 0009 groups migration yet.
  await db.prepare("DELETE FROM group_members WHERE user_id = ?").bind(user.id).run().catch(() => {});
  await db.prepare("DELETE FROM reactions WHERE user_id = ?").bind(user.id).run().catch(() => {});
  await db.batch([db.prepare("DELETE FROM challenge_memberships WHERE user_id = ?").bind(user.id), db.prepare("DELETE FROM avatars WHERE user_id = ?").bind(user.id), db.prepare("DELETE FROM goals WHERE user_id = ?").bind(user.id), db.prepare("DELETE FROM sessions WHERE user_id = ?").bind(user.id), db.prepare("DELETE FROM users WHERE id = ?").bind(user.id)]);
}

export async function deleteSession(db, id) {
  const row = await db.prepare("SELECT user_id FROM sessions WHERE id = ?").bind(id).first();
  if (!row) return;
  await db.prepare("DELETE FROM sessions WHERE id = ?").bind(id).run();
  await db.prepare(`DELETE FROM users WHERE id = ? AND NOT EXISTS (SELECT 1 FROM sessions WHERE user_id = ?) AND NOT EXISTS (SELECT 1 FROM avatars WHERE user_id = ?) AND NOT EXISTS (SELECT 1 FROM challenge_memberships WHERE user_id = ?) AND NOT EXISTS (SELECT 1 FROM group_members WHERE user_id = ?)`)
    .bind(row.user_id, row.user_id, row.user_id, row.user_id, row.user_id).run()
    .catch(() => db.prepare(`DELETE FROM users WHERE id = ? AND NOT EXISTS (SELECT 1 FROM sessions WHERE user_id = ?) AND NOT EXISTS (SELECT 1 FROM avatars WHERE user_id = ?) AND NOT EXISTS (SELECT 1 FROM challenge_memberships WHERE user_id = ?)`)
      .bind(row.user_id, row.user_id, row.user_id, row.user_id).run());
}

async function setAvatar(db, name, avatar) {
  const userId = await ensureUser(db, name);
  await db.prepare("INSERT INTO avatars (user_id, avatar) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET avatar = excluded.avatar").bind(userId, avatar).run();
}

async function setGoals(db, name, goals) {
  const userId = await ensureUser(db, name);
  await db.prepare("INSERT INTO goals (user_id, data_json) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET data_json = excluded.data_json").bind(userId, JSON.stringify(goals)).run();
}

async function renameUser(db, oldName, newName) {
  const [oldUser, newUser] = await Promise.all([db.prepare("SELECT id FROM users WHERE name = ?").bind(oldName).first(), db.prepare("SELECT id FROM users WHERE name = ?").bind(newName).first()]);
  if (!oldUser) return;
  if (newUser) throw new RenameCollisionError(`"${newName}" is already in use by someone else`);
  await db.prepare("UPDATE users SET name = ? WHERE id = ?").bind(newName, oldUser.id).run();
}

async function joinChallenge(db, name, challengeId) {
  const userId = await ensureUser(db, name);
  // joined_at arrives with 0011_reactions.sql; before that, insert without it.
  await db.prepare("INSERT OR IGNORE INTO challenge_memberships (challenge_id, user_id, joined_at) VALUES (?, ?, ?)").bind(challengeId, userId, new Date().toISOString()).run()
    .catch(() => db.prepare("INSERT OR IGNORE INTO challenge_memberships (challenge_id, user_id) VALUES (?, ?)").bind(challengeId, userId).run());
}

// ------------------- Activity Feed reactions -------------------
// docs/activity-feed-plan.md. Fixed emoji set; mirrors FEED_REACTIONS in feed.js.
export const FEED_REACTIONS = ["💪", "🔥", "😂", "👑", "😤", "👏", "💀", "🫡", "🐐", "🤡", "😮"];

export function validateReaction(body) {
  const itemId = typeof body?.itemId === "string" ? body.itemId.trim() : "";
  const user = typeof body?.user === "string" ? body.user.trim().slice(0, 40) : "";
  const emoji = typeof body?.emoji === "string" ? body.emoji : "";
  if (!itemId || itemId.length > 160 || !user || !FEED_REACTIONS.includes(emoji) || typeof body?.on !== "boolean") return null;
  const owners = Array.isArray(body.owners)
    ? body.owners.filter((n) => typeof n === "string" && n.trim()).map((n) => n.trim().slice(0, 40)).slice(0, 12)
    : [];
  return { itemId, user, emoji, on: body.on, owners };
}

export async function setReaction(db, { itemId, user, emoji, on, owners }) {
  const userId = await ensureUser(db, user);
  if (on) {
    await db.prepare("INSERT OR IGNORE INTO reactions (item_id, user_id, emoji, owners) VALUES (?, ?, ?, ?)").bind(itemId, userId, emoji, owners.join("|")).run();
  } else {
    await db.prepare("DELETE FROM reactions WHERE item_id = ? AND user_id = ? AND emoji = ?").bind(itemId, userId, emoji).run();
  }
}

// D1's CURRENT_TIMESTAMP is "YYYY-MM-DD HH:MM:SS" in UTC.
function d1TimestampMs(value) {
  if (typeof value !== "string") return 0;
  const t = Date.parse(value.includes("T") ? value : `${value.replace(" ", "T")}Z`);
  return Number.isFinite(t) ? t : 0;
}

// Kept out of fetchData's main batch so /data keeps working before 0011 runs.
async function fetchReactionData(db) {
  try {
    const rows = await db.prepare("SELECT r.item_id, r.emoji, r.owners, r.created_at, u.name FROM reactions r JOIN users u ON u.id = r.user_id ORDER BY r.created_at, r.rowid").all();
    return {
      reactionsEnabled: true,
      reactions: rows.results.map((r) => ({ itemId: r.item_id, user: r.name, emoji: r.emoji, owners: r.owners ? r.owners.split("|") : [], at: d1TimestampMs(r.created_at) })),
    };
  } catch (e) {
    return { reactionsEnabled: false, reactions: [] };
  }
}

async function fetchChallengeJoins(db) {
  try {
    const rows = await db.prepare("SELECT m.challenge_id, m.joined_at, u.name FROM challenge_memberships m JOIN users u ON u.id = m.user_id WHERE m.joined_at IS NOT NULL").all();
    return rows.results.map((r) => ({ challengeId: r.challenge_id, user: r.name, at: d1TimestampMs(r.joined_at) })).filter((j) => j.at);
  } catch (e) {
    return [];
  }
}

async function createChallenge(db, challenge) {
  await db.prepare(`INSERT OR IGNORE INTO custom_challenges (id,title,tagline,emoji,goal_type,goal,start,end,gradient_json,created_by) VALUES (?,?,?,?,?,?,?,?,?,?)`).bind(challenge.id, challenge.title, challenge.tagline, challenge.emoji, challenge.goalType, challenge.goal, challenge.start, challenge.end, JSON.stringify(challenge.gradient), challenge.createdBy).run();
  // Pre-migration (no challenge_scopes table) the challenge just stays unscoped.
  await db.prepare("INSERT OR IGNORE INTO challenge_scopes (challenge_id, visibility, group_id) VALUES (?, ?, ?)").bind(challenge.id, challenge.visibility, challenge.groupId).run().catch(() => {});
}

async function assertChallengeScope(db, challenge) {
  if (challenge.visibility !== "group") return;
  if (!(await groupRole(db, challenge.groupId, challenge.createdBy))) throw new GroupError("not a member of that group");
}

// ------------------- Groups -------------------
// docs/groups-plan.md. Membership is keyed by users.id, so /rename-user
// carries it along for free. One endpoint, many actions:
//   create  { user, name }                      -> { group } (caller = admin)
//   join    { user, code }                      -> { group }
//   leave   { user, groupId }                   -> last admin out promotes the
//                                                  longest-standing member; last
//                                                  member out deletes the group
//   rename  { user, groupId, name }             (admin)
//   promote { user, groupId, target }           (admin)
//   remove  { user, groupId, target }           (admin; not yourself — use leave)
//   delete  { user, groupId }                   (admin; its group challenges
//                                                  fall back to personal)

export class GroupError extends Error {}

const GROUP_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function randomGroupCode(random = Math.random) {
  return Array.from({ length: 6 }, () => GROUP_CODE_ALPHABET[Math.floor(random() * GROUP_CODE_ALPHABET.length)]).join("");
}

function cleanGroupName(value) {
  const name = typeof value === "string" ? value.trim().replace(/\s+/g, " ").slice(0, 40) : "";
  if (!name) throw new GroupError("invalid group name");
  return name;
}

function cleanUserName(value) {
  const name = typeof value === "string" ? value.trim().slice(0, 40) : "";
  if (!name) throw new GroupError("invalid user");
  return name;
}

async function groupRole(db, groupId, name) {
  return db.prepare("SELECT m.role FROM group_members m JOIN users u ON u.id = m.user_id WHERE m.group_id = ? AND u.name = ?")
    .bind(groupId, name).first("role");
}

async function loadGroup(db, groupId) {
  const group = await db.prepare("SELECT * FROM groups WHERE id = ?").bind(groupId).first();
  if (!group) return null;
  const members = await db.prepare("SELECT u.name, m.role, m.joined_at FROM group_members m JOIN users u ON u.id = m.user_id WHERE m.group_id = ? ORDER BY m.joined_at, m.rowid")
    .bind(groupId).all();
  return groupFromRows(group, members.results);
}

function groupFromRows(group, members) {
  return {
    id: group.id,
    name: group.name,
    inviteCode: group.invite_code,
    createdBy: group.created_by,
    createdAt: group.created_at,
    members: members.map((m) => ({ name: m.name, role: m.role, joinedAt: m.joined_at })),
  };
}

export async function groupAction(db, body) {
  const action = body?.action;
  const user = cleanUserName(body?.user);
  if (action === "create") {
    const name = cleanGroupName(body.name);
    const userId = await ensureUser(db, user);
    const id = `g-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    for (let attempt = 0; ; attempt++) {
      try {
        await db.batch([
          db.prepare("INSERT INTO groups (id, name, invite_code, created_by) VALUES (?, ?, ?, ?)").bind(id, name, randomGroupCode(), user),
          db.prepare("INSERT INTO group_members (group_id, user_id, role) VALUES (?, ?, 'admin')").bind(id, userId),
        ]);
        break;
      } catch (e) {
        if (attempt >= 4 || !/UNIQUE/i.test(e.message)) throw e;
      }
    }
    return { group: await loadGroup(db, id) };
  }
  if (action === "join") {
    const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
    const group = code && await db.prepare("SELECT id FROM groups WHERE invite_code = ?").bind(code).first();
    if (!group) throw new GroupError("invite code not found");
    const userId = await ensureUser(db, user);
    await db.prepare("INSERT OR IGNORE INTO group_members (group_id, user_id, role) VALUES (?, ?, 'member')").bind(group.id, userId).run();
    return { group: await loadGroup(db, group.id) };
  }

  const groupId = typeof body.groupId === "string" ? body.groupId : "";
  const role = groupId && await groupRole(db, groupId, user);
  if (!role) throw new GroupError("not a member of that group");

  if (action === "leave") {
    const userId = await db.prepare("SELECT id FROM users WHERE name = ?").bind(user).first("id");
    await db.prepare("DELETE FROM group_members WHERE group_id = ? AND user_id = ?").bind(groupId, userId).run();
    const remaining = await db.prepare("SELECT user_id, role FROM group_members WHERE group_id = ? ORDER BY joined_at, rowid").bind(groupId).all();
    if (!remaining.results.length) {
      await deleteGroup(db, groupId);
      return { group: null };
    }
    if (!remaining.results.some((m) => m.role === "admin")) {
      await db.prepare("UPDATE group_members SET role = 'admin' WHERE group_id = ? AND user_id = ?").bind(groupId, remaining.results[0].user_id).run();
    }
    return { group: await loadGroup(db, groupId) };
  }

  if (role !== "admin") throw new GroupError("only a group admin can do that");
  if (action === "rename") {
    await db.prepare("UPDATE groups SET name = ? WHERE id = ?").bind(cleanGroupName(body.name), groupId).run();
    return { group: await loadGroup(db, groupId) };
  }
  if (action === "promote" || action === "remove") {
    const target = cleanUserName(body.target);
    if (action === "remove" && target === user) throw new GroupError("use leave to remove yourself");
    const targetId = await db.prepare("SELECT u.id FROM group_members m JOIN users u ON u.id = m.user_id WHERE m.group_id = ? AND u.name = ?").bind(groupId, target).first("id");
    if (!targetId) throw new GroupError("not a member of that group");
    await (action === "promote"
      ? db.prepare("UPDATE group_members SET role = 'admin' WHERE group_id = ? AND user_id = ?")
      : db.prepare("DELETE FROM group_members WHERE group_id = ? AND user_id = ?")).bind(groupId, targetId).run();
    return { group: await loadGroup(db, groupId) };
  }
  if (action === "delete") {
    await deleteGroup(db, groupId);
    return { group: null };
  }
  throw new GroupError("unknown action");
}

async function deleteGroup(db, groupId) {
  await db.batch([
    db.prepare("UPDATE challenge_scopes SET visibility = 'personal', group_id = NULL WHERE group_id = ?").bind(groupId),
    db.prepare("DELETE FROM group_members WHERE group_id = ?").bind(groupId),
    db.prepare("DELETE FROM groups WHERE id = ?").bind(groupId),
  ]);
}

// Groups + challenge scopes for /data. Kept out of fetchData's main batch so
// /data keeps working if the 0009 migration hasn't been applied yet.
async function fetchGroupData(db) {
  try {
    const [groupRows, memberRows, scopeRows] = await db.batch([
      db.prepare("SELECT * FROM groups ORDER BY created_at, rowid"),
      db.prepare("SELECT m.group_id, u.name, m.role, m.joined_at FROM group_members m JOIN users u ON u.id = m.user_id ORDER BY m.joined_at, m.rowid"),
      db.prepare("SELECT * FROM challenge_scopes"),
    ]);
    const byGroup = {};
    for (const row of memberRows.results) (byGroup[row.group_id] ||= []).push(row);
    const scopes = {};
    for (const row of scopeRows.results) scopes[row.challenge_id] = { visibility: row.visibility, groupId: row.group_id };
    return { groupsEnabled: true, groups: groupRows.results.map((g) => groupFromRows(g, byGroup[g.id] || [])), scopes };
  } catch (e) {
    return { groupsEnabled: false, groups: [], scopes: {} };
  }
}

// ------------------- Horse mode rules engine -------------------
// Deliberate duplicate of horse.js (see the top-of-file note). Any change
// here must be mirrored there, and vice versa — tests/worker-horse.test.js
// runs the same scenarios as tests/horse-mode.test.js against this copy.

export function validateHorseCreate(body) {
  if (!body || typeof body !== "object") return null;
  const word = typeof body.word === "string" ? body.word.trim().toUpperCase() : "";
  if (!/^[A-Z]{3,8}$/.test(word)) return null;
  const sessionType = ["invite", "open"].includes(body.sessionType) ? body.sessionType : "live";
  const createdBy = typeof body.createdBy === "string" ? body.createdBy.trim().slice(0, 40) : "";
  if (!createdBy) return null;
  const players = Array.isArray(body.players)
    ? [...new Set(body.players.map((p) => (typeof p === "string" ? p.trim().slice(0, 40) : "")).filter(Boolean))]
    : [];
  const minimumPlayers = sessionType === "open" ? 1 : 2;
  const maximumPlayers = 8;
  if (players.length < minimumPlayers || players.length > maximumPlayers || !players.includes(createdBy)) return null;
  const id = typeof body.id === "string" && /^[a-z0-9-]{1,64}$/.test(body.id)
    ? body.id
    : `hg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const timeLimit = Object.prototype.hasOwnProperty.call(HORSE_TIME_LIMITS, body.timeLimitKey)
    ? HORSE_TIME_LIMITS[body.timeLimitKey]
    : null;
  return { id, word, sessionType, createdBy, players, timeLimit, ...validateLobbyAudience(body, sessionType) };
}

// Open lobbies (Horse "open", Tug of war "open") can be listed to a group or
// to everyone (docs/groups-plan.md). No audience = the original link-only
// lobby. maxPlayers (2–8) caps the roster; Tug of war maps it to rosterSize.
export function validateLobbyAudience(body, sessionType) {
  if (sessionType !== "open") return {};
  const audience = ["group", "public"].includes(body.audience) ? body.audience : null;
  const groupId = audience === "group" && typeof body.groupId === "string" ? body.groupId.trim().slice(0, 40) : null;
  const maxPlayers = Math.floor(Number(body.maxPlayers));
  return {
    ...(audience && (audience === "public" || groupId) ? { audience, groupId } : {}),
    ...(maxPlayers >= 2 && maxPlayers <= 8 ? { maxPlayers } : {}),
  };
}

function withLobbyAudience(game, input) {
  if (!input.audience && !input.maxPlayers) return game;
  return {
    ...game,
    ...(input.audience ? { audience: input.audience, groupId: input.groupId || null } : {}),
    ...(input.maxPlayers ? { maxPlayers: input.maxPlayers } : {}),
  };
}

async function assertLobbyAudience(db, game, user) {
  if (game.audience !== "group") return;
  if (!(await groupRole(db, game.groupId, user))) throw new GroupError("This session is only open to its group");
}

// Match-length timer options for the setup screen — a whole-game deadline,
// not a per-turn one. null ("unlimited") means no deadline at all. Must stay
// in sync with horse.js's HORSE_TIME_LIMITS.
export const HORSE_TIME_LIMITS = {
  "24h": 24 * 60 * 60 * 1000,
  "48h": 48 * 60 * 60 * 1000,
  "72h": 72 * 60 * 60 * 1000,
  unlimited: null,
};

export function createHorseGame({ id, word, sessionType, createdBy, players, timeLimit = null, now = Date.now() }) {
  const minimumPlayers = sessionType === "open" ? 1 : 2;
  if (!Array.isArray(players) || players.length < minimumPlayers) throw new Error(`Horse needs at least ${minimumPlayers} player${minimumPlayers === 1 ? "" : "s"}`);
  if (sessionType === "open" && players.length > 8) throw new Error("Open Horse is limited to 8 players");
  if (!players.includes(createdBy)) throw new Error("Creator must be in the player list");
  const turnOrder = [...players];
  const playersState = {};
  for (const name of turnOrder) playersState[name] = {
    letters: 0,
    out: false,
    outAt: null,
    ...(sessionType === "open" ? { joinedAt: now } : {}),
  };
  return {
    id,
    word: word.toUpperCase(),
    sessionType,
    status: "active",
    createdBy,
    createdAt: now,
    turnOrder,
    turnIndex: 0,
    turnStartedAt: now,
    target: null,
    targetSetBy: null,
    targetModifier: null,
    round: 1,
    players: playersState,
    sets: [],
    winner: null,
    timeLimit: timeLimit == null ? null : timeLimit,
    timerStartedAt: null,
    pendingChoice: null,
    startedAt: null,
  };
}

function horseCheckWinner(game) {
  const active = game.turnOrder.filter((name) => !game.players[name].out);
  if (game.turnOrder.length < 2) return null;
  if (game.turnOrder.length === 2) {
    const outPlayer = game.turnOrder.find((name) => game.players[name].out);
    return outPlayer ? game.turnOrder.find((name) => name !== outPlayer) : null;
  }
  return active.length === 1 ? active[0] : null;
}

// Open links can be tapped by several people at once. Compare the exact JSON
// read above before replacing it so concurrent joins/cancellation cannot
// silently overwrite each other; callers retry from fresh state on conflict.
async function replaceHorseGameIfUnchanged(db, before, after) {
  const result = await db.prepare(
    "UPDATE horse_games SET data_json = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND data_json = ?"
  ).bind(JSON.stringify(after), before.id, JSON.stringify(before)).run();
  return Number(result.meta?.changes || 0) === 1;
}

export function joinOpenPlayer(game, { user, now = Date.now() }) {
  if (game.status !== "active" || game.sessionType !== "open") throw new Error("Open game is not active");
  const name = String(user || "").trim();
  if (!name) throw new Error("Player name is required");
  if (game.turnOrder.includes(name)) return game;
  if (game.startedAt != null) throw new Error("This session has already started");
  if (game.turnOrder.length >= (game.maxPlayers || 8)) throw new Error("Open game is full");
  const turnOrder = [...game.turnOrder, name];
  const players = { ...game.players, [name]: { letters: 0, out: false, outAt: null, joinedAt: now } };
  return { ...game, turnOrder, players };
}

export function cancelOpenGame(game, { user, now = Date.now() }) {
  if (game.status !== "active" || game.sessionType !== "open") throw new Error("Open game is not active");
  if (game.createdBy !== user) throw new Error("Only the host can cancel this game");
  if (game.startedAt != null) throw new Error("The game has already started");
  return { ...game, status: "cancelled", cancelledAt: now, turnStartedAt: null };
}

// Must stay in sync with horse.js's startOpenGame.
export function startOpenGame(game, { user, now = Date.now() }) {
  if (game.status !== "active" || game.sessionType !== "open") throw new Error("Open game is not active");
  if (game.createdBy !== user) throw new Error("Only the host can start this game");
  if (game.startedAt != null) throw new Error("The game has already started");
  if (game.turnOrder.length < 2) throw new Error("Need at least one challenger to start");
  const hostHasSetBar = game.target != null;
  return { ...game, startedAt: now, ...(hostHasSetBar ? { turnIndex: 1, turnStartedAt: now } : {}) };
}

function horseAdvanceTurn(game, now) {
  const n = game.turnOrder.length;
  let idx = game.turnIndex;
  let round = game.round;
  for (let step = 0; step < n; step += 1) {
    idx = (idx + 1) % n;
    if (idx === 0) round += 1;
    if (!game.players[game.turnOrder[idx]].out) return { turnIndex: idx, round, turnStartedAt: now };
  }
  return { turnIndex: idx, round, turnStartedAt: now };
}

function horseAwardLetter(players, user, now, lives = 5) {
  const next = { ...players, [user]: { ...players[user] } };
  const p = next[user];
  p.letters += 1;
  // The word's length is the number of lives (3–8 letters; HORSE = 5).
  if (p.letters >= lives) {
    p.out = true;
    p.outAt = now;
  }
  return next;
}

export function currentTurnPlayer(game) {
  return game.turnOrder[game.turnIndex];
}

// The match timer starts the moment the second distinct player to ever take
// a turn completes THEIR first set. Once set it never moves again. Must stay
// in sync with horse.js's computeTimerStart.
function horseComputeTimerStart(game) {
  if (game.timerStartedAt != null || game.sets.length === 0) return game.timerStartedAt;
  const firstUser = game.sets[0].user;
  const secondSet = game.sets.find((set) => set.user !== firstUser);
  return secondSet ? secondSet.at : null;
}

// Shared tail once a target number is finalized for the round. Must stay in
// sync with horse.js's finalizeTarget.
function horseFinalizeTarget(game, { target, targetSetBy, targetModifier, now }) {
  const next = { ...game, target, targetSetBy, targetModifier, pendingChoice: null };
  next.timerStartedAt = horseComputeTimerStart(next);

  if (next.sessionType === "open" && next.startedAt == null) {
    return { ...next, turnIndex: 0, round: next.round + 1, turnStartedAt: now };
  }

  const winner = horseCheckWinner(next);
  if (winner) return { ...next, status: "complete", winner: [winner], turnStartedAt: null };

  const { turnIndex, round, turnStartedAt } = horseAdvanceTurn(next, now);
  return { ...next, turnIndex, round, turnStartedAt };
}

// modifier is whatever grip/hand-position (see screens/modifiers.js on the
// client) the player used for this set — stored as targetModifier so the
// next player has to match it. Must stay in sync with horse.js's applyTurn.
export function applyTurn(game, { user, reps, modifier = null, now = Date.now() }) {
  if (game.status !== "active") throw new Error("Game is not active");
  if (game.pendingChoice) throw new Error("Waiting on the shooter's target choice");
  if (currentTurnPlayer(game) !== user) throw new Error("Not this player's turn");

  const needed = game.target;
  const success = needed == null || reps >= needed;
  let players = game.players;
  if (!success) players = horseAwardLetter(players, user, now, game.word.length);

  const sets = [...game.sets, { user, reps, needed, modifier, letter: !success, skipped: false, at: now }];
  const next = { ...game, players, sets };

  // A set that meets or beats an existing bar hands the shooter a choice —
  // see horseChooseTarget. The opening bar-setting shot (needed == null) and
  // any miss skip this; the number is simply whatever they did.
  if (success && needed != null) return { ...next, pendingChoice: { user, reps, modifier } };

  return horseFinalizeTarget(next, { target: reps, targetSetBy: user, targetModifier: modifier, now });
}

// Resolves the shooter's pending choice from applyTurn above. Must stay in
// sync with horse.js's chooseHorseTarget.
export function chooseHorseTarget(game, { user, mode, customTarget, now = Date.now() }) {
  if (game.status !== "active") throw new Error("Game is not active");
  if (!game.pendingChoice) throw new Error("No target choice is pending");
  if (game.pendingChoice.user !== user) throw new Error("Not this player's choice to make");

  const { reps, modifier } = game.pendingChoice;
  let target;
  if (mode === "match") {
    target = reps;
  } else if (mode === "custom") {
    const n = Math.floor(Number(customTarget));
    if (!Number.isFinite(n) || n < 1 || n > reps) throw new Error(`Custom target must be a whole number between 1 and ${reps}`);
    target = n;
  } else {
    throw new Error("Unknown target choice mode");
  }
  return horseFinalizeTarget(game, { target, targetSetBy: user, targetModifier: modifier, now });
}

export function isTimeUp(game, now = Date.now()) {
  return game.status === "active" && game.timeLimit != null && game.timerStartedAt != null
    && now - game.timerStartedAt >= game.timeLimit;
}

// Match deadline hit: whoever has collected the fewest letters wins, ties
// share the win. The exception is a tie at zero letters — with nobody ever
// spelled a letter, "fewest letters" can't distinguish anyone, so it falls
// back to whoever logged the most total pushups instead of crowning
// everyone. Must stay in sync with horse.js's tallyGame.
export function tallyGame(game, now = Date.now()) {
  if (!isTimeUp(game, now)) throw new Error("Timer has not expired yet");
  const minLetters = Math.min(...game.turnOrder.map((name) => game.players[name].letters));
  const tied = game.turnOrder.filter((name) => game.players[name].letters === minLetters);
  let winner = tied;
  if (tied.length > 1 && minLetters === 0) {
    const totalRepsOf = (name) => game.sets.filter((s) => s.user === name).reduce((sum, s) => sum + (Number(s.reps) || 0), 0);
    const maxReps = Math.max(...tied.map(totalRepsOf));
    winner = tied.filter((name) => totalRepsOf(name) === maxReps);
  }
  return { ...game, status: "complete", winner, turnStartedAt: null };
}

export function declinePlayer(game, { user, now = Date.now() }) {
  if (game.status !== "active") throw new Error("Game is not active");
  if (!game.turnOrder.includes(user)) throw new Error("Player not in game");
  if (game.sessionType === "open" && user === game.createdBy) throw new Error("The host must cancel the game");
  if (game.sets.some((set) => set.user === user)) throw new Error("Player already took a turn");

  const wasCurrentTurn = currentTurnPlayer(game) === user;
  const removedIndex = game.turnOrder.indexOf(user);
  const turnOrder = game.turnOrder.filter((name) => name !== user);
  const players = { ...game.players };
  delete players[user];

  if (turnOrder.length < 2 && game.sessionType !== "open") {
    return { ...game, turnOrder, players, status: "voided", turnStartedAt: null };
  }

  if (wasCurrentTurn) {
    return { ...game, turnOrder, players, turnIndex: removedIndex % turnOrder.length, turnStartedAt: now };
  }
  const currentName = game.turnOrder[game.turnIndex];
  return { ...game, turnOrder, players, turnIndex: turnOrder.indexOf(currentName) };
}

// ------------------- Tug of War mode rules engine -------------------
// Deliberate duplicate of tug-of-war.js (see the top-of-file note). Any
// change here must be mirrored there, and vice versa -- tests/worker-tug-of-war.test.js
// runs the same scenarios as tests/tug-of-war-mode.test.js against this copy.

export const TOW_OPEN_ROSTER_SIZE = 6;

export function validateTowCreate(body) {
  if (!body || typeof body !== "object") return null;
  const target = Math.floor(Number(body.target));
  const rounds = Math.floor(Number(body.rounds));
  if (!Number.isFinite(target) || target <= 0 || target > 100000) return null;
  if (!Number.isFinite(rounds) || rounds <= 0 || rounds > 100) return null;
  const sessionType = ["online", "open"].includes(body.sessionType) ? body.sessionType : "live";
  const createdBy = typeof body.createdBy === "string" ? body.createdBy.trim().slice(0, 40) : "";
  if (!createdBy) return null;
  const id = typeof body.id === "string" && /^[a-z0-9-]{1,64}$/.test(body.id)
    ? body.id
    : "tow-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  const rosterSize = Number.isFinite(Number(body.rosterSize)) && Number(body.rosterSize) >= 2 && Number(body.rosterSize) <= 40
    ? Math.floor(Number(body.rosterSize))
    : TOW_OPEN_ROSTER_SIZE;
  const deathMatch = Boolean(body.deathMatch);

  if (sessionType === "open") {
    const nameA = typeof body.teams?.a?.name === "string" ? body.teams.a.name.trim().slice(0, 60) || "Team A" : "Team A";
    const nameB = typeof body.teams?.b?.name === "string" ? body.teams.b.name.trim().slice(0, 60) || "Team B" : "Team B";
    const lobby = validateLobbyAudience(body, sessionType);
    return { id, target, rounds, sessionType, createdBy, rosterSize: lobby.maxPlayers || rosterSize, deathMatch, teams: { a: { name: nameA }, b: { name: nameB } }, ...lobby };
  }

  const cleanNames = (list) => Array.isArray(list)
    ? [...new Set(list.map((p) => (typeof p === "string" ? p.trim().slice(0, 40) : "")).filter(Boolean))]
    : [];
  const a = cleanNames(body.teams?.a?.players);
  const b = cleanNames(body.teams?.b?.players);
  if (a.length < 1 || b.length < 1) return null;
  if (!a.includes(createdBy) && !b.includes(createdBy)) return null;
  const nameA = typeof body.teams?.a?.name === "string" ? body.teams.a.name.trim().slice(0, 60) || "Team A" : "Team A";
  const nameB = typeof body.teams?.b?.name === "string" ? body.teams.b.name.trim().slice(0, 60) || "Team B" : "Team B";
  return { id, target, rounds, sessionType, createdBy, deathMatch, teams: { a: { name: nameA, players: a }, b: { name: nameB, players: b } } };
}

export function createTowGame({ id, target, rounds, sessionType, createdBy, teams, rosterSize, deathMatch, now = Date.now() }) {
  const targetReps = Math.floor(Number(target));
  const roundCount = Math.floor(Number(rounds));
  if (!Number.isFinite(targetReps) || targetReps <= 0) throw new Error("Target reps must be a positive whole number");
  if (!Number.isFinite(roundCount) || roundCount <= 0) throw new Error("Round count must be a positive whole number");
  if (sessionType !== "live" && sessionType !== "online" && sessionType !== "open") throw new Error("Unknown session type");
  const createdByName = String(createdBy || "").trim();
  if (!createdByName) throw new Error("Creator is required");

  const base = {
    id,
    target: targetReps,
    rounds: roundCount,
    sessionType,
    createdBy: createdByName,
    createdAt: now,
    status: sessionType === "open" ? "lobby" : "active",
    round: 1,
    turnIndex: 0,
    turnStartedAt: sessionType === "open" ? null : now,
    sudden: false,
    deathMatch: Boolean(deathMatch),
    scores: { a: 0, b: 0 },
    playerTotals: {},
    bursts: [],
    winner: null,
  };

  if (sessionType === "open") {
    return {
      ...base,
      rosterSize: Number.isFinite(Number(rosterSize)) && Number(rosterSize) >= 2 ? Math.floor(Number(rosterSize)) : TOW_OPEN_ROSTER_SIZE,
      teams: {
        a: { name: teams?.a?.name || "Team A", players: [createdByName] },
        b: { name: teams?.b?.name || "Team B", players: [] },
      },
    };
  }

  const a = Array.isArray(teams?.a?.players) ? [...new Set(teams.a.players)] : [];
  const b = Array.isArray(teams?.b?.players) ? [...new Set(teams.b.players)] : [];
  if (a.length < 1 || b.length < 1) throw new Error("Each team needs at least one player");
  if (!a.includes(createdByName) && !b.includes(createdByName)) throw new Error("Creator must be on a team");
  const playerTotals = {};
  for (const name of [...a, ...b]) playerTotals[name] = 0;
  return {
    ...base,
    playerTotals,
    teams: {
      a: { name: teams.a.name || "Team A", players: a },
      b: { name: teams.b.name || "Team B", players: b },
    },
  };
}

export function teamOfTowPlayer(game, user) {
  if (game.teams.a.players.includes(user)) return "a";
  if (game.teams.b.players.includes(user)) return "b";
  return null;
}

export function joinTowOpenPlayer(game, { user, now = Date.now() }) {
  if (game.sessionType !== "open") throw new Error("Not an Open game");
  if (game.status !== "lobby") throw new Error("This game is no longer accepting players");
  const name = String(user || "").trim();
  if (!name) throw new Error("Player name is required");
  if (game.teams.a.players.includes(name) || game.teams.b.players.includes(name)) return game;
  const total = game.teams.a.players.length + game.teams.b.players.length;
  if (total >= game.rosterSize) throw new Error("This game is full");
  // Strictly-smaller-side wins; a tie goes to b (never the host's own side,
  // since the host always starts alone on a) so joiners land on the
  // opposing team instead of stacking up behind whoever created the game.
  const side = game.teams.a.players.length < game.teams.b.players.length ? "a" : "b";
  const teams = { ...game.teams, [side]: { ...game.teams[side], players: [...game.teams[side].players, name] } };
  return { ...game, teams };
}

export function cancelTowOpenGame(game, { user, now = Date.now() }) {
  if (game.sessionType !== "open") throw new Error("Not an Open game");
  if (game.status !== "lobby") throw new Error("Game already started");
  if (game.createdBy !== user) throw new Error("Only the host can cancel this game");
  return { ...game, status: "cancelled", cancelledAt: now };
}

export function startTowOpenMatch(game, { user, now = Date.now() }) {
  if (game.sessionType !== "open") throw new Error("Not an Open game");
  if (game.status !== "lobby") throw new Error("Game already started");
  if (game.createdBy !== user) throw new Error("Only the host can start this game");
  if (game.teams.a.players.length < 1 || game.teams.b.players.length < 1) throw new Error("Each team needs at least one player");
  const playerTotals = {};
  for (const name of [...game.teams.a.players, ...game.teams.b.players]) playerTotals[name] = 0;
  return { ...game, status: "active", playerTotals, round: 1, turnIndex: 0, turnStartedAt: now };
}

export function declineTowPlayer(game, { user, now = Date.now() }) {
  if (game.status !== "active" && game.status !== "lobby") throw new Error("Game is not active");
  const side = teamOfTowPlayer(game, user);
  if (!side) throw new Error("Player not in game");
  if (game.bursts.some((b) => b.user === user)) throw new Error("Player already took a burst");

  const teams = { ...game.teams, [side]: { ...game.teams[side], players: game.teams[side].players.filter((n) => n !== user) } };
  if (teams[side].players.length === 0) {
    return { ...game, teams, status: "voided", turnStartedAt: null };
  }
  const playerTotals = { ...game.playerTotals };
  delete playerTotals[user];
  let next = { ...game, teams, playerTotals };
  if (next.status === "active") {
    const seq = turnSequenceForTowRound(next, next.round);
    if (next.turnIndex >= seq.length) next = { ...next, round: next.round + 1, turnIndex: 0, turnStartedAt: now };
  }
  return next;
}

function towRotatedOrder(players, round) {
  const n = players.length;
  if (n === 0) return [];
  const offset = (round - 1) % n;
  return players.map((_, i) => players[(i + offset) % n]);
}

export function turnSequenceForTowRound(game, round) {
  const a = towRotatedOrder(game.teams.a.players, round);
  const b = towRotatedOrder(game.teams.b.players, round);
  const maxLen = Math.max(a.length, b.length);
  const seq = [];
  for (let i = 0; i < maxLen; i += 1) {
    if (a.length) seq.push({ team: "a", user: a[i % a.length] });
    if (b.length) seq.push({ team: "b", user: b[i % b.length] });
  }
  return seq;
}

export function currentTowTurnPlayer(game) {
  return turnSequenceForTowRound(game, game.round)[game.turnIndex]?.user ?? null;
}

export function currentTowTurnTeam(game) {
  return turnSequenceForTowRound(game, game.round)[game.turnIndex]?.team ?? null;
}

export function applyTowBurst(game, { user, reps, now = Date.now() }) {
  if (game.status !== "active") throw new Error("Game is not active");
  const seq = turnSequenceForTowRound(game, game.round);
  const turn = seq[game.turnIndex];
  if (!turn || turn.user !== user) throw new Error("Not this player's turn");

  const addedReps = Math.max(0, Math.floor(Number(reps)) || 0);
  const team = turn.team;
  const otherTeam = team === "a" ? "b" : "a";
  const scores = { ...game.scores, [team]: game.scores[team] + addedReps };
  if (game.deathMatch) {
    scores[otherTeam] = Math.max(0, scores[otherTeam] - addedReps);
  }
  const playerTotals = { ...game.playerTotals, [user]: (game.playerTotals[user] || 0) + addedReps };
  const bursts = [...game.bursts, { user, team, reps: addedReps, round: game.round, sudden: game.sudden, at: now }];
  const next = { ...game, scores, playerTotals, bursts };

  if (scores[team] >= next.target) {
    return { ...next, status: "complete", winner: team, turnStartedAt: null };
  }

  const nextIndex = game.turnIndex + 1;
  if (nextIndex < seq.length) {
    return { ...next, turnIndex: nextIndex, turnStartedAt: now };
  }

  const cappedOut = next.sudden || game.round >= next.rounds;
  if (!cappedOut) {
    return { ...next, round: game.round + 1, turnIndex: 0, turnStartedAt: now };
  }
  if (scores.a === scores.b) {
    return { ...next, round: game.round + 1, turnIndex: 0, sudden: true, turnStartedAt: now };
  }
  const winner = scores.a > scores.b ? "a" : "b";
  return { ...next, status: "complete", winner, turnStartedAt: null };
}
