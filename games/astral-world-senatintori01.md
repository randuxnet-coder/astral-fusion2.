# ASTRAL-WORLD-SENATINTORI01 — Senaatintori Astralin maastokirjastossa

Täysi korjattu Senaatintorin kartta puhtaana XYZ-datakerroksena.
Ei DOM/WebGL/localStorage/verkko-riippuvuutta. Deterministinen.

Tiedostot:

| Tiedosto | Sisältö |
|---|---|
| `astral-world-senatintori01.data.mjs` | Generoitu data presetistä (älä muokkaa käsin) |
| `astral-world-senatintori01.mjs` | Moduuli `createSenatintori(options?)` |
| `astral-world-senatintori01.test.mjs` | Testit, 15/15 PASS (`node --test`) |
| `astral-world-senatintori01.md` | Tämä dokumentti |

## Lähde ja provenienssi

- **Lähdepreset:** `astral-graphics/SenaatintoriPreset.mjs`,
  commit `5a16223cbee4af882ad71aade6032bdff46c2328`
  (blob SHA1 `2790008356d2b3ad51b3531b6eb63d539624ad61`),
  haara `feature/seikka-senatintori-chase01` (PR #83).
  Kloonin HEAD `eb4adcf` sisältää saman blobin — varmistettu ennen
  generointia, joten preset-tiedosto on identtinen.
- **Alkuperäinen malli:** Space `senaatintori-3d`, versio v6
  (`~/workspace/ts-spaces/senaatintori-3d/index.html`),
  kenttätiedot `~/workspace/senaatintori-seikka-kenttatiedot-2026-12-12.md`.
- **Variantti:** `day` (päivänvalo). Yövarianttia ei ole generoitu;
  `createSenatintori({ variant: 'night' })` heittää.
- **Generaattori** (ei repoossa):
  `node ~/workspace/sena-kirjasto-gen/generate.mjs`
  — ajaa `buildSenaatintoriPreset({ variant: 'day' })` ja kirjoittaa
  datatiedoston. Generaattori tarkistaa lähdepreset-blobin SHA1:n
  ennen ajoa ja keskeyttää, jos preset on muuttunut.
- **Luvut (presetistä, varmistettu):** 1 719 osaa, 72 932 kolmiota,
  629 colliders, 3 kristallia, 6 lohkoa + always.

## Formaatti

Datatiedosto (`SENATINTORI_DATA`):

- `schema: 'astral.world.senatintori.v1'`, `source` (preset, commit,
  blob, generaattori, generointiaika), `bounds`, `terrainGrid`,
  `geometries`, `parts`, `crystals`, `colliders`, `chunks`, `counts`.
- **Dedup:** sama geometria eri siirrolla tallennetaan kerran.
  Mitattu tulos: **505 uniikkia geometriaa** 1 719 osalle
  (1 213 kaksoiskappaletta yhdistetty). Osa viittaa geometriaan
  indeksillä + siirtovektorilla (geometrian min-kulma).
  Tehtävänannon arvio 436 oli alakanttiin; todellinen luku on 505.
- **Maasto-grid** (77 × 63 pistettä, kaikki y = 0) on tallennettu
  parametreina (`terrainGrid: { x0: -38, z0: -30, nx: 77, nz: 63,
  step: 1, y: 0 }`), ei pisteinä. Moduuli rakentaa pisteet ja
  kolmiot parametreista täsmälleen preset-lukujärjestyksessä.
- **Koordinaatit on pyöristetty 2 desimaaliin.** Suurin virhe on
  0,005 m / koordinaatti, paitsi puolikkaat sentit (esim. kiskon
  yläpinta 0,125 → 0,13). Ks. poikkeamat alla.
- `sourceId`-etuliite `senatintori:` on jätetty datasta pois;
  moduuli lisää sen takaisin.
- **Säilytetty jokaiselle osalle:** sourceId, kind, chunk, color
  (hex), collidable, geometria (indeksi + siirto). Lisäksi crystals,
  colliders (id, min, max, kind) ja chunks (rajat + partCount,
  ei partIds-listoja).
- **Ei tallennettu:** osien reunat (`edges`, piirtoa varten),
  suomenkieliset nimet (`name`/`label` paitsi kristalleilla),
  preset-koodin apufunktiot. Nämä eivät vaikuta geometriaan
  tai kyselyihin.
- **Koko:** datatiedosto 597 613 tavua (~584 KiB). Raaka JSON
  olisi ollut ~1,4 MB; dedup + grid-parametrit pudottivat sen
  alle puoleen. (Tehtävänannon arvio 316 kt koski vain
  geometrioita; osaluettelo + colliders tuovat ~300 kt lisää.)

## Koordinaatisto

Astral XYZ, Y-up, 1 yksikkö = 1 m, pohjoinen = −z
(Astral z = −Space z). Torin kivilaatta 76 × 62 m, keskipiste
(0, 0, 1). Kentän rajat x −165…165, z −151…139, y 0…54.
Huom: kierrettyjen täytekorttelien kulmat ulottuvat todellisuudessa
x = 167,78:een ja z = −151,3:een, ja maapohjalaatikon alapinta on
y = −0,18 — kentän rajat ovat nimelliset, eivät geometrian
tarkka AABB. Testi lukitsee todellisen laajuuden.

## API

```js
import { createSenatintori } from './astral-world-senatintori01.mjs';
const w = createSenatintori(); // { variant: 'day', scale: 1 }
const w2 = createSenatintori({ scale: 0.5 }); // kaikki skaalautuu

w.polygons();      // D14B-sopimus { v: [[x,y,z] x3], c: [r,g,b] }, 72 932 kpl
w.faces();         // sama + kind, sourceId, chunk, collidable, material
w.describe();      // { schema, source, variant, scale, counts, bounds, crystals }
w.heightAt(x, z);  // korkein maapinta, tai null
w.normalAt(x, z);  // [0,1,0] maan päällä, null muualla
w.surfaceAt(x, z); // { type, kind, height, normal, walk, touch, obstacle? }
w.classify(x, z);  // { type, kind, walk, touch } tai null
w.zoneAt(x, z);    // { zone, height, walk, obstacle }
w.obstacleAt(x, z);// { id, sourceId, kind, min, max } tai null
w.stepBlocked(x0, z0, x1, z1); // true jos liikettä ei sallita
w.objects();       // 1 719: { sourceId, kind, chunk, bounds, collidable, color }
w.walkableAreas(); // nimetyt alueet kenttätiedoista §3
w.obstacles();     // colliders-aineisto, 629 kpl
w.crystals();      // 3 kpl { id, position, color, collectRadius }
w.chunks();        // 6 lohkoa + always
```

Esimerkkejä:

```js
w.heightAt(0, 0);        // 0.06 — torin kivilaatan yläpinta
w.heightAt(-16, -33.5);  // 0.55 — ensimmäinen porras
w.heightAt(-16, -46.6);  // 4.95 — yhdeksäs porras
w.heightAt(-16, -49.5);  // 5.2  — porrastasanne
w.heightAt(-40, -70);    // 7.25 — kirkon terassi
w.heightAt(-16, -72);    // null — kirkon runko (estetty)
w.surfaceAt(0, 40.4);    // { walk: 'crossable', height: 0.09 } — kiskoalusta
w.surfaceAt(78.4, 0);    // { walk: 'blocked' } — rakennus
w.stepBlocked(-16, -54.7, -40, -70); // false — 6,6 -> 7,25 portaita pitkin
w.stepBlocked(0, 0, -40, -70);       // true — suora hyppy terassille
```

## Korkeusfunktio

`heightAt` on johdettu oikeasta geometriasta: se etsii maaluokan
osien +y-yläpinnoista korkeimman, joka peittää pisteen
(point-in-polygon XZ-tasossa). Maaluokkaan kuuluvat lajit
`terrain`, `ground`, `plaza-slab`, `street`, `park`, `step`
sekä erikseen nimetyt käveltävät pinnat `cathedral:terrace` (7,25),
`cathedral:portico-platform` (8,11) ja `square:cafe:deck` (0,8),
joiden preset-laji on `building`. Yläpintaindeksi rakennetaan
laiskasti kerran ja jaetaan 5 m ruudukkoon.

- **Portaat** ovat laatikoita: askelma i (0–8) on 0,55 m korkea,
  yläpinnat 0,55…4,95; tasanne 5,2; jatkoaskelmat 5,9 ja 6,6;
  terassi 7,25. Askelmat menevät z-suunnassa 0,15 m päällekkäin,
  joten päällekkäiskohdassa ylempi askelma voittaa (oikein).
  Huom: 9. askelman keskipiste (−16, −47,1) on 0,1 m tasanteen
  alueella, joten siinä korkeus on 5,2, ei 4,95; 4,95 mitataan
  kohdassa (−16, −46,6).
- **Pääportiikin taso on 8,11, ei 8,0**: preset skaalaa terassin
  yläpuoliset korkeudet kertoimella KY = 1,1444 (risti 48,10 m →
  54 m), joten 8,0 → 8,11. Terassilta portiikille on 0,86 m nousu,
  joten `stepBlocked` estää sen (raja 0,7 m portaissakin).
- **Tori on 0,06, ei 0**: maasto-grid on y = 0, mutta kivilaatan
  yläpinta on y = 0,06 ja se on korkein pinta torilla.
- **Kirkon kohdalla null**: piste on kirkon rungon AABB:n sisällä,
  joten `heightAt` palauttaa null (estetty), vaikka terassilaatta
  on sen alla.
- **Raitiovaunukiskot** eivät kuulu maaluokkaan: `heightAt`
  kiskon kohdalla on kadun asfaltti 0,06; `surfaceAt` antaa
  kiskoalustalle korkeuden 0,09 ja kiskolle 0,13 (0,125 pyöristyy).

## Luokittelu ja esteet

- `walk`: `walkable` (maa/laatta/katu/jalkakäytävä/tasanne/nurmi/
  polut/portaat/terassi), `crossable` (raitiovaunukiskot ja niiden
  alustat), `blocked` (rakennukset, patsas, puut, kojut, karuselli,
  autot, raitiovaunu, nosturi, pylväät, penkit).
- `hazard` ei ole käytössä (ei vettä/laavaa). `touch` on `none`
  kaikkialla (ei vettä/laavaa).
- `obstacleAt` käyttää colliders-aineistoa pois lukien maaluokan
  osat. Este on voimassa, kun sen AABB:n y-väli leikkaa kävelijän
  vartalon [h, h+1,8], missä h on maan korkeus. 1,8 m on taikurin
  oletuspituus (ei Space-koodissa). Siksi kirkon podium (y 0…7)
  ei estä terassilla (h = 7,25), mutta kirkon runko estää, ja
  penkin istuin (y 0,47…0,59) estää torilla vaikka sen alareuna
  on maan yläpuolella.
- `stepBlocked`: estetty jos lähtö/kohde on null, kohde on este,
  tai korkeusero > 0,6 m. Portaissa nousu askelmaa kohti on
  0,55–0,7 m, joten 0,7 m asti sallitaan kun lähtö- tai
  kohdepiste on porrasosalla. Terassin reunamuuri (0,9 m) ja
  kahvilaterassin etumuuri (0,9 m) eivät ole porrasosia, joten
  suora nousu niiden yli on estetty; kahvilaterassille ei ole
  koodissa porrasta (sisäänkäyntikohta puuttuu lähteestäkin).

## Mitä tallennettiin, mitä JÄI POIS

Tallennettu: kaikki 1 719 osaa geometrioineen (72 932 kolmiota),
colliders (629), kristallit (3), lohkot (6 + always), maasto-grid.

Jäi pois — erikseen kirjattu, ei arvattu:

- **Canvas-tekstuurit:** julkisivut (ikkunat/kaaret), mukulakivi,
  torin ruudukkokiveys, Suomen liput, katukyltit, pysäkin
  nimikyltti, BAR-kyltti, karusellin raidat. Astralissa nämä on
  korvattava litteillä väreillä / Astralin omalla maalauksella
  (P0-TOOL: ei ulkoisia kuvia). Värit ovat preset-palettia.
- **Valot, varjot ja efektit:** kuusen valot (420 pistettä →
  presetissä 20 palloa), valonauhojen hehku, katulamppujen ja
  terassilamppujen valo, taivaskupoli, tähden halo. Emissiivisyys
  ei ole datassa (osien `emissive`-lippu jätettiin pois; väri on
  tallessa).
- **15 päärakennuksen 90° kääntyneet kattoharjat** (v1-poikkeama,
  ennallaan presetissä).
- **2 puuttuvaa ajojohdinpylvästä** (x = ±75, z = −33,8 — olisivat
  yliopiston / Sederholmin talon sisällä; preset jätti pois).
- **Kiskokaarrealustan 0,2 m leikkaus** eteläisen itärakennuksen
  kulmaan (kuten Space-mallissakin).
- **LOD / lohkojen dynaaminen lataus:** lohkojen rajat on
  tallennettu, mutta moduuli ei tee näkymärajausta — se on
  adapterin asia. Lohkot ovat vain metatietoa (`chunks()`).
- **Sederholmin talo erillisenä rakennuksena puuttuu**
  Space-mallista (vain taustakortteli); presetissä se on
  `city:east:north`-rakennus kuten muutkin itärivin talot.
- **Satunnaishajonta:** kojujen, puiden ja ihmisten paikat ovat
  presetissä deterministiset (mulberry32, siemen 20261212),
  eivät Space-mallin LCG-hajonnan tarkkoja lopputuloksia.
- **Osien reunat (`edges`)** ja suomenkieliset nimet jätettiin
  pois datasta (paitsi kristallien labelit).

## Huom: eri esiasetus kuin helsinki-moduuli

`games/`-hakemiston ulkopuolella oleva
`astral-helsinki-senate-square01.mjs`
(haara `feature/astral-helsinki-senate-square01`) on **eri,
suppeampi esiasetus**: yksinkertaistettu malli (12 kojua, kirkko
27,5 m korkea, jalanjälki x −45…45, z −48…30, pohjoinen −z),
ei katuja/raitiotietä/rakennusrivejä. Tämä uusi moduuli on
**täysi korjattu kartta** Space-mallin v6 mitoilla (39 kojua,
kirkko 54 m, kaupunki x ±165, z −151…139). Älä sekoita niitä.
