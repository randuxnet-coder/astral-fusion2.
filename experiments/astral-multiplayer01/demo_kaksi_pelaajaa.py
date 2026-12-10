#!/usr/bin/env python3
"""Kahden pelaajan moninpelidemo (ASTRAL-MULTIPLAYER01).

Ajaa kasikirjoitetun kokeilun oikeaa Python-palvelinta vasten:

1. Luo huoneen maailmassa Niitty (``niitty01``).
2. Liittaa kaksi pelaajaa: Aada (rabbit) ja Papu (fox).
3. Aada kavelee porkkana-1:n luo ja keraa sen.
4. Papu pollaa huoneen ja nakee, etta porkkana-1 on keratty
   (jaettu tila, ``version`` kasvanut).
5. Papu yrittaa kerata saman porkkanan -> palvelin vastaa
   409 ``already_collected`` (ei tuplakeraysta).
6. Papu kavelee porkkana-3:n luo ja keraa sen (onnistuu).
7. Aada poistuu huoneesta; huoneessa on enaa Papu.

Kaytto (palvelin ensin paalle, ks. README.md)::

    python3 demo_kaksi_pelaajaa.py [--server http://127.0.0.1:8765]

tai ymparistomuuttujalla ``ASTRAL_SERVER_URL``. Palauttaa 0, jos
jokainen odotettu vaihe toteutui, muuten 1 ja virheen kuvauksen.
Selain- tai mobiilitestausta ei tehda tassa; demo on paatepohjainen.
"""

import argparse
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from multiplayer_client import ApiError, AstralClient, WORLD_ID

PLAYER_A = ("pelaaja-a", "rabbit", "Aada")
PLAYER_B = ("pelaaja-b", "fox", "Papu")


def log(step, text):
    print("[demo %s] %s" % (step, text), flush=True)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--server", default=os.environ.get(
        "ASTRAL_SERVER_URL", "http://127.0.0.1:8765"))
    args = parser.parse_args(argv)
    client = AstralClient(args.server)
    failures = []

    def check(condition, ok_text, fail_text):
        if condition:
            log("OK  ", ok_text)
        else:
            log("FAIL", fail_text)
            failures.append(fail_text)

    # 0. Palvelin tavoitettavissa?
    try:
        health = client.health()
    except ApiError as exc:
        print("Palvelimeen %s ei saatu yhteytta: %s" % (args.server, exc))
        print("Kaynnista palvelin ensin, ks. README.md (run_kokeilu.sh).")
        return 1
    log("0", "palvelin ok: %s" % health.get("version"))

    # 1. Huone Niityssa.
    room = client.create_room(WORLD_ID)
    room_id = room["room_id"]
    log("1", "huone %s luotu maailmaan %s (version %s)"
        % (room_id, room["world_id"], room["version"]))
    carrots = {item["id"]: item for item in room["items"]}
    log("1", "porkkanat: %s"
        % ", ".join("%s (%.1f, %.1f)" % (i["id"], i["x"], i["z"])
                    for i in room["items"]))

    # 2. Kaksi pelaajaa liittyy.
    version_before = client.get_room(room_id)["version"]
    client.join(room_id, *PLAYER_A)
    client.join(room_id, *PLAYER_B)
    room = client.get_room(room_id)
    check(set(room["players"]) == {"pelaaja-a", "pelaaja-b"},
          "molemmat pelaajat huoneessa: %s" % sorted(room["players"]),
          "pelaajat huoneessa: %s (odotettiin pelaaja-a ja pelaaja-b)"
          % sorted(room["players"]))
    check(room["version"] > version_before,
          "version kasvoi liittymisten myota (%s -> %s)"
          % (version_before, room["version"]),
          "version ei kasvanut liittymisten myota")

    # 3. Aada kavelee porkkana-1:n luo ja keraa sen.
    target = carrots["carrot-1"]
    version_before = room["version"]
    client.walk_to(room_id, PLAYER_A[0], WORLD_ID, target["x"], target["z"])
    collected = client.collect(room_id, PLAYER_A[0], "carrot-1")["item"]
    check(collected["collected_by"] == "pelaaja-a",
          "Aada kerasi carrot-1:n",
          "carrot-1:n kerasi %r, odotettiin 'pelaaja-a'"
          % collected["collected_by"])
    log("3", "Aada sijainnissa (%.2f, %.2f, %.2f)"
        % (client.get_room(room_id)["players"]["pelaaja-a"]["x"],
           client.get_room(room_id)["players"]["pelaaja-a"]["y"],
           client.get_room(room_id)["players"]["pelaaja-a"]["z"]))

    # 4. Papu pollaa ja nakee jaetun tilan muuttuneen.
    seen = client.poll_until_version(room_id, version_before, timeout=5.0)
    check(seen is not None, "Papu naki version muutoksen pollilla",
          "Papu ei nahnyt version muutosta 5 s pollilla")
    if seen is not None:
        item = next(i for i in seen["items"] if i["id"] == "carrot-1")
        check(item["collected_by"] == "pelaaja-a",
              "Papun polli nayttaa carrot-1 kerattyna (kerasi pelaaja-a)",
              "Papun polli: carrot-1 collected_by=%r" % item["collected_by"])
        check("pelaaja-a" in seen["players"]
              and "pelaaja-b" in seen["players"],
              "Papu nakee molemmat pelaajat huoneessa",
              "Papu ei nakenyt molempia pelaajia")

    # 5. Papu yrittaa kerata saman porkkanan -> 409, ei tuplaa.
    client.walk_to(room_id, PLAYER_B[0], WORLD_ID, target["x"], target["z"])
    try:
        client.collect(room_id, PLAYER_B[0], "carrot-1")
        check(False, "", "Papu sai kerattua jo keratyn carrot-1:n!")
    except ApiError as exc:
        check(exc.status == 409 and exc.error == "already_collected",
              "tuplakerays estetty: 409 already_collected",
              "vaaravirhe tuplakerayksessa: %s %s" % (exc.status, exc.error))

    # 6. Papu keraa toisen porkkanan.
    target3 = carrots["carrot-3"]
    client.walk_to(room_id, PLAYER_B[0], WORLD_ID, target3["x"], target3["z"])
    collected3 = client.collect(room_id, PLAYER_B[0], "carrot-3")["item"]
    check(collected3["collected_by"] == "pelaaja-b",
          "Papu kerasi carrot-3:n",
          "carrot-3:n kerasi %r, odotettiin 'pelaaja-b'"
          % collected3["collected_by"])

    # 7. Aada poistuu; huoneessa on enaa Papu.
    room = client.leave(room_id, PLAYER_A[0])["room"]
    check(set(room["players"]) == {"pelaaja-b"},
          "Aadan lahdon jalkeen huoneessa vain Papu",
          "lahdon jalkeen pelaajat: %s" % sorted(room["players"]))
    remaining = [i["id"] for i in room["items"]
                 if i["collected_by"] is None]
    check(remaining == ["carrot-2"],
          "jaljella vain carrot-2 (keratyt: carrot-1, carrot-3)",
          "kerayksen jalkeen jaljella: %s" % remaining)
    log("7", "lopputila: version %s, pelaajat %s, keratyt carrot-1 (Aada), "
             "carrot-3 (Papu)" % (room["version"], sorted(room["players"])))

    if failures:
        print("DEMO FAIL: %d tarkistusta epaonnistui." % len(failures))
        return 1
    print("DEMO PASS: kaksi pelaajaa, jaettu tila ja kertakerays toimivat.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
