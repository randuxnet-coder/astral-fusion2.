import test from "node:test";
import assert from "node:assert/strict";
import { createAstralApiClient, DEFAULT_LOCAL_URL } from "./client.mjs";

function mockFetch(payload = { ok: true }, status = 200) {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    return { ok: status >= 200 && status < 300, status, json: async () => payload };
  };
  return { calls, fetchImpl };
}

test("local mode defaults to loopback Python server", () => {
  const { fetchImpl } = mockFetch();
  const client = createAstralApiClient({ fetchImpl });
  assert.equal(client.mode, "local");
  assert.equal(client.baseUrl, DEFAULT_LOCAL_URL);
});

test("local mode rejects non-loopback hosts", () => {
  assert.throws(() => createAstralApiClient({
    mode: "local", localBaseUrl: "http://example.com", fetchImpl: async () => {},
  }), /loopback/);
});

test("remote mode requires HTTPS and an explicit endpoint", () => {
  assert.throws(() => createAstralApiClient({ mode: "remote", fetchImpl: async () => {} }), /required/);
  assert.throws(() => createAstralApiClient({
    mode: "remote", remoteBaseUrl: "http://example.com", fetchImpl: async () => {},
  }), /HTTPS/);
  const client = createAstralApiClient({
    mode: "remote", remoteBaseUrl: "https://api.example.test/", fetchImpl: async () => {},
  });
  assert.equal(client.baseUrl, "https://api.example.test");
});

test("world lookup encodes identifiers and coordinates", async () => {
  const { calls, fetchImpl } = mockFetch({ height: 1.25 });
  const client = createAstralApiClient({ fetchImpl });
  const result = await client.getHeight("niitty 01", 1.5, -2);
  assert.deepEqual(result, { height: 1.25 });
  assert.equal(calls[0].url, "http://127.0.0.1:8765/api/worlds/niitty%2001/height?x=1.5&z=-2");
});

test("room creation sends the server's world_id shape", async () => {
  const { calls, fetchImpl } = mockFetch({ room_id: "room-a" }, 201);
  const client = createAstralApiClient({ fetchImpl });
  await client.createRoom("niitty01");
  assert.equal(calls[0].options.method, "POST");
  assert.deepEqual(JSON.parse(calls[0].options.body), { world_id: "niitty01" });
});

test("player state route encodes both path identifiers", async () => {
  const { calls, fetchImpl } = mockFetch({ ok: true });
  const client = createAstralApiClient({ fetchImpl });
  await client.updatePlayerState("room/a", "player b", { x: 1, y: 0, z: 2 });
  assert.match(calls[0].url, /rooms\/room%2Fa\/players\/player%20b\/state$/);
});

test("server errors retain status and error code", async () => {
  const { fetchImpl } = mockFetch({ error: "room_not_found", detail: "missing" }, 404);
  const client = createAstralApiClient({ fetchImpl });
  await assert.rejects(client.getRoom("missing"), (error) =>
    error.status === 404 && error.code === "room_not_found" && error.message === "missing");
});

test("save and load use named room endpoints", async () => {
  const { calls, fetchImpl } = mockFetch({ ok: true });
  const client = createAstralApiClient({ fetchImpl });
  await client.saveRoom("room-1", "evening");
  await client.loadRoom("room-1", "evening");
  assert.match(calls[0].url, /rooms\/room-1\/save$/);
  assert.match(calls[1].url, /rooms\/room-1\/load$/);
});

test("adapter is transport-only and exposes no coordinate conversion", () => {
  const { fetchImpl } = mockFetch();
  const client = createAstralApiClient({ fetchImpl });
  assert.equal("toD14BCoordinates" in client, false);
  assert.equal("fromD14BCoordinates" in client, false);
});
