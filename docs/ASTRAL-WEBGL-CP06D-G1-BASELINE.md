# CP06d-G1 — Astral WebGL renderer baseline audit

Date: 2026-12-07  
Working branch: `work/astral-webgl-cp06d-g1-baseline01`  
Parent integration snapshot: `2ab985947f77d74564cc8e67c785a5d77979dfc4`  
Status: **source audit recorded; executable baseline tests and browser/device verification remain open.**

## Scope

This checkpoint records the existing reactor-chamber WebGL renderer and camera interfaces before any extraction. It does not modify the reactor renderer, shader, camera, physics, picking, solver, or production output. It does not create a second renderer or canvas.

## Immutable source baseline

The following source files were read from the parent integration snapshot. Their blob IDs are recorded so later work can compare against the exact baseline:

- `reactor-source/recovered/reaktori/index.html.part001` — blob `c589e14b658347f8e54c12ba6468f295c401149d`
- `reactor-source/recovered/reaktori/index.html.part002` — blob `bac004a3270b9d560fc95e8710fc9f2cbdbaa330`
- `games/astral-chase/shared-character-animation-runtime.mjs` — blob `ff034ca87f2cc6f52b7bc31f78d4f8a97ef5f8b6`

## Findings from source inspection

### Renderer and WebGL context

- The reactor renderer is an inline closure identified by script `reactor-webgl-3d-v0131`.
- It owns the existing canvas `#reactor-3d-canvas-v0130` and creates a WebGL 1 context in `initGL()` with depth testing enabled, antialiasing enabled, and alpha disabled.
- The existing vertex shader consumes `aPosition`, `aNormal`, and `uMvp`, with additional reactor-specific transforms. The fragment shader also contains reactor-specific clipping, cutaway, heat-map, material and port logic.
- The main renderer owns the GL context, shader program, attribute/uniform locations, mesh scene, buffers, render scheduling and resource disposal. These are currently private closure state, not an exported renderer module.
- The render function uses the same original canvas and the existing queued render path. New object drawing must be an isolated additional pass; it must not insert character meshes into the reactor's scene, picking/BVH data, physics or solver state.

### Existing native extra-pass precedent

- `window.AstralF2WNative` exposes an existing extra-geometry pass on the original renderer.
- Its public methods are `importScene`, `show`, `clear` and `getStatus`.
- The pass uses the existing GL context, shader program, camera/MVP path, depth test and draw scheduling; its status reports one native canvas and zero extra canvases, physics writes, picking writes and renderer-scene writes.
- This is a useful architectural precedent, **not yet a generic character-mesh API**. Its importer delegates to the F2W-specific `AstralF2WGeometry.prepare` mapper and its buffers/material handling are tailored to that scene format. It cannot be treated as a ready-made shared-character renderer without a separately validated adapter.

### Camera interface

- The actual camera state and `camera()` calculation are private to the reactor closure. The camera derives eye/target/up from the current view, azimuth, elevation, distance, gyro angle and focus target.
- `window.AstralCP198DynamicCamera` exposes `getStatus`, `planGesture` and `resetFocus`. It is not a general external camera controller and does not expose a complete read/write camera pose API.
- Existing one-finger orbit, two-finger pinch/pan, tap selection, gyro and focus transitions are handled by the same canvas listeners and private state. Any extraction must preserve those behaviors and keep the game character input separate from camera input.

### Shared character animation input

- `games/astral-chase/shared-character-animation-runtime.mjs` already samples shared animation clips, builds skin matrices and performs CPU mesh deformation.
- That module is renderer-neutral. The next renderer step should consume its deformed triangle vertices/normals through a validated adapter and dynamic buffers; it must not introduce another `getContext('webgl')`, shader program or render loop in Pupupeli.

## Required invariants for G1/G2

1. Reaktor continues to use one `#reactor-3d-canvas-v0130` and the same WebGL context.
2. Existing reactor shader behavior, clipping, heat map, materials, scene geometry, picking, physics and solver outputs remain unchanged.
3. No new canvas, second WebGL context, parallel camera implementation or duplicate animation clock is introduced.
4. Extra character/object drawing is isolated from reactor scene, picking and physics state.
5. The shared camera extraction preserves orbit, pinch+pan, zoom target, tap selection, dynamic focus, gyro, reset and context restoration.
6. Pupupeli consumes the same maintained renderer/camera source modules, while retaining independent game-world state and input routing.
7. Shared character candidates remain non-active until registry compatibility approval and later visual/device acceptance.

## Remaining G1 work

- Add executable source-contract tests that assert the original renderer/camera invariants and guard against a second context/canvas or accidental changes to reactor-owned paths.
- Capture a reproducible pre-extraction reactor QA result and compare it after each extraction step.
- Run browser tests for reactor rendering/camera behavior; Android device verification remains separate and is not inferred from CI.
- Only after these checks pass should CP06d-G2 extract the shared renderer/camera interface.

## Verification classification

- Source files and public interface snippets: **inspected**.
- Blob IDs for baseline source: **recorded**.
- Executable G1 baseline contract tests: **not yet run / not yet added**.
- Browser QA: **not performed**.
- Android/phone QA: **not performed**.
- Production changes, merge, alias changes or deployment: **none**.

This report is an audit checkpoint, not a claim that the shared WebGL renderer has been implemented.
