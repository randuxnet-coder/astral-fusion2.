/**
 * World-level bridge over the transport client.
 *
 * Coordinates passed to this bridge are explicitly D14B coordinates.
 * It deliberately does not convert Astral Chase coordinates.
 */
export function createAstralWorldBridge(api) {
  if (!api || typeof api.getWorld !== "function" ||
      typeof api.getHeight !== "function" ||
      typeof api.getSurface !== "function") {
    throw new TypeError("A compatible Astral API client is required");
  }

  const assertD14B = (x, z) => {
    if (!Number.isFinite(x) || !Number.isFinite(z) ||
        x < -5 || x > 5 || z < -5 || z > 5) {
      throw new RangeError("Coordinates must be finite D14B values in [-5, 5]");
    }
  };

  return Object.freeze({
    async loadWorld(worldId) {
      const world = await api.getWorld(worldId);
      if (world?.terrain?.model !== "d14b") {
        throw new Error("Unsupported world coordinate model; expected D14B");
      }
      return world;
    },
    async sample(worldId, x, z) {
      assertD14B(x, z);
      const [height, surface] = await Promise.all([
        api.getHeight(worldId, x, z),
        api.getSurface(worldId, x, z),
      ]);
      return Object.freeze({ x, z, height: height.height, surface: surface.surface });
    },
    async createRoom(worldId) {
      return api.createRoom(worldId);
    },
    async readRoom(roomId, knownVersion = -1) {
      const room = await api.getRoom(roomId);
      if (!Number.isInteger(knownVersion) || knownVersion < -1) {
        throw new TypeError("knownVersion must be an integer >= -1");
      }
      return Object.freeze({
        changed: room.version !== knownVersion,
        version: room.version,
        room: room.version === knownVersion ? null : room,
      });
    },
    async saveRoom(roomId, name) {
      return api.saveRoom(roomId, name);
    },
    async loadRoom(roomId, name) {
      return api.loadRoom(roomId, name);
    },
  });
}
