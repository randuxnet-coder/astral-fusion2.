"""ASTRAL Python server — the two test worlds.

Both worlds live in D14B coordinates: Y-up, x and z in [-5, 5], terrain
from :mod:`terrain` (the same analytic model as
``board-source/board/liitutaulu/terrain-d14b.js``).

Chase coordinates are NOT the same: Chase plays in +-10 m and maps
terrain with ``sample(x/2, z/2) + 1``. The server worlds are defined
in D14B coordinates on purpose, so the server, the map and the D14B
renderer share one geometry. A Chase client must apply the x/2, +1
transform (documented in README.md) until Chase itself moves to D14B
coordinates. That transform decision is still open — not guessed here.

Items are carrots, like in Chase (3 carrots, collection radius 0.62 m
horizontally and |dy| < 0.65 m, the same rule Chase uses). Item ``y``
is the terrain height at the item position, computed at world build
time, so items always sit on the ground.
"""

from terrain import build_grid, sample, terrain_height

CHARACTERS = ("rabbit", "fox", "snake", "dragon")

WORLDS = {
    "niitty01": {
        "id": "niitty01",
        "name": "Niitty",
        "description": ("Rauhallinen testimaailma: D14B-oletusmaasto, "
                        "jarvi ja joki, ei laavaa eika putousta."),
        "river_shift": 0.0,
        "lake": (3.3, 3.22),
        "lake_size": (1.22, 0.99),
        "island": (3.41, 3.28),
        "features": {"pond": True, "lava": False, "fall": False,
                     "water_walk": "swim", "lava_walk": "hazard"},
        "spawn": {"x": 0.0, "z": 0.0, "character": "rabbit"},
        "items": [
            {"id": "carrot-1", "kind": "carrot", "x": -1.7, "z": 2.1},
            {"id": "carrot-2", "kind": "carrot", "x": 1.8, "z": 4.1},
            {"id": "carrot-3", "kind": "carrot", "x": -0.2, "z": 2.0},
        ],
    },
    "laavaranta01": {
        "id": "laavaranta01",
        "name": "Laavaranta",
        "description": ("Haastava testimaailma: laava-allas, putous ja "
                        "lampi. Joki on siirtynyt +0.8 m itaan."),
        "river_shift": 0.8,
        "lake": (3.3, 3.22),
        "lake_size": (1.22, 0.99),
        "island": (3.41, 3.28),
        "features": {"pond": True, "lava": True, "fall": True,
                     "water_walk": "swim", "lava_walk": "hazard"},
        "spawn": {"x": 0.0, "z": 0.0, "character": "rabbit"},
        "items": [
            {"id": "carrot-1", "kind": "carrot", "x": 2.5, "z": 2.0},
            {"id": "carrot-2", "kind": "carrot", "x": -3.2, "z": 3.8},
            {"id": "carrot-3", "kind": "carrot", "x": 0.5, "z": -3.8},
        ],
    },
}

# Collection rule, same as Chase: horizontal radius and |dy| limit.
COLLECT_RADIUS = 0.62
COLLECT_DY = 0.65

MAX_PLAYERS_PER_ROOM = 8


def build_world(world_id):
    """Build a runtime world dict from a definition in :data:`WORLDS`."""
    definition = WORLDS[world_id]
    grid = build_grid(definition["river_shift"], definition["lake"],
                      definition["lake_size"], definition["island"])
    items = []
    for item in definition["items"]:
        y = sample(grid, item["x"], item["z"])
        items.append({"id": item["id"], "kind": item["kind"],
                      "x": item["x"], "z": item["z"], "y": y,
                      "collected_by": None})
    spawn = definition["spawn"]
    spawn_y = sample(grid, spawn["x"], spawn["z"])
    return {
        "id": definition["id"],
        "name": definition["name"],
        "description": definition["description"],
        "bounds": {"x": [-5, 5], "z": [-5, 5]},
        "terrain": {"model": "d14b", "grid": "analytic-25x25",
                    "river_shift": definition["river_shift"],
                    "lake": list(definition["lake"]),
                    "lake_size": list(definition["lake_size"]),
                    "island": list(definition["island"])},
        "features": dict(definition["features"]),
        "spawn": {"x": spawn["x"], "y": spawn_y, "z": spawn["z"],
                  "character": spawn["character"]},
        "items": items,
        "grid": grid,
    }


def world_summary(world):
    """Public view of a world (no height grid — it is 625 numbers)."""
    return {
        "id": world["id"],
        "name": world["name"],
        "description": world["description"],
        "bounds": world["bounds"],
        "terrain": world["terrain"],
        "features": world["features"],
        "spawn": world["spawn"],
        "items": [{k: v for k, v in item.items()}
                  for item in world["items"]],
    }


def height_at(world, x, z):
    """Terrain height at (x, z) in this world, or None outside."""
    return sample(world["grid"], x, z)


def ground_y(world, x, z):
    """Terrain height, falling back to -0.57 (D14B default) outside."""
    y = sample(world["grid"], x, z)
    return -0.57 if y is None else y
