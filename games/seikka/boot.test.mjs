import test from "node:test";
import assert from "node:assert/strict";
import { isSeikkaPreviewRequested, launchSeikkaPreview } from "./boot.mjs";

function harness({ active = false, webglReady = true, geometryOk = true } = {}) {
  const calls = [];
  const nodes = {
    "board-3d-toggle": { click() { calls.push("activate"); } },
    "astral-3d-canvas": { setAttribute(name, value) { calls.push(["canvas", name, value]); } }
  };
  const editor = {
    addParts() { return true; },
    removePartsBySourceIds() { return true; },
    invalidate() { calls.push("invalidate"); }
  };
  const board = { getStatus: () => ({ active: active || calls.includes("activate"), webglReady }) };
  const documentRef = {
    body: {},
    getElementById: id => nodes[id] || null
  };
  const windowRef = { Astral3MFEditorD12: editor, AstralBoard3D: board };
  const geometryInstaller = (gotEditor, options) => {
    calls.push(["geometry", gotEditor === editor, options.scope]);
    return geometryOk ? { ok: true, added: 100 } : { ok: false, reason: "geometry-budget" };
  };
  const watermarkInstaller = ({ documentRef: doc, target }) => calls.push(["watermark", doc === documentRef, target === documentRef.body]);
  // SEIKKA-P0 (issue #69): boot reports startup success truthfully, so a
  // harness that omits flightInstaller runs the real installer, which
  // fails in this stub DOM and correctly yields ok:false. These tests
  // cover geometry/world startup, so model the real installer's success
  // contract explicitly; the failed-flight ok:false path is covered by
  // seikka-p0.test.mjs with the real installer.
  const flightInstaller = ({ windowRef: win, documentRef: doc }) => {
    calls.push(["flight", win === windowRef, doc === documentRef]);
    return { ok: true, actorId: "dragon:test", mode: "shared-xyz-dragon" };
  };
  return { calls, documentRef, windowRef, geometryInstaller, watermarkInstaller, flightInstaller };
}

test("Seikka opens the existing 3D runtime and installs Taivas geometry", () => {
  const h = harness();
  const result = launchSeikkaPreview(h);
  assert.equal(result.ok, true);
  assert.equal(result.world, "Avoin aloitusalue");
  assert.deepEqual(result.entryGates, ["Taivas", "Helvetti"]);
  assert.equal(result.firstRealm, "Taivas");
  assert.equal(result.renderer, "shared-Astral-WebGL");
  assert.ok(h.calls.includes("activate"));
  assert.ok(h.calls.includes("invalidate"));
  assert.ok(h.calls.some(call => Array.isArray(call) && call[0] === "geometry" && call[2] === "preview"));
  assert.ok(h.calls.some(call => Array.isArray(call) && call[0] === "watermark"));
});

test("Seikka fails closed when the shared 3D runtime is unavailable", () => {
  const h = harness();
  h.windowRef.Astral3MFEditorD12 = null;
  assert.deepEqual(launchSeikkaPreview(h), { ok: false, reason: "shared-3d-runtime-unavailable" });
});

test("Seikka does not report success when WebGL is unavailable", () => {
  const h = harness({ webglReady: false });
  assert.deepEqual(launchSeikkaPreview(h), { ok: false, reason: "shared-webgl-runtime-not-ready" });
});

test("Seikka does not install a partial field when geometry is rejected", () => {
  const h = harness({ geometryOk: false });
  assert.deepEqual(launchSeikkaPreview(h), { ok: false, reason: "geometry-budget" });
  assert.ok(!h.calls.includes("invalidate"));
});

test("the agreed seikkailu01 route flag and the legacy alias both enable Preview", () => {
  assert.equal(isSeikkaPreviewRequested("?view=3d&seikkailu01=1"), true);
  assert.equal(isSeikkaPreviewRequested("?view=3d&seikka=1"), true);
  assert.equal(isSeikkaPreviewRequested("?view=3d"), false);
});

test("Seikka starts the shared dragon flight lesson after the field is ready", () => {
  const h = harness();
  const result = launchSeikkaPreview({
    ...h,
    flightInstaller: ({ windowRef, documentRef }) => {
      h.calls.push(["flight", windowRef === h.windowRef, documentRef === h.documentRef]);
      return { ok: true, actorId: "dragon:test", mode: "shared-xyz-dragon" };
    }
  });
  assert.equal(result.ok, true);
  assert.deepEqual(result.flight, { ok: true, actorId: "dragon:test", mode: "shared-xyz-dragon" });
  assert.equal(result.camera, "shared-free-orbit-camera");
  assert.ok(h.calls.some(call => Array.isArray(call) && call[0] === "flight" && call[1] && call[2]));
});

test("flight (dragon insertion) starts before field geometry (CAMERA03)", () => {
  // astralInsertDragon places the dragon beside existing geometry
  // (dx = xmax + 1.13); the Taivas field xmax 22.75 pushed the origin
  // to x ~23.79 and the board placement clamp (+/-12) left the dragon
  // rendered at x ~11.79, off-screen in portrait. Dragon first.
  const h = harness();
  const result = launchSeikkaPreview(h);
  assert.equal(result.ok, true);
  const flightAt = h.calls.findIndex(call => Array.isArray(call) && call[0] === "flight");
  const geometryAt = h.calls.findIndex(call => Array.isArray(call) && call[0] === "geometry");
  assert.ok(flightAt >= 0 && geometryAt > flightAt,
    `flight before geometry, got flight@${flightAt} geometry@${geometryAt}`);
});
