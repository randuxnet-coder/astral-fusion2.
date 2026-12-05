import test from "node:test";
import assert from "node:assert/strict";
import {
  CHARACTER_LIBRARY, characterKey, validateCharacterPacket,
  parseCharacterPacket, readCharacterPacket, writeCharacterPacket,
  cloneCharacterPacket, characterLibraryStatus, toGameCharacterParts,
  restoreCharacterPacket
} from "./shared-character-bridge.mjs";

const packet = (character) => ({
  schema: CHARACTER_LIBRARY[character].key,
  name: character,
  version: 1,
  materials: [{ id: "fur", color: "#e8dcc8", texture: "procedural-fur" }],
  strokes: [{
    name: "test part", jointName: "head", parentJoint: null,
    sourceId: `${CHARACTER_LIBRARY[character].idPrefix}head`,
    material: "rabbit-fur", editable: true,
    points: [[0,0,0],[1,0,0],[0,1,0],[0,0,1]],
    edges: [[0,1],[1,2],[2,3],[3,0]]
  }]
});
const memoryStorage = () => {
  const values = new Map();
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
};

test("keeps the three character libraries isolated", () => {
  assert.notEqual(characterKey("rabbit"), characterKey("fox"));
  assert.notEqual(characterKey("fox"), characterKey("snake"));
  assert.deepEqual(Object.keys(CHARACTER_LIBRARY), ["rabbit", "fox", "snake"]);
});

test("validates and round-trips editable geometry and rig metadata", () => {
  const storage = memoryStorage(), original = packet("rabbit");
  const saved = writeCharacterPacket(storage, "rabbit", original);
  assert.equal(saved.ok, true);
  const loaded = readCharacterPacket(storage, "rabbit");
  assert.equal(loaded.ok, true);
  assert.deepEqual(loaded.packet.strokes, original.strokes);
  assert.equal(loaded.packet.materials[0].texture, "procedural-fur");
  assert.equal(loaded.packet.strokes[0].parentJoint, null);
});

test("rejects cross-character packets and malformed geometry", () => {
  assert.equal(validateCharacterPacket(packet("rabbit"), "fox").ok, false);
  const malformed = packet("rabbit");
  malformed.strokes[0].edges = [[0, 999]];
  assert.equal(validateCharacterPacket(malformed, "rabbit").ok, false);
});

test("does not mutate the caller's packet while writing", () => {
  const storage = memoryStorage(), original = packet("fox");
  const before = JSON.stringify(original);
  assert.equal(writeCharacterPacket(storage, "fox", original).ok, true);
  assert.equal(JSON.stringify(original), before);
});

test("returns a safe clone and rejects corrupt local storage", () => {
  const storage = memoryStorage();
  storage.setItem(characterKey("snake"), "{not-json");
  assert.deepEqual(parseCharacterPacket(storage.getItem(characterKey("snake")), "snake").errors, ["invalid-json"]);
  const copied = cloneCharacterPacket(packet("snake"), "snake");
  assert.equal(copied.ok, true);
  assert.notEqual(copied.packet, packet("snake"));
});

test("reports each character library independently", () => {
  const storage = memoryStorage();
  writeCharacterPacket(storage, "rabbit", packet("rabbit"));
  writeCharacterPacket(storage, "snake", packet("snake"));
  const status = characterLibraryStatus(storage);
  assert.equal(status.rabbit.saved, true);
  assert.equal(status.fox.saved, false);
  assert.equal(status.snake.saved, true);
});

test("adapts saved Liitutaulu ellipsoid geometry without dropping rig metadata", () => {
  const angle = .61, c = Math.cos(angle), s = Math.sin(angle);
  const rotate = p => [c*p[0]+s*p[2], p[1], -s*p[0]+c*p[2]];
  const points = [];
  for (const plane of [0,1,2]) for (let i=0;i<12;i+=1) {
    const a=i*Math.PI*2/12;
    const p=plane===0?[2*Math.cos(a),Math.sin(a),0]:
      plane===1?[2*Math.cos(a),0,.5*Math.sin(a)]:
      [0,Math.sin(a),.5*Math.cos(a)];
    points.push(rotate(p));
  }
  const source=packet("rabbit");
  source.strokes[0].points=points;
  source.strokes[0].parentJoint="torso";
  source.strokes[0].sourceId="astral-rabbit-01:head";
  source.strokes[0].libraryModel="astral-rabbit-01";
  const result=toGameCharacterParts(source,"rabbit");
  assert.equal(result.ok,true);
  assert.equal(result.parts.length,1);
  const part=result.parts[0];
  assert.equal(part.sourceCharacterId,"astral-rabbit-01:head");
  assert.equal(part.parentJoint,"torso");
  assert.equal(part.jointName,"head");
  assert.ok(part.basis.every(axis=>axis.length===3&&axis.every(Number.isFinite)));
  const ratios=part.radii.slice().sort((a,b)=>b-a);
  assert.ok(Math.abs(ratios[0]/ratios[1]-2)<.03);
  assert.ok(Math.abs(ratios[1]/ratios[2]-2)<.03);
});

test("adapts fox and snake libraries through the same lossless packet contract", () => {
  for (const character of ["fox","snake"]) {
    const source=packet(character);
    const result=toGameCharacterParts(source,character);
    assert.equal(result.ok,true,character);
    assert.equal(result.parts.length,1,character);
    assert.equal(result.parts[0].sourceCharacterId,source.strokes[0].sourceId);
    assert.deepEqual(result.parts[0].sourceStroke,source.strokes[0]);
  }
});


test("writes a recovery point before replacing a shared character", () => {
  const storage = memoryStorage(), original = packet("rabbit");
  assert.equal(writeCharacterPacket(storage, "rabbit", original).ok, true);
  const updated = packet("rabbit");
  updated.strokes[0].name = "edited head";
  const saved = writeCharacterPacket(storage, "rabbit", updated);
  assert.equal(saved.ok, true);
  assert.equal(saved.verified, true);
  assert.equal(saved.recovery, true);
  assert.equal(readCharacterPacket(storage, "rabbit").packet.strokes[0].name, "edited head");
  const restored = restoreCharacterPacket(storage, "rabbit");
  assert.equal(restored.ok, true);
  assert.equal(readCharacterPacket(storage, "rabbit").packet.strokes[0].name, "test part");
});

test("rolls back the live character if a storage write fails", () => {
  const storage = memoryStorage(), original = packet("fox");
  assert.equal(writeCharacterPacket(storage, "fox", original).ok, true);
  const before = storage.getItem(characterKey("fox"));
  let fail = true;
  const failing = {
    getItem: key => storage.getItem(key),
    setItem: (key, value) => {
      if (key === characterKey("fox") && fail) { fail = false; throw new Error("quota"); }
      storage.setItem(key, value);
    },
    removeItem: key => storage.removeItem(key)
  };
  const changed = packet("fox");
  changed.strokes[0].name = "must not replace";
  const result = writeCharacterPacket(failing, "fox", changed);
  assert.equal(result.ok, false);
  assert.equal(storage.getItem(characterKey("fox")), before);
  assert.equal(readCharacterPacket(storage, "fox").ok, true);
});
