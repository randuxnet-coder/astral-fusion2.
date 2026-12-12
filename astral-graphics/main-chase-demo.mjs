import { Babylon } from "./BabylonRuntime.mjs";
import {
  attachAstralBrowserLifecycle,
  createAstralGraphicsCore,
} from "./AstralGraphicsCore.mjs";
import { createChaseGraphicsScene } from "./ChaseGraphicsScene.mjs";

const canvas = document.querySelector("#renderCanvas");
const status = document.querySelector("#status");
const errorBox = document.querySelector("#error");

if (!canvas || !status || !errorBox) {
  throw new Error("Astral Graphics Engine -koesivun HTML-rakenne puuttuu.");
}

let core = null;
let runtime = null;
let detachLifecycle = null;

try {
  const requestedBackend = new URLSearchParams(window.location.search).get("backend");
  const preferWebGPU = requestedBackend !== "webgl2";
  const diagnosticsEnabled = new URLSearchParams(window.location.search).get("diagnostics") === "1";
  let backendDetails = "";
  core = await createAstralGraphicsCore({
    canvas,
    babylon: Babylon,
    preferWebGPU,
    capturePerformance: diagnosticsEnabled,
    onFrame: ({ fps, frameCount, performance: metrics }) => {
      if (frameCount % 30 === 0) {
        const measured = metrics ? ` · ${metrics.drawCalls} piirtokutsua · ${metrics.activeMeshes}/${metrics.totalMeshes} aktiivista mesh:iä · ${metrics.frameTimeMs.toFixed(1)} ms/kehys · ${metrics.totalVertices} kärkeä` : "";
        status.textContent = `${backendDetails} · ${Math.round(fps)} FPS${measured} · kosketuskamera käytössä`;
      }
    },
    onError: (error, meta) => {
      console.error("Astral Graphics Core", meta.phase, error);
      errorBox.textContent = `Grafiikkamoottorin toiminta keskeytyi: ${error.message || error}`;
    },
  });
  const scene = core.createScene({
    id: "chase-graphics-test",
    clearColor: new Babylon.Color4(0.035, 0.055, 0.09, 1),
  });
  runtime = createChaseGraphicsScene(Babylon, core.engine, canvas, scene);
  await core.mount({
    id: "chase-test-scene",
    unmount() { runtime?.dispose(); },
  });
  backendDetails = `Grafiikkareitti: ${core.backend.toUpperCase()}${core.fallbackReason ? ` · WebGPU-varasyy: ${core.fallbackReason}` : ""}`;
  status.textContent = `${backendDetails} · Babylon.js ${Babylon.Engine.Version || "9.39.0"}`;
  detachLifecycle = attachAstralBrowserLifecycle(core);
  if (!document.hidden) core.start();
} catch (error) {
  console.error(error);
  detachLifecycle?.();
  core?.dispose();
  errorBox.textContent = `Grafiikkamoottorin käynnistys epäonnistui: ${error.message || error}`;
  status.textContent = "Koe ei käynnistynyt. Tarkista selaimen WebGPU/WebGL2-tuki ja konsoli.";
}
