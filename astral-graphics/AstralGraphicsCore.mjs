import { createAstralEngine } from "./EngineFactory.mjs";

export async function createAstralGraphicsCore({
  canvas,
  babylon,
  preferWebGPU = true,
  engineOptions,
  engineFactory = createAstralEngine,
  onError = () => {},
  onFrame = () => {},
  capturePerformance = false,
} = {}) {
  const selected = await engineFactory({ canvas, babylon, preferWebGPU, engineOptions });
  const { engine, backend, fallbackReason } = selected;
  if (!engine || !babylon?.Scene) throw new TypeError("Astral core requires an engine and Babylon.Scene.");

  const scenes = new Map();
  const modules = new Map();
  const sceneInstrumentation = new Map();
  let running = false;
  let disposed = false;
  let elapsedSeconds = 0;
  let frameCount = 0;

  function report(error, phase) {
    try { onError(error, { phase, backend }); } catch { /* diagnostics must not break teardown */ }
  }

  function createScene({ id, clearColor } = {}) {
    if (disposed) throw new Error("Astral core is disposed.");
    if (typeof id !== "string" || !id.trim()) throw new TypeError("Scene id is required.");
    if (scenes.has(id)) throw new Error(`Astral scene already exists: ${id}`);
    const scene = new babylon.Scene(engine);
    if (clearColor) scene.clearColor = clearColor;
    scenes.set(id, scene);
    if (capturePerformance && babylon.SceneInstrumentation) {
      try {
        const instrumentation = new babylon.SceneInstrumentation(scene);
        instrumentation.captureFrameTime = true;
        instrumentation.captureRenderTime = true;
        instrumentation.captureActiveMeshesEvaluationTime = true;
        sceneInstrumentation.set(scene, instrumentation);
      } catch (error) {
        report(error, `instrumentation:${id}`);
      }
    }
    return scene;
  }

  async function mount(adapter, { sceneId } = {}) {
    if (disposed) throw new Error("Astral core is disposed.");
    if (!adapter || typeof adapter.id !== "string" || !adapter.id.trim()) {
      throw new TypeError("Astral module adapter needs a stable id.");
    }
    if (modules.has(adapter.id)) throw new Error(`Astral module already mounted: ${adapter.id}`);
    const scene = scenes.get(sceneId) || (sceneId ? null : scenes.values().next().value);
    if (!scene) throw new Error("Astral module needs an existing shared scene.");
    const entry = { adapter, scene, mounted: false, unmounted: false };
    modules.set(adapter.id, entry);
    try {
      await adapter.mount?.({ scene, babylon, engine, core: api });
      entry.mounted = true;
    } catch (error) {
      modules.delete(adapter.id);
      report(error, `mount:${adapter.id}`);
      throw error;
    }
    return Object.freeze({
      id: adapter.id,
      unmount() {
        if (entry.unmounted) return;
        entry.unmounted = true;
        modules.delete(adapter.id);
        try { adapter.unmount?.({ scene, babylon, engine, core: api }); }
        catch (error) { report(error, `unmount:${adapter.id}`); }
      },
    });
  }

  function renderFrame() {
    if (!running || disposed) return;
    const raw = Number(engine.getDeltaTime?.()) || 0;
    const deltaSeconds = Math.max(0, Math.min(raw, 100)) / 1000;
    elapsedSeconds += deltaSeconds;
    frameCount += 1;
    try {
      for (const [id, entry] of modules) {
        entry.adapter.update?.({
          deltaSeconds,
          elapsedSeconds,
          scene: entry.scene,
          babylon,
          engine,
          core: api,
        });
      }
      for (const scene of scenes.values()) scene.render();
      const fps = Number(engine.getFps?.()) || 0;
      let drawCalls = 0;
      let activeMeshes = 0;
      let totalMeshes = 0;
      let totalVertices = 0;
      let frameTimeMs = 0;
      let renderTimeMs = 0;
      let activeMeshesEvaluationTimeMs = 0;
      if (capturePerformance) {
        for (const scene of scenes.values()) {
          const instrumentation = sceneInstrumentation.get(scene);
          drawCalls += Number(instrumentation?.drawCallsCounter?.current) || 0;
          activeMeshes += Number(scene.getActiveMeshes?.()?.length) || 0;
          totalMeshes += Number(scene.meshes?.length) || 0;
          totalVertices += Number(scene.getTotalVertices?.()) || 0;
          frameTimeMs += Number(instrumentation?.frameTimeCounter?.lastSecAverage) || 0;
          renderTimeMs += Number(instrumentation?.renderTimeCounter?.lastSecAverage) || 0;
          activeMeshesEvaluationTimeMs += Number(instrumentation?.activeMeshesEvaluationTimeCounter?.lastSecAverage) || 0;
        }
      }
      onFrame({
        backend,
        deltaSeconds,
        elapsedSeconds,
        frameCount,
        fps,
        performance: capturePerformance ? Object.freeze({
          drawCalls,
          activeMeshes,
          totalMeshes,
          totalVertices,
          frameTimeMs,
          renderTimeMs,
          activeMeshesEvaluationTimeMs,
        }) : null,
      });
    } catch (error) {
      stop();
      report(error, "render");
    }
  }

  function start() {
    if (disposed || running) return false;
    running = true;
    engine.runRenderLoop(renderFrame);
    return true;
  }

  function stop() {
    if (!running) return false;
    running = false;
    engine.stopRenderLoop();
    return true;
  }

  function resize() {
    if (disposed) return false;
    engine.resize();
    return true;
  }

  function dispose() {
    if (disposed) return;
    stop();
    disposed = true;
    for (const [id, entry] of [...modules]) {
      modules.delete(id);
      if (entry.unmounted) continue;
      entry.unmounted = true;
      try { entry.adapter.unmount?.({ scene: entry.scene, babylon, engine, core: api }); }
      catch (error) { report(error, `unmount:${id}`); }
    }
    for (const scene of scenes.values()) {
      try { sceneInstrumentation.get(scene)?.dispose?.(); } catch (error) { report(error, "instrumentation-dispose"); }
      try { scene.dispose(); } catch (error) { report(error, "scene-dispose"); }
    }
    sceneInstrumentation.clear();
    scenes.clear();
    try { engine.dispose(); } catch (error) { report(error, "engine-dispose"); }
  }

  const api = Object.freeze({
    engine,
    backend,
    fallbackReason,
    createScene,
    mount,
    start,
    stop,
    resize,
    dispose,
    diagnostics: () => Object.freeze({
      backend,
      fallbackReason,
      sceneCount: scenes.size,
      moduleCount: modules.size,
      running,
      disposed,
      frameCount,
      elapsedSeconds,
      capturePerformance: Boolean(capturePerformance),
    }),
  });
  return api;
}

export function attachAstralBrowserLifecycle(core, {
  documentTarget = globalThis.document,
  windowTarget = globalThis.window,
} = {}) {
  if (!core || !documentTarget?.addEventListener || !windowTarget?.addEventListener) {
    throw new TypeError("Astral browser lifecycle needs document and window event targets.");
  }
  let detached = false;
  const onVisibility = () => documentTarget.hidden ? core.stop() : core.start();
  const onResize = () => core.resize();
  const onPageHide = event => {
    core.stop();
    if (!event?.persisted) {
      detach();
      core.dispose();
    }
  };
  const onPageShow = event => {
    if (event?.persisted) core.start();
  };
  function detach() {
    if (detached) return;
    detached = true;
    documentTarget.removeEventListener?.("visibilitychange", onVisibility);
    windowTarget.removeEventListener?.("resize", onResize);
    windowTarget.removeEventListener?.("pagehide", onPageHide);
    windowTarget.removeEventListener?.("pageshow", onPageShow);
  }
  documentTarget.addEventListener("visibilitychange", onVisibility);
  windowTarget.addEventListener("resize", onResize, { passive: true });
  windowTarget.addEventListener("pagehide", onPageHide);
  windowTarget.addEventListener("pageshow", onPageShow);
  return detach;
}
