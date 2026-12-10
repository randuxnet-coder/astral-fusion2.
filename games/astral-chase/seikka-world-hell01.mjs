import { defineSeikkaWorldModule, SEIKKA_WORLD_MODULE_CONTRACT } from "./seikka-world-contract01.mjs";
export const hellWorld = defineSeikkaWorldModule({
  contract: SEIKKA_WORLD_MODULE_CONTRACT, id: "hell", version: "0.1.0",
  features: ["volcanoes", "lava", "caves", "heat-hazards", "rare-minerals", "eruption-events", "energy-cores"],
  createInitialState: () => Object.freeze({ coreRecovered: false, eruptionCount: 0, discoveredCaves: Object.freeze([]) }),
  validateState: state => !!state && typeof state.coreRecovered === "boolean" &&
    Number.isSafeInteger(state.eruptionCount) && state.eruptionCount >= 0 &&
    Array.isArray(state.discoveredCaves) && state.discoveredCaves.every(x => typeof x === "string")
});
export function recordHellEruption(state) {
  if (!hellWorld.validateState(state)) throw new Error("seikka-hell-state-invalid");
  return Object.freeze({ ...state, eruptionCount: state.eruptionCount + 1 });
}
export function recoverHellCore(state) {
  if (!hellWorld.validateState(state)) throw new Error("seikka-hell-state-invalid");
  if (state.coreRecovered) throw new Error("seikka-hell-core-already-recovered");
  return Object.freeze({ ...state, coreRecovered: true });
}
export function discoverHellCave(state, caveId) {
  if (!hellWorld.validateState(state) || typeof caveId !== "string" || !caveId.trim()) throw new Error("seikka-hell-cave-invalid");
  if (state.discoveredCaves.includes(caveId)) return state;
  return Object.freeze({ ...state, discoveredCaves: Object.freeze([...state.discoveredCaves, caveId]) });
}
