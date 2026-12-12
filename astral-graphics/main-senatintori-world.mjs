import { Babylon } from "./BabylonRuntime.mjs";
import { createAstralGraphicsCore, attachAstralBrowserLifecycle } from "./AstralGraphicsCore.mjs";
import { createSenaatintoriGraphicsScene } from "./SenaatintoriGraphicsScene.mjs";
import { createSenaatintoriWorldAdapter } from "./SenaatintoriWorldAdapter.mjs";
import { createDragonPerformanceGovernor } from "./DragonPerformanceGovernor.mjs";

const canvas = document.querySelector("#renderCanvas");
const status = document.querySelector("#world-status");
const errorBox = document.querySelector("#error");
const resetButton = document.querySelector("#reset-camera");
const fullscreenButton = document.querySelector("#fullscreen-toggle");
if (!canvas || !status || !errorBox || !resetButton || !fullscreenButton) {
  throw new Error("Senaatintorin maailmankatselun HTML-rakenne puuttuu.");
}

let core = null;
let runtime = null;
let detachLifecycle = null;
let governor = null;
let shadowGenerator = null;
let adapter = null;

function deviceQuality() {
  const cores = Number(navigator.hardwareConcurrency) || 4;
  const memory = Number(navigator.deviceMemory) || 4;
  if (cores <= 4 || memory <= 3) return "low";
  if (cores >= 8 && memory >= 6) return "high";
  return "medium";
}

function resetCamera() {
  if (!runtime?.camera) return;
  runtime.camera.alpha = -Math.PI / 2.8;
  runtime.camera.beta = 0.72;
  runtime.camera.radius = 430;
  runtime.camera.setTarget(new Babylon.Vector3(0, 5, 0));
}

try {
  const requestedBackend = new URLSearchParams(window.location.search).get("backend");
  // WebGPU is currently opt-in until its rendered output is visually checked;
  // WebGL2 is the safe default across phones and desktop browsers.
  const preferWebGPU = requestedBackend === "webgpu";
  const quality = deviceQuality();
  let backendLabel = "";

  core = await createAstralGraphicsCore({
    canvas,
    babylon: Babylon,
    preferWebGPU,
    engineOptions: { antialias: true, adaptToDeviceRatio: true, stencil: true },
    onFrame: ({ fps, frameCount, deltaSeconds }) => {
      governor?.observe(fps, deltaSeconds);
      if (frameCount % 20 !== 0 || !adapter) return;
      const d = adapter.diagnostics();
      const tier = governor?.profile.tier || quality;
      status.textContent =
        `${backendLabel} · ${Math.round(fps)} FPS · ${tier.toUpperCase()} · ${d.loadedParts}/${d.map.parts} osaa · ${d.batchCount} piirtoerää · ${d.loadedChunkCount} lohkoa · ${d.renderedTriangles.toLocaleString("fi-FI")} kolmiota`;
    },
    onError: (error, meta) => {
      console.error("Astral Senaatintori world", meta.phase, error);
      errorBox.textContent = `Maailman renderöinti keskeytyi: ${error.message || error}`;
    },
  });

  const scene = core.createScene({
    id: "seikka-senatintori-world",
    clearColor: new Babylon.Color4(0.55, 0.65, 0.73, 1),
  });
  runtime = createSenaatintoriGraphicsScene(Babylon, core.engine, canvas, scene);

  // The old Chase demo deliberately limited the camera to a small test area.
  // The first real world must frame the entire 330 x 290 m city and still zoom
  // down to street level.
  runtime.camera.lowerRadiusLimit = 8;
  runtime.camera.upperRadiusLimit = 520;
  runtime.camera.radius = 430;
  runtime.camera.wheelDeltaPercentage = 0.007;
  runtime.camera.panningSensibility = 42;
  runtime.camera.setTarget(new Babylon.Vector3(0, 5, 0));
  scene.fogColor = new Babylon.Color3(0.65, 0.73, 0.78);
  scene.fogStart = 520;
  scene.fogEnd = 1100;

  if (quality !== "low" && Babylon.ShadowGenerator) {
    shadowGenerator = new Babylon.ShadowGenerator(quality === "high" ? 1024 : 512, runtime.key);
    shadowGenerator.usePercentageCloserFiltering = true;
    shadowGenerator.bias = 0.0005;
    shadowGenerator.normalBias = 0.02;
    scene.shadowsEnabled = true;
  } else {
    scene.shadowsEnabled = false;
  }

  governor = createDragonPerformanceGovernor({
    engine: core.engine,
    initialQuality: quality,
    onQualityChange: next => {
      if (scene) scene.shadowsEnabled = !!shadowGenerator && next.tier !== "low";
    },
  });

  adapter = createSenaatintoriWorldAdapter({
    quality,
    nearDistance: 260,
    farDistance: 440,
    shadowGenerator,
    cameraPositionProvider: () => {
      const p = runtime?.camera?.position;
      return p ? [p.x, p.y, p.z] : null;
    },
  });

  await core.mount(adapter);
  await core.mount({
    id: "senatintori-world-resources",
    unmount() {
      shadowGenerator?.dispose();
      shadowGenerator = null;
      governor?.dispose();
      runtime?.dispose();
      runtime = null;
    },
  });

  resetButton.addEventListener("click", resetCamera);
  const syncFullscreenLabel = () => {
    const active = document.fullscreenElement === document.documentElement;
    fullscreenButton.textContent = active ? "Poistu koko ruudusta" : "Koko ruutu";
    fullscreenButton.setAttribute("aria-label", active ? "Poistu koko näytön tilasta" : "Siirry koko näytön tilaan");
  };
  fullscreenButton.addEventListener("click", async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
      else status.textContent = "Selain ei tue koko näytön tilaa. Käytä selaimen omaa koko näytön toimintoa.";
    } catch (error) {
      status.textContent = "Koko näytön tila ei onnistunut: " + (error.message || error);
    }
  });
  document.addEventListener("fullscreenchange", syncFullscreenLabel);
  window.addEventListener("resize", () => { if (core?.engine) core.engine.resize(); }, { passive: true });
  syncFullscreenLabel();
  resetCamera();
  backendLabel = `Grafiikkareitti ${core.backend.toUpperCase()}${core.fallbackReason ? ` · varareitti: ${core.fallbackReason}` : ""}`;
  const d = adapter.diagnostics();
  status.textContent =
    `${backendLabel} · ${quality.toUpperCase()} · ${d.loadedParts}/${d.map.parts} osaa · ${d.batchCount} piirtoerää · ${d.loadedChunkCount} lohkoa`;

  if (new URLSearchParams(window.location.search).get("diagnostics") === "1") {
    window.AstralSenaatintoriWorldDiag = () => ({
      backend: core?.backend,
      engine: core?.diagnostics?.(),
      world: adapter?.diagnostics?.(),
      camera: runtime?.camera ? {
        radius: runtime.camera.radius,
        alpha: runtime.camera.alpha,
        beta: runtime.camera.beta,
        checkCollisions: runtime.camera.checkCollisions,
        target: runtime.camera.target ? [runtime.camera.target.x, runtime.camera.target.y, runtime.camera.target.z] : null,
        position: [runtime.camera.position.x, runtime.camera.position.y, runtime.camera.position.z],
      } : null,
    });
  }

  detachLifecycle = attachAstralBrowserLifecycle(core);
  if (!document.hidden) core.start();
} catch (error) {
  console.error(error);
  detachLifecycle?.();
  core?.dispose();
  shadowGenerator?.dispose();
  governor?.dispose();
  runtime?.dispose();
  errorBox.textContent = `Senaatintorin maailmankatselu ei käynnistynyt: ${error.message || error}`;
  status.textContent = "Tarkista selaimen WebGPU/WebGL2-tuki ja kokeile tarvittaessa ?backend=webgl2.";
}
