import {
  createSeikkaMultiplayerRoom,
  createSeikkaMultiplayerCommand,
  evaluateSeikkaMultiplayerCommand
} from "./seikka-multiplayer-contract01.mjs";

// Deterministic in-memory MP0 host for local tests. It has no sockets, accounts, or persistence.
export function createSeikkaLocalRoomHost({ maxRooms = 16 } = {}) {
  if (!Number.isSafeInteger(maxRooms) || maxRooms < 1 || maxRooms > 128) {
    throw new Error("seikka-local-host-room-limit-invalid");
  }
  const rooms = new Map();
  const listeners = new Set();

  function publish(event) {
    const frozen = Object.freeze({ ...event });
    for (const listener of listeners) listener(frozen);
    return frozen;
  }

  function roomState(roomId) {
    const state = rooms.get(roomId);
    if (!state || state.closed) throw new Error("seikka-local-room-not-found");
    return state;
  }

  function createRoom({ roomId, ownerId, world = "surface", characterId = null } = {}) {
    if (rooms.size >= maxRooms) throw new Error("seikka-local-host-room-limit-reached");
    if (rooms.has(roomId)) throw new Error("seikka-local-room-exists");
    const snapshot = createSeikkaMultiplayerRoom({
      roomId, ownerId, world,
      participants: [{ playerId: ownerId, role: "owner", characterId, connected: true }]
    });
    const state = { snapshot, sequences: new Map([[ownerId, 0]]), seen: new Set(), closed: false };
    rooms.set(roomId, state);
    publish({ type: "room-created", room: snapshot });
    return snapshot;
  }

  function joinRoom({ roomId, playerId, characterId = null, role = "player" } = {}) {
    const state = roomState(roomId);
    if (!["player", "spectator", "builder"].includes(role)) throw new Error("seikka-local-role-invalid");
    if (state.snapshot.participants.some(player => player.playerId === playerId)) {
      throw new Error("seikka-local-player-already-present");
    }
    if (state.snapshot.participants.length >= 8) throw new Error("seikka-local-room-full");
    const participants = [...state.snapshot.participants, {
      playerId, role, characterId, connected: true
    }];
    state.snapshot = createSeikkaMultiplayerRoom({
      roomId, ownerId: state.snapshot.ownerId, world: state.snapshot.world,
      revision: state.snapshot.revision + 1, participants
    });
    state.sequences.set(playerId, 0);
    publish({ type: "player-joined", room: state.snapshot, playerId });
    return state.snapshot;
  }

  function submitCommand(input) {
    const state = roomState(input?.roomId);
    let command;
    try {
      command = createSeikkaMultiplayerCommand(input);
    } catch {
      return Object.freeze({ accepted: false, reason: "command-invalid", snapshot: state.snapshot });
    }
    const result = evaluateSeikkaMultiplayerCommand(state.snapshot, command, {
      lastSequence: state.sequences.get(command.playerId) ?? 0,
      seenCommandIds: [...state.seen]
    });
    if (!result.accepted) return Object.freeze({ ...result, snapshot: state.snapshot });
    state.sequences.set(command.playerId, command.sequence);
    state.seen.add(command.commandId);
    state.snapshot = createSeikkaMultiplayerRoom({
      roomId: state.snapshot.roomId,
      ownerId: state.snapshot.ownerId,
      world: state.snapshot.world,
      revision: result.nextRevision,
      participants: state.snapshot.participants
    });
    const event = publish({ type: "command-accepted", room: state.snapshot, command });
    return Object.freeze({ accepted: true, reason: result.reason, snapshot: state.snapshot, event });
  }

  function leaveRoom({ roomId, playerId } = {}) {
    const state = roomState(roomId);
    const participant = state.snapshot.participants.find(player => player.playerId === playerId);
    if (!participant || !participant.connected) return false;
    if (playerId === state.snapshot.ownerId) {
      state.closed = true;
      rooms.delete(roomId);
      publish({ type: "room-closed", roomId, reason: "owner-left" });
      return true;
    }
    const participants = state.snapshot.participants.map(player =>
      player.playerId === playerId ? { ...player, connected: false } : player
    );
    state.snapshot = createSeikkaMultiplayerRoom({
      roomId, ownerId: state.snapshot.ownerId, world: state.snapshot.world,
      revision: state.snapshot.revision + 1, participants
    });
    publish({ type: "player-left", room: state.snapshot, playerId });
    return true;
  }

  function getSnapshot(roomId) {
    return roomState(roomId).snapshot;
  }

  function subscribe(listener) {
    if (typeof listener !== "function") throw new Error("seikka-local-listener-invalid");
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  return Object.freeze({ createRoom, joinRoom, submitCommand, leaveRoom, getSnapshot, subscribe });
}
