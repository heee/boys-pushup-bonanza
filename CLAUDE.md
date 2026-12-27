# Working conventions for this repo

- **Mode roadmap:** Situps is in build (docs/situp-mode-plan.md). Further mode/exercise
  ideas are earmarked in docs/mode-ideas.md for later evaluation — **Tug-of-war is the
  prioritized next build** after Situps. **Dead hang** (docs/deadhang-mode-plan.md) shipped 2026-10-27 ahead of
  that queue; its camera timing still needs on-device threshold tuning.
- **Stretches mode** shipped 2026-12-20 with demo clips for all 16 stretches
  (docs/stretch-mode-plan.md). New/replacement clips per docs/stretch-clip-brief.md — wire each in
  as the plan's phase 2 notes say (re-encode, `node scripts/stretch-stills.js <id>`, then
  `clip: "portrait"|"landscape"` on its stretch).
- **Dips** shipped 2026-12-27 (docs/dip-mode-plan.md): camera thresholds need on-device tuning,
  and clay icons are pending from Henning (swap steps in that doc).
- **Sign-in / App Store:** plan agreed and parked in docs/sign-in-plan.md (Apple + Google
  sign-in, name claiming, cutover 2026-12-20, then ID migration, per-user visibility, iOS
  wrapper). Waiting on Henning's Apple/Google client IDs; when he says "execute the sign-in
  plan", build Phase 1 straight from that doc without re-asking its settled decisions.

- **Minimize dialogue.** Keep responses terse — critical messages and summaries only, no play-by-play narration.
- **Always push live directly to `main`** (even when the session was started on a `claude/*` branch — Henning has authorized this standing) after making a change — don't wait to be asked. Commit and `git push` (following the fetch/merge-check and `CACHE_NAME` bump rules below) as a normal part of finishing the change, without asking for confirmation first.
- **End every turn with a brief summary**: confirm the push landed (commit hash) and, if `worker/index.js` changed, report whether the Deploy Worker action succeeded.
- Worker (`worker/index.js`) deploys automatically via `.github/workflows/deploy-worker.yml` on any push to `main` touching `worker/` (wrangler on GitHub's Linux runners; needs repo secrets `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID`). Check that run succeeded after pushing a Worker change; fall back to pasting into the Cloudflare dashboard Quick Edit if it fails. No local wrangler (Windows ARM64 has no `workerd` build). The Cloudflare API MCP connection can READ Worker settings/bindings and READ/WRITE D1 directly (confirmed working — use it freely for D1 queries and DML writes/migrations and for inspecting Worker config), but two operations fail even though reads and DML writes succeed: (1) Worker **script** uploads (`PUT .../workers/scripts/{name}`) via the generic `cloudflare-api` `execute` tool fail with an authentication error — that credential apparently lacks Workers-Scripts-edit scope; (2) D1 **DDL** (e.g. `ALTER TABLE ... ADD COLUMN`) fails with a `7500: You do not have permission to perform this operation` error (confirmed reproducible, not transient — plain DML like `UPDATE`/`INSERT` on the same table works fine seconds later). Don't retry either path; go straight to asking the user to paste the Worker script into the dashboard, and to run schema-changing SQL themselves (Cloudflare dashboard D1 console, or `wrangler d1 execute` elsewhere).
- Before any preview check: unregister service workers + clear caches, then reload.
- Before `git push`: `git fetch` + check `origin/main` for new commits (the live app writes real gameplay data straight to `data.json` via the Worker, independent of this working tree) — merge if needed.
- Bump `sw.js`'s `CACHE_NAME` on every shipped change.
- **Changelog:** when shipping a major user-facing feature, add an entry at the top of
  `CHANGELOG` in `changelog.js` (date + one short plain-English line, e.g. "Added X").
  Skip small fixes and version bumps.
- Spoken lines live in `voice-lines.js` (single source of truth). Adding one means
  rerunning `node scripts/generate-voice.js` (needs `OPENAI_API_KEY`) and committing
  `assets/voice/`; until then that line falls back to `speechSynthesis`.
- Root scripts are ESM (`package.json` has `"type": "module"`); the two older
  CommonJS scripts are `.cjs`.
- **Design-implementation tasks aren't done until verified against the reference, element by element.** Rendering without errors is not the same as matching the design. Before marking any visual/redesign task complete: reload the actual live/preview page (cache-busted), and check every distinct element named in the spec/mockup — colors, spacing, order, badges, icons, copy — against that reference directly, not from memory of having "already built that." Do this per screen as each is finished, not as one pass at the very end; a review that only happens after everything is "done" misses exactly the omissions this note exists to catch.
- **For major/new-feature work, ask clarifying questions one-by-one before planning.** Don't guess at ambiguous requirements or batch every open question into one message — surface them one at a time, let the answer inform the next question, then present a plan for confirmation before handing off to an executing agent.
- **When a new mode's reused logic misbehaves and it's "supposed to be exactly the same" as the mode it copied from, diff the whole async setup sequence first, not just the deep logic.** Modes here are typically built by copying/adapting an existing mode's structure (Squat → Holland → Chain of Pain, Squat → Situp, etc.), and the deep logic (calibration math, detection callbacks) usually gets copied faithfully — it's the surrounding orchestration (order of camera permission / model load / wake-lock acquisition / DOM setup in the `startX()` entry function) where a manual adaptation is likely to introduce a subtle ordering slip. Read the two `startX()` functions fully side by side and diff the ordered list of awaited steps *before* re-verifying logic that's already been confirmed identical — that ordering diff is cheap and catches a real class of bug (e.g. wake lock acquired after vs. before calibration begins, leaving a window where the screen can dim and stall the camera stream) that no amount of re-checking the math will surface.
