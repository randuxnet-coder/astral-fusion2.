# Astral PUPU-01 — new rabbit skeleton

## Scope
A new rabbit model is being built independently of the older rabbit scene. This checkpoint is limited to the anatomical skeleton and its editable XYZ representation. It does not change Astral AI integration menus or any production deployment.

## Implemented
- New module: `board-source/board/liitutaulu/pupu-skeleton01.js`
- Loaded by the Liitutaulu HTML entry point on this development branch.
- Coordinate convention: Y up, +Z forward.
- 43 named bone segments with parent IDs.
- 26 joint locations, each represented by three orthogonal 3D rings.
- Five paired rib arcs, skull/jaw outlines, two independently defined ear support chains, tail, forelimb and hindlimb structures, hocks and toes.
- Model is created as editable XYZ strokes and inserted through the existing Astral animation bridge.
- Previous rabbit assets are not overwritten.
- Runtime validation API: `window.AstralPupuSkeleton01.validate()`.

## Not yet implemented
- Interactive joint posing and limits (PUPU-02).
- Volumetric body geometry and muscle forms (PUPU-03).
- UV/material and fur texture layers (PUPU-04).
- Skin binding and animation controls (PUPU-05).
- Device/browser verification.

## Validation status
- Source and entry-point changes are isolated on branch `pupu-rebuild-01`.
- Static design check: 43 bones, 26 joint markers, 84 generated XYZ strokes; the insertion guard allows fewer than 100 strokes.
- Browser runtime validation: pending.
- Samsung Android verification: pending.
- Production deployment: not performed.
