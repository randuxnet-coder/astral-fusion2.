import test from "node:test";
import assert from "node:assert/strict";
import { createSeikkaWorldGameSession } from "./seikka-world-game-session01.mjs";

const flat = () => 0;
const dependencies = {
  surface: { terrainAdapter: { buildRegion: () => ({ geometry: "shared-xyz" }) } },
  sky: { terrainHeight: flat },
  hell: { terrainHeight: flat, volcano: { x: 8, z: 1, baseRadius: 1.5, height: 2, craterRadius: .4, craterDepth: .3 }, eruption: { seed: 77 } }
};
function makeHost() {
  const calls = [];
  return {
    calls,
    mountWorld(id, assets) { calls.push(["mount", id, assets.schema]); },
    unmountWorld(id) { calls.push(["unmount", id]); }
  };
}
function makeStorage(seed = null) {
  const values = new Map(seed === null ? [] : [["astral.seikka.session.v1", seed]]);
  return {
    values,
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); }
  };
}

test("game bridge starts on Surface and persists only accepted quest actions", async () => {
  const storage = makeStorage();
  const changes = [];
  const game = createSeikkaWorldGameSession({
    host: makeHost(), dependencies, storage,
    onChange: event => changes.push(event.reason)
  });
  const first = await game.start();
  assert.equal(first.activeWorld, "surface");
  assert.deepEqual(changes, ["new-session"]);
  const before = storage.getItem("astral.seikka.session.v1");
  await assert.rejects(() => game.completeAction("activate-sky-gateway"), /seikka-action-wrong-world/);
  assert.equal(storage.getItem("astral.seikka.session.v1"), before);
  const completed = await game.completeAction("discover-sky-blueprint");
  assert.equal(completed.progression.worldProgress.surface.blueprintFound, true);
  assert.deepEqual(changes, ["new-session", "quest-action-completed"]);
  assert.equal(JSON.parse(storage.getItem("astral.seikka.session.v1")).progression.state.unlockedWorlds.includes("sky"), true);
  game.dispose();
});

test("game bridge restores progress and allows the cross-world quest chain", async () => {
  const storage = makeStorage();
  const first = createSeikkaWorldGameSession({ host: makeHost(), dependencies, storage });
  await first.start();
  await first.completeAction("discover-sky-blueprint");
  await first.completeAction("harvest-sky-seed");
  await first.enterWorld("sky");
  await first.completeAction("activate-sky-gateway");
  first.dispose();

  const second = createSeikkaWorldGameSession({ host: makeHost(), dependencies, storage });
  const restored = await second.start();
  assert.equal(restored.activeWorld, "sky");
  assert.equal(restored.progression.worldProgress.surface.seedCollected, true);
  await second.enterWorld("hell");
  await second.completeAction("recover-hell-core");
  await second.enterWorld("sky");
  await second.completeAction("install-hell-core");
  await second.completeAction("grow-sky-island");
  const final = second.getSnapshot();
  assert.equal(final.progression.worldProgress.sky.energyPlantOnline, true);
  assert.equal(final.progression.worldProgress.sky.islandGrowthLevel, 1);
  second.dispose();
});

test("game bridge requires explicit storage and a started session", async () => {
  assert.throws(() => createSeikkaWorldGameSession({ host: makeHost(), dependencies }), /storage-required/);
  const game = createSeikkaWorldGameSession({ host: makeHost(), dependencies, storage: makeStorage() });
  assert.throws(() => game.getSnapshot(), /not-started/);
  await game.start();
  await assert.rejects(() => game.enterWorld("hell"), /seikka-world-locked/);
  game.dispose();
});
