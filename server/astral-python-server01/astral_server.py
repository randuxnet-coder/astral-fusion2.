"""ASTRAL Python server — HTTP backend for Astral test worlds.

Standard library only (Python >= 3.11, tested on 3.12). No external
dependencies: ``python3 astral_server.py`` is enough.

What it does
------------
* Serves the two test worlds (see ``worlds.py``) with D14B-compatible
  terrain heights and surface classification.
* Rooms: players join a room, share one world state (positions and
  collected items) and poll it. Every mutation bumps ``version``,
  so a client can poll ``GET /api/rooms/<id>`` and re-render only
  when ``version`` changes. This is polling-based synchronisation —
  a readiness structure, NOT a finished real-time multiplayer game.
  See README.md for what is implemented vs. planned.
* Saves: room state can be saved to / loaded from JSON files
  (see ``storage.py``).

Run::

    python3 astral_server.py [--host 127.0.0.1] [--port 8765]
                             [--data-dir data]

Endpoints (all JSON; errors are ``{"error": ..., "detail": ...}``)
-----------------------------------------------------------------
GET  /health
GET  /api/worlds
GET  /api/worlds/<id>
GET  /api/worlds/<id>/height?x=<float>&z=<float>
GET  /api/worlds/<id>/surface?x=<float>&z=<float>
POST /api/rooms                      {"world_id": "niitty01"}
GET  /api/rooms
GET  /api/rooms/<room>
POST /api/rooms/<room>/join          {"player_id": "mika", "character": "rabbit", "name": "Mika"}
POST /api/rooms/<room>/leave         {"player_id": "mika"}
POST /api/rooms/<room>/players/<player>/state
                                     {"x": 1.0, "y": 0.1, "z": 2.0, "character": "fox"}
POST /api/rooms/<room>/collect       {"player_id": "mika", "item_id": "carrot-1"}
POST /api/rooms/<room>/save          {"name": "ilta"}
POST /api/rooms/<room>/load          {"name": "ilta"}
GET  /api/saves
GET  /api/saves/<name>
DELETE /api/saves/<name>

CORS: ``Access-Control-Allow-Origin: *`` is sent for local
development only. Do not expose this server to the public internet
as-is; there is no authentication. Production use needs auth,
per-room secrets and a real deployment story — none of that is in
this task.
"""

import argparse
import json
import math
import os
import secrets
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import storage
import terrain
import worlds

VERSION = "astral-python-server01/1.0.0"


class ApiError(Exception):
    def __init__(self, status, error, detail=""):
        super().__init__(error)
        self.status = status
        self.error = error
        self.detail = detail


def _is_number(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool) \
        and math.isfinite(v)


class ServerState:
    """In-memory rooms. All mutations go through one lock."""

    def __init__(self, data_dir):
        self.data_dir = data_dir
        self.lock = threading.Lock()
        self.rooms = {}
        self.world_cache = {}

    def world(self, world_id):
        if world_id not in worlds.WORLDS:
            raise ApiError(404, "world_not_found",
                           "no world %r" % (world_id,))
        if world_id not in self.world_cache:
            self.world_cache[world_id] = worlds.build_world(world_id)
        return self.world_cache[world_id]

    def create_room(self, world_id):
        world = self.world(world_id)
        room_id = "room-" + secrets.token_hex(4)
        room = {
            "room_id": room_id,
            "world_id": world["id"],
            "created_at": time.time(),
            "version": 1,
            "players": {},
            "items": [{k: v for k, v in item.items()}
                      for item in world["items"]],
        }
        self.rooms[room_id] = room
        return room

    def get_room(self, room_id):
        room = self.rooms.get(room_id)
        if room is None:
            raise ApiError(404, "room_not_found",
                           "no room %r" % (room_id,))
        return room

    def join(self, room, player_id, character, name):
        if not isinstance(player_id, str) or not player_id \
                or len(player_id) > 64:
            raise ApiError(400, "invalid_player_id",
                           "player_id must be a non-empty string")
        if character not in worlds.CHARACTERS:
            raise ApiError(400, "invalid_character",
                           "character must be one of %s"
                           % (", ".join(worlds.CHARACTERS),))
        if player_id in room["players"]:
            raise ApiError(409, "already_joined",
                           "player %r is already in the room"
                           % (player_id,))
        if len(room["players"]) >= worlds.MAX_PLAYERS_PER_ROOM:
            raise ApiError(409, "room_full",
                           "room holds at most %d players"
                           % worlds.MAX_PLAYERS_PER_ROOM)
        world = self.world(room["world_id"])
        spawn = world["spawn"]
        room["players"][player_id] = {
            "player_id": player_id,
            "name": name if isinstance(name, str) else player_id,
            "character": character,
            "x": spawn["x"], "y": spawn["y"], "z": spawn["z"],
            "joined_at": time.time(),
            "updated_at": time.time(),
        }
        room["version"] += 1
        return room["players"][player_id]

    def leave(self, room, player_id):
        if player_id not in room["players"]:
            raise ApiError(404, "player_not_found",
                           "player %r is not in the room" % (player_id,))
        del room["players"][player_id]
        room["version"] += 1

    def set_player_state(self, room, player_id, body):
        player = room["players"].get(player_id)
        if player is None:
            raise ApiError(404, "player_not_found",
                           "player %r is not in the room" % (player_id,))
        for key in ("x", "y", "z"):
            if key not in body or not _is_number(body[key]):
                raise ApiError(400, "invalid_position",
                               "%r must be a finite number" % (key,))
        x, y, z = body["x"], body["y"], body["z"]
        if abs(x) > 5 or abs(z) > 5:
            raise ApiError(400, "out_of_bounds",
                           "x and z must be inside [-5, 5] (D14B board)")
        if y < -1 or y > 3:
            raise ApiError(400, "out_of_bounds",
                           "y must be inside [-1, 3]")
        if "character" in body:
            if body["character"] not in worlds.CHARACTERS:
                raise ApiError(400, "invalid_character",
                               "character must be one of %s"
                               % (", ".join(worlds.CHARACTERS),))
            player["character"] = body["character"]
        player["x"], player["y"], player["z"] = x, y, z
        player["updated_at"] = time.time()
        room["version"] += 1
        return player

    def collect(self, room, player_id, item_id):
        player = room["players"].get(player_id)
        if player is None:
            raise ApiError(404, "player_not_found",
                           "player %r is not in the room" % (player_id,))
        item = next((i for i in room["items"] if i["id"] == item_id), None)
        if item is None:
            raise ApiError(404, "item_not_found",
                           "no item %r in this room" % (item_id,))
        if item["collected_by"] is not None:
            raise ApiError(409, "already_collected",
                           "item %r was already collected by %r"
                           % (item_id, item["collected_by"]))
        dx = player["x"] - item["x"]
        dz = player["z"] - item["z"]
        dy = player["y"] - item["y"]
        if math.hypot(dx, dz) > worlds.COLLECT_RADIUS \
                or abs(dy) > worlds.COLLECT_DY:
            raise ApiError(409, "too_far",
                           "player must be within %.2f m (XZ) and "
                           "|dy| < %.2f m of the item"
                           % (worlds.COLLECT_RADIUS, worlds.COLLECT_DY))
        item["collected_by"] = player_id
        room["version"] += 1
        return item

    def save_room(self, room, name):
        payload = {
            "world_id": room["world_id"],
            "room_id": room["room_id"],
            "version": room["version"],
            "players": room["players"],
            "items": room["items"],
        }
        try:
            path = storage.save_game(self.data_dir, name, payload)
        except storage.InvalidSaveName as exc:
            raise ApiError(400, "invalid_save_name", str(exc))
        return {"name": name, "path": os.path.basename(path),
                "world_id": room["world_id"], "version": room["version"]}

    def load_into_room(self, room, name):
        try:
            record = storage.load_game(self.data_dir, name)
        except storage.SaveNotFound as exc:
            raise ApiError(404, "save_not_found", str(exc))
        except storage.SaveCorrupt as exc:
            raise ApiError(422, "save_corrupt", str(exc))
        except storage.InvalidSaveName as exc:
            raise ApiError(400, "invalid_save_name", str(exc))
        if record["world_id"] != room["world_id"]:
            raise ApiError(409, "world_mismatch",
                           "save %r is for world %r, room is %r"
                           % (name, record["world_id"], room["world_id"]))
        room["players"] = record["players"]
        room["items"] = record["items"]
        room["version"] += 1
        return room


def _public_room(room):
    return {
        "room_id": room["room_id"],
        "world_id": room["world_id"],
        "created_at": room["created_at"],
        "version": room["version"],
        "players": room["players"],
        "items": room["items"],
    }


class Handler(BaseHTTPRequestHandler):
    state = None  # set by make_server()
    quiet = False  # set True in tests to keep unittest output readable
    protocol_version = "HTTP/1.1"

    def log_message(self, fmt, *args):  # keep stdout readable
        if self.quiet:
            return
        sys.stderr.write("[astral] %s - %s\n"
                         % (self.address_string(), fmt % args))

    # -- plumbing ------------------------------------------------------
    def _send_json(self, status, payload):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Methods",
                         "GET, POST, DELETE, OPTIONS")
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self):
        length = int(self.headers.get("Content-Length") or 0)
        if length <= 0:
            return {}
        raw = self.rfile.read(length)
        try:
            data = json.loads(raw.decode("utf-8"))
        except (ValueError, UnicodeDecodeError):
            raise ApiError(400, "invalid_json", "request body is not JSON")
        if not isinstance(data, dict):
            raise ApiError(400, "invalid_json",
                           "request body must be a JSON object")
        return data

    def _query_float(self, query, name):
        values = query.get(name)
        if not values:
            raise ApiError(400, "missing_param",
                           "query param %r is required" % (name,))
        try:
            value = float(values[0])
        except ValueError:
            raise ApiError(400, "invalid_param",
                           "query param %r must be a number" % (name,))
        if not math.isfinite(value):
            raise ApiError(400, "invalid_param",
                           "query param %r must be finite" % (name,))
        return value

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Content-Length", "0")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Methods",
                         "GET, POST, DELETE, OPTIONS")
        self.end_headers()

    def do_GET(self):
        self._dispatch("GET")

    def do_POST(self):
        self._dispatch("POST")

    def do_DELETE(self):
        self._dispatch("DELETE")

    # -- routing -------------------------------------------------------
    def _dispatch(self, method):
        try:
            parsed = urlparse(self.path)
            parts = [p for p in parsed.path.split("/") if p]
            query = parse_qs(parsed.query)
            with self.state.lock:
                self._route(method, parts, query)
        except ApiError as exc:
            self._send_json(exc.status, {"error": exc.error,
                                         "detail": exc.detail})
        except BrokenPipeError:
            pass
        except Exception as exc:  # never leak a stack trace to clients
            self._send_json(500, {"error": "internal_error",
                                  "detail": str(exc)})

    def _route(self, method, parts, query):
        st = self.state
        if method == "GET" and parts == ["health"]:
            self._send_json(200, {"status": "ok", "version": VERSION})
            return
        if parts[:1] == ["api"] and len(parts) >= 2 and parts[1] == "worlds":
            self._route_worlds(method, parts[1:], query)
            return
        if parts[:1] == ["api"] and len(parts) >= 2 and parts[1] == "rooms":
            self._route_rooms(method, parts[1:], query)
            return
        if parts[:1] == ["api"] and len(parts) >= 2 and parts[1] == "saves":
            self._route_saves(method, parts[1:], query)
            return
        raise ApiError(404, "not_found", "no such endpoint")

    def _route_worlds(self, method, parts, query):
        st = self.state
        if method == "GET" and parts == ["worlds"]:
            self._send_json(200, {"worlds": [
                worlds.world_summary(st.world(wid))
                for wid in sorted(worlds.WORLDS)]})
            return
        if method == "GET" and len(parts) == 2:
            world = st.world(parts[1])
            self._send_json(200, worlds.world_summary(world))
            return
        if method == "GET" and len(parts) == 3 and parts[2] == "height":
            world = st.world(parts[1])
            x = self._query_float(query, "x")
            z = self._query_float(query, "z")
            height = worlds.height_at(world, x, z)
            self._send_json(200, {"world_id": world["id"], "x": x, "z": z,
                                  "height": height})
            return
        if method == "GET" and len(parts) == 3 and parts[2] == "surface":
            world = st.world(parts[1])
            x = self._query_float(query, "x")
            z = self._query_float(query, "z")
            surface = terrain.classify_surface(
                x, z, world["features"], world["terrain"]["river_shift"],
                tuple(world["terrain"]["lake"]),
                tuple(world["terrain"]["lake_size"]))
            if surface is None:
                self._send_json(200, {"world_id": world["id"], "x": x,
                                      "z": z, "surface": None})
            else:
                self._send_json(200, {"world_id": world["id"], "x": x,
                                      "z": z, "surface": surface})
            return
        raise ApiError(404, "not_found", "no such world endpoint")

    def _route_rooms(self, method, parts, query):
        st = self.state
        if method == "POST" and parts == ["rooms"]:
            body = self._read_json()
            world_id = body.get("world_id")
            if not isinstance(world_id, str):
                raise ApiError(400, "invalid_world_id",
                               "world_id must be a string")
            room = st.create_room(world_id)
            self._send_json(201, _public_room(room))
            return
        if method == "GET" and parts == ["rooms"]:
            self._send_json(200, {"rooms": [
                _public_room(r) for r in st.rooms.values()]})
            return
        if len(parts) >= 2:
            room = st.get_room(parts[1])
            if method == "GET" and len(parts) == 2:
                self._send_json(200, _public_room(room))
                return
            if method == "POST" and len(parts) == 3 \
                    and parts[2] == "join":
                body = self._read_json()
                player = st.join(room, body.get("player_id"),
                                 body.get("character", "rabbit"),
                                 body.get("name"))
                self._send_json(200, {"room": _public_room(room),
                                      "player": player})
                return
            if method == "POST" and len(parts) == 3 \
                    and parts[2] == "leave":
                body = self._read_json()
                st.leave(room, body.get("player_id"))
                self._send_json(200, {"room": _public_room(room)})
                return
            if method == "POST" and len(parts) == 3 \
                    and parts[2] == "collect":
                body = self._read_json()
                item = st.collect(room, body.get("player_id"),
                                  body.get("item_id"))
                self._send_json(200, {"room": _public_room(room),
                                      "item": item})
                return
            if method == "POST" and len(parts) == 3 \
                    and parts[2] == "save":
                body = self._read_json()
                result = st.save_room(room, body.get("name"))
                self._send_json(200, result)
                return
            if method == "POST" and len(parts) == 3 \
                    and parts[2] == "load":
                body = self._read_json()
                st.load_into_room(room, body.get("name"))
                self._send_json(200, {"room": _public_room(room)})
                return
            if method == "POST" and len(parts) == 5 \
                    and parts[2] == "players" and parts[4] == "state":
                body = self._read_json()
                player = st.set_player_state(room, parts[3], body)
                self._send_json(200, {"room": _public_room(room),
                                      "player": player})
                return
        raise ApiError(404, "not_found", "no such room endpoint")

    def _route_saves(self, method, parts, query):
        st = self.state
        if method == "GET" and parts == ["saves"]:
            self._send_json(200, {"saves": storage.list_saves(
                st.data_dir)})
            return
        if len(parts) == 2:
            name = parts[1]
            if method == "GET":
                try:
                    record = storage.load_game(st.data_dir, name)
                except storage.SaveNotFound as exc:
                    raise ApiError(404, "save_not_found", str(exc))
                except storage.SaveCorrupt as exc:
                    raise ApiError(422, "save_corrupt", str(exc))
                except storage.InvalidSaveName as exc:
                    raise ApiError(400, "invalid_save_name", str(exc))
                self._send_json(200, record)
                return
            if method == "DELETE":
                try:
                    deleted = storage.delete_save(st.data_dir, name)
                except storage.InvalidSaveName as exc:
                    raise ApiError(400, "invalid_save_name", str(exc))
                if not deleted:
                    raise ApiError(404, "save_not_found",
                                   "no save named %r" % (name,))
                self._send_json(200, {"deleted": name})
                return
        raise ApiError(404, "not_found", "no such save endpoint")


def make_server(host, port, data_dir):
    state = ServerState(data_dir)
    Handler.state = state
    return ThreadingHTTPServer((host, port), Handler)


def main(argv=None):
    parser = argparse.ArgumentParser(
        description="Astral Python test server (stdlib only).")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--data-dir", default=None,
                        help="save directory (default: data/ next to "
                             "this file)")
    parser.add_argument("--quiet", action="store_true",
                        help="suppress per-request log lines")
    args = parser.parse_args(argv)
    Handler.quiet = args.quiet
    data_dir = args.data_dir or os.path.join(
        os.path.dirname(os.path.abspath(__file__)), "data")
    server = make_server(args.host, args.port, data_dir)
    print("Astral Python server %s" % VERSION)
    print("Listening on http://%s:%d  (data: %s)"
          % (args.host, args.port, data_dir))
    print("Worlds: %s" % ", ".join(sorted(worlds.WORLDS)))
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
