import { Babylon } from "./BabylonRuntime.mjs";
import { createAstralEngine } from "./EngineFactory.mjs";
import { createChaseGraphicsScene } from "./ChaseGraphicsScene.mjs";

const canvas = document.querySelector("#renderCanvas");
const status = document.querySelector("#status");
const errorBox = document.querySelector("#error");

if (!canvas || !status || !errorBox) {
  throw new Error("Astral Graphics Engine -koesivun HTML-rakenne puuttuu.");
}

let engine;
let runtime;
let rendering = false;

try {
  const requestedBackend = new URLSearchParams(window.location.search).get("backend");
  const preferWebGPU = requestedBackend !== "webgl2";
  const selected = await createAstralEngine({ canvas, babylon: Babylon, preferWebGPU });
  engine = selected.engine;
  runtime = createChaseGraphicsScene(Babylon, engine, canvas);
  const backendDetails = `Grafiikkareitti: ${selected.backend.toUpperCase()}${selected.fallbackReason ? ` · WebGPU-varasyy: ${selected.fallbackReason}` : ""}`;
  status.textContent = `${backendDetails} · Babylon.js ${Babylon.Engine.Version || "9.39.0"}`;
  let frameCount = 0;

  const start = () => {
    if (rendering || document.hidden) return;
    rendering = true;
    engine.runRenderLoop(() => {
      runtime.scene.render();
      frameCount += 1;
      if (frameCount % 30 === 0) {
        const fps = Math.round(engine.getFps());
        status.textContent = `${backendDetails} · ${fps} FPS · kosketuskamera käytössä`;
      }
    });
  };
  const stop = () => {
    if (!rendering) return;
    engine.stopRenderLoop();
    rendering = false;
  };

  document.addEventListener("visibilitychange", () => document.hidden ? stop() : start());
  window.addEventListener("resize", () => engine.resize(), { passive: true });
  window.addEventListener("pagehide", (event) => {
    stop();
    // A page entering the back/forward cache may be shown again. Keep its
    // GPU resources alive in that case; dispose only on a real page exit.
    if (!event.persisted) {
      runtime?.dispose();
      engine?.dispose();
      runtime = null;
      engine = null;
    }
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted && engine && runtime) start();
  });
  start();
} catch (error) {
  console.error(error);
  errorBox.textContent = `Grafiikkamoottorin käynnistys epäonnistui: ${error.message || error}`;
  status.textContent = "Koe ei käynnistynyt. Tarkista selaimen WebGPU/WebGL2-tuki ja konsoli.";
}
