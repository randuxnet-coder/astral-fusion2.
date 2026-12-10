import test from "node:test";
import assert from "node:assert/strict";
import {
  createSeikkaWorldState, enterSeikkaWorld, applySeikkaWorldAction,
  serializeSeikkaWorldState, deserializeSeikkaWorldState, validateSeikkaWorldState
} from "./seikka-world-state01.mjs";

const playThrough = () => {
  let s = createSeikkaWorldState();
  s = applySeikkaWorldAction(s, "discover-sky-blueprint");
  s = applySeikkaWorldAction(s, "harvest-sky-seed");
  s = enterSeikkaWorld(s, "sky");
  s = applySeikkaWorldAction(s, "activate-sky-gateway");
  s = enterSeikkaWorld(s, "hell");
  s = applySeikkaWorldAction(s, "recover-hell-core");
  s = enterSeikkaWorld(s, "sky");
  s = applySeikkaWorldAction(s, "install-hell-core");
  return s;
};

test("new world state starts on the surface with Sky and Hell locked", () => {
  const s = createSeikkaWorldState();
  assert.equal(validateSeikkaWorldState(s), true);
  assert.equal(s.activeWorld, "surface");
  assert.deepEqual(s.unlockedWorlds, ["surface"]);
  assert.equal(s.quests.surfaceBlueprint, "available");
  assert.equal(s.quests.hellCore, "locked");
  assert.equal(Object.isFrozen(s), true);
});

test("world transitions reject locked and unknown worlds without changing source state", () => {
  const s = createSeikkaWorldState();
  assert.throws(() => enterSeikkaWorld(s, "sky"), /seikka-world-locked/);
  assert.throws(() => enterSeikkaWorld(s, "moon"), /seikka-world-unknown/);
  assert.equal(s.revision, 0);
});

test("surface actions unlock Sky and grant its blueprint and independent seed reward", () => {
  let s = createSeikkaWorldState();
  s = applySeikkaWorldAction(s, "discover-sky-blueprint");
  assert.deepEqual(s.unlockedWorlds, ["surface", "sky"]);
  assert.equal(s.inventory["sky-blueprint"], 1);
  assert.equal(s.quests.surfaceBlueprint, "completed");
  s = applySeikkaWorldAction(s, "harvest-sky-seed");
  assert.equal(s.inventory["sky-seed"], 1);
  assert.equal(s.quests.surfaceSeed, "completed");
});

test("end-to-end cross-world quest makes Hell core unlock and change Sky island", () => {
  let s = playThrough();
  assert.deepEqual(s.unlockedWorlds, ["surface", "sky", "hell"]);
  assert.equal(s.worldProgress.hell.coreRecovered, true);
  assert.equal(s.inventory["hell-core"], undefined);
  assert.equal(s.worldProgress.sky.hellCoreInstalled, true);
  assert.equal(s.worldProgress.sky.islandGrowthUnlocked, true);
  assert.equal(s.worldProgress.sky.energyPlantOnline, true);
  assert.equal(s.worldProgress.sky.islandGrowthLevel, 0);
  assert.equal(s.quests.skyCoreInstalled, "completed");
  s = applySeikkaWorldAction(s, "grow-sky-island");
  assert.equal(s.worldProgress.sky.islandGrowthLevel, 1);
  assert.equal(s.inventory["sky-seed"], undefined);
  assert.equal(s.quests.skyIslandGrowth, "completed");
  assert.equal(validateSeikkaWorldState(s), true);
});

test("actions enforce world and inventory requirements and cannot be claimed twice", () => {
  let s = createSeikkaWorldState();
  assert.throws(() => applySeikkaWorldAction(s, "recover-hell-core"), /seikka-action-wrong-world/);
  assert.throws(() => applySeikkaWorldAction(s, "install-hell-core"), /seikka-action-wrong-world/);
  s = applySeikkaWorldAction(s, "discover-sky-blueprint");
  s = enterSeikkaWorld(s, "sky");
  assert.throws(() => applySeikkaWorldAction(s, "install-hell-core"), /seikka-action-requirement-missing/);
  assert.throws(() => applySeikkaWorldAction(s, "discover-sky-blueprint"), /seikka-action-already-completed/);
  assert.throws(() => applySeikkaWorldAction(s, "not-an-action"), /seikka-action-unknown/);
});

test("serialization round-trips the full three-world progression as immutable state", () => {
  const before = applySeikkaWorldAction(enterSeikkaWorld(playThrough(), "sky"), "grow-sky-island");
  const restored = deserializeSeikkaWorldState(serializeSeikkaWorldState(before));
  assert.deepEqual(restored, before);
  assert.equal(Object.isFrozen(restored.worldProgress.sky), true);
});

test("save parser rejects malformed, oversized, tampered and inconsistent state", () => {
  assert.throws(() => deserializeSeikkaWorldState("{"), /seikka-world-save-invalid/);
  assert.throws(() => deserializeSeikkaWorldState("x".repeat(65537)), /seikka-world-save-invalid/);
  const s = createSeikkaWorldState();
  const tampered = JSON.parse(serializeSeikkaWorldState(s));
  tampered.state.activeWorld = "hell";
  assert.throws(() => deserializeSeikkaWorldState(JSON.stringify(tampered)), /seikka-world-save-invalid/);
  const invalid = { ...s, inventory: { "hell-core": -1 } };
  assert.equal(validateSeikkaWorldState(invalid), false);
});

test("failed actions leave the prior immutable state untouched", () => {
  const s = createSeikkaWorldState();
  assert.throws(() => applySeikkaWorldAction(s, "recover-hell-core"));
  assert.equal(s.revision, 0);
  assert.deepEqual(s.inventory, {});
});
