import test from "node:test";
import assert from "node:assert/strict";
import { validateSeikkaWorldModule } from "./seikka-world-contract01.mjs";
import { loadSeikkaWorldModule, listSeikkaWorldModules } from "./seikka-world-loader01.mjs";
import { discoverSurfacePlace, advanceSurfaceSettlement } from "./seikka-world-surface01.mjs";
import { installSkyEnergyCore, growSkyIsland, addSkyStructure } from "./seikka-world-sky01.mjs";
import { recordHellEruption, recoverHellCore, discoverHellCave } from "./seikka-world-hell01.mjs";
import { surfaceWorld } from "./seikka-world-surface01.mjs";
import { skyWorld } from "./seikka-world-sky01.mjs";
import { hellWorld } from "./seikka-world-hell01.mjs";

test("three world modules independently satisfy the shared contract", () => {
  for (const module of [surfaceWorld, skyWorld, hellWorld]) assert.equal(validateSeikkaWorldModule(module), true);
  assert.deepEqual(listSeikkaWorldModules(), ["surface", "sky", "hell"]);
});
test("lazy loader resolves only requested module and rejects unknown world", async () => {
  assert.equal((await loadSeikkaWorldModule("surface")).id, "surface");
  assert.equal((await loadSeikkaWorldModule("sky")).id, "sky");
  assert.equal((await loadSeikkaWorldModule("hell")).id, "hell");
  await assert.rejects(() => loadSeikkaWorldModule("moon"), /seikka-world-unknown/);
});
test("surface state and features can evolve without other world state", () => {
  let s = surfaceWorld.createInitialState();
  s = discoverSurfacePlace(s, "old-well");
  s = advanceSurfaceSettlement(s);
  assert.equal(s.discoveredPlaces[0], "old-well");
  assert.equal(s.settlementLevel, 1);
  assert.equal(skyWorld.createInitialState().energyPlantOnline, false);
});
test("Sky requires its own energy unlock before island growth", () => {
  let s = skyWorld.createInitialState();
  assert.throws(() => growSkyIsland(s), /seikka-sky-energy-locked/);
  s = installSkyEnergyCore(s);
  s = growSkyIsland(s);
  s = addSkyStructure(s, "wind-harbor");
  assert.equal(s.islandGrowthLevel, 1);
  assert.deepEqual(s.builtStructures, ["wind-harbor"]);
});
test("Hell state and eruption/cave features are independently testable", () => {
  let s = hellWorld.createInitialState();
  s = recordHellEruption(s);
  s = discoverHellCave(s, "basalt-cave");
  s = recoverHellCore(s);
  assert.equal(s.eruptionCount, 1);
  assert.equal(s.coreRecovered, true);
  assert.deepEqual(s.discoveredCaves, ["basalt-cave"]);
  assert.throws(() => recoverHellCore(s), /seikka-hell-core-already-recovered/);
});
