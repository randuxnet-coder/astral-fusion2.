import test from "node:test";
import assert from "node:assert/strict";
import {
  SEIKKA_FIELD01, getSeikkaRealm, findRealmRoute, buildRealmRouteProjection,
  resolveCharacterController, canAiRunTask, resolveCharacterTransfer, validateSeikkaField
} from "./field01.mjs";

test("Seikka Field 01 contains the open hub and two independent maze realms", () => {
  assert.equal(SEIKKA_FIELD01.name, "Taivas ja Helvetti");
  assert.equal(SEIKKA_FIELD01.world.kind, "open-world-hub");
  assert.deepEqual(SEIKKA_FIELD01.realms.map(realm => realm.name), ["Taivas", "Helvetti"]);
  assert.equal(SEIKKA_FIELD01.world.geometrySource, "Liitutaulu-XYZ");
  assert.equal(SEIKKA_FIELD01.world.mapProjection, "top-down-from-shared-xyz-route-anchors");
  assert.equal(validateSeikkaField().valid, true);
});

test("both realm route graphs are connected and provide alternate loops", () => {
  for (const realm of SEIKKA_FIELD01.realms) {
    const entry = realm.nodes.find(item => item.kind === "entry");
    assert.ok(entry);
    for (const destination of realm.nodes) {
      assert.ok(findRealmRoute(realm, entry.id, destination.id).length > 0);
    }
    assert.ok(realm.edges.length >= realm.nodes.length);
  }
});

test("the top-down map projection is derived from the same XYZ anchors", () => {
  const realm = getSeikkaRealm("seikka.field01.sky");
  const projection = buildRealmRouteProjection(realm);
  assert.equal(projection.fieldId, SEIKKA_FIELD01.id);
  assert.equal(projection.realmId, realm.id);
  assert.equal(projection.source, "same-xyz-route-anchors");
  for (const item of projection.nodes) {
    const source = realm.nodes.find(node => node.id === item.id);
    assert.equal(item.x, source.xyz[0]);
    assert.equal(item.z, source.xyz[2]);
  }
});

test("the player controls the selected character; AI controls the others", () => {
  assert.equal(resolveCharacterController("rabbit", "rabbit"), "player");
  assert.equal(resolveCharacterController("fox", "rabbit"), "ai");
  assert.equal(resolveCharacterController("dragon", "rabbit"), "ai");
  assert.equal(resolveCharacterController("fox", "rabbit", true), "player");
});

test("AI autonomy respects permission boundaries", () => {
  assert.equal(canAiRunTask("explore"), true);
  assert.equal(canAiRunTask("guard"), true);
  assert.equal(canAiRunTask("assist"), true);
  assert.equal(canAiRunTask("collect"), false);
  assert.equal(canAiRunTask("collect", { collect: true }), true);
  assert.equal(canAiRunTask("build"), false);
  assert.equal(canAiRunTask("build", { build: true }), true);
  assert.equal(canAiRunTask("spend", { spend: false }), false);
  assert.equal(canAiRunTask("modifyWorld", { modifyWorld: true }), true);
  assert.equal(canAiRunTask("unknown"), false);
});

test("all agreed character transfer modes are represented", () => {
  const party = ["rabbit", "fox", "dragon"];
  assert.deepEqual(resolveCharacterTransfer(party, "all"), {
    moved: party, stay: []
  });
  assert.deepEqual(resolveCharacterTransfer(party, "subset", ["rabbit", "fox"]), {
    moved: ["rabbit", "fox"], stay: ["dragon"]
  });
  assert.deepEqual(resolveCharacterTransfer(party, "leave-behind", ["dragon"]), {
    moved: ["rabbit", "fox"], stay: ["dragon"]
  });
  assert.deepEqual(resolveCharacterTransfer(["rabbit", "dragon"], "summon", ["fox"]), {
    moved: ["fox"], stay: ["rabbit", "dragon"]
  });
});

test("route finder rejects unknown endpoints", () => {
  const realm = getSeikkaRealm("seikka.field01.hell");
  assert.deepEqual(findRealmRoute(realm, "missing", "hell-exit"), []);
});

test("invalid route endpoints fail field validation", () => {
  const invalid = structuredClone(SEIKKA_FIELD01);
  invalid.realms[0].edges.push({ from: "cloud-entry", to: "not-a-node" });
  assert.equal(validateSeikkaField(invalid).valid, false);
});
