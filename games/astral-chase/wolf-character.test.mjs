import test from "node:test";
import assert from "node:assert/strict";
import {buildWolfCharacter,toLiitutauluWolfStrokes,WOLF_LIBRARY_KEY} from "./wolf-character.mjs";
import {triangulateWolfLibraryPacket} from "./wolf-gallery-mesh.mjs";

test("wolf has a unique, parented quadruped rig",()=>{
 const wolf=buildWolfCharacter();
 assert.equal(wolf.schema,"astral.character.wolf.v1");
 assert.equal(wolf.metadata.rigType,"parented-quadruped-skeleton");
 const names=new Set(wolf.rig.map(b=>b.name));
 assert.equal(names.size,wolf.rig.length);
 for(const bone of wolf.rig)if(bone.parent!==null)assert.ok(names.has(bone.parent),`missing parent: ${bone.name}`);
 for(const name of ["head","muzzle_upper","ear_left","tail_mid","front_elbow_left","hind_knee_right"])assert.ok(names.has(name),`missing anatomical joint: ${name}`);
});

test("wolf exports editable strokes with materials and joint bindings",()=>{
 const wolf=buildWolfCharacter({pose:"walk",tick:12});
 const strokes=toLiitutauluWolfStrokes(wolf);
 assert.ok(strokes.length>=30);
 assert.ok(strokes.every(s=>s.editable&&s.libraryModel==="astral-wolf-01"&&s.points.length>=36&&s.edges.length>=36));
 assert.ok(strokes.every(s=>wolf.rig.some(b=>b.name===s.jointName)));
 assert.ok(wolf.materials.length>=4);
 assert.equal(WOLF_LIBRARY_KEY,"astral.character.library.wolf.v1");
});

test("wolf guide rings generate finite UV triangle surfaces",()=>{
 const packet={schema:WOLF_LIBRARY_KEY,version:1,materials:buildWolfCharacter().materials,strokes:toLiitutauluWolfStrokes()};
 const mesh=triangulateWolfLibraryPacket(packet);
 assert.equal(mesh.meshBuild.parts,packet.strokes.length);
 assert.equal(mesh.meshBuild.triangleParts,packet.strokes.length);
 for(const part of mesh.strokes){
  assert.ok(part.surfaceVertices.length>100);
  assert.ok(part.triangles.length>100);
  assert.equal(part.uvs.length,part.surfaceVertices.length);
  assert.ok(part.uvs.every(uv=>uv.length===2&&uv.every(Number.isFinite)));
  assert.ok(part.triangles.every(face=>face.length===3&&face.every(i=>Number.isInteger(i)&&i>=0&&i<part.surfaceVertices.length)));
 }
});

test("wolf mesh rejects malformed source geometry",()=>{
 assert.throws(()=>triangulateWolfLibraryPacket({strokes:[{points:[[0,0,0]]}]}),/wolf-source-points-invalid/);
});

test("werewolf form has an upright humanoid rig, digitigrade legs and claws",()=>{
 const wolf=buildWolfCharacter({form:"werewolf",pose:"walk",tick:8});
 assert.equal(wolf.form,"werewolf");
 assert.equal(wolf.name,"Astralin ihmissusi");
 assert.equal(wolf.metadata.rigType,"parented-humanoid-digitigrade-skeleton");
 const names=new Set(wolf.rig.map(b=>b.name));
 for(const name of ["spine_mid","upper_arm_left","elbow_right","hand_left","claw_left_1","thigh_right","knee_left","digitigrade_hock_right","foot_left","toe_claw_right_2","tail_tip","chin_beard"])assert.ok(names.has(name),`missing werewolf anatomy: ${name}`);
 for(const bone of wolf.rig)if(bone.parent!==null)assert.ok(names.has(bone.parent),`missing parent: ${bone.name}`);
 const strokes=toLiitutauluWolfStrokes(wolf);
 assert.ok(strokes.length>=40);
 assert.ok(strokes.some(stroke=>stroke.name.includes("claw")));
 assert.ok(wolf.materials.some(material=>material.id==="wolf-claw"));
});
