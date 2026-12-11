import test from "node:test";
import assert from "node:assert/strict";
import {
  buildSeikkaField01Geometry,
  installSeikkaField01Geometry,
  getSeikkaField01GeometryStatus
} from "./field01-geometry.mjs";

function validateNativeParts(parts) {
  assert.ok(parts.length > 0);
  assert.ok(parts.length <= 2048);
  const ids = new Set();
  for (const item of parts) {
    assert.equal(item.points.length, 4);
    assert.ok(item.points.every(point =>
      Array.isArray(point) && point.length === 3 && point.every(Number.isFinite)
    ));
    assert.equal(item.skin.kind, "solid");
    assert.deepEqual(item.skin.faces, [[0, 1, 2, 3]]);
    assert.equal(item.edges.length, 4);
    assert.ok(/^#[0-9a-f]{6}$/i.test(item.color));
    assert.ok(item.sourceId.startsWith("seikka.field01."));
    assert.ok(!ids.has(item.sourceId), "sourceId must be unique within one field scope");
    ids.add(item.sourceId);
  }
}

test("hub geometry creates two separate physical entrance gates on the shared terrain", () => {
  const calls = [];
  const parts = buildSeikkaField01Geometry({
    scope: "hub",
    terrainSample: (x, z) => { calls.push([x, z]); return x < 0 ? 0.2 : -0.3; }
  });
  validateNativeParts(parts);
  assert.equal(calls.length, 2);
  assert.ok(parts.some(item => item.name.includes("Taivaan portti")));
  assert.ok(parts.some(item => item.name.includes("Helvetin portti")));
  const skyGate = parts.find(item => item.name.includes("Taivaan portti") && item.name.includes("vasen pylväs") && item.name.includes("alapinta"));
  const hellGate = parts.find(item => item.name.includes("Helvetin portti") && item.name.includes("vasen pylväs") && item.name.includes("alapinta"));
  assert.ok(skyGate.points.some(point => point[1] > 0.2));
  assert.ok(hellGate.points.some(point => point[1] > -0.3 && point[1] < 0));
});

test("Taivas and Helvetti are separate, substantial native XYZ maze environments", () => {
  const sky = buildSeikkaField01Geometry({ scope: "sky" });
  const hell = buildSeikkaField01Geometry({ scope: "hell" });
  validateNativeParts(sky);
  validateNativeParts(hell);
  assert.ok(sky.length > 100, "Taivas should contain authored 3D structure, not only route markers");
  assert.ok(hell.length > 100, "Helvetti should contain authored 3D structure, not only route markers");
  assert.ok(sky.some(item => item.name.includes("sokkelon seinä")));
  assert.ok(hell.some(item => item.name.includes("laavareitti")));
  assert.notDeepEqual(
    [...new Set(sky.map(item => item.color))].sort(),
    [...new Set(hell.map(item => item.color))].sort()
  );
  assert.equal(new Set([...sky, ...hell].map(item => item.sourceId)).size, sky.length + hell.length);
});

test("the first Preview is one atomic field containing the shared hub gates and Taivas", () => {
  const parts = buildSeikkaField01Geometry({ scope: "preview" });
  validateNativeParts(parts);
  assert.ok(parts.some(item => item.name.includes("Taivaan portti")));
  assert.ok(parts.some(item => item.name.includes("Helvetin portti")));
  assert.ok(parts.some(item => item.name.includes("Taivas ·")));
  assert.ok(parts.every(item => item.sourceId.startsWith("seikka.field01.preview.xyz.")));
});

test("all geometry is editable solid XYZ and contains no image-backed surfaces", () => {
  for (const scope of ["hub", "sky", "hell"]) {
    const parts = buildSeikkaField01Geometry({ scope });
    validateNativeParts(parts);
    assert.ok(parts.every(item => !("texture" in item) && !("image" in item)));
  }
});

test("installation uses the existing Liitutaulu addParts API and guards repeats in one runtime", () => {
  const calls = [];
  const editor = {
    planeId: () => "active-plane",
    addParts(parts) { calls.push(parts); return true; }
  };
  const first = installSeikkaField01Geometry(editor, { scope: "sky" });
  const second = installSeikkaField01Geometry(editor, { scope: "sky" });
  const otherRealm = installSeikkaField01Geometry(editor, { scope: "hell" });
  assert.equal(first.ok, true);
  assert.equal(first.alreadyInstalled, false);
  assert.ok(first.added > 100);
  assert.deepEqual(second, { ok: true, alreadyInstalled: true, added: 0, scope: "sky" });
  assert.equal(otherRealm.ok, true);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].length, first.added);
  assert.ok(calls[0].every(item => item.plane === "active-plane"));
});

test("installation fails closed when Liitutaulu is unavailable or rejects geometry", () => {
  assert.deepEqual(
    installSeikkaField01Geometry(null),
    { ok: false, reason: "liitutaulu-editor-unavailable", added: 0 }
  );
  const editor = { addParts: () => false };
  const result = installSeikkaField01Geometry(editor, { scope: "hell" });
  assert.equal(result.ok, false);
  assert.equal(result.reason, "liitutaulu-rejected-geometry");
});

test("geometry status identifies the existing renderer and its runtime-only duplicate guard", () => {
  assert.deepEqual(getSeikkaField01GeometryStatus(), {
    source: "Liitutaulu-XYZ",
    renderer: "existing-Astral-WebGL",
    editableFaces: true,
    scopes: ["hub", "sky", "hell", "preview"],
    duplicateGuard: "current-runtime-only"
  });
});


test("installation checks the existing editor's 2048-part limit before writing", () => {
  let called = false;
  const editor = {
    count: () => 2000,
    addParts: () => { called = true; return true; }
  };
  const result = installSeikkaField01Geometry(editor, { scope: "sky" });
  assert.equal(result.ok, false);
  assert.equal(result.reason, "editor-capacity");
  assert.equal(called, false);
});
