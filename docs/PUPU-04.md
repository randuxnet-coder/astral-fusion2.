# Astral PUPU-04 — fur detail and surface materials

## Scope
PUPU-04 adds deterministic, grouped 3D fur-strand geometry and colour accents to the PUPU-03 body surface. It does not claim to create UV image textures.

## Implemented
- New module: `board-source/board/liitutaulu/pupu-material04.js`.
- Generates up to 900 deterministic fur strands from PUPU-03 fur surface edges.
- Groups strands into at most three XYZ line objects to keep the character import below the existing part limit.
- Validates finite XYZ points, edge indices and per-stroke geometry bounds.
- Inserts the fur-detail layer as a separate editable actor.
- Runtime validation API: `window.AstralPupuMaterials04.validate()`.

## Renderer limitation
The shared 3D renderer currently uses vertex colours and does not expose UV coordinates or a texture sampler. PUPU-04 therefore creates visible procedural fur geometry and material-colour variation, not image-based UV texture maps. A true UV texture pipeline requires a later renderer extension and must be tested separately.

## Verification
- Preview deployment `dpl_Ewfcz5WmdVwPtjjz3DwLiQhw63E3` completed READY on branch `pupu-rebuild-01` (commit `3fb2ae2`).
- Combined Node test run: 21/21 passed, including PUPU-04 deterministic fur and insertion tests.
- The preview deployment reached READY; the available event log is truncated before the final build-stage summary.
- Browser visual and Android verification: pending.
- Production deployment: not performed.

## Next
- PUPU-05 now provides rigid per-part binding from body surfaces to the PUPU-01 skeleton and PUPU-02 joint poses.
- PUPU-06: smooth multi-bone weights, muscle deformation and true UV texture renderer support.
