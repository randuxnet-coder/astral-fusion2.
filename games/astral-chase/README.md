# Astral Chase — multi-level prototype 0.2

Offline-first deterministic prototype. Four connected environments are data-driven in `levels.mjs`: surface, burrow, deep cave and sky. Add a level by defining its grid, walls, hazards, collectibles, start point and exits, then connect it with another level's exit. The engine does not assume a fixed number of levels.

- Player controls the rabbit.
- Surface carrots can be collected and carried to the burrow den.
- Fox is local deterministic game logic and never enters underground levels.
- Jumping can evade the fox, but does not bypass snakes.
- Each environment is a separate data object.

Files: `levels.mjs` (level data), `core.mjs` (generic rules), `prototype.html` (responsive playable preview), `core.test.mjs` (tests).

Run `node games/astral-chase/core.test.mjs`. Offline; no external services.