import { createSeikkaWorldRuntime } from "./seikka-world-runtime-loader01.mjs";
import { createSeikkaWorldState, enterSeikkaWorld, applySeikkaWorldAction, serializeSeikkaWorldState, deserializeSeikkaWorldState, validateSeikkaWorldState } from "./seikka-world-state01.mjs";

const WORLD_IDS = Object.freeze(["surface", "sky", "hell"]);
const MODULES = Object.freeze({
  surface: () => import("./seikka-world-surface01.mjs"),
  sky: () => import("./seikka-world-sky01.mjs"),
  hell: () => import("./seikka-world-hell01.mjs")
});
const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
const cloneWorldStates = states => Object.fromEntries(WORLD_IDS.map(id => [id, states[id] ?? null]));

export function createSeikkaWorldSession({ host, dependencies = {}, initialState = createSeikkaWorldState(), savedWorldStates = {}, storageKey = "astral.seikka.session.v1" } = {}) {
  if (!host || typeof host.mountWorld !== "function" || typeof host.unmountWorld !== "function") throw new Error("seikka-world-session-host-invalid");
  if (!validateSeikkaWorldState(initialState)) throw new Error("seikka-world-session-state-invalid");
  for (const id of Object.keys(savedWorldStates)) if (!WORLD_IDS.includes(id)) throw new Error("seikka-world-session-world-invalid");
  let progression = initialState;
  let activeRuntime = null;
  let activeWorld = null;
  let disposed = false;
  const worldStates = cloneWorldStates(savedWorldStates);
  if (typeof storageKey !== "string" || !storageKey.trim() || storageKey.length > 160) throw new Error("seikka-world-session-storage-key-invalid");
  const assertLive = () => { if (disposed) throw new Error("seikka-world-session-disposed"); };

  async function getInitialWorldState(id) {
    const module = await MODULES[id]();
    const definition = module[({ surface: "surfaceWorld", sky: "skyWorld", hell: "hellWorld" })[id]];
    const candidate = worldStates[id] ?? definition.createInitialState();
    if (!definition.validateState(candidate)) throw new Error("seikka-world-session-local-state-invalid");
    return candidate;
  }

  async function enter(id) {
    assertLive();
    if (!WORLD_IDS.includes(id)) throw new Error("seikka-world-unknown");
    const nextProgression = enterSeikkaWorld(progression, id);
    if (activeWorld === id && activeRuntime) return activeRuntime;
    const runtime = await createSeikkaWorldRuntime(id, dependencies[id] ?? {});
    const localState = await getInitialWorldState(id);
    runtime.setState(localState);
    const assets = runtime.build();
    const previousRuntime = activeRuntime;
    const previousWorld = activeWorld;
    if (previousRuntime) previousRuntime.unmount();
    try {
      runtime.mount(host);
    } catch (error) {
      if (previousRuntime) previousRuntime.mount(host);
      runtime.dispose();
      throw error;
    }
    if (previousRuntime) {
      worldStates[previousWorld] = previousRuntime.getState();
      previousRuntime.dispose();
    }
    activeRuntime = runtime;
    activeWorld = id;
    progression = nextProgression;
    return Object.freeze({ runtime, assets });
  }

  async function applyAction(actionId) {
    assertLive();
    if (!activeRuntime || !activeWorld) throw new Error("seikka-world-session-not-entered");
    const nextProgression = applySeikkaWorldAction(progression, actionId);
    const module = await MODULES[activeWorld]();
    let nextLocal = activeRuntime.getState();
    if (actionId === "discover-sky-blueprint") nextLocal = Object.freeze({ ...nextLocal, blueprintFound: true });
    if (actionId === "harvest-sky-seed") nextLocal = Object.freeze({ ...nextLocal, seedCollected: true });
    if (actionId === "install-hell-core") {
      const current = nextLocal;
      nextLocal = module.installSkyEnergyCore(current);
    }
    if (actionId === "grow-sky-island") nextLocal = module.growSkyIsland(nextLocal);
    if (actionId === "recover-hell-core") nextLocal = module.recoverHellCore(nextLocal);
    activeRuntime.setState(nextLocal);
    worldStates[activeWorld] = nextLocal;
    progression = nextProgression;
    return progression;
  }

  function getSnapshot() {
    assertLive();
    if (activeRuntime && activeWorld) worldStates[activeWorld] = activeRuntime.getState();
    return Object.freeze({ progression, activeWorld, worldStates: Object.freeze({ ...worldStates }) });
  }

  function save() {
    const snapshot = getSnapshot();
    return JSON.stringify({
      schema: "astral.seikka.session.v1",
      progression: JSON.parse(serializeSeikkaWorldState(snapshot.progression)),
      activeWorld: snapshot.activeWorld,
      worldStates: snapshot.worldStates
    });
  }

  async function restore(serialized) {
    assertLive();
    if (typeof serialized !== "string" || serialized.length > 131072) throw new Error("seikka-world-session-save-invalid");
    let envelope;
    try { envelope = JSON.parse(serialized); } catch { throw new Error("seikka-world-session-save-invalid"); }
    if (!envelope || envelope.schema !== "astral.seikka.session.v1" || !envelope.progression ||
        !WORLD_IDS.includes(envelope.activeWorld) || !envelope.worldStates || typeof envelope.worldStates !== "object") {
      throw new Error("seikka-world-session-save-invalid");
    }
    const restoredProgression = deserializeSeikkaWorldState(JSON.stringify(envelope.progression));
    if (restoredProgression.activeWorld !== envelope.activeWorld) throw new Error("seikka-world-session-save-invalid");
    const restoredStates = cloneWorldStates(envelope.worldStates);
    for (const id of WORLD_IDS) {
      if (restoredStates[id] === null) continue;
      const module = await MODULES[id]();
      const definition = module[({ surface: "surfaceWorld", sky: "skyWorld", hell: "hellWorld" })[id]];
      if (!definition.validateState(restoredStates[id])) throw new Error("seikka-world-session-local-state-invalid");
    }
    const previousProgression = progression;
    const previousStates = cloneWorldStates(worldStates);
    progression = restoredProgression;
    for (const id of WORLD_IDS) worldStates[id] = restoredStates[id];
    try {
      if (envelope.activeWorld) await enter(envelope.activeWorld);
      return getSnapshot();
    } catch (error) {
      progression = previousProgression;
      for (const id of WORLD_IDS) worldStates[id] = previousStates[id];
      throw error;
    }
  }

  function saveToStorage(storage) {
    assertLive();
    if (!storage || typeof storage.setItem !== "function") throw new Error("seikka-world-session-storage-invalid");
    storage.setItem(storageKey, save());
    return true;
  }

  async function restoreFromStorage(storage) {
    assertLive();
    if (!storage || typeof storage.getItem !== "function") throw new Error("seikka-world-session-storage-invalid");
    const serialized = storage.getItem(storageKey);
    return serialized === null || serialized === undefined ? null : restore(serialized);
  }

  function dispose() {
    if (disposed) return;
    if (activeRuntime) {
      worldStates[activeWorld] = activeRuntime.getState();
      activeRuntime.dispose();
    }
    activeRuntime = null;
    activeWorld = null;
    disposed = true;
  }

  return Object.freeze({ enter, applyAction, getSnapshot, save, restore, saveToStorage, restoreFromStorage, dispose });
}
