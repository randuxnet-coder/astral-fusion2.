import { defineSeikkaWorldModule, SEIKKA_WORLD_MODULE_CONTRACT } from "./seikka-world-contract01.mjs";
export const skyWorld = defineSeikkaWorldModule({
  contract: SEIKKA_WORLD_MODULE_CONTRACT, id: "sky", version: "0.1.0",
  features: ["floating-islands", "island-building", "flight", "airships", "sky-city", "weather", "ecosystems", "temples", "energy"],
  createInitialState: () => Object.freeze({ energyPlantOnline: false, islandGrowthLevel: 0, builtStructures: Object.freeze([]), discoveredIslands: Object.freeze([]) }),
  validateState: state => !!state && typeof state.energyPlantOnline === "boolean" &&
    Number.isSafeInteger(state.islandGrowthLevel) && state.islandGrowthLevel >= 0 &&
    Array.isArray(state.builtStructures) && state.builtStructures.every(x => typeof x === "string") &&
    Array.isArray(state.discoveredIslands) && state.discoveredIslands.every(x => typeof x === "string")
});
export function installSkyEnergyCore(state) {
  if (!skyWorld.validateState(state)) throw new Error("seikka-sky-state-invalid");
  if (state.energyPlantOnline) throw new Error("seikka-sky-core-already-installed");
  return Object.freeze({ ...state, energyPlantOnline: true });
}
export function growSkyIsland(state) {
  if (!skyWorld.validateState(state)) throw new Error("seikka-sky-state-invalid");
  if (!state.energyPlantOnline) throw new Error("seikka-sky-energy-locked");
  return Object.freeze({ ...state, islandGrowthLevel: state.islandGrowthLevel + 1 });
}
export function addSkyStructure(state, structureId) {
  if (!skyWorld.validateState(state) || typeof structureId !== "string" || !structureId.trim()) throw new Error("seikka-sky-structure-invalid");
  if (state.builtStructures.includes(structureId)) throw new Error("seikka-sky-structure-exists");
  return Object.freeze({ ...state, builtStructures: Object.freeze([...state.builtStructures, structureId]) });
}
