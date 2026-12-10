import test from "node:test";
import assert from "node:assert/strict";
import {buildSeikkaCrystalGeometry,createSeikkaCrystalQuest,installSeikkaCrystalQuest,removeSeikkaCrystalParts} from "./crystal-quest.mjs";
const home=[0,0,4],crystals=[{id:"azure",offset:[-8,5,-12]},{id:"violet",offset:[10,7,-20]},{id:"gold",offset:[16,4,0]}];
test("crystal quest creates real four-point XYZ faces for home and three sky crystals",()=>{
 const parts=buildSeikkaCrystalGeometry(home);assert.equal(parts.length,17);
 assert.ok(parts.every(p=>p.points.length===4&&p.points.flat().every(Number.isFinite)));
 assert.equal(parts.filter(p=>/^seikka\.crystal\.(azure|violet|gold)\./.test(p.sourceId)).length,12);
 assert.ok(parts[0].points.every(p=>p[1]===home[1]-.4),"home pad top aligns with the dragon ground level");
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

test("install adds the field geometry once and exposes a fresh quest state",()=>{
 const inserted=[],removed=[],editor={
  addParts(parts){inserted.push(...parts);return true;},
  removePartsBySourceIds(ids){removed.push(...ids);return true;}
 };
 const first=installSeikkaCrystalQuest(editor,{home});
 const second=installSeikkaCrystalQuest(editor,{home});
 assert.equal(first.ok,true);assert.equal(second,first);
 assert.equal(inserted.length,17);
 assert.equal(first.quest.status().collected,0);
});

test("pickup removes only its four crystal faces through the existing editor delete action",()=>{
 const names=["Käyttäjän oma luonnos",...Array.from({length:4},(_,i)=>"Seikka · Sininen kristalli · särmä "+(i+1))];
 let selected=-1;
 const skinEditor={objects:()=>names.slice(),select:index=>{selected=index;}};
 const deleteButton={textContent:"Poista valittu",click(){names.splice(selected,1);selected=-1;}};
 const windowRef={AstralSkinEditor:skinEditor};
 const documentRef={querySelectorAll:()=>[deleteButton]};
 assert.equal(removeSeikkaCrystalParts({},"azure",{windowRef,documentRef}),true);
 assert.deepEqual(names,["Käyttäjän oma luonnos"]);
});

test("failed pickup removal does not falsely count a crystal as collected",()=>{
 const quest=createSeikkaCrystalQuest({home,crystals,removeParts:()=>false});
 const target=home.map((v,i)=>v+crystals[0].offset[i]);
 const state=quest.step(target);
 assert.equal(state.collected,0);
 assert.ok(state.remaining.includes("azure"));
});
