"""Astral-moninpelikokeilun asiakas (ASTRAL-MULTIPLAYER01).

Pieni, vain Pythonin standardikirjastoa kayttava HTTP-asiakas Astralin
Python-palvelimelle (``server/astral-python-server01``, draft PR #61).

Palvelimen sopimus (luettu palvelimen koodista, haara
``feature/astral-python-server01``, commit
``bb960cb207379f6d143cade83e0835b315a87660``):

* Maailmat: ``niitty01`` (Niitty) ja ``laavaranta01`` (Laavaranta).
  D14B-koordinaatit, x ja z valilla [-5, 5], Y-up.
* Huone: ``POST /api/rooms {"world_id"}`` -> 201, ``room_id`` muotoa
  ``room-<8 hex>``. Huoneen ``version`` kasvaa jokaisella muutoksella;
  asiakas synkronoi pollaamalla ``GET /api/rooms/<id>``.
* Liittyminen: ``POST /api/rooms/<id>/join``
  ``{"player_id", "character", "name"}``; hahmot rabbit/fox/snake/
  dragon; max 8 pelaajaa huoneessa. Toinen liittyminen samalla
  ``player_id``:lla -> 409 ``already_joined``.
* Sijainti: ``POST /api/rooms/<id>/players/<player>/state``
  ``{"x", "y", "z"}``; rajat x,z in [-5, 5], y in [-1, 3].
* Kerays: ``POST /api/rooms/<id>/collect``
  ``{"player_id", "item_id"}``; pelaajan oltava 0.62 m (XZ) ja
  |dy| < 0.65 m esineesta, muuten 409 ``too_far``. Jo keratty
  esine -> 409 ``already_collected`` (vain ensimmainen kerays
  onnistuu; palvelimen lukko tekee siita atomisen).
* Virheet ovat aina ``{"error": ..., "detail": ...}``.

Tama asiakas ei arvaa palvelimen rajapintaa: jokainen kutsu vastaa
ylla olevaa, palvelimen koodista luettua sopimusta. Jos palvelin
puuttuu tai sen rajapinta muuttuu, kutsut epaonnistuvat selkealla
``ApiError``-virheella eika asiakas yrita muuta reittia.
"""

import json
import math
import time
import urllib.error
import urllib.request

DEFAULT_BASE_URL = "http://127.0.0.1:8765"

#: Kokeilun maailma: Niitty. Rauhallinen, ei laavaa/putousta, joten
#: kahden pelaajan porkkanakokeiluun ei tarvita pinnan vaaraluokkia.
#: Laavaranta (``laavaranta01``) on vaihtoehto myohemmin, kun halutaan
#: testata laava/putous-pintoja samalla asiakkaalla.
WORLD_ID = "niitty01"

#: Kerayssade (m, XZ-taso) palvelimen saannon mukaan.
COLLECT_RADIUS = 0.62


class ApiError(Exception):
    """Palvelimen palauttama virhe (HTTP-status + ``error``-koodi)."""

    def __init__(self, status, error, detail=""):
        super().__init__("%s %s: %s" % (status, error, detail))
        self.status = status
        self.error = error
        self.detail = detail


class AstralClient:
    """Ohut HTTP-asiakas Astral Python -palvelimelle."""

    def __init__(self, base_url=DEFAULT_BASE_URL, timeout=10):
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout

    # -- matalan tason kutsut --------------------------------------
    def _request(self, method, path, body=None):
        url = self.base_url + path
        data = None
        headers = {}
        if body is not None:
            data = json.dumps(body).encode("utf-8")
            headers["Content-Type"] = "application/json"
        req = urllib.request.Request(url, data=data, headers=headers,
                                     method=method)
        try:
            with urllib.request.urlopen(req, timeout=self.timeout) as resp:
                return resp.status, json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as exc:
            try:
                payload = json.loads(exc.read().decode("utf-8"))
            except (ValueError, UnicodeDecodeError):
                payload = {}
            raise ApiError(exc.code, payload.get("error", "http_error"),
                           payload.get("detail", "")) from exc
        except urllib.error.URLError as exc:
            raise ApiError(0, "connection_failed",
                           "palvelimeen %s ei saatu yhteytta: %s"
                           % (self.base_url, exc.reason)) from exc

    # -- palvelin ja maailmat ---------------------------------------
    def health(self):
        """GET /health -> {"status": "ok", "version": ...}."""
        return self._request("GET", "/health")[1]

    def list_worlds(self):
        """GET /api/worlds -> {"worlds": [...]}."""
        return self._request("GET", "/api/worlds")[1]

    def get_world(self, world_id):
        """GET /api/worlds/<id> -> maailman maaritelma."""
        return self._request("GET", "/api/worlds/%s" % world_id)[1]

    def height(self, world_id, x, z):
        """GET /api/worlds/<id>/height -> {"height": float|None}."""
        return self._request(
            "GET", "/api/worlds/%s/height?x=%s&z=%s" % (world_id, x, z))[1]

    # -- huoneet -----------------------------------------------------
    def create_room(self, world_id=WORLD_ID):
        """POST /api/rooms -> huone (201)."""
        return self._request("POST", "/api/rooms",
                             {"world_id": world_id})[1]

    def get_room(self, room_id):
        """GET /api/rooms/<id> -> huoneen jaettu tila + version."""
        return self._request("GET", "/api/rooms/%s" % room_id)[1]

    def join(self, room_id, player_id, character="rabbit", name=None):
        """POST .../join -> {"room": ..., "player": ...}."""
        return self._request(
            "POST", "/api/rooms/%s/join" % room_id,
            {"player_id": player_id, "character": character,
             "name": name if name is not None else player_id})[1]

    def leave(self, room_id, player_id):
        """POST .../leave -> {"room": ...}."""
        return self._request("POST", "/api/rooms/%s/leave" % room_id,
                             {"player_id": player_id})[1]

    def set_state(self, room_id, player_id, x, y, z, character=None):
        """POST .../players/<player>/state -> {"room": ..., "player": ...}."""
        body = {"x": x, "y": y, "z": z}
        if character is not None:
            body["character"] = character
        return self._request(
            "POST",
            "/api/rooms/%s/players/%s/state" % (room_id, player_id),
            body)[1]

    def collect(self, room_id, player_id, item_id):
        """POST .../collect -> {"room": ..., "item": ...}."""
        return self._request("POST", "/api/rooms/%s/collect" % room_id,
                             {"player_id": player_id,
                              "item_id": item_id})[1]

    # -- synkronointi ja liikkuminen ---------------------------------
    def poll_until_version(self, room_id, version, timeout=5.0,
                           interval=0.1):
        """Pollaa huonetta, kunnes ``version`` muuttuu.

        Palauttaa huoneen heti kun sen ``version`` != ``version``,
        tai ``None`` jos aikaraja ylittyy. Tama on palvelimen
        dokumentoitu synkronointitapa (polling, ei push/WebSocket).
        """
        deadline = time.monotonic() + timeout
        while True:
            room = self.get_room(room_id)
            if room["version"] != version:
                return room
            if time.monotonic() >= deadline:
                return None
            time.sleep(interval)

    def ground_y(self, world_id, x, z):
        """Maaston korkeus (x, z):ssa, tai None laudan ulkopuolella."""
        return self.height(world_id, x, z)["height"]

    def walk_to(self, room_id, player_id, world_id, target_x, target_z,
                step=0.3):
        """Kavele askelissa kohti (target_x, target_z).

        Jokainen askel hakee maaston korkeuden palvelimelta ja
        paivittaa pelaajan sijainnin palvelimelle, joten toinen
        pelaaja nakee liikkeen polleissaan. Palauttaa viimeisen
        pelaajatilan. Pysaytyy, kun etaisyys kohteeseen on alle
        ``COLLECT_RADIUS`` (keraysalueella) tai kohde on saavutettu.
        """
        room = self.get_room(room_id)
        player = room["players"][player_id]
        x, z = player["x"], player["z"]
        last = player
        while True:
            dx, dz = target_x - x, target_z - z
            dist = math.hypot(dx, dz)
            if dist <= COLLECT_RADIUS:
                break
            move = min(step, dist)
            x += dx / dist * move
            z += dz / dist * move
            y = self.ground_y(world_id, x, z)
            if y is None:
                raise ApiError(0, "outside_board",
                               "askel (%.2f, %.2f) on laudan ulkopuolella"
                               % (x, z))
            last = self.set_state(room_id, player_id, x, y, z)["player"]
        return last
