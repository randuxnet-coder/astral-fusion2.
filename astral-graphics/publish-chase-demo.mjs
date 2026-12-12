import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const build = spawnSync(process.execPath, ["astral-graphics/build-chase-demo.mjs"], {
  cwd: root,
  stdio: "inherit",
});
if (build.error || build.status !== 0) {
  throw build.error || new Error("Chase-grafiikkademon paketointi epäonnistui: " + build.status);
}

const sourcePage = resolve(root, "experiments/astral-graphics-chase01/index.html");
const sourceDist = resolve(root, "experiments/astral-graphics-chase01/dist");
const target = resolve(root, "dist/astral-graphics-chase01");
assert.ok(existsSync(sourcePage), "Chase-kokeen HTML-sivu löytyy");
assert.ok(existsSync(resolve(sourceDist, "graphics-demo.mjs")), "Paikallinen grafiikkapaketti löytyy");

rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });
cpSync(sourcePage, resolve(target, "index.html"));
cpSync(sourceDist, resolve(target, "dist"), { recursive: true });

assert.ok(existsSync(resolve(target, "index.html")), "Chase-sivu kopioitiin Vercelin dist-julkaisuun");
assert.ok(existsSync(resolve(target, "dist/graphics-demo.mjs")), "Grafiikkapaketti kopioitiin Vercelin dist-julkaisuun");
console.log("ASTRAL-CHASE-PREVIEW-PUBLISH PASS /astral-graphics-chase01/ (HTML + paikallinen bundle)");
