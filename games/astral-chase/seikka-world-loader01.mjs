// Lazy world loader: importing one world does not import the other world implementations.
import { SEIKKA_WORLD_IDS, validateSeikkaWorldModule } from "./seikka-world-contract01.mjs";
const LOADERS = Object.freeze({
  surface: () => import("./seikka-world-surface01.mjs"),
  sky: () => import("./seikka-world-sky01.mjs"),
  hell: () => import("./seikka-world-hell01.mjs")
});
const EXPORTS = Object.freeze({ surface: "surfaceWorld", sky: "skyWorld", hell: "hellWorld" });
export async function loadSeikkaWorldModule(worldId) {
  if (!SEIKKA_WORLD_IDS.includes(worldId)) throw new Error("seikka-world-unknown");
  const namespace = await LOADERS[worldId]();
  const module = namespace[EXPORTS[worldId]];
  if (!validateSeikkaWorldModule(module) || module.id !== worldId) throw new Error("seikka-world-module-invalid");
  return module;
}
export function listSeikkaWorldModules() { return [...SEIKKA_WORLD_IDS]; }
