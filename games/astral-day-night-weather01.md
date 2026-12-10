# ASTRAL-DAY-NIGHT-WEATHER01 — päivä/yö-sykli ja sade/lumi

Puhdas, deterministinen ydinmoduuli (ei DOM:ia, WebGL:ää, canvasia,
localStoragea, verkkoa eikä ulkoisia resursseja). Noudattaa ROADMAP §12:ta:
ei ulkoisia kuvia, malleja tai kirjastoja — pelkkää Astralin omaa XYZ-
geometriaa ja puhdasta JavaScriptiä.

Tiedostot (haara `feature/astral-day-night-weather01`, pohja main
`ba7bb91e694722f9e8a496b7e3259cdf4f7ca4aa`):

- `games/astral-day-night-weather01.mjs` — ydinmoduuli
- `games/astral-day-night-weather01.test.mjs` — testit
  (`node --test games/astral-day-night-weather01.test.mjs`)
- `games/astral-day-night-weather01.md` — tämä dokumentti

## 1. Mitä luettiin ennen koodausta (löydökset 2026-12-10)

### Renderöijä `board-source/board/liitutaulu/02cz-3d.js` (6839 riviä)

- Yksi renderöijä, kaksi polkua: WebGL ja Canvas2D-ohjelmistovararenderöinti.
- Kasvot ovat `{ v: [[x,y,z] x3], c: [r,g,b], a? }` (värit 0..1).
- Valaistus kulkee kasvoittain `window.AstralDayNightD14I.shade(face)`-kutsun
  kautta molemmissa poluissa (rivit ~2329 ja ~2382).
- `shadow()`- ja `celestial()`-polygonit lisätään `skinPolygons`-taulukkoon
  muiden moduulien kasvojen joukkoon (rivit ~2264–2265).
- `gl.clearColor(0,0,0,0)`: kangas on läpinäkyvä — **renderöijässä ei ole
  lainkaan taivaan väriä tänään**. Taivas tulee sivun/CSS:n takaa.
- Sää-/hiukkasjärjestelmää ei ole missään.

### Valaistus D14i `board-source/board/liitutaulu/daynight-d14i.js` (207 riviä)

- Olemassa jo: kellonaika 0–23.99, auringon/kuun suunta, `sunPower`/
  `moonPower`, `ambient`, valon väri, `shade()`, `shadow()`, `celestial()`,
  DOM-paneeli + localStorage. Ei automaattista sykliä (vain "seuraa
  animaatioaikaa"), ei taivaan väriä, ei säätä.
- Tämä moduuli **ei kopioi D14i:n DOM-kerrosta**. Aurinko/kuu-kaavat
  (`lightAt`) on tarkoituksella sovitettu D14i:n kaavoihin, jotta sama
  kellonaika antaa saman valon molemmissa.

### Maasto D14B `board-source/board/liitutaulu/terrain-d14b.js` (330 riviä)

- 25×25 XYZ-heightmesh, `SIZE` 10, `sample(x, z)`, `polygons()`.
- Ei valaistusta eikä säätä. **D14B:n koodia ei muutettu.**

## 2. Mitä on toteutettu

### Päivä/yö (`createDayNight`, `lightAt`, `phaseAt`, `skyAt`)

- Kellonaika 0–24 h (kellonaika 24 kietoutuu 0:aan). Vaiheet:
  `dawn` 5–7, `day` 7–17, `dusk` 17–19, `night` 19–5.
- `lightAt(hour)` (puhdas funktio): auringon korkeus
  `sin(π·(h−6)/12)`, auringon/kuun yksikkövektorit, `sunPower`,
  `moonPower`, `ambient` (0.27–0.47), valon väri, `isNight`,
  `activeLight`, `direction` — samat kaavat kuin D14i:ssä.
- **Uutta D14i:hin nähden:** `skyColor` (9 avainkehystä, lineaarinen
  interpolaatio; yö `[0.02,0.04,0.10]`, päivä `[0.42,0.65,0.92]`,
  auringonlasku `[0.85,0.45,0.25]`), `stars` 0..1 (tähtien näkyvyys),
  sekä automaattinen sykli: `hoursPerSecond` (0 = manuaalinen;
  enintään 1, eli yksi vuorokausi 24 sekunnissa) ja `advance(dt)`.
- `setHour` hylkää virheellisen syötteen palauttamalla `false` ja
  jättämällä tilan ennalleen (D14i-yhteensopiva käytös); rakentaja
  heittää `TypeError`:n virheellisistä asetuksista.

### Sade/lumi (`createWeather`)

- Tyypit `'none' | 'rain' | 'snow'`; parametrit: `count` (0–2000),
  `seed` (kokonaisluku), `area` `{ x: [min,max], z: [min,max],
  topY, groundY }` (oletus D14B-maailma x/z ±5, `topY` 4,
  `groundY` −0.57), `fallSpeed` (oletus sade 6, lumi 0.8),
  `wind` `{ x, z }`, `drift` (lumen sivuttaishuoju), `rainLength`
  (0.25), `flakeRadius` (0.02).
- Deterministinen: hiukkasen paikka ajanhetkellä `t` on puhdas funktio
  `(seed, indeksi, t)` (mulberry32-siemenluku). Sama siemen + sama
  `advance`-sarja → täsmälleen samat paikat; eri askelluksella sama
  kokonaisaika → samat paikat. Hiukkanen kietoutuu ylhäältä alas
  (`groundY` → `topY`) ja tuuli siirtää sitä sivuttain putoamisen
  aikana; lumi huojuu siniaallolla.
- `particles()` → `[[x,y,z], …]`; `velocity()` → `[vx, vy, vz]`;
  `faces(maxParticles?)` → D14B-sopimuksen mukaiset kolmiot:
  sade = ohut pystysuora nelikulmio (2 kolmiota/hiukkanen),
  lumi = pieni vinoneliö (2 kolmiota/hiukkanen). Oletus 200 hiukkasta
  = 400 kolmiota (vertailu: D14B-maasto ~1152 kolmiota).
- Virheelliset syötteet heittävät `TypeError`:n rakentajassa;
  `setType` palauttaa `false` virheelliselle tyypille;
  `advance` vaatii äärellisen luvun ≥ 0.

## 3. Miten liitetään myöhemmin renderöijään (suunnitelma, ei toteutettu)

Renderöijään (`02cz-3d.js`) tarvitaan erillinen pieni sovitinkerros
(uusi tiedosto tai D14i-laajennus — ei muutosta tämän moduulin
ydinlogiikkaan):

```js
import { createDayNight, createWeather } from '../../games/astral-day-night-weather01.mjs';
const cycle = createDayNight({ hour: 12, hoursPerSecond: 1 / 600 }); // 10 min / vrk
const weather = createWeather({ type: 'rain', count: 200, seed: 7 });

// 1) Taivas: kangas on nyt läpinäkyvä (clearColor 0,0,0,0), joten
//    skyColor on asetettava kankaan taustaksi TAI piirrettävä
//    taivastaustapolygoni. Ehdotus: canvas.style.background =
//    rgb(skyColor * 255) joka kehys, tai D14i-tyylinen taustataso.
// 2) Valaistus: syötä cycle.state() D14i:hin (AstralDayNightD14I.setHour)
//    tai korvaa shade()-kutsu suoraan moduulin arvoilla.
// 3) Sää: buildGeometry-kohdassa, D14i:n celestial()-kutsun viereen:
//    skinPolygons.push(...(weather.faces() || []));
//    Ennen jokaista kehystä: weather.advance(dtSeconds).
//    Maanpinnan korkeus: aseta weather-alueen groundY
//    AstralTerrainD14B.sample(x, z)-arvoista (alueen keskipiste tai
//    hiukkas-/kehyskohtainen tarkistus sovittimessa).
// 4) UI: D14i-paneeliin kellonaikasäädin on jo olemassa; sille
//    lisätään sään valinta (none/rain/snow) ja syklin nopeus.
```

## 4. Maisemakirjasto / D14B

- Moduuli käyttää D14B:n koordinaatistoa (XYZ, Y-up, maailma ±5) ja
  sen `polygons()`-sopimusta, joten sateen/lumen kasvot voi syöttää
  renderöijälle samalla tavalla kuin D14B:n, D14i:n ja
  `astral-world-surfaces01`-moduulin kasvot.
- Pinnan korkeus: `groundY` on tällä hetkellä yksi vakio (−0.57,
  D14B:n perustaso). Tarkka maastoa seuraava putoaminen vaatii
  sovittimen, joka kysyy `AstralTerrainD14B.sample(x, z)` (katso §3.3).
- D14B:n olemassa olevaa koodia, build-ketjua, `vercel.json`:ia,
  reittejä tai tuotantoa ei muutettu.

## 5. Mitä puuttuu (ei toteutettu tässä kohteessa)

- Selain-/DOM-sovitin (paneeli, taivaan taustan asetus, kehyspäivitys),
  renderöijäkytkentä `02cz-3d.js`:ään ja D14i-integraatio.
- Maastoa seuraava `groundY` hiukkasittain (nyt yksi vakio).
- Sään vaikutus valoon (pilvisyys himmentää aurinkoa) — `lightAt`
  ei ota säätä huomioon.
- Äänitehosteet, salamat, tuulenpuuskat, sään satunnaisvaihtelu.
- Selain- ja mobiilitesti (Galaxy A16) — ei ajettu tässä kohteessa.
- Ei mergeä, ei tuotantoa, ei Vercel-deployta (rajauksen mukaisesti).

## 6. Testit

`node --test games/astral-day-night-weather01.test.mjs` — 17 testiä:
vaiherajat, keskipäivä/keskiyö, kaikkien lähtöjen äärellisyys ja
rajat (koko vuorokauden pyyhkäisy 0.25 h välein), determinismi,
virheelliset syötteet, taivaan avainkehykset ja tummuus, syklin
eteneminen ja keskiyön kietoutuminen, vaihejärjestys vuorokaudessa,
sateen/lumen nopeusero, hiukkasten rajat ja putoaminen, tuulen
vaikutus, `count` 0/2000 ja virheelliset asetukset, `faces()`
kolmioiden kelpoisuus, 60 s pitkä ajo ilman NaN/Infinity-arvoja.
