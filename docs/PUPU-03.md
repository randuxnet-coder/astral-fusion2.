# Astral PUPU-03 — volumetric body surfaces

## Scope
PUPU-03 adds a new set of true XYZ body-volume parts that sit over the PUPU-01 skeleton. The rig actor and surface actor remain separate so the existing 100-part character import limit is respected. No previous rabbit assets are overwritten.

## Implemented
- New module: `board-source/board/liitutaulu/pupu-body03.js`.
- Loaded after PUPU-02 by the Liitutaulu entry point.
- Volumetric ellipsoid geometry for torso, chest, belly, pelvis, haunches, shoulders, limbs, paws, toes, neck, head, muzzle, cheeks, eyes, ears, inner ears, nose, tail and claws.
- Six XYZ whisker curves.
- Every surface part carries a `pupuSkinBone` tag referencing an existing PUPU-01 bone ID.
- Uses the existing Astral solid-skin surface fitting API when available.
- Body surfaces are inserted as a separate actor (under 100 parts); the skeleton remains independently editable.
- Runtime validation API: `window.AstralPupuBody03.validate()`.

## Not yet implemented
- Deformation/weight painting that makes body surfaces follow live PUPU-02 joint poses.
- Fur strand or procedural fur texture layers, UV maps and detailed material maps.
- Browser and Android visual verification.

## Validation
- PUPU-01: 43 bones, 26 joint markers, 84 XYZ strokes.
- PUPU-02: 12 joint pose controls.
- PUPU-03 tests check finite XYZ coordinates, valid edge indices, existing bone references and the native 100-part limit.
- Preview test run for commit `336dc65`: 19/19 tests passed, including PUPU-03 body insertion.
- The full preview build is still running through the ordered 53-stage pipeline.
- Browser visual and Android verification: pending.
- Production deployment: not performed.
