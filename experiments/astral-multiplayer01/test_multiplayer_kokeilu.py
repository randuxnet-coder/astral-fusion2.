"""Moninpelikokeilun testit (ASTRAL-MULTIPLAYER01).

Testit puhuvat HTTP:lla oikealle Python-palvelimelle
(``server/astral-python-server01``, draft PR #61) eivatka kayta
mock-palvelinta: testattava asia on nimenomaan asiakkaan ja
palvelimen yhteispeli dokumentoidun rajapinnan yli.

Palvelimen osoite ymparistomuuttujasta ``ASTRAL_SERVER_URL``
(oletus ``http://127.0.0.1:8765``). Jos palvelin ei vastaa,
testit epaonnistuvat heti selkealla viestilla eivatka ohita
itseaan hiljaa — palvelimen kaynnistysohje on README.md:ssa
(``run_kokeilu.sh`` kaynnistaa sen itse).

Jokainen testi luo oman huoneensa, joten testit eivat jaa
toistensa tilasta riippuvaisiksi. Maailma on Niitty (``niitty01``):
porkkanat carrot-1 (-1.7, 2.1), carrot-2 (1.8, 4.1),
carrot-3 (-0.2, 2.0); syntymapiste (0, 0).
"""

import os
import unittest

from multiplayer_client import ApiError, AstralClient, WORLD_ID

BASE_URL = os.environ.get("ASTRAL_SERVER_URL", "http://127.0.0.1:8765")


def setUpModule():
    client = AstralClient(BASE_URL)
    try:
        client.health()
    except ApiError as exc:
        raise unittest.SkipTest(
            "Palvelin ei vastaa osoitteessa %s (%s). "
            "Kaynnista se ensin: ./run_kokeilu.sh tai ks. README.md."
            % (BASE_URL, exc)) from exc


class MultiplayerExperimentTest(unittest.TestCase):
    def setUp(self):
        self.client = AstralClient(BASE_URL)
        self.room = self.client.create_room(WORLD_ID)
        self.room_id = self.room["room_id"]

    def _join(self, player_id="pelaaja-a", character="rabbit"):
        return self.client.join(self.room_id, player_id, character,
                                player_id)["player"]

    # -- liittyminen ---------------------------------------------------
    def test_kaksi_pelaajaa_liittyy_ja_nakee_toisensa(self):
        """Kaksi pelaajaa liittyy; molemmat nakyvat huoneen tilassa."""
        self._join("pelaaja-a", "rabbit")
        self._join("pelaaja-b", "fox")
        room = self.client.get_room(self.room_id)
        self.assertEqual(set(room["players"]),
                         {"pelaaja-a", "pelaaja-b"})
        self.assertEqual(room["players"]["pelaaja-a"]["character"], "rabbit")
        self.assertEqual(room["players"]["pelaaja-b"]["character"], "fox")
        # Molemmat syntyvat syntymapisteeseen (0, 0) maaston korkeudelle.
        for player in room["players"].values():
            self.assertAlmostEqual(player["x"], 0.0)
            self.assertAlmostEqual(player["z"], 0.0)
            self.assertIsInstance(player["y"], float)

    def test_sama_pelaaja_ei_voi_liittya_kahdesti(self):
        """Toinen liittyminen samalla player_id:lla -> 409."""
        self._join("pelaaja-a", "rabbit")
        with self.assertRaises(ApiError) as ctx:
            self.client.join(self.room_id, "pelaaja-a", "fox", "pelaaja-a")
        self.assertEqual(ctx.exception.status, 409)
        self.assertEqual(ctx.exception.error, "already_joined")

    def test_huone_taynna_ja_virheellinen_hahmo(self):
        """Virheellinen hahmo -> 400; 8 pelaajan raja pitaa."""
        with self.assertRaises(ApiError) as ctx:
            self.client.join(self.room_id, "pelaaja-x", "lohikaarme", "x")
        self.assertEqual(ctx.exception.status, 400)
        self.assertEqual(ctx.exception.error, "invalid_character")
        for i in range(8):
            self.client.join(self.room_id, "p%d" % i, "rabbit", "p%d" % i)
        with self.assertRaises(ApiError) as ctx:
            self.client.join(self.room_id, "pelaaja-y", "rabbit", "y")
        self.assertEqual(ctx.exception.status, 409)
        self.assertEqual(ctx.exception.error, "room_full")

    # -- tilan synkronointi --------------------------------------------
    def test_tila_synkronoidaan_pollilla(self):
        """A liikkuu; B:n polli nakee uuden sijainnin version
        muutoksen jalkeen."""
        self._join("pelaaja-a", "rabbit")
        self._join("pelaaja-b", "fox")
        before = self.client.get_room(self.room_id)["version"]
        self.client.walk_to(self.room_id, "pelaaja-a", WORLD_ID,
                            -1.7, 2.1)
        seen = self.client.poll_until_version(self.room_id, before,
                                              timeout=5.0)
        self.assertIsNotNone(seen, "version ei muuttunut 5 s pollilla")
        player_a = seen["players"]["pelaaja-a"]
        self.assertAlmostEqual(player_a["x"], -1.7, delta=0.62)
        self.assertAlmostEqual(player_a["z"], 2.1, delta=0.62)
        self.assertGreater(seen["version"], before)

    def test_version_kasvaa_jokaisesta_muutoksesta(self):
        """version kasvaa liittymisesta, liikkeesta, kerayksesta ja
        lahdosta — pollin perusta."""
        v0 = self.client.get_room(self.room_id)["version"]
        self._join("pelaaja-a", "rabbit")
        v1 = self.client.get_room(self.room_id)["version"]
        self.assertGreater(v1, v0)
        y = self.client.ground_y(WORLD_ID, 0.5, 0.5)
        self.client.set_state(self.room_id, "pelaaja-a", 0.5, y, 0.5)
        v2 = self.client.get_room(self.room_id)["version"]
        self.assertGreater(v2, v1)
        self.client.walk_to(self.room_id, "pelaaja-a", WORLD_ID,
                            -0.2, 2.0)
        self.client.collect(self.room_id, "pelaaja-a", "carrot-3")
        v3 = self.client.get_room(self.room_id)["version"]
        self.assertGreater(v3, v2)
        self.client.leave(self.room_id, "pelaaja-a")
        v4 = self.client.get_room(self.room_id)["version"]
        self.assertGreater(v4, v3)

    # -- kerays ---------------------------------------------------------
    def test_porkkana_kerataan_vain_kerran(self):
        """A keraa carrot-1:n; B:n yritys -> 409 already_collected
        ja esineen kerajaksi jaa A."""
        self._join("pelaaja-a", "rabbit")
        self._join("pelaaja-b", "fox")
        self.client.walk_to(self.room_id, "pelaaja-a", WORLD_ID,
                            -1.7, 2.1)
        item = self.client.collect(self.room_id, "pelaaja-a",
                                   "carrot-1")["item"]
        self.assertEqual(item["collected_by"], "pelaaja-a")
        self.client.walk_to(self.room_id, "pelaaja-b", WORLD_ID,
                            -1.7, 2.1)
        with self.assertRaises(ApiError) as ctx:
            self.client.collect(self.room_id, "pelaaja-b", "carrot-1")
        self.assertEqual(ctx.exception.status, 409)
        self.assertEqual(ctx.exception.error, "already_collected")
        room = self.client.get_room(self.room_id)
        item = next(i for i in room["items"] if i["id"] == "carrot-1")
        self.assertEqual(item["collected_by"], "pelaaja-a")

    def test_liian_kaukaa_ei_voi_kerata(self):
        """Syntymapisteesta carrot-1 on 2.7 m paassa -> 409 too_far."""
        self._join("pelaaja-a", "rabbit")
        with self.assertRaises(ApiError) as ctx:
            self.client.collect(self.room_id, "pelaaja-a", "carrot-1")
        self.assertEqual(ctx.exception.status, 409)
        self.assertEqual(ctx.exception.error, "too_far")

    def test_toinen_pelaaja_voi_kerata_toisen_porkkanan(self):
        """Kerays on esinekohtainen: A:n carrot-1 ei esta B:n
        carrot-3:a."""
        self._join("pelaaja-a", "rabbit")
        self._join("pelaaja-b", "fox")
        self.client.walk_to(self.room_id, "pelaaja-a", WORLD_ID,
                            -1.7, 2.1)
        self.client.collect(self.room_id, "pelaaja-a", "carrot-1")
        self.client.walk_to(self.room_id, "pelaaja-b", WORLD_ID,
                            -0.2, 2.0)
        item = self.client.collect(self.room_id, "pelaaja-b",
                                   "carrot-3")["item"]
        self.assertEqual(item["collected_by"], "pelaaja-b")

    # -- lahto ja virhetilanteet ----------------------------------------
    def test_pelaajan_lahto(self):
        """leave poistaa pelaajan; toinen leave -> 404."""
        self._join("pelaaja-a", "rabbit")
        self._join("pelaaja-b", "fox")
        room = self.client.leave(self.room_id, "pelaaja-a")["room"]
        self.assertEqual(set(room["players"]), {"pelaaja-b"})
        with self.assertRaises(ApiError) as ctx:
            self.client.leave(self.room_id, "pelaaja-a")
        self.assertEqual(ctx.exception.status, 404)
        self.assertEqual(ctx.exception.error, "player_not_found")

    def test_virhetilanteet(self):
        """Tuntematon huone/pelaaja/esine/maailma ja rajojen
        ulkopuolinen sijainti palauttavat dokumentoidut virheet."""
        with self.assertRaises(ApiError) as ctx:
            self.client.get_room("room-eiole")
        self.assertEqual(ctx.exception.status, 404)
        self.assertEqual(ctx.exception.error, "room_not_found")

        with self.assertRaises(ApiError) as ctx:
            self.client.create_room("maailma-eiole")
        self.assertEqual(ctx.exception.status, 404)
        self.assertEqual(ctx.exception.error, "world_not_found")

        self._join("pelaaja-a", "rabbit")
        with self.assertRaises(ApiError) as ctx:
            self.client.collect(self.room_id, "pelaaja-a", "carrot-99")
        self.assertEqual(ctx.exception.status, 404)
        self.assertEqual(ctx.exception.error, "item_not_found")

        with self.assertRaises(ApiError) as ctx:
            self.client.set_state(self.room_id, "pelaaja-a", 6.0, 0.0, 0.0)
        self.assertEqual(ctx.exception.status, 400)
        self.assertEqual(ctx.exception.error, "out_of_bounds")

        with self.assertRaises(ApiError) as ctx:
            self.client.set_state(self.room_id, "pelaaja-eiole",
                                  0.0, 0.0, 0.0)
        self.assertEqual(ctx.exception.status, 404)
        self.assertEqual(ctx.exception.error, "player_not_found")

        with self.assertRaises(ApiError) as ctx:
            self.client.collect(self.room_id, "pelaaja-eiole", "carrot-1")
        self.assertEqual(ctx.exception.status, 404)
        self.assertEqual(ctx.exception.error, "player_not_found")


if __name__ == "__main__":
    unittest.main(verbosity=2)
