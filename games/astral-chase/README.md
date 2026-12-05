# Astral Chase — multi-level prototype 0.3

Offline-first deterministic prototype. Four connected environments are data-driven in `levels.mjs`: surface, burrow, deep cave and sky. Add a level by defining its grid, walls, hazards, collectibles, start point and exits, then connect it with another level's exit. The engine does not assume a fixed number of levels.

- Player controls the rabbit.
- Surface carrots can be collected and carried to the burrow den.
- Fox is local deterministic game logic and never enters underground levels.
- Jumping can evade the fox, but does not bypass snakes.
- Each environment is a separate data object.
- `prototype.html` is the original 2D rules preview.
- `prototype3d.html` is the first 3D WebGL scene preview; it uses the browser's built-in WebGL and no external libraries.
- `scene3d.mjs` draws the rabbit, fox, carrots, snakes, walls, den and level exits as simple 3D primitives. Drag to orbit the camera; use the wheel to zoom.

Files: `levels.mjs` (level data), `core.mjs` (game rules), `scene3d.mjs` (WebGL renderer), `prototype3d.html` (3D preview), `prototype.html` (2D preview), `core.test.mjs` (rules tests), `scene3d.test.mjs` (3D primitive geometry tests).

Run `node games/astral-chase/core.test.mjs`. CI checks the game rules, primitive geometry, renderer syntax and embedded page-module syntax. Offline; no external services.
