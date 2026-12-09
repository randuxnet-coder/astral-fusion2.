// Convert the native Liitutaulu dragon mesh into the renderer-neutral Astral frame contract.
export const DRAGON_SHARED_CHARACTER_ID = "astral-dragon";

function colorToLinearRgb(value) {
  if (typeof value !== "string" || !/^#[0-9a-f]{6}$/i.test(value)) return [0.39, 0.77, 0.65];
  return [1, 3, 5].map(offset => parseInt(value.slice(offset, offset + 2), 16) / 255);
}

export function buildDragonSharedMesh(character, meshRenderer) {
  if (!character?.ok || !Array.isArray(character.parts) || !character.parts.length ||
      typeof meshRenderer?.buildDragonMeshData !== "function") {
    return { ok: false, errors: ["dragon-shared-source-unavailable"] };
  }
  const meshParts = [];
  const materials = [];
  let vertexCount = 0;
  for (let index = 0; index < character.parts.length; index++) {
    const part = character.parts[index];
    const built = meshRenderer.buildDragonMeshData(part);
    if (!built?.ok) return { ok: false, errors: (built?.errors || ["dragon-mesh-build-failed"]).map(error => "part-" + index + ":" + error) };
    const vertices = [], normals = [], triangles = [], sourcePointIndices = built.sourcePointIndices || [];
    for (let offset = 0; offset < built.vertices.length; offset += 6) {
      vertices.push([built.vertices[offset], built.vertices[offset + 1], built.vertices[offset + 2]]);
      normals.push([built.vertices[offset + 3], built.vertices[offset + 4], built.vertices[offset + 5]]);
    }
    for (let offset = 0; offset < built.indices.length; offset += 3) {
      triangles.push([built.indices[offset], built.indices[offset + 1], built.indices[offset + 2]]);
    }
    if (!vertices.length || vertices.length !== normals.length || !triangles.length) {
      return { ok: false, errors: ["part-" + index + ":dragon-shared-mesh-empty"] };
    }
    vertexCount += vertices.length;
    if (vertexCount > 200000) return { ok: false, errors: ["dragon-shared-vertex-limit"] };
    const materialId = "dragon-material-" + index;
    materials.push({ id: materialId, baseColor: colorToLinearRgb(part.color) });
    meshParts.push({
      id: typeof part.id === "string" ? part.id : "dragon-part-" + index,
      materialId, vertices, normals, triangles, sourcePointIndices
    });
  }
  return { ok: true, characterId: DRAGON_SHARED_CHARACTER_ID, modelId: "astral-dragon-d01",
    modelVersion: 1, meshParts, materials, vertexCount };
}

export function createDragonSharedFrame(mesh, root, tick, clipId = "dragon-idle") {
  if (!mesh?.ok || !Array.isArray(mesh.meshParts) || !mesh.meshParts.length ||
      !Number.isFinite(tick) || typeof clipId !== "string" || !clipId) {
    throw new TypeError("dragon-shared-frame-input-invalid");
  }
  const transform = root || { position: [0, 0, 0], rotation: [0, 0, 0, 1], scale: [1, 1, 1] };
  return {
    schema: "astral.character.frame.v1",
    characterId: mesh.characterId,
    modelId: mesh.modelId,
    modelVersion: mesh.modelVersion,
    clipId, tick,
    root: { position: transform.position.slice(), rotation: transform.rotation.slice(), scale: transform.scale.slice() },
    pose: mesh.pose || { joints: {} },
    materials: mesh.materials,
    meshParts: mesh.meshParts,
    vertexCount: mesh.vertexCount
  };
}
