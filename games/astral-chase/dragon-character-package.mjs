// Lossless Liitutaulu -> Pupupeli dragon package adapter.
// Native meshes, surface faces, attachment links and joint metadata stay intact.
export const DRAGON_SCHEMA = "astral.character.library.dragon.v1";
export const DRAGON_MODEL_ID = "astral-dragon-d01";
const UUID_PREFIX = /^dragon-[0-9a-f-]{36}-(.+)$/i;
const finite3 = value => Array.isArray(value) && value.length === 3 && value.every(Number.isFinite);
const clone = value => JSON.parse(JSON.stringify(value));
const MAX_PACKET_BYTES = 1_500_000;

function stablePartId(sourceId) {
  if (typeof sourceId !== "string") return null;
  const match = UUID_PREFIX.exec(sourceId);
  return match ? `astral-dragon-01:${match[1]}` : null;
}

function validatePart(part, index, ids) {
  const errors = [];
  if (!part || typeof part !== "object") return [`part-${index}-invalid`];
  if (typeof part.sourceId !== "string" || !part.sourceId.startsWith("astral-dragon-01:")) errors.push(`part-${index}-id`);
  else if (ids.has(part.sourceId)) errors.push(`part-${index}-duplicate-id`);
  else ids.add(part.sourceId);
  if (!Array.isArray(part.points) || part.points.length < 3 || part.points.some(p => !finite3(p))) errors.push(`part-${index}-points`);
  const count = Array.isArray(part.points) ? part.points.length : 0;
  if (!Array.isArray(part.edges) || part.edges.some(e => !Array.isArray(e) || e.length !== 2 || e.some(n => !Number.isInteger(n) || n < 0 || n >= count))) errors.push(`part-${index}-edges`);
  const faces = part.skin?.faces;
  if (faces != null && (!Array.isArray(faces) || faces.some(face => !Array.isArray(face) || face.length < 3 || face.some(n => !Number.isInteger(n) || n < 0 || n >= count)))) errors.push(`part-${index}-faces`);
  if (part.renderMesh != null) {
    const meshPoints = part.renderMesh.points;
    const meshFaces = part.renderMesh.faces;
    if (!Array.isArray(meshPoints) || meshPoints.length < 3 || meshPoints.some(p => !finite3(p))) errors.push(`part-${index}-render-points`);
    if (!Array.isArray(meshFaces) || meshFaces.length < 1 || meshFaces.some(face => !Array.isArray(face) || face.length < 3 || face.some(n => !Number.isInteger(n) || n < 0 || n >= (meshPoints?.length || 0)))) errors.push(`part-${index}-render-faces`);
  }
  if (part.wingAttachments != null && (!Array.isArray(part.wingAttachments) || part.wingAttachments.some(link => !Array.isArray(link) || link.length !== 2 || typeof link[0] !== "string" || !Number.isInteger(link[1]) || link[1] < 0))) errors.push(`part-${index}-wing-links`);
  if (part.tailSeam != null && (typeof part.tailSeam.child !== "string" || !Number.isInteger(part.tailSeam.start) || !Number.isInteger(part.tailSeam.count) || part.tailSeam.start < 0 || part.tailSeam.start + part.tailSeam.count > count)) errors.push(`part-${index}-tail-seam`);
  if (typeof part.material !== "string" || !part.material) errors.push(`part-${index}-material`);
  if (typeof part.jointName !== "string" || !part.jointName) errors.push(`part-${index}-joint`);
  return errors;
}

export function createDragonCharacterPacket(nativeParts, rig) {
  if (!Array.isArray(nativeParts) || !rig?.joints || !rig?.owners) return { ok: false, errors: ["dragon-source-unavailable"] };
  const idMap = new Map();
  for (const part of nativeParts) {
    const id = stablePartId(part?.sourceId);
    if (!id || idMap.has(part.sourceId)) return { ok: false, errors: ["unstable-or-duplicate-source-id"] };
    idMap.set(part.sourceId, id);
  }
  const joints = [...rig.joints.values()].map(spec => ({
    id: spec.id, parent: spec.parent ?? null, axis: clone(spec.axis),
    offset: clone(spec.offset), limit: spec.limit
  }));
  const stablePartByKey = new Map(nativeParts.map(part => [part.sourceId.slice(44), idMap.get(part.sourceId)]));
  const owners = [...rig.owners.entries()]
    .filter(([partKey]) => stablePartByKey.has(partKey))
    .map(([partKey, jointId]) => ({ part: stablePartByKey.get(partKey), joint: jointId ?? null }));
  const jointParents = new Map(joints.map(joint => [joint.id, joint.parent]));
  const ownerByPart = new Map(owners.map(binding => [binding.part, binding.joint]));
  const parts = nativeParts.map(part => {
    const sourceId = idMap.get(part.sourceId);
    const owner = ownerByPart.get(sourceId) ?? null;
    const parentJoint = owner ? jointParents.get(owner) ?? null : null;
    const copy = clone(part);
    copy.sourceId = sourceId;
    copy.sourceCharacterId = sourceId;
    copy.libraryModel = DRAGON_MODEL_ID;
    copy.jointName = owner || part.name || sourceId.split(":").pop();
    copy.parentJoint = parentJoint;
    copy.material = part.material || (part.color === "#f3d795" ? "dragon-bone" : part.color === "#e68155" ? "dragon-crest" : "dragon-skin");
    // Runtime-only instance tokens are replaced with deterministic library IDs.
    if (typeof copy._n3 === "string") copy._n3 = `n3-astral-dragon-d01-${copy._n3.split("-").pop()}`;
    return copy;
  });
  const packet = {
    schema: DRAGON_SCHEMA, character: "dragon", modelId: DRAGON_MODEL_ID,
    version: 1, parts, joints, owners,
    coordinateSystem: "liitutaulu-right-handed-y-up",
    updated: new Date().toISOString()
  };
  const validation = validateDragonCharacterPacket(packet);
  return validation.ok ? { ok: true, packet, parts: parts.length } : { ok: false, errors: validation.errors };
}

export function toLiitutauluDragonParts(packet, instanceToken) {
  const validation = validateDragonCharacterPacket(packet);
  if (!validation.ok) return { ok: false, errors: validation.errors, parts: [] };
  if (typeof instanceToken !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(instanceToken)) {
    return { ok: false, errors: ["invalid-instance-token"], parts: [] };
  }
  const prefix = "astral-dragon-01:";
  const parts = packet.parts.map(source => {
    const part = clone(source);
    const stableId = part.sourceId;
    const partKey = stableId.slice(prefix.length);
    part.sourceCharacterId = stableId;
    part.sourceId = `dragon-${instanceToken}-${partKey}`;
    part.libraryModel = DRAGON_MODEL_ID;
    if (typeof part._n3 === "string") {
      const group = part._n3.split("-").pop();
      part._n3 = `n3-dragon-${instanceToken}-${group}`;
    }
    return part;
  });
  return { ok: true, parts, joints: clone(packet.joints), owners: clone(packet.owners), modelId: packet.modelId };
}

export function validateDragonCharacterPacket(packet) {
  const errors = [];
  if (!packet || typeof packet !== "object" || packet.schema !== DRAGON_SCHEMA) errors.push("schema-mismatch");
  if (packet?.modelId !== DRAGON_MODEL_ID || packet?.character !== "dragon") errors.push("model-identity");
  if (!Array.isArray(packet?.parts) || packet.parts.length < 50 || packet.parts.length > 200) errors.push("part-count");
  const parts = Array.isArray(packet?.parts) ? packet.parts : [];
  const ids = new Set();
  parts.forEach((part, index) => errors.push(...validatePart(part, index, ids)));
  const jointIds = new Set();
  if (!Array.isArray(packet?.joints)) errors.push("joints-not-array");
  for (const joint of packet?.joints || []) {
    if (!joint || typeof joint.id !== "string" || jointIds.has(joint.id)) errors.push("joint-id");
    else jointIds.add(joint.id);
    if (joint?.parent != null && typeof joint.parent !== "string") errors.push(`joint-${joint.id}-parent`);
    if (joint?.parent != null && !((packet.joints || []).some(candidate => candidate.id === joint.parent))) errors.push(`joint-${joint.id}-missing-parent`);
    if (!finite3(joint?.axis) || !finite3(joint?.offset) || !Number.isFinite(joint?.limit)) errors.push(`joint-${joint?.id || "unknown"}-transform`);
  }
  for (const part of parts) {
    if (part?.parentJoint && !jointIds.has(part.parentJoint)) errors.push(`part-${part.sourceId}-missing-parent-joint`);
    for (const link of part?.wingAttachments || []) {
      const target = parts.find(candidate => candidate.sourceId === `astral-dragon-01:${link[0]}`);
      if (!target || link[1] >= (target.points?.length || 0)) errors.push(`part-${part.sourceId}-broken-wing-attachment`);
    }
    const seam = part?.tailSeam;
    if (seam && !ids.has(`astral-dragon-01:${seam.child}`)) errors.push(`part-${part.sourceId}-missing-tail-child`);
  }
  if (!Array.isArray(packet?.owners)) errors.push("owners-not-array");
  for (const binding of packet?.owners || []) {
    if (!ids.has(binding?.part)) errors.push("owner-missing-part");
    if (binding?.joint != null && !jointIds.has(binding.joint)) errors.push("owner-missing-joint");
  }
  let bytes = Infinity;
  try { bytes = new TextEncoder().encode(JSON.stringify(packet)).byteLength; } catch { /* invalid serializable packet */ }
  if (bytes > MAX_PACKET_BYTES) errors.push("packet-too-large");
  return { ok: errors.length === 0, errors, parts: parts.length, joints: jointIds.size, bytes };
}

// Creates game-space mesh data without fitting or replacing it with ellipsoids.
// Faces and all native per-part data are retained in sourcePart.
export function toDragonMeshParts(packet, targetHeight = 1.55) {
  const validation = validateDragonCharacterPacket(packet);
  if (!validation.ok) return { ok: false, errors: validation.errors, parts: [] };
  const all = packet.parts.flatMap(part => part.points);
  const low = [0,1,2].map(axis => Math.min(...all.map(point => point[axis])));
  const high = [0,1,2].map(axis => Math.max(...all.map(point => point[axis])));
  const height = Math.max(high[1] - low[1], 1e-5), scale = targetHeight / height;
  const midX = (low[0] + high[0]) / 2, midZ = (low[2] + high[2]) / 2;
  const parts = packet.parts.map(sourcePart => {
    const meshSource = sourcePart.renderMesh || { points: sourcePart.points, faces: sourcePart.skin?.faces || [] };
    const points = meshSource.points.map(point => [
      (point[0] - midX) * scale,
      (point[1] - low[1]) * scale + .08,
      -(point[2] - midZ) * scale
    ]);
    const faces = (meshSource.faces || []).map(face => face.slice().reverse());
    return {
      id: sourcePart.sourceId, name: sourcePart.name, color: sourcePart.color || "#63c5a6",
      material: sourcePart.material, points, edges: clone(sourcePart.edges || []),
      faces: clone(faces), shape: sourcePart.shape, skin: clone(sourcePart.skin || null),
      jointName: sourcePart.jointName, parentJoint: sourcePart.parentJoint,
      wingAttachments: clone(sourcePart.wingAttachments || null),
      tailSeam: clone(sourcePart.tailSeam || null), sourcePart: clone(sourcePart)
    };
  });
  return { ok: true, parts, joints: clone(packet.joints), owners: clone(packet.owners), scale };
}


const DRAGON_RECOVERY_KEY = `${DRAGON_SCHEMA}.recovery.v1`;
export function saveDragonCharacterPacket(storage, packet) {
  if (!storage || typeof storage.getItem !== "function" || typeof storage.setItem !== "function" || typeof storage.removeItem !== "function") {
    return { ok: false, errors: ["storage-unavailable"] };
  }
  const validation = validateDragonCharacterPacket(packet);
  if (!validation.ok) return { ok: false, errors: validation.errors };
  let before = null;
  try {
    before = storage.getItem(DRAGON_SCHEMA);
    storage.setItem(DRAGON_RECOVERY_KEY, JSON.stringify({
      schema: "astral.character.recovery.v1", character: "dragon",
      exists: before !== null, raw: before, savedAt: new Date().toISOString()
    }));
    const serialized = JSON.stringify(packet);
    storage.setItem(DRAGON_SCHEMA, serialized);
    const verified = readDragonCharacterPacket(storage);
    if (!verified.ok || JSON.stringify(verified.packet.parts) !== JSON.stringify(packet.parts)) throw new Error("write-verification-failed");
    return { ok: true, key: DRAGON_SCHEMA, parts: validation.parts, bytes: validation.bytes, recovery: true, verified: true };
  } catch (error) {
    try {
      if (before === null) storage.removeItem(DRAGON_SCHEMA);
      else storage.setItem(DRAGON_SCHEMA, before);
    } catch { /* recovery record remains available */ }
    return { ok: false, errors: [error?.message || "storage-write-failed"] };
  }
}

export function readDragonCharacterPacket(storage) {
  if (!storage || typeof storage.getItem !== "function") return { ok: false, packet: null, errors: ["storage-unavailable"] };
  try {
    const raw = storage.getItem(DRAGON_SCHEMA);
    if (!raw) return { ok: false, packet: null, errors: ["character-not-saved"] };
    const packet = JSON.parse(raw);
    const validation = validateDragonCharacterPacket(packet);
    return validation.ok ? { ...validation, packet: clone(packet) } : { ...validation, packet: null };
  } catch {
    return { ok: false, packet: null, errors: ["storage-read-failed"] };
  }
}
