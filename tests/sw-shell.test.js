import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// index.html's versioned app.js/style.css must be the exact URLs sw.js
// precaches, or a new deploy launches against a cache that lacks them.
test("sw.js precaches the app.js and style.css versions index.html loads", () => {
  const sw = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const shell = [...sw.match(/const SHELL_FILES = \[([\s\S]*?)\];/)[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  const loaded = [...html.matchAll(/(?:src|href)="((?:app\.js|style\.css)\?v=\d+)"/g)].map((m) => m[1]);
  assert.equal(loaded.length, 2);
  for (const url of loaded) assert.ok(shell.includes(`./${url}`), `${url} missing from SHELL_FILES`);
});
