import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";
const root=process.cwd();
const build=spawnSync(process.execPath,["astral-graphics/build-taikurin-raksa01.mjs"],{cwd:root,stdio:"inherit"});
if(build.error||build.status!==0)throw build.error||new Error("Taikurin Raksa bundle failed: "+build.status);
const source=resolve(root,"experiments/astral-graphics-chase01");
const target=resolve(root,"dist/taikurin-raksa");
const required=["taikurin-raksa01.html","dist/taikurin-raksa01.mjs"];
for(const file of required)assert.ok(existsSync(resolve(source,file)),"Missing "+file);
rmSync(target,{recursive:true,force:true});mkdirSync(target,{recursive:true});
cpSync(resolve(source,"taikurin-raksa01.html"),resolve(target,"index.html"));
cpSync(resolve(source,"dist/taikurin-raksa01.mjs"),resolve(target,"taikurin-raksa01.mjs"));
const models=resolve(target,"models");mkdirSync(models,{recursive:true});
for(const file of ["attachment-d08a.js","d16zb-magician-model.js","d16v-magician.js","d16w-finger-joints.js","city-d06.js"]){
 const from=resolve(root,"board-source/board/liitutaulu",file);
 assert.ok(existsSync(from),"Missing Taikuri model "+file);
 cpSync(from,resolve(models,file));
}
console.log("TAIKURIN RAKSA 01 PUBLISH PASS /taikurin-raksa/");
