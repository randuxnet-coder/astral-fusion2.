import test from "node:test";
import assert from "node:assert/strict";
import { createDragonCharacterPacket, validateDragonCharacterPacket, toDragonMeshParts, toLiitutauluDragonParts, saveDragonCharacterPacket, readDragonCharacterPacket, DRAGON_SCHEMA } from "./dragon-character-package.mjs";

const rawPart = (id, points, faces = [[0,1,2]]) => ({
  sourceId: `dragon-12345678-1234-1234-1234-123456789abc-${id}`,
  name: id, shape: "polyline", points, edges: [[0,1],[1,2],[2,0]],
  color: "#63c5a6", skin: { kind: "solid", layout: "faces", faces }
});

test("dragon packet assigns stable IDs and preserves native faces", () => {
  const parts = Array.from({length:50},(_,i)=>rawPart(`part${i}`,[[i,0,0],[i+1,0,0],[i,1,0]]));
  const rig = { joints:new Map([["spine",{id:"spine",parent:null,axis:[0,1,0],offset:[0,0,0],limit:30}]]),
    owners:new Map(parts.map((part,i)=>[`part${i}`,"spine"])) };
  // Match source part keys to the stable source suffix used by the joint map.
  parts.forEach((part,i)=>{ part.sourceId = `dragon-12345678-1234-1234-1234-123456789abc-part${i}`; });
  const result = createDragonCharacterPacket(parts,rig);
  assert.equal(result.ok,true,JSON.stringify(result.errors));
  assert.equal(result.packet.parts[0].sourceId,"astral-dragon-01:part0");
  assert.deepEqual(result.packet.parts[0].skin.faces,[[0,1,2]]);
  assert.equal(validateDragonCharacterPacket(result.packet).ok,true);
  const game = toDragonMeshParts(result.packet);
  assert.equal(game.ok,true);
  assert.deepEqual(game.parts[0].faces,[[2,1,0]]);
  assert.equal(game.parts.length,50);
});

test("dragon validator rejects invalid face indices", () => {
  const parts = Array.from({length:50},(_,i)=>rawPart(`part${i}`,[[i,0,0],[i+1,0,0],[i,1,0]],[[0,1,99]]));
  const rig = { joints:new Map([["spine",{id:"spine",parent:null,axis:[0,1,0],offset:[0,0,0],limit:30}]]),
    owners:new Map(parts.map((part,i)=>[`part${i}`,"spine"])) };
  parts.forEach((part,i)=>{ part.sourceId = `dragon-12345678-1234-1234-1234-123456789abc-part${i}`; });
  const result = createDragonCharacterPacket(parts,rig);
  assert.equal(result.ok,false);
  assert.ok(result.errors.some(error=>error.endsWith("-faces")));
});


test("dragon packet writes and reads back from the shared library key", () => {
  const values = new Map();
  const storage = {
    getItem:key=>values.has(key)?values.get(key):null,
    setItem:(key,value)=>values.set(key,value),
    removeItem:key=>values.delete(key)
  };
  const parts = Array.from({length:50},(_,i)=>rawPart(`part${i}`,[[i,0,0],[i+1,0,0],[i,1,0]]));
  parts.forEach((part,i)=>{ part.sourceId = `dragon-12345678-1234-1234-1234-123456789abc-part${i}`; });
  const rig = { joints:new Map([["spine",{id:"spine",parent:null,axis:[0,1,0],offset:[0,0,0],limit:30}]]),
    owners:new Map(parts.map((part,i)=>[`part${i}`,"spine"])) };
  const built = createDragonCharacterPacket(parts,rig);
  assert.equal(built.ok,true);
  const saved = saveDragonCharacterPacket(storage,built.packet);
  assert.equal(saved.ok,true);
  assert.equal(saved.verified,true);
  assert.equal(values.has(DRAGON_SCHEMA),true);
  assert.equal(readDragonCharacterPacket(storage).ok,true);
});


test("dragon packet rejects broken render-mesh face indices", () => {
  const parts = Array.from({length:50},(_,i)=>rawPart(`part${i}`,[[i,0,0],[i+1,0,0],[i,1,0]]));
  parts.forEach((part,i)=>{
    part.sourceId = `dragon-12345678-1234-1234-1234-123456789abc-part${i}`;
    part.renderMesh = {points:[[0,0,0],[1,0,0],[0,1,0]],faces:[[0,1,4]]};
  });
  const rig = { joints:new Map([["spine",{id:"spine",parent:null,axis:[0,1,0],offset:[0,0,0],limit:30}]]),
    owners:new Map(parts.map((part,i)=>[`part${i}`,"spine"])) };
  const result = createDragonCharacterPacket(parts,rig);
  assert.equal(result.ok,false);
  assert.ok(result.errors.some(error=>error.endsWith("-render-faces")));
});


test("saved dragon packet restores native Liitutaulu parts without losing mesh or stable IDs", () => {
  const parts = Array.from({length:50},(_,i)=>rawPart(`part${i}`,[[i,0,0],[i+1,0,0],[i,1,0]]));
  parts.forEach((part,i)=>{
    part.sourceId = `dragon-12345678-1234-1234-1234-123456789abc-part${i}`;
    part.renderMesh = {points:[[i,0,0],[i+1,0,0],[i,1,0]],faces:[[0,1,2]]};
    part._n3 = "n3-astral-dragon-d01-body";
  });
  const rig = {
    joints:new Map([["spine",{id:"spine",parent:null,axis:[0,1,0],offset:[0,0,0],limit:30}]]),
    owners:new Map(parts.map((part,i)=>[`part${i}`,"spine"]))
  };
  const built = createDragonCharacterPacket(parts,rig);
  assert.equal(built.ok,true);
  const restored = toLiitutauluDragonParts(built.packet,"aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee");
  assert.equal(restored.ok,true);
  assert.equal(restored.parts.length,50);
  assert.equal(restored.parts[0].sourceId,"dragon-aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee-part0");
  assert.equal(restored.parts[0].sourceCharacterId,"astral-dragon-01:part0");
  assert.equal(restored.parts[0].libraryModel,"astral-dragon-d01");
  assert.deepEqual(restored.parts[0].skin.faces,[[0,1,2]]);
  assert.deepEqual(restored.parts[0].renderMesh.faces,[[0,1,2]]);
  assert.equal(restored.parts[0]._n3,"n3-dragon-aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee-body");
  assert.equal(toLiitutauluDragonParts(built.packet,"bad-token").ok,false);
});
