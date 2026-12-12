import { buildAstralGeometryData, buildAstralPartGeometry } from "./NativeGeometryAdapter.mjs";

function safeName(value) {
  return String(value).replace(/[^a-zA-Z0-9_-]+/g, "-").slice(0, 72) || "part";
}

function colorFromHex(Babylon, hex) {
  const value = hex.slice(1);
  return new Babylon.Color3(
    parseInt(value.slice(0, 2), 16) / 255,
    parseInt(value.slice(2, 4), 16) / 255,
    parseInt(value.slice(4, 6), 16) / 255,
  );
}

function linePoints(Babylon, part) {
  return (part.edges || []).map(([a, b]) => [
    new Babylon.Vector3(...part.points[a]),
    new Babylon.Vector3(...part.points[b]),
  ]);
}

function applySolidGeometry(Babylon, mesh, data) {
  mesh.updateVerticesData("position", data.positions, false, false);
  mesh.updateVerticesData("normal", data.normals, false, false);
  mesh.updateVerticesData("uv", data.uvs, false, false);
}

function applyLineGeometry(Babylon, scene, lineMesh, part) {
  Babylon.MeshBuilder.CreateLineSystem(
    lineMesh.name,
    { lines: linePoints(Babylon, part), instance: lineMesh },
    scene,
  );
}

/** Mount one native Astral part without changing its source XYZ data. */
export function createBabylonAstralPart({ Babylon, scene, part, materialFor } = {}) {
  if (!Babylon?.Mesh || !Babylon?.VertexData || !Babylon?.MeshBuilder ||
      !Babylon?.StandardMaterial || !Babylon?.Color3 || !Babylon?.Vector3) {
    throw new TypeError("Babylon namespace is missing native mesh classes.");
  }
  if (!scene) throw new TypeError("Astral part adapter requires a Babylon scene.");

  const data = buildAstralPartGeometry(part);
  const name = `astral-${safeName(data.sourceId)}`;
  let mesh = null;
  let lineMesh = null;
  let ownedMaterial = null;
  let disposed = false;

  if (data.solid) {
    mesh = new Babylon.Mesh(name, scene);
    const vertexData = new Babylon.VertexData();
    vertexData.positions = data.positions.slice();
    vertexData.indices = data.indices.slice();
    vertexData.normals = data.normals.slice();
    vertexData.uvs = data.uvs.slice();
    vertexData.applyToMesh(mesh, true);

    const supplied = typeof materialFor === "function" ? materialFor(part) : null;
    if (supplied) {
      mesh.material = supplied;
    } else {
      ownedMaterial = new Babylon.StandardMaterial(`${name}-material`, scene);
      ownedMaterial.diffuseColor = colorFromHex(Babylon, data.color);
      ownedMaterial.specularColor = new Babylon.Color3(0.22, 0.22, 0.22);
      ownedMaterial.specularPower = 36;
      mesh.material = ownedMaterial;
    }
    mesh.isPickable = true;
    mesh.metadata = {
      ...(mesh.metadata || {}),
      astral: {
        sourceId: data.sourceId,
        libraryModel: data.libraryModel,
        name: data.name,
        shape: data.shape,
      },
    };
  } else if (data.lineCount) {
    lineMesh = Babylon.MeshBuilder.CreateLineSystem(
      name,
      { lines: linePoints(Babylon, part), updatable: true },
      scene,
    );
    lineMesh.color = colorFromHex(Babylon, data.color);
    lineMesh.isPickable = false;
    lineMesh.metadata = {
      ...(lineMesh.metadata || {}),
      astral: {
        sourceId: data.sourceId,
        libraryModel: data.libraryModel,
        name: data.name,
        shape: data.shape,
      },
    };
  }

  return Object.freeze({
    sourceId: data.sourceId,
    mesh,
    lineMesh,
    update(nextPart) {
      if (disposed) throw new Error("Cannot update a disposed Astral part.");
      if (nextPart?.sourceId !== data.sourceId) {
        throw new Error("Astral part update changed sourceId.");
      }
      const next = buildAstralPartGeometry(nextPart);
      if (next.vertexCount !== data.vertexCount ||
          next.triangleCount !== data.triangleCount ||
          next.lineCount !== data.lineCount) {
        throw new Error(`Astral part topology changed: ${data.sourceId}`);
      }
      if (mesh) applySolidGeometry(Babylon, mesh, next);
      if (lineMesh) applyLineGeometry(Babylon, scene, lineMesh, nextPart);
      return true;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      mesh?.dispose(false, false);
      lineMesh?.dispose(false, false);
      ownedMaterial?.dispose();
    },
  });
}

/** Mount a stable set of native parts and update them by sourceId. */
export function createBabylonAstralParts({ Babylon, scene, parts, materialFor } = {}) {
  const data = buildAstralGeometryData(parts);
  const mounted = new Map();
  try {
    for (const part of parts) {
      mounted.set(part.sourceId, createBabylonAstralPart({ Babylon, scene, part, materialFor }));
    }
  } catch (error) {
    for (const item of mounted.values()) item.dispose();
    throw error;
  }

  let disposed = false;
  return Object.freeze({
    size: mounted.size,
    diagnostics() {
      let solidMeshCount = 0;
      let lineMeshCount = 0;
      let vertexCount = 0;
      let triangleCount = 0;
      let edgeCount = 0;
      for (const item of data) {
        if (item.solid) solidMeshCount += 1;
        if (!item.solid && item.lineCount) lineMeshCount += 1;
        vertexCount += item.vertexCount;
        triangleCount += item.triangleCount;
        edgeCount += item.lineCount;
      }
      return Object.freeze({
        partCount: mounted.size,
        solidMeshCount,
        lineMeshCount,
        vertexCount,
        triangleCount,
        edgeCount,
      });
    },
    get(sourceId) {
      return mounted.get(sourceId) || null;
    },
    update(nextParts) {
      if (disposed) throw new Error("Cannot update disposed Astral parts.");
      const nextData = buildAstralGeometryData(nextParts);
      if (nextData.length !== data.length) throw new Error("Astral part set changed.");
      const nextById = new Map(nextParts.map(part => [part.sourceId, part]));
      for (const sourceId of mounted.keys()) {
        const part = nextById.get(sourceId);
        if (!part) throw new Error(`Astral part disappeared: ${sourceId}`);
        mounted.get(sourceId).update(part);
      }
      return true;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const item of mounted.values()) item.dispose();
      mounted.clear();
    },
  });
}
