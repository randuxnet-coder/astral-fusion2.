import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const build = spawnSync(process.execPath, ["astral-graphics/build-taikuri-demo.mjs"], {
  cwd: root, stdio: "inherit",
});
if (build.error || build.status !== 0) {
  throw build.error || new Error("Astral taikuri bundle failed: " + build.status);
}

const sourceDir = resolve(root, "experiments/astral-graphics-chase01");
const sourceDist = resolve(sourceDir, "dist");
const target = resolve(root, "dist/taikuri");
const required = [
  "taikuri.html",
  "dist/taikuri-demo.mjs",
];
for (const file of required) assert.ok(existsSync(resolve(sourceDir, file)), `Missing preview file: ${file}`);

// Mallimoduulit ovat Liitutaulun board-lähteitä; esikatselu on itsenäinen
// sivu, joten ne kopioidaan sen mukana (ei boardin manifestia, dist on
// rakennettu tuotos).
const modelFiles = [
  "attachment-d08a.js",
  "d16zb-magician-model.js",
  "d16v-magician.js",
  "d16w-finger-joints.js",
  "city-d06.js",
];
for (const file of modelFiles) {
  assert.ok(existsSync(resolve(root, "board-source/board/liitutaulu", file)), `Missing model file: ${file}`);
}

rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });
cpSync(resolve(sourceDir, "taikuri.html"), resolve(target, "taikuri.html"));
cpSync(resolve(sourceDist, "taikuri-demo.mjs"), resolve(target, "dist/taikuri-demo.mjs"));
cpSync(resolve(sourceDist, "taikuri-demo.mjs.map"), resolve(target, "dist/taikuri-demo.mjs.map"));
for (const file of modelFiles) {
  cpSync(resolve(root, "board-source/board/liitutaulu", file), resolve(target, file));
}

for (const file of ["taikuri.html", "dist/taikuri-demo.mjs", ...modelFiles]) {
  assert.ok(existsSync(resolve(target, file)), `Missing published file: ${file}`);
}
console.log("ASTRAL-TAIKURI-PREVIEW-PUBLISH PASS /taikuri/ (pelattava taikuri, koko ruutu)");
