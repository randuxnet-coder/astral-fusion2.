const TAU = Math.PI * 2;

export function classifyDragonPart(part = {}) {
  const id = String(part.sourceId || "").toLowerCase();
  const name = String(part.name || "").toLowerCase();
  if (/(?:eye|silmä)/.test(id) || /(?:eye|silmä)/.test(name)) return "eye";
  if (/(?:horn|tooth|sarvi|hammas)/.test(id) || /(?:horn|tooth|sarvi|hammas)/.test(name)) return "bone";
  if (/(?:crest|spike|selkäpiikki)/.test(id) || /(?:crest|spike|selkäpiikki)/.test(name)) return "crest";
  if (/(?:membrane|siipikalvo)/.test(id) || /(?:membrane|siipikalvo)/.test(name)) return "membrane";
  if (/(?:plate|vatsalevy)/.test(id) || /(?:plate|vatsalevy)/.test(name)) return "belly";
  return "skin";
}

const PROFILES = Object.freeze({
  skin: Object.freeze({ color: [0.19, 0.43, 0.34], roughness: 0.58, metallic: 0.025, coat: 0.24 }),
  belly: Object.freeze({ color: [0.55, 0.39, 0.22], roughness: 0.72, metallic: 0.01, coat: 0.08 }),
  bone: Object.freeze({ color: [0.78, 0.68, 0.46], roughness: 0.68, metallic: 0.015, coat: 0.12 }),
  crest: Object.freeze({ color: [0.48, 0.16, 0.085], roughness: 0.52, metallic: 0.035, coat: 0.18 }),
  eye: Object.freeze({ color: [0.95, 0.48, 0.075], roughness: 0.2, metallic: 0.08, coat: 0.8, glow: [0.18, 0.075, 0.008] }),
  membrane: Object.freeze({ color: [0.38, 0.19, 0.12], roughness: 0.76, metallic: 0, coat: 0.04, alpha: 0.88 }),
});

function scaleHeight(u, v, columns = 18, rows = 18) {
  const wrappedU = ((u % 1) + 1) % 1;
  const wrappedV = ((v % 1) + 1) % 1;
  const gridY = wrappedV * rows;
  const row = Math.floor(gridY);
  const gridX = wrappedU * columns + (row % 2) * 0.5;
  const dx = gridX - (Math.round(gridX - 0.5) + 0.5);
  const dy = gridY - (Math.round(gridY - 0.5) + 0.5);
  const radius = Math.hypot(dx / 0.44, dy / 0.48);
  return radius >= 1 ? 0 : 0.5 * (1 + Math.cos(Math.PI * radius));
}

function makeScaleTexture(Babylon, scene, size, bump = false) {
  if (!Babylon.DynamicTexture) return null;
  const texture = new Babylon.DynamicTexture(
    bump ? "astral-dragon-scale-normal" : "astral-dragon-scale-albedo",
    { width: size, height: size },
    scene,
    false,
  );
  const ctx = texture.getContext();
  if (!ctx) { texture.dispose(); return null; }

  if (bump) {
    // Babylon PBRMaterial.bumpTexture expects tangent-space RGB normals,
    // not a greyscale height map. Build a periodic, tileable normal map.
    if (typeof ctx.createImageData !== "function" || typeof ctx.putImageData !== "function") {
      texture.dispose();
      return null;
    }
    const image = ctx.createImageData(size, size);
    const data = image.data;
    const step = 1 / size;
    const strength = 0.008;
    for (let y = 0; y < size; y++) {
      const v = (y + 0.5) / size;
      for (let x = 0; x < size; x++) {
        const u = (x + 0.5) / size;
        const dU = (scaleHeight(u + step, v) - scaleHeight(u - step, v)) / (2 * step);
        const dV = (scaleHeight(u, v + step) - scaleHeight(u, v - step)) / (2 * step);
        let nx = -dU * strength;
        let ny = -dV * strength;
        let nz = 1;
        const length = Math.hypot(nx, ny, nz) || 1;
        nx /= length; ny /= length; nz /= length;
        const index = (y * size + x) * 4;
        data[index] = Math.round((nx * 0.5 + 0.5) * 255);
        data[index + 1] = Math.round((ny * 0.5 + 0.5) * 255);
        data[index + 2] = Math.round((nz * 0.5 + 0.5) * 255);
        data[index + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    texture.gammaSpace = false;
  } else {
    ctx.fillStyle = "rgb(92,92,92)";
    ctx.fillRect(0, 0, size, size);
    const cell = Math.max(12, Math.floor(size / 18));
    for (let row = -1; row < size / cell + 1; row++) {
      for (let col = -1; col < size / cell + 1; col++) {
        const x = col * cell + (row % 2) * cell / 2;
        const y = row * cell;
        const radius = cell * 0.43;
        ctx.fillStyle = "rgba(12,42,34,0.36)";
        ctx.beginPath();
        ctx.ellipse(x, y + 1, radius, radius * 1.06, 0, 0, TAU);
        ctx.fill();
        const gradient = ctx.createLinearGradient(x - radius, y - radius, x + radius, y + radius);
        gradient.addColorStop(0, "rgba(142,207,169,0.78)");
        gradient.addColorStop(0.48, "rgba(75,151,119,0.94)");
        gradient.addColorStop(1, "rgba(34,99,78,0.98)");
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.ellipse(x, y, radius * 0.88, radius * 0.92, 0, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = "rgba(190,226,190,0.3)";
        ctx.lineWidth = Math.max(1, cell / 28);
        ctx.stroke();
      }
    }
  }

  texture.wrapU = Babylon.Texture?.WRAP_ADDRESSMODE ?? 1;
  texture.wrapV = Babylon.Texture?.WRAP_ADDRESSMODE ?? 1;
  texture.update(false);
  return texture;
}

/** Shared physically based dragon materials with a small, reusable texture set. */
export function createDragonMaterialFactory(Babylon, scene, {
  textureSize = 512,
  quality = "high",
} = {}) {
  if (!Babylon?.Color3 || !Babylon?.StandardMaterial || !scene) {
    throw new TypeError("Dragon materials require Babylon material classes and a scene.");
  }
  const size = quality === "low" ? 128 : quality === "medium" ? 256 : textureSize;
  const materials = new Map();
  const textures = [];
  let disposed = false;
  let currentQuality = quality;

  const albedo = makeScaleTexture(Babylon, scene, size, false);
  const bump = quality === "low" ? null : makeScaleTexture(Babylon, scene, size, true);
  if (albedo) textures.push(albedo);
  if (bump) textures.push(bump);

  function materialFor(part) {
    if (disposed) throw new Error("Dragon material factory is disposed.");
    const kind = classifyDragonPart(part);
    if (materials.has(kind)) return materials.get(kind);
    const profile = PROFILES[kind];
    const material = Babylon.PBRMaterial
      ? new Babylon.PBRMaterial("astral-dragon-" + kind, scene)
      : new Babylon.StandardMaterial("astral-dragon-" + kind, scene);
    const color = new Babylon.Color3(...profile.color);
    if ("albedoColor" in material) {
      material.albedoColor = color;
      material.metallic = profile.metallic;
      material.roughness = profile.roughness;
      if ("clearCoat" in material && material.clearCoat) {
        material.clearCoat.isEnabled = profile.coat > 0;
        material.clearCoat.intensity = profile.coat;
        material.clearCoat.roughness = 0.34;
      }
      if (kind === "skin" && albedo) material.albedoTexture = albedo;
      if (kind === "skin" && bump) {
        material.bumpTexture = bump;
        material.bumpTexture.level = currentQuality === "high" ? 0.16 : 0.09;
      }
      if (profile.glow) material.emissiveColor = new Babylon.Color3(...profile.glow);
    } else {
      material.diffuseColor = color;
      material.specularColor = new Babylon.Color3(0.28, 0.3, 0.27);
      material.specularPower = kind === "eye" ? 96 : 34;
      if (profile.glow) material.emissiveColor = new Babylon.Color3(...profile.glow);
    }
    if (profile.alpha !== undefined) {
      material.alpha = profile.alpha;
      material.backFaceCulling = false;
      if ("transparencyMode" in material && Babylon.PBRMaterial?.PBRMATERIAL_ALPHABLEND !== undefined) {
        material.transparencyMode = Babylon.PBRMaterial.PBRMATERIAL_ALPHABLEND;
      }
    }
    material.maxSimultaneousLights = currentQuality === "low" ? 2 : 4;
    materials.set(kind, material);
    return material;
  }

  return Object.freeze({
    materialFor,
    setQuality(nextQuality) {
      if (!["low", "medium", "high"].includes(nextQuality)) throw new TypeError("Unknown dragon quality tier.");
      currentQuality = nextQuality;
      for (const [kind, material] of materials) {
        if (kind === "skin" && "bumpTexture" in material) {
          material.bumpTexture = nextQuality === "low" ? null : bump;
          if (material.bumpTexture) material.bumpTexture.level = nextQuality === "high" ? 0.16 : 0.09;
        }
        material.maxSimultaneousLights = nextQuality === "low" ? 2 : 4;
      }
      return currentQuality;
    },
    diagnostics: () => Object.freeze({
      materialCount: materials.size,
      textureCount: textures.length,
      textureSize: size,
      physicallyBased: !!Babylon.PBRMaterial,
      quality: currentQuality,
      disposed,
    }),
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const material of materials.values()) material.dispose();
      for (const texture of textures) texture.dispose();
      materials.clear();
      textures.length = 0;
    },
  });
}
