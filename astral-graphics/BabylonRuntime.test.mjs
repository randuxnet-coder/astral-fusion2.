import assert from "node:assert/strict";
import test from "node:test";
import { Babylon } from "./BabylonRuntime.mjs";

// Todistaa, että BabylonRuntime vie PBR-, varjo- ja tekstuuriluokat, joita
// DragonSurfaceMaterials ja varjogeneraattori tarvitsevat. Ennen korjausta
// PBRMaterial, ShadowGenerator ja Texture puuttuivat, joten lohikäärmeen
// materiaalit putosivat aina StandardMaterial-haaraan eikä varjoja syntynyt.
test("BabylonRuntime exports the PBR, shadow and texture classes", () => {
  assert.equal(typeof Babylon.PBRMaterial, "function");
  assert.equal(typeof Babylon.ShadowGenerator, "function");
  assert.equal(typeof Babylon.Texture, "function");
  assert.equal(typeof Babylon.StandardMaterial, "function");
  assert.equal(typeof Babylon.DynamicTexture, "function");
  assert.equal(typeof Babylon.RenderTargetTexture, "function");
  assert.equal(typeof Babylon.PointLight, "function");
  assert.equal(Babylon.Texture.WRAP_ADDRESSMODE, 1);
  assert.notEqual(Babylon.ShadowGenerator.QUALITY_LOW, undefined);
  assert.notEqual(Babylon.PBRMaterial.PBRMATERIAL_ALPHABLEND, undefined);
});

test("the exported PBR material accepts the dragon profile fields", () => {
  // Luokka on aito Babylon-luokka, ei mock: sen prototyypistä löytyvät
  // PBR-kentät, joita DragonSurfaceMaterials asettaa.
  const proto = Babylon.PBRMaterial.prototype;
  assert.ok("albedoColor" in proto, "PBRMaterial has albedoColor");
  assert.ok("roughness" in proto, "PBRMaterial has roughness");
  assert.ok("metallic" in proto, "PBRMaterial has metallic");
  assert.ok("bumpTexture" in proto, "PBRMaterial has bumpTexture");
});

test("BabylonRuntime exposes render targets for rendered-surface pixel QA", () => {
  assert.equal(typeof Babylon.RenderTargetTexture, "function");
  assert.equal(typeof Babylon.MeshBuilder.CreatePlane, "function");
});

test("BabylonRuntime registers the engine GPU query extension", () => {
  assert.equal(typeof Babylon.Engine.prototype.getGPUFrameTimeCounter, "function");
  assert.equal(typeof Babylon.Engine.prototype.captureGPUFrameTime, "function");
});

test("BabylonRuntime exposes scene instrumentation for render profiling", () => {
  assert.equal(typeof Babylon.SceneInstrumentation, "function");
  assert.equal(typeof Babylon.EngineInstrumentation, "function");
});
