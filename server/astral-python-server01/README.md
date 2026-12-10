# Astral Python -palvelin (`astral-python-server01`)

Kevyt Python-taustapalvelin Astralin testimaailmoille. **Vain
Pythonin standardikirjasto** — ei riippuvuuksia, ei asennusta.

> Tila: testiversio. Ei tuotantoa, ei Vercel-deployta, ei
> autentikointia. Palvelin kuuntelee oletuksena vain localhostia
> (`127.0.0.1:8765`).

## Miksi stdlib, ei FastAPI?

FastAPI/Flask eivät ole asennettuina tässä ympäristössä, ja Astralin
periaate on pitää työkalut kevyinä ja itse ylläpidettävinä. Palvelin
on pieni (yksi HTTP-käsittelijä, JSON sisään/ulos), joten
`http.server.ThreadingHTTPServer` riittää, testit ajetaan samalla
tulkilla kuin palvelin, eikä riippuvuusketjua synny. Jos palvelin
kasvaa (WebSocket, skeemavalidointi), FastAPI on silloin
perusteltu — se on dokumentoitu vaihtoehto, ei tämän version
valinta.

## Ajo paikallisesti

```bash
cd server/astral-python-server01
python3 astral_server.py
# Kuuntelee http://127.0.0.1:8765
```

Valinnat:

```bash
python3 astral_server.py --host 127.0.0.1 --port 8765 --data-dir data
```

Python >= 3.11 (testattu 3.12.3). Tallenteet menevät `data/`-hakemistoon
palvelinmoduulin viereen, ellei `--data-dir` muuta sano.

## Päätepisteet

Kaikki vastaukset ovat JSONia. Virhe on `{"error": "...", "detail": "..."}`.

| Menetelmä | Polku | Kuvaus |
|---|---|---|
| GET | `/health` | `{"status": "ok", "version": ...}` |
| GET | `/api/worlds` | Maailmojen listaus |
| GET | `/api/worlds/<id>` | Maailman määritelmä (ilman korkeusverkkoa) |
| GET | `/api/worlds/<id>/height?x=&z=` | Maaston korkeus, `null` laudan ulkopuolella |
| GET | `/api/worlds/<id>/surface?x=&z=` | Pinnan luokittelu (maa/vesi/laava/putous) |
| POST | `/api/rooms` `{"world_id"}` | Luo huone, 201 |
| GET | `/api/rooms` | Huoneiden listaus |
| GET | `/api/rooms/<room>` | Huoneen tila + `version` |
| POST | `/api/rooms/<room>/join` | Liity: `{"player_id", "character", "name"}` |
| POST | `/api/rooms/<room>/leave` | Poistu: `{"player_id"}` |
| POST | `/api/rooms/<room>/players/<player>/state` | Päivitä sijainti `{"x","y","z"}` |
| POST | `/api/rooms/<room>/collect` | Kerää: `{"player_id", "item_id"}` |
| POST | `/api/rooms/<room>/save` | Tallenna: `{"name"}` |
| POST | `/api/rooms/<room>/load` | Lataa: `{"name"}` |
| GET | `/api/saves` | Tallenteiden nimet |
| GET | `/api/saves/<name>` | Tallenteen sisältö |
| DELETE | `/api/saves/<name>` | Poista tallenne |

Esimerkkejä (palvelin päällä):

```bash
curl http://127.0.0.1:8765/health
curl http://127.0.0.1:8765/api/worlds
curl "http://127.0.0.1:8765/api/worlds/niitty01/height?x=0&z=0"
curl "http://127.0.0.1:8765/api/worlds/laavaranta01/surface?x=-2.2&z=-3.6"
curl -X POST http://127.0.0.1:8765/api/rooms \
  -H 'Content-Type: application/json' -d '{"world_id":"niitty01"}'
# vastauksesta room_id, sitten:
curl -X POST http://127.0.0.1:8765/api/rooms/<room>/join \
  -H 'Content-Type: application/json' \
  -d '{"player_id":"mika","character":"rabbit","name":"Mika"}'
```

## Maailmat

Molemmat maailmat ovat D14B-koordinaatistossa: Y-up, x ja z
välillä [-5, 5], maasto on sama analyyttinen malli kuin
`board-source/board/liitutaulu/terrain-d14b.js` (25×25-korkeusverkko,
joki, järvi, saari). Korkeus on `terrain.py`:ssa portattu kaava;
jos D14B muuttuu, portti on validoitava uudelleen.

| Maailma | Kuvaus | Erikoisuudet |
|---|---|---|
| `niitty01` — Niitty | Rauhallinen testimaailma | D14B-oletusmaasto, järvi + joki, lampi, ei laavaa/putousta. Porkkanat (-1.7, 2.1), (1.8, 4.1), (-0.2, 2.0). |
| `laavaranta01` — Laavaranta | Haastava testimaailma | Laava-allas (-2.2, -3.6), putous (0.8, -1.2), lampi. Joki siirtynyt +0.8 m itään. Porkkanat (2.5, 2.0), (-3.2, 3.8), (0.5, -3.8). |

Pinnan luokittelu (`surface`) noudattaa pintamoduulin
(`games/astral-world-surfaces01`, patch) luokkia: `walk` ∈
walkable/swim/crossable/hazard/blocked, `touch` ∈ none/water/lava.
Veden kulku on oletuksena `swim`, laava `hazard`.

**Chase-muunnos (avoin päätös):** Chase pelaa ±10 m alueella ja
laskee maaston `sample(x/2, z/2) + 1`. Palvelimen maailmat ovat
D14B-koordinaatistossa, joten Chase-asiakkaan on sovellettava
muunnosta (×2, +1) tai Chasen on siirryttävä D14B-koordinaatteihin.
Päätös on auki — sitä ei ole arvattu tässä.

## Tallennus ja lataus

* Tallenne on yksi JSON-tiedosto `<nimi>.json` data-hakemistossa,
  muoto `astral.python-server.save.v1`. Kirjoitus on atominen
  (temp-tiedosto + `os.replace`).
* Nimi saa sisältää vain `[A-Za-z0-9_-]{1,64}` — hakemistosta ei
  pääse ulos nimellä.
* Puuttuva tallenne → 404 `save_not_found`; rikkinäinen JSON tai
  väärä muototunniste → 422 `save_corrupt`.
* Lataus huoneeseen vaatii saman `world_id`:n, muuten 409
  `world_mismatch`.

## Moninpeli — mitä on toteutettu, mitä puuttuu

**Toteutettu (valmiusrakenne):**
* Huoneet: luonti, listaus, liittyminen (max 8 pelaajaa),
  poistuminen, hahmon valinta (rabbit/fox/snake/dragon).
* Jaettu tila: pelaajien sijainnit ja kerätyt esineet yhdessä
  huoneessa; jokainen muutos kasvattaa `version`-laskuria, joten
  asiakas voi pollata `GET /api/rooms/<id>` ja päivittää vain
  version muuttuessa.
* Keräys säännöllä: pelaajan on oltava 0.62 m (XZ) ja |dy| < 0.65 m
  esineestä — sama sääntö kuin Chasessa.
* Tallennus/lataus huonekohtaisesti.

**Puuttuu / vain suunniteltu:**
* Reaaliaikainen synkronointi (WebSocket/push) — nyt polling.
* Autentikointi, huonekohtaiset salasanat, pelaajan identiteetin
  varmistus — kuka tahansa voi esiintyä kenä tahansa.
* Palvelimen auktoriteetti liikkeelle (nopeusraja, seinät,
  huijauksen esto) — palvelin validoi vain rajat ja äärellisyyden.
* Huoneiden siivous (tyhjät huoneet jäävät muistiin kunnes
  palvelin käynnistetään uudelleen) ja pysyvä huonetila
  (huoneet ovat muistissa, vain tallenteet levyllä).
* Kahden asiakkaan samanaikainen keräyskilpa: lukko suojaa
  palvelimen sisäisesti, mutta asiakkaat näkevät muutoksen vasta
  seuraavalla pollilla.

Tämä ei siis ole vielä valmis reaaliaikainen moninpeli, vaan
toimiva minimi, jonka päälle se voidaan rakentaa.

## Liittäminen Astralin staattiseen sivustoon (myöhemmin)

* Kehityksessä: staattinen sivu (Vercel-preview tai `localhost`)
  kutsuu palvelinta suoraan `http://127.0.0.1:8765`-osoitteeseen;
  CORS on avoinna (`*`) paikallista kehitystä varten.
* Tuotannossa palvelin tarvitsee oman reitin (esim.
  `https://<host>/api/...` reverse-proxyn takaa) ja CORS-rajauksen
  Astralin origoon; Vercelin staattinen hosting ei aja Pythonia,
  joten palvelin tarvitsee erillisen ajopaikan (oma VPS,
  kontti, tai Vercelin Python-funktiot — erillinen päätös).
* Tässä työssä ei ole tehty Vercel-muutoksia, reittejä eikä
  julkaisua.

## Testit

```bash
cd server/astral-python-server01
python3 -m unittest test_astral_server -v
```

Testit käynnistävät oikean palvelimen localhostin efemeerisessä
portissa ja testaavat päätepisteet, tallennuksen/latauksen,
maailmojen rakenteen ja moninpelivalmiuden peruspolut.
Selain- tai mobiilitestausta ei ole tehty.
