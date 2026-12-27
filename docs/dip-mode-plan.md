# Dips mode

Shipped 2026-12-27. Parallel-bar dips (built around a double dip bar), chest-focused.

## Decisions (agreed with Henning)
- **Type:** its own row in Choose your type (`dips`, mode `dip`, session `type: "dip"`),
  tracked separately from pushups: Board chart, trophies (Volume: 50 / 250 / 1k / 5k / 20k),
  personal goals, feed, recap tab, Roadtrip miles.
- **Counting:** camera first, manual fallback. Phone propped 2–3 m to the side at about bar
  height. If the camera is denied or the tracker fails, or the user taps "Count manually
  instead", the set switches to manual. +/− buttons work in both modes (the camera's count
  plus corrections); the summary's missed-reps adjuster still applies afterwards.
- **Rep standard:** elbows to ~90° (`DIP_BOTTOM_ELBOW_DEGREES = 100` to absorb 2D jitter),
  lockout at `DIP_TOP_ELBOW_DEGREES = 155`, and the shoulder must actually drop relative to
  the hands (calibrated range). Counts on the return to the top.
- **Modifiers:** Chest lean (default), Upright, Weighted, Slow negative, Pause at bottom, Random.

## Code
- `modes/dip.js`: pure geometry and state machine (best-visible arm for side view);
  replay-tested in `tests/dip-counter.test.js`.
- `app.js` "dips mode" block: cloned from Pull-ups' controller (same camera, warmup,
  ghost/record and summary flow) plus `enterDipManual` and `adjustDipCount`.
- Worker accepts `type: "dip"`, the `dip-*` modifiers and a `dips` goal (goals are JSON).

## Open
- **On-device threshold tuning:** the 100°/155° gates and the 0.35/0.7 range split are
  untested on a real bar, the same as dead hang was.
- **Clay icons:** Dips uses the pull-up figure, and its modifiers use emoji, until Henning's
  icons arrive (prompts emailed 2026-12-27): `dips`, `dip-chest-lean`, `dip-upright`,
  `dip-weighted`, `dip-negative`, `dip-pause`, each male/female and dark/light. To wire
  them in: add `dips` to `CLAY_TYPE_IDS`, drop the `dips: "pullups"` alias, add the `dip-*`
  ids to `CLAY_MODIFIER_IDS` (screens/mode-icons.js), and put the files in
  `assets/{type,mode}-icons[/female]/`.
- **Voice:** the new lines in `voice-lines.js` use speechSynthesis until
  `node scripts/generate-voice.js` is run.
- **Not included yet:** challenges, Chain of Pain, Holland.
