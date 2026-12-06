// Runtime adapter for the shared Pupu mesh in the real Pupupeli renderer.
export function buildPupuRuntimePacket(source, meshApi) {
  if (!meshApi?.build) throw new Error("pupu-shared-mesh-builder-missing");
  const result = meshApi.build({
    body: source?.body,
    skeleton: source?.skeleton,
    textureMaterials: source?.textureMaterials,
    furDetails: source?.furDetails,
    jointControls: source?.jointControls,
    resolution: source?.resolution ?? 0.07,
    sourceChecksum: source?.sourceChecksum ?? "runtime-source"
  });
  if (!result?.validation?.ok || !result.packet?.meshParts?.length) {
    throw new Error("pupu-runtime-candidate-invalid");
  }
  return result;
}

export function packPupuRuntimePart(part) {
  if (!part || !Array.isArray(part.vertices) || !Array.isArray(part.normals) ||
      part.vertices.length !== part.normals.length || !Array.isArray(part.triangles)) {
    throw new Error("pupu-runtime-mesh-shape-invalid");
  }
  if (part.vertices.length > 65535) throw new Error("pupu-runtime-index-limit");
  const interleaved = new Float32Array(part.vertices.length * 6);
  for (let i = 0; i < part.vertices.length; i++) {
    const p = part.vertices[i], n = part.normals[i];
    if (!Array.isArray(p) || p.length !== 3 || !p.every(Number.isFinite) ||
        !Array.isArray(n) || n.length !== 3 || !n.every(Number.isFinite)) {
      throw new Error("pupu-runtime-vertex-invalid");
    }
    interleaved.set([...p, ...n], i * 6);
  }
  const flat = part.triangles.flat();
  if (!flat.length || flat.length % 3 || flat.some(i =>
      !Number.isInteger(i) || i < 0 || i >= part.vertices.length)) {
    throw new Error("pupu-runtime-triangle-invalid");
  }
  return { vertices: interleaved, indices: new Uint16Array(flat), count: flat.length };
}

export function uploadPupuRuntimeMeshes(gl, packet) {
  if (!gl || !Array.isArray(packet?.meshParts) || !Array.isArray(packet?.materials)) {
    throw new Error("pupu-runtime-upload-input-invalid");
  }
  const materials = new Map(packet.materials.map(material => [material.id, material]));
  const output = [];
  try {
    for (const part of packet.meshParts) {
      const material = materials.get(part.materialId);
      if (!material) throw new Error("pupu-runtime-material-missing:" + part.materialId);
      const packed = packPupuRuntimePart(part);
      const vb = gl.createBuffer(), ib = gl.createBuffer();
      if (!vb || !ib) throw new Error("pupu-runtime-buffer-allocation-failed");
      gl.bindBuffer(gl.ARRAY_BUFFER, vb);
      gl.bufferData(gl.ARRAY_BUFFER, packed.vertices, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, packed.indices, gl.STATIC_DRAW);
      output.push({ vb, ib, count: packed.count, materialId: part.materialId,
        color: material.baseColor, dispose() { gl.deleteBuffer(vb); gl.deleteBuffer(ib); } });
    }
  } catch (error) {
    for (const item of output) item.dispose();
    throw error;
  }
  return output;
}

export function updatePupuRuntimeMeshes(gl, gpuMeshes, packet, poseChannels, meshApi) {
  if (!meshApi?.buildSkinMatrices || !meshApi?.deform) throw new Error("pupu-runtime-deformer-missing");
  if (!Array.isArray(gpuMeshes) || gpuMeshes.length !== packet.meshParts.length) {
    throw new Error("pupu-runtime-buffer-count-mismatch");
  }
  const matrices = meshApi.buildSkinMatrices(packet.rig.joints, poseChannels || {});
  const posed = meshApi.deform(packet.meshParts, matrices);
  posed.meshParts.forEach((part, index) => {
    const packed = packPupuRuntimePart(part), target = gpuMeshes[index];
    if (target.materialId !== part.materialId || target.count !== packed.count) {
      throw new Error("pupu-runtime-topology-changed");
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, target.vb);
    gl.bufferData(gl.ARRAY_BUFFER, packed.vertices, gl.DYNAMIC_DRAW);
  });
  return posed.vertices;
}

export function disposePupuRuntimeMeshes(meshes) {
  for (const item of meshes || []) item.dispose?.();
}
