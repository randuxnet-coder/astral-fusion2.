// Runtime adapter contract. World packages own their geometry and state; the host only mounts assets.
export const SEIKKA_WORLD_RUNTIME_CONTRACT = "astral.seikka.world-runtime.v1";
export function defineSeikkaWorldRuntime(runtime) {
  if (!runtime || runtime.contract !== SEIKKA_WORLD_RUNTIME_CONTRACT ||
      !["surface","sky","hell"].includes(runtime.id) ||
      typeof runtime.build !== "function" || typeof runtime.mount !== "function" ||
      typeof runtime.unmount !== "function" || typeof runtime.dispose !== "function" ||
      typeof runtime.getState !== "function" || typeof runtime.setState !== "function") {
    throw new Error("seikka-world-runtime-contract-invalid");
  }
  return Object.freeze(runtime);
}
export function validateSeikkaWorldRuntime(runtime) {
  try {
    return !!runtime && runtime.contract === SEIKKA_WORLD_RUNTIME_CONTRACT &&
      ["surface","sky","hell"].includes(runtime.id) &&
      ["build","mount","unmount","dispose","getState","setState"].every(k => typeof runtime[k] === "function");
  } catch { return false; }
}
