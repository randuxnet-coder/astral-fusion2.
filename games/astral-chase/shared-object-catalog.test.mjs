import test from "node:test";
import assert from "node:assert/strict";
import { ASTRAL_OBJECT_SCHEMA, ASTRAL_OBJECT_CLASSES, createAstralObjectDescriptor, validateAstralObjectDescriptor } from "./shared-object-catalog.mjs";

const base = (overrides = {}) => ({
  schema: ASTRAL_OBJECT_SCHEMA, id: "astral-pupu", modelId: "pupu-model-v1", version: 1,
  objectClass: ASTRAL_OBJECT_CLASSES.livingCharacter, displayName: "Pupu",
  capabilities: ["player-control", "ai-control", "ground-movement"],
  motion: { mode: "ground", controllable: true }, controlModes: ["waypoint", "gesture", "joystick"],
  physics: { collision: true, bodyType: "dynamic" },
  model: { geometryRef: "library:pupu:v1", geometryType: "triangle-mesh", rigRef: "rig:pupu:v1", materialSetRef: "materials:pupu:v1" },
  ...overrides
});

test("accepts a living character with common controls", () => assert.equal(validateAstralObjectDescriptor(base()).ok, true));

test("accepts a freely flyable vehicle independently of character classes", () => {
  const ufo = base({
    id: "astral-ufo", modelId: "ufo-model-v1", objectClass: ASTRAL_OBJECT_CLASSES.vehicle, displayName: "UFO",
    capabilities: ["player-control", "free-flight", "hover", "landing"],
    motion: { mode: "vehicle", controllable: true }, controlModes: ["vehicle-flight"],
    physics: { collision: true, bodyType: "kinematic" },
    model: { geometryRef: "library:ufo:v1", geometryType: "composed-mesh" }
  });
  assert.equal(validateAstralObjectDescriptor(ufo).ok, true);
});

test("accepts fixed props and composed environments", () => {
  const prop = base({
    id: "astral-magic-chest", modelId: "chest-v1", objectClass: ASTRAL_OBJECT_CLASSES.prop,
    displayName: "Taika-arkku", capabilities: ["interactable"],
    motion: { mode: "none", controllable: false }, controlModes: [],
    physics: { collision: true, bodyType: "static" },
    model: { geometryRef: "library:chest:v1", geometryType: "composed-mesh" }
  });
  const environment = base({
    id: "astral-shark-pool", modelId: "shark-pool-v1", objectClass: ASTRAL_OBJECT_CLASSES.environment,
    displayName: "Haiallas", capabilities: ["water-volume", "navigation-boundary"],
    motion: { mode: "none", controllable: false }, controlModes: [],
    physics: { collision: true, bodyType: "static" },
    model: { geometryRef: "library:shark-pool:v1", geometryType: "composed-mesh" },
    contents: ["astral-shark", "astral-rocks"]
  });
  assert.equal(validateAstralObjectDescriptor(prop).ok, true);
  assert.equal(validateAstralObjectDescriptor(environment).ok, true);
});

test("rejects vehicle flight without vehicle class and capability", () => {
  const result = validateAstralObjectDescriptor(base({ controlModes: ["vehicle-flight"] }));
  assert.equal(result.ok, false);
  assert.ok(result.errors.includes("vehicle-flight-capability"));
});

test("rejects a static prop that is accidentally marked controllable", () => {
  const invalid = base({
    objectClass: ASTRAL_OBJECT_CLASSES.prop, capabilities: ["interactable"],
    motion: { mode: "none", controllable: true }, controlModes: ["joystick"]
  });
  const result = validateAstralObjectDescriptor(invalid);
  assert.equal(result.ok, false);
  assert.ok(result.errors.includes("static-object-controllable"));
});

test("rejects missing model references, duplicate controls and bad environment references", () => {
  const invalid = base({
    controlModes: ["joystick", "joystick"], model: { geometryRef: "", geometryType: "triangle-mesh" },
    objectClass: ASTRAL_OBJECT_CLASSES.environment, contents: ["valid-id", "../unsafe"]
  });
  const result = validateAstralObjectDescriptor(invalid);
  assert.equal(result.ok, false);
  assert.ok(result.errors.includes("control-modes"));
  assert.ok(result.errors.includes("model-reference"));
  assert.ok(result.errors.includes("environment-content-reference"));
});

test("factory adds schema and refuses invalid data", () => {
  const { schema, ...input } = base();
  assert.equal(createAstralObjectDescriptor(input).schema, ASTRAL_OBJECT_SCHEMA);
  assert.throws(() => createAstralObjectDescriptor({ id: "bad" }), /invalid-astral-object/);
});
