import test from "node:test";
import assert from "node:assert/strict";
import { createSharedAnimationDriver, publishSharedAnimationFrame, SHARED_ANIMATION_FRAME_SCHEMA } from "./shared-character-animation-bridge.mjs";

const packet = () => ({
  schema: "astral.character.shared.v1",
  characterId: "astral-kettu",
  modelId: "astral-fox-01",
  version: 3,
  meshParts: [{ id: "body", vertices: [[0, 0, 0], [1, 0, 0], [0, 1, 0]], triangles: [[0, 1, 2]] }],
  animationClips: [{ id: "fox-idle" }]
});
const runtime = {
  evaluateSharedCharacterAnimation(model, clipId, tick) {
    return {
      pose: { clipId, tick, joints: { root: { translation: [0, 0, 0], rotation: [0, 0, 0, 1] } } },
      skinMatrices: new Map([["root", [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]]]),
      meshParts: model.meshParts.map(part => ({ ...part, vertices: part.vertices.map(point => point.slice()), normals: [[0, 0, 1], [0, 0, 1], [0, 0, 1]] }))
    };
  }
};

test("shared animation driver registers validated model and publishes renderer-neutral frame", () => {
  const driver = createSharedAnimationDriver(runtime);
  assert.equal(driver.register(packet(), () => ({ ok: true })).ok, true);
  const result = driver.update({ characterId: "astral-kettu", clipId: "fox-idle", tick: 12, nowMs: 100, root: { position: [1, 2, 3] } });
  assert.equal(result.ok, true);
  assert.equal(result.frame.schema, SHARED_ANIMATION_FRAME_SCHEMA);
  assert.equal(result.frame.meshParts[0].vertices.length, 3);
  assert.deepEqual(result.frame.root.position, [1, 2, 3]);
  assert.equal(driver.getFrame("astral-kettu"), result.frame);
});

test("shared animation driver throttles evaluation to its configured rate", () => {
  let calls = 0;
  const counted = { evaluateSharedCharacterAnimation: (...args) => { calls++; return runtime.evaluateSharedCharacterAnimation(...args); } };
  const driver = createSharedAnimationDriver(counted, { maxHz: 30 });
  driver.register(packet());
  driver.update({ characterId: "astral-kettu", clipId: "fox-idle", tick: 0, nowMs: 0 });
  const skipped = driver.update({ characterId: "astral-kettu", clipId: "fox-idle", tick: 1, nowMs: 10 });
  assert.equal(skipped.skipped, true);
  driver.update({ characterId: "astral-kettu", clipId: "fox-idle", tick: 2, nowMs: 34 });
  assert.equal(calls, 2);
});

test("shared animation driver fails closed for invalid root transforms and unknown characters", () => {
  const driver = createSharedAnimationDriver(runtime);
  driver.register(packet());
  assert.equal(driver.update({ characterId: "missing", clipId: "fox-idle", tick: 0, nowMs: 0 }).reason, "character-not-registered");
  assert.equal(driver.update({ characterId: "astral-kettu", clipId: "fox-idle", tick: 0, nowMs: 0, root: { scale: [0, 1, 1] } }).ok, false);
});

test("shared frame publisher forwards only to a same-origin original renderer iframe", () => {
  const prior = globalThis.CustomEvent;
  globalThis.CustomEvent = class CustomEvent {
    constructor(type, init) { this.type = type; this.detail = init?.detail; }
  };
  try {
    let received = null, eventReceived = null;
    const iframe = { contentWindow: {
      location: { origin: "https://astral.test" },
      AstralSharedAnimationSceneV1: { setFrame(frame) { received = frame; return { ok: true, parts: 1 }; } }
    } };
    const target = {
      location: { origin: "https://astral.test" },
      document: { querySelector: selector => selector === "iframe[data-astral-reactor-renderer]" ? iframe : null },
      dispatchEvent(event) { eventReceived = event; }
    };
    const frame = { schema: SHARED_ANIMATION_FRAME_SCHEMA, characterId: "astral-pupu", clipId: "PUPU-ANIM-01" };
    const result = publishSharedAnimationFrame(target, frame);
    assert.equal(result.rendererConnected, true);
    assert.equal(result.rendererResult.ok, true);
    assert.equal(received, frame);
    assert.equal(eventReceived.detail, frame);
    iframe.contentWindow.location.origin = "https://other.example";
    const blocked = publishSharedAnimationFrame(target, frame);
    assert.equal(blocked.rendererConnected, false);
  } finally {
    if (prior === undefined) delete globalThis.CustomEvent;
    else globalThis.CustomEvent = prior;
  }
});
