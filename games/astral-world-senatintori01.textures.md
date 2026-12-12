# ASTRAL-WORLD-SENATINTORI01 — Canvas-tekstuurit (geometrinen kuvaus)

Space-mallin (v6) canvas-tekstuurit, jotka eivät siirry geometriana
Astralin maastokirjastoon. Tämä dokumentti on niiden määritys:
mitä kuvioita, minne, millä väreillä ja millä mitoilla — niin että
renderöijä (tai Astralin oma maalaustyökalu, kun sellainen on)
voi maalata ne geometrian päälle ilman ulkoisia kuvia (P0-TOOL).

## Miksi erillinen dokumentti, ei formaattia

Astralissa **ei ole vakiintunutta maastotekstuuriformaattia**:

- `AstralSkin` on Liitutaulun natiivin XYZ-lohikäärmehahmon
  (dragon-d01) ihon järjestelmä — hahmo, ei maasto.
- `DragonSurfaceMaterials.mjs` on Babylon-`DynamicTexture`-kaava
  vain lohikäärmeen suomuille (canvas-maalaus + albedo/bump).
- SenaatintoriPreset ja tämä kirjasto käyttävät litteitä värejä
  (`color`-hex + `emissive`-lippu osilla); UV-koordinaatteja,
  tekstuurirekisteriä tai materiaalikuvausta ei ole.

Siksi tässä ei keksitä formaattia. Kuviot on kuvattu geometrisesti
(Space-mallin canvas-koodin parametrit sellaisinaan), ja
koneellisesti tarkistettava luettelo on tiedostossa
`astral-world-senatintori01.details.mjs` (`SENATINTORI_TEXTURES`,
`textures()`). Kun Astraliin syntyy maastotekstuuriformaatti,
tämä dokumentti on sen lähdeaineisto — sitä ei tarvitse keksiä
uudelleen.

## Yleiset periaatteet

- Kaikki tekstuurit ovat Space-mallin `CanvasTexture`-koodia
  (`facadeTexture`, `cobbleTexture`, ym.); värit ovat sRGB:nä.
- Astral-koordinaatit: Astral z = −Space z, Astral rotY = −Space rotY.
- Nykytila kirjastossa: jokaisella kuviolla on alla `Nykytila` —
  litteä väri, joka on datassa nyt. Maalaus korvaa litteän värin
  kuviossa, ei muuta geometriaa.
- Tekstuurit eivät muuta mittoja, törmäyksiä tai korkeuksia.

## 1. Julkisivut — `facadeTexture` (päärakennukset + täytekorttelit)

Kangas 1024 × 512 px (piirretty 512 × 256 -kankaalle skaalalla 0,5).
Tausta on rakennuksen seinäväri; päällä:

- **Rappausvaihtelu:** 140 suorakulmiota `rgba(120,100,70,0..0,05)`,
  koko 30–110 × 8–30 px, satunnaisissa paikoissa.
- **Ikkunaruudukko:** marginaali x 46 px, yläreuna y 34 px,
  alareuna y 404 px. Sarakkeen leveys
  `cw = (1024 − 92) / cols`, rivin korkeus `ch = 370 / rows`.
  Ikkuna: kehys `#f4efe0` (ikkunaa 5 px isompi joka suuntaan),
  lasi valaistu `#ffca7d` / `#ffd9a0` (osuus `lit`, satunnainen)
  tai tumma `#39424c`; ristikkokehys `rgba(240,236,224,0,9)`,
  3 px (pysty keskellä + vaaka 42 % korkeudesta).
  Valaistun ikkunan ympärillä hehku `rgba(255,190,110,0,25)`
  (+9 px joka suuntaan).
- **Kerroslistat:** vaalea viiva `rgba(255,252,240,0,55)`,
  4 px, jokaisen rivin yläreunassa.
- **Rustikoitu alakerta:** tumma kaista `rgba(105,88,64,0,35)`
  y 418 px:stä alas; vaaka viiva `#f4efe0` 7 px kohdassa y 412;
  kaariaukot: leveys `cw * 0,52`, kaari y 456 px:stä
  (puoliympyrä, säde `aw/2`), väri valaistu `#ffca7d`
  (40 %) tai tumma `#33302c`.

Space-mallissa julkisivu on vain laatikon +z-sivulla
(materiaalitaulukon indeksi 4); muut sivut ovat seinäväri × 0,92.
Astralissa laatikoilla on yksi väri, joten maalaus kohdistuu
julkisivun puolelle (rotY:n määräämä ilmansuunta; ks. taulukko).

| Rakennus (kirjasto-id) | Seinäväri (Space) | Ikkunat cols × rows | Valaistuja |
|---|---|---|---|
| `city:south:west` (Valtioneuvoston linna) | `#e3c184` | 10 × 3 | 0,30 |
| `city:south:middle` | `#e6c98f` | 9 × 3 | 0,45 |
| `city:south:east` | `#e0bd7e` | 9 × 3 | 0,50 |
| `city:east:south` (Valtioneuvoston linna · itä) | `#e6c88c` | 8 × 3 | 0,45 |
| `city:east:middle` | `#dfba7c` | 8 × 3 | 0,40 |
| `city:east:north` (Sederholmin talo) | `#e8d9ae` | 9 × 3 | 0,45 |
| `city:west:south` (Yliopiston päärakennus) | `#e8cf9c` | 7 × 3 | 0,40 |
| `city:west:middle` (Kupolirakennus) | `#f0ead8` | 6 × 3 | 0,35 |
| `city:west:north` | `#e8cf9c` | 9 × 3 | 0,40 |
| `city:north:west` | `#e8dcc0` | 13 × 3 | 0,35 |
| `city:north:east` | `#dfd2b2` | 13 × 3 | 0,40 |
| `city:far-north:west` (Suomen Pankki) | `#ead9b0` | 10 × 3 | 0,35 |
| `city:far-north:middle` (Säätytalo) | `#e6d3a3` | 13 × 3 | 0,40 |
| `city:far-north:east` (Ritarihuone) | `#d9c8a8` | 9 × 3 | 0,40 |
| Taustakorttelit (6 kpl, Space) | `#cdbfa5` / `#c4b498` / `#d3c6ac` / `#bfb096` | `round(w/3)` × 3 | 0,25 |
| Täytekorttelit (43 kpl) | `#d8c49c` / `#cdbb98` / `#e0cfa8` / `#c6b28e` | 12 × 3 | 0,30 |
| Porttirakennukset (`city:gate:*`) | `#f2eee2` | 3 × 2 | 0,35 |

Nykytila: kaikki rungot ovat presetissä yhtä litteää väriä
(`#d8b45c`, päiväpaletti), **paitsi Sederholmin talo, jonka
runko on siniharmaa `#8fa3b0`** (todellinen väri, v6; Space-mallin
seinäväri `#e8d9ae` on yllä taulukossa lähteenä). Tuomiokirkolla
ei ole julkisivutekstuuria (kivi `#e8e4da` + erilliset ikkunaosat).

Huom: Space-mallin räystäslista (runkoa 0,7 m isompi laatikko,
`#f0ead8`, y `h+0,2`) **on nyt presetissä geometriana**
(14 päärakennusta + 2 porttirakennusta, laji `cornice`;
täytekortteleilla se oli jo ennestään) — ei enää tekstuuri.

## 2. Mukulakivi — `cobbleTexture`

Kangas 256 × 256 px, 8 × 8 solua (32 px). Tausta on sauman väri.
Jokainen kivi: pyöristetty suorakulmio 28 × 28 px (säde 7 px),
2 px saumaa joka sivulla; joka toinen rivi on puoli solua (16 px)
sivussa (reunalle kääntyvät kivet piirretään kahteen kertaan).
Kiven kirkkaus heittelee ±13 (satunnainen `v`, sama kaikille
kanaville). Toisto (`repeat`) skaalaa kuvion koko pinnalle.

| Kohde (kirjasto-id) | Pohjaväri (RGB) | Sauma | Toisto |
|---|---|---|---|
| Maapohja (`ground`, 330 × 290 m) | `[128, 130, 132]` | `#5f6265` | 64 |
| Vaalea tasanne (`square:apron`) | `[150, 148, 142]` | `#77746c` | 22 |
| Porrastasanne (`cathedral:landing`) | `[152, 148, 140]` | `#7a766c` | 18 |

Nykytila: litteä maa `#828486` (päivä), tasanne `#96948e`.
Kahvilaterassin kansi (`square:cafe:deck`) **ei ole enää
mukulakiveä**: Mikan päätöksellä 2026-12-12 kansi on puuta
(12 lankkua, 2 sävyä, laji `deck-plank`); Space-mallin
mukulakivikuvio (`[118, 112, 104]`, sauma `#5b564e`, toisto 16)
on poistunut `textures()`-luettelosta, eikä sitä maalata kanteen.

## 3. Torin ruudukkokiveys — patsaan ympäristön laatta

Kohde: `square:slab` (76 × 62 m, yläpinta y 0,06).
Kangas 512 × 512 px, 2 × 2 solua (256 px), toisto 8 × 7:

- Solun pohja punertava kivi `rgb(143, 113, 96)`, kirkkausheitto
  ±8 (v), kerroin kanavissa (1 / 0,8 / 0,6).
- Pilkut solun sisällä: 260 kpl / solu, 3–10 × 2–7 px,
  `rgba(90,66,54,0,20)` tai `rgba(196,168,146,0,20)`.
- Vaaleat saumat `#b3a28c`: ulkoreuna 11 px (5 px sisään solun
  reunasta), sisäreuna 3 px (24 px sisään), opasiteetti 0,55.
- Reunatrimmi laatan ympärillä `#a89c8c` (76,6 / 62,6 m kehä).

Nykytila: laatta on litteä `#828486` (sama kuin maa).
Patsaan jalustan ympärillä on lisäksi Space-mallissa
kiekko (r 5,9–6,25, väri `#b3a28c`, y 0,075–0,088) — rengas
on geometriaa, ei tekstuuria, ja **se on nyt presetissä**
(`square:statue-medallion` + `square:statue-ring`, v6).

## 4. Suomen liput — terassin lipputangot

Kohteet: `cathedral:flag:0:cloth` ja `cathedral:flag:1:cloth`
(tangot Astral (−36, 7,25, −56,4) ja (4, 7,25, −56,4);
kangas 2,4 × 1,5 m, keskipiste tangosta +1,26 m x-suunnassa,
y +8,05 m terassista).
Kangas 480 × 300 px:

- Valkoinen kenttä `#ffffff`.
- Sininen risti `#002f6c`: pystyraita x 130–210 px (80 px),
  vaakaraita y 110–190 px (80 px).
- Kangas aaltoilee: kärjen z-poikkeama
  `sin(t * π * 1,5) * 0,12 * t`, missä `t = (x + 1,2) / 2,4`
  (0 tangon päässä, 1 vapaassa päässä); kierto rotY −0,15.
- Tangon päässä kultainen pallo (r 0,13, `#d9a83c`).

Nykytila: kangas on litteä laatikko `#e8eef4`, ilman ristiä
tai aaltoa. Risti ja aalto ovat puhdasta pintakuviota —
geometria (laatikko) on jo datassa.

## 5. Katukyltit — 7 kpl

Kohteet: `square:sign:0..6:plate` (levy 2,3 × 0,46 m, y 2,35,
pylväs h 2,7). Kangas 640 × 128 px, kaksi puolta (sama kuva
molemmilla puolilla, toinen käännetty):

- Tausta `#f4f1ea`, kehys `#3a3e42`, 8 px (sisään 8 px).
- Teksti `#23262c`, 54 px bold Segoe UI / system-ui, keskitetty.

| Kyltti (kirjasto-id) | Teksti | Paikka (Astral) | rotY |
|---|---|---|---|
| `square:sign:0` | Aleksanterinkatu | (40, 33,8) | −π |
| `square:sign:1` | Unioninkatu | (50, −20) | +π/2 |
| `square:sign:2` | Pohjoisesplanadi | (40, 87,5) | −π |
| `square:sign:3` | Snellmaninkatu | (−103, −20) | +π/2 |
| `square:sign:4` | Mariankatu | (103, −20) | −π/2 |
| `square:sign:5` | Kirkkokatu | (40, −87) | 0 |
| `square:sign:6` | Hallituskatu | (40, −122,5) | 0 |

Nykytila: levyt ovat yksivärisiä laatikoita `#e8e4da`
ilman tekstiä. (Huom: presetissä kylttien järjestys/rotY on
Space-mallin mukainen; yllä oleva taulukko on Astral-arvoina.)

## 6. Pysäkin nimikyltti — "Senaatintori"

Kohde: `street:tram-stop:sign` (katos (20, 2,5, 33,6)).
Kangas 640 × 96 px:

- Tausta `#1e6b4a` (tummanvihreä), teksti valkoinen `#ffffff`,
  52 px bold Segoe UI / system-ui, keskitetty, teksti
  `Senaatintori`.
- Taso 3,4 × 0,51 m, keskipiste (20, 2,42, 33,6), katua vasten.

Nykytila: levy on yksivärinen laatikko `#2e6b4f` ilman tekstiä.

## 7. BAR-kyltti — GEOMETRIA OSITTAIN (pienet rivit yhä tekstuuri)

Kangas 256 × 340 px:

- Tausta `#f4f1ea`, kehys `#8a8578`, 6 px (sisään 10 px).
- `HOT COCKTAIL`, 30 px Georgia serif, `#5a564c`, y 92 px.
- `BAR`, 96 px bold Georgia serif, `#33302a`, y 215 px.
- `· glögi ·`, 28 px Georgia serif, `#5a564c`, y 282 px.
- (Kaikki tekstit keskitetty, x 128 px.)

Space-mallin geometria:
A-kyltti, kaksi tasoa 0,95 × 1,3 m, keskipiste Astral
(2,5, 0,62, −30,5) (portaiden juurella), rotY +0,5,
tasojen kallistukset ±0,32 rad (toinen käännetty π).

Nykytila (v6): tasot, kehys ja **"BAR"-teksti ovat geometriaa**
(`square:bar-sign:*:panel/letters/frame`; kirjaimet
viivapiirroksena palkkivedoista, 14 vetoa / puoli).
Pienet rivit "HOT COCKTAIL" ja "· glögi ·" ovat yhä vain
tämän dokumentin määritys (3 cm kapiteelikorkeus, ei
Astralissa tekstiprimitiiviä).

## 8. Karusellin raidat

Kohde: `square:carousel:roof` (kartio r 4,1, h 1,9,
keskipiste (15, 4,35, 11)). Kangas 256 × 64 px:

- 16 pystyraitaa, 16 px / raita, vuorotellen
  `#e9e4d8` (luonnonvalkoinen) ja `#7d94a8` (siniharmaa).

Nykytila: katto on litteä `#5a6b52` (päiväpaletin kattoväri).

## 9. Hehkusprite + taivas (renderöijä, ei maastoa)

- **Hehkusprite** (`glowTexture`): kangas 64 × 64 px,
  säteittäisliukuväri keskeltä `#fff0cd` (opasiteetti 1)
  kautta `#ffcd78` (0,85) läpinäkyväksi. Käytössä:
  valopisteet (`lightPoints`, additive blending),
  kuusen tähden halo (2,6 × 2,6 m, opasiteetti 0,75).
  Tämä on renderöijän efekti, ei maastogeometriaa.
- **Taivaskupoli**: kangas 32 × 512 px, pystyliukuväri
  `#98a2ab` → `#b7bfc6` → `#c9cdd0` → `#d8d2c4` →
  `#c4beb0`, + 90 pilviläiskää
  (`rgba(140–200, 148–203, 155–205, 0,16)`).
  Pallo r 420 m, BackSide. Ei kuulu maastokirjastoon.

## Rajaus

Tässä dokumentissa ei käsitellä: portiikkien
pylväiden kapiteeleja, kirkon kellotaulun kuvioita
(`cathedral:clock` on litteä levy) eikä ihmisten vaatetusta.
Suojatiet (valkoiset raidat asfaltilla) ovat nyt geometriaa
presetissä (laji `crosswalk`, 7 ylitystä), eivät enää tämän
dokumentin kohteita.

## Lähteet

- Space `senaatintori-3d` v6 (`~/workspace/ts-spaces/senaatintori-3d/index.html`):
  `facadeTexture` (r. 667–725), `cobbleTexture` (r. 270–294),
  ruudukkokiveys (r. 1178–1215), `finnishFlag` (r. 2028–2064),
  `streetSign` (r. 1957–1987), pysäkin kyltti (r. 1855–1870),
  `barSign` (r. 403–430), karusellin raidat (r. 642–656),
  `glowTexture` (r. 186–198), taivas (r. 244–268).
- Kenttätiedot `~/workspace/senaatintori-seikka-kenttatiedot-2026-12-12.md`
  § "Canvas-tekstuurit (ei siirry geometriana)".
- Koneellinen luettelo: `astral-world-senatintori01.details.mjs`
  (`SENATINTORI_TEXTURES`) ja `textures()`.


## Toteutusstatus renderöijässä — 12.12.2026

Kirjaston 13 tekstuurimääritystä on nyt kytketty ensimmäiseen erilliseen Senaatintorin Babylon-renderöijään (astral-graphics/SenaatintoriSurfaceMaterials.mjs). Tekstuurit piirretään selaimen omalla Canvas/DynamicTexture-rajapinnalla; ulkoisia kuvia tai verkkohakuja ei käytetä.

- Julkisivukuvioissa on rappausvaihtelu, ikkunaruudukot, valaistut ikkunat, kerroslistat ja rustikoitu alakerta. Julkisivutekstuuri kohdistetaan kolmiogeometrian normaalin perusteella torin suuntaan avautuvalle seinälle; muut seinäpinnat saavat seinävärin. Tämä säilyttää rakennusten tunnistettavat sivut paremmin kuin saman kuvion maalaaminen joka puolelle.
- Kolmiulotteisten pintojen UV:t muodostetaan per kolmiopinta, jotta seinien ja maan tekstuurit eivät veny palloprojektion tavoin.
- Mukulakivi, torin ruudukkokiveys, Suomen lipun risti, seitsemän katukyltin tekstit, pysäkin nimi, BAR-kyltin pienet tekstirivit ja karusellin raidat piirretään omiksi materiaaleikseen.
- Hehkupinnat, emissiiviset materiaalit, taivaskupoli ja kolme pistemäistä valoa käyttävät details.mjs-tiedoston valomäärityksiä. Renderöijän taivaskupoli on 1 500 m säteinen, jotta yleisnäkymän kamera pysyy kuvun sisällä.
- Lisäksi renderöijä lisää kolme karttakirjaston ulkopuolista pintaa: asfaltin (street), nurmen (park/terrain) ja raitiotien betonialustan (tram-bed). Ne ovat renderöijän omia materiaaleja, eivät muutoksia Kitin 13 tekstuurimääritykseen.
- Päivävariantissa julkisivujen ikkunat ovat pääosin tummaa heijastavaa lasia; lähteen dusk-valaistus ei saa sytyttää kaikkia ikkunoita keskellä päivää.
- Kaupunki käyttää PBR-materiaaleja, päivänvaloa ja mobiililaadun mukaan rajattuja aurinkovarjoja. Staattinen geometria yhdistetään materiaaliryhmittäin.
- Lohkogeometria luodaan vain aktiivisille lohkoille ja vapautetaan, kun lohko poistuu latausalueelta. Yleisnäkymän ensimmäiset etäisyysrajat ovat 260/440 m; ne ovat alustavia, eivät vielä laitehyväksyttyjä.

**Avoin visuaalinen QA:** tekstuurien mittakaava ja julkisivujen suunta on tarkistettava selaimessa; lippukankaan aaltoilu, asfaltin hienorakenne, nurmipintojen yksityiskohdat, liikenteen/ihmisten elävöitys ja yövariantti eivät kuulu tähän ensimmäiseen katseluversioon. Mobiilin FPS-, muistinkäyttö- ja lämpötestit ovat tekemättä fyysisellä laitteella.
