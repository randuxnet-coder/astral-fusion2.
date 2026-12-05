# Astral PUPU-02 — XYZ joint posing

## Scope
PUPU-02 adds a non-destructive joint-pose preview on top of PUPU-01. It is not a production release and does not change AI integration menus or the previous rabbit.

## Implemented
- New module: `board-source/board/liitutaulu/pupu-rig02.js`.
- Loaded after PUPU-01 by the Liitutaulu entry point.
- 12 selectable joint controls: neck, both shoulders, both elbows, both hips, both knees, both ears and tail root.
- Each control has a joint pivot, XYZ rotation axis and bounded angle range.
- Child bone segments are found through the PUPU-01 parent hierarchy and rotated with Rodrigues' rotation formula.
- A pose is inserted as a separate XYZ preview through the existing Astral animation bridge; the source skeleton is not overwritten.
- Runtime validation API: `window.AstralPupuRig02.validate()`.

## Important limitations
- This is a geometric pose preview, not yet a live skin-bound skeleton.
- Ribs and skull outline arcs are not yet deformed with the joints.
- No soft tissue, muscle mesh, UVs, fur, eye or skin materials yet.
- Repeated pose previews create separate scene objects; remove an earlier preview manually if needed.
- Device/browser verification is pending.

## Verification
- Build preview was started for branch `pupu-rebuild-01`.
- Existing rabbit-engine test suite in the build output: 10/10 passed; these tests validate the game engine, not the new 3D rig.
- PUPU-02 browser runtime tests and Android tests: pending.
- Production deployment: not performed.
