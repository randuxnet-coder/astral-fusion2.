import { createSeikkaGridField } from "./seikka-art-field01.mjs";
import { buildSeikkaVolcano, createSeikkaEruption } from "./seikka-volcano01.mjs";
import { hellWorld } from "./seikka-world-hell01.mjs";
import { defineSeikkaWorldRuntime, SEIKKA_WORLD_RUNTIME_CONTRACT } from "./seikka-world-runtime-contract01.mjs";
export function createHellWorldRuntime({ terrainHeight, volcano = {}, lavaPath = [], eruption = {} } = {}) {
  if (typeof terrainHeight !== "function") throw new Error("seikka-hell-terrain-height-required");
  let state = hellWorld.createInitialState(), assets = null, mounted = null, disposed = false;
  const assertLive = () => { if (disposed) throw new Error("seikka-hell-runtime-disposed"); };
  return defineSeikkaWorldRuntime({
    contract: SEIKKA_WORLD_RUNTIME_CONTRACT, id: "hell",
    build() {
      assertLive();
      const field = createSeikkaGridField({ scene: "hell", terrainHeight });
      const authoredVolcano = buildSeikkaVolcano({ ...volcano, terrainHeight });
      const event = createSeikkaEruption({ ...eruption, vent: eruption.vent ?? authoredVolcano.vent, terrainHeight, flowPath: lavaPath });
      assets = Object.freeze({ schema: "astral.seikka.hell-region.v1", field, volcano: authoredVolcano, eruption: event });
      return assets;
    },
    mount(host) {
      assertLive(); if (!assets) throw new Error("seikka-hell-build-required");
      if (!host || typeof host.mountWorld !== "function") throw new Error("seikka-world-host-invalid");
      if (mounted) throw new Error("seikka-hell-already-mounted");
      host.mountWorld("hell", assets); mounted = host; return true;
    },
    unmount() { if (!mounted) return false; const host = mounted; mounted = null; if (typeof host.unmountWorld === "function") host.unmountWorld("hell"); return true; },
    getState() { assertLive(); return state; },
    setState(next) { assertLive(); if (!hellWorld.validateState(next)) throw new Error("seikka-hell-state-invalid"); state = next; return state; },
    dispose() { if (disposed) return; this.unmount(); assets = null; disposed = true; }
  });
}
