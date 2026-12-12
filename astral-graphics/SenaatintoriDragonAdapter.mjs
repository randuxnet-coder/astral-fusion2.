import { createBabylonAstralParts } from "./BabylonAstralPartAdapter.mjs";

function validateUniqueIds(cityParts, dragonParts) {
  const ids = new Set();
  for (const part of [...cityParts, ...dragonParts]) {
    if (!part || typeof part.sourceId !== "string" || !part.sourceId.trim()) {
      throw new TypeError("Combined Astral scene parts need stable sourceId values.");
    }
    if (ids.has(part.sourceId)) throw new Error(`Duplicate combined-scene sourceId: ${part.sourceId}`);
    ids.add(part.sourceId);
  }
}

/**
 * One module adapter for the first shared-world test.
 * City and dragon are mounted into the exact same Babylon scene and engine.
 * Dragon pose data is supplied by the existing Astral joint/flight pipeline.
 */
export function createSenaatintoriDragonAdapter({
  cityParts,
  dragonParts,
  poseAtTime = null,
  materialFor = null,
} = {}) {
  if (!Array.isArray(cityParts) || !cityParts.length) {
    throw new TypeError("Senaatintori scene requires native city parts.");
  }
  if (!Array.isArray(dragonParts) || !dragonParts.length) {
    throw new TypeError("Senaatintori scene requires native dragon parts.");
  }
  validateUniqueIds(cityParts, dragonParts);
  if (poseAtTime !== null && typeof poseAtTime !== "function") {
    throw new TypeError("poseAtTime must be a function when supplied.");
  }

  let city = null;
  let dragon = null;
  let disposed = false;
  let poseUpdates = 0;

  return Object.freeze({
    id: "senatintori-dragon-first-test",
    mount({ scene, babylon }) {
      if (disposed) throw new Error("Combined Astral scene adapter is disposed.");
      if (city || dragon) throw new Error("Combined Astral scene adapter is already mounted.");
      try {
        city = createBabylonAstralParts({
          Babylon: babylon, scene, parts: cityParts, materialFor,
        });
        dragon = createBabylonAstralParts({
          Babylon: babylon, scene, parts: dragonParts, materialFor,
        });
      } catch (error) {
        dragon?.dispose();
        city?.dispose();
        city = null;
        dragon = null;
        throw error;
      }
    },
    update({ deltaSeconds, elapsedSeconds }) {
      if (disposed || !dragon || !poseAtTime) return false;
      const pose = poseAtTime({
        deltaSeconds,
        elapsedSeconds,
        sourceParts: dragonParts,
      });
      if (!pose) return false;
      dragon.update(pose);
      poseUpdates += 1;
      return true;
    },
    diagnostics() {
      return Object.freeze({
        cityParts: city?.size || 0,
        dragonParts: dragon?.size || 0,
        poseUpdates,
        sameScene: !!city && !!dragon,
        disposed,
      });
    },
    unmount() {
      if (disposed) return;
      disposed = true;
      dragon?.dispose();
      city?.dispose();
      dragon = null;
      city = null;
    },
  });
}
