import { createSenatintori } from "../games/astral-world-senatintori01.mjs";
import { createSenaatintoriBatches } from "./SenaatintoriBatchAdapter.mjs";
import {
  DETAIL_KINDS,
  CHUNK_VISIBILITY,
  selectChunkVisibility,
} from "./SenaatintoriChunks.mjs";
import { createSenaatintoriSurfaceMaterials, createSenaatintoriSkyDome } from "./SenaatintoriSurfaceMaterials.mjs";

function finitePosition(position) {
  return position && [position.x, position.y, position.z].every(Number.isFinite)
    ? [position.x, position.y, position.z] : null;
}

function distanceSquared(a, b) {
  return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
}

/**
 * Map-first adapter for Seikka's first real world.
 * Geometry is read from the Kit-authored world library. Static parts are
 * batched by material and chunks are actually mounted/unmounted so distant
 * city geometry can leave GPU memory instead of merely becoming invisible.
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
  const map = world || createSenatintori();
  const parts = map.geometryParts();
  const chunks = map.chunks().filter(chunk => chunk.id !== "always");
  const preset = Object.freeze({ chunks });
  const alwaysParts = parts.filter(part => part.chunk === "always");
  const chunkParts = new Map(chunks.map(chunk => [
    chunk.id,
    parts.filter(part => part.chunk === chunk.id),
  ]));
  const mounted = new Map();
  const appliedStates = new Map();
  let scene = null;
  let Babylon = null;
  let materials = null;
  let skyDome = null;
  const pointLights = [];
  let disposed = false;
  let lastCameraPosition = null;
  let lastStates = new Map();
  let refreshCount = 0;

  function cameraPosition() {
    const supplied = cameraPositionProvider?.({ scene, Babylon });
    if (Array.isArray(supplied) && supplied.length === 3 && supplied.every(Number.isFinite)) return supplied;
    return finitePosition(scene?.activeCamera?.position);
  }

  function partsForState(chunkId, state) {
    const source = chunkId === "always" ? alwaysParts : (chunkParts.get(chunkId) || []);
    if (state !== CHUNK_VISIBILITY.REDUCED) return source;
    return source.filter(part => !DETAIL_KINDS.has(part.kind));
  }

  function loadChunk(chunkId, state) {
    const source = partsForState(chunkId, state);
    if (!source.length) return null;
    const handle = createSenaatintoriBatches({
      Babylon,
      scene,
      parts: source,
      materialFor: materials.materialFor,
      chunkId,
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

  function setChunk(chunkId, state) {
    const current = mounted.get(chunkId);
    if (appliedStates.get(chunkId) === state) return false;
    unloadChunk(chunkId);
    if (state !== CHUNK_VISIBILITY.HIDDEN) {
      const handle = loadChunk(chunkId, state);
      if (handle) mounted.set(chunkId, { state, handle });
    }
    appliedStates.set(chunkId, state);
    try { onChunkChange?.({ chunkId, state, loaded: mounted.has(chunkId) }); } catch { /* telemetry must not break rendering */ }
    return true;
  }

  function refresh(position) {
    const states = selectChunkVisibility(preset, position, { nearDistance, farDistance });
    setChunk("always", CHUNK_VISIBILITY.FULL);
    for (const chunk of chunks) {
      const state = states.get(chunk.id) || CHUNK_VISIBILITY.FULL;
      setChunk(chunk.id, state);
    }
    lastStates = states;
    lastCameraPosition = position.slice();
    refreshCount += 1;
    return states;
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
        const initial = cameraPosition() || [0, 180, 0];
        refresh(initial);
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
      refresh(position);
      return true;
    },
    diagnostics() {
      const batches = [...mounted.values()].map(item => item.handle.diagnostics);
      return Object.freeze({
        map: map.describe().counts,
        loadedChunks: [...mounted.entries()].map(([id, item]) => ({ id, state: item.state })),
        loadedChunkCount: mounted.size,
        loadedParts: batches.reduce((sum, item) => sum + item.partCount, 0),
        batchCount: batches.reduce((sum, item) => sum + item.batchCount, 0),
        renderedTriangles: batches.reduce((sum, item) => sum + item.triangleCount, 0),
        refreshCount,
        materials: materials?.diagnostics?.() || null,
        skyDome: !!skyDome,
        pointLights: pointLights.length,
        shadowGenerator: !!shadowGenerator,
        chunkStates: Object.fromEntries(lastStates),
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
