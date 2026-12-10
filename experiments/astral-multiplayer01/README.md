# Astral-moninpelikokeilu (ASTRAL-MULTIPLAYER01)

Ensimmäinen pieni, testattava moninpelikokeilu: **kaksi pelaajaa samassa
maailmassa keräämässä porkkanoita** Python-palvelimen rajapinnan yli.
Vain uudet tiedostot hakemistossa `experiments/astral-multiplayer01/` —
olemassa olevia tiedostoja ei ole muutettu, ei mergeä, ei tuotantoa,
ei Vercel-deployta.

## Palvelimen tarkistettu tila (luettu GitHubista 2026-12-10)

* Repo: `randuxnet-coder/astral-fusion2.` (huom: nimessä on piste lopussa).
* Palvelin on haaralla **`feature/astral-python-server01`**, head
  **`bb960cb207379f6d143cade83e0835b315a87660`**
  (`feat(python-server): Astral Python test server (stdlib only)`),
  draft **PR #61**. Main-haaraan sitä **ei ole mergätty**.
* Palvelimen 7 tiedostoa: `server/astral-python-server01/`
  (`astral_server.py`, `worlds.py`, `terrain.py`, `storage.py`,
  `test_astral_server.py`, `README.md`, `requirements.txt`).
  Vain Pythonin standardikirjasto, oletusosoite `127.0.0.1:8765`.
* Rajapinta luettiin palvelimen koodista (`astral_server.py` +
  `worlds.py` + `README.md`), ei arvattu. Keskeiset päätepisteet:
  `GET /health`, `GET /api/worlds`, `GET /api/worlds/<id>/height`,
  `POST /api/rooms {"world_id"}`, `GET /api/rooms/<id>`,
  `POST .../join {"player_id","character","name"}`,
  `POST .../leave`, `POST .../players/<player>/state {"x","y","z"}`,
  `POST .../collect {"player_id","item_id"}`.
  Jaettu tila synkronoidaan pollaamalla; jokainen muutos kasvattaa
  huoneen `version`-laskuria. Keräyssääntö: 0.62 m (XZ) ja |dy| < 0.65 m;
  jo kerätty esine → 409 `already_collected`. Hahmot:
  rabbit/fox/snake/dragon; max 8 pelaajaa/huone.
* Palvelimen omat testit ajettiin paikallisesti tätä kokeilua varten:
  **`python3 -m unittest test_astral_server` → 34/34 PASS**
  (Python 3.12.3, 1.610 s). Tämä vahvistaa, että palvelin sellaisena
  kuin se on haarallaan toimii luvatulla tavalla.
* **Seuraus tälle kokeilulle:** kokeilun testit ja demo puhuvat HTTP:lla
  käynnissä olevalle palvelimelle eivätkä sisällä kopiota palvelimen
  koodista. Niiden ajaminen vaatii palvelimen haarasta
  `feature/astral-python-server01` (tai mainista sen jälkeen, kun
  PR #61 on mergätty). `run_kokeilu.sh` etsii palvelimen itse ja
  pysähtyy selkeään virheeseen, jos sitä ei löydy.

## Maailman valinta

**Niitty (`niitty01`)**. Peruste: rauhallinen testimaailma — D14B-
oletusmaasto, järvi + joki, ei laavaa eikä putousta — joten kahden
pelaajan porkkanakokeiluun ei tarvita pinnan vaaraluokkia.
Porkkanat: carrot-1 (-1.7, 2.1), carrot-2 (1.8, 4.1),
carrot-3 (-0.2, 2.0); syntymäpiste (0, 0).
**Laavaranta (`laavaranta01`) jätettiin seuraavaan kokeiluun:**
se on sama asiakas ja sama rajapinta, mutta laava-allas (-2.2, -3.6)
ja putous (0.8, -1.2) tuovat pintaluokittelun mukaan — hyvä toinen
askel, kunhan Niitty-kokeilu on ensin vihreä.

## Ajo paikallisesti

Edellytykset: Python ≥ 3.11 (testattu 3.12.3), ei riippuvuuksia.
Palvelin tarvitaan haarasta `feature/astral-python-server01`
(ks. yllä); kokeilun tiedostot ovat tällä haaralla.

Helpoin tapa — yksi komento, joka käynnistää palvelimen itse,
ajaa demon ja testit ja sammuttaa palvelimen:

```bash
# Repon juuresta, kun palvelin on kloonissa:
ASTRAL_SERVER_DIR=<klooni>/server/astral-python-server01 \
  bash experiments/astral-multiplayer01/run_kokeilu.sh
# Jos PR #61 on mergätty mainiin, ASTRAL_SERVER_DIR:ia ei tarvita.
```

Manuaalinen ajo (palvelin + kaksi asiakasta):

```bash
# 1. Palvelin (omassa päätteessään, palvelimen haarasta):
cd server/astral-python-server01
python3 astral_server.py            # http://127.0.0.1:8765

# 2. Kahden pelaajan demo (toisessa päätteessä, tältä haaralta):
cd experiments/astral-multiplayer01
python3 demo_kaksi_pelaajaa.py

# 3. Testit (palvelin päällä):
ASTRAL_SERVER_URL=http://127.0.0.1:8765 \
  python3 -m unittest test_multiplayer_kokeilu -v
```

Selaindemo `demo.html` on erillinen, pieni kokeilusivu samalle
rajapinnalle (avaa tiedosto selaimessa palvelimen ollessa päällä).
**Sitä ei ole selaintestattu** — katso "Mitä puuttuu".

## Mitä on toteutettu

* `multiplayer_client.py` — stdlib-asiakas (urllib, ei riippuvuuksia):
  huoneen luonti, liittyminen/poistuminen, sijainnin päivitys,
  keräys, `version`-pollaus (`poll_until_version`), maaston korkeuden
  haku ja askel-askeleelta kävely kohteeseen (`walk_to`, hakee `y`:n
  palvelimen `height`-päätepisteestä joka askeleella). Virheet
  palautuvat `ApiError`-poikkeuksena (status + palvelimen
  `error`-koodi).
* `demo_kaksi_pelaajaa.py` — käsikirjoitettu kahden pelaajan demo:
  huone Niityssä, Aada (rabbit) + Papu (fox), Aada kerää carrot-1:n,
  Papu näkee sen pollilla, Papun tuplakeräysyritys estetään
  (409 `already_collected`), Papu kerää carrot-3:n, Aada poistuu.
  Palauttaa 0 vain jos jokainen tarkistus menee läpi.
* `test_multiplayer_kokeilu.py` — 10 unittestiä oikeaa palvelinta
  vasten (ei mockia): liittyminen, tilan synkronointi pollilla,
  `version`-laskuri, porkkanan kertakeräys, liian kaukaa keräyksen
  esto, toisen porkkanan keräys, pelaajan lähtö ja virhetilanteet
  (tuntematon huone/pelaaja/esine/maailma, rajojen ulkopuolinen
  sijainti, huone täynnä, virheellinen hahmo, tuplaliittyminen).
* `run_kokeilu.sh` — käynnistää palvelimen väliaikaisella
  data-hakemistolla (portti 18765), ajaa demon + testit, sammuttaa
  palvelimen ja poistaa datan.
* `demo.html` — minimaalinen selaindemo (fetch, 2D-kartta canvasilla).
  **Ei selaintestattu.**

## Testitulokset (ajettu 2026-12-10)

Komennot ja tulokset, palvelin haarasta
`feature/astral-python-server01` (head `bb960cb2`), Python 3.12.3:

```bash
cd server/astral-python-server01
python3 -m unittest test_astral_server
# Ran 34 tests in 1.610s — OK (palvelimen omat testit)

cd experiments/astral-multiplayer01
python3 demo_kaksi_pelaajaa.py
# DEMO PASS: kaksi pelaajaa, jaettu tila ja kertakerays toimivat.
# (11/11 tarkistusta OK; lopputila version 22, vain Papu huoneessa,
#  jaljella carrot-2)

python3 -m unittest test_multiplayer_kokeilu -v
# Ran 10 tests in 0.173s — OK

ASTRAL_SERVER_DIR=... bash run_kokeilu.sh
# DEMO PASS + Ran 10 tests — OK + "KOKEILU PASS"
```

**Selain- tai mobiilitestausta ei ole tehty** (ei selainta tässä
ympäristössä). `demo.html`:ää ei ole avattu selaimessa.

## Mitä puuttuu (ei toteutettu, vain tiedossa)

* **Reaaliaikaisuus:** synkronointi on pollausta (asiakas kysyy
  `GET /api/rooms/<id>`), ei pushia/WebSocketia. Toinen pelaaja näkee
  muutoksen vasta seuraavalla pollilla (demo: ≤ 5 s, käytännössä heti).
* **Tunnistautuminen:** kuka tahansa voi esiintyä kenä tahansa
  (`player_id` on vain merkkijono); ei huonekohtaisia salasanoja.
* **Palvelimen auktoriteetti liikkeelle:** palvelin validoi vain
  rajat ja äärellisyyden — ei nopeusrajaa, seiniä eikä huijauksen estoa.
* **Huoneiden siivous:** tyhjät huoneet jäävät palvelimen muistiin
  uudelleenkäynnistykseen asti; huoneet eivät säily levyllä
  (vain tallenteet).
* **Chase-liitos:** kokeilu käyttää D14B-koordinaatteja suoraan.
  Chase pelaa ±10 m alueella ja laskee maaston `sample(x/2, z/2) + 1`;
  muunnos (×2, +1) tai Chasen siirtyminen D14B-koordinaatteihin on
  avoin päätös (palvelimen README), jota tässä ei ole tehty.
* **Selaintesti ja mobiilitesti** puuttuvat; `demo.html` on
  testaamaton.
* **Laavaranta-maailma** on testaamatta tällä asiakkaalla.

## Tiekartta ja säännöt

* **ROADMAP §12 (P0-TOOL):** sääntö koskee uusien visuaalisten
  mallien/hahmojen/maailmojen tuotantoa Astralin omilla työkaluilla.
  Tämä kokeilu ei luo yhtään uutta mallia, hahmoa, maailmaa tai kuvaa
  eikä käytä ulkoisia piirto-/mallinnuspalveluja — se käyttää vain
  palvelimen valmiita testimaailmoja ja kirjoittaa koodia. **Ei
  ristiriitaa §12:n kanssa.**
* **Tiekartta PR #60 (S0/S1):** S0/S1-portit koskevat
  pintamoduulin (`astral-world-surfaces01`) toimitusta ja
  geometriasopimusta. Tämä kokeilu ei koske pintamoduulia eikä muuta
  geometriaa, D14B:tä, build-ketjua tai reittejä. **Ei ristiriitaa.**
* **Ideajono 2026-12-10:** moninpeli on jonon viimeinen kohta ja
  edellyttää Python-palvelinta. Palvelin on nyt olemassa (PR #61),
  joten tämä kokeilu on jonon mukainen ensimmäinen askel sen päälle.
* **INBOX:** tähän työhön ei ole kirjoitettu INBOXiin (tehtävän rajaus).

## Miten tästä jatketaan kohti oikeaa moninpeliä

1. **Mergeä PR #61** (palvelin mainiin) erillisellä hyväksynnällä;
   sen jälkeen `run_kokeilu.sh` toimii ilman `ASTRAL_SERVER_DIR`:ia.
2. **Selaintesti:** aja `demo.html` selaimessa palvelinta vasten,
   kirjaa tulos; sitten liitä sama logiikka Chasen pelisivuun
   (D14B-muunnospäätös ensin).
3. **Laavaranta-kokeilu:** sama demo/asiakas maailmalla
   `laavaranta01`; tarkista pintaluokat (`surface`) liikkumisen yhteydessä.
4. **Reaaliaikaisuus:** korvaa pollaus WebSocket/push-palvelimella
   (palvelimen README: FastAPI on dokumentoitu vaihtoehto, kun
   palvelin kasvaa) — vasta kun pollausversio on todistettu toimivaksi.
5. **Turva:** tunnistautuminen + huonekohtaiset salasanat +
   palvelimen auktoriteetti liikkeelle ennen kuin palvelin näkyy
   localhostin ulkopuolelle. Nyt palvelin kuuntelee vain
   `127.0.0.1`:tä eikä sitä saa avata julkisesti sellaisenaan.
6. **Huoneiden siivous** ja pysyvä huonetila, jos huoneita halutaan
   säilyttää palvelimen uudelleenkäynnistysten yli.
