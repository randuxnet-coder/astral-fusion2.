import test from "node:test";
import assert from "node:assert/strict";
import {
  createSeikkaMultiplayerRoom,
  createSeikkaMultiplayerCommand,
  validateSeikkaMultiplayerRoom,
  validateSeikkaMultiplayerCommand,
  evaluateSeikkaMultiplayerCommand
} from "./seikka-multiplayer-contract01.mjs";

const room = () => createSeikkaMultiplayerRoom({
  roomId: "room_01", ownerId: "player_a", world: "surface",
  participants: [
    { playerId: "player_a", role: "owner", characterId: "dragon", connected: true },
    { playerId: "player_b", role: "player", characterId: "fox", connected: true },
    { playerId: "player_c", role: "spectator", characterId: null, connected: true }
  ]
});
const command = (overrides = {}) => createSeikkaMultiplayerCommand({
  roomId: "room_01", playerId: "player_b", commandId: "cmd_01",
  sequence: 1, baseRevision: 0, world: "surface", type: "move",
  payload: { x: 1, z: 2 }, ...overrides
});

test("private room contract validates owner, participants, and world", () => {
  const snapshot = room();
  assert.equal(validateSeikkaMultiplayerRoom(snapshot), true);
  assert.equal(snapshot.status, "private");
  assert.equal(Object.isFrozen(snapshot), true);
});
test("room rejects duplicate participants, missing owner, and excess players", () => {
  const base = room();
  assert.equal(validateSeikkaMultiplayerRoom({ ...base, participants: [...base.participants, base.participants[1]] }), false);
  assert.equal(validateSeikkaMultiplayerRoom({ ...base, ownerId: "missing" }), false);
  assert.equal(validateSeikkaMultiplayerRoom({ ...base, participants: Array.from({length:9},(_,i)=>({playerId:"p"+i,role:i===0?"owner":"player",characterId:null,connected:true})) }), false);
});
test("command contract validates sequence, revision, and payload size", () => {
  const valid = command();
  assert.equal(validateSeikkaMultiplayerCommand(valid), true);
  assert.equal(validateSeikkaMultiplayerCommand({ ...valid, sequence: 0 }), false);
  assert.equal(validateSeikkaMultiplayerCommand({ ...valid, payload: { data: "x".repeat(5000) } }), false);
});
test("server-side gate rejects stale, duplicate, disconnected, and wrong-world commands", () => {
  const snapshot = room();
  assert.equal(evaluateSeikkaMultiplayerCommand(snapshot, command()).accepted, true);
  assert.equal(evaluateSeikkaMultiplayerCommand(snapshot, command({ baseRevision: 3 })).reason, "stale-revision");
  assert.equal(evaluateSeikkaMultiplayerCommand(snapshot, command(), { seenCommandIds: ["cmd_01"] }).reason, "duplicate-command");
  assert.equal(evaluateSeikkaMultiplayerCommand(snapshot, command({ world: "hell" })).reason, "wrong-world");
  const disconnected = { ...snapshot, participants: snapshot.participants.map(p => p.playerId === "player_b" ? { ...p, connected: false } : p) };
  assert.equal(evaluateSeikkaMultiplayerCommand(disconnected, command()).reason, "player-not-connected");
});
test("role permissions prevent spectators from moving and players from building", () => {
  const snapshot = room();
  assert.equal(evaluateSeikkaMultiplayerCommand(snapshot, command({ playerId: "player_c", type: "move" })).reason, "role-forbidden");
  assert.equal(evaluateSeikkaMultiplayerCommand(snapshot, command({ type: "build-propose" })).reason, "build-forbidden");
  assert.equal(evaluateSeikkaMultiplayerCommand(snapshot, command({ playerId: "player_a", type: "build-propose" })).accepted, true);
});
