import assert from "node:assert/strict";
import {buildFoxCharacter,toLiitutauluFoxStrokes,FOX_CHARACTER_ID,FOX_CHARACTER_SCHEMA,FOX_LIBRARY_KEY} from "./fox-character.mjs";
const character=buildFoxCharacter({tick:4,pose:"walk"});
assert.equal(character.schema,FOX_CHARACTER_SCHEMA);
assert.equal(character.id,FOX_CHARACTER_ID);
assert.equal(character.name,"Astralin kettu");
assert.equal(character.metadata.editable,true);
assert.equal(character.metadata.rigType,"parented-quadruped-skeleton");
assert.ok(character.rig.length>=45&&character.rig.length<=100,"fox rig must have a detailed but manageable number of joints");
assert.equal(character.metadata.jointCount,character.rig.length);
const names=new Set(character.rig.map(b=>b.name));
assert.equal(names.size,character.rig.length,"joint names must be unique");
for(const bone of character.rig){if(bone.parent)assert.ok(names.has(bone.parent),"every joint parent must exist: "+bone.name)}
for(const required of ["pelvis","spine_lower","spine_mid","chest","neck","head","muzzle_upper","muzzle_lower","nose","ear_left","ear_right","tail_base","tail_mid","tail_tip","front_paw_left","front_paw_right","hind_paw_left","hind_paw_right"])assert.ok(names.has(required),"missing fox anatomy: "+required);
const strokes=toLiitutauluFoxStrokes(character);
assert.equal(strokes.length,character.rig.filter(b=>b.shape!=="none").length);
assert.ok(strokes.length>=44);
assert.equal(new Set(strokes.map(s=>s.sourceId)).size,strokes.length);
for(const stroke of strokes){
 assert.equal(stroke.libraryModel,FOX_CHARACTER_ID);
 assert.ok(stroke.sourceId.startsWith("astral-fox-01:"));
 assert.equal(stroke.shape,"sphere");
 assert.equal(stroke.editable,true);
 assert.ok(stroke.points.length>=36&&stroke.edges.length>=36);
 assert.ok(stroke.points.every(p=>p.length===3&&p.every(Number.isFinite)));
 assert.ok(stroke.edges.every(([a,b])=>Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&b<stroke.points.length));
 assert.ok(character.materials.some(m=>m.id===stroke.material),"every fox material must be declared");
}
assert.ok(character.materials.some(m=>m.id==="fox-fur"&&m.texture==="procedural-fur"));
assert.ok(character.materials.some(m=>m.id==="fox-cream"&&m.texture==="procedural-fur"));
assert.ok(strokes.some(s=>s.jointName==="tail_tip"&&s.material==="fox-white"),"tail tip must have a separate white material");
assert.ok(strokes.some(s=>s.jointName==="ear_inner_left"&&s.material==="fox-pink"),"inner ears must have a separate pink material");
const again=toLiitutauluFoxStrokes(buildFoxCharacter({tick:4,pose:"walk"}));
assert.deepEqual(again,strokes,"fox geometry export must be deterministic");
const placed=toLiitutauluFoxStrokes(character,{scale:.5,origin:[1,2,3]});
assert.notDeepEqual(placed[0].points[0],strokes[0].points[0],"fox library placement options must apply");
assert.equal(FOX_LIBRARY_KEY,"astral.character.library.fox.v1");
console.log("Astral fox character tests passed");
