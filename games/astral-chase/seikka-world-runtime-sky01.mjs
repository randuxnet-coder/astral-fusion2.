import { createSeikkaGridField } from "./seikka-art-field01.mjs";
import { skyWorld } from "./seikka-world-sky01.mjs";
import { defineSeikkaWorldRuntime, SEIKKA_WORLD_RUNTIME_CONTRACT } from "./seikka-world-runtime-contract01.mjs";
export function createSkyWorldRuntime({ terrainHeight, waterZones = [], islands = [], stairs = [] } = {}) {
  if (typeof terrainHeight !== "function") throw new Error("seikka-sky-terrain-height-required");
  let state = skyWorld.createInitialState(), assets = null, mounted = null, disposed = false;
  const assertLive = () => { if (disposed) throw new Error("seikka-sky-runtime-disposed"); };
  return defineSeikkaWorldRuntime({
    contract: SEIKKA_WORLD_RUNTIME_CONTRACT, id: "sky",
    build() {
      assertLive();
      const field = createSeikkaGridField({ scene: "heaven", terrainHeight, waterZones, islands, stairs });
      assets = Object.freeze({ schema: "astral.seikka.sky-region.v1", field, start: field.startWorld, exit: field.exitWorld });
      return assets;
    },
    mount(host) {
      assertLive(); if (!assets) throw new Error("seikka-sky-build-required");
      if (!host || typeof host.mountWorld !== "function") throw new Error("seikka-world-host-invalid");
      if (mounted) throw new Error("seikka-sky-already-mounted");
      host.mountWorld("sky", assets); mounted = host; return true;
    },
    unmount() { if (!mounted) return false; const host = mounted; mounted = null; if (typeof host.unmountWorld === "function") host.unmountWorld("sky"); return true; },
    getState() { assertLive(); return state; },
    setState(next) { assertLive(); if (!skyWorld.validateState(next)) throw new Error("seikka-sky-state-invalid"); state = next; return state; },
    dispose() { if (disposed) return; this.unmount(); assets = null; disposed = true; }
  });
}
