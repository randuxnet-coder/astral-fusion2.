// G1: renderer-neutral bridge from the shared animation runtime to Astral scene consumers.
// Animation evaluation stays CPU-side; renderers consume immutable frame snapshots.
export const SHARED_ANIMATION_FRAME_SCHEMA = "astral.character.frame.v1";
const finite3 = value => Array.isArray(value) && value.length === 3 && value.every(Number.isFinite);
const finite4 = value => Array.isArray(value) && value.length === 4 && value.every(Number.isFinite);
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function normalizeRoot(root = {}) {
  const position = root.position ?? [0, 0, 0];
  const rotation = root.rotation ?? [0, 0, 0, 1];
  const scale = root.scale ?? [1, 1, 1];
  if (!finite3(position) || !finite4(rotation) || !finite3(scale) ||
      scale.some(value => value <= 0 || value > 100)) {
    throw new TypeError("shared-animation-root-invalid");
  }
  return { position: position.slice(), rotation: rotation.slice(), scale: scale.slice() };
}

function validateEvaluatedFrame(characterId, packet, clipId, tick, evaluated, root) {
  if (!evaluated?.pose?.joints || !Array.isArray(evaluated.meshParts) ||
      evaluated.meshParts.length !== packet.meshParts.length) {
    throw new TypeError("shared-animation-evaluation-shape-invalid");
  }
  let vertices = 0;
  for (const part of evaluated.meshParts) {
    if (!Array.isArray(part.vertices) || !Array.isArray(part.normals) ||
        part.vertices.length !== part.normals.length ||
        part.vertices.some(point => !finite3(point)) ||
        part.normals.some(normal => !finite3(normal)) ||
        !Array.isArray(part.triangles)) {
      throw new TypeError("shared-animation-evaluated-mesh-invalid:" + part.id);
    }
    vertices += part.vertices.length;
  }
  if (vertices > 200000) throw new RangeError("shared-animation-frame-vertex-limit");
  return {
    schema: SHARED_ANIMATION_FRAME_SCHEMA,
    characterId,
    modelId: packet.modelId,
    modelVersion: packet.version,
    clipId,
    tick,
    root: normalizeRoot(root),
    pose: evaluated.pose,
    skinMatrices: evaluated.skinMatrices,
    materials: Array.isArray(packet.materials) ? packet.materials : [],
    meshParts: evaluated.meshParts,
    vertexCount: vertices
  };
}

export function createSharedAnimationDriver(runtime, options = {}) {
  if (typeof runtime?.evaluateSharedCharacterAnimation !== "function") {
    throw new TypeError("shared-animation-runtime-required");
  }
  const maxHz = clamp(Number(options.maxHz) || 30, 1, 60);
  const minInterval = 1000 / maxHz;
  const packets = new Map();
  const lastFrameAt = new Map();
  const latestFrames = new Map();

  function register(packet, validate, evaluator) {
    if (!packet || typeof packet.characterId !== "string" ||
        typeof packet.modelId !== "string" || !Number.isInteger(packet.version) ||
        !Array.isArray(packet.meshParts) || !Array.isArray(packet.animationClips)) {
      throw new TypeError("shared-animation-packet-invalid");
    }
    if (typeof validate === "function" && !validate(packet)?.ok) {
      throw new TypeError("shared-animation-packet-validation-failed");
    }
    if (evaluator != null && typeof evaluator !== "function") throw new TypeError("shared-animation-evaluator-invalid");
    packets.set(packet.characterId, { packet, evaluator: evaluator || null });
    latestFrames.delete(packet.characterId);
    lastFrameAt.delete(packet.characterId);
    return { ok: true, characterId: packet.characterId, modelId: packet.modelId, version: packet.version };
  }

  function update({ characterId, clipId, tick, nowMs, root, poseChannels } = {}) {
    const entry = packets.get(characterId);
    if (!entry) return { ok: false, reason: "character-not-registered" };
    const { packet, evaluator } = entry;
    if (typeof clipId !== "string" || !Number.isFinite(tick) || !Number.isFinite(nowMs)) {
      return { ok: false, reason: "animation-clock-invalid" };
    }
    const previous = lastFrameAt.get(characterId);
    if (previous != null && nowMs - previous < minInterval) {
      return { ok: true, skipped: true, frame: latestFrames.get(characterId) || null };
    }
    try {
      const evaluated = evaluator
        ? evaluator(packet, clipId, tick, poseChannels)
        : runtime.evaluateSharedCharacterAnimation(packet, clipId, tick);
      const frame = validateEvaluatedFrame(characterId, packet, clipId, tick, evaluated, root);
      lastFrameAt.set(characterId, nowMs);
      latestFrames.set(characterId, frame);
      return { ok: true, skipped: false, frame };
    } catch (error) {
      return { ok: false, reason: error?.message || "shared-animation-update-failed" };
    }
  }

  return Object.freeze({
    register,
    update,
    getFrame: characterId => latestFrames.get(characterId) || null,
    getRegisteredCharacters: () => [...packets.keys()],
    maxHz
  });
}

export function publishSharedAnimationFrame(target, frame) {
  if (!target?.dispatchEvent || !frame || frame.schema !== SHARED_ANIMATION_FRAME_SCHEMA) {
    return { ok: false, reason: "animation-frame-publish-target-invalid" };
  }
  const event = typeof CustomEvent === "function"
    ? new CustomEvent("astral:shared-character-frame", { detail: frame })
    : null;
  if (!event) return { ok: false, reason: "custom-event-unavailable" };
  target.dispatchEvent(event);
  let renderer = null;
  try {
    const iframe = target.document?.querySelector?.("iframe[data-astral-reactor-renderer]");
    if (iframe?.contentWindow && iframe.contentWindow.location.origin === target.location.origin) {
      renderer = iframe.contentWindow.AstralSharedAnimationSceneV1 || null;
    }
  } catch (_) { renderer = null; }
  const rendererResult = renderer?.setFrame?.(frame) || null;
  return { ok: true, characterId: frame.characterId, clipId: frame.clipId,
    rendererConnected: !!renderer, rendererResult };
}
