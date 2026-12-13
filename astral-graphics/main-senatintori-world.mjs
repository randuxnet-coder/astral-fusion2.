import { Babylon } from "./BabylonRuntime.mjs";
import { createAstralGraphicsCore, attachAstralBrowserLifecycle } from "./AstralGraphicsCore.mjs";
import { createSenaatintoriGraphicsScene } from "./SenaatintoriGraphicsScene.mjs";
import { createSenaatintoriWorldAdapter } from "./SenaatintoriWorldAdapter.mjs";
import { runSenaatintoriTexturePixelProbe } from "./SenaatintoriTexturePixelProbe.mjs";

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
let shadowGenerator = null;
let adapter = null;
const frameSamples = [];
let sceneInstrumentation = null;
let engineInstrumentation = null;
const searchParams = new URLSearchParams(window.location.search);
const diagnosticsEnabled = searchParams.get("diagnostics") === "1";
// Diagnostic-only A/B switch. Default keeps the existing antialiased output.
const antialiasEnabled = searchParams.get("antialias") !== "off";
const lightingMode = searchParams.get("lighting") === "off" ? "off" : "on";
const shadowsEnabled = searchParams.get("shadows") !== "off";
const pointLightsEnabled = searchParams.get("pointlights") !== "off";
// Diagnostic-only material A/B switch; default remains the existing PBR path.
const materialModel = searchParams.get("material") === "standard" ? "standard" : "pbr";
const requestedMinZ = Number(searchParams.get("minz"));
const nearPlane = [0.001, 0.01, 0.1, 0.5, 1].includes(requestedMinZ) ? requestedMinZ : 0.1;
const FRAME_WARMUP = 15;
const FRAME_SAMPLE_LIMIT = 180;
const startupStartedAt = performance.now();
let viewerReadyAt = null;
let firstFrameAt = null;

function summarize(values) {
  const sorted = values.filter(Number.isFinite).slice().sort((a, b) => a - b);
  if (!sorted.length) return { average: null, median: null, p95: null, min: null, max: null };
  const at = percentile => sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * percentile) - 1)];
  return {
    average: sorted.reduce((sum, value) => sum + value, 0) / sorted.length,
    median: at(0.5),
    p95: at(0.95),
    min: sorted[0],
    max: sorted[sorted.length - 1],
  };
}

function framePerformance() {
  const read = key => summarize(frameSamples.map(sample => sample[key]));
  return {
    sampleCount: frameSamples.length,
    frameIntervalMs: read("frameIntervalMs"),
    activeMeshesEvaluationMs: read("activeMeshesEvaluationMs"),
    renderTimeMs: read("renderTimeMs"),
    activeMeshes: read("activeMeshes"),
    drawCalls: read("drawCalls"),
    note: "Babylon renderTime is CPU-side scene render duration; it is not a GPU timer.",
  };
}

function resetCamera() {
  if (!runtime?.camera) return;
  runtime.resetCamera();
}

try {
  const requestedBackend = new URLSearchParams(window.location.search).get("backend");
  // WebGPU is currently opt-in until its rendered output is visually checked;
  // WebGL2 is the safe default across phones and desktop browsers.
  const preferWebGPU = requestedBackend === "webgpu";
  // Explicit presentation-boundary switch. This changes rendering quality only;
  // the complete map geometry, parts, chunks and camera freedom remain untouched.
  const requestedQuality = searchParams.get("quality");
  const quality = ["low", "medium", "high"].includes(requestedQuality)
    ? requestedQuality
    : "high";
  let backendLabel = "";

  core = await createAstralGraphicsCore({
    canvas,
    babylon: Babylon,
    preferWebGPU,
    engineOptions: { antialias: antialiasEnabled, adaptToDeviceRatio: true, stencil: true },
    onFrame: ({ fps, frameCount, frameIntervalMs }) => {
      if (diagnosticsEnabled && firstFrameAt === null) firstFrameAt = performance.now();
      if (diagnosticsEnabled && frameCount > FRAME_WARMUP && Number.isFinite(frameIntervalMs) && frameIntervalMs > 0) {
        const activeMeshes = scene.getActiveMeshes?.()?.length ?? null;
        const drawCalls = Number(core?.engine?._drawCalls?.current);
        frameSamples.push({
          frameIntervalMs,
          activeMeshesEvaluationMs: Number(sceneInstrumentation?.activeMeshesEvaluationTimeCounter?.current) || 0,
          renderTimeMs: Number(sceneInstrumentation?.renderTimeCounter?.current) || 0,
          activeMeshes,
          drawCalls: Number.isFinite(drawCalls) ? drawCalls : null,
        });
        if (frameSamples.length > FRAME_SAMPLE_LIMIT) frameSamples.shift();
      }
      if (frameCount % 20 !== 0 || !adapter) return;
      const d = adapter.diagnostics();
      const tier = quality;
      const perf = diagnosticsEnabled ? framePerformance() : null;
      const gpuTimer = core?.engine?.getCaps?.()?.timerQuery;
      const gpuMs = gpuTimer && engineInstrumentation?.gpuFrameTimeCounter
        ? engineInstrumentation.gpuFrameTimeCounter.lastSecAverage * 0.000001
        : null;
      const diagnosticSuffix = diagnosticsEnabled
        ? ` · ruutu ${perf.frameIntervalMs.median?.toFixed(1) ?? "–"} ms · CPU-render ${perf.renderTimeMs.median?.toFixed(1) ?? "–"} ms · GPU ${gpuMs === null || !Number.isFinite(gpuMs) ? "ei saatavilla" : gpuMs.toFixed(1) + " ms"} · draw ${perf.drawCalls.median?.toFixed(0) ?? "–"}`
        : "";
      status.textContent =
        `${backendLabel} · ${Math.round(fps)} FPS · ${tier.toUpperCase()} · ${d.loadedParts}/${d.map.parts} osaa · ${d.batchCount} piirtoerää · ${d.loadedChunkCount} lohkoa · ${d.renderedTriangles.toLocaleString("fi-FI")} kolmiota${diagnosticSuffix}`;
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
  runtime = createSenaatintoriGraphicsScene(Babylon, core.engine, canvas, scene, nearPlane);
  if (diagnosticsEnabled) {
    sceneInstrumentation = new Babylon.SceneInstrumentation(scene);
    sceneInstrumentation.captureActiveMeshesEvaluationTime = true;
    sceneInstrumentation.captureRenderTime = true;
    engineInstrumentation = new Babylon.EngineInstrumentation(core.engine);
    engineInstrumentation.captureGPUFrameTime = true;
  }

  // The inspection camera is free-flight: no radius, beta, collision,
  // map-edge, or camera-position limits are applied here.

  scene.fogColor = new Babylon.Color3(0.65, 0.73, 0.78);
  scene.fogStart = 520;
  scene.fogEnd = 1100;

  if (shadowsEnabled && quality !== "low" && Babylon.ShadowGenerator) {
    shadowGenerator = new Babylon.ShadowGenerator(quality === "high" ? 1024 : 512, runtime.key);
    shadowGenerator.usePercentageCloserFiltering = true;
    shadowGenerator.bias = 0.0005;
    shadowGenerator.normalBias = 0.02;
    scene.shadowsEnabled = true;
  } else {
    scene.shadowsEnabled = false;
  }

  adapter = createSenaatintoriWorldAdapter({
    quality,
    detailedDiagnostics: diagnosticsEnabled,
    shadowGenerator,
    pointLightsEnabled,
    materialModel,
  });

  await core.mount(adapter);
  // The city and its directional key light are static. Render their shadow
  // map once; moving actors will own a separate dynamic-shadow path later.
  const staticShadowMap = shadowGenerator?.getShadowMap?.();
  const renderOnce = Babylon.RenderTargetTexture?.REFRESHRATE_RENDER_ONCE;
  if (staticShadowMap && Number.isFinite(renderOnce)) staticShadowMap.refreshRate = renderOnce;
  if (lightingMode === "off") {
    // Controlled diagnostic: disable every direct scene light and shadow,
    // while keeping all map geometry, materials, textures and self-emissive
    // surface data mounted. This isolates the cost of dynamic illumination.
    for (const light of scene.lights || []) light.setEnabled?.(false);
    scene.shadowsEnabled = false;
  }
  await core.mount({
    id: "senatintori-world-resources",
    unmount() {
      sceneInstrumentation?.dispose();
      sceneInstrumentation = null;
      engineInstrumentation?.dispose();
      engineInstrumentation = null;
      shadowGenerator?.dispose();
      shadowGenerator = null;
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

  if (diagnosticsEnabled) {
    window.AstralSenaatintoriPixelProbe = () =>
      runSenaatintoriTexturePixelProbe(Babylon, core?.engine, scene);
    window.AstralSenaatintoriWorldDiag = () => ({
      backend: core?.backend,
      quality,
      antialias: antialiasEnabled,
      hardwareScalingLevel: core?.engine?.getHardwareScalingLevel?.() ?? null,
      startup: {
        readyMs: viewerReadyAt === null ? null : viewerReadyAt - startupStartedAt,
        firstFrameMs: firstFrameAt === null ? null : firstFrameAt - startupStartedAt,
      },
      engine: core?.diagnostics?.(),
      framePerformance: framePerformance(),
      lighting: {
        mode: lightingMode,
        shadowsRequested: shadowsEnabled,
        pointLightsRequested: pointLightsEnabled,
        sceneLights: (scene.lights || []).map(light => ({ name: light.name, enabled: light.isEnabled?.() ?? null })),
        shadowsEnabled: !!scene.shadowsEnabled,
        shadowMapRefreshRate: shadowGenerator?.getShadowMap?.()?.refreshRate ?? null,
      },
      gpuTimerQuery: (() => {
        const timerQuery = core?.engine?.getCaps?.()?.timerQuery || null;
        return {
          available: !!timerQuery,
          implementation: timerQuery?.constructor?.name || null,
          measurementEnabled: !!engineInstrumentation?.captureGPUFrameTime,
          frameTimeMs: timerQuery && engineInstrumentation?.gpuFrameTimeCounter
            ? {
                lastSecondAverage: engineInstrumentation.gpuFrameTimeCounter.lastSecAverage * 0.000001,
                average: engineInstrumentation.gpuFrameTimeCounter.average * 0.000001,
              }
            : null,
          note: timerQuery
            ? "GPU frame time is reported in milliseconds from Babylon EngineInstrumentation; values are asynchronous and require supported timer-query hardware/browser access."
            : "GPU timer-query extension is unavailable; no GPU timing value is reported.",
        };
      })(),
      world: adapter?.diagnostics?.(),
      camera: runtime?.camera ? {
        type: runtime.camera.getClassName?.() || "UniversalCamera",
        checkCollisions: runtime.camera.checkCollisions,
        applyGravity: runtime.camera.applyGravity,
        position: [runtime.camera.position.x, runtime.camera.position.y, runtime.camera.position.z],
        rotation: [runtime.camera.rotation.x, runtime.camera.rotation.y, runtime.camera.rotation.z],
        viewTarget: (() => { const p=runtime.getViewTarget(100); return [p.x,p.y,p.z]; })(),
        minZ: runtime.camera.minZ,
        maxZ: runtime.camera.maxZ,
      } : null,
    });
  }

  viewerReadyAt = performance.now();
  detachLifecycle = attachAstralBrowserLifecycle(core);
  if (!document.hidden) core.start();
} catch (error) {
  console.error(error);
  detachLifecycle?.();
  core?.dispose();
  sceneInstrumentation?.dispose();
  sceneInstrumentation = null;
  engineInstrumentation?.dispose();
  engineInstrumentation = null;
  shadowGenerator?.dispose();
  runtime?.dispose();
  errorBox.textContent = `Senaatintorin maailmankatselu ei käynnistynyt: ${error.message || error}`;
  status.textContent = "Tarkista selaimen WebGPU/WebGL2-tuki ja kokeile tarvittaessa ?backend=webgl2.";
}
