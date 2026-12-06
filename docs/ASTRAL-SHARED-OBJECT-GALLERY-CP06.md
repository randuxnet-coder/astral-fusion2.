# Astral shared 3D object gallery — CP06

Date: 2026-12-06  
Branch: integration/liitutaulu-pupupeli-bridge01  
Status: **CP06a PASSED — 66/66 tests; integrated QA build passed**

## Goal

Extend the shared, versioned character library into a shared 3D object catalog without forcing all assets into a living-character rig or control model. Liitutaulu remains the authoring/editing owner; Pupupeli remains the owner of game physics, input, navigation and runtime behavior. Both projects remain independently buildable.

## Object classes

1. **Living characters** — Pupu, Kettu, Käärme, Lohikäärme, Taikuri and Avustaja. May use skeletons, skinning, animation, AI and player control.
2. **Vehicles** — UFO first. Vehicle motion is independent of biological locomotion and supports free 3D flight, hover, speed, turning and landing through declared capabilities.
3. **Fixed props** — static objects by default; may expose interaction or an explicit movable capability.
4. **Environment characters** — autonomous creatures such as Hai; may swim, navigate, use AI and optionally accept player control.
5. **Environments** — composed areas such as Haiallas, with geometry, boundaries, physics volumes and references to contained objects.

## Shared descriptor contract

games/astral-chase/shared-object-catalog.mjs defines a small versioned descriptor, not a second geometry format. Each entry declares stable ID, model ID/version, class, display name, capabilities, motion mode, control modes, physics, geometry reference/type, optional rig/material references, and environment contents. Mesh, rig, material and texture payloads remain in the existing shared model package and are referenced rather than duplicated.

The validator rejects class/capability mismatches, vehicle-flight on non-vehicles, controllable static objects, missing model references, invalid controls and malformed environment references. It does not yet migrate existing character packets or connect the catalog to the live gallery UI.

## CP06a scope and result

- Added the object-class taxonomy and descriptor validator.
- Added tests for living characters, free-flight vehicles, fixed props, composed environments, invalid capability combinations and descriptor creation.
- No existing character, game control, saved model or runtime renderer is changed.
- The catalog module is included in the independent Pupupeli/QA build copy list and guarded by the build contract test.
- GitHub Actions push run 408 and pull-request run 409 passed: 66/66 tests, syntax checks, QA01b 145/145 resources, zero missing/external resources, zero build network fetches; integrated QA build passed.
- No browser/device QA or production deployment is claimed.

## Incremental implementation sequence

- **CP06a — Descriptor and taxonomy:** define object classes and validate descriptors. (Current slice.)
- **CP06b — Catalog registry:** add stable object registration, version lookup and compatibility-approved selection; preserve previous approved versions.
- **CP06c — Existing character adapters:** register Pupu first, then Fox, Snake and Dragon without changing their active runtime paths.
- **CP06d — Wizard and Assistant:** audit existing source assets, then register only after their model/rig/material references validate.
- **CP06e — Vehicle capability:** implement generic vehicle movement contract, then register UFO and add free-flight controls in Pupupeli.
- **CP06f — Environment composition:** register Shark independently, then define Shark Pool as a composed environment referencing the shark and pool assets.
- **CP06g — Integration acceptance:** independent builds, import/export, version rollback, browser visuals, performance and device checks.

## Scope discipline

Only one checkpoint is active at a time. Each checkpoint has a narrow deliverable, explicit tests and a report separating implemented, automated-tested, browser-tested, device-confirmed and published status. Do not start the next checkpoint until the current one is validated. Do not modify production, merge the development branch, change aliases or deploy without explicit user approval.
