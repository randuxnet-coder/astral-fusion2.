// Shared, lossless storage contract for Liitutaulu and Astral Chase.
// This module validates and transports native editable strokes. It deliberately
// does not flatten them into game-only ellipsoids or discard rig/material data.
export const CHARACTER_LIBRARY = Object.freeze({
  rabbit: Object.freeze({ key: "astral.character.library.rabbit.v1", idPrefix: "astral-rabbit-01:" }),
  fox: Object.freeze({ key: "astral.character.library.fox.v1", idPrefix: "astral-fox-01:" }),
  snake: Object.freeze({ key: "astral.character.library.snake.v1", idPrefix: "astral-snake-01:" })
});

const MAX_PACKET_BYTES = 1_500_000;
const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
const clone = value => JSON.parse(JSON.stringify(value));

export function characterKey(character) {
  const definition = CHARACTER_LIBRARY[character];
  if (!definition) throw new TypeError("unknown-character");
  return definition.key;
}

export function validateCharacterPacket(packet, character) {
  const definition = CHARACTER_LIBRARY[character];
  const errors = [];
  if (!definition) return { ok: false, errors: ["unknown-character"], parts: 0 };
  if (!packet || typeof packet !== "object" || Array.isArray(packet)) {
    return { ok: false, errors: ["packet-not-object"], parts: 0 };
  }
  if (packet.schema !== definition.key) errors.push("schema-mismatch");
  if (!Array.isArray(packet.strokes)) errors.push("strokes-not-array");
  const strokes = Array.isArray(packet.strokes) ? packet.strokes : [];
  if (strokes.length < 1 || strokes.length > 120) errors.push("part-count");
  const sourceIds = new Set();
  for (let index = 0; index < strokes.length; index += 1) {
    const part = strokes[index];
    if (!part || typeof part !== "object") { errors.push(`part-${index}-invalid`); continue; }
    const sourceId = part.sourceCharacterId || part.sourceId;
    if (typeof sourceId !== "string" || !sourceId.startsWith(definition.idPrefix)) {
      errors.push(`part-${index}-source-id`);
    } else if (sourceIds.has(sourceId)) {
      errors.push(`part-${index}-duplicate-source-id`);
    } else sourceIds.add(sourceId);
    if (typeof part.jointName !== "string" || !part.jointName.trim()) errors.push(`part-${index}-joint`);
    if (part.parentJoint != null && typeof part.parentJoint !== "string") errors.push(`part-${index}-parent-joint`);
    if (typeof part.material !== "string" || !part.material) errors.push(`part-${index}-material`);
    if (!Array.isArray(part.points) || part.points.length < 3 ||
        part.points.some(point => !Array.isArray(point) || point.length !== 3 ||
          point.some(value => !Number.isFinite(value)))) errors.push(`part-${index}-points`);
    if (!Array.isArray(part.edges) || part.edges.length < 3 ||
        part.edges.some(edge => !Array.isArray(edge) || edge.length !== 2 ||
          edge.some(value => !Number.isInteger(value) || value < 0 || value >= (part.points?.length || 0)))) {
      errors.push(`part-${index}-edges`);
    }
  }
  const bytes = (() => { try { return new TextEncoder().encode(JSON.stringify(packet)).byteLength; } catch { return Infinity; } })();
  if (bytes > MAX_PACKET_BYTES) errors.push("packet-too-large");
  return {
    ok: errors.length === 0,
    errors,
    parts: strokes.length,
    sourceIds: sourceIds.size,
    bytes
  };
}

export function parseCharacterPacket(raw, character) {
  if (typeof raw !== "string" || !raw) return { ok: false, packet: null, errors: ["empty-storage"] };
  let packet;
  try { packet = JSON.parse(raw); }
  catch { return { ok: false, packet: null, errors: ["invalid-json"] }; }
  const validation = validateCharacterPacket(packet, character);
  return { ...validation, packet: validation.ok ? clone(packet) : null };
}

export function readCharacterPacket(storage, character) {
  if (!storage || typeof storage.getItem !== "function") return { ok: false, packet: null, errors: ["storage-unavailable"] };
  try { return parseCharacterPacket(storage.getItem(characterKey(character)), character); }
  catch { return { ok: false, packet: null, errors: ["storage-read-failed"] }; }
}

export function writeCharacterPacket(storage, character, packet) {
  if (!storage || typeof storage.setItem !== "function") return { ok: false, errors: ["storage-unavailable"] };
  const key = characterKey(character);
  const next = clone(packet);
  next.schema = key;
  next.updated = new Date().toISOString();
  const validation = validateCharacterPacket(next, character);
  if (!validation.ok) return { ok: false, errors: validation.errors };
  try {
    storage.setItem(key, JSON.stringify(next));
    return { ok: true, key, packet: next, parts: validation.parts, bytes: validation.bytes };
  } catch {
    return { ok: false, errors: ["storage-write-failed"] };
  }
}

export function cloneCharacterPacket(packet, character) {
  const validation = validateCharacterPacket(packet, character);
  if (!validation.ok) return { ok: false, errors: validation.errors, packet: null };
  return { ok: true, packet: clone(packet), parts: validation.parts };
}

export function characterLibraryStatus(storage) {
  return Object.fromEntries(Object.keys(CHARACTER_LIBRARY).map(character => {
    const result = readCharacterPacket(storage, character);
    return [character, { saved: result.ok, parts: result.parts || 0, errors: result.errors || [] }];
  }));
}
