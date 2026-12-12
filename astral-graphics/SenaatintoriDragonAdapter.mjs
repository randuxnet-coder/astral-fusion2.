import { createBabylonAstralParts } from "./BabylonAstralPartAdapter.mjs";
import { applyChunkVisibility } from "./SenaatintoriChunks.mjs";
import { isGroundBrightenedPart, groundEmissiveColor } from "./SenaatintoriGroundLight.mjs";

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

function colorFromHex(Babylon, hex) {
  const value = /^#[0-9a-f]{6}$/i.test(hex || "") ? hex.slice(1) : "c8d2dc";
  return new Babylon.Color3(
    parseInt(value.slice(0,2),16)/255,
    parseInt(value.slice(2,4),16)/255,
    parseInt(value.slice(4,6),16)/255,
  );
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
  dragonMaterialFor = null,
  onAnimationError = null,
  chunkVisibility = null,
  citySkipLines = false,
} = {}) {
  if (!Array.isArray(cityParts) || !cityParts.length) {
    throw new TypeError("Senaatintori scene requires native city parts.");
  }
  if (!Array.isArray(dragonParts) || !dragonParts.length) {
    throw new TypeError("Senaatintori scene requires native dragon parts.");
  }
  if (chunkVisibility !== null && (
    typeof chunkVisibility !== "object" ||
    !chunkVisibility.preset ||
    (chunkVisibility.cameraPositionProvider !== undefined &&
      typeof chunkVisibility.cameraPositionProvider !== "function")
  )) {
    throw new TypeError("chunkVisibility needs { preset, cameraPositionProvider? }.");
  }
  validateUniqueIds(cityParts, dragonParts);
  if (poseAtTime !== null && typeof poseAtTime !== "function") {
    throw new TypeError("poseAtTime must be a function when supplied.");
  }
  if (materialFor !== null && typeof materialFor !== "function") {
    throw new TypeError("materialFor must be a function when supplied.");
  }
  if (dragonMaterialFor !== null && typeof dragonMaterialFor !== "function") {
    throw new TypeError("dragonMaterialFor must be a function when supplied.");
  }
  if (onAnimationError !== null && typeof onAnimationError !== "function") {
    throw new TypeError("onAnimationError must be a function when supplied.");
  }

  let city = null;
  let dragon = null;
  let disposed = false;
  let poseUpdates = 0;
  let animationFailed = false;
  let animationError = null;
  let ownedMaterials = new Map();
  let lastChunkCamera = null;
  let lastChunkResult = null;

  function distance3(a, b) {
    return Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);
  }

  // Lohkonäkyvyys päivitetään vain kun kamera on liikkunut yli 5 m,
  // jotta jokainen frame ei käy läpi kaikkia kaupungin osia.
  function applyChunks(force = false) {
    if (!chunkVisibility || !city) return lastChunkResult;
    const position = chunkVisibility.cameraPositionProvider?.();
    if (!position) return lastChunkResult;
    if (!force && lastChunkCamera && distance3(position, lastChunkCamera) < 5) {
      return lastChunkResult;
    }
    lastChunkResult = applyChunkVisibility(city, chunkVisibility.preset, position);
    lastChunkCamera = position.slice();
    return lastChunkResult;
  }

  return Object.freeze({
    id: "senatintori-dragon-first-test",
    mount({ scene, babylon }) {
      if (disposed) throw new Error("Combined Astral scene adapter is disposed.");
      if (city || dragon) throw new Error("Combined Astral scene adapter is already mounted.");
      const sharedMaterial = materialFor || (part => {
        const color = part.color || "#c8d2dc";
        const key = color.toLowerCase() + (part.emissive ? ":emissive" : ":surface") + (isGroundBrightenedPart(part) ? ":ground" : "");
        if (ownedMaterials.has(key)) return ownedMaterials.get(key);
        const material = new babylon.StandardMaterial("astral-shared-" + ownedMaterials.size, scene);
        material.diffuseColor = colorFromHex(babylon, color);
        material.specularColor = new babylon.Color3(0.18, 0.18, 0.18);
        material.specularPower = 36;
        if (part.emissive) {
          const base = colorFromHex(babylon, color);
          material.emissiveColor = new babylon.Color3(base.r * 0.72, base.g * 0.72, base.b * 0.72);
        }
        // Korjauskierros 2 (F1): maan osat saavat emissiivisen pohjan,
        // joka ei riipu normaaleista, valoista eikä varjoista.
        if (isGroundBrightenedPart(part)) {
          const [r, g, b] = groundEmissiveColor(color);
          material.emissiveColor = new babylon.Color3(r, g, b);
        }
        ownedMaterials.set(key, material);
        return material;
      });
      try {
        city = createBabylonAstralParts({
          Babylon: babylon, scene, parts: cityParts, materialFor: sharedMaterial,
          skipLines: citySkipLines,
        });
        dragon = createBabylonAstralParts({
          Babylon: babylon, scene, parts: dragonParts, materialFor: dragonMaterialFor || sharedMaterial,
        });
        applyChunks(true);
      } catch (error) {
        dragon?.dispose();
        city?.dispose();
        for (const material of ownedMaterials.values()) material.dispose();
        ownedMaterials.clear();
        city = null;
        dragon = null;
        throw error;
      }
    },
    update({ deltaSeconds, elapsedSeconds }) {
      if (disposed || !dragon) return false;
      applyChunks(false);
      if (!poseAtTime || animationFailed) return false;
      try {
        const pose = poseAtTime({
          deltaSeconds,
          elapsedSeconds,
          sourceParts: dragonParts,
        });
        if (!pose) return false;
        dragon.update(pose);
        poseUpdates += 1;
        return true;
      } catch (error) {
        animationFailed = true;
        animationError = String(error?.message || error || "Unknown animation error");
        try { onAnimationError?.(error); } catch { /* diagnostics must not stop rendering */ }
        return false;
      }
    },
    diagnostics() {
      return Object.freeze({
        cityParts: city?.size || 0,
        dragonParts: dragon?.size || 0,
        materialCount: ownedMaterials.size,
        poseUpdates,
        animationFailed,
        animationError,
        sameScene: !!city && !!dragon,
        chunkVisibility: lastChunkResult,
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
      for (const material of ownedMaterials.values()) material.dispose();
      ownedMaterials.clear();
    },
  });
}
