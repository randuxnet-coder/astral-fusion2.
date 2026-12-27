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
  assert.doesNotMatch(source, /Viikatemies|Taikuri|reaper|wizard/i);
});
