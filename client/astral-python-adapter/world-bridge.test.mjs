import test from "node:test";
import assert from "node:assert/strict";
import { createAstralWorldBridge } from "./world-bridge.mjs";

function fakeApi(overrides = {}) {
  const calls = [];
  const api = {
    getWorld: async (id) => { calls.push(["world", id]); return { id, terrain: { model: "d14b" } }; },
    getHeight: async (id, x, z) => { calls.push(["height", id, x, z]); return { height: 0.25 }; },
    getSurface: async (id, x, z) => { calls.push(["surface", id, x, z]); return { world_id: id, x, z, surface: { type: "land", walk: "walkable" } }; },
    createRoom: async (id) => ({ room_id: "r1", world_id: id }),
    getRoom: async (id) => ({ room_id: id, version: 3, players: {} }),
    saveRoom: async (id, name) => ({ room_id: id, name }),
    loadRoom: async (id, name) => ({ room_id: id, name }),
    ...overrides,
  };
  return { api, calls };
}

test("loads only D14B world definitions", async () => {
  const { api, calls } = fakeApi();
  const bridge = createAstralWorldBridge(api);
  assert.equal((await bridge.loadWorld("niitty01")).terrain.model, "d14b");
  assert.deepEqual(calls, [["world", "niitty01"]]);
});

test("rejects unknown coordinate model", async () => {
  const { api } = fakeApi({ getWorld: async () => ({ terrain: { model: "chase" } }) });
  await assert.rejects(createAstralWorldBridge(api).loadWorld("x"), /D14B/);
});

test("samples height and surface in parallel using D14B coordinates", async () => {
  const { api, calls } = fakeApi();
  const result = await createAstralWorldBridge(api).sample("niitty01", 1.25, -2.5);
  assert.equal(result.height, 0.25);
  assert.equal(result.surface.walk, "walkable");
  assert.equal(result.surface.type, "land");
  assert.deepEqual(calls.map(x => x[0]).sort(), ["height", "surface"]);
});

test("rejects invalid and out-of-bounds D14B coordinates before network calls", async () => {
  const { api, calls } = fakeApi();
  const bridge = createAstralWorldBridge(api);
  await assert.rejects(bridge.sample("niitty01", 5.01, 0), RangeError);
  await assert.rejects(bridge.sample("niitty01", NaN, 0), RangeError);
  assert.equal(calls.length, 0);
});

test("room reads return data only when version changes", async () => {
  const { api } = fakeApi();
  const bridge = createAstralWorldBridge(api);
  const changed = await bridge.readRoom("r1", 2);
  assert.equal(changed.changed, true);
  assert.equal(changed.version, 3);
  assert.equal(changed.room.room_id, "r1");
  const same = await bridge.readRoom("r1", 3);
  assert.equal(same.changed, false);
  assert.equal(same.room, null);
});

test("rejects invalid known version", async () => {
  const { api } = fakeApi();
  await assert.rejects(createAstralWorldBridge(api).readRoom("r1", 1.5), /knownVersion/);
});

test("delegates room creation and persistence without transforming data", async () => {
  const { api } = fakeApi();
  const bridge = createAstralWorldBridge(api);
  assert.deepEqual(await bridge.createRoom("laavaranta01"), { room_id: "r1", world_id: "laavaranta01" });
  assert.deepEqual(await bridge.saveRoom("r1", "checkpoint"), { room_id: "r1", name: "checkpoint" });
  assert.deepEqual(await bridge.loadRoom("r1", "checkpoint"), { room_id: "r1", name: "checkpoint" });
});
