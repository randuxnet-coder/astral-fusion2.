/**
 * Seikka — Field 01: Taivas ja Helvetti
 *
 * This file defines the shared field contract and route topology only.
 * It does not create render meshes or a second map window. Visible XYZ
 * geometry remains authored and owned by Liitutaulu.
 */

const freeze = value => {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) freeze(child);
  }
  return value;
};

const node = (id, x, y, z, kind = "path") => ({ id, xyz: [x, y, z], kind });
const edge = (from, to, kind = "walkway") => ({ from, to, kind });

const SKY = {
  id: "seikka.field01.sky",
  name: "Taivas",
  mapKind: "separate-maze",
  visualTheme: "vaalea-kivi, pilvisaaret, vesiputoukset, puutarhat, kultaiset portit",
  landmarks: [
    "cloud-entry", "outer-garden-west", "west-water-court", "north-arc",
    "sun-court", "sun-sanctuary", "east-terrace", "east-fountain",
    "south-garden", "south-bridge", "secret-isle", "sky-exit"
  ],
  nodes: [
    node("cloud-entry", 0, 1, 18, "entry"),
    node("outer-garden-west", -15, 1, 8, "garden"),
    node("west-water-court", -18, 1, -3, "water-court"),
    node("north-arc", -9, 2, -15, "ring"),
    node("sun-court", 0, 2, 0, "central-hub"),
    node("sun-sanctuary", 0, 3, -21, "sanctuary"),
    node("east-terrace", 11, 2, -15, "terrace"),
    node("east-fountain", 18, 1, -3, "fountain"),
    node("south-garden", 13, 1, 11, "garden"),
    node("south-bridge", 2, 0, 19, "bridge"),
    node("secret-isle", -11, 0, 15, "secret-area"),
    node("sky-exit", 0, 2, -27, "exit"),
    node("west-arc", -13, 2, 0, "ring"),
    node("east-arc", 13, 2, 0, "ring"),
    node("south-arc", 0, 1, 14, "ring"),
    node("north-garden", 0, 2, -11, "garden"),
    node("east-secret", 21, 1, 8, "secret-area")
  ],
  edges: [
    edge("cloud-entry", "outer-garden-west"),
    edge("outer-garden-west", "west-water-court"),
    edge("west-water-court", "north-arc"),
    edge("north-arc", "sun-sanctuary"),
    edge("sun-sanctuary", "sky-exit", "gate-approach"),
    edge("north-arc", "sun-court"),
    edge("sun-court", "east-arc"),
    edge("east-arc", "east-fountain"),
    edge("east-fountain", "south-garden"),
    edge("south-garden", "south-bridge"),
    edge("south-bridge", "secret-isle"),
    edge("secret-isle", "cloud-entry"),
    edge("west-arc", "north-arc"),
    edge("west-arc", "sun-court"),
    edge("sun-court", "north-garden"),
    edge("north-garden", "sun-sanctuary"),
    edge("east-arc", "east-terrace"),
    edge("east-terrace", "sun-sanctuary"),
    edge("east-terrace", "east-secret", "optional-branch"),
    edge("east-secret", "south-garden", "optional-branch"),
    edge("south-arc", "south-bridge"),
    edge("south-arc", "sun-court"),
    edge("west-arc", "outer-garden-west")
  ],
  objectiveIds: [],
  geometryBinding: { required: true, source: "Liitutaulu-XYZ", status: "pending" }
};

const HELL = {
  id: "seikka.field01.hell",
  name: "Helvetti",
  mapKind: "separate-maze",
  visualTheme: "tumma basaltti, laavaurat, tulisydän, tuhkapuutarhat, obsidiaaniportit",
  landmarks: [
    "ash-entry", "bone-garden", "west-obsidian-walk", "north-crags",
    "fire-court", "ember-core", "east-lava-bridge", "skull-terrace",
    "south-ash-garden", "black-bridge", "hidden-forge", "hell-exit"
  ],
  nodes: [
    node("ash-entry", 0, 0, 19, "entry"),
    node("bone-garden", -15, 0, 9, "garden"),
    node("west-obsidian-walk", -18, 1, -3, "walkway"),
    node("north-crags", -9, 2, -16, "crags"),
    node("fire-court", 0, 2, 0, "central-hub"),
    node("ember-core", 0, 4, -4, "landmark"),
    node("east-lava-bridge", 14, 1, -13, "bridge"),
    node("skull-terrace", 19, 1, -2, "terrace"),
    node("south-ash-garden", 13, 0, 12, "garden"),
    node("black-bridge", 1, -1, 20, "bridge"),
    node("hidden-forge", -11, 1, 15, "secret-area"),
    node("hell-exit", 0, 2, -26, "exit"),
    node("west-ring", -13, 2, 0, "ring"),
    node("east-ring", 13, 2, 0, "ring"),
    node("south-ring", 0, 1, 14, "ring"),
    node("north-ring", 0, 2, -13, "ring"),
    node("lava-court", 21, 0, 8, "hazard-edge")
  ],
  edges: [
    edge("ash-entry", "bone-garden"),
    edge("bone-garden", "west-obsidian-walk"),
    edge("west-obsidian-walk", "north-crags"),
    edge("north-crags", "hell-exit", "gate-approach"),
    edge("north-crags", "fire-court"),
    edge("fire-court", "ember-core"),
    edge("fire-court", "east-ring"),
    edge("east-ring", "skull-terrace"),
    edge("skull-terrace", "south-ash-garden"),
    edge("south-ash-garden", "black-bridge"),
    edge("black-bridge", "hidden-forge"),
    edge("hidden-forge", "ash-entry"),
    edge("west-ring", "north-crags"),
    edge("west-ring", "fire-court"),
    edge("fire-court", "north-ring"),
    edge("north-ring", "ember-core"),
    edge("east-ring", "east-lava-bridge"),
    edge("east-lava-bridge", "north-crags"),
    edge("east-lava-bridge", "lava-court", "optional-branch"),
    edge("lava-court", "south-ash-garden", "optional-branch"),
    edge("south-ring", "black-bridge"),
    edge("south-ring", "fire-court"),
    edge("west-ring", "bone-garden")
  ],
  objectiveIds: [],
  geometryBinding: { required: true, source: "Liitutaulu-XYZ", status: "pending" }
};

export const SEIKKA_FIELD01 = freeze({
  id: "seikka.field01",
  name: "Taivas ja Helvetti",
  version: 1,
  product: "Seikka",
  world: {
    id: "seikka.field01.open-world",
    kind: "open-world-hub",
    geometrySource: "Liitutaulu-XYZ",
    existingTerrainSource: "astral.terrain.d14b",
    mapProjection: "top-down-from-shared-xyz-route-anchors",
    entrances: [
      { id: "entrance:sky", destinationId: SKY.id, anchorId: "liitutaulu-anchor:sky-gate" },
      { id: "entrance:hell", destinationId: HELL.id, anchorId: "liitutaulu-anchor:hell-gate" }
    ],
    baseIds: ["base:rabbit", "base:fox", "base:dragon"]
  },
  realms: [SKY, HELL],
  transferModes: ["all", "subset", "leave-behind", "summon"],
  characters: [
    { id: "rabbit", role: "player-or-ai", defaultBaseId: "base:rabbit" },
    { id: "fox", role: "player-or-ai", defaultBaseId: "base:fox" },
    { id: "dragon", role: "player-or-ai", defaultBaseId: "base:dragon" }
  ],
  control: {
    activePlayerCharacterOwnsDirectInput: true,
    otherCharactersDefaultController: "ai",
    playerInputOverridesAi: true,
    aiMaySpendResourcesWithoutPermission: false,
    aiMayBuildWithoutPermission: false,
    aiMayModifyWorldWithoutPermission: false
  },
  status: {
    topology: "defined",
    xyzGeometry: "not-yet-authored-in-liitutaulu",
    existingHelperWindow: "reuse-required",
    liveRendererIntegration: "pending",
    browserAndDeviceQa: "pending"
  }
});

export function getSeikkaRealm(realmId, field = SEIKKA_FIELD01) {
  return field.realms.find(realm => realm.id === realmId) ?? null;
}

export function findRealmRoute(realm, startId, targetId) {
  const ids = new Set(realm.nodes.map(item => item.id));
  if (!ids.has(startId) || !ids.has(targetId)) return [];
  const adjacency = new Map([...ids].map(id => [id, []]));
  for (const connection of realm.edges) {
    if (!ids.has(connection.from) || !ids.has(connection.to)) return [];
    adjacency.get(connection.from).push(connection.to);
    adjacency.get(connection.to).push(connection.from);
  }
  const queue = [startId];
  const previous = new Map([[startId, null]]);
  for (let cursor = 0; cursor < queue.length; cursor++) {
    const current = queue[cursor];
    if (current === targetId) break;
    for (const next of adjacency.get(current)) {
      if (previous.has(next)) continue;
      previous.set(next, current);
      queue.push(next);
    }
  }
  if (!previous.has(targetId)) return [];
  const path = [];
  for (let current = targetId; current !== null; current = previous.get(current)) path.push(current);
  return path.reverse();
}

export function buildRealmRouteProjection(realm) {
  return Object.freeze({
    fieldId: SEIKKA_FIELD01.id,
    realmId: realm.id,
    source: "same-xyz-route-anchors",
    nodes: realm.nodes.map(item => Object.freeze({
      id: item.id, x: item.xyz[0], z: item.xyz[2], kind: item.kind
    })),
    edges: realm.edges.map(item => Object.freeze({ ...item }))
  });
}

export function resolveCharacterController(characterId, activePlayerCharacterId, hasDirectPlayerInput = false) {
  if (hasDirectPlayerInput || characterId === activePlayerCharacterId) return "player";
  return "ai";
}

const AI_PERMISSION_BY_TASK = Object.freeze({
  explore: null,
  guard: null,
  assist: null,
  follow: null,
  collect: "collect",
  build: "build",
  spend: "spend",
  modifyWorld: "modifyWorld"
});

export function canAiRunTask(taskKind, permissions = {}) {
  if (!Object.hasOwn(AI_PERMISSION_BY_TASK, taskKind)) return false;
  const permission = AI_PERMISSION_BY_TASK[taskKind];
  return permission === null || permissions[permission] === true;
}

export function resolveCharacterTransfer(characterIds, mode, selectedIds = []) {
  const all = [...new Set(characterIds)];
  const selected = [...new Set(selectedIds)].filter(id => all.includes(id));
  if (mode === "all") return { moved: all, stay: [] };
  if (mode === "subset") return { moved: selected, stay: all.filter(id => !selected.includes(id)) };
  if (mode === "leave-behind") return { moved: all.filter(id => !selected.includes(id)), stay: selected };
  if (mode === "summon") return { moved: [...new Set(selectedIds)], stay: all };
  throw new RangeError("Unknown character transfer mode");
}

export function validateSeikkaField(field = SEIKKA_FIELD01) {
  const errors = [];
  if (!field?.id || !Array.isArray(field.realms) || field.realms.length !== 2) {
    errors.push("Field must contain exactly two separate realms");
    return { valid: false, errors };
  }
  const realmIds = new Set();
  for (const realm of field.realms) {
    if (realmIds.has(realm.id)) errors.push("Duplicate realm id: " + realm.id);
    realmIds.add(realm.id);
    const nodeIds = new Set(realm.nodes.map(item => item.id));
    if (nodeIds.size !== realm.nodes.length) errors.push("Duplicate node id in " + realm.id);
    if (!realm.nodes.length || !realm.edges.length) errors.push("Empty route graph in " + realm.id);
    for (const connection of realm.edges) {
      if (!nodeIds.has(connection.from) || !nodeIds.has(connection.to)) {
        errors.push("Unknown route endpoint in " + realm.id);
      }
    }
    const start = realm.nodes.find(item => item.kind === "entry");
    if (!start) errors.push("Missing entry node in " + realm.id);
    else {
      for (const item of realm.nodes) {
        if (!findRealmRoute(realm, start.id, item.id).length) {
          errors.push("Unreachable node " + item.id + " in " + realm.id);
        }
      }
    }
    if (realm.geometryBinding?.source !== "Liitutaulu-XYZ") {
      errors.push("Realm geometry must be owned by Liitutaulu XYZ");
    }
  }
  for (const entrance of field.world.entrances) {
    if (!realmIds.has(entrance.destinationId)) errors.push("Entrance points to unknown realm");
  }
  return { valid: errors.length === 0, errors };
}
