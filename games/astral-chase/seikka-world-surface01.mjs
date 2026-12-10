import { defineSeikkaWorldModule, SEIKKA_WORLD_MODULE_CONTRACT } from "./seikka-world-contract01.mjs";
export const surfaceWorld = defineSeikkaWorldModule({
  contract: SEIKKA_WORLD_MODULE_CONTRACT, id: "surface", version: "0.1.0",
  features: ["3d-terrain", "villages", "forests", "rivers", "caves", "farming", "trade", "world-entry"],
  createInitialState: () => Object.freeze({ settlementLevel: 0, blueprintFound: false, seedCollected: false, discoveredPlaces: Object.freeze([]) }),
  validateState: state => !!state && Number.isSafeInteger(state.settlementLevel) && state.settlementLevel >= 0 &&
    typeof state.blueprintFound === "boolean" && typeof state.seedCollected === "boolean" &&
    Array.isArray(state.discoveredPlaces) && state.discoveredPlaces.every(x => typeof x === "string")
});
export function discoverSurfacePlace(state, placeId) {
  if (!surfaceWorld.validateState(state) || typeof placeId !== "string" || !placeId.trim()) throw new Error("seikka-surface-place-invalid");
  if (state.discoveredPlaces.includes(placeId)) return state;
  return Object.freeze({ ...state, discoveredPlaces: Object.freeze([...state.discoveredPlaces, placeId]) });
}
export function advanceSurfaceSettlement(state) {
  if (!surfaceWorld.validateState(state)) throw new Error("seikka-surface-state-invalid");
  return Object.freeze({ ...state, settlementLevel: state.settlementLevel + 1 });
}
