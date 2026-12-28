import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const build = spawnSync(process.execPath, ["astral-graphics/build-karttapohja-demo.mjs"], {
  cwd: root, stdio: "inherit",
});
if (build.error || build.status !== 0) {
  throw build.error || new Error("Astral karttapohja bundle failed: " + build.status);
}

const sourceDir = resolve(root, "experiments/astral-graphics-chase01");
const sourceDist = resolve(sourceDir, "dist");
const target = resolve(root, "dist/senatintori-karttapohja");
const required = [
  "karttapohja.html",
  "dist/karttapohja-demo.mjs",
];
for (const file of required) assert.ok(existsSync(resolve(sourceDir, file)), `Missing preview file: ${file}`);

rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });
cpSync(resolve(sourceDir, "karttapohja.html"), resolve(target, "karttapohja.html"));
// Vercelin kansioreitti /senatintori-karttapohja/ etsii index.html-tiedoston.
// Säilytä myös alkuperäinen nimi yhteensopivuutta varten.
cpSync(resolve(sourceDir, "karttapohja.html"), resolve(target, "index.html"));
cpSync(resolve(sourceDist, "karttapohja-demo.mjs"), resolve(target, "dist/karttapohja-demo.mjs"));
cpSync(resolve(sourceDist, "karttapohja-demo.mjs.map"), resolve(target, "dist/karttapohja-demo.mjs.map"));
// Taikurin mallitiedostot (klassiset skriptit, HTML lataa ne ennen
// demobundlea — sama käytäntö kuin pelattavassa esikatselussa).
const modelDir = resolve(root, "board-source", "board", "liitutaulu");
for (const file of ["attachment-d08a.js", "d16zb-magician-model.js", "d16v-magician.js", "d16w-finger-joints.js", "city-d06.js"]) {
  assert.ok(existsSync(resolve(modelDir, file)), `Missing wizard model file: ${file}`);
  cpSync(resolve(modelDir, file), resolve(target, file));
}

for (const file of ["karttapohja.html", "dist/karttapohja-demo.mjs"]) {
  assert.ok(existsSync(resolve(target, file)), `Missing published file: ${file}`);
}
console.log("ASTRAL-KARTTAPOHJA-PREVIEW-PUBLISH PASS /senatintori-karttapohja/ (karttapohja + apuikkuna + taikuri)");
