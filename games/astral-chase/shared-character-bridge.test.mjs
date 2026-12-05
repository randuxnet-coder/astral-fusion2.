import test from "node:test";
import assert from "node:assert/strict";
import {
  CHARACTER_LIBRARY, characterKey, validateCharacterPacket,
  parseCharacterPacket, readCharacterPacket, writeCharacterPacket,
  cloneCharacterPacket, characterLibraryStatus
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
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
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
