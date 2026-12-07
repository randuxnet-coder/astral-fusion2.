// Adapter for the existing Pupu rig: preserve its authored pose channels while
// publishing the result through the renderer-neutral shared animation frame contract.
export function createPupuSharedAnimationEvaluator(meshApi) {
  if (typeof meshApi?.buildSkinMatrices !== "function" || typeof meshApi?.deform !== "function") {
    throw new TypeError("pupu-shared-animation-mesh-api-required");
  }
  return (packet, clipId, tick, poseChannels = {}) => {
    if (!["PUPU-ANIM-01", "PUPU-ANIM-22"].includes(clipId)) {
      throw new TypeError("pupu-shared-animation-clip-unknown:" + clipId);
    }
    const matrices = meshApi.buildSkinMatrices(packet.rig.joints, poseChannels || {});
    const deformed = meshApi.deform(packet.meshParts, matrices);
    if (!Array.isArray(deformed?.meshParts) || deformed.meshParts.length !== packet.meshParts.length) {
      throw new TypeError("pupu-shared-animation-deformation-invalid");
    }
    return {
      pose: { clipId, tick, channels: poseChannels || {}, joints: {} },
      skinMatrices: matrices,
      meshParts: deformed.meshParts
    };
  };
}

export function createPupuSharedAnimationPacket(packet) {
  if (!packet || !Array.isArray(packet.meshParts) || !packet.meshParts.length ||
      !Array.isArray(packet.rig?.joints) || !packet.rig.joints.length) {
    throw new TypeError("pupu-shared-animation-packet-invalid");
  }
  return {
    ...packet,
    characterId: "astral-pupu",
    modelId: "astral-pupu-shared-mesh",
    version: Number.isInteger(packet.version) ? packet.version : 1,
    animationClips: [
      { id: "PUPU-ANIM-01", kind: "locomotion" },
      { id: "PUPU-ANIM-22", kind: "action" }
    ]
  };
}
