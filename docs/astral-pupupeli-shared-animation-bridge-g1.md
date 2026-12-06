# Pupupeli shared animation and reactor renderer integration

Status: development branch only. Production is unchanged.

## Roadmap and implementation state

### G1 — shared animation contract
- [x] Renderer-neutral frame schema: `astral.character.frame.v1`.
- [x] Shared animation driver with a bounded 30 Hz evaluation rate.
- [x] Fox uses the shared character animation runtime and sampled clips.
- [x] Pupu's existing rig and authored pose channels are adapted through the same frame contract; `PUPU-ANIM-01` and `PUPU-ANIM-22` remain intact.
- [x] Same-origin frame forwarding to the reactor iframe; cross-origin forwarding is rejected.
- [x] Unit tests for rate limiting, packet/pose validation, Pupu adapter and same-origin forwarding.

### G2B — original reactor WebGL scene pass
- [x] Added `AstralSharedAnimationSceneV1` inside the original reactor WebGL closure.
- [x] Uses the original WebGL context, shader program, MVP/camera and render loop.
- [x] Uses separate buffers, not the reactor scene mesh list; does not add picking, physics or solver writes.
- [x] Supports multiple named scene layers so static world geometry and one or more characters can coexist.
- [x] Reuses GPU buffers when topology is unchanged.
- [x] Added bounded camera pose/preset methods to the original CP198 camera API.
- [x] Added static source QA checks for the renderer API and camera API.

### G2C — embedded host and coordinate mapping
- [x] Added a same-origin reactor iframe host in Pupupeli at `/reaktori/?astralEmbedded=PUPUPELI`.
- [x] Embedded reactor mode keeps the original reactor canvas and hides the surrounding reactor UI.
- [x] Pupupeli waits for the original renderer and WebGL readiness before creating any fallback context; connected mode creates no second Pupupeli WebGL context. The legacy renderer is initialized only if the reactor iframe fails to become ready.
- [x] Pupupeli follow/eyes camera modes drive the original CP198 camera; free mode leaves the original camera gestures in control.
- [x] Added explicit first-pass playfield-to-reactor visual coordinate mapping: scale 0.08, origin [0,0,0].
- [x] Added the full static Pupupeli terrain mesh as a separate scene layer in the original renderer.

### G2D — remaining game-world and character integration
- [x] Add burrow entrances, cave/tunnel geometry, rocks/crystals and carrots as renderer-neutral scene layers.
- [ ] Add dragon and snake to the shared animation frame contract; retain generic character capability metadata.
- [ ] Validate model bounds, clipping, draw ordering, depth and material colors in the actual embedded renderer.
- [ ] Ensure scene layers are removed/replaced cleanly on character changes and iframe/context lifecycle changes.

### G3 — visual fidelity and performance
- [ ] Add texture/UV material support only after base geometry is verified.
- [ ] Measure frame time and buffer upload cost on mobile; reduce or batch scene updates as needed.
- [ ] Test WebGL context loss/restoration and iframe reload fallback.

### G4 — acceptance and release
- [ ] Browser QA: desktop and Android portrait/landscape.
- [ ] Verify game simulation, AI, controls and collision remain unchanged.
- [ ] Verify original reactor camera gestures and Pupupeli follow/eyes controls.
- [ ] Verify reactor solver/geometry/maintenance state remains untouched.
- [ ] Produce a checkpoint and restore package before any release decision.

## Ownership boundaries
- Pupupeli owns game simulation, physics, AI, movement, collision, HUD and animation clock.
- Shared animation runtime owns rig sampling, hierarchy evaluation and mesh deformation.
- Reactor renderer owns the only active WebGL drawing path in connected mode: original canvas, shader, camera, buffers and draw loop.
- The scene bridge is same-origin only and sends visual frame snapshots; it never writes reactor solver values.

## Coordinate mapping
The initial mapping scales the 24-unit Pupupeli playfield to a 1.92-unit visual span, centered on the reactor scene origin. This is a visual fit assumption, not a measured physical scale or validated CAD dimension. It must be reviewed in browser/device QA before approval.

## Current limitations and honest QA status
- The terrain, burrow entrances, carrots, cave/tunnel geometry, rocks/crystals and animated Pupu/Fox meshes are now routed to the original renderer.
- Connected mode creates no parallel Pupupeli WebGL context; the legacy renderer is a timeout fallback only.
- Burrow/cave geometry and pickups are not yet routed; connected mode currently suppresses the legacy game renderer, so those omitted objects will not appear until G2D is complete.
- The parent camera controls use the original reactor camera API, but actual touch interaction and visual framing have not been verified in a browser.
- GitHub Actions run 557 passed: 103 existing shared-character tests, 10 new animation/adapter/coordinate tests, board asset-manifest verification, reactor chunk integrity and renderer-script syntax, and the integrated QA build. The QA build explicitly reports `deployment:false`.
- No browser or Android device visual/touch QA has been performed; camera framing, depth, clipping and mobile performance remain unverified.
- No Vercel deployment has been triggered. The development branch has not been merged or published.
