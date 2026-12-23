import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";

// Settings → Appearance → Figures swaps each clay icon for the same filename
// under female/, so every male icon needs a female twin (and vice versa).
for (const folder of ["assets/type-icons", "assets/mode-icons"]) {
  test(`${folder}: every clay icon has a female version`, () => {
    const male = readdirSync(folder).filter((f) => /\.(png|webp)$/.test(f)).sort();
    const female = readdirSync(`${folder}/female`).sort();
    assert.ok(male.length > 0);
    assert.deepEqual(female, male);
  });
}

test("figureIconSrc swaps between male and female paths", async () => {
  const { figureIconSrc, setIconFigures } = await import("../screens/mode-icons.js");
  setIconFigures("female");
  assert.equal(figureIconSrc("assets/mode-icons/ladder-dark.webp"), "assets/mode-icons/female/ladder-dark.webp");
  assert.equal(figureIconSrc("assets/mode-icons/female/ladder-dark.webp"), "assets/mode-icons/female/ladder-dark.webp");
  setIconFigures("male");
  assert.equal(figureIconSrc("assets/type-icons/female/pushups-light.png"), "assets/type-icons/pushups-light.png");
  assert.equal(figureIconSrc("assets/type-icons/pushups-light.png"), "assets/type-icons/pushups-light.png");
});
