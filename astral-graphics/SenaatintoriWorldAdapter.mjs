import { createSenatintori } from "../games/astral-world-senatintori01.mjs";
import { createSenaatintoriBatches } from "./SenaatintoriBatchAdapter.mjs";
import { CHUNK_VISIBILITY } from "./SenaatintoriChunks.mjs";
import { createSenaatintoriSurfaceMaterials, createSenaatintoriSkyDome } from "./SenaatintoriSurfaceMaterials.mjs";

function finitePosition(position) {
  return position && [position.x, position.y, position.z].every(Number.isFinite)
    ? [position.x, position.y, position.z] : null;
}

function distanceSquared(a, b) {
  return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
}

/**
 * Full-visibility Senaatintori adapter.
 * Chunking remains a memory/build organization detail only: no distance LOD,
 * detail filtering, or chunk hiding is applied to the user's world view.
 */
export function createSenaatintoriWorldAdapter({
  world = null,
  quality = "medium",
  nearDistance = 260,
  farDistance = 440,
  cameraPositionProvider = null,
  onChunkChange = null,
  shadowGenerator = null,
} = {}) {
  // Retained as accepted options for callers that still pass the old LOD values.
  void nearDistance;
  void farDistance;
  const map = world || createSenatintori();
  const chunks = map.chunks().filter(chunk => chunk.id !== "always");
  const alwaysParts = map.geometryParts({ chunks: ["always"] });
  const mounted = new Map();
  const appliedStates = new Map();
  let scene = null;
  let Babylon = null;
  let materials = null;
  let skyDome = null;
  const pointLights = [];
  let disposed = false;
  let lastCameraPosition = null;
  let refreshCount = 0;

  function cameraPosition() {
    const supplied = cameraPositionProvider?.({ scene, Babylon });
    if (Array.isArray(supplied) && supplied.length === 3 && supplied.every(Number.isFinite)) return supplied;
    return finitePosition(scene?.activeCamera?.position);
  }

  function loadChunk(chunkId) {
    const source = chunkId === "always" ? alwaysParts : map.geometryParts({ chunks: [chunkId] });
    if (!source.length) return null;
    const handle = createSenaatintoriBatches({
      Babylon, scene, parts: source, materialFor: materials.materialFor, chunkId,
    });
    if (shadowGenerator) for (const mesh of handle.meshes) shadowGenerator.addShadowCaster?.(mesh, false);
    return handle;
  }

  function unloadChunk(chunkId) {
    const current = mounted.get(chunkId);
    if (!current) return;
    if (shadowGenerator) for (const mesh of current.handle.meshes) shadowGenerator.removeShadowCaster?.(mesh, false);
    current.handle.dispose();
    mounted.delete(chunkId);
  }

  function setChunk(chunkId) {
    if (appliedStates.get(chunkId) === CHUNK_VISIBILITY.FULL) return false;
    unloadChunk(chunkId);
    const handle = loadChunk(chunkId);
    if (handle) mounted.set(chunkId, { state: CHUNK_VISIBILITY.FULL, handle });
    appliedStates.set(chunkId, CHUNK_VISIBILITY.FULL);
    try { onChunkChange?.({ chunkId, state: CHUNK_VISIBILITY.FULL, loaded: mounted.has(chunkId) }); } catch { /* telemetry must not break rendering */ }
    return true;
  }

  function refresh(position) {
    setChunk("always");
    for (const chunk of chunks) setChunk(chunk.id);
    lastCameraPosition = position.slice();
    refreshCount += 1;
  }

  return Object.freeze({
    id: "senatintori-world-map",
    world: map,
    mount({ scene: targetScene, babylon }) {
      if (disposed) throw new Error("Senaatintori world adapter is disposed.");
      if (scene) throw new Error("Senaatintori world adapter is already mounted.");
      scene = targetScene;
      Babylon = babylon;
      materials = createSenaatintoriSurfaceMaterials(Babylon, scene, map, { quality });
      try {
        skyDome = createSenaatintoriSkyDome(Babylon, scene, materials);
        if (quality !== "low" && Babylon.PointLight) {
          for (const light of map.lights().pointLights) {
            const point = new Babylon.PointLight(
              `senatintori-${light.id}`,
              new Babylon.Vector3(...light.position),
              scene,
            );
            const color = light.color.slice(1);
            point.diffuse = new Babylon.Color3(
              parseInt(color.slice(0, 2), 16) / 255,
              parseInt(color.slice(2, 4), 16) / 255,
              parseInt(color.slice(4, 6), 16) / 255,
            );
            point.specular = point.diffuse.clone();
            point.intensity = (light.intensity / 1800) * (quality === "high" ? 0.8 : 0.55);
            point.range = light.distance;
            pointLights.push(point);
          }
        }
        refresh(cameraPosition() || [0, 180, 0]);
      } catch (error) {
        for (const item of mounted.values()) item.handle.dispose();
        mounted.clear();
        skyDome?.dispose();
        skyDome = null;
        for (const light of pointLights) light.dispose();
        pointLights.length = 0;
        materials.dispose();
        materials = null;
        scene = null;
        Babylon = null;
        throw error;
      }
    },
    update() {
      if (disposed || !scene) return false;
      const position = cameraPosition();
      if (!position) return false;
      if (lastCameraPosition && distanceSquared(position, lastCameraPosition) < 9) return false;
      // Camera movement never changes visibility or unloads map geometry.
      lastCameraPosition = position.slice();
      refreshCount += 1;
      return false;
    },
    diagnostics() {
      const batches = [...mounted.values()].map(item => item.handle.diagnostics);
      return Object.freeze({
        map: map.describe().counts,
        loadedChunks: [...mounted.entries()].map(([id, item]) => ({ id, state: item.state })),
        loadedChunkCount: mounted.size,
        loadedParts: batches.reduce((sum, item) => sum + item.partCount, 0),
        batchCount: batches.reduce((sum, item) => sum + item.batchCount, 0),
        vertexCount: batches.reduce((sum, item) => sum + item.vertexCount, 0),
        renderedTriangles: batches.reduce((sum, item) => sum + item.triangleCount, 0),
        refreshCount,
        materials: materials?.diagnostics?.() || null,
        skyDome: !!skyDome,
        pointLights: pointLights.length,
        shadowGenerator: !!shadowGenerator,
        chunkStates: Object.fromEntries([...mounted.keys()].map(id => [id, CHUNK_VISIBILITY.FULL])),
        disposed,
      });
    },
    unmount() {
      if (disposed) return;
      disposed = true;
      for (const item of mounted.values()) {
        if (shadowGenerator) for (const mesh of item.handle.meshes) shadowGenerator.removeShadowCaster?.(mesh, false);
        item.handle.dispose();
      }
      mounted.clear();
      appliedStates.clear();
      skyDome?.dispose();
      skyDome = null;
      for (const light of pointLights) light.dispose();
      pointLights.length = 0;
      materials?.dispose();
      materials = null;
      scene = null;
      Babylon = null;
    },
  });
}
