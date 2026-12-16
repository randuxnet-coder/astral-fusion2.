# ASTRAL-WORLD-SENATINTORI01 — Senaatintori Astralin maastokirjastossa

Täysi korjattu Senaatintorin kartta puhtaana XYZ-datakerroksena.
Ei DOM/WebGL/localStorage/verkko-riippuvuutta. Deterministinen.

Tiedostot:

| Tiedosto | Sisältö |
|---|---|
| `astral-world-senatintori01.data.mjs` | Generoitu data presetistä (älä muokkaa käsin) |
| `astral-world-senatintori01.mjs` | Moduuli `createSenatintori(options?)` |
| `astral-world-senatintori01.details.mjs` | Käsin kirjoitettu metatieto: tekstuuriluettelo, valomääritys, Sederholm-ryhmä, LOD-ohje |
| `astral-world-senatintori01.textures.md` | Canvas-tekstuurit geometrisena kuvauksena (ei formaattia) |
| `astral-world-senatintori01.test.mjs` | Testit, 22/22 PASS (`node --test`) |
| `astral-world-senatintori01.md` | Tämä dokumentti |

## Lähde ja provenienssi

- **Lähdepreset:** `astral-graphics/SenaatintoriPreset.mjs`,
  commit `8f196f0f37e9a6825db50f151903dddea492c310`
  (blob SHA1 `615df0fea29508c6fff08bdae2c5aefcfe5476cc`),
  haara `feature/seikka-senatintori-chase01` (PR #83).
  Korjaus v5 (2026-12-12, kirjasto-täydennys): 14 päärakennuksen
  kattoharjat oikein päin, 2 ajojohdinpylvästä lisätty
  (z 36,5), kaarteen AABB-artefakti todistettu, Sederholm
  varmistettu. Preset-korjaus on commitoitu paikallisesti
  Chase-branchille (ei pushia); ks. täydennysraportti.
  Aiempi lähde oli commit `5a16223c` (blob `27900083…`).
- **Alkuperäinen malli:** Space `senaatintori-3d`, versio v6
  (`~/workspace/ts-spaces/senaatintori-3d/index.html`),
  kenttätiedot `~/workspace/senaatintori-seikka-kenttatiedot-2026-12-12.md`.
- **Variantti:** `day` (päivänvalo). Yövarianttia ei ole generoitu;
  `createSenatintori({ variant: 'night' })` heittää.
- **Generaattori** (repositoriossa):
  `games/astral-world-senatintori01.generate.mjs`
  — ajaa `buildSenaatintoriPreset({ variant: 'day' })` ja kirjoittaa
  datatiedoston. Käyttö repositorion juuresta:
  `node games/astral-world-senatintori01.generate.mjs`
  (lähdepreset oletuksena `astral-graphics/SenaatintoriPreset.mjs`).
  Toistettavuus: `node games/astral-world-senatintori01.generate.mjs --check`
  generoi datan muistiin ja vertaa sitä commitoituun dataan
  (generointiaikaa lukuun ottamatta); poistuu koodilla 1, jos data eroaa.
  Generaattori tarkistaa lähdepreset-blobin SHA1:n ennen ajoa ja
  keskeyttää, jos preset on muuttunut — päivitä silloin
  `SOURCE_COMMIT`/`SOURCE_BLOB_SHA1` generaattorissa ja commitoi
  generaattori + data samassa chunkissa.
  HUOM: preset on Chase-haaralla (`feature/seikka-senatintori-chase01`,
  PR #83), ei mainissa; jos preset puuttuu checkoutista, anna
  `--preset <polku>` Chase-työtilaan.
- **Luvut (presetistä, varmistettu):** 1 938 osaa, 84 540 kolmiota,
  618 colliders, 3 kristallia, 6 lohkoa + always. Aiemmin 1 727 osaa
  / 73 124 kolmiota (preset 8f196f0f); muutos on +55 osaa / +1 988
  kolmiota (BAR-kyltti 6, Sederholm +13, räystäät 15, lankut 12,
  suojatiet 7, medaljonki+rengas 2). Korjauskierros 3 (2026-12-15):
  +143 osaa / +5 376 kolmiota (kirkon tarkennus: kapiteelit,
  apostolit, ikkunat, kellotaulu, ristit, terassi, portaat, lamput);
  colliders 631 -> 619 (vanhat apostolilaatikot eivät enää
  törmäyksiä). Korjauskierros 4 (2026-12-16): +0 osaa /
  +2 208 kolmiota (kupoli rummun päälle, renkaat pinnalle,
  lyhdyt/pallot kiinni, pylväiden lohkot 10–16 -> 16–24);
  uniikit geometriat 572 -> 579. Korjauskierros 5 (2026-12-16):
  +16 osaa / +392 kolmiota (sivutornien rummut kattoon,
  rumpukatteet, renkaat frustumeiksi, apostolien kaavut);
  uniikit geometriat 579 -> 581. Korjauskierros 6 (2026-12-16):
  -3 osaa / +1 452 kolmiota (kellon edessä ollut rumpupylväs
  pois, renkaat kansittomiksi helmiksi, kapiteelit/jalustat
  frustumeiksi, rummun pylväät 24 lohkoa); colliders 619 -> 618;
  uniikit geometriat 581 -> 586.

## Formaatti

Datatiedosto (`SENATINTORI_DATA`):

- `schema: 'astral.world.senatintori.v1'`, `source` (preset, commit,
  blob, generaattori, generointiaika), `bounds`, `terrainGrid`,
  `geometries`, `parts`, `crystals`, `colliders`, `chunks`, `counts`.
- **Dedup:** sama geometria eri siirrolla tallennetaan kerran.
  Mitattu tulos: **586 uniikkia geometriaa** 1 938 osalle
  (1 360 kaksoiskappaletta yhdistetty). Osa viittaa geometriaan
  indeksillä + siirtovektorilla (geometrian min-kulma).
  Aiemmin 507 / 1 727; +28 tulee uusista geometrioista
  (mansardikatto, BAR-vedot, suojatieraidat, rengas, lankut,
  räystäät).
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
- **Koko:** datatiedosto ~600 kt. Raaka JSON
  olisi ollut ~1,4 MB; dedup + grid-parametrit pudottivat sen
  alle puoleen. (Tehtävänannon arvio 316 kt koski vain
  geometrioita; osaluettelo + colliders tuovat ~300 kt lisää.)

## Metatieto (details.mjs — ei geometriaa)

Käsin kirjoitettu tiedosto `astral-world-senatintori01.details.mjs`
(`textures()`, `lights()`, `groups()`, `loading()`):

- **Tekstuurit:** Astralissa ei ole vakiintunutta
  maastotekstuuriformaattia (AstralSkin on lohikäärmehahmon iho;
  DragonSurfaceMaterials on suomukaava lohikäärmeelle), joten
  formaattia ei keksitty. Täysi geometrinen kuvaus on dokumentissa
  `astral-world-senatintori01.textures.md` (julkisivut, mukulakivi,
  ruudukkokiveys, liput, kyltit, BAR-kyltti, karusellin raidat);
  `textures()` palauttaa koneellisesti tarkistettavan luettelon
  (13 kuviota; kahvilaterassin mukulakivi poistui, kun kansi
  päätettiin puuksi — ks. alla). BAR-kyltin geometria on nyt
  presetissä (A-kyltti + BAR-viivakirjaimet); pienet rivit
  "HOT COCKTAIL" / "· glögi ·" ovat yhä vain tekstuurimääritys.
- **Valot:** kuuluvat renderöijälle, eivät kirjastoon. `lights()`
  antaa renderöijälle määrityksen: Space-mallin 3 pistemäistä
  valoa (kuusi, tori, kirkko; paikat/värit/voimakkuudet),
  päivänvalo (hemi 1,50, aurinko 1,35, sumu 200–480 m — Chasen
  `SenaatintoriGraphicsScene`), emissiiviset lajit (6 kpl) ja
  hehkupisteet (28 lampunpalloa + 20 kuusen valoa + 163
  valonauhan lamppua + karusellin 72 rengaspistettä).
  Maan emissiivinen pohja (kerroin 0,30) on Chasen
  `SenaatintoriGroundLight.mjs`:ssä, ei datassa.
- **Sederholmin talo:** `groups()` palauttaa talon yhtenä
  siirrettävänä kokonaisuutena (4 osaa, rajaus lasketaan
  todellisista osista). Ks. alla.
- **LOD:** moduuli ei tee latauslogiikkaa. `loading()` antaa
  adapterille ohjeen (rajat 120/220 m, yksityiskohtalajit,
  always-sääntö, lohkojen elävät rajat). Toteutus on Chasessa
  (`SenaatintoriChunks.mjs`).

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
w.objects();       // 1 938: { sourceId, kind, chunk, bounds, collidable, color }
w.walkableAreas(); // nimetyt alueet kenttätiedoista §3
w.obstacles();     // colliders-aineisto, 618 kpl
w.crystals();      // 3 kpl { id, position, color, collectRadius }
w.chunks();        // 6 lohkoa + always
w.textures();      // 14 tekstuurikuviota (luettelo; kuvaus textures.md:ssä)
w.lights();        // valomääritys renderöijälle (ei geometriaa)
w.groups();        // nimetyt rakennusryhmät (Sederholmin talo, 4 osaa)
w.loading();       // LOD-latausohje adapterille (rajat, lajit, lohkot)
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

Tallennettu: kaikki 1 938 osaa geometrioineen (84 540 kolmiota),
colliders (618), kristallit (3), lohkot (6 + always), maasto-grid,
sekä metatieto (tekstuuriluettelo, valomääritys, Sederholm-ryhmä,
LOD-ohje — ks. yllä).

Täydennyksessä 2026-12-12 ratkaistut puutteet (aiempi lista alla):

- **Canvas-tekstuurit:** ei vakiintunutta formaattia Astralissa,
  joten formaattia ei keksitty. Täysi geometrinen kuvaus on
  dokumentissa `astral-world-senatintori01.textures.md` ja
  koneellinen luettelo `details.mjs`:ssä / `textures()`:ssa.
  Litteät värit ovat yhä datassa; maalaus on renderöijän asia.
- **Valot, varjot ja efektit:** kuuluvat renderöijälle, eivät
  kirjastoon. Määritys on `details.mjs`:ssä / `lights()`:ssa
  (3 pistemäistä valoa, päivänvalo, 6 emissiivistä lajia,
  281 hehkupistettä). Osien `emissive`-lippu on yhä datan
  ulkopuolella; emissiivisyys on nyt metatiedossa lajeittain.
  Varjot (aurinkovarjo) ja taivaskupoli ovat renderöijän asia.
- **14 päärakennuksen kattoharjat KORJATTU** presetissä
  (commit 8f196f0f): harja kulkee nyt paikallista x-akselia
  pitkin kuten Space-mallin `gableRoof`; jalanjälki, korkeus
  ja kolmiomäärä ennallaan. (Aiempi "15" oli Space-mallin
  `building()`-kutsujen määrä — 14 päärakennusta + taustakorttelien
  silmukka, jonka katot olivat jo oikein täytekortteleina.)
- **2 ajojohdinpylvästä LISÄTTY** (x = ±75, z = 36,5):
  siirretty etelään jalkakäytävän ja kiskon väliin, varsi
  lyhennetty 10,5 → 7,8 m (kärki yhä johtimen päällä z 44,3).
  Pylväitä on nyt 40, kuten Space-mallissa.
- **Kiskokaarrealustan 0,2 m leikkaus OSOITETTU
  AABB-artefaktiksi:** neljännesrengassektorin (r 8,9–11,1,
  keskipiste (56,9, 43,6)) yksikään piste ei ole eteläisen
  itärakennuksen suorakulmiossa (x ≤ 46, z ≥ 52) — kulmaehdot
  ovat ristiriidassa (todistus preset-testissä). Geometriaa
  ei siirretty, koska siirto vääristäisi kiskoliitoksen
  Unioninkadulle tai poikkeaisi Space-mallin 28 m leveydestä;
  testi mittaa nyt todellisen leikkauksen.
- **LOD / lohkojen dynaaminen lataus:** moduuli ei tee
  latauslogiikkaa (ei toteutettu, kuten ohjeistettu).
  Rajat/näkymärajaus on kirjattu `loading()`:iin
  (120/220 m, yksityiskohtalajit, always-sääntö) ja
  `chunks()` palauttaa lohkojen rajat; toteutus on Chasen
  `SenaatintoriChunks.mjs`.
- **Sederholmin talo erillisenä rakennuksena — VARISTETTU,
  ei lisätty uutena geometriana:** Space-malli v6 sisältää
  sen omana `building()`-kutsunaan (Aleksanterinkatu 16,
  22 × 11 × 13 m, 9 × 3 ikkunaa; aiempi "puuttuu
  Space-mallista" -merkintä oli väärä), ja presetissä se on
  `city:east:north` samoilla mitoilla. Todelliset tiedot
  tarkistettu netistä (1757, Johan Sederholm, 2 kerrosta,
  478 m², mansardikatto, siniharmaa julkisivu). Kirjastoon
  se on nyt merkitty omana siirrettävänä kokonaisuutenaan
  (`groups()`, 17 osaa, rajaus [68,15, 0, 12,65]–[81,85, 15,95, 35,35]).
  Mansardikatto ja siniharmaa väri lisättiin v6:ssa (ks. alla);
  mittoja ei muutettu arvaamalla.
- **Täydennys v6 (Mika 2026-12-12 15:58 EET, preset 83fd2d06):**
  edellisen täydennyksen "Yhä puuttuu" -lista on nyt tyhjä:
  - **BAR-kyltti geometriana:** A-kyltti (2 tasoa 0,95 × 1,3 m,
    (2,5, 0,62, −30,5), rotY +0,5, kallistukset ±0,32) + "BAR"
    viivakirjaimina (14 palkkivetoa / puoli) + kehys. Pienet rivit
    "HOT COCKTAIL" / "· glögi ·" ovat yhä vain tekstuurimääritys.
  - **Sederholmin talo:** uusi mansardikatto-primitiivi (alalape
    1,9 m / 1,2 m, ylälappe 1,1 m / 2,6 m, laki 15,1 × 6,1 m,
    kokonaiskorkeus 14,45 m) + 6 kattolyhtyä + siniharmaa
    julkisivu `#8fa3b0` (valittu sävy). Katon mittasuhteet ja
    lyhtyjen määrä (3+3) ovat likiarvoja.
  - **Kahvilaterassin kansi puuna** Mikan päätöksellä: 12 lankkua
    kannen päällä (2 sävyä, yläpinta 0,84); Space-mallin
    mukulakivi ei ole käytössä (kuvio poistui `textures()`:sta).
  - **Räystäslistat** 14 päärakennukseen + 2 porttirakennukseen
    (Space: runkoa 0,7 m isompi lista, y h+0,2); täytekortteleilla
    ne olivat jo ennestään.
  - **Suojatiet:** tasanteen ylitys (7 raitaa) + 6 zebra-ylitystä
    Space-mallin `zebraEW`-kutsuista (8/8/7/7/8/8 raitaa).
  - **Patsaan medaljonki + rengas** (kiekko r 6,25, rengas
    r 5,9–6,25, y 0,085–0,095).
  - **Generaattorin `collidable`-korjaus:** aiemmin datassa
    KAIKKI osat olivat `collidable: true`, koska generaattori
    luki preset-osan olematonta kenttää; nyt lippu tulee
    preset `colliders`-listasta (618 totta / 1 320 epätotta).
    `obstacles()` oli jo oikein (se käyttää colliders-listaa);
    korjaus koskee vain `faces()`/`objects()`-metadataa.
- **Satunnaishajonta:** kojujen, puiden ja ihmisten paikat ovat
  presetissä deterministiset (mulberry32, siemen 20261212),
  eivät Space-mallin LCG-hajonnan tarkkoja lopputuloksia.
- **Osien reunat (`edges`)** ja suomenkieliset nimet jätettiin
  pois datasta (paitsi kristallien labelit).

Yhä puuttuu / tiedossa olevat poikkeamat:

- **BAR-kyltin pienet rivit** ("HOT COCKTAIL", "· glögi ·",
  30/28 px, n. 3 cm kapiteelikorkeus) ovat yhä vain
  tekstuurimääritys — Astralissa ei ole tekstiprimitiiviä.
- **Sederholmin katon mittasuhteet ja lyhtyjen määrä** ovat
  likiarvoja (ks. ryhmän `deviations`); todellisesta katosta
  ei ole mittoja lähteissä.
- **Kahvilaterassin sisäänkäyntikohta** puuttuu yhä lähteestäkin
  (Space-koodissa ei ole porrasta; ks. kenttätiedot §3).
- **Katukylttien ja pysäkin tekstit** ovat yhä vain
  tekstuurimääritys (levyt yksivärisiä laatikoita).

## Ovi- ja ikkuna-aukot (tulossa myöhemmin)

Ovi- ja ikkuna-aukot lisätään **lähdepresetiin**
(`astral-graphics/SenaatintoriPreset.mjs`, Chase-haara) oikeina
geometrialeikkauksina — ei generaattoriin eikä dataan käsin.
Sen jälkeen päivitetään generaattorin `SOURCE_COMMIT`/
`SOURCE_BLOB_SHA1`, ajetaan generaattori uudelleen ja commitoi
generaattori + generoitu data samassa chunkissa. Aukot kulkevat
siis samaa ketjua kuin kaikki muu geometria:
preset → generaattori → data. Huom: aukko muuttaa seinän
geometriaa ja sen törmäyslaatikoita; tarkista `colliders`-lista
ja `heightAt`/`obstacleAt`-testit regeneroinnin jälkeen.

## Huom: eri esiasetus kuin helsinki-moduuli

`games/`-hakemiston ulkopuolella oleva
`astral-helsinki-senate-square01.mjs`
(haara `feature/astral-helsinki-senate-square01`) on **eri,
suppeampi esiasetus**: yksinkertaistettu malli (12 kojua, kirkko
27,5 m korkea, jalanjälki x −45…45, z −48…30, pohjoinen −z),
ei katuja/raitiotietä/rakennusrivejä. Tämä uusi moduuli on
**täysi korjattu kartta** Space-mallin v6 mitoilla (39 kojua,
kirkko 54 m, kaupunki x ±165, z −151…139). Älä sekoita niitä.
