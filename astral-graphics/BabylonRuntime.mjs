/**
 * Astral's single Babylon.js import boundary.
 * Keep package-specific imports here; adapters consume this namespace via
 * EngineFactory instead of importing Babylon classes independently.
 */
import { Engine } from "@babylonjs/core/Engines/engine";
import { WebGPUEngine } from "@babylonjs/core/Engines/webgpuEngine";

export const Babylon = Object.freeze({ Engine, WebGPUEngine });
