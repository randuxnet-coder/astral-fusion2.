# Astral Character Foundation CP05 — Pupu mesh migration audit

Date: 2026-12-06  
Branch: `integration/liitutaulu-pupupeli-bridge01`  
Status: **SOURCE AUDIT COMPLETE — SHARED MESH MIGRATION NOT YET IMPLEMENTED**

This checkpoint inspects the current PUPU-01…PUPU-07 source pipeline against the shared character contract introduced in CP04. It does not replace the current rabbit model or change the game runtime.

## Existing source facts

### Geometry and anatomy
- `pupu-skeleton01.js` supplies XYZ bone segments, parent IDs, joint marker positions, spine, ribs, skull, ears, fore/hind limbs, hocks, tail and toes.
- `pupu-body03.js` creates 61 visible body-part records in its current build: 55 ellipsoid-like surface parts and six whisker polylines. Each surface patch has three 16-point rings (48 source vertices), XYZ points, edges, `pupuSkinBone`, `pupuMaterial` and `pupuTextureFrame`.
- Surface parts are separate overlapping volumes. They are not yet one continuous welded anatomical surface. A direct export of each ellipsoid as a separate mesh would preserve seams and the current segmented visual style; it is therefore not an acceptable final CP05 result.
- `xyz-skin.js` can derive polygon faces for supported ring/closed surfaces and tubular polygons for line geometry. PUPU body construction calls `AstralSkin.fit(part, 'solid')` where available.
- Whiskers are line geometry and need a real tube mesh before the shared triangle-mesh contract can represent them without line artifacts.

### Rig and deformation
- `pupu-rig02.js` has 12 named joint controls and a bone-parent hierarchy. Its `poseBodyWeighted()` computes smoothstep-based point displacement around a joint pivot with a configurable blend radius; this is a preview calculation, not persistent per-vertex GPU skin weights.
- Body parts are currently tagged to one `pupuSkinBone`. The source has enough bone IDs and parent links to derive an initial bind hierarchy, but it does not yet contain a production bind-pose matrix set or normalized per-vertex influences.
- `pupu-animation01.js` exposes deterministic locomotion joint-angle channels. `pupu-animation22.js` exposes burrow entry/emergence channels. These can be mapped to shared animation bindings without changing their existing samplers.

### Materials and textures
- `pupu-material04.js` generates fur-strand geometry as additional detail.
- `pupu-texture07.js` deterministically generates UV and per-face UV metadata from `pupuTextureFrame`, and declares material base colours, roughness and pattern descriptors.
- PUPU-07 explicitly prepares UV metadata only. The current Astral WebGL renderer is vertex-colour based and does not sample these UVs as image textures. Texture appearance is therefore not yet visually verified in the game renderer.

## CP05 implementation design

1. Preserve PUPU-01…PUPU-07 source data as the immutable reference and generate a separate candidate packet.
2. Build a continuous core body surface from the overlapping ellipsoid implicit volumes. Do not treat each current ellipsoid as a final independent body mesh. Preserve intentional material regions as submeshes sharing the same remeshed surface.
3. Convert whiskers to thin tubular triangle meshes; keep eyes, claws, ear interiors and other intentional detail geometry as explicit material submeshes.
4. Derive a bind hierarchy from the existing bone parent map. Store local bind positions, identity bind rotations where appropriate, unit scales and inverse world-bind matrices.
5. Generate no more than four normalized joint influences per vertex. Initial weights must use the source part's bone and its anatomically adjacent parent/child joints; do not assign arbitrary nearest joints across the whole skeleton.
6. Reuse PUPU-07 UV mapping and material descriptors. Mark image-texture sampling as pending until a compatible renderer is implemented.
7. Map PUPU-ANIM-01 and PUPU-ANIM-22 channels to the corresponding shared joint IDs while keeping the original samplers unchanged.

## Acceptance gates

- Every visible source part is accounted for in the candidate packet; no missing ears, whiskers, eyes, toes, claws, belly, tail or fur detail.
- Core body surface has no open internal seams; manifold edge and degenerate-triangle checks pass.
- Mesh normals and UVs are finite and correctly sized.
- Every vertex has 1–4 valid joint influences and weights sum to 1 within the CP04 tolerance.
- Bind hierarchy has no cycles or missing parents; inverse bind matrices are finite.
- Material and animation references resolve to declared IDs.
- Candidate silhouette and surface deviation are compared with the source model before visual approval.
- Existing Pupu game model remains active until browser and device comparison is explicitly accepted.

## Result and next action

CP05 source audit is complete. The current Pupu model has useful anatomical source geometry, joint tags, UV metadata and deterministic animation samplers, but the missing continuous surface and persistent vertex weights are substantive gaps. No Pupu runtime or saved model was replaced.

Next: implement the continuous-surface candidate generator as a separate, testable module, beginning with core body geometry. Keep it outside the active game path until all acceptance gates pass.
