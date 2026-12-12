/**
 * Astral Graphics Engine — Babylon engine selection boundary.
 *
 * Babylon namespace is injected by the module entrypoint so this file can be
 * tested without loading GPU code. WebGPU is attempted first; WebGL2 is a
 * fresh-engine fallback, never an in-place backend switch.
 */
export async function createAstralEngine({
  canvas,
  babylon,
  preferWebGPU = true,
  engineOptions = { antialias: true, adaptToDeviceRatio: true },
} = {}) {
  if (!canvas) throw new TypeError("Astral Graphics Engine tarvitsee canvas-elementin.");
  if (!babylon?.Engine || !babylon?.WebGPUEngine) {
    throw new TypeError("Babylon.js Engine ja WebGPUEngine pitää antaa.");
  }

  let webgpuError = null;
  if (preferWebGPU) {
    try {
      const supported = await babylon.WebGPUEngine.IsSupportedAsync;
      if (supported) {
        const engine = new babylon.WebGPUEngine(canvas, engineOptions);
        await engine.initAsync();
        return Object.freeze({
          engine,
          backend: "webgpu",
          fallbackReason: null,
        });
      }
      webgpuError = new Error("WebGPU ei ole tuetussa selaimessa käytettävissä.");
    } catch (error) {
      webgpuError = error;
    }
  }

  try {
    const engine = new babylon.Engine(canvas, true, { ...engineOptions, disableWebGL2Support: false });
    if (!engine) throw new Error("Babylon WebGL2 -moottorin luonti epäonnistui.");
    if (engine.webGLVersion !== 2) {
      engine.dispose?.();
      throw new Error("Babylon käynnistyi WebGL1-tilassa; Astral vaatii WebGL2-varareitin.");
    }
    return Object.freeze({
      engine,
      backend: "webgl2",
      fallbackReason: webgpuError ? String(webgpuError.message || webgpuError) : "WebGPU ohitettiin asetuksella.",
    });
  } catch (webglError) {
    const details = [
      webgpuError ? `WebGPU: ${webgpuError.message || webgpuError}` : null,
      `WebGL2: ${webglError.message || webglError}`,
    ].filter(Boolean).join(" | ");
    throw new Error(`Astral Graphics Engine ei käynnistynyt. ${details}`, { cause: webglError });
  }
}
