import { surfaceWorld } from "./seikka-world-surface01.mjs";
import { defineSeikkaWorldRuntime, SEIKKA_WORLD_RUNTIME_CONTRACT } from "./seikka-world-runtime-contract01.mjs";
export function createSurfaceWorldRuntime({ terrainAdapter } = {}) {
  if (!terrainAdapter || typeof terrainAdapter.buildRegion !== "function") throw new Error("seikka-surface-terrain-adapter-required");
  let state = surfaceWorld.createInitialState(), assets = null, mounted = null, disposed = false;
  const assertLive = () => { if (disposed) throw new Error("seikka-surface-runtime-disposed"); };
  return defineSeikkaWorldRuntime({
    contract: SEIKKA_WORLD_RUNTIME_CONTRACT, id: "surface",
    build() {
      assertLive();
      const region = terrainAdapter.buildRegion();
      if (!region || typeof region !== "object") throw new Error("seikka-surface-region-build-failed");
      assets = Object.freeze({ schema: "astral.seikka.surface-region.v1", region });
      return assets;
    },
    mount(host) {
      assertLive();
      if (!assets) throw new Error("seikka-surface-build-required");
      if (!host || typeof host.mountWorld !== "function") throw new Error("seikka-world-host-invalid");
      if (mounted) throw new Error("seikka-surface-already-mounted");
      host.mountWorld("surface", assets); mounted = host; return true;
    },
    unmount() { if (!mounted) return false; const host = mounted; mounted = null; if (typeof host.unmountWorld === "function") host.unmountWorld("surface"); return true; },
    getState() { assertLive(); return state; },
    setState(next) { assertLive(); if (!surfaceWorld.validateState(next)) throw new Error("seikka-surface-state-invalid"); state = next; return state; },
    dispose() { if (disposed) return; this.unmount(); assets = null; disposed = true; }
  });
}
