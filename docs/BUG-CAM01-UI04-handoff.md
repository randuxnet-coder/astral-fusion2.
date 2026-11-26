# BUG-CAM01 / UI04 — 2026-11-26

User mobile feedback: UFO scene opens but overlapping top/bottom menus and floating UFO/circus controls obstruct the 3D workspace. Touch validation deferred by user until controls are readily accessible. Device model not confirmed. Screenshot confirms layout issue, not gesture behavior.

## Agreed priority
1. Reuse shark-pool simplified UI and existing UI01c/UI03 coordinator across the chalkboard, starting with UFO and animation contexts. No parallel menu controller.
2. Default to clear 3D workspace; contextual controls only; one independent menu at a time; accessible close/back and camera; preserve all existing tools and intentional route recording.
3. Validate portrait/landscape, menu reachability and no overlap; then resume BUG-CAM01 physical touch tests. Animation playback itself previously accepted.
4. Extend shared UI principles to maintenance, reactor, observatory and Tarot after board validation; before shared joint engine.

## Verified baseline
GitHub full build success run 45862662362; Vercel preview READY dpl_AEN1bEqG2kMxi7RxnUv6kyy25UDw, source 9cd6bf7c12e09fe50f893aacc88bb6a059fa8325. Production not changed by this preview. No physical gesture tests accepted yet. This note does not implement UI04 or authorize production promotion.

## UI04 acceptance gate (user approved)
Usability before feature expansion. Contextual controls, consistent navigation, discoverability, unobstructed workspace, no accidental edits, easy return. Use the existing shark-pool menu as the reference. First target UFO presentation; validate portrait and landscape on phone before expanding. Do not equate build success with usability acceptance.
