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
  const selected = await createAstralEngine({ canvas, babylon: Babylon });
  engine = selected.engine;
  runtime = createChaseGraphicsScene(Babylon, engine, canvas);
  status.textContent = `Grafiikkareitti: ${selected.backend.toUpperCase()} · Babylon.js ${Babylon.Engine.Version || "9.39.0"}${selected.fallbackReason ? ` · WebGPU-varasyy: ${selected.fallbackReason}` : ""}`;

  const start = () => {
    if (rendering || document.hidden) return;
    rendering = true;
    engine.runRenderLoop(() => {
      runtime.scene.render();
      const fps = Math.round(engine.getFps());
      status.textContent = `Grafiikkareitti: ${selected.backend.toUpperCase()} · ${fps} FPS · kosketuskamera käytössä`;
    });
  };
  const stop = () => {
    if (!rendering) return;
    engine.stopRenderLoop();
    rendering = false;
  };

  document.addEventListener("visibilitychange", () => document.hidden ? stop() : start());
  window.addEventListener("resize", () => engine.resize(), { passive: true });
  window.addEventListener("pagehide", () => {
    stop();
    runtime?.dispose();
    engine?.dispose();
  }, { once: true });
  start();
} catch (error) {
  console.error(error);
  errorBox.textContent = `Grafiikkamoottorin käynnistys epäonnistui: ${error.message || error}`;
  status.textContent = "Koe ei käynnistynyt. Tarkista selaimen WebGPU/WebGL2-tuki ja konsoli.";
}
