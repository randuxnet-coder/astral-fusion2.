# Pupupeli shared animation bridge G1

Status: development branch only. No production deployment.

## What is connected
- Pupupeli builds the Fox packet from the canonical editable Liitutaulu source using the shared-character adapter.
- The shared-character animation runtime samples `fox-idle`, `fox-walk`, and `fox-run` from the game simulation clock.
- Evaluation is capped at 30 Hz.
- Each result is published as `astral:shared-character-frame` with schema `astral.character.frame.v1`.
- The frame contains the model identity/version, clip/tick, root transform, evaluated joint pose, skin matrices, and deformed triangle mesh.
- Invalid packets, transforms, mesh output, and missing character registrations fail closed.

## Separation of responsibilities
- Pupupeli remains responsible for simulation, movement, AI, gameplay state, and the animation clock.
- The shared animation runtime remains responsible for joint hierarchy evaluation and mesh deformation.
- The frame bridge does not create a WebGL context, shader, camera, or render loop.
- The reactor WebGL renderer is not yet subscribed to this event. That is the next renderer-integration gate; until then the existing Pupupeli visual fallback remains in place.
- Rabbit's current PUPU-ANIM-01/22 adapter is unchanged in this step. Converting Rabbit to the same neutral clip contract is a separate follow-up.

## Validation
- `shared-character-animation-bridge.test.mjs` covers frame construction, rate limiting, and fail-closed validation.
- The bridge test is included in the `vercel-build` test command.
- Local isolated Node test run: 3/3 passed.
- Browser, phone, WebGL iframe, and production checks have not been performed.
