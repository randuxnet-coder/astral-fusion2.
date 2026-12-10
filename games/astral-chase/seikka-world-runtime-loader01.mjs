// Each runtime adapter is imported only when its world is selected.
const LOADERS = Object.freeze({
  surface: () => import("./seikka-world-runtime-surface01.mjs"),
  sky: () => import("./seikka-world-runtime-sky01.mjs"),
  hell: () => import("./seikka-world-runtime-hell01.mjs")
});
const FACTORIES = Object.freeze({ surface: "createSurfaceWorldRuntime", sky: "createSkyWorldRuntime", hell: "createHellWorldRuntime" });
export async function createSeikkaWorldRuntime(worldId, dependencies = {}) {
  if (!Object.hasOwn(LOADERS, worldId)) throw new Error("seikka-world-unknown");
  const namespace = await LOADERS[worldId]();
  const factory = namespace[FACTORIES[worldId]];
  if (typeof factory !== "function") throw new Error("seikka-world-runtime-factory-missing");
  const runtime = factory(dependencies);
  if (runtime.id !== worldId) throw new Error("seikka-world-runtime-id-mismatch");
  return runtime;
}
