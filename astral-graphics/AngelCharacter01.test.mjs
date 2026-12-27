import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";

test("angel renderer is a standalone winged character with a halo and flight animation", () => {
  const source = readFileSync(new URL("./AngelCharacter01.mjs", import.meta.url), "utf8");
  assert.match(source, /export function createAngelRenderer/);
  assert.match(source, /angel-halo/);
  assert.match(source, /angel-left-wing/);
  assert.match(source, /angel-right-wing/);
  assert.match(source, /mode === "fly"/);
  assert.match(source, /Math\.sin\(Date\.now\(\) \/ 1000 \* 8\)/);
  assert.doesNotMatch(source, /Viikatemies|Taikuri|reaper/i);
});

test("angel drive pose reaches both steering-wheel grips and folds the wings", () => {
  const source = readFileSync(new URL("./AngelCharacter01.mjs", import.meta.url), "utf8");
  assert.match(source, /aimArmAt\(leftArm, \[-0\.3, 1\.31, 0\], \[-0\.18, 1\.12, 0\.52\]\)/);
  assert.match(source, /aimArmAt\(rightArm, \[0\.3, 1\.31, 0\], \[0\.18, 1\.12, 0\.52\]\)/);
  assert.match(source, /leftLeg\.position\.y = driving \? 0\.78/);
  assert.match(source, /rightLeg\.position\.y = driving \? 0\.78/);
});


test("angel has visible seated poses for tram and crane plus alternating ladder reach", () => {
  const source = readFileSync(new URL("./AngelCharacter01.mjs", import.meta.url), "utf8");
  assert.match(source, /const seated = driving \|\| mode === "ride" \|\| mode === "cab"/);
  assert.match(source, /else if \(mode === "cab"\)/);
  assert.match(source, /else if \(mode === "ride"\)/);
  assert.match(source, /else if \(climbing\)/);
  assert.match(source, /aimArmAt\(leftArm, \[-0\.3, 1\.31, 0\], \[-0\.22, 1\.04, 0\.44\]\)/);
  assert.match(source, /leftWing\.rotation\.z = -0\.2/);
});
