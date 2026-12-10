// Versioned MP0 protocol shapes only. This module performs validation; it does not provide networking or authentication.
export const SEIKKA_MULTIPLAYER_CONTRACT = "astral.seikka.multiplayer.v1";
export const SEIKKA_MULTIPLAYER_MAX_PLAYERS = 8;
export const SEIKKA_MULTIPLAYER_ROLES = Object.freeze(["owner", "builder", "player", "spectator"]);
export const SEIKKA_MULTIPLAYER_WORLDS = Object.freeze(["surface", "sky", "hell"]);
export const SEIKKA_MULTIPLAYER_COMMANDS = Object.freeze([
  "move", "interact", "world-action", "build-propose", "build-undo", "emote"
]);
const record = value => value !== null && typeof value === "object" && !Array.isArray(value);
const id = value => typeof value === "string" && /^[a-zA-Z0-9_-]{1,64}$/.test(value);
const freeze = value => {
  if (Array.isArray(value)) return Object.freeze(value.map(freeze));
  if (record(value)) return Object.freeze(Object.fromEntries(Object.entries(value).map(([k,v]) => [k,freeze(v)])));
  return value;
};

export function createSeikkaMultiplayerRoom({ roomId, ownerId, world = "surface", revision = 0, participants = [] } = {}) {
  const room = {
    contract: SEIKKA_MULTIPLAYER_CONTRACT,
    schemaVersion: 1,
    roomId, ownerId, world, revision,
    status: "private",
    participants: participants.length ? participants : [{ playerId: ownerId, role: "owner", characterId: null, connected: true }]
  };
  if (!validateSeikkaMultiplayerRoom(room)) throw new Error("seikka-multiplayer-room-invalid");
  return freeze(room);
}

export function validateSeikkaMultiplayerRoom(room) {
  if (!record(room) || room.contract !== SEIKKA_MULTIPLAYER_CONTRACT || room.schemaVersion !== 1) return false;
  if (!id(room.roomId) || !id(room.ownerId) || !SEIKKA_MULTIPLAYER_WORLDS.includes(room.world)) return false;
  if (!Number.isSafeInteger(room.revision) || room.revision < 0 || room.status !== "private") return false;
  if (!Array.isArray(room.participants) || room.participants.length < 1 || room.participants.length > SEIKKA_MULTIPLAYER_MAX_PLAYERS) return false;
  const ids = new Set();
  let owners = 0;
  for (const player of room.participants) {
    if (!record(player) || !id(player.playerId) || ids.has(player.playerId) ||
        !SEIKKA_MULTIPLAYER_ROLES.includes(player.role) ||
        !(player.characterId === null || id(player.characterId)) ||
        typeof player.connected !== "boolean") return false;
    ids.add(player.playerId);
    if (player.role === "owner") owners++;
  }
  return ids.has(room.ownerId) && owners === 1 && room.participants.some(p => p.playerId === room.ownerId && p.role === "owner");
}

export function createSeikkaMultiplayerCommand({ roomId, playerId, commandId, sequence, baseRevision, world, type, payload = {} } = {}) {
  const command = { contract: SEIKKA_MULTIPLAYER_CONTRACT, schemaVersion: 1, roomId, playerId, commandId, sequence, baseRevision, world, type, payload };
  if (!validateSeikkaMultiplayerCommand(command)) throw new Error("seikka-multiplayer-command-invalid");
  return freeze(command);
}

export function validateSeikkaMultiplayerCommand(command) {
  if (!record(command) || command.contract !== SEIKKA_MULTIPLAYER_CONTRACT || command.schemaVersion !== 1) return false;
  if (!id(command.roomId) || !id(command.playerId) || !id(command.commandId)) return false;
  if (!Number.isSafeInteger(command.sequence) || command.sequence < 1 ||
      !Number.isSafeInteger(command.baseRevision) || command.baseRevision < 0) return false;
  if (!SEIKKA_MULTIPLAYER_WORLDS.includes(command.world) || !SEIKKA_MULTIPLAYER_COMMANDS.includes(command.type)) return false;
  if (!record(command.payload)) return false;
  try { return JSON.stringify(command.payload).length <= 4096; } catch { return false; }
}

export function evaluateSeikkaMultiplayerCommand(room, command, { lastSequence = 0, seenCommandIds = [] } = {}) {
  if (!validateSeikkaMultiplayerRoom(room)) return Object.freeze({ accepted: false, reason: "room-invalid" });
  if (!validateSeikkaMultiplayerCommand(command)) return Object.freeze({ accepted: false, reason: "command-invalid" });
  const participant = room.participants.find(p => p.playerId === command.playerId);
  if (!participant || !participant.connected) return Object.freeze({ accepted: false, reason: "player-not-connected" });
  if (command.roomId !== room.roomId) return Object.freeze({ accepted: false, reason: "wrong-room" });
  if (command.world !== room.world) return Object.freeze({ accepted: false, reason: "wrong-world" });
  if (command.baseRevision !== room.revision) return Object.freeze({ accepted: false, reason: "stale-revision" });
  if (command.sequence !== lastSequence + 1) return Object.freeze({ accepted: false, reason: "sequence-invalid" });
  if (seenCommandIds.includes(command.commandId)) return Object.freeze({ accepted: false, reason: "duplicate-command" });
  if (participant.role === "spectator" && !["emote"].includes(command.type)) return Object.freeze({ accepted: false, reason: "role-forbidden" });
  if (["build-propose", "build-undo"].includes(command.type) && !["owner", "builder"].includes(participant.role)) return Object.freeze({ accepted: false, reason: "build-forbidden" });
  return Object.freeze({ accepted: true, reason: "awaiting-server-authority", nextRevision: room.revision + 1 });
}
