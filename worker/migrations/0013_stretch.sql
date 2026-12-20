-- Stretches mode (docs/stretch-mode-plan.md): one JSON column holding
-- { r: routine id, d: wall-clock seconds, i: [{ s: stretch id, t: seconds held }] }.
-- The Worker tolerates its absence (session saves, stretch_json write is skipped).
ALTER TABLE sessions ADD COLUMN stretch_json TEXT;
