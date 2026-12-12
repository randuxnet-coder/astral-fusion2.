/**
 * Astral's single Babylon.js import boundary.
 * Keep package-specific imports here; adapters consume this namespace via
 * EngineFactory instead of importing Babylon classes independently.
 */
import { Engine } from "@babylonjs/core/Engines/engine.js";
import { WebGPUEngine } from "@babylonjs/core/Engines/webgpuEngine.js";

export const Babylon = Object.freeze({ Engine, WebGPUEngine });
