import assert from "node:assert/strict";
import test from "node:test";
import {
  classifyDragonPart,
  createDragonMaterialFactory,
} from "./DragonSurfaceMaterials.mjs";

function mockBabylon() {
  const state = { materials: [], textures: [] };
  const gradient = { addColorStop() {} };
  const context = {
    fillRect() {}, beginPath() {}, ellipse() {}, fill() {}, stroke() {},
    createRadialGradient() { return gradient; },
    createLinearGradient() { return gradient; },
    createImageData(width, height) {
      return { width, height, data: new Uint8ClampedArray(width * height * 4) };
    },
    putImageData(image) { state.normalMapData = image.data; },
  };
  class Color3 { constructor(r, g, b) { Object.assign(this, { r, g, b }); } }
  class PBRMaterial {
    constructor(name) {
      this.name = name;
      this.albedoColor = null;
      this.bumpTexture = null;
      this.clearCoat = {};
      state.materials.push(this);
    }
    dispose() { this.disposed = true; }
  }
  class StandardMaterial {
    constructor(name) { this.name = name; state.materials.push(this); }
    dispose() { this.disposed = true; }
  }
  class DynamicTexture {
    constructor(name, size) { this.name = name; this.size = size; state.textures.push(this); }
    getContext() { return context; }
    update() { this.updated = true; }
    dispose() { this.disposed = true; }
  }
  return {
    state,
    api: { Color3, PBRMaterial, StandardMaterial, DynamicTexture, Texture: { WRAP_ADDRESSMODE: 1 } },
  };
}

test("classifies native dragon eyes, horns, membranes and body surfaces", () => {
  assert.equal(classifyDragonPart({ sourceId: "dragon-eyeL" }), "eye");
  assert.equal(classifyDragonPart({ sourceId: "dragon-hornR" }), "bone");
  assert.equal(classifyDragonPart({ sourceId: "dragon-membraneL" }), "membrane");
  assert.equal(classifyDragonPart({ sourceId: "dragon-plate2" }), "belly");
  assert.equal(classifyDragonPart({ sourceId: "dragon-spine" }), "skin");
});

test("reuses physically based materials and one shared scale texture set", () => {
  const { api, state } = mockBabylon();
  const factory = createDragonMaterialFactory(api, {}, { quality: "high", textureSize: 512 });
  const skinA = factory.materialFor({ sourceId: "dragon-spine" });
  const skinB = factory.materialFor({ sourceId: "dragon-neck1" });
  const eye = factory.materialFor({ sourceId: "dragon-eyeL" });
  assert.equal(skinA, skinB);
  assert.notEqual(skinA, eye);
  assert.equal(skinA.roughness, 0.58);
  assert.equal(skinA.metallic, 0.025);
  assert.ok(skinA.albedoTexture);
  assert.ok(skinA.bumpTexture);
  assert.ok(eye.emissiveColor);
  assert.equal(factory.diagnostics().materialCount, 2);
  assert.equal(factory.diagnostics().textureCount, 2);
  factory.dispose();
  assert.ok(state.materials.every(material => material.disposed));
  assert.ok(state.textures.every(texture => texture.disposed));
});


test("skin bump texture is a tangent-space RGB normal map, not a greyscale height map", () => {
  const { api, state } = mockBabylon();
  const factory = createDragonMaterialFactory(api, {}, { quality: "high", textureSize: 128 });
  const material = factory.materialFor({ sourceId: "dragon-spine" });
  assert.ok(material.bumpTexture);
  assert.ok(state.normalMapData);
  let hasSlopedNormal = false;
  for (let index = 0; index < state.normalMapData.length; index += 4) {
    const red = state.normalMapData[index];
    const green = state.normalMapData[index + 1];
    const blue = state.normalMapData[index + 2];
    assert.equal(state.normalMapData[index + 3], 255);
    assert.ok(blue > 128, "normal vectors must point out from the surface");
    if (Math.abs(red - 128) > 3 || Math.abs(green - 128) > 3) hasSlopedNormal = true;
  }
  assert.ok(hasSlopedNormal, "scale edges must encode tangent-space slopes");
  assert.equal(material.bumpTexture.gammaSpace, false);
  factory.dispose();
});

test("low qualitytest("low quality uses a small albedo texture and skips the bump map", () => {
  const { api } = mockBabylon();
  const factory = createDragonMaterialFactory(api, {}, { quality: "low" });
  const material = factory.materialFor({ sourceId: "dragon-spine" });
  assert.equal(factory.diagnostics().textureSize, 128);
  assert.equal(factory.diagnostics().textureCount, 1);
  assert.equal(material.bumpTexture, null);
  factory.dispose();
});


test("switches bump detail on and off as the mobile quality tier changes", () => {
  const { api } = mockBabylon();
  const factory = createDragonMaterialFactory(api, {}, { quality: "high", textureSize: 512 });
  const skin = factory.materialFor({ sourceId: "dragon-spine" });
  assert.ok(skin.bumpTexture);
  assert.equal(factory.setQuality("low"), "low");
  assert.equal(skin.bumpTexture, null);
  assert.equal(factory.diagnostics().quality, "low");
  assert.equal(factory.setQuality("medium"), "medium");
  assert.ok(skin.bumpTexture);
  factory.dispose();
});
