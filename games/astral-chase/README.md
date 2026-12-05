# Astral Chase — core prototype 0.1

This is the first isolated implementation slice of the rabbit escape game. It is an offline-first, deterministic rules engine; it does not yet include rendered 3D scenes, touch controls, audio, or a public route.

## Confirmed gameplay rules
- The player directly controls the rabbit.
- The rabbit collects carrots on the surface and carries them into its burrow.
- The burrow is a separate underground maze with multiple entrances.
- Fox behavior is local game logic with patrol, investigation, and chase states. It is not a generative-AI agent.
- The fox does not enter the underground map.
- Snakes are underground hazards. Jumping does not bypass them.
- Jumping can evade fox contact on the surface.
- The burrow den accepts carried carrots.

## Architecture
- `core.mjs`: pure state transitions and deterministic fox behavior; no network calls or external packages.
- `core.test.mjs`: Node built-in assertions for movement, walls, carrots, level changes, snakes, and fox jumping.

## Run tests
```sh
node games/astral-chase/core.test.mjs
```

## Next implementation slices
1. Add a renderer and responsive touch controls for the surface and cave maps.
2. Add richer maze routing, multiple burrow exits, snake movement, and fox search/route-guard behavior.
3. Add a bounded AIBridge observation interface only after the offline game loop is stable. AI remains optional; the game engine remains authoritative.
