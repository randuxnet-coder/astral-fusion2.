// Neutral, versioned catalog descriptor for all reusable Astral 3D assets.
// Geometry/rig/material payloads remain in their owning model packages; this
// descriptor classifies the object and declares capabilities without flattening
// vehicles, props, environments, or living characters into one behavior model.
export const ASTRAL_OBJECT_SCHEMA = "astral.object.v1";
export const ASTRAL_OBJECT_CLASSES = Object.freeze({
  livingCharacter: "living-character", vehicle: "vehicle", prop: "fixed-prop",
  environmentCharacter: "environment-character", environment: "environment"
});
const CLASS_SET = new Set(Object.values(ASTRAL_OBJECT_CLASSES));
const ID_PATTERN = /^[a-z0-9][a-z0-9._-]{1,63}$/i;
const CONTROL_MODES = new Set(["waypoint", "gesture", "joystick", "vehicle-flight", "direct"]);
const MOTION_MODES = new Set(["none", "ground", "swim", "fly", "free-3d", "vehicle"]);
const clone = value => JSON.parse(JSON.stringify(value));

export function validateAstralObjectDescriptor(descriptor) {
  const errors = [];
  if (!descriptor || typeof descriptor !== "object" || Array.isArray(descriptor)) return { ok: false, errors: ["descriptor-not-object"] };
  if (descriptor.schema !== ASTRAL_OBJECT_SCHEMA) errors.push("schema");
  if (typeof descriptor.id !== "string" || !ID_PATTERN.test(descriptor.id)) errors.push("id");
  if (typeof descriptor.modelId !== "string" || !descriptor.modelId.trim()) errors.push("model-id");
  if (!Number.isInteger(descriptor.version) || descriptor.version < 1) errors.push("version");
  if (!CLASS_SET.has(descriptor.objectClass)) errors.push("object-class");
  if (typeof descriptor.displayName !== "string" || !descriptor.displayName.trim()) errors.push("display-name");

  const capabilities = Array.isArray(descriptor.capabilities) ? descriptor.capabilities : [];
  if (new Set(capabilities).size !== capabilities.length || capabilities.some(item =>
    typeof item !== "string" || !/^[a-z][a-z0-9-]{0,47}$/.test(item))) errors.push("capabilities");

  const motion = descriptor.motion;
  if (!motion || !MOTION_MODES.has(motion.mode)) errors.push("motion-mode");
  if (motion && motion.mode === "none" && motion.controllable === true) errors.push("static-object-controllable");
  if (motion && motion.controllable !== true && motion.controllable !== false) errors.push("motion-controllable");
  if (motion?.controllable === true && !capabilities.includes("player-control") && !capabilities.includes("ai-control")) errors.push("controllable-without-control-capability");
  if (motion?.mode === "vehicle" && descriptor.objectClass !== ASTRAL_OBJECT_CLASSES.vehicle) errors.push("vehicle-mode-class-mismatch");
  if (descriptor.objectClass === ASTRAL_OBJECT_CLASSES.vehicle && motion?.mode !== "vehicle") errors.push("vehicle-class-motion-mismatch");
  if (descriptor.objectClass === ASTRAL_OBJECT_CLASSES.environment && motion?.controllable === true) errors.push("environment-root-not-controllable");

  const controlModes = Array.isArray(descriptor.controlModes) ? descriptor.controlModes : [];
  if (new Set(controlModes).size !== controlModes.length || controlModes.some(mode => !CONTROL_MODES.has(mode))) errors.push("control-modes");
  if (motion?.controllable !== true && controlModes.length) errors.push("control-modes-on-non-controllable");
  if (motion?.controllable === true && !controlModes.length) errors.push("missing-control-mode");
  if (controlModes.includes("vehicle-flight") && (descriptor.objectClass !== ASTRAL_OBJECT_CLASSES.vehicle || !capabilities.includes("free-flight"))) errors.push("vehicle-flight-capability");

  const physics = descriptor.physics;
  if (!physics || typeof physics !== "object" || typeof physics.collision !== "boolean" ||
      !["static", "kinematic", "dynamic"].includes(physics.bodyType)) errors.push("physics");
  if (descriptor.objectClass === ASTRAL_OBJECT_CLASSES.prop && motion?.mode !== "none" && !capabilities.includes("movable")) errors.push("prop-motion-requires-movable-capability");

  const model = descriptor.model;
  if (!model || typeof model.geometryRef !== "string" || !model.geometryRef.trim() ||
      !["triangle-mesh", "composed-mesh"].includes(model.geometryType)) errors.push("model-reference");
  if (model?.rigRef != null && typeof model.rigRef !== "string") errors.push("rig-reference");
  if (model?.materialSetRef != null && typeof model.materialSetRef !== "string") errors.push("material-set-reference");

  if (descriptor.objectClass === ASTRAL_OBJECT_CLASSES.environment) {
    if (!Array.isArray(descriptor.contents)) errors.push("environment-contents");
    else if (descriptor.contents.some(id => typeof id !== "string" || !ID_PATTERN.test(id))) errors.push("environment-content-reference");
  } else if (descriptor.contents != null) errors.push("contents-only-for-environments");

  let bytes = Infinity;
  try { bytes = new TextEncoder().encode(JSON.stringify(descriptor)).byteLength; } catch {}
  if (bytes > 32768) errors.push("descriptor-too-large");
  return { ok: errors.length === 0, errors, bytes };
}

export function createAstralObjectDescriptor(input) {
  const descriptor = { ...clone(input), schema: ASTRAL_OBJECT_SCHEMA };
  const result = validateAstralObjectDescriptor(descriptor);
  if (!result.ok) throw new TypeError("invalid-astral-object:" + result.errors.join(","));
  return descriptor;
}
