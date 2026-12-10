"""Tests for the Astral Python server (stdlib unittest, no deps).

Run from this directory::

    python3 -m unittest test_astral_server -v

The HTTP tests start a real server on an ephemeral localhost port in
a background thread and talk to it with http.client. Nothing touches
the network beyond localhost, and all saves go to a temp directory.
"""

import http.client
import json
import os
import shutil
import sys
import tempfile
import threading
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import storage
import terrain
import worlds
from astral_server import Handler, make_server


# ----------------------------------------------------------------------
# helpers
# ----------------------------------------------------------------------

class HttpCase(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        Handler.quiet = True
        cls.data_dir = tempfile.mkdtemp(prefix="astral-test-")
        cls.server = make_server("127.0.0.1", 0, cls.data_dir)
        cls.port = cls.server.server_address[1]
        cls.thread = threading.Thread(target=cls.server.serve_forever,
                                      daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        shutil.rmtree(cls.data_dir, ignore_errors=True)

    def request(self, method, path, body=None):
        conn = http.client.HTTPConnection("127.0.0.1", self.port,
                                         timeout=10)
        headers = {"Content-Type": "application/json"}
        payload = json.dumps(body) if body is not None else None
        conn.request(method, path, body=payload, headers=headers)
        resp = conn.getresponse()
        raw = resp.read()
        conn.close()
        data = json.loads(raw.decode("utf-8")) if raw else {}
        return resp.status, data, resp.getheader("Access-Control-Allow-Origin")

    def make_room(self, world_id="niitty01"):
        status, data, _ = self.request("POST", "/api/rooms",
                                       {"world_id": world_id})
        self.assertEqual(status, 201, data)
        return data["room_id"]


# ----------------------------------------------------------------------
# terrain + worlds (no HTTP)
# ----------------------------------------------------------------------

class TerrainTest(unittest.TestCase):
    def test_height_is_finite_and_in_range(self):
        for x, z in [(0, 0), (-4.9, 4.9), (3.3, 3.22), (-3.55, 0)]:
            h = terrain.terrain_height(x, z)
            self.assertIsNotNone(h)
            self.assertTrue(-0.98 <= h <= 1.35, (x, z, h))

    def test_height_outside_board_is_none(self):
        self.assertIsNone(terrain.terrain_height(5.1, 0))
        self.assertIsNone(terrain.terrain_height(0, -5.01))
        self.assertIsNone(terrain.terrain_height(float("nan"), 0))

    def test_grid_sample_matches_direct_height(self):
        grid = terrain.build_grid()
        self.assertEqual(len(grid), 25 * 25)
        # Exact on grid nodes; bilinear interpolation is close off-grid.
        for ix, iz in [(0, 0), (12, 12), (24, 24), (5, 20)]:
            x = -5 + ix * terrain.STEP
            z = -5 + iz * terrain.STEP
            self.assertAlmostEqual(terrain.sample(grid, x, z),
                                   terrain.terrain_height(x, z), places=4)
        for x, z in [(1.3, -2.7), (-4.5, 4.5)]:
            self.assertAlmostEqual(terrain.sample(grid, x, z),
                                   terrain.terrain_height(x, z), delta=0.01)

    def test_sample_outside_is_none(self):
        grid = terrain.build_grid()
        self.assertIsNone(terrain.sample(grid, 6, 0))

    def test_lake_is_water(self):
        s = terrain.classify_surface(3.3, 3.22, {"pond": False})
        self.assertEqual((s["type"], s["kind"]), ("water", "lake"))
        self.assertAlmostEqual(s["height"], -0.588)

    def test_river_is_water(self):
        s = terrain.classify_surface(-3.55, 0.0, {"pond": False})
        self.assertEqual((s["type"], s["kind"]), ("water", "river"))

    def test_lava_only_when_feature_active(self):
        active = terrain.classify_surface(-2.2, -3.6, {"lava": True})
        self.assertEqual((active["type"], active["kind"]), ("lava", "lava"))
        self.assertEqual(active["walk"], "hazard")
        self.assertEqual(active["touch"], "lava")
        inactive = terrain.classify_surface(-2.2, -3.6, {"lava": False})
        self.assertNotEqual(inactive["type"], "lava")

    def test_fall_curtain_is_blocked(self):
        s = terrain.classify_surface(0.8, -1.2, {"fall": True})
        self.assertEqual((s["type"], s["kind"]), ("fall", "fall-curtain"))
        self.assertIsNone(s["height"])
        self.assertEqual(s["walk"], "blocked")

    def test_pond_deep_and_shore(self):
        deep = terrain.classify_surface(0.6, 3.6, {"pond": True})
        self.assertEqual(deep["kind"], "water-deep")
        shore = terrain.classify_surface(0.6, 4.6, {"pond": True})
        self.assertEqual(shore["kind"], "shore")
        self.assertEqual(shore["walk"], "walkable")

    def test_land_is_walkable(self):
        s = terrain.classify_surface(0, 0, {})
        self.assertEqual(s["type"], "land")
        self.assertEqual(s["walk"], "walkable")


class WorldsTest(unittest.TestCase):
    def test_both_worlds_build(self):
        for wid in ("niitty01", "laavaranta01"):
            w = worlds.build_world(wid)
            self.assertEqual(w["id"], wid)
            self.assertEqual(len(w["items"]), 3)
            self.assertEqual(w["bounds"], {"x": [-5, 5], "z": [-5, 5]})

    def test_items_sit_on_walkable_land(self):
        for wid in ("niitty01", "laavaranta01"):
            w = worlds.build_world(wid)
            for item in w["items"]:
                self.assertIsNotNone(item["y"], (wid, item))
                s = terrain.classify_surface(item["x"], item["z"],
                                             w["features"],
                                             w["terrain"]["river_shift"],
                                             tuple(w["terrain"]["lake"]),
                                             tuple(w["terrain"]["lake_size"]))
                self.assertEqual(s["type"], "land", (wid, item, s))
                self.assertEqual(s["walk"], "walkable")

    def test_spawn_matches_terrain(self):
        w = worlds.build_world("niitty01")
        self.assertAlmostEqual(
            w["spawn"]["y"], terrain.sample(w["grid"], 0, 0), places=4)

    def test_unknown_world_raises(self):
        with self.assertRaises(KeyError):
            worlds.build_world("nope01")


# ----------------------------------------------------------------------
# storage (no HTTP)
# ----------------------------------------------------------------------

class StorageTest(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.mkdtemp(prefix="astral-save-")

    def tearDown(self):
        shutil.rmtree(self.dir, ignore_errors=True)

    def test_roundtrip_list_delete(self):
        payload = {"world_id": "niitty01", "players": {"a": 1},
                   "items": []}
        storage.save_game(self.dir, "ilta", payload)
        self.assertEqual(storage.list_saves(self.dir), ["ilta"])
        loaded = storage.load_game(self.dir, "ilta")
        self.assertEqual(loaded["world_id"], "niitty01")
        self.assertEqual(loaded["format"], storage.FORMAT)
        self.assertTrue(storage.delete_save(self.dir, "ilta"))
        self.assertEqual(storage.list_saves(self.dir), [])
        self.assertFalse(storage.delete_save(self.dir, "ilta"))

    def test_missing_save(self):
        with self.assertRaises(storage.SaveNotFound):
            storage.load_game(self.dir, "puuttuu")

    def test_corrupt_save(self):
        with open(os.path.join(self.dir, "rikki.json"), "w") as fh:
            fh.write("{not json")
        with self.assertRaises(storage.SaveCorrupt):
            storage.load_game(self.dir, "rikki")
        with open(os.path.join(self.dir, "vaara.json"), "w") as fh:
            json.dump({"format": "something-else"}, fh)
        with self.assertRaises(storage.SaveCorrupt):
            storage.load_game(self.dir, "vaara")

    def test_bad_names_rejected(self):
        for bad in ("../escape", "a/b", "", "a" * 65, None, 42):
            with self.assertRaises(storage.InvalidSaveName, msg=bad):
                storage.save_game(self.dir, bad, {"world_id": "x",
                                                  "players": {},
                                                  "items": []})


# ----------------------------------------------------------------------
# HTTP API
# ----------------------------------------------------------------------

class HealthAndWorldsTest(HttpCase):
    def test_health(self):
        status, data, cors = self.request("GET", "/health")
        self.assertEqual(status, 200)
        self.assertEqual(data["status"], "ok")
        self.assertEqual(cors, "*")

    def test_options_preflight(self):
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=5)
        conn.request("OPTIONS", "/api/worlds")
        resp = conn.getresponse()
        resp.read()
        conn.close()
        self.assertEqual(resp.status, 204)

    def test_list_worlds(self):
        status, data, _ = self.request("GET", "/api/worlds")
        self.assertEqual(status, 200)
        ids = [w["id"] for w in data["worlds"]]
        self.assertEqual(ids, ["laavaranta01", "niitty01"])
        self.assertEqual(len(data["worlds"][0]["items"]), 3)

    def test_get_world_and_unknown(self):
        status, data, _ = self.request("GET", "/api/worlds/niitty01")
        self.assertEqual(status, 200)
        self.assertEqual(data["name"], "Niitty")
        status, data, _ = self.request("GET", "/api/worlds/nope01")
        self.assertEqual(status, 404)
        self.assertEqual(data["error"], "world_not_found")

    def test_height_endpoint(self):
        status, data, _ = self.request(
            "GET", "/api/worlds/niitty01/height?x=0&z=0")
        self.assertEqual(status, 200)
        self.assertTrue(-0.98 <= data["height"] <= 1.35)
        status, data, _ = self.request(
            "GET", "/api/worlds/niitty01/height?x=9&z=0")
        self.assertEqual(status, 200)
        self.assertIsNone(data["height"])
        status, data, _ = self.request("GET", "/api/worlds/niitty01/height")
        self.assertEqual(status, 400)

    def test_surface_endpoint(self):
        status, data, _ = self.request(
            "GET", "/api/worlds/niitty01/surface?x=3.3&z=3.22")
        self.assertEqual(status, 200)
        self.assertEqual(data["surface"]["type"], "water")
        status, data, _ = self.request(
            "GET", "/api/worlds/laavaranta01/surface?x=-2.2&z=-3.6")
        self.assertEqual(data["surface"]["type"], "lava")

    def test_unknown_endpoint(self):
        status, data, _ = self.request("GET", "/api/nope")
        self.assertEqual(status, 404)

    def test_invalid_json(self):
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=5)
        conn.request("POST", "/api/rooms", body="{broken",
                     headers={"Content-Type": "application/json"})
        resp = conn.getresponse()
        raw = resp.read()
        conn.close()
        self.assertEqual(resp.status, 400)
        self.assertEqual(json.loads(raw)["error"], "invalid_json")


class RoomsTest(HttpCase):
    def test_create_room_unknown_world(self):
        status, data, _ = self.request("POST", "/api/rooms",
                                       {"world_id": "nope01"})
        self.assertEqual(status, 404)

    def test_join_leave_flow(self):
        room = self.make_room()
        status, data, _ = self.request(
            "POST", "/api/rooms/%s/join" % room,
            {"player_id": "mika", "character": "rabbit", "name": "Mika"})
        self.assertEqual(status, 200)
        self.assertEqual(data["player"]["character"], "rabbit")
        self.assertEqual(data["player"]["x"], 0.0)
        self.assertEqual(data["room"]["version"], 2)
        # duplicate join
        status, data, _ = self.request(
            "POST", "/api/rooms/%s/join" % room,
            {"player_id": "mika", "character": "fox"})
        self.assertEqual(status, 409)
        # bad character
        status, data, _ = self.request(
            "POST", "/api/rooms/%s/join" % room,
            {"player_id": "kettu", "character": "unicorn"})
        self.assertEqual(status, 400)
        # leave + leave again
        status, data, _ = self.request(
            "POST", "/api/rooms/%s/leave" % room, {"player_id": "mika"})
        self.assertEqual(status, 200)
        status, data, _ = self.request(
            "POST", "/api/rooms/%s/leave" % room, {"player_id": "mika"})
        self.assertEqual(status, 404)

    def test_state_update_validation(self):
        room = self.make_room()
        self.request("POST", "/api/rooms/%s/join" % room,
                     {"player_id": "mika", "character": "rabbit"})
        status, data, _ = self.request(
            "POST", "/api/rooms/%s/players/mika/state" % room,
            {"x": 1.0, "y": 0.1, "z": 2.0})
        self.assertEqual(status, 200)
        self.assertEqual((data["player"]["x"], data["player"]["z"]),
                         (1.0, 2.0))
        for bad in ({"x": 6, "y": 0, "z": 0},
                    {"x": 0, "y": 5, "z": 0},
                    {"x": "a", "y": 0, "z": 0},
                    {"x": 0, "z": 0}):
            status, data, _ = self.request(
                "POST", "/api/rooms/%s/players/mika/state" % room, bad)
            self.assertEqual(status, 400, bad)
        status, data, _ = self.request(
            "POST", "/api/rooms/%s/players/ghost/state" % room,
            {"x": 0, "y": 0, "z": 0})
        self.assertEqual(status, 404)
        status, data, _ = self.request(
            "POST", "/api/rooms/nope01/players/mika/state",
            {"x": 0, "y": 0, "z": 0})
        self.assertEqual(status, 404)

    def test_collect_flow(self):
        room = self.make_room()
        self.request("POST", "/api/rooms/%s/join" % room,
                     {"player_id": "mika", "character": "rabbit"})
        # too far away from every carrot at spawn
        status, data, _ = self.request(
            "POST", "/api/rooms/%s/collect" % room,
            {"player_id": "mika", "item_id": "carrot-1"})
        self.assertEqual(status, 409)
        self.assertEqual(data["error"], "too_far")
        # walk to carrot-1 (-1.7, 2.1) and collect
        status, world, _ = self.request("GET", "/api/worlds/niitty01")
        carrot = next(i for i in world["items"] if i["id"] == "carrot-1")
        status, data, _ = self.request(
            "POST", "/api/rooms/%s/players/mika/state" % room,
            {"x": carrot["x"], "y": carrot["y"], "z": carrot["z"]})
        self.assertEqual(status, 200)
        status, data, _ = self.request(
            "POST", "/api/rooms/%s/collect" % room,
            {"player_id": "mika", "item_id": "carrot-1"})
        self.assertEqual(status, 200)
        self.assertEqual(data["item"]["collected_by"], "mika")
        # already collected
        status, data, _ = self.request(
            "POST", "/api/rooms/%s/collect" % room,
            {"player_id": "mika", "item_id": "carrot-1"})
        self.assertEqual(status, 409)
        # unknown item
        status, data, _ = self.request(
            "POST", "/api/rooms/%s/collect" % room,
            {"player_id": "mika", "item_id": "carrot-9"})
        self.assertEqual(status, 404)

    def test_two_players_share_state(self):
        room = self.make_room()
        self.request("POST", "/api/rooms/%s/join" % room,
                     {"player_id": "mika", "character": "rabbit"})
        self.request("POST", "/api/rooms/%s/join" % room,
                     {"player_id": "gpt", "character": "fox"})
        status, data, _ = self.request("GET", "/api/rooms/%s" % room)
        self.assertEqual(status, 200)
        self.assertEqual(set(data["players"]), {"mika", "gpt"})
        v0 = data["version"]
        self.request("POST", "/api/rooms/%s/players/gpt/state" % room,
                     {"x": 1, "y": 0, "z": 1})
        status, data, _ = self.request("GET", "/api/rooms/%s" % room)
        self.assertEqual(data["version"], v0 + 1)
        self.assertEqual(data["players"]["gpt"]["x"], 1)

    def test_room_list(self):
        room = self.make_room()
        status, data, _ = self.request("GET", "/api/rooms")
        self.assertEqual(status, 200)
        self.assertIn(room, [r["room_id"] for r in data["rooms"]])


class SaveLoadTest(HttpCase):
    def test_save_load_roundtrip(self):
        room = self.make_room()
        self.request("POST", "/api/rooms/%s/join" % room,
                     {"player_id": "mika", "character": "rabbit"})
        self.request("POST", "/api/rooms/%s/players/mika/state" % room,
                     {"x": 1.5, "y": 0.0, "z": -2.0})
        status, data, _ = self.request(
            "POST", "/api/rooms/%s/save" % room, {"name": "ilta"})
        self.assertEqual(status, 200)
        self.assertEqual(data["name"], "ilta")
        status, data, _ = self.request("GET", "/api/saves")
        self.assertIn("ilta", data["saves"])
        status, data, _ = self.request("GET", "/api/saves/ilta")
        self.assertEqual(status, 200)
        self.assertEqual(data["players"]["mika"]["x"], 1.5)
        # load into a fresh room of the same world
        room2 = self.make_room()
        status, data, _ = self.request(
            "POST", "/api/rooms/%s/load" % room2, {"name": "ilta"})
        self.assertEqual(status, 200)
        self.assertEqual(data["room"]["players"]["mika"]["x"], 1.5)
        # load into a room of the other world -> conflict
        room3 = self.make_room("laavaranta01")
        status, data, _ = self.request(
            "POST", "/api/rooms/%s/load" % room3, {"name": "ilta"})
        self.assertEqual(status, 409)
        self.assertEqual(data["error"], "world_mismatch")
        # delete
        status, data, _ = self.request("DELETE", "/api/saves/ilta")
        self.assertEqual(status, 200)
        status, data, _ = self.request("GET", "/api/saves/ilta")
        self.assertEqual(status, 404)

    def test_missing_and_corrupt_saves(self):
        room = self.make_room()
        status, data, _ = self.request(
            "POST", "/api/rooms/%s/load" % room, {"name": "puuttuu"})
        self.assertEqual(status, 404)
        with open(os.path.join(self.data_dir, "rikki.json"), "w") as fh:
            fh.write("{broken")
        status, data, _ = self.request("GET", "/api/saves/rikki")
        self.assertEqual(status, 422)
        self.assertEqual(data["error"], "save_corrupt")
        status, data, _ = self.request(
            "POST", "/api/rooms/%s/save" % room, {"name": "../x"})
        self.assertEqual(status, 400)


if __name__ == "__main__":
    unittest.main(verbosity=2)
