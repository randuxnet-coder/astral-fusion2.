import { buildAstralPartGeometry } from "./NativeGeometryAdapter.mjs";

function fail(message) {
  throw new TypeError(`Senaatintori batches: ${message}`);
}

/**
 * Merge static city parts by shared material into one mesh per material group.
 * The editable source geometry remains separate in the world library; this is
 * only the mobile render representation for a currently loaded map chunk.
 */
export function createSenaatintoriBatches({
  Babylon,
  scene,
  parts,
  materialFor,
  chunkId = "unknown",
} = {}) {
  if (!Babylon?.Mesh || !Babylon?.VertexData || !scene) fail("Babylon mesh classes and scene are required.");
  if (!Array.isArray(parts)) fail("parts must be an array.");
  if (typeof materialFor !== "function") fail("materialFor callback is required.");

  const groups = new Map();
  for (const part of parts) {
    const data = buildAstralPartGeometry(part);
    if (!data.solid || !data.triangleCount) continue;
    const material = materialFor(part);
    if (!material) fail(`missing material for ${data.sourceId}`);
    let group = groups.get(material);
    if (!group) {
      group = {
        material,
        positions: [],
        normals: [],
        uvs: [],
        indices: [],
        sourceIds: [],
        triangleCount: 0,
      };
      groups.set(material, group);
    }
    const baseVertex = group.positions.length / 3;
    group.positions.push(...data.positions);
    group.normals.push(...data.normals);
    group.uvs.push(...data.uvs);
    for (const index of data.indices) group.indices.push(baseVertex + index);
    group.sourceIds.push(data.sourceId);
    group.triangleCount += data.triangleCount;
  }

  const meshes = [];
  let disposed = false;
  try {
    let index = 0;
    for (const group of groups.values()) {
      const mesh = new Babylon.Mesh(`senatintori-${chunkId}-batch-${index++}`, scene);
      const vertexData = new Babylon.VertexData();
      vertexData.positions = group.positions;
      vertexData.normals = group.normals;
      vertexData.uvs = group.uvs;
      vertexData.indices = group.indices;
      vertexData.applyToMesh(mesh, true);
      mesh.material = group.material;
      mesh.isPickable = false;
      mesh.checkCollisions = false;
      mesh.receiveShadows = true;
      mesh.metadata = {
        ...(mesh.metadata || {}),
        astral: {
          type: "senatintori-static-batch",
          chunkId,
          partCount: group.sourceIds.length,
          sourceIds: group.sourceIds.slice(),
          triangleCount: group.triangleCount,
        },
      };
      mesh.computeWorldMatrix?.(true);
      mesh.freezeWorldMatrix?.();
      meshes.push(mesh);
    }
  } catch (error) {
    for (const mesh of meshes) mesh.dispose?.(false, false);
    throw error;
  }

  const diagnostics = Object.freeze({
    chunkId,
    partCount: groups.size ? [...groups.values()].reduce((sum, group) => sum + group.sourceIds.length, 0) : 0,
    batchCount: meshes.length,
    triangleCount: [...groups.values()].reduce((sum, group) => sum + group.triangleCount, 0),
    vertexCount: [...groups.values()].reduce((sum, group) => sum + group.positions.length / 3, 0),
  });

  return Object.freeze({
    meshes: Object.freeze(meshes.slice()),
    diagnostics,
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const mesh of meshes) mesh.dispose?.(false, false);
    },
  });
}
