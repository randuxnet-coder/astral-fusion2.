import { createSeikkaWorldSession } from "./seikka-world-session01.mjs";

export function createSeikkaWorldGameSession({
  host,
  dependencies = {},
  storage,
  storageKey = "astral.seikka.session.v1",
  onChange = () => {},
  onError = () => {}
} = {}) {
  if (!storage || typeof storage.getItem !== "function" || typeof storage.setItem !== "function") {
    throw new Error("seikka-game-session-storage-required");
  }
  if (typeof onChange !== "function" || typeof onError !== "function") {
    throw new Error("seikka-game-session-callback-invalid");
  }
  const session = createSeikkaWorldSession({ host, dependencies, storageKey });
  let started = false;
  let disposed = false;
  let busy = false;

  function assertReady() {
    if (disposed) throw new Error("seikka-game-session-disposed");
    if (!started) throw new Error("seikka-game-session-not-started");
    if (busy) throw new Error("seikka-game-session-busy");
  }

  function publish(reason) {
    const snapshot = session.getSnapshot();
    onChange(Object.freeze({ reason, snapshot }));
    return snapshot;
  }

  async function run(operation) {
    if (disposed) throw new Error("seikka-game-session-disposed");
    if (busy) throw new Error("seikka-game-session-busy");
    busy = true;
    try {
      return await operation();
    } catch (error) {
      onError(error);
      throw error;
    } finally {
      busy = false;
    }
  }

  async function start() {
    if (disposed) throw new Error("seikka-game-session-disposed");
    if (started) throw new Error("seikka-game-session-already-started");
    return run(async () => {
      const restored = await session.restoreFromStorage(storage);
      if (!restored) await session.enter("surface");
      started = true;
      const snapshot = session.getSnapshot();
      session.saveToStorage(storage);
      onChange(Object.freeze({ reason: restored ? "restored" : "new-session", snapshot }));
      return snapshot;
    });
  }

  async function enterWorld(worldId) {
    assertReady();
    return run(async () => {
      await session.enter(worldId);
      session.saveToStorage(storage);
      return publish("world-entered");
    });
  }

  async function completeAction(actionId) {
    assertReady();
    return run(async () => {
      await session.applyAction(actionId);
      session.saveToStorage(storage);
      return publish("quest-action-completed");
    });
  }

  function getSnapshot() {
    assertReady();
    return session.getSnapshot();
  }

  function save() {
    assertReady();
    session.saveToStorage(storage);
    return session.save();
  }

  function dispose({ save: shouldSave = true } = {}) {
    if (disposed) return;
    if (shouldSave && started) session.saveToStorage(storage);
    session.dispose();
    disposed = true;
  }

  return Object.freeze({ start, enterWorld, completeAction, getSnapshot, save, dispose });
}
