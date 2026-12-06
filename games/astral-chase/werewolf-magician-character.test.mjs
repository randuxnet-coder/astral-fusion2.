import test from "node:test";
import assert from "node:assert/strict";
import {createAstralObjectRegistry,validateAstralObjectRegistry} from "./shared-object-registry.mjs";
import {buildWerewolfMagicianCharacter,toLiitutauluWerewolfMagicianStrokes,createWerewolfMagicianGalleryDescriptor,stageWerewolfMagicianGalleryVersion,WEREWOLF_MAGician_ID,WEREWOLF_MAGician_ASSET_REF} from "./werewolf-magician-character.mjs";

test("composite character preserves the werewolf skeleton and adds wizard costume rig parts",()=>{
 const actor=buildWerewolfMagicianCharacter({pose:"idle"});
 assert.equal(actor.name,"Taikuri-ihmissusi");
 assert.equal(actor.form,"werewolf-magician");
 assert.equal(actor.metadata.rigType,"humanoid-digitigrade-wizard-costume");
 const names=new Set(actor.rig.map(j=>j.name));
 for(const name of ["head","chin_beard","digitigrade_hock_left","tail_tip","wizard_robe_body","wizard_cape","wizard_hat_brim","wizard_hat_crown","wizard_hat_tip","wizard_staff_grip","wizard_staff_orb"])assert.ok(names.has(name),`missing part: ${name}`);
 for(const joint of actor.rig)if(joint.parent!==null)assert.ok(names.has(joint.parent),`missing parent: ${joint.name}`);
});

test("wizard costume uses separate materials and exports editable strokes",()=>{
 const actor=buildWerewolfMagicianCharacter();
 for(const id of ["wizard-robe","wizard-gold","wizard-vest","wizard-hat","wizard-cape","wizard-orb"])assert.ok(actor.materials.some(m=>m.id===id));
 const strokes=toLiitutauluWerewolfMagicianStrokes(actor);
 assert.ok(strokes.length>=40);
 assert.ok(strokes.some(s=>s.libraryModel===WEREWOLF_MAGician_ID&&s.name.includes("wizard hat")));
 assert.ok(strokes.every(s=>s.actorName==="Taikuri-ihmissusi"&&s.editable));
});

test("game gallery descriptor is a controllable living character with ground movement",()=>{
 const descriptor=createWerewolfMagicianGalleryDescriptor();
 assert.equal(descriptor.id,WEREWOLF_MAGician_ID);
 assert.equal(descriptor.objectClass,"living-character");
 assert.equal(descriptor.motion.mode,"ground");
 assert.equal(descriptor.model.geometryType,"composed-mesh");
 assert.equal(descriptor.model.geometryRef,WEREWOLF_MAGician_ASSET_REF);
});

test("gallery registration stages candidate only and never approves it automatically",()=>{
 const actor=buildWerewolfMagicianCharacter();
 const registry=stageWerewolfMagicianGalleryVersion(createAstralObjectRegistry(),actor,{version:1,stagedAt:"2026-12-06"});
 assert.equal(validateAstralObjectRegistry(registry).ok,true);
 const entry=registry.entries.find(item=>item.objectId===WEREWOLF_MAGician_ID);
 assert.ok(entry);
 assert.equal(entry.versions[0].status,"candidate");
 assert.equal(entry.approvedVersion,null);
 assert.equal(entry.versions[0].assetRef,WEREWOLF_MAGician_ASSET_REF);
});
