// Versioned neutral contract shared by Liitutaulu and Pupupeli character models.
// This schema is a validation boundary; it does not migrate or rewrite legacy models.
export const SHARED_CHARACTER_SCHEMA = "astral.character.shared.v1";
export const SHARED_CHARACTER_COORDINATES = "astral-right-handed-y-up";
const MAX_PACKET_BYTES = 1_500_000;
const finite = value => Number.isFinite(value);
const vector = (value, size) => Array.isArray(value) && value.length === size && value.every(finite);
const matrix4 = value => vector(value, 16);

export function validateSharedCharacterPacket(packet) {
  const errors = [];
  if (!packet || typeof packet !== "object" || packet.schema !== SHARED_CHARACTER_SCHEMA) errors.push("schema");
  if (typeof packet?.characterId !== "string" || !/^[a-z0-9][a-z0-9._-]{1,63}$/i.test(packet.characterId)) errors.push("character-id");
  if (typeof packet?.modelId !== "string" || !packet.modelId.trim()) errors.push("model-id");
  if (!Number.isInteger(packet?.version) || packet.version < 1) errors.push("version");
  if (packet?.coordinateSystem !== SHARED_CHARACTER_COORDINATES) errors.push("coordinate-system");

  const joints = Array.isArray(packet?.rig?.joints) ? packet.rig.joints : [];
  if (!joints.length || joints.length > 512) errors.push("joint-count");
  const jointIds = new Set();
  for (const joint of joints) {
    if (!joint || typeof joint.id !== "string" || !joint.id || jointIds.has(joint.id)) errors.push("joint-id");
    else jointIds.add(joint.id);
    if (joint?.parent != null && typeof joint.parent !== "string") errors.push("joint-parent");
    if (joint?.parent === joint?.id) errors.push("joint-self-parent");
    if (!vector(joint?.bindPosition, 3) || !vector(joint?.bindRotation, 4) ||
        !vector(joint?.bindScale, 3) || !matrix4(joint?.inverseBindMatrix)) errors.push(`joint-${joint?.id || "unknown"}-bind-pose`);
  }
  for (const joint of joints) {
    if (joint?.parent != null && !jointIds.has(joint.parent)) errors.push(`joint-${joint.id}-missing-parent`);
    const seen = new Set([joint?.id]);
    let parent = joint?.parent;
    while (parent != null) {
      if (seen.has(parent)) { errors.push(`joint-${joint?.id}-cycle`); break; }
      seen.add(parent);
      parent = joints.find(item => item.id === parent)?.parent ?? null;
    }
  }

  const materials = Array.isArray(packet?.materials) ? packet.materials : [];
  if (!materials.length || materials.length > 128) errors.push("material-count");
  const materialIds = new Set();
  for (const material of materials) {
    if (!material || typeof material.id !== "string" || !material.id || materialIds.has(material.id)) errors.push("material-id");
    else materialIds.add(material.id);
    if (!vector(material?.baseColor, 4) || material.baseColor.some(value => value < 0 || value > 1)) errors.push(`material-${material?.id || "unknown"}-base-color`);
    if (!finite(material?.roughness) || material.roughness < 0 || material.roughness > 1 ||
        !finite(material?.metallic) || material.metallic < 0 || material.metallic > 1) errors.push(`material-${material?.id || "unknown"}-surface`);
    const slots = new Set();
    for (const texture of material?.textures || []) {
      if (!texture || typeof texture.slot !== "string" || !texture.slot || slots.has(texture.slot)) errors.push(`material-${material?.id || "unknown"}-texture-slot`);
      else slots.add(texture.slot);
      if (typeof texture?.assetId !== "string" || !texture.assetId.trim() || !Number.isInteger(texture.uvSet) || texture.uvSet < 0) errors.push(`material-${material?.id || "unknown"}-texture-reference`);
    }
  }

  const meshParts = Array.isArray(packet?.meshParts) ? packet.meshParts : [];
  if (!meshParts.length || meshParts.length > 256) errors.push("mesh-part-count");
  const partIds = new Set();
  let vertices = 0;
  for (const part of meshParts) {
    if (!part || typeof part.id !== "string" || !part.id || partIds.has(part.id)) errors.push("mesh-part-id");
    else partIds.add(part.id);
    if (typeof part?.materialId !== "string" || !materialIds.has(part.materialId)) errors.push(`mesh-${part?.id || "unknown"}-material`);
    const points = Array.isArray(part?.vertices) ? part.vertices : [];
    vertices += points.length;
    if (points.length < 3 || points.length > 100000 || points.some(point => !vector(point, 3))) errors.push(`mesh-${part?.id || "unknown"}-vertices`);
    const triangles = Array.isArray(part?.triangles) ? part.triangles : [];
    if (!triangles.length || triangles.some(face => !Array.isArray(face) || face.length !== 3 ||
        face.some(index => !Number.isInteger(index) || index < 0 || index >= points.length) ||
        new Set(face).size !== 3)) errors.push(`mesh-${part?.id || "unknown"}-triangles`);
    if (part?.normals != null && (!Array.isArray(part.normals) || part.normals.length !== points.length || part.normals.some(normal => !vector(normal, 3)))) errors.push(`mesh-${part?.id || "unknown"}-normals`);
    if (part?.uvs != null && (!Array.isArray(part.uvs) || part.uvs.length !== points.length || part.uvs.some(uv => !vector(uv, 2)))) errors.push(`mesh-${part?.id || "unknown"}-uvs`);
    const weights = Array.isArray(part?.skinWeights) ? part.skinWeights : [];
    if (weights.length !== points.length) errors.push(`mesh-${part?.id || "unknown"}-weight-count`);
    for (let i = 0; i < weights.length; i++) {
      const influences = weights[i];
      if (!Array.isArray(influences) || !influences.length || influences.length > 4) { errors.push(`mesh-${part?.id || "unknown"}-weights-${i}`); continue; }
      const used = new Set();
      let sum = 0;
      for (const influence of influences) {
        if (!influence || !jointIds.has(influence.jointId) || used.has(influence.jointId) ||
            !finite(influence.weight) || influence.weight < 0 || influence.weight > 1) errors.push(`mesh-${part?.id || "unknown"}-influence-${i}`);
        if (influence?.jointId) used.add(influence.jointId);
        if (finite(influence?.weight)) sum += influence.weight;
      }
      if (Math.abs(sum - 1) > 1e-4) errors.push(`mesh-${part?.id || "unknown"}-weight-sum-${i}`);
    }
  }

  const animationBindings = Array.isArray(packet?.animationBindings) ? packet.animationBindings : [];
  const bindingIds = new Set();
  for (const binding of animationBindings) {
    const key = `${binding?.clipId}:${binding?.channel}:${binding?.jointId}`;
    if (!binding || typeof binding.clipId !== "string" || !binding.clipId ||
        typeof binding.channel !== "string" || !binding.channel ||
        !jointIds.has(binding.jointId) || bindingIds.has(key)) errors.push("animation-binding");
    bindingIds.add(key);
  }
  if (!packet?.source || typeof packet.source.project !== "string" ||
      typeof packet.source.modelId !== "string" || !Number.isInteger(packet.source.version) ||
      typeof packet.source.checksum !== "string" || !packet.source.checksum) errors.push("source-provenance");

  let bytes = Infinity;
  try { bytes = new TextEncoder().encode(JSON.stringify(packet)).byteLength; } catch { /* non-serializable packet */ }
  if (bytes > MAX_PACKET_BYTES) errors.push("packet-too-large");
  return { ok: errors.length === 0, errors, meshParts: meshParts.length, joints: joints.length, vertices, bytes };
}
