import test from "node:test";
import assert from "node:assert/strict";
import { createSeikkaWorldSession } from "./seikka-world-session01.mjs";

const flat = () => 0;
function makeHost() {
  const calls = [];
  return {
    calls,
    mountWorld(id, assets) { calls.push(["mount", id, assets.schema]); },
    unmountWorld(id) { calls.push(["unmount", id]); }
  };
}
const dependencies = {
  surface: { terrainAdapter: { buildRegion: () => ({ geometry: "astral-xyz-region" }) } },
  sky: { terrainHeight: flat },
  hell: { terrainHeight: flat, volcano: { x: 8, z: 1, baseRadius: 1.5, height: 2, craterRadius: .4, craterDepth: .3 }, eruption: { seed: 77 } }
};

test("session mounts only the selected world and rejects locked transitions", async () => {
  const host = makeHost();
  const session = createSeikkaWorldSession({ host, dependencies });
  const first = await session.enter("surface");
  assert.equal(first.assets.schema, "astral.seikka.surface-region.v1");
  assert.deepEqual(host.calls.map(x => x.slice(0, 2)), [["mount", "surface"]]);
  await assert.rejects(() => session.enter("hell"), /seikka-world-locked/);
  assert.equal(host.calls.length, 1);
  session.dispose();
});

test("shared quest progression carries Hell's reward back to Sky", async () => {
  const session = createSeikkaWorldSession({ host: makeHost(), dependencies });
  await session.enter("surface");
  await session.applyAction("discover-sky-blueprint");
  await session.applyAction("harvest-sky-seed");
  await session.enter("sky");
  await session.applyAction("activate-sky-gateway");
  await session.enter("hell");
  await session.applyAction("recover-hell-core");
  await session.enter("sky");
  await session.applyAction("install-hell-core");
  await session.applyAction("grow-sky-island");
  const snapshot = session.getSnapshot();
  assert.equal(snapshot.progression.worldProgress.sky.energyPlantOnline, true);
  assert.equal(snapshot.progression.worldProgress.sky.islandGrowthLevel, 1);
  assert.equal(snapshot.worldStates.sky.energyPlantOnline, true);
  assert.equal(snapshot.worldStates.sky.islandGrowthLevel, 1);
  assert.equal(snapshot.worldStates.hell.coreRecovered, true);
  session.dispose();
});

test("session save restores shared progression and per-world local states", async () => {
  const host = makeHost();
  const session = createSeikkaWorldSession({ host, dependencies });
  await session.enter("surface");
  await session.applyAction("discover-sky-blueprint");
  await session.applyAction("harvest-sky-seed");
  await session.enter("sky");
  await session.applyAction("activate-sky-gateway");
  await session.enter("hell");
  await session.applyAction("recover-hell-core");
  const saved = session.save();
  session.dispose();

  const restoredHost = makeHost();
  const restored = createSeikkaWorldSession({ host: restoredHost, dependencies });
  const snapshot = await restored.restore(saved);
  assert.equal(snapshot.activeWorld, "hell");
  assert.equal(snapshot.progression.worldProgress.hell.coreRecovered, true);
  assert.equal(snapshot.worldStates.surface.blueprintFound, true);
  assert.equal(snapshot.worldStates.surface.seedCollected, true);
  assert.equal(snapshot.worldStates.hell.coreRecovered, true);
  assert.equal(restoredHost.calls.at(-1)[0], "mount");
  assert.equal(restoredHost.calls.at(-1)[1], "hell");
  restored.dispose();
});

test("session refuses corrupted world-local save data", async () => {
  const session = createSeikkaWorldSession({ host: makeHost(), dependencies });
  const bad = JSON.stringify({
    schema: "astral.seikka.session.v1",
    progression: { schema: "astral.seikka.world-state.v1", version: 1, state: {} },
    activeWorld: "surface",
    worldStates: { surface: { settlementLevel: -1 } }
  });
  await assert.rejects(() => session.restore(bad));
  session.dispose();
});


test("session persists through explicit local storage adapter without cookies", async () => {
  const values = new Map();
  const storage = {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); }
  };
  const first = createSeikkaWorldSession({ host: makeHost(), dependencies });
  await first.enter("surface");
  await first.applyAction("discover-sky-blueprint");
  await first.applyAction("harvest-sky-seed");
  first.saveToStorage(storage);
  assert.equal(values.size, 1);
  assert.equal([...values.keys()][0], "astral.seikka.session.v1");
  first.dispose();

  const second = createSeikkaWorldSession({ host: makeHost(), dependencies });
  const restored = await second.restoreFromStorage(storage);
  assert.equal(restored.activeWorld, "surface");
  assert.equal(restored.progression.inventory["sky-blueprint"], 1);
  assert.equal(restored.progression.inventory["sky-seed"], 1);
  second.dispose();
});

test("session storage adapter reports an empty slot and rejects unavailable storage", async () => {
  const session = createSeikkaWorldSession({ host: makeHost(), dependencies });
  assert.equal(await session.restoreFromStorage({ getItem: () => null }), null);
  assert.throws(() => session.saveToStorage(null), /storage-invalid/);
  await assert.rejects(() => session.restoreFromStorage({ getItem: () => "{broken" }), /save-invalid/);
  session.dispose();
});
