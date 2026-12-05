# Astral Chase — multi-level 3D prototype 0.4

Offline-first deterministic prototype. Environments are data-driven in `levels.mjs`: surface, burrow, deep cave and sky. Add levels by defining their grid and connecting exits; the engine does not assume a fixed level count.

- The player controls the rabbit.
- The rabbit walks to a tunnel opening; levels no longer change automatically on contact.
- At or next to an opening, the player opens the route panel with **Koloon**, **Ulos** or **Tunnelireitti**, then chooses a destination.
- The route panel shows only openings within one tile of the rabbit.
- Surface carrots can be carried into the burrow and delivered to the den.
- The fox is local deterministic game logic and never enters underground levels.
- Jumping can evade the fox, but does not bypass snakes.
- `prototype3d.html` is the WebGL scene preview; it uses browser WebGL and no external libraries.
- `scene3d.mjs` renders the world and an articulated rabbit rig from parented joints, with a deterministic procedural fur texture; the character remains a prototype rather than final art.

Run `node games/astral-chase/core.test.mjs`, `node games/astral-chase/scene3d.test.mjs` and `node games/astral-chase/rabbit-rig.test.mjs`. CI checks game rules, route selection, primitive geometry, the articulated rabbit rig, renderer syntax and page syntax. Offline; no external services.
