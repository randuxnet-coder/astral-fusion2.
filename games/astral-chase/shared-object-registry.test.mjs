import test from "node:test";
import assert from "node:assert/strict";
import { ASTRAL_OBJECT_CLASSES, createAstralObjectDescriptor } from "./shared-object-catalog.mjs";
import { SHARED_CHARACTER_SCHEMA, SHARED_CHARACTER_COORDINATES } from "./shared-character-contract.mjs";
import {
  ASTRAL_OBJECT_REGISTRY_KEY, ASTRAL_OBJECT_REGISTRY_BACKUP_KEY,
  createAstralObjectRegistry, validateAstralObjectRegistry, checksumAstralAsset,
  stageAstralObjectVersion, approveAstralObjectVersion, rollbackAstralObjectVersion,
  getApprovedAstralObjectVersion, writeAstralObjectRegistry, readAstralObjectRegistry,
  restoreAstralObjectRegistry, PUPU_GALLERY_ASSET_REF, stagePupuRuntimePacket,
  registerStoredPupuRuntimePacket, verifyPupuGalleryAsset
} from "./shared-object-registry.mjs";

const asset = version => ({ schema: "test-pupu-mesh", version, meshParts: [{ id: "body", vertices: 3 }] });
const validateAsset = value => ({ ok: value?.schema === "test-pupu-mesh" && Number.isInteger(value.version) && Array.isArray(value.meshParts) });
const descriptor = version => createAstralObjectDescriptor({
  id: "astral-pupu", modelId: "pupu-shared-mesh", version,
  objectClass: ASTRAL_OBJECT_CLASSES.livingCharacter, displayName: "Pupu",
  capabilities: ["player-control", "ai-control", "ground-movement"],
  motion: { mode: "ground", controllable: true },
  controlModes: ["waypoint", "gesture", "joystick"],
  physics: { collision: true, bodyType: "dynamic" },
  model: { geometryRef: "local-storage:astral.character.shared-mesh.pupu.v1", geometryType: "triangle-mesh", rigRef: "shared-rig:pupu", materialSetRef: "shared-materials:pupu" }
});
const stage = (registry, version) => stageAstralObjectVersion(registry, descriptor(version), asset(version), {
  assetRef: "local-storage:astral.character.shared-mesh.pupu.v1", validateAsset
});

test("creates and validates an empty versioned gallery registry", () => {
  const registry = createAstralObjectRegistry();
  assert.deepEqual(validateAstralObjectRegistry(registry), { ok: true, errors: [] });
  assert.equal(registry.revision, 0);
  assert.deepEqual(registry.entries, []);
});

test("registers Pupu as a candidate without selecting or changing an approved model", () => {
  const registry = stage(createAstralObjectRegistry(), 1);
  const entry = registry.entries[0];
  assert.equal(entry.objectId, "astral-pupu");
  assert.equal(entry.versions[0].status, "candidate");
  assert.equal(entry.approvedVersion, null);
  assert.equal(getApprovedAstralObjectVersion(registry, "astral-pupu").reason, "no-approved-version");
  assert.equal(registry.revision, 1);
});

test("rejects duplicate and non-increasing versions and invalid assets", () => {
  const first = stage(createAstralObjectRegistry(), 1);
  assert.throws(() => stage(first, 1), /version-already-exists/);
  assert.throws(() => stage(first, 1), /version-already-exists/);
  assert.throws(() => stageAstralObjectVersion(createAstralObjectRegistry(), descriptor(1), asset(1), {
    assetRef: "wrong-ref", validateAsset
  }), /asset-ref-mismatch/);
  assert.throws(() => stageAstralObjectVersion(createAstralObjectRegistry(), descriptor(1), { bad: true }, {
    assetRef: "local-storage:astral.character.shared-mesh.pupu.v1", validateAsset
  }), /asset-invalid/);
});

test("approval requires a passing compatibility check and preserves candidate on failure", () => {
  const candidate = stage(createAstralObjectRegistry(), 1);
  assert.throws(() => approveAstralObjectVersion(candidate, "astral-pupu", 1, () => false), /compatibility-check-failed/);
  assert.equal(candidate.entries[0].versions[0].status, "candidate");
  const approved = approveAstralObjectVersion(candidate, "astral-pupu", 1, item => item.checksum.startsWith("fnv1a32:"));
  assert.equal(approved.entries[0].approvedVersion, 1);
  assert.equal(approved.entries[0].versions[0].status, "approved");
  assert.equal(getApprovedAstralObjectVersion(approved, "astral-pupu").version.version, 1);
});

test("new candidate does not replace approved version until explicit approval", () => {
  let registry = stage(createAstralObjectRegistry(), 1);
  registry = approveAstralObjectVersion(registry, "astral-pupu", 1, () => true);
  registry = stage(registry, 2);
  assert.equal(getApprovedAstralObjectVersion(registry, "astral-pupu").version.version, 1);
  registry = approveAstralObjectVersion(registry, "astral-pupu", 2, () => true);
  assert.equal(getApprovedAstralObjectVersion(registry, "astral-pupu").version.version, 2);
  assert.equal(registry.entries[0].versions.find(item => item.version === 1).status, "superseded");
});

test("rollback returns to the previous approved version without deleting newer packages", () => {
  let registry = stage(createAstralObjectRegistry(), 1);
  registry = approveAstralObjectVersion(registry, "astral-pupu", 1, () => true);
  registry = stage(registry, 2);
  registry = approveAstralObjectVersion(registry, "astral-pupu", 2, () => true);
  const result = rollbackAstralObjectVersion(registry, "astral-pupu");
  assert.equal(result.ok, true);
  assert.equal(result.restoredVersion, 1);
  assert.equal(getApprovedAstralObjectVersion(result.registry, "astral-pupu").version.version, 1);
  assert.equal(result.registry.entries[0].versions.length, 2);
  assert.equal(result.registry.entries[0].versions.find(item => item.version === 2).status, "superseded");
});

test("registry rejects duplicate object IDs, multiple approved versions and bad history", () => {
  const one = stage(createAstralObjectRegistry(), 1);
  const duplicate = { ...one, entries: [...one.entries, one.entries[0]] };
  assert.equal(validateAstralObjectRegistry(duplicate).ok, false);
  let approved = approveAstralObjectVersion(one, "astral-pupu", 1, () => true);
  approved.entries[0].versions.push({ ...approved.entries[0].versions[0], version: 2, descriptor: descriptor(2) });
  assert.equal(validateAstralObjectRegistry(approved).ok, false);
});

test("asset checksums are stable regardless of object key order", () => {
  assert.equal(checksumAstralAsset({ b: 2, a: 1 }), checksumAstralAsset({ a: 1, b: 2 }));
});

test("registry persistence reads back, backs up and restores validated snapshots", () => {
  const values = new Map();
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
  let registry = stage(createAstralObjectRegistry(), 1);
  assert.equal(writeAstralObjectRegistry(storage, registry).ok, true);
  assert.equal(readAstralObjectRegistry(storage).registry.entries[0].objectId, "astral-pupu");
  registry = approveAstralObjectVersion(registry, "astral-pupu", 1, () => true);
  assert.equal(writeAstralObjectRegistry(storage, registry).backup, true);
  assert.equal(JSON.parse(values.get(ASTRAL_OBJECT_REGISTRY_BACKUP_KEY)).entries[0].versions[0].status, "candidate");
  assert.equal(readAstralObjectRegistry(storage).registry.entries[0].approvedVersion, 1);
  assert.equal(restoreAstralObjectRegistry(storage).ok, true);
  assert.equal(readAstralObjectRegistry(storage).registry.entries[0].approvedVersion, null);
  assert.equal(values.has(ASTRAL_OBJECT_REGISTRY_KEY), true);
});

test("registry storage refuses invalid data and reports empty storage without inventing approvals", () => {
  const storage = { getItem: () => null, setItem() {} };
  assert.equal(readAstralObjectRegistry(storage).empty, true);
  assert.throws(() => writeAstralObjectRegistry(storage, { schema: "bad" }), /registry-invalid/);
});


test("refuses rollback when Pupu has only one approved version", () => {
  let registry = stage(createAstralObjectRegistry(), 1);
  registry = approveAstralObjectVersion(registry, "astral-pupu", 1, () => true);
  const result = rollbackAstralObjectVersion(registry, "astral-pupu");
  assert.equal(result.ok, false);
  assert.equal(result.reason, "no-previous-approved-version");
  assert.equal(getApprovedAstralObjectVersion(result.registry, "astral-pupu").version.version, 1);
});


const realPupuPacket = () => ({
  schema: SHARED_CHARACTER_SCHEMA, characterId: "astral-pupu",
  modelId: "astral-pupu-anatomy", version: 1,
  coordinateSystem: SHARED_CHARACTER_COORDINATES,
  rig: { joints: [{
    id: "root", parent: null, bindPosition: [0,0,0], bindRotation: [0,0,0,1],
    bindScale: [1,1,1], inverseBindMatrix: [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
  }] },
  materials: [{ id: "fur", baseColor: [.8,.7,.6,1], roughness: .8, metallic: 0, textures: [] }],
  meshParts: [{ id: "body", materialId: "fur",
    vertices: [[0,0,0],[1,0,0],[0,1,0]], triangles: [[0,1,2]],
    normals: [[0,0,1],[0,0,1],[0,0,1]], uvs: [[0,0],[1,0],[0,1]],
    skinWeights: Array.from({length:3},()=>[{jointId:"root",weight:1}]) }],
  animationBindings: [],
  source: { project: "liitutaulu", modelId: "pupu-body03", version: 3, checksum: "source:pupu-fixture" }
});
const memoryStorage = () => {
  const values = new Map();
  return { getItem: key => values.get(key) ?? null, setItem: (key,value) => values.set(key,value),
    removeItem: key => values.delete(key), values };
};

test("stages the actual shared Pupu mesh packet as a gallery candidate without approving it", () => {
  const packet = realPupuPacket();
  let registry = stagePupuRuntimePacket(createAstralObjectRegistry(), packet);
  const entry = registry.entries.find(item => item.objectId === "astral-pupu");
  assert.equal(entry.versions.length, 1);
  assert.equal(entry.versions[0].status, "candidate");
  assert.equal(entry.versions[0].assetRef, PUPU_GALLERY_ASSET_REF);
  assert.equal(entry.versions[0].checksum, checksumAstralAsset(packet));
  assert.equal(entry.versions[0].descriptor.model.modelId, packet.modelId);
  assert.equal(entry.versions[0].descriptor.objectClass, ASTRAL_OBJECT_CLASSES.livingCharacter);
  assert.equal(entry.approvedVersion, null);
});

test("rejects non-Pupu or invalid shared packets at the gallery adapter boundary", () => {
  const wrong = realPupuPacket();
  wrong.characterId = "astral-fox";
  assert.throws(() => stagePupuRuntimePacket(createAstralObjectRegistry(), wrong), /identity-mismatch/);
  const invalid = realPupuPacket();
  invalid.meshParts[0].triangles = [[0,1,9]];
  assert.throws(() => stagePupuRuntimePacket(createAstralObjectRegistry(), invalid), /packet-invalid/);
});

test("real Pupu packet verification detects changed or missing geometry after registration", () => {
  const storage = memoryStorage(), packet = realPupuPacket();
  storage.setItem(PUPU_GALLERY_ASSET_REF.replace("local-storage:", ""), JSON.stringify(packet));
  const result = registerStoredPupuRuntimePacket(storage);
  assert.equal(result.ok, true);
  assert.equal(result.status, "candidate");
  assert.equal(result.approvedVersion, null);
  assert.equal(verifyPupuGalleryAsset(storage, result.version).ok, true);
  const changed = { ...packet, meshParts: packet.meshParts.map(part => ({ ...part, vertices: [[0,0,0],[2,0,0],[0,1,0]] })) };
  storage.setItem(PUPU_GALLERY_ASSET_REF.replace("local-storage:", ""), JSON.stringify(changed));
  assert.equal(verifyPupuGalleryAsset(storage, result.version).reason, "shared-pupu-packet-changed");
});

test("re-registering identical Pupu geometry is rejected; changed geometry gets next candidate version", () => {
  const storage = memoryStorage(), packet = realPupuPacket();
  const key = PUPU_GALLERY_ASSET_REF.replace("local-storage:", "");
  storage.setItem(key, JSON.stringify(packet));
  const first = registerStoredPupuRuntimePacket(storage);
  assert.equal(first.ok, true);
  assert.equal(registerStoredPupuRuntimePacket(storage).reason, "pupu-gallery-content-already-registered");
  const changed = { ...packet, meshParts: packet.meshParts.map(part => ({ ...part, vertices: [[0,0,0],[1.2,0,0],[0,1,0]] })) };
  storage.setItem(key, JSON.stringify(changed));
  const second = registerStoredPupuRuntimePacket(storage);
  assert.equal(second.ok, true);
  assert.equal(second.version, first.version + 1);
  assert.equal(second.status, "candidate");
  assert.equal(second.approvedVersion, null);
});

test("stored Pupu registration refuses to create a registry entry when no real mesh packet exists", () => {
  const storage = memoryStorage();
  assert.equal(registerStoredPupuRuntimePacket(storage).reason, "shared-pupu-packet-missing");
  assert.equal(storage.getItem("astral.object.gallery.registry.v1"), null);
});
