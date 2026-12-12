import assert from "node:assert/strict";
import test from "node:test";
import {
  attachAstralBrowserLifecycle,
  createAstralGraphicsCore,
} from "./AstralGraphicsCore.mjs";

function fakeEngine() {
  return {
    webGLVersion: 2,
    callback: null,
    frames: 0,
    stopped: 0,
    resized: 0,
    disposed: false,
    runRenderLoop(fn) { this.callback = fn; },
    stopRenderLoop() { this.callback = null; this.stopped += 1; },
    getDeltaTime() { return 16; },
    getFps() { return 60; },
    resize() { this.resized += 1; },
    dispose() { this.disposed = true; },
    tick() { this.callback?.(); },
  };
}

function eventTarget() {
  const listeners = new Map();
  return {
    hidden: false,
    addEventListener(name, fn) {
      if (!listeners.has(name)) listeners.set(name, new Set());
      listeners.get(name).add(fn);
    },
    removeEventListener(name, fn) { listeners.get(name)?.delete(fn); },
    dispatch(name, event = {}) {
      for (const fn of [...(listeners.get(name) || [])]) fn(event);
    },
    count(name) { return listeners.get(name)?.size || 0; },
  };
}

test("one core owns the engine, scenes, module updates and teardown", async () => {
  const engine = fakeEngine();
  const scenes = [];
  class Scene {
    constructor(owner) { this.owner = owner; this.renders = 0; this.disposed = false; scenes.push(this); }
    render() { this.renders += 1; }
    dispose() { this.disposed = true; }
  }
  const babylon = { Scene };
  const errors = [];
  const frames = [];
  const core = await createAstralGraphicsCore({
    canvas: {}, babylon,
    engineFactory: async () => ({ engine, backend: "webgl2", fallbackReason: "test fallback" }),
    onError: (error, meta) => errors.push({ error, meta }),
    onFrame: frame => frames.push(frame),
  });
  const scene = core.createScene({ id: "shared-world" });
  let updates = 0, unmounts = 0;
  const handle = await core.mount({
    id: "senatintori-dragon",
    update() { updates += 1; },
    unmount() { unmounts += 1; },
  });
  assert.equal(core.start(), true);
  engine.tick();
  assert.equal(scene.renders, 1);
  assert.equal(updates, 1);
  assert.equal(frames[0].backend, "webgl2");
  assert.equal(core.diagnostics().moduleCount, 1);
  assert.equal(core.resize(), true);
  assert.equal(engine.resized, 1);
  handle.unmount();
  handle.unmount();
  assert.equal(unmounts, 1);
  core.dispose();
  assert.equal(scene.disposed, true);
  assert.equal(engine.disposed, true);
  assert.equal(errors.length, 0);
  assert.equal(core.diagnostics().disposed, true);
});

test("rejects duplicate scenes/modules and missing shared scene", async () => {
  const engine = fakeEngine();
  class Scene { render() {} dispose() {} }
  const core = await createAstralGraphicsCore({
    canvas: {}, babylon: { Scene },
    engineFactory: async () => ({ engine, backend: "webgpu", fallbackReason: null }),
  });
  assert.throws(() => core.createScene({}), /id/);
  core.createScene({ id: "same" });
  assert.throws(() => core.createScene({ id: "same" }), /already exists/);
  await assert.rejects(core.mount({ id: "orphan" }, { sceneId: "missing" }), /shared scene/);
  const adapter = { id: "one" };
  await core.mount(adapter);
  await assert.rejects(core.mount(adapter), /already mounted/);
  core.dispose();
});

test("browser lifecycle preserves BFCache resources and disposes real exits", async () => {
  const engine = fakeEngine();
  class Scene { render() {} dispose() { this.disposed = true; } }
  const core = await createAstralGraphicsCore({
    canvas: {}, babylon: { Scene },
    engineFactory: async () => ({ engine, backend: "webgl2", fallbackReason: null }),
  });
  core.createScene({ id: "lifecycle" });
  const doc = eventTarget();
  const win = eventTarget();
  const detach = attachAstralBrowserLifecycle(core, { documentTarget: doc, windowTarget: win });
  core.start();
  win.dispatch("resize");
  assert.equal(engine.resized, 1);
  win.dispatch("pagehide", { persisted: true });
  assert.equal(core.diagnostics().disposed, false);
  win.dispatch("pageshow", { persisted: true });
  assert.equal(core.diagnostics().running, true);
  doc.hidden = true;
  doc.dispatch("visibilitychange");
  assert.equal(core.diagnostics().running, false);
  doc.hidden = false;
  doc.dispatch("visibilitychange");
  assert.equal(core.diagnostics().running, true);
  win.dispatch("pagehide", { persisted: false });
  assert.equal(core.diagnostics().disposed, true);
  assert.equal(engine.disposed, true);
  assert.equal(win.count("resize"), 0);
  detach();
});

test("optional performance instrumentation reports real scene counters and disposes", async () => {
  const engine = fakeEngine();
  let instrumentationDisposed = 0;
  class Scene {
    constructor() { this.meshes = [{}, {}]; this.renders = 0; }
    render() { this.renders += 1; }
    dispose() {}
    getActiveMeshes() { return { length: 1 }; }
    getTotalVertices() { return 123; }
  }
  class SceneInstrumentation {
    constructor() {
      this.drawCallsCounter = { current: 7 };
      this.frameTimeCounter = { lastSecAverage: 18.5 };
      this.renderTimeCounter = { lastSecAverage: 12.25 };
      this.activeMeshesEvaluationTimeCounter = { lastSecAverage: 1.5 };
    }
    set captureFrameTime(value) { this.frameCapture = value; }
    set captureRenderTime(value) { this.renderCapture = value; }
    set captureActiveMeshesEvaluationTime(value) { this.meshCapture = value; }
    dispose() { instrumentationDisposed += 1; }
  }
  const frames = [];
  const core = await createAstralGraphicsCore({
    canvas: {}, babylon: { Scene, SceneInstrumentation }, capturePerformance: true,
    engineFactory: async () => ({ engine, backend: "webgl2", fallbackReason: null }),
    onFrame: frame => frames.push(frame),
  });
  core.createScene({ id: "measured" });
  core.start();
  engine.tick();
  assert.deepEqual(frames[0].performance, {
    drawCalls: 7,
    activeMeshes: 1,
    totalMeshes: 2,
    totalVertices: 123,
    frameTimeMs: 18.5,
    renderTimeMs: 12.25,
    activeMeshesEvaluationTimeMs: 1.5,
  });
  assert.equal(core.diagnostics().capturePerformance, true);
  core.dispose();
  assert.equal(instrumentationDisposed, 1);
});

