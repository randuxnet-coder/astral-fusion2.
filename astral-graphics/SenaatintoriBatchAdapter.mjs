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
  detailedDiagnostics = false,
} = {}) {
  if (!Babylon?.Mesh || !Babylon?.VertexData || !scene) fail("Babylon mesh classes and scene are required.");
  if (!Array.isArray(parts)) fail("parts must be an array.");
  if (typeof materialFor !== "function") fail("materialFor callback is required.");

  const groups = new Map();
  function groupFor(material) {
    let group = groups.get(material);
    if (!group) {
      group = {
        material,
        positions: [],
        normals: [],
        uvs: [],
        indices: [],
        sourceIds: new Set(),
        triangleCount: 0,
        hasBuildingGeometry: false,
        vertexLookup: new Map(),
      };
      groups.set(material, group);
    }
    return group;
  }
  function appendWhole(group, data) {
    const baseVertex = group.positions.length / 3;
    group.positions.push(...data.positions);
    group.normals.push(...data.normals);
    group.uvs.push(...data.uvs);
    for (const index of data.indices) group.indices.push(baseVertex + index);
    group.triangleCount += data.triangleCount;
  }
  function appendTriangle(group, data, a, b, c) {
    for (const sourceIndex of [a, b, c]) {
      const offset3 = sourceIndex * 3;
      const offset2 = sourceIndex * 2;
      // NativeGeometryAdapter has already compacted only exact
      // position/normal/UV tuples. Reuse its stable per-part vertex index
      // inside this material group; different groups retain their own edges.
      const key = `${data.sourceId}|${sourceIndex}`;
      let vertexIndex = group.vertexLookup.get(key);
      if (vertexIndex === undefined) {
        vertexIndex = group.positions.length / 3;
        group.vertexLookup.set(key, vertexIndex);
        group.positions.push(data.positions[offset3], data.positions[offset3 + 1], data.positions[offset3 + 2]);
        group.normals.push(data.normals[offset3], data.normals[offset3 + 1], data.normals[offset3 + 2]);
        group.uvs.push(data.uvs[offset2], data.uvs[offset2 + 1]);
      }
      group.indices.push(vertexIndex);
    }
    group.triangleCount += 1;
  }
  function triangleNormal(data, a, b, c) {
    const pa = [data.positions[a * 3], data.positions[a * 3 + 1], data.positions[a * 3 + 2]];
    const pb = [data.positions[b * 3], data.positions[b * 3 + 1], data.positions[b * 3 + 2]];
    const pc = [data.positions[c * 3], data.positions[c * 3 + 1], data.positions[c * 3 + 2]];
    const ab = pb.map((value, axis) => value - pa[axis]);
    const ac = pc.map((value, axis) => value - pa[axis]);
    const n = [
      ab[1] * ac[2] - ab[2] * ac[1],
      ab[2] * ac[0] - ab[0] * ac[2],
      ab[0] * ac[1] - ab[1] * ac[0],
    ];
    const length = Math.hypot(...n) || 1;
    return n.map(value => value / length);
  }

  for (const part of parts) {
    const data = buildAstralPartGeometry(part);
    if (!data.solid || !data.triangleCount) continue;
    if (part.kind === "building" || part.kind === "fill-block") {
      for (let offset = 0; offset < data.indices.length; offset += 3) {
        const a = data.indices[offset], b = data.indices[offset + 1], c = data.indices[offset + 2];
        const normal = triangleNormal(data, a, b, c);
        const material = materialFor(part, normal);
        if (!material) fail(`missing material for ${data.sourceId}`);
        const group = groupFor(material);
        group.hasBuildingGeometry = true;
        appendTriangle(group, data, a, b, c);
        group.sourceIds.add(data.sourceId);
      }
    } else {
      const material = materialFor(part);
      if (!material) fail(`missing material for ${data.sourceId}`);
      const group = groupFor(material);
      appendWhole(group, data);
      group.sourceIds.add(data.sourceId);
    }
  }

  const meshes = [];
  const batchDetails = detailedDiagnostics ? [] : null;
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
      // Render batches must never constrain the inspection camera.
      // Character collision is handled by its own movement/collision layer;
      // the source geometry remains available for building those colliders.
      mesh.checkCollisions = false;
      mesh.receiveShadows = true;
      mesh.metadata = {
        ...(mesh.metadata || {}),
        astral: {
          type: "senatintori-static-batch",
          chunkId,
          partCount: group.sourceIds.size,
          sourceIds: [...group.sourceIds],
          triangleCount: group.triangleCount,
          vertexCount: group.positions.length / 3,
          indexCount: group.indices.length,
        },
      };
      if (batchDetails) batchDetails.push(Object.freeze({
        name: mesh.name,
        materialName: group.material?.name || null,
        chunkId,
        partCount: group.sourceIds.size,
        triangleCount: group.triangleCount,
        vertexCount: group.positions.length / 3,
        indexCount: group.indices.length,
      }));
      mesh.computeWorldMatrix?.(true);
      mesh.freezeWorldMatrix?.();
      meshes.push(mesh);
    }
  } catch (error) {
    for (const mesh of meshes) mesh.dispose?.(false, false);
    throw error;
  }

  const uniqueSourceIds = new Set([...groups.values()].flatMap(group => [...group.sourceIds]));
  const diagnostics = Object.freeze({
    chunkId,
    partCount: uniqueSourceIds.size,
    batchCount: meshes.length,
    triangleCount: [...groups.values()].reduce((sum, group) => sum + group.triangleCount, 0),
    vertexCount: [...groups.values()].reduce((sum, group) => sum + group.positions.length / 3, 0),
    ...(batchDetails ? { batches: Object.freeze(batchDetails) } : {}),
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
