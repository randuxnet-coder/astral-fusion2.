// Shared contract for independently developed Seikka world modules.
export const SEIKKA_WORLD_MODULE_CONTRACT = "astral.seikka.world-module.v1";
export const SEIKKA_WORLD_IDS = Object.freeze(["surface", "sky", "hell"]);
export function defineSeikkaWorldModule(definition) {
  if (!definition || definition.contract !== SEIKKA_WORLD_MODULE_CONTRACT) throw new Error("seikka-world-contract-invalid");
  if (!SEIKKA_WORLD_IDS.includes(definition.id)) throw new Error("seikka-world-id-invalid");
  if (typeof definition.version !== "string" || !definition.version.trim()) throw new Error("seikka-world-version-invalid");
  if (typeof definition.createInitialState !== "function" || typeof definition.validateState !== "function") throw new Error("seikka-world-state-api-invalid");
  if (!Array.isArray(definition.features) || definition.features.some(x => typeof x !== "string")) throw new Error("seikka-world-features-invalid");
  return Object.freeze({ ...definition, features: Object.freeze([...definition.features]) });
}
export function validateSeikkaWorldModule(module) {
  try {
    if (!module || module.contract !== SEIKKA_WORLD_MODULE_CONTRACT || !SEIKKA_WORLD_IDS.includes(module.id) ||
        typeof module.version !== "string" || !module.version.trim() ||
        typeof module.createInitialState !== "function" || typeof module.validateState !== "function" ||
        !Array.isArray(module.features) || !module.features.every(x => typeof x === "string")) return false;
    return module.validateState(module.createInitialState()) === true;
  } catch { return false; }
}
