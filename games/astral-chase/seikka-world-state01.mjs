// Seikka shared three-world progression state. Pure logic; no renderer or browser dependency.
export const SEIKKA_WORLD_STATE_SCHEMA = "astral.seikka.world-state.v1";
export const SEIKKA_WORLDS = Object.freeze(["surface", "sky", "hell"]);
const ACTIONS = Object.freeze({
  "discover-sky-blueprint": { world: "surface", requires: [], grants: { "sky-blueprint": 1 }, complete: "surfaceBlueprint", unlock: ["sky"] },
  "harvest-sky-seed": { world: "surface", requires: [], grants: { "sky-seed": 1 }, complete: "surfaceSeed", unlock: [] },
  "activate-sky-gateway": { world: "sky", requires: [{ item: "sky-blueprint", count: 1 }], grants: {}, complete: "skyGateway", unlock: ["hell"] },
  "recover-hell-core": { world: "hell", requires: [], grants: { "hell-core": 1 }, complete: "hellCore", unlock: [] },
  "install-hell-core": { world: "sky", requires: [{ item: "hell-core", count: 1 }], consumes: { "hell-core": 1 }, grants: {}, complete: "skyCoreInstalled", unlock: [], effect: "unlock-sky-island-growth" },
  "grow-sky-island": { world: "sky", requires: [{ item: "sky-seed", count: 1 }], consumes: { "sky-seed": 1 }, grants: {}, complete: "skyIslandGrowth", unlock: [], effect: "grow-sky-island" }
});
const QUEST_KEYS = Object.freeze(["surfaceBlueprint", "surfaceSeed", "skyGateway", "hellCore", "skyCoreInstalled", "skyIslandGrowth"]);
const ITEM_KEYS = Object.freeze(["sky-blueprint", "sky-seed", "hell-core"]);
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const fail = code => { throw new Error(code); };
const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const uniqueStrings = value => Array.isArray(value) && value.every(x => typeof x === "string") && new Set(value).size === value.length;
const freezeState = state => {
  for (const world of Object.values(state.worldProgress)) Object.freeze(world);
  Object.freeze(state.worldProgress);
  Object.freeze(state.inventory);
  Object.freeze(state.completedActions);
  Object.freeze(state.unlockedWorlds);
  Object.freeze(state.quests);
  return Object.freeze(state);
};
const copyState = state => ({
  schema: state.schema, version: state.version, revision: state.revision, activeWorld: state.activeWorld,
  unlockedWorlds: [...state.unlockedWorlds], inventory: { ...state.inventory },
  completedActions: [...state.completedActions], quests: { ...state.quests },
  worldProgress: Object.fromEntries(SEIKKA_WORLDS.map(id => [id, { ...state.worldProgress[id] }]))
});
export function validateSeikkaWorldState(state) {
  if (!isRecord(state) || state.schema !== SEIKKA_WORLD_STATE_SCHEMA || state.version !== 1) return false;
  if (!Number.isSafeInteger(state.revision) || state.revision < 0 || !SEIKKA_WORLDS.includes(state.activeWorld)) return false;
  if (!uniqueStrings(state.unlockedWorlds) || !state.unlockedWorlds.includes("surface") || state.unlockedWorlds.some(x => !SEIKKA_WORLDS.includes(x)) || !state.unlockedWorlds.includes(state.activeWorld)) return false;
  if (!isRecord(state.inventory) || Object.keys(state.inventory).some(k => !ITEM_KEYS.includes(k)) || ITEM_KEYS.some(k => own(state.inventory,k) && (!Number.isSafeInteger(state.inventory[k]) || state.inventory[k] < 0))) return false;
  if (!uniqueStrings(state.completedActions) || state.completedActions.some(x => !own(ACTIONS,x))) return false;
  if (!isRecord(state.quests) || Object.keys(state.quests).length !== QUEST_KEYS.length || QUEST_KEYS.some(k => !["locked","available","completed"].includes(state.quests[k]))) return false;
  if (!isRecord(state.worldProgress) || Object.keys(state.worldProgress).length !== 3 || SEIKKA_WORLDS.some(k => !isRecord(state.worldProgress[k]))) return false;
  const { surface, sky, hell } = state.worldProgress;
  if (typeof surface.blueprintFound !== "boolean" || typeof surface.seedCollected !== "boolean" ||
      typeof sky.gatewayActivated !== "boolean" || typeof sky.hellCoreInstalled !== "boolean" ||
      typeof sky.energyPlantOnline !== "boolean" || typeof sky.islandGrowthUnlocked !== "boolean" || !Number.isSafeInteger(sky.islandGrowthLevel) || sky.islandGrowthLevel < 0 ||
      typeof hell.coreRecovered !== "boolean") return false;
  if (state.quests.surfaceBlueprint !== (surface.blueprintFound ? "completed" : "available") ||
      state.quests.surfaceSeed !== (surface.seedCollected ? "completed" : "available") ||
      state.quests.skyGateway !== (sky.gatewayActivated ? "completed" : state.unlockedWorlds.includes("sky") ? "available" : "locked") ||
      state.quests.hellCore !== (hell.coreRecovered ? "completed" : state.unlockedWorlds.includes("hell") ? "available" : "locked") ||
      state.quests.skyCoreInstalled !== (sky.hellCoreInstalled ? "completed" : hell.coreRecovered ? "available" : "locked") ||
      state.quests.skyIslandGrowth !== (sky.islandGrowthLevel > 0 ? "completed" : sky.islandGrowthUnlocked ? "available" : "locked")) return false;
  if (state.unlockedWorlds.includes("sky") !== surface.blueprintFound) return false;
  if (surface.blueprintFound ? state.inventory["sky-blueprint"] !== 1 : own(state.inventory,"sky-blueprint")) return false;
  const seedInInventory = state.inventory["sky-seed"] ?? 0;
  if (!surface.seedCollected && seedInInventory !== 0) return false;
  if (surface.seedCollected && seedInInventory !== (state.completedActions.includes("grow-sky-island") ? 0 : 1)) return false;
  if (sky.hellCoreInstalled && (!sky.islandGrowthUnlocked || !sky.energyPlantOnline)) return false;
  if (!sky.hellCoreInstalled && sky.energyPlantOnline) return false;
  if (hell.coreRecovered && !sky.hellCoreInstalled && state.inventory["hell-core"] !== 1) return false;
  if (!hell.coreRecovered && own(state.inventory,"hell-core")) return false;
  if (sky.hellCoreInstalled && own(state.inventory,"hell-core")) return false;
  if (sky.islandGrowthLevel > 0 && !sky.islandGrowthUnlocked) return false;
  if (sky.gatewayActivated !== state.unlockedWorlds.includes("hell")) return false;
  if (surface.blueprintFound !== state.completedActions.includes("discover-sky-blueprint") ||
      surface.seedCollected !== state.completedActions.includes("harvest-sky-seed") ||
      sky.gatewayActivated !== state.completedActions.includes("activate-sky-gateway") ||
      hell.coreRecovered !== state.completedActions.includes("recover-hell-core") ||
      sky.hellCoreInstalled !== state.completedActions.includes("install-hell-core") ||
      (sky.islandGrowthLevel > 0) !== state.completedActions.includes("grow-sky-island")) return false;
  return true;
}
export function createSeikkaWorldState() {
  return freezeState({
    schema: SEIKKA_WORLD_STATE_SCHEMA, version: 1, revision: 0, activeWorld: "surface",
    unlockedWorlds: ["surface"], inventory: {}, completedActions: [],
    quests: { surfaceBlueprint: "available", surfaceSeed: "available", skyGateway: "locked", hellCore: "locked", skyCoreInstalled: "locked", skyIslandGrowth: "locked" },
    worldProgress: {
      surface: { blueprintFound: false, seedCollected: false },
      sky: { gatewayActivated: false, hellCoreInstalled: false, energyPlantOnline: false, islandGrowthUnlocked: false, islandGrowthLevel: 0 },
      hell: { coreRecovered: false }
    }
  });
}
function commit(state, mutate) {
  if (!validateSeikkaWorldState(state)) fail("seikka-world-state-invalid");
  const next = copyState(state);
  mutate(next);
  next.revision = state.revision + 1;
  if (!validateSeikkaWorldState(next)) fail("seikka-world-state-transition-invalid");
  return freezeState(next);
}
export function enterSeikkaWorld(state, worldId) {
  if (!validateSeikkaWorldState(state)) fail("seikka-world-state-invalid");
  if (!SEIKKA_WORLDS.includes(worldId)) fail("seikka-world-unknown");
  if (!state.unlockedWorlds.includes(worldId)) fail("seikka-world-locked");
  if (state.activeWorld === worldId) return state;
  return commit(state, next => { next.activeWorld = worldId; });
}
export function applySeikkaWorldAction(state, actionId) {
  if (!validateSeikkaWorldState(state)) fail("seikka-world-state-invalid");
  const action = ACTIONS[actionId];
  if (!action) fail("seikka-action-unknown");
  if (state.completedActions.includes(actionId)) fail("seikka-action-already-completed");
  if (state.activeWorld !== action.world) fail("seikka-action-wrong-world");
  if (!state.unlockedWorlds.includes(action.world)) fail("seikka-action-world-locked");
  for (const requirement of action.requires) if ((state.inventory[requirement.item] ?? 0) < requirement.count) fail("seikka-action-requirement-missing");
  return commit(state, next => {
    for (const [item,count] of Object.entries(action.consumes ?? {})) {
      next.inventory[item] = (next.inventory[item] ?? 0) - count;
      if (next.inventory[item] === 0) delete next.inventory[item];
    }
    for (const [item,count] of Object.entries(action.grants)) next.inventory[item] = (next.inventory[item] ?? 0) + count;
    next.completedActions.push(actionId);
    if (action.unlock.includes("sky") && !next.unlockedWorlds.includes("sky")) next.unlockedWorlds.push("sky");
    if (action.unlock.includes("hell") && !next.unlockedWorlds.includes("hell")) next.unlockedWorlds.push("hell");
    switch (action.complete) {
      case "surfaceBlueprint": next.worldProgress.surface.blueprintFound = true; next.quests.surfaceBlueprint = "completed"; next.quests.skyGateway = "available"; break;
      case "surfaceSeed": next.worldProgress.surface.seedCollected = true; next.quests.surfaceSeed = "completed"; break;
      case "skyGateway": next.worldProgress.sky.gatewayActivated = true; next.quests.skyGateway = "completed"; next.quests.hellCore = "available"; break;
      case "hellCore": next.worldProgress.hell.coreRecovered = true; next.quests.hellCore = "completed"; next.quests.skyCoreInstalled = "available"; break;
      case "skyCoreInstalled": next.worldProgress.sky.hellCoreInstalled = true; next.worldProgress.sky.energyPlantOnline = true; next.worldProgress.sky.islandGrowthUnlocked = true; next.quests.skyCoreInstalled = "completed"; next.quests.skyIslandGrowth = "available"; break;
      case "skyIslandGrowth": next.worldProgress.sky.islandGrowthLevel += 1; next.quests.skyIslandGrowth = "completed"; break;
    }
  });
}
export function serializeSeikkaWorldState(state) {
  if (!validateSeikkaWorldState(state)) fail("seikka-world-state-invalid");
  return JSON.stringify({ schema: SEIKKA_WORLD_STATE_SCHEMA, version: 1, state });
}
export function deserializeSeikkaWorldState(serialized) {
  if (typeof serialized !== "string" || serialized.length > 65536) fail("seikka-world-save-invalid");
  let envelope;
  try { envelope = JSON.parse(serialized); } catch { fail("seikka-world-save-invalid"); }
  if (!isRecord(envelope) || envelope.schema !== SEIKKA_WORLD_STATE_SCHEMA || envelope.version !== 1 || !validateSeikkaWorldState(envelope.state)) fail("seikka-world-save-invalid");
  return freezeState(copyState(envelope.state));
}
