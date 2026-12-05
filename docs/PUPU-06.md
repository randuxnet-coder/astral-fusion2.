# Astral PUPU-06 — smooth weighted joint skin

## Scope
PUPU-06 improves the PUPU-05 rigid per-part binding with a deterministic smooth XYZ deformation around a selected joint. Vertices on the child bone's surface receive a gradually increasing rotation away from the joint pivot; the adjacent parent-bone surface receives the complementary transition. The original source geometry remains immutable.

## Implemented
- New API: `AstralPupuRig02.poseBodyWeighted(angle, jointId, blendRadius)`.
- Blend radius is bounded to 0.06–0.35 world units.
- Parent and child surface parts blend around all 12 controllable joint chains.
- Added a tail-base surface so the tail-root joint has a real parent-side skin region.
- Fur strands are regenerated from the deformed body surfaces.
- New UI card in the existing Liitutaulu 3D panel with joint, angle and blend-width controls.
- New module: `board-source/board/liitutaulu/pupu-skin06.js`.
- Integrity manifest updated for all changed public assets.

## Technical limits
- This is CPU-side procedural XYZ point deformation, not GPU skeletal skinning.
- It is a first smooth transition between adjacent bone-tagged surface parts; it is not a full anatomical muscle simulation or a unified watertight mesh.
- Current renderer still uses vertex colours; UV image textures are not implemented.
- Preview adds the skeleton and the body/fur as separate editable actors.

## Verification
- Automated PUPU-06 tests added for all 12 joint chains, bounded blend radius, source immutability and deterministic fur regeneration.
- Test/build result: pending preview deployment.
- Browser visual and Android verification: pending.
- Production deployment: not performed.
