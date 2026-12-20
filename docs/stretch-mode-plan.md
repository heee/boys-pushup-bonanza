# Stretches mode — plan

Status: **phase 1 shipped 2026-12-20** (drawn figures); **phase 2 shipped 2026-12-20** (all 16 clips wired in). Needs the manual D1 migration `worker/migrations/0013_stretch.sql`. Clip brief: docs/stretch-clip-brief.md.

Guided stretch routines with a looping demo per stretch, modelled on the
Kettlebell workouts (preset routine → guided player → logged session).

## Decisions (from Q&A)

| # | Topic | Decision |
|---|---|---|
| 1 | Goals | Desk/posture stiffness + real flexibility gains. Tight areas: neck, chest/upper back/shoulders, hip flexors, hamstrings/lower back. No injuries. |
| 2 | When | Mornings mainly; standing stretches first, then floor. A short version for busy days, a long flexibility builder for weekends. |
| 3 | Selection | Preset routines with clear titles; per-stretch time −/+ and swap (Kettlebell-style). |
| 4 | Dosage | Flexibility needs ~30–60 s holds and ~5+ min/week per muscle group — the weekend Builder supplies the dose, the daily routines maintain it. |
| 5 | Morning safety | No deep rounded forward folds first thing (discs are most swollen after waking): hamstrings are stretched flat-backed (half-kneeling, Down Dog, lying). |
| 6 | Guidance | Spoken cue naming each stretch, "switch sides" at the halfway point, chime at hold end, 5 s get-into-position transition (not counted as stretch time). |
| 7 | Tracking | Full citizen: minutes stretched show on the Board, feed and trophies. **Excluded from Roadtrip**, like plank (decided at build). |
| 8 | Progress tests | Parked for a later phase (e.g. toe-reach / deep-squat / shoulder-reach check-in). |
| 9 | Animations | Phase 1: code-drawn SVG figures so the mode ships end to end. Phase 2: themed video clips per stretch (Henning generates them from the clip brief), swapped in stretch by stretch. |

## Routines

⇄ = two-sided; time is **per side**. Totals include 5 s transitions.

### 1. Quick Reset · ~5 min
| Stretch | Time |
|---|---|
| Neck side tilt ⇄ | 0:20 |
| Doorway chest stretch ⇄ | 0:20 |
| Cat-cow (moving) | 0:40 |
| Low lunge reach ⇄ | 0:30 |
| Half-kneeling hamstring ⇄ | 0:30 |
| Downward Dog | 0:40 |

### 2. Morning Mobility · ~8 min (daily default)
| Stretch | Time |
|---|---|
| Neck side tilt ⇄ | 0:20 |
| Standing side reach ⇄ | 0:20 |
| Doorway chest stretch ⇄ | 0:30 |
| Cat-cow | 0:45 |
| Thread the needle ⇄ | 0:30 |
| Low lunge reach ⇄ | 0:45 |
| Half-kneeling hamstring ⇄ | 0:30 |
| Downward Dog | 0:45 |

### 3. Flexibility Builder · ~15 min (weekends)
| Stretch | Time |
|---|---|
| Cat-cow | 0:45 |
| Neck side tilt ⇄ | 0:30 |
| Doorway chest stretch ⇄ | 0:45 |
| Thread the needle ⇄ | 0:45 |
| Low lunge reach ⇄ | 1:00 |
| Half-kneeling hamstring ⇄ | 1:00 |
| Pigeon ⇄ | 0:45 |
| Lying hamstring stretch ⇄ | 1:00 |
| Lying quad stretch ⇄ | 0:45 |
| Child's Pose | 0:45 |

## Stretch library (16)

Ids double as clip file bases: `assets/stretch/<id>-dark.mp4` / `-light.mp4`.

| id | Name | Sides | Area | In routines |
|---|---|---|---|---|
| neck-side-tilt | Neck side tilt | ⇄ | Neck | 1, 2, 3 |
| standing-side-reach | Standing side reach | ⇄ | Lats / side body | 2 |
| doorway-chest | Doorway chest stretch | ⇄ | Chest / front shoulder | 1, 2, 3 |
| cat-cow | Cat-cow | — | Spine (warm-up) | 1, 2, 3 |
| thread-the-needle | Thread the needle | ⇄ | Upper back rotation | 2, 3 |
| low-lunge-reach | Low lunge reach | ⇄ | Hip flexors | 1, 2, 3 |
| half-kneeling-hamstring | Half-kneeling hamstring | ⇄ | Hamstrings | 1, 2, 3 |
| downward-dog | Downward Dog | — | Hamstrings, calves, shoulders | 1, 2 |
| pigeon | Pigeon | ⇄ | Glutes / hip rotators | 3 |
| lying-hamstring | Lying hamstring stretch | ⇄ | Hamstrings | 3 |
| lying-quad | Lying quad stretch | ⇄ | Quads / hip flexors | 3 |
| childs-pose | Child's Pose | — | Back / lats | 3 |
| cobra | Cobra (Upward Dog) | — | Spine extension, chest | swap |
| lying-figure-four | Lying figure four | ⇄ | Glutes | swap |
| lying-spinal-twist | Lying spinal twist | ⇄ | Spine rotation | swap |
| butterfly | Butterfly | — | Adductors | swap |

Two-sided clips show **one side only**; the player mirrors the clip
(`scaleX(-1)`) for the second side.

## How it works

- **Routines module** (`modes/stretch-routines.js`, pure, tested): library,
  routines, per-side expansion into a timeline (get-ready → hold → switch →
  hold), totals, user time overrides and swaps (persisted locally per routine).
- **Picker:** routine list with minutes; detail with per-stretch −/+ (15 s
  steps) and swap from the library; Start.
- **Player:** Kettlebell-style frameless demo panel (portrait for standing
  stretches, landscape for floor ones — same box for drawing or clip; the
  original progress ring was dropped 2026-12-20), "n of N", stretch name, countdown,
  prev / pause / next; 5 s get-ready; side switch at halfway; voice cues from
  `voice-lines.js` (regenerate `assets/voice/`), chime at hold end; wake lock
  before the first hold (see the CLAUDE.md note on `startX()` ordering).
- **Logging:** session `type: "stretch"`, `count` = seconds actually held
  (transitions and skipped time excluded), routine id + stretches done.
  Worker `validateSession` + D1 column (manual ALTER, like grip/chase).
- **Animations:** phase 1 SVG figures (pose keyframes + gentle breathing
  sway, themed via CSS tokens); phase 2 clips per the brief.

## Build steps

1. Routines module + tests.
2. Picker + routine detail (times, swaps).
3. Player + voice/chime + wake lock; SVG figures.
4. Logging end to end (Worker, Board, feed, trophies); Roadtrip decision.
5. Verify on phone width, light + dark, element by element.
6. Phase 2: wire in clips as they arrive.

## As built (phase 1)

- Routines appear as modes `st-<routine id>` under a **Stretches** type on Home
  (and `#mode=st-…` links). Times step in 15 s (0:15–2:00); side switch is a
  4 s changeover; edits are saved per user per routine (`bpb-stretch-routines`).
- Session: `count` = seconds held (Σ per-stretch `t`), `stretchRoutineId`,
  `stretchDurationSeconds`, `stretchItems` [{s, t}] → D1 `stretch_json`.
  Stretch sessions may exceed the usual 2000 count cap (up to 4 h).
- Drawn figures (phase 1): filled clay-toy bodies in the clip character's
  palette (skin, orange top, darker shorts, dark hair), cropped to each pose.
- Phase 2, per clip: re-encode to `assets/stretch/<id>-dark.mp4`/`-light.mp4`
  (H.264 High, CRF 24, no audio, faststart, drop the final frame when it
  repeats the first so the loop doesn't stall), run
  `node scripts/stretch-stills.js <id>` (ffmpeg; writes list thumbnails cropped
  to the figure, `assets/stretch/stills/<id>-<theme>.webp`), then set
  `clip: "portrait"` or `"landscape"` on the stretch in `STRETCHES` — the
  player swaps the drawn figure for the video in a panel of the clip's shape
  (mirrored for side two) and lists show the still. The drawn figures stay as
  the fallback for any stretch without a clip.
- New voice lines (stretch names, "Switch sides", "Last one", finish line)
  fall back to speechSynthesis until `node scripts/generate-voice.js` runs.

## Out of scope (for now)

Progress check-in tests, Desk Break / Sleep routines, custom routines from
scratch, camera-based form checking.
