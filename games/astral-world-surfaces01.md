# ASTRAL-WORLD-SURFACES01 — vesi-, laava- ja pintakerros

Puhdas, deterministinen XYZ-datakerros Astralin 3D-maailman pintaelementeille:
vesi, laava, rantavyöhyke ja putous. Ei DOM-, WebGL-, localStorage- eikä
verkkoriippuvuutta. Ei fysiikkamoottoria, ei ulkoisia riippuvuuksia.

Tiedostot (uudet, eivät muokkaa mitään olemassa olevaa):

- `games/astral-world-surfaces01.mjs` — moduuli
- `games/astral-world-surfaces01.test.mjs` — yksikkötestit (11 kpl)
- `games/astral-world-surfaces01.md` — tämä dokumentti

Lähtökohta: main-haara, head `ecfb546149fd3258e0b1e3ddfc0e70affc536e12`
("docs(kit): add overnight 3D world surfaces task"). Huom: `games/`-hakemistoa
ei ole mainissa — moduuli luo sen. Chase (`board-source/board/pupupeli/`) ja
`games/astral-chase/` eivät myöskään ole mainissa, vaan integraatio-/
feature-haaroilla.

## 1. Löydökset ennen koodausta (luettu koodista)

### D14B (`board-source/board/liitutaulu/terrain-d14b.js`, main)

- IIFE, julkinen rajapinta `window.AstralTerrainD14B` (frozen): `version:'D14d'`,
  `holeState`, `sample`, `polygons`, `parts`, `edit`, `paintPath`, `setBrush`,
  `undo`, `redo`, `reset`, `render`, `exportData`, `status`.
- Ruudukko N=25, SIZE=10, STEP=10/24; korkeus MIN -0.98, MAX 1.35; Y-up;
  koordinaatit `[x, y, z]`, x,z ∈ [-5, 5].
- `sample(x, z)`: bilineaarinen interpolaatio; `null` alueen ulkopuolella.
- `polygons()`: palauttaa kasvojen taulukon `{ v: [[x,y,z] x3], c: [r,g,b] }`
  (värit 0..1). Maasto 1152 kolmiota (2 per solu, 24×24 solua). Vesi:
  järvi-ellipsi (40 rengasta, y=-0.588, väri `[0.24,0.49,0.69]`), saari
  leikattu pois keskeltä; joki-nauha (24 segmenttiä, leveys 0.15, y=-0.585,
  väri `[0.21,0.47,0.69]`, keskilinja `x = -3.55 + 0.17*sin(z*0.9) + shift`).
- `exportData()`: schema `astral.terrain.xyz.v1`, `features`:
  `water:lake`, `water:river`, `land:island`.
- `status()`: `{ version:'D14b', visible, water, brush, lake, riverShift,
  vertices: 625, triangles: polygons().length, history, lastChange }`.
- **Mainin D14B:ssä ei ole** `fantasyPreset`/`landscapeLibrary`/`applyLandscape`
  -toimintoja eikä Taivas/Helvetti-esiasetuksia. Ne ovat vain
  integraatio/hybrid-haaroilla (commit `23fa11ba`). Tätä moduulia ei ole
  sidottu niihin; ks. avoimet päätökset §5.
- Nykyisiä joki-/järvigeometrioita ei korvata eikä siirretä. Moduulin
  oletussijoittelu välttää järven (keskus [3.3, 3.22], säteet [1.22, 0.99])
  ja jokikaistan (x ≈ -3.55 ± 0.3).

### Renderöijän kolmiokäytäntö (`board-source/board/liitutaulu/02cz-3d.js`)

- `buildGeometry()` kerää `skinPolygons`-taulukon kutsumalla jokaisen
  moduulin `polygons()`-funktiota, mm.
  `window.AstralTerrainD14B?.polygons?.()`.
- Kasvo: `{ v: [[x,y,z],...], c: [r,g,b], a?: opacity }`. Piirto tekee
  fan-triangulaation: `v[0], v[i], v[i+1]`. Vertex-puskuri: 7 floatia per
  piste `[x,y,z,r,g,b,a]`, `gl.drawArrays(gl.TRIANGLES)`. `face.a` on
  valinnainen (oletus 1). Päivä/yö-varjostus: `window.AstralDayNightD14I
  ?.shade?.(face) || face.c`.
- Ohjelmistopiirto (`drawSoftware`) käyttää samaa kasvomuotoa ja lajittelee
  syvyydellä; `face.color`-muotoa (erillinen `color`-kenttä) käytetään vain
  yhdessä vanhassa haarassa — tätä moduulia se ei koske.
- Johtopäätös: uusi moduuli voi syöttää kasvoja samaan puskuriin, kunhan
  kasvo on `{v, c}` (+ valinnainen `a`). Ylimääräiset kentät (`kind`,
  `surface`, `material`) ohitetaan renderöijässä.

## 2. Käyttöesimerkki

```js
import { createWorldSurfaces } from './astral-world-surfaces01.mjs';

// Oletukset: lampi, laavalampi ja putous D14B:n järven/joen ulkopuolella.
const surfaces = createWorldSurfaces();

// Renderöijälle: pelkät D14B-sopimuksen mukaiset kasvot.
const faces = surfaces.polygons(); // [{ v: [[x,y,z] x3], c: [r,g,b], a? }]

// Kyselyt: pinnan korkeus, normaali, tyyppi, kulku- ja kosketusluokka.
surfaces.surfaceAt(0.6, 3.6);
// -> { type:'water', kind:'water-deep', height:-0.55, normal:[0,1,0],
//      walk:'swim', touch:'water', depth:'deep' }
surfaces.surfaceAt(-2.2, -3.6);
// -> { type:'lava', kind:'lava', height:-0.45, normal:[0,1,0],
//      walk:'hazard', touch:'lava' }
surfaces.surfaceAt(0.8, -1.2);
// -> { type:'fall', kind:'fall-curtain', height:null, normal:[0,0,1],
//      walk:'blocked', touch:'water' }
surfaces.heightAt(0.6, 3.6);   // -0.55
surfaces.normalAt(0.8, -1.2);  // [0,0,1]
surfaces.classify(0.6, 3.6);   // { type:'water', kind:'water-deep', walk:'swim', touch:'water' }
surfaces.surfaceAt(9, 9);      // null (alueen ulkopuolella)
surfaces.surfaceAt(NaN, 0);    // null

// Sääntöasetus erillään geometriasta (ei elämää/vahinkoa tässä moduulissa):
const crossable = createWorldSurfaces({ rules: { waterWalk: 'crossable', lavaWalk: 'blocked' } });

// Mukautettu sijoittelu (kaikki mitat tarkistetaan: äärelliset, > 0, mahtuu maailmaan):
const custom = createWorldSurfaces({
  size: 10,
  water: { center: [1, 1], rx: 0.8, rz: 0.6, y: -0.5, shoreWidth: 0.2, segments: 24 },
  lava: { center: [-3, 2], rx: 0.7, rz: 0.5, y: -0.4, crustWidth: 0.15, segments: 24 },
  fall: { center: [-1, -2], width: 1.2, topY: 0.7, bottomY: -0.5, cols: 6, rows: 4 },
});
```

Luokat pidetään erillään: `walk` ∈ `walkable | swim | crossable | hazard |
blocked`, `touch` ∈ `none | water | lava`. Veden `walk` tulee säännöistä
(oletus `swim`), laavan `walk` säännöistä (oletus `hazard`). Pelin elämä,
vahinko, uintifysiikka ja hydrodynamiikka eivät kuulu tähän moduuliin.

## 3. D14B-yhteensopivuus (polygons()-sopimus)

- `surfaces.polygons()` palauttaa täsmälleen D14B:n kasvomuodon: `{v, c}`
  ja `a` vain kun läpinäkyvyys < 1. Metatieto (`kind`, `surface`,
  `material`) poistetaan tässä — täysi metadata on `surfaces.faces()`:ssa.
- Koordinaatisto on sama: Astral XYZ, Y-up, maailma ±5 (oletus `size: 10`).
- Värit ovat lineaarisia 0..1 RGB-arvoja, kuten D14B:ssä; laavalla
  `material.emissive = [1, 0.35, 0.05], glow: 0.8` on materiaalitietoa —
  hehkun todellinen piirto vaatii shader-tuen, jota tässä ei rakenneta.
- Yhdistäminen D14B:n kanssa ilman D14B:n muuttamista:
  `[...AstralTerrainD14B.polygons(), ...surfaces.polygons()]`.
  Järjestyshuomio: läpinäkyvät pinnat (vesi 0.88, putous 0.75) kannattaa
  piirtää läpinäkymättömien jälkeen; nykyinen `buildGeometry` ei lajittele
  läpinäkyvyyden mukaan — avoin kohta §5.
- Yhteensopivuusarvio: **korkea** kasvomuodon ja koordinaatiston osalta.
  Ainoa sovitettava asia on yhdistämiskohta (ks. reitti A §4), ei
  geometria. Moduuli ei lue D14B:n `localStorage`-mallia eikä riipu siitä.

## 4. Toteutusreitit Astralin sisällä (vain Astralin omat työkalut, ROADMAP §12)

### (a) D14B-maisemakirjastoon

- **Reitti A1 (suositeltu, pienin):** yhdistäminen `polygons()`-kutsukohdassa.
  Uusi ohut adapteri (esim. Liitutaulun `editor-patch.mjs`:n injektioon tai
  D14B:n rinnalle tulevaan pieneen liitosmoduuliin) kutsuu
  `createWorldSurfaces()` kerran ja liittää `surfaces.polygons()`:n
  `AstralTerrainD14B.polygons()`:n perään. D14B:tä ei muuteta. Adapteri
  omistaa sijoittelun (oletus tai D14B:n `exportData()`-arvoista johdettu).
- **Reitti A2:** uusi globaali `window.AstralWorldSurfaces01`, jonka
  `buildGeometry()` kutsuu samalla tavalla kuin D14B:tä (yksi
  `skinPolygons.push(...)`-rivi `02cz-3d.js`:ssä). Vaatii kosketuksen
  renderöijään — isompi päätös, ei tässä työssä.
- **Reitti A3 (ei suositella):** pintojen leipominen D14B:n `model`-rakenteeseen
  (`heights`-ruudukkoon tai `features`-listaan). Rikkoisi D14B:n
  validointia (`validModel`) ja tallennusta; vesiputous ei mahdu
  korkeusverkkoon lainkaan (pystysuora pinta).

### (b) Chase-pelin renderöijään

- Chase (`board-source/board/pupupeli/game.js`, integraatiohaara) käyttää
  omaa WebGL-renderöijäänsä, ei `02cz-3d.js`:ää. Reitti: `boot()`:ssa
  dynaaminen import try/catchilla (kuten muut jaetut moduulit),
  `surfaces.polygons()`:n kasvot Chasen kolmiolistoon.
- **Avoin muunnos:** Chasen maailma on ±10 m, ja sen `terrainHeight` on
  D14B-näyte muunnettuna (`sample(x/2, z/2) + 1`). Pintamoduulin kasvot
  tarvitsevat saman muunnoksen Chasessa: `x*2, z*2, y+1` (skaala 2, nosto 1).
  Vaihtoehdot: (i) muunnosadapteri `toChaseSpace(face)` Chasen puolella,
  (ii) Chase siirtyy suoraan D14B-koordinaatteihin (isompi päätös).
  **Pysähdy tähän päätökseen — älä arvaa.**
- Putouksen pystysuora verho ja laavan hehku: Chasen shaderit eivät
  välttämättä tue läpinäkyvyyttä/hehkua; tarkista Chasen
  shader-käytäntö ennen liittämistä.

### (c) Karttaan / apuikkunaan

- Hybrid-companion (`pupu-hybrid-companion01.mjs`) piirtää kartan
  `terrainHeight`:sta 2D-canvakselle. Reitti: kartan `draw()`-funktioon
  pintakerros samasta `createWorldSurfaces()`-instanssista — vesi
  sinisenä, laava punaisena/oranssina, putous merkkinä — käyttäen samaa
  `worldToMap`-muunnosta kuin maasto. Ei uutta ikkunaa, ei uutta hostia.
- Napautuksen luokittelu: `surfaceAt()` kertoo, osuiko napautus veteen,
  laavaan vai rantaan; laavaan ei saa asettaa kohdetta (käyttäjälle
  viesti, ei liikettä).
- Maze-companionin `buildPupuLiveField`-ruudukko on kokonaan kuljettava;
  laava vaatisi `isWalkable`-tuen reititykseen — avoin kohta, ks. (d).

### (d) Törmäyksiin / kulkemiseen

- Kyselypiste on `surfaceAt(x, z)` pelin `step()`-silmukassa, samasta
  instanssista kuin renderöinti ja kartta — yksi geometria, kolme
  näkymää (3D, kartta, fysiikka).
- Vesi: `walk: 'swim'` → uintitila on erillinen pelisääntö (ei tässä
  moduulissa); `walk: 'crossable'` → vesi on vain visuaalinen, ei estä.
- Laava: `walk: 'hazard'` → estää tai varoittaa sääntöasetuksen mukaan;
  vahinko/elämä eivät kuulu tähän moduuliin.
- Putouksen verho: `walk: 'blocked'` → läpäisemätön pystypinta.
- **Avoin:** nykyinen liike tarkistaa vain maailman reunan (±10) ja
  `caveInside()`-luolan. Pintojen törmäys vaatii uuden tarkistuskohdan
  `step()`:iin — se on pelikoodin muutos, ei tämän moduulin asia.

## 5. Avoimet päätökset ja riskit

1. **Sijoittelu vs. oikea korkeusverkko.** Oletukset välttävät D14B:n
   järven/joen XY-tasossa, mutta niitä ei ole validoitu `sample()`-arvoja
   vasten (esim. onko laavalampin kohta kuopassa vai kukkulalla).
   Integraatiossa tarkista `AstralTerrainD14B.sample()` ja säädä `y`.
2. **Chase-muunnos (skaala 2, nosto 1).** Ks. reitti (b). Päätös
   avoinna — älä arvaa.
3. **Läpinäkyvyyden piirtojärjestys.** Vesi/putous (`a` 0.88/0.75)
   tarvitsevat piirron läpinäkymättömien jälkeen; `buildGeometry` ei
   lajittele. Vaihtoehdot: erillinen läpinäkyvä vaihe tai hyväksy
   nykyinen järjestys (veden alla oleva maasto voi peittyä väärin).
4. **Laavan hehku.** `emissive`/`glow` on vasta materiaalitietoa.
   Todellinen hehku vaatii shader-muutoksen — erillinen tehtävä.
5. **Taivas/Helvetti-esiasetukset.** Mainin D14B:ssä niitä ei ole.
   Jos laava kuuluu vain Helvetti-esiasetukseen ja vesi vain
   Taivas-esiasetukseen, sijoittelu/säännöt pitää sitoa esiasetukseen
   integraatiossa. Päätös avoinna.
6. **Putouksen suunta.** Verho on X-suuntainen taso z=vakio, normaali
   +Z. Jos maasto vaatii toisen suunnan, lisää `rotation`-optio
   (ei toteutettu — pysähdy päätökseen).
7. **Testikattavuus.** Testit kattavat geometrian, luokittelun ja
   rajasyötteet. Ne eivät kata renderöintiä, D14B-yhdistämistä,
   selainta eivätkä mobiilia (Galaxy A16) — niitä ei ole merkitty
   tehdyiksi.

## 6. Testitulokset

- `node --check astral-world-surfaces01.mjs` — läpi.
- `node --check astral-world-surfaces01.test.mjs` — läpi.
- `node --test astral-world-surfaces01.test.mjs` — **11/11 PASS**
  (determinismi, kolmioiden kelvollisuus, rajat, vesi/ranta, laava/kuori,
  putouksen jatkuvuus, polygons()-sopimus, sääntöasetus, virheelliset
  syötteet, describe(), materiaalit).
- Kaksi korjausta testiajon aikana: (1) syvä/matala-jako tehdään oikeana
  geometriajakona (sisälevy + rengas), ei sentroidiluokitteluna —
  tuuletinkolmioiden sentroidi on aina ~0.67, joten syvää ei olisi
  syntynyt lainkaan; (2) putousverhon ylä-/alarivit kiinnitetään
  tarkasti (`topY`/`bottomY`), liukulukupyöristys rikkoi jatkuvuustestin.
- **Ei tehty:** selaintesti, fyysinen mobiilitesti, D14B-yhdistämisen
  ajo, build-ajo, haara/push/draft PR (ks. §7).

## 7. Git-tila ja esto

- Pohja: main `ecfb546149fd3258e0b1e3ddfc0e70affc536e12`.
- **Haaraa, pushia tai draft PR:ää ei tehty.** Kloonatun repon sisältö ei
  läpäissyt suoritusriskin tarkistusta, joten kloonin sisällä ei voitu
  ajaa git-komentoja, testejä eikä buildia ilman erillistä lupaa.
  Moduuli, testit ja tämä dokumentti on laadittu erillisinä tiedostoina
  työtilaan (`~/workspace/astral-world-surfaces01/`), ja niille on ajettu
  syntaksi- ja yksikkötestit työtilassa (ei kloonissa). Jotta työ saadaan
  GitHubiin, tarvitaan käyttäjän erillinen lupa jatkaa git/testaus-
  vaiheisiin kloonissa, tai tiedostot kopioidaan repoon toisella reitillä.
- Mitään olemassa olevaa tiedostoa ei muutettu. Tuotantoon, Verceliin,
  reitteihin tai build-ketjuun ei koskettu. INBOXiin ei kirjoitettu.
