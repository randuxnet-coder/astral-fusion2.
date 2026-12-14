# Senaatintori camera relocation — CAMERA-RELOCATE01

Status: isolated camera-pose helper added; map integration is not yet complete.

## Locked test behaviour

- The large view remains a freely controlled 3D camera.
- A click in the small overview selects a new X/Z location in the same world.
- The camera moves to that location without changing its current height.
- Yaw, pitch, roll, camera distance and zoom remain unchanged.
- The selected point does not move or edit scene geometry.
- No UFO switching, joystick, flight controls or other vehicle controls are part of this test stage.
- The small view is a reduced-purpose location picker, not the full Liitutaulu editing toolset.

## Code in this checkpoint

- `experiments/SCENE-CLOCK01/camera-relocation01.mjs`: pure pose transformation; preserves camera pose and relocates its X/Z.
- `experiments/SCENE-CLOCK01/camera-relocation01.test.mjs`: tests pose preservation, non-mutation and invalid input handling.

Local Node test result: `CAMERA-RELOCATE01 PASS`.

## Integration blocker

The current repository tree contains the Liitutaulu auxiliary-view runtime and free-camera runtime, but no identifiable Senaatintori map source or map asset. The existing `mini-view01.mjs` click path selects Liitutaulu snap/magnet points; it must not be repurposed blindly because that would alter drawing/editing behaviour.

Next required source: the actual Senaatintori map/world module and its boot/runtime entry point. Integrate the location picker there, reusing the existing world renderer and leaving production aliases untouched. After integration, run unit, build, browser and phone tests before any preview is offered.
