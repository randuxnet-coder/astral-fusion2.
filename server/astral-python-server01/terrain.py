"""ASTRAL Python server — D14B-compatible terrain math.

This is a Python port of the terrain model documented in
``board-source/board/liitutaulu/terrain-d14b.js`` (main branch):

* Y-up, world size 10 x 10 m (x and z in [-5, 5]), height grid N=25.
* Heights are an analytic sum of gaussians plus a riverbed and a lake
  basin with an island; clamped to [-0.98, 1.35].
* ``sample(x, z)`` is bilinear and returns ``None`` outside the board.
* Water: lake ellipse at (3.3, 3.22), y=-0.588; river ribbon around
  ``river_line(z)``, y=-0.585, half-width 0.15.

The port is deliberately independent of the JS file: it reproduces the
documented formula so the server can answer height/surface queries
without a browser or Node. If D14B changes, this module must be
re-validated against it (see ``test_astral_server.py``).

Surface classification follows the water/lava/waterfall module
``games/astral-world-surfaces01`` (patch, not yet in the repo):
water pond centre (0.6, 3.6), lava pool centre (-2.2, -3.6) y=-0.45,
waterfall curtain at (0.8, -1.2). A world decides which of those
features are active; see ``worlds.py``.
"""

import math

N = 25
SIZE = 10.0
STEP = SIZE / (N - 1)
MIN_H = -0.98
MAX_H = 1.35
HALF = SIZE / 2.0

LAKE_Y = -0.588
RIVER_Y = -0.585

WALK_CLASSES = ("walkable", "swim", "crossable", "hazard", "blocked")
TOUCH_CLASSES = ("none", "water", "lava")


def _clamp(v, lo, hi):
    return max(lo, min(hi, v))


def _gaussian(x, z, cx, cz, sx, sz=None):
    if sz is None:
        sz = sx
    return math.exp(-(((x - cx) / sx) ** 2 + ((z - cz) / sz) ** 2) * 1.55)


def river_line(z, shift=0.0):
    """Centre line of the D14B river."""
    return -3.55 + 0.17 * math.sin(z * 0.9) + shift


def terrain_height(x, z, river_shift=0.0, lake=(3.3, 3.22),
                   lake_size=(1.22, 0.99), island=(3.41, 3.28)):
    """Analytic D14B height at (x, z). Returns None outside the board."""
    if not (math.isfinite(x) and math.isfinite(z)):
        return None
    if abs(x) > HALF or abs(z) > HALF:
        return None
    h = (-0.57
         + 0.68 * _gaussian(x, z, -3.3, -3.2, 1.45)
         + 0.35 * _gaussian(x, z, -2.8, -2.0, 1.95)
         + 0.49 * _gaussian(x, z, 3.25, -3.3, 1.55)
         + 0.26 * _gaussian(x, z, -1.8, 3.5, 1.65))
    plateau = 1 - 0.93 * _gaussian(x, z, 1.20, -0.75, 2.15, 2.1)
    h = -0.57 + (h + 0.57) * plateau
    rv = abs(x - river_line(z, river_shift))
    h -= 0.26 * max(0.0, 1 - rv / 0.28)
    lake_dist = math.hypot((x - lake[0]) / lake_size[0],
                           (z - lake[1]) / lake_size[1])
    if lake_dist < 1.20:
        h -= 0.36 * (1 - _clamp((lake_dist - 0.55) / 0.65, 0, 1))
    island_dist = math.hypot((x - island[0]) / 0.22,
                             (z - island[1]) / 0.20)
    h += 0.42 * max(0.0, 1 - island_dist)
    return round(_clamp(h, MIN_H, MAX_H), 5)


def build_grid(river_shift=0.0, lake=(3.3, 3.22),
               lake_size=(1.22, 0.99), island=(3.41, 3.28)):
    """Full N x N height grid (row-major, iz outer, ix inner)."""
    grid = []
    for iz in range(N):
        z = -HALF + iz * STEP
        for ix in range(N):
            x = -HALF + ix * STEP
            grid.append(terrain_height(x, z, river_shift, lake,
                                       lake_size, island))
    return grid


def sample(grid, x, z):
    """Bilinear sample from a grid built by :func:`build_grid`.

    Returns None outside the board, mirroring D14B ``sample()``.
    """
    if not (math.isfinite(x) and math.isfinite(z)):
        return None
    if abs(x) > HALF or abs(z) > HALF:
        return None
    fx = _clamp((x + HALF) / STEP, 0, N - 1)
    fz = _clamp((z + HALF) / STEP, 0, N - 1)
    ix = min(N - 2, int(math.floor(fx)))
    iz = min(N - 2, int(math.floor(fz)))
    u, v = fx - ix, fz - iz
    a = grid[iz * N + ix]
    b = grid[iz * N + ix + 1]
    c = grid[(iz + 1) * N + ix]
    d = grid[(iz + 1) * N + ix + 1]
    return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v


def _ellipse_norm(x, z, centre, rx, rz):
    return math.hypot((x - centre[0]) / rx, (z - centre[1]) / rz)


def classify_surface(x, z, features, river_shift=0.0,
                     lake=(3.3, 3.22), lake_size=(1.22, 0.99)):
    """Classify the surface at (x, z).

    ``features`` is a dict like ``{"pond": True, "lava": True,
    "fall": True}`` — which surfaces-module features are active in
    this world. D14B lake and river are always active (they are part
    of the terrain itself).

    Returns a dict with ``type`` (water/lava/fall/land), ``kind``,
    ``height`` (None for the vertical fall curtain), ``walk`` and
    ``touch`` — or None outside the board.
    """
    if not (math.isfinite(x) and math.isfinite(z)):
        return None
    if abs(x) > HALF or abs(z) > HALF:
        return None
    h = terrain_height(x, z, river_shift, lake, lake_size)
    walk_water = features.get("water_walk", "swim")
    walk_lava = features.get("lava_walk", "hazard")

    if features.get("fall"):
        fx, fz = 0.8, -1.2
        if abs(x - fx) <= 0.8 and abs(z - fz) <= 0.05:
            return {"type": "fall", "kind": "fall-curtain", "height": None,
                    "normal": [0, 0, 1], "walk": "blocked", "touch": "water"}
        if _ellipse_norm(x, z, (fx, fz), 1.15, 0.55) < 1:
            return {"type": "water", "kind": "fall-pool", "height": -0.55,
                    "normal": [0, 1, 0], "walk": walk_water, "touch": "water"}

    if features.get("lava"):
        lava_r = _ellipse_norm(x, z, (-2.2, -3.6), 0.9, 0.7)
        if lava_r < 1:
            return {"type": "lava", "kind": "lava", "height": -0.45,
                    "normal": [0, 1, 0], "walk": walk_lava, "touch": "lava"}
        if _ellipse_norm(x, z, (-2.2, -3.6), 1.1, 0.9) < 1:
            return {"type": "lava", "kind": "crust", "height": -0.44,
                    "normal": [0, 1, 0], "walk": walk_lava, "touch": "lava"}

    if features.get("pond"):
        pond_r = _ellipse_norm(x, z, (0.6, 3.6), 1.0, 0.8)
        if pond_r < 1:
            depth = "deep" if pond_r < 0.55 else "shallow"
            return {"type": "water", "kind": "water-" + depth,
                    "height": -0.55, "normal": [0, 1, 0],
                    "walk": walk_water, "touch": "water", "depth": depth}
        if _ellipse_norm(x, z, (0.6, 3.6), 1.25, 1.05) < 1:
            return {"type": "water", "kind": "shore", "height": -0.53,
                    "normal": [0, 1, 0], "walk": "walkable", "touch": "none"}

    lake_r = _ellipse_norm(x, z, lake, lake_size[0], lake_size[1])
    if lake_r < 1:
        return {"type": "water", "kind": "lake", "height": LAKE_Y,
                "normal": [0, 1, 0], "walk": walk_water, "touch": "water"}
    if abs(x - river_line(z, river_shift)) <= 0.15:
        return {"type": "water", "kind": "river", "height": RIVER_Y,
                "normal": [0, 1, 0], "walk": walk_water, "touch": "water"}

    if h is None:
        return None
    if h > 0.30:
        kind = "snow"
    elif h > -0.06:
        kind = "mountain"
    elif h > -0.38:
        kind = "hill"
    elif h < -0.76:
        kind = "shore"
    else:
        kind = "land"
    return {"type": "land", "kind": kind, "height": h,
            "normal": [0, 1, 0], "walk": "walkable", "touch": "none"}
