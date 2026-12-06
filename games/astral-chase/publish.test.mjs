import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {publish} from "./publish.mjs";
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"astral-rabbit-publish-"));
try{
 const source=path.join(tmp,"source"),root=path.join(tmp,"dist");
 fs.mkdirSync(source,{recursive:true});
 const files=["prototype3d.html","core.mjs","levels.mjs","scene3d.mjs","rabbit-rig.mjs","rabbit-character.mjs","fox-rig.mjs","fox-character.mjs","snake-rig.mjs","snake-character.mjs"];
 const content={
  "prototype3d.html":'<script type="module">import "./core.mjs";import "./scene3d.mjs";</script>',
  "core.mjs":'import "./levels.mjs";',
  "levels.mjs":"export const LEVELS={};",
  "scene3d.mjs":'import "./rabbit-character.mjs";',
  "rabbit-rig.mjs":"export function buildRabbitRig(){}",
  "rabbit-character.mjs":'import {buildRabbitRig} from "./rabbit-rig.mjs";',
  "fox-rig.mjs":"export function buildFoxRig(){}",
  "fox-character.mjs":'import {buildFoxRig} from "./fox-rig.mjs";',
  "snake-rig.mjs":"export function buildSnakeRig(){}",
  "snake-character.mjs":'import {buildSnakeRig} from "./snake-rig.mjs";'
 };
 for(const name of files)fs.writeFileSync(path.join(source,name),content[name]);
 const result=publish({source,root});
 assert.equal(result.gameEntry,"/pupupeli/");
 assert.equal(result.sharedCharacter,"/games/astral-chase/rabbit-character.mjs");
 assert.equal(result.sharedFox,"/games/astral-chase/fox-character.mjs");
 assert.equal(result.sharedSnake,"/games/astral-chase/snake-character.mjs");
 for(const name of files.slice(1)){
  assert.equal(fs.readFileSync(path.join(root,"pupupeli",name),"utf8"),content[name]);
  assert.equal(fs.readFileSync(path.join(root,"games","astral-chase",name),"utf8"),content[name]);
 }
 assert.equal(fs.readFileSync(path.join(root,"pupupeli","index.html"),"utf8"),content["prototype3d.html"]);
 assert.ok(fs.readFileSync(path.join(root,"games","astral-chase","fox-character.mjs"),"utf8").includes('"./fox-rig.mjs"'));
 assert.ok(fs.readFileSync(path.join(root,"games","astral-chase","snake-character.mjs"),"utf8").includes('"./snake-rig.mjs"'));
 console.log("ASTRAL-RABBIT-PUBLISH-TEST PASS "+JSON.stringify({copiedFiles:19,gameEntry:true,sharedModule:true,relativeImports:true}));
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
