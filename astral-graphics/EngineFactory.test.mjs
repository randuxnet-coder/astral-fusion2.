import test from "node:test";
import assert from "node:assert/strict";
import { createAstralEngine } from "./EngineFactory.mjs";

function fakeBabylon({ supported = true, webgpuFails = false, webglFails = false, webglVersion = 2 } = {}) {
  const calls = [];
  class WebGPUEngine {
    static IsSupportedAsync = Promise.resolve(supported);
    constructor(canvas, options) { calls.push(["webgpu-create", canvas, options]); }
    async initAsync() {
      calls.push(["webgpu-init"]);
      if (webgpuFails) throw new Error("webgpu-init-failed");
    }
    dispose() { calls.push(["webgpu-dispose"]); }
  }
  class Engine {
    constructor(canvas, antialias, options) {
      calls.push(["webgl2-create", canvas, antialias, options]);
      this.webGLVersion = webglVersion;
      if (webglFails) throw new Error("webgl2-create-failed");
    }
    dispose() { calls.push(["webgl2-dispose"]); }
  }
  return { babylon: { WebGPUEngine, Engine }, calls };
}

test("prefers WebGPU when supported and initialized", async () => {
  const canvas = {};
  const { babylon, calls } = fakeBabylon();
  const result = await createAstralEngine({ canvas, babylon });
  assert.equal(result.backend, "webgpu");
  assert.deepEqual(calls.map(x => x[0]), ["webgpu-create", "webgpu-init"]);
});

test("falls back to a fresh WebGL2 engine when WebGPU is unsupported", async () => {
  const canvas = {};
  const { babylon, calls } = fakeBabylon({ supported: false });
  const result = await createAstralEngine({ canvas, babylon });
  assert.equal(result.backend, "webgl2");
  assert.match(result.fallbackReason, /WebGPU/);
  assert.deepEqual(calls.map(x => x[0]), ["webgl2-create"]);
});

test("supports an explicit WebGL2-only diagnostic run", async () => {
  const canvas = {};
  const { babylon, calls } = fakeBabylon({ supported: true });
  const result = await createAstralEngine({ canvas, babylon, preferWebGPU: false });
  assert.equal(result.backend, "webgl2");
  assert.match(result.fallbackReason, /ohitettiin asetuksella/);
  assert.deepEqual(calls.map(x => x[0]), ["webgl2-create"]);
});

test("falls back when WebGPU initialization fails", async () => {
  const canvas = {};
  const { babylon, calls } = fakeBabylon({ webgpuFails: true });
  const result = await createAstralEngine({ canvas, babylon });
  assert.equal(result.backend, "webgl2");
  assert.match(result.fallbackReason, /webgpu-init-failed/);
  assert.deepEqual(calls.map(x => x[0]), ["webgpu-create", "webgpu-init", "webgpu-dispose", "webgl2-create"]);
});

test("rejects a WebGL1 fallback instead of misreporting it as WebGL2", async () => {
  const { babylon, calls } = fakeBabylon({ supported: false, webglVersion: 1 });
  await assert.rejects(
    createAstralEngine({ canvas: {}, babylon }),
    /WebGL1-tilassa/,
  );
  assert.deepEqual(calls.map(x => x[0]), ["webgl2-create", "webgl2-dispose"]);
});

test("reports failure when both backends fail", async () => {
  const { babylon } = fakeBabylon({ webgpuFails: true, webglFails: true });
  await assert.rejects(
    createAstralEngine({ canvas: {}, babylon }),
    /WebGPU: webgpu-init-failed.*WebGL2: webgl2-create-failed/,
  );
});

test("rejects a missing canvas or incomplete Babylon namespace", async () => {
  await assert.rejects(createAstralEngine({ babylon: {} }), /canvas-elementin/);
  await assert.rejects(createAstralEngine({ canvas: {}, babylon: {} }), /WebGPUEngine/);
});
