import test from "node:test";
import assert from "node:assert/strict";
import {buildSeikkaCrystalGeometry,createSeikkaCrystalQuest} from "./crystal-quest.mjs";
const home=[0,0,4],crystals=[{id:"azure",offset:[-8,5,-12]},{id:"violet",offset:[10,7,-20]},{id:"gold",offset:[16,4,0]}];
test("crystal quest creates real four-point XYZ faces for home and three sky crystals",()=>{
 const parts=buildSeikkaCrystalGeometry(home);assert.equal(parts.length,17);
 assert.ok(parts.every(p=>p.points.length===4&&p.points.flat().every(Number.isFinite)));
 assert.equal(parts.filter(p=>/^seikka\\.crystal\\.(azure|violet|gold)\\./.test(p.sourceId)).length,12);
});
test("dragon collects crystals only within flight range and removes each pickup geometry",()=>{
 const removed=[],quest=createSeikkaCrystalQuest({home,crystals,removeParts:ids=>removed.push(...ids)});
 assert.equal(quest.step([30,30,30]).collected,0);
 for(const crystal of crystals)quest.step(home.map((v,i)=>v+crystal.offset[i]));
 const state=quest.status();assert.equal(state.collected,3);assert.equal(state.remaining.length,0);
 assert.equal(removed.length,3);assert.ok(removed.every(id=>id.startsWith("seikka.crystal.")));
});
test("quest completes only after all crystals return home while landed",()=>{
 const quest=createSeikkaCrystalQuest({home,crystals});
 for(const crystal of crystals)quest.step(home.map((v,i)=>v+crystal.offset[i]));
 assert.equal(quest.step(home,{landed:false}).complete,false);
 assert.equal(quest.step([8,0,4],{landed:true}).complete,false);
 assert.equal(quest.step(home,{landed:true}).complete,true);
});
