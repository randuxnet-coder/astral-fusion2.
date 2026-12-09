# Astral Chase — multi-level prototype 0.4

Offline-first deterministic prototype. Six connected environments are data-driven in `levels.mjs`: surface, burrow, deep cave, sky, Taivas and Helvetti. Taivas and Helvetti are separate playable maze levels with orthogonal corridors, walls, collectibles, hazards and connected exits.

- Player controls the rabbit.
- Surface carrots can be collected and carried to the burrow den.
- Fox is local deterministic game logic and never enters underground levels.
- Jumping can evade the fox, but does not bypass snakes.
- Each environment is a separate data object; maze walls are generated from the walkable corridor paths.
- `prototype.html` is the original 2D rules preview and remains separate.
- `prototype3d.html` is the 3D WebGL Chase scene; it uses the browser's built-in WebGL and no external libraries.
- `scene3d.mjs` draws the rabbit, fox, carrots, snakes, walls, den and level exits as 3D primitives. Drag to orbit the camera; use the wheel to zoom.

Files: `levels.mjs` (level data), `core.mjs` (game rules), `scene3d.mjs` (WebGL renderer), `prototype3d.html` (3D Chase), `prototype.html` (original 2D game), `core.test.mjs` (rules and maze reachability tests), `scene3d.test.mjs` (3D primitive geometry tests).

Run `node games/astral-chase/core.test.mjs`. CI checks the game rules, maze reachability, primitive geometry, renderer syntax and embedded page-module syntax. Offline; no external services.
