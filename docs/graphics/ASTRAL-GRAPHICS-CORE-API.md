# Astral Graphics Core — API contract and first integration scene

Date: 2026-12-12 (EET)
Status: design contract for the development branch; not a production integration.

## Product direction

Astral has one shared 3D graphics core. The Chase page is a technical test host, not a second product or a separate Astral project. The first meaningful integration scene is one shared world containing:

1. the new Senaatintori 3D landscape, built from Astral-native XYZ terrain and primitive geometry; and
2. the renewed Astral dragon, built from the existing native dragon parts, joints and flight/pose data.

Both must be rendered by the same engine, scene, camera system, lighting, material system and lifecycle. Do not create two canvases or two independent renderers for the first test.

No merge, production deployment, production alias/routing change, or replacement of existing renderers is authorized by this document.

## Findings from source inspection

- `board-source/board/liitutaulu/dragon-d01.js` creates native dragon parts from Astral A/B geometry. Parts contain XYZ `points`, `sourceId`, `libraryModel: astral-dragon-d01`, edge data and, for solid surfaces, `skin.faces`. Wing membranes refer to native bone parts through `wingAttachments`.
- `board-source/board/liitutaulu/dragon-joints.js` defines the dragon joint hierarchy, joint limits, pose changes, wing membrane following and tip solving. The adapter must preserve source IDs and must not invent a parallel skeleton.
- `board-source/board/liitutaulu/dragon-flight.js` defines a native flight curve and world transform. Existing live-pose modules use the dragon joint system to update the native parts.
- `board-source/board/liitutaulu/terrain-d14b.js` exports the Astral XYZ terrain schema and native terrain parts. Its current default is a 25×25 grid over a 10×10 Astral-unit field; it is not the 90×60 Senaatintori preset and must not be silently stretched into it.
- `board-source/board/liitutaulu/city-d06.js` is the native Pupu character geometry/helper, not a Senaatintori city model.
- The Senaatintori Christmas-market preset is described in `docs/kit/INBOX.md`, but no dedicated preset source file is present in this branch. The recorded concept is an approximately 90×60-unit plaza, ground at Y=0, real cathedral steps rising to about Y=4, and a cathedral built from native primitives. Several scene-detail choices and seven library/runtime questions remain open.
- `experiments/SCENE-PLACE01` already contains isolated actor, instance, transform, terrain-transfer and detail-budget logic. Reuse its data contracts where suitable; do not create a second timeline or actor ownership system.

## Core API responsibilities

The shared core owns engine selection, rendering lifecycle, scene/resource ownership, camera/input boundary, resize handling, diagnostics and disposal.

- Backend: WebGPU first, new WebGL2 engine as fallback; reject WebGL1. Backend selection happens before scene resources are created.
- Lifecycle: one render loop per active core; stop while hidden; correctly handle pagehide/pageshow and BFCache; dispose resources only on real teardown.
- Scene: one Babylon scene for the combined Senaatintori + dragon test. Modules contribute through adapters, not by creating another engine.
- Camera/input: shared orbit/follow camera with touch and pointer support. No voice recognition, hidden tracking, or implicit sensor permission.
- Rendering: shared lights, material definitions, shadows, resize and device-pixel-ratio policy. Start with bounded, measurable settings for mobile.
- Offline: all runtime modules and shader/WASM dependencies must be locally available and verified with network disabled.
- Diagnostics: report backend, initialization/fallback reason, frame timing, draw/mesh counts and resource failures.

## Proposed public contract

The names below are the intended stable boundary; implementation may refine internal details without changing module ownership.

```js
const core = await createAstralGraphicsCore({
  canvas,
  babylon: Babylon,
  preferWebGPU: true
});

const scene = core.createScene({ id: "senatintori-first-test" });
const moduleHandle = await core.mount(adapter);

const detachLifecycle = attachAstralBrowserLifecycle(core);
core.start();
core.stop();
core.resize();
moduleHandle.unmount();
detachLifecycle();
core.dispose();
```

A module adapter follows this boundary:

```js
const adapter = {
  id: "senatintori-dragon",
  mount({ scene, babylon, engine, core }) {},
  update({ deltaSeconds, elapsedSeconds, scene, babylon, engine, core }) {},
  unmount({ scene, babylon, engine, core }) {}
};
```

Adapters do not create or dispose the shared engine. They own only the nodes/resources they add and must release those resources in `unmount()`.

## Native geometry adapter rules

1. Input is an Astral part record; source arrays are read-only.
2. Keep `sourceId`, `libraryModel`, group/joint metadata and attachment references in a lookup table keyed by source ID.
3. Validate finite XYZ coordinates and every face/edge index before creating GPU buffers.
4. Triangulate polygon faces deterministically. Compute vertex normals from actual triangle geometry; do not substitute a flat 2D outline for a solid face.
5. Preserve original coordinates and winding. Astral is Y-up; the dragon's forward direction is local -X.
6. Build a Babylon mesh per stable part initially. This makes identity, joint updates and debugging auditable. Batching/instancing is a later measured optimization.
7. Update posed part geometry from the existing Astral joint/flight result. Do not author a second dragon rig or change the native source geometry in the renderer.
8. Keep membrane vertices linked to their source bones. A wing pose must update membrane geometry in the same frame.
9. Keep an immutable baseline copy for reset and regression comparison.

## First combined test: Senaatintori + renewed dragon

The first test is a single scene, not two demos:

- A shared plaza coordinate system and one ground/step mesh source for both 3D rendering and any map/top-down projection.
- Senaatintori landscape generated from Astral primitives and native height/step geometry. No external 3D model or image may replace geometry.
- Cathedral, steps and market objects are independently identifiable scene nodes. Static objects can be instanced only after identity and material behavior are verified.
- One shared camera can frame the whole landmark and follow the dragon without losing it at the screen edge.
- Dragon is loaded from `AstralDragonParts`; joints, membranes and flight pose come from the existing Astral sources.
- The same scene uses shared lights/materials/shadows. Begin with normals + directional/ambient lighting, then material response; do not start with heavy post-processing.
- The first pass prioritizes correct scale, silhouette, geometry, pose, shadows and camera. Fine textures/UV painting and advanced skinning are later phases.

The earlier Helsinki preset note proposes a night Christmas-market variant, but its remaining choices (market stall count, tree lights, statue detail, camera framing and exact reference scope) are not silently frozen by this API contract. Keep these as scene configuration until explicitly settled.

## Acceptance gates for the combined test

### Geometry and identity
- All source part IDs remain unique and traceable.
- No non-finite vertices, invalid indices, missing membrane attachments or broken joint parents.
- Ground and steps use the same coordinates in the 3D scene and map projection.
- Cathedral and market parts remain individually selectable/diagnosable.

### Visual and motion
- Normals face consistently; no unexpected holes, inverted faces or black patches.
- Dragon wings, tail, legs and membranes move from native joint/flight data.
- Camera frames the whole plaza and tracks the dragon through the complete test path.
- Lighting/materials are stable in both supported backends.

### Performance and lifecycle
- Record WebGPU and WebGL2 separately.
- Record frame-time percentiles, FPS, mesh/triangle counts and memory where available.
- Test resize/orientation, background/foreground, browser back/forward, cold offline load and a 5–10 minute run.
- Repeat on a physical Android device; report exact model, browser and backend. Do not infer device QA from desktop or an unspecified browser.

## Work sequence

1. Finish and validate the shared core contract and lifecycle.
2. Implement the native Astral geometry adapter with unit tests for triangulation, normals, source identity and invalid data.
3. Build the Senaatintori scene data from the approved native-geometry concept; resolve the preset's open technical questions before wiring it to a game runtime.
4. Mount the native dragon through the same scene adapter and reuse its existing joints/flight logic.
5. Run automated regression and preview browser checks; preserve old renderer as fallback.
6. User tests the combined scene. Only after explicit acceptance may it be considered for later module integration.
7. Merge and production release remain separate explicit decisions.

## Checkpoint discipline

Each stage records branch/head SHA, changed-file list, test commands/results, known failures, offline bundle status and restore point. Preserve the original G0 branch, baseline and existing model source files unchanged. Never claim a browser/device test that was not actually performed.
