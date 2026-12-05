# Astral PUPU-05 — rigid surface-to-bone binding

## Scope
PUPU-05 adds a first safe binding pass: each PUPU-03 surface part follows its tagged PUPU-01 bone. A selected joint preview moves the corresponding descendant bone chain and the surface parts attached to those bones.

## Implemented
- PUPU-02 now exposes `poseBody(angle, jointId)`.
- New module: `board-source/board/liitutaulu/pupu-skin05.js`.
- Joint selection and bounded angle control in the existing Liitutaulu 3D panel.
- Full pose preview includes the PUPU-02 skeleton, PUPU-03 surface parts and PUPU-04 fur details generated from the posed surface.
- Skeleton and surface are inserted as separate actors to respect the existing native 100-part character import limit.
- Tail surface is bound to the tail-tip bone.
- Runtime validation API: `window.AstralPupuSkin05.validate()`.

## Limitations
- PUPU-05 itself uses rigid per-part binding; PUPU-06 adds a first smooth parent/child transition.
- A pose preview creates two editable actors. They are aligned in XYZ but are not yet a single skinned mesh.
- Fur detail is regenerated from the posed surface; true UV image textures remain unsupported by the current vertex-colour renderer.
- Browser and Android visual tests remain pending.
- PUPU-06 supersedes the rigid-only preview with a bounded smooth XYZ transition; see `docs/PUPU-06.md`.

## Verification
- Preview deployment `dpl_9bscghVjpDEmussKJLFeBVJ8nUoP` completed READY on branch `pupu-rebuild-01` (commit `47af472`).
- Automated test suite: 25/25 passed, including all 12 joint chains, surface pose transforms and two-actor insertion.
- Full preview deployment reached READY; the available event log is truncated before the final build-stage summary.
- Browser visual and Android verification: pending.
- Production deployment: not performed.
