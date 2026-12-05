// Publish the rabbit game and its shared character module into the static build.
// The game gets a stable /pupupeli/ entry; Liitutaulu imports the same module from /games/.
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import assert from "node:assert/strict";

const here=path.dirname(fileURLToPath(import.meta.url));
const required=["core.mjs","levels.mjs","scene3d.mjs","rabbit-rig.mjs","rabbit-character.mjs","fox-rig.mjs","fox-character.mjs","snake-rig.mjs","snake-character.mjs"];
export function publish({source=here,root="dist",copy=(a,b)=>fs.copyFileSync(a,b)}={}){
 const gameDir=path.join(root,"pupupeli");
 const sharedDir=path.join(root,"games","astral-chase");
 fs.mkdirSync(gameDir,{recursive:true});
 fs.mkdirSync(sharedDir,{recursive:true});
 const html=path.join(source,"prototype3d.html");
 assert.ok(fs.existsSync(html),"Missing rabbit game entry HTML");
 copy(html,path.join(gameDir,"index.html"));
 for(const name of required){
  const from=path.join(source,name);
  assert.ok(fs.existsSync(from),"Missing rabbit game module: "+name);
  copy(from,path.join(gameDir,name));
  copy(from,path.join(sharedDir,name));
 }
 const entry=fs.readFileSync(path.join(gameDir,"index.html"),"utf8");
 for(const name of ["./core.mjs","./scene3d.mjs"])assert.ok(entry.includes(name),"Missing game import "+name);
 const character=fs.readFileSync(path.join(sharedDir,"rabbit-character.mjs"),"utf8");
 const fox=fs.readFileSync(path.join(sharedDir,"fox-character.mjs"),"utf8");
 const snake=fs.readFileSync(path.join(sharedDir,"snake-character.mjs"),"utf8");
 assert.ok(fox.includes('"./fox-rig.mjs"'),"Shared fox rig import missing");
 assert.ok(character.includes('"./rabbit-rig.mjs"'),"Shared character rig import missing");
 assert.ok(snake.includes('"./snake-rig.mjs"'),"Shared snake rig import missing");
 return {gameEntry:"/pupupeli/",sharedCharacter:"/games/astral-chase/rabbit-character.mjs",sharedFox:"/games/astral-chase/fox-character.mjs",sharedSnake:"/games/astral-chase/snake-character.mjs",files:required.length+1};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const result=publish();console.log("ASTRAL-RABBIT-PUBLISH PASS "+JSON.stringify(result));
}
