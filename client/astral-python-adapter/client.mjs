/**
 * Astral Python API adapter.
 *
 * Transport-only layer: it does not own game state or transform coordinates.
 * Local mode targets a loopback Python server. Remote mode requires HTTPS;
 * the server itself is still test-only and must not be exposed publicly
 * until authentication and origin-restricted CORS exist.
 */
const DEFAULT_LOCAL_URL = "http://127.0.0.1:8765";

function normalizeBaseUrl(value) {
  return String(value).replace(/\\/+$/, "");
}

function assertBaseUrl(mode, value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new TypeError("Astral API baseUrl must be an absolute URL");
  }
  if (mode === "local") {
    const loopback = ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
    if (url.protocol !== "http:" || !loopback) {
      throw new TypeError("Local mode only permits HTTP loopback URLs");
    }
  } else if (mode === "remote") {
    if (url.protocol !== "https:") {
      throw new TypeError("Remote mode requires HTTPS");
    }
  } else {
    throw new TypeError('mode must be "local" or "remote"');
  }
  return normalizeBaseUrl(url.href);
}

export function createAstralApiClient({
  mode = "local",
  localBaseUrl = DEFAULT_LOCAL_URL,
  remoteBaseUrl,
  fetchImpl = globalThis.fetch,
} = {}) {
  const configuredUrl = mode === "local" ? localBaseUrl : remoteBaseUrl;
  if (!configuredUrl) {
    throw new TypeError("remoteBaseUrl is required in remote mode");
  }
  const baseUrl = assertBaseUrl(mode, configuredUrl);
  if (typeof fetchImpl !== "function") {
    throw new TypeError("A Fetch-compatible fetchImpl is required");
  }

  async function request(path, { method = "GET", body } = {}) {
    const response = await fetchImpl(baseUrl + path, {
      method,
      headers: body === undefined ? { Accept: "application/json" } : {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    let payload;
    try {
      payload = await response.json();
    } catch {
      throw new Error("Astral API returned a non-JSON response");
    }
    if (!response.ok) {
      const error = new Error(payload.detail || payload.error || `HTTP ${response.status}`);
      error.status = response.status;
      error.code = payload.error || "http_error";
      throw error;
    }
    return payload;
  }

  const enc = (value) => encodeURIComponent(String(value));
  const post = (path, body) => request(path, { method: "POST", body });

  return Object.freeze({
    mode,
    baseUrl,
    health: () => request("/health"),
    listWorlds: () => request("/api/worlds"),
    getWorld: (worldId) => request(`/api/worlds/${enc(worldId)}`),
    getHeight: (worldId, x, z) => request(
      `/api/worlds/${enc(worldId)}/height?x=${encodeURIComponent(x)}&z=${encodeURIComponent(z)}`
    ),
    getSurface: (worldId, x, z) => request(
      `/api/worlds/${enc(worldId)}/surface?x=${encodeURIComponent(x)}&z=${encodeURIComponent(z)}`
    ),
    createRoom: (worldId) => post("/api/rooms", { world_id: worldId }),
    listRooms: () => request("/api/rooms"),
    getRoom: (roomId) => request(`/api/rooms/${enc(roomId)}`),
    joinRoom: (roomId, player) => post(`/api/rooms/${enc(roomId)}/join`, player),
    leaveRoom: (roomId, playerId) => post(`/api/rooms/${enc(roomId)}/leave`, { player_id: playerId }),
    updatePlayerState: (roomId, playerId, state) =>
      post(`/api/rooms/${enc(roomId)}/players/${enc(playerId)}/state`, state),
    collectItem: (roomId, playerId, itemId) =>
      post(`/api/rooms/${enc(roomId)}/collect`, { player_id: playerId, item_id: itemId }),
    saveRoom: (roomId, name) => post(`/api/rooms/${enc(roomId)}/save`, { name }),
    loadRoom: (roomId, name) => post(`/api/rooms/${enc(roomId)}/load`, { name }),
    listSaves: () => request("/api/saves"),
    getSave: (name) => request(`/api/saves/${enc(name)}`),
    deleteSave: (name) => request(`/api/saves/${enc(name)}`, { method: "DELETE" }),
  });
}

export { DEFAULT_LOCAL_URL };
