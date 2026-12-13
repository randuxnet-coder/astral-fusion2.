import { Babylon } from "./BabylonRuntime.mjs";
import { createAstralGraphicsCore, attachAstralBrowserLifecycle } from "./AstralGraphicsCore.mjs";
import { buildSenaatintoriPreset } from "./SenaatintoriPreset.mjs";
import { createSenaatintoriDragonAdapter } from "./SenaatintoriDragonAdapter.mjs";
import { createNativeDragonParts, createNativeDragonPoseAtTime } from "./NativeDragonSource.mjs";
import { createSenaatintoriGraphicsScene } from "./SenaatintoriGraphicsScene.mjs";
import { createDragonMaterialFactory } from "./DragonSurfaceMaterials.mjs";
import { createDragonPerformanceGovernor } from "./DragonPerformanceGovernor.mjs";

const canvas = document.querySelector("#renderCanvas");
const status = document.querySelector("#status");
const errorBox = document.querySelector("#error");
if (!canvas || !status || !errorBox) throw new Error("Senaatintori-testin HTML-rakenne puuttuu.");

let core = null;
let runtime = null;
let detachLifecycle = null;
let dragonMaterials = null;
let governor = null;
let scene = null;
let shadowGenerator = null;

try {
  const requestedBackend = new URLSearchParams(window.location.search).get("backend");
  const preferWebGPU = requestedBackend !== "webgl2";
  const cores = Number(navigator.hardwareConcurrency) || 4;
  const memory = Number(navigator.deviceMemory) || 4;
  const quality = cores <= 4 || memory <= 3 ? "low" : cores >= 8 && memory >= 6 ? "high" : "medium";
  const updatesPerSecond = quality === "low" ? 6 : quality === "high" ? 12 : 10;
  const preset = buildSenaatintoriPreset({ variant: "day" });
  const dragonParts = createNativeDragonParts();
  let backendDetails = "";

  core = await createAstralGraphicsCore({
    canvas,
    babylon: Babylon,
    preferWebGPU,
    onFrame: ({ fps, frameCount, deltaSeconds }) => {
      governor?.observe(fps, deltaSeconds);
      if (frameCount % 30 === 0) {
        const tier = governor?.profile.tier || quality;
        const chunks = adapter?.diagnostics().chunkVisibility;
        const chunkText = chunks ? ` · näkyvissä ${chunks.visible}/${preset.counts.parts} osaa` : "";
        status.textContent = `${backendDetails} · ${Math.round(fps)} FPS · laatu ${tier.toUpperCase()} · ${preset.counts.parts} kaupunkiosaa + ${dragonParts.length} lohikäärmeosaa · 💎${preset.counts.crystals}${chunkText}`;
      }
    },
    onError: (error, meta) => {
      console.error("Astral Senaatintori core", meta.phase, error);
      errorBox.textContent = `Grafiikkamoottorin toiminta keskeytyi: ${error.message || error}`;
    },
  });

  function setShadowQuality(tier) {
    if (!scene || !runtime?.key) return;
    if (tier === "low") { scene.shadowsEnabled = false; return; }
    if (!shadowGenerator && Babylon.ShadowGenerator) {
      shadowGenerator = new Babylon.ShadowGenerator(tier === "high" ? 1024 : 512, runtime.key);
      shadowGenerator.usePercentageCloserFiltering = true;
      if (Babylon.ShadowGenerator.QUALITY_LOW !== undefined) {
        shadowGenerator.filteringQuality = Babylon.ShadowGenerator.QUALITY_LOW;
      }
      shadowGenerator.bias = 0.0005;
      for (const mesh of scene.meshes) {
        const meta = mesh.metadata?.astral;
        if (!meta) continue;
        mesh.receiveShadows = true;
        if (meta.libraryModel === "astral-dragon-d01") shadowGenerator.addShadowCaster(mesh, true);
      }
    }
    scene.shadowsEnabled = !!shadowGenerator;
  }

  governor = createDragonPerformanceGovernor({
    engine: core.engine,
    initialQuality: quality,
    onQualityChange: (next, previous, averageFps) => {
      dragonMaterials?.setQuality(next.tier);
      setShadowQuality(next.tier);
      status.textContent = `Puhelimen suorituskykytila: ${next.tier.toUpperCase()} (${Math.round(averageFps || 0)} FPS) · lentopose ${next.updatesPerSecond} päivitystä/s`;
    },
  });

  scene = core.createScene({
    id: "senatintori-dragon-first-test",
    // Päivän taivas Kitin Space-mallista (0xb4bcc3); aiempi tumma yötausta
    // (0.012, 0.022, 0.042) oli ChatGPT:n grafiikkatesti.
    clearColor: new Babylon.Color4(0.706, 0.737, 0.765, 1),
  });
  runtime = createSenaatintoriGraphicsScene(Babylon, core.engine, canvas, scene);
  dragonMaterials = createDragonMaterialFactory(Babylon, scene, {
    quality,
    textureSize: quality === "high" ? 512 : 256,
  });

  const poseAtTime = createNativeDragonPoseAtTime(dragonParts, {
    geometryScale: 4,
    pathScale: 18,
    updatesPerSecond,
    qualityProvider: () => governor?.profile,
  });
  const adapter = createSenaatintoriDragonAdapter({
    cityParts: preset.parts,
    dragonParts,
    poseAtTime,
    dragonMaterialFor: dragonMaterials.materialFor,
    citySkipLines: true,
    chunkVisibility: {
      preset,
      cameraPositionProvider: () => {
        const p = runtime.camera.position;
        return [p.x, p.y, p.z];
      },
    },
    onAnimationError: error => {
      errorBox.textContent = `Lohikäärmeen animaatio pysäytettiin turvallisesti: ${error.message || error}`;
    },
  });

  await core.mount(adapter);
  setShadowQuality(quality);
  // VÄLIAIKAINEN diagnostiikka maan valon syyn todistamiseen — poista kun todistettu.
  window.AstralSenaatintoriDiag = () => {
    const ground = scene.getMeshByName("astral-senatintori-ground");
    const m = ground?.material;
    const hemi = scene.lights.find(l => l.name === "senatintori-day-ambient");
    const sun = scene.lights.find(l => l.name === "senatintori-sunlight");
    return { backend: core.backend, groundDiffuse: m?.diffuseColor, groundEmissive: m?.emissiveColor,
      hemiIntensity: hemi?.intensity, sunIntensity: sun?.intensity,
      shadowsEnabled: scene.shadowsEnabled, meshes: scene.meshes.length };
  };
  await core.mount({
    id: "dragon-material-resources",
    unmount() {
      dragonMaterials?.dispose();
      shadowGenerator?.dispose();
      shadowGenerator = null;
      governor?.dispose();
    },
  });
  await core.mount({
    id: "senatintori-camera",
    unmount() { runtime?.dispose(); },
  });

  backendDetails = `Grafiikkareitti: ${core.backend.toUpperCase()}${core.fallbackReason ? ` · WebGPU-varasyy: ${core.fallbackReason}` : ""}`;
  status.textContent = `${backendDetails} · laatu ${quality.toUpperCase()} · lento ${updatesPerSecond} päivitystä/s · Senaatintori ${preset.counts.parts} osaa (${preset.counts.chunks} lohkoa, ${preset.counts.stalls} kojua, ${preset.counts.buildings} rakennusta) · 💎${preset.counts.crystals} kristallia · lohikäärme ${dragonParts.length} osaa`;
  detachLifecycle = attachAstralBrowserLifecycle(core);
  if (!document.hidden) core.start();
} catch (error) {
  console.error(error);
  detachLifecycle?.();
  core?.dispose();
  dragonMaterials?.dispose();
  governor?.dispose();
  errorBox.textContent = `Senaatintorin ja lohikäärmeen testin käynnistys epäonnistui: ${error.message || error}`;
  status.textContent = "Testi ei käynnistynyt. Tarkista selaimen WebGPU/WebGL2-tuki ja konsoli.";
}
