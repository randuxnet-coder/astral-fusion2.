import test from "node:test";
import assert from "node:assert/strict";
import { createSeikkaLocalRoomHost } from "./seikka-multiplayer-local-room01.mjs";

const command = (overrides = {}) => ({
  roomId: "room01", playerId: "playerB", commandId: "cmd01",
  sequence: 1, baseRevision: 1, world: "surface", type: "move",
  payload: { x: 2, z: 3 }, ...overrides
});

test("local host creates a private room and joins a second player", () => {
  const host = createSeikkaLocalRoomHost();
  const created = host.createRoom({ roomId: "room01", ownerId: "playerA", characterId: "dragon" });
  assert.equal(created.status, "private");
  assert.equal(created.participants.length, 1);
  const joined = host.joinRoom({ roomId: "room01", playerId: "playerB", characterId: "fox" });
  assert.equal(joined.participants.length, 2);
  assert.equal(joined.revision, 1);
  assert.equal(Object.isFrozen(joined), true);
});

test("two players can exchange validated commands through one revisioned room", () => {
  const host = createSeikkaLocalRoomHost();
  host.createRoom({ roomId: "room01", ownerId: "playerA" });
  host.joinRoom({ roomId: "room01", playerId: "playerB" });
  const first = host.submitCommand(command());
  assert.equal(first.accepted, true);
  assert.equal(first.snapshot.revision, 2);
  const second = host.submitCommand(command({
    playerId: "playerA", commandId: "cmd02", sequence: 1, baseRevision: 2,
    type: "emote", payload: { name: "wave" }
  }));
  assert.equal(second.accepted, true);
  assert.equal(second.snapshot.revision, 3);
});

test("stale, duplicate, and out-of-order commands are rejected", () => {
  const host = createSeikkaLocalRoomHost();
  host.createRoom({ roomId: "room01", ownerId: "playerA" });
  host.joinRoom({ roomId: "room01", playerId: "playerB" });
  assert.equal(host.submitCommand(command()).accepted, true);
  assert.equal(host.submitCommand(command({ commandId: "cmd-stale", baseRevision: 1 })).reason, "stale-revision");
  assert.equal(host.submitCommand(command({ commandId: "cmd02", sequence: 1, baseRevision: 2 })).reason, "sequence-invalid");
  assert.equal(host.submitCommand(command({ commandId: "cmd01", sequence: 2, baseRevision: 2 })).reason, "duplicate-command");
});

test("spectators cannot move and builders can propose shared builds", () => {
  const host = createSeikkaLocalRoomHost();
  host.createRoom({ roomId: "room01", ownerId: "playerA" });
  host.joinRoom({ roomId: "room01", playerId: "viewer", role: "spectator" });
  host.joinRoom({ roomId: "room01", playerId: "builder", role: "builder" });
  const revision = host.getSnapshot("room01").revision;
  assert.equal(host.submitCommand(command({
    playerId: "viewer", commandId: "cmd-view", baseRevision: revision
  })).reason, "role-forbidden");
  assert.equal(host.submitCommand(command({
    playerId: "builder", commandId: "cmd-build", baseRevision: revision,
    type: "build-propose", payload: { objectId: "bridge01" }
  })).accepted, true);
});

test("leaving marks a participant disconnected and owner departure closes the room", () => {
  const host = createSeikkaLocalRoomHost();
  host.createRoom({ roomId: "room01", ownerId: "playerA" });
  host.joinRoom({ roomId: "room01", playerId: "playerB" });
  assert.equal(host.leaveRoom({ roomId: "room01", playerId: "playerB" }), true);
  assert.equal(host.getSnapshot("room01").participants.find(p => p.playerId === "playerB").connected, false);
  assert.equal(host.leaveRoom({ roomId: "room01", playerId: "playerA" }), true);
  assert.throws(() => host.getSnapshot("room01"), /not-found/);
});

test("subscribers receive room and command events and can unsubscribe", () => {
  const host = createSeikkaLocalRoomHost();
  const events = [];
  const unsubscribe = host.subscribe(event => events.push(event.type));
  host.createRoom({ roomId: "room01", ownerId: "playerA" });
  host.joinRoom({ roomId: "room01", playerId: "playerB" });
  host.submitCommand(command());
  unsubscribe();
  host.leaveRoom({ roomId: "room01", playerId: "playerB" });
  assert.deepEqual(events, ["room-created", "player-joined", "command-accepted"]);
});

test("invalid limits and room capacity are rejected", () => {
  assert.throws(() => createSeikkaLocalRoomHost({ maxRooms: 0 }), /limit-invalid/);
  const host = createSeikkaLocalRoomHost({ maxRooms: 1 });
  host.createRoom({ roomId: "room01", ownerId: "playerA" });
  assert.throws(() => host.createRoom({ roomId: "room02", ownerId: "playerC" }), /limit-reached/);
  for (let i = 1; i < 8; i++) host.joinRoom({ roomId: "room01", playerId: "player" + i });
  assert.throws(() => host.joinRoom({ roomId: "room01", playerId: "playerX" }), /room-full/);
});
