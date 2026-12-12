import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";

const root=process.cwd();
const build=spawnSync(process.execPath,["astral-graphics/build-chase-demo.mjs"],{
  cwd:root,stdio:"inherit",
});
if(build.error||build.status!==0){
  throw build.error||new Error("Astral graphics bundle failed: "+build.status);
}

const sourceDir=resolve(root,"experiments/astral-graphics-chase01");
const sourceDist=resolve(sourceDir,"dist");
const target=resolve(root,"dist/astral-graphics-chase01");
const required=[
  "index.html",
  "senatintori.html",
  "dist/graphics-demo.mjs",
  "dist/senatintori-demo.mjs",
];
for(const file of required)assert.ok(existsSync(resolve(sourceDir,file)),`Missing preview file: ${file}`);

rmSync(target,{recursive:true,force:true});
mkdirSync(target,{recursive:true});
cpSync(resolve(sourceDir,"index.html"),resolve(target,"index.html"));
cpSync(resolve(sourceDir,"senatintori.html"),resolve(target,"senatintori.html"));
cpSync(sourceDist,resolve(target,"dist"),{recursive:true});

for(const file of required)assert.ok(existsSync(resolve(target,file)),`Missing published file: ${file}`);
console.log("ASTRAL-CHASE-PREVIEW-PUBLISH PASS /astral-graphics-chase01/ (Chase + Senaatintori/lohikäärme)");
