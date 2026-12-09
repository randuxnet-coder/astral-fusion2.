// Versioned registry for the shared Astral 3D object gallery.
// This module is deliberately storage- and renderer-neutral: registering a candidate
// never changes the active Pupupeli model. Activation is an explicit approval step.
import { ASTRAL_OBJECT_CLASSES, createAstralObjectDescriptor, validateAstralObjectDescriptor } from "./shared-object-catalog.mjs";
import { validateSharedCharacterPacket } from "./shared-character-contract.mjs";

export const ASTRAL_OBJECT_REGISTRY_SCHEMA = "astral.object-registry.v1";
export const ASTRAL_OBJECT_REGISTRY_KEY = "astral.object.gallery.registry.v1";
export const ASTRAL_OBJECT_REGISTRY_BACKUP_KEY = "astral.object.gallery.registry.backup.v1";

const clone = value => JSON.parse(JSON.stringify(value));
const isObject = value => !!value && typeof value === "object" && !Array.isArray(value);
const canonical = value => {
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (isObject(value)) return "{" + Object.keys(value).sort().map(key => JSON.stringify(key) + ":" + canonical(value[key])).join(",") + "}";
  return JSON.stringify(value);
};
export function checksumAstralAsset(value) {
  const input = canonical(value);
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return "fnv1a32:" + (hash >>> 0).toString(16).padStart(8, "0");
}

export function createAstralObjectRegistry() {
  return { schema: ASTRAL_OBJECT_REGISTRY_SCHEMA, revision: 0, entries: [] };
}

export function validateAstralObjectRegistry(registry) {
  const errors = [];
  if (!isObject(registry) || registry.schema !== ASTRAL_OBJECT_REGISTRY_SCHEMA) {
    return { ok: false, errors: ["registry-schema"] };
  }
  if (!Number.isInteger(registry.revision) || registry.revision < 0) errors.push("registry-revision");
  if (!Array.isArray(registry.entries)) errors.push("registry-entries");
  const entries = Array.isArray(registry.entries) ? registry.entries : [];
  const ids = new Set();
  for (const entry of entries) {
    if (!isObject(entry) || typeof entry.objectId !== "string" || ids.has(entry.objectId)) {
      errors.push("registry-object-id"); continue;
    }
    ids.add(entry.objectId);
    if (!Array.isArray(entry.versions) || !entry.versions.length) errors.push("registry-versions");
    const versions = Array.isArray(entry.versions) ? entry.versions : [];
    const versionNumbers = new Set();
    for (const version of versions) {
      if (!Number.isInteger(version.version) || version.version < 1 || versionNumbers.has(version.version)) errors.push("registry-version-number");
      versionNumbers.add(version.version);
      if (!["candidate", "approved", "superseded"].includes(version.status)) errors.push("registry-version-status");
      if (typeof version.assetRef !== "string" || !version.assetRef.trim()) errors.push("registry-asset-ref");
      if (typeof version.checksum !== "string" || !/^fnv1a32:[0-9a-f]{8}$/.test(version.checksum)) errors.push("registry-checksum");
      const descriptorResult = validateAstralObjectDescriptor(version.descriptor);
      if (!descriptorResult.ok) errors.push("registry-descriptor:" + descriptorResult.errors.join(","));
      if (version.descriptor?.id !== entry.objectId || version.descriptor?.version !== version.version) errors.push("registry-descriptor-identity");
    }
    const approved = versions.filter(item => item.status === "approved");
    if (approved.length > 1) errors.push("registry-multiple-approved");
    if ((entry.approvedVersion == null && approved.length) ||
        (entry.approvedVersion != null && (!approved.some(item => item.version === entry.approvedVersion)))) errors.push("registry-approved-pointer");
    if (!Array.isArray(entry.approvalHistory) || entry.approvalHistory.some(v => !Number.isInteger(v) || !versionNumbers.has(v))) errors.push("registry-approval-history");
    if (entry.approvedVersion != null && entry.approvalHistory?.at(-1) !== entry.approvedVersion) errors.push("registry-history-head");
  }
  return { ok: errors.length === 0, errors };
}

export function stageAstralObjectVersion(registry, descriptor, asset, options = {}) {
  const registryCheck = validateAstralObjectRegistry(registry);
  if (!registryCheck.ok) throw new TypeError("invalid-astral-object-registry:" + registryCheck.errors.join(","));
  const descriptorCheck = validateAstralObjectDescriptor(descriptor);
  if (!descriptorCheck.ok) throw new TypeError("invalid-astral-object-descriptor:" + descriptorCheck.errors.join(","));
  if (asset == null || typeof asset !== "object") throw new TypeError("astral-object-asset-required");
  if (typeof options.validateAsset !== "function" || !options.validateAsset(asset)?.ok) throw new TypeError("astral-object-asset-invalid");
  const assetRef = options.assetRef;
  if (typeof assetRef !== "string" || !assetRef.trim()) throw new TypeError("astral-object-asset-ref-required");
  if (descriptor.model?.geometryRef !== assetRef) throw new TypeError("astral-object-asset-ref-mismatch");
  const entries = clone(registry.entries);
  let entry = entries.find(item => item.objectId === descriptor.id);
  if (!entry) {
    entry = { objectId: descriptor.id, approvedVersion: null, approvalHistory: [], versions: [] };
    entries.push(entry);
  }
  if (entry.versions.some(item => item.version === descriptor.version)) throw new Error("astral-object-version-already-exists");
  const highest = entry.versions.reduce((max, item) => Math.max(max, item.version), 0);
  if (descriptor.version <= highest) throw new Error("astral-object-version-must-increase");
  entry.versions.push({
    version: descriptor.version, status: "candidate", descriptor: clone(descriptor),
    assetRef, checksum: checksumAstralAsset(asset), stagedAt: options.stagedAt || null
  });
  const next = { schema: registry.schema, revision: registry.revision + 1, entries };
  const checked = validateAstralObjectRegistry(next);
  if (!checked.ok) throw new TypeError("staged-registry-invalid:" + checked.errors.join(","));
  return next;
}

export function approveAstralObjectVersion(registry, objectId, version, compatibilityCheck) {
  const checked = validateAstralObjectRegistry(registry);
  if (!checked.ok) throw new TypeError("invalid-astral-object-registry:" + checked.errors.join(","));
  if (typeof compatibilityCheck !== "function") throw new TypeError("compatibility-check-required");
  const entries = clone(registry.entries);
  const entry = entries.find(item => item.objectId === objectId);
  if (!entry) throw new Error("astral-object-not-found");
  const candidate = entry.versions.find(item => item.version === version);
  if (!candidate) throw new Error("astral-object-version-not-found");
  if (candidate.status === "approved") return clone(registry);
  if (candidate.status !== "candidate") throw new Error("astral-object-version-not-candidate");
  const result = compatibilityCheck(clone(candidate));
  if (result !== true && result?.ok !== true) throw new Error("astral-object-compatibility-check-failed");
  for (const item of entry.versions) if (item.status === "approved") item.status = "superseded";
  candidate.status = "approved";
  entry.approvedVersion = version;
  entry.approvalHistory = [...entry.approvalHistory.filter(value => value !== version), version];
  const next = { schema: registry.schema, revision: registry.revision + 1, entries };
  const finalCheck = validateAstralObjectRegistry(next);
  if (!finalCheck.ok) throw new TypeError("approved-registry-invalid:" + finalCheck.errors.join(","));
  return next;
}

export function rollbackAstralObjectVersion(registry, objectId) {
  const checked = validateAstralObjectRegistry(registry);
  if (!checked.ok) throw new TypeError("invalid-astral-object-registry:" + checked.errors.join(","));
  const entries = clone(registry.entries);
  const entry = entries.find(item => item.objectId === objectId);
  if (!entry) throw new Error("astral-object-not-found");
  if (entry.approvalHistory.length < 2) return { ok: false, reason: "no-previous-approved-version", registry: clone(registry) };
  const history = [...entry.approvalHistory];
  const targetVersion = history[history.length - 2];
  const current = entry.versions.find(item => item.version === entry.approvedVersion);
  const target = entry.versions.find(item => item.version === targetVersion);
  if (!target || target.status === "candidate") return { ok: false, reason: "previous-version-unavailable", registry: clone(registry) };
  if (current) current.status = "superseded";
  target.status = "approved";
  entry.approvedVersion = targetVersion;
  entry.approvalHistory = history.slice(0, -1);
  const next = { schema: registry.schema, revision: registry.revision + 1, entries };
  const finalCheck = validateAstralObjectRegistry(next);
  if (!finalCheck.ok) throw new TypeError("rollback-registry-invalid:" + finalCheck.errors.join(","));
  return { ok: true, registry: next, restoredVersion: targetVersion };
}

export function getApprovedAstralObjectVersion(registry, objectId) {
  const checked = validateAstralObjectRegistry(registry);
  if (!checked.ok) return { ok: false, reason: "registry-invalid", errors: checked.errors };
  const entry = registry.entries.find(item => item.objectId === objectId);
  if (!entry || entry.approvedVersion == null) return { ok: false, reason: "no-approved-version" };
  const version = entry.versions.find(item => item.version === entry.approvedVersion);
  return version ? { ok: true, version: clone(version) } : { ok: false, reason: "approved-version-missing" };
}

export function writeAstralObjectRegistry(storage, registry) {
  if (!storage?.getItem || !storage?.setItem) throw new Error("astral-object-registry-storage-unavailable");
  const checked = validateAstralObjectRegistry(registry);
  if (!checked.ok) throw new Error("astral-object-registry-invalid:" + checked.errors.join(","));
  const raw = JSON.stringify(registry);
  const previous = storage.getItem(ASTRAL_OBJECT_REGISTRY_KEY);
  if (previous != null) storage.setItem(ASTRAL_OBJECT_REGISTRY_BACKUP_KEY, previous);
  storage.setItem(ASTRAL_OBJECT_REGISTRY_KEY, raw);
  const readback = storage.getItem(ASTRAL_OBJECT_REGISTRY_KEY);
  let parsed;
  try { parsed = JSON.parse(readback); } catch { parsed = null; }
  if (readback !== raw || !validateAstralObjectRegistry(parsed).ok) {
    if (previous == null) storage.removeItem?.(ASTRAL_OBJECT_REGISTRY_KEY);
    else storage.setItem(ASTRAL_OBJECT_REGISTRY_KEY, previous);
    throw new Error("astral-object-registry-readback-failed");
  }
  return { ok: true, revision: registry.revision, backup: previous != null };
}

export function readAstralObjectRegistry(storage) {
  if (!storage?.getItem) return { ok: false, reason: "storage-unavailable" };
  try {
    const raw = storage.getItem(ASTRAL_OBJECT_REGISTRY_KEY);
    if (!raw) return { ok: true, registry: createAstralObjectRegistry(), empty: true };
    const registry = JSON.parse(raw), checked = validateAstralObjectRegistry(registry);
    return checked.ok ? { ok: true, registry: clone(registry), empty: false } :
      { ok: false, reason: "registry-invalid", errors: checked.errors };
  } catch (error) {
    return { ok: false, reason: "registry-read-failed", errors: [String(error?.message || error)] };
  }
}

export function restoreAstralObjectRegistry(storage) {
  if (!storage?.getItem || !storage?.setItem) throw new Error("astral-object-registry-storage-unavailable");
  const backup = storage.getItem(ASTRAL_OBJECT_REGISTRY_BACKUP_KEY);
  if (!backup) return { ok: false, reason: "rollback-not-available" };
  let registry;
  try { registry = JSON.parse(backup); } catch { return { ok: false, reason: "backup-invalid" }; }
  if (!validateAstralObjectRegistry(registry).ok) return { ok: false, reason: "backup-invalid" };
  const current = storage.getItem(ASTRAL_OBJECT_REGISTRY_KEY);
  if (current != null) storage.setItem(ASTRAL_OBJECT_REGISTRY_BACKUP_KEY, current);
  storage.setItem(ASTRAL_OBJECT_REGISTRY_KEY, backup);
  if (storage.getItem(ASTRAL_OBJECT_REGISTRY_KEY) !== backup) {
    if (current == null) storage.removeItem?.(ASTRAL_OBJECT_REGISTRY_KEY);
    else storage.setItem(ASTRAL_OBJECT_REGISTRY_KEY, current);
    throw new Error("astral-object-registry-restore-readback-failed");
  }
  return { ok: true, registry: clone(registry), revision: registry.revision };
}


// CP06c: adapter for the actual shared Pupu runtime packet. The registry stores
// a stable reference and checksum; it never duplicates or activates the mesh.
export const PUPU_GALLERY_OBJECT_ID = "astral-pupu";
export const PUPU_GALLERY_ASSET_REF = "local-storage:astral.character.shared-mesh.pupu.v1";
export const PUPU_GALLERY_REGISTRY_KEY = ASTRAL_OBJECT_REGISTRY_KEY;

export function createPupuGalleryDescriptor(packet, version) {
  const checked = validateSharedCharacterPacket(packet);
  if (!checked.ok) throw new TypeError("pupu-gallery-packet-invalid:" + checked.errors.join(","));
  if (packet.characterId !== PUPU_GALLERY_OBJECT_ID || packet.modelId !== "astral-pupu-anatomy") {
    throw new TypeError("pupu-gallery-packet-identity-mismatch");
  }
  return createAstralObjectDescriptor({
    id: PUPU_GALLERY_OBJECT_ID, modelId: packet.modelId, version,
    objectClass: ASTRAL_OBJECT_CLASSES.livingCharacter, displayName: "Pupu",
    capabilities: ["player-control", "ai-control", "ground-movement"],
    motion: { mode: "ground", controllable: true },
    controlModes: ["waypoint", "gesture", "joystick"],
    physics: { collision: true, bodyType: "dynamic" },
    model: {
      geometryRef: PUPU_GALLERY_ASSET_REF, geometryType: "triangle-mesh",
      rigRef: PUPU_GALLERY_ASSET_REF + "#rig",
      materialSetRef: PUPU_GALLERY_ASSET_REF + "#materials"
    }
  });
}

export function stagePupuRuntimePacket(registry, packet) {
  const registryCheck = validateAstralObjectRegistry(registry);
  if (!registryCheck.ok) throw new TypeError("invalid-astral-object-registry:" + registryCheck.errors.join(","));
  const checked = validateSharedCharacterPacket(packet);
  if (!checked.ok) throw new TypeError("pupu-gallery-packet-invalid:" + checked.errors.join(","));
  if (packet.characterId !== PUPU_GALLERY_OBJECT_ID || packet.modelId !== "astral-pupu-anatomy") {
    throw new TypeError("pupu-gallery-packet-identity-mismatch");
  }
  const existing = registry.entries.find(entry => entry.objectId === PUPU_GALLERY_OBJECT_ID);
  const versions = existing?.versions || [];
  const contentChecksum = checksumAstralAsset(packet);
  if (versions.some(item => item.checksum === contentChecksum)) {
    throw new Error("pupu-gallery-content-already-registered");
  }
  const nextVersion = versions.reduce((max, item) => Math.max(max, item.version), 0) + 1;
  const descriptor = createPupuGalleryDescriptor(packet, nextVersion);
  return stageAstralObjectVersion(registry, descriptor, packet, {
    assetRef: PUPU_GALLERY_ASSET_REF,
    validateAsset: value => validateSharedCharacterPacket(value)
  });
}

export function verifyPupuGalleryAsset(storage, version) {
  if (!storage?.getItem) return { ok: false, reason: "storage-unavailable" };
  const registryResult = readAstralObjectRegistry(storage);
  if (!registryResult.ok) return registryResult;
  const entry = registryResult.registry.entries.find(item => item.objectId === PUPU_GALLERY_OBJECT_ID);
  const record = entry?.versions.find(item => item.version === version);
  if (!record) return { ok: false, reason: "gallery-version-not-found" };
  if (record.assetRef !== PUPU_GALLERY_ASSET_REF) return { ok: false, reason: "asset-reference-mismatch" };
  try {
    const raw = storage.getItem(PUPU_GALLERY_ASSET_REF.replace("local-storage:", ""));
    if (!raw) return { ok: false, reason: "shared-pupu-packet-missing" };
    const packet = JSON.parse(raw);
    const checked = validateSharedCharacterPacket(packet);
    if (!checked.ok) return { ok: false, reason: "shared-pupu-packet-invalid", errors: checked.errors };
    const checksum = checksumAstralAsset(packet);
    if (checksum !== record.checksum) return { ok: false, reason: "shared-pupu-packet-changed", expected: record.checksum, actual: checksum };
    return { ok: true, version, checksum, validation: checked };
  } catch (error) {
    return { ok: false, reason: "shared-pupu-packet-read-failed", errors: [String(error?.message || error)] };
  }
}

export function registerStoredPupuRuntimePacket(storage) {
  if (!storage?.getItem || !storage?.setItem) return { ok: false, reason: "storage-unavailable" };
  const packetKey = PUPU_GALLERY_ASSET_REF.replace("local-storage:", "");
  let packet;
  try {
    const raw = storage.getItem(packetKey);
    if (!raw) return { ok: false, reason: "shared-pupu-packet-missing" };
    packet = JSON.parse(raw);
  } catch (error) {
    return { ok: false, reason: "shared-pupu-packet-read-failed", errors: [String(error?.message || error)] };
  }
  const current = readAstralObjectRegistry(storage);
  if (!current.ok) return current;
  try {
    const registry = stagePupuRuntimePacket(current.registry, packet);
    const saved = writeAstralObjectRegistry(storage, registry);
    const entry = registry.entries.find(item => item.objectId === PUPU_GALLERY_OBJECT_ID);
    const candidate = entry.versions.find(item => item.version === entry.versions.reduce((max, item) => Math.max(max, item.version), 0));
    const verified = verifyPupuGalleryAsset(storage, candidate.version);
    if (!verified.ok) throw new Error("pupu-gallery-asset-readback-failed:" + verified.reason);
    return { ok: true, version: candidate.version, checksum: candidate.checksum, registryRevision: saved.revision, approvedVersion: entry.approvedVersion, status: candidate.status };
  } catch (error) {
    return { ok: false, reason: String(error?.message || error) };
  }
}
