# ASTRAL-HELSINKI-SENATE-SQUARE01 — Senaatintori-esiasetus maisemakirjastoon

Puhdas, deterministinen XYZ-datakerros: Senaatintori joulutorina, yö pääversiona,
päivä samalla geometrialla eri paletilla. Ei DOM-, WebGL-, localStorage- eikä
verkkoriippuvuutta. Ei ulkoisia malleja, ei tekstuuritiedostoja: vain
perusmuodot (laatikko, sylinteri, kartio, puolipallo, pallo, kolmioprisma)
oikean korkeusverkon päällä. ROADMAP §12: Astralin omat työkalut ensin.

Tiedostot (uudet, eivät muokkaa mitään olemassa olevaa):

- `games/astral-helsinki-senate-square01.mjs` — moduuli
- `games/astral-helsinki-senate-square01.test.mjs` — yksikkötestit (18 kpl)
- `games/astral-helsinki-senate-square01.md` — tämä dokumentti

Lähtökohta: main-haara, head `ba7bb91e694722f9e8a496b7e3259cdf4f7ca4aa`
("docs: Kit tarkistus Python-palvelin ja shakkikaveri INBOXiin", 2026-12-10
20:24 UTC). Huom: `games/`-hakemistoa ei ole mainissa — moduuli luo sen.

## 1. Löydökset ennen koodausta (luettu koodista, main `ba7bb91e`)

### D14B (`board-source/board/liitutaulu/terrain-d14b.js`, main)

- IIFE, julkinen rajapinta `window.AstralTerrainD14B` (frozen): `version:'D14d'`,
  `holeState`, `sample`, `polygons`, `parts`, `edit`, `paintPath`, `setBrush`,
  `undo`, `redo`, `reset`, `render`, `exportData`, `status`.
- Ruudukko N=25, SIZE=10, STEP=10/24; korkeus MIN -0.98, MAX 1.35; Y-up;
  koordinaatit `[x, y, z]`, x,z ∈ [-5, 5].
- `sample(x, z)`: bilineaarinen interpolaatio; `null` alueen ulkopuolella.
- `polygons()`: kasvoja `{ v: [[x,y,z] x3], c: [r,g,b] }` (värit 0..1).
  Maasto 1152 kolmiota. Maan kolmiot on kääritty niin, että oikean käden
  normaali osoittaa alaspäin (-y); ks. §3.
- **Mainin D14B:ssä ei ole** `fantasyPreset`/`landscapeLibrary`/`applyLandscape`
  -toimintoja eikä Taivas/Helvetti-esiasetuksia. Ne esiintyvät vain INBOXin
  tekstissä, eivät koodina mainissa. Esiasetuksen "oma mekanismi" on siis
  tässä työssä sama kuin `astral-world-surfaces01`:ssa — uusi erillinen
  puhdas datamoduuli `games/`-hakemistoon, joka noudattaa D14B:n
  `polygons()`-sopimusta. D14B:n koodia ei muutettu lainkaan.

### Renderöijä (`board-source/board/liitutaulu/02cz-3d.js`)

- `buildGeometry()` kerää `skinPolygons`-taulukon kutsumalla jokaisen
  moduulin `polygons()`-funktiota, mm.
  `window.AstralTerrainD14B?.polygons?.()`. Uuden esiasetuksen liittäminen
  Liitutauluun olisi yksi `skinPolygons.push(...)`-rivi — se on
  renderöijän muutos, eikä kuulu tähän työhön (ks. reitti A §4).
- Kasvo: `{ v, c, a?, unlit? }`. Piirto tekee fan-triangulaation
  `v[0], v[i], v[i+1]`. Vertex-puskuri: 7 floatia per piste.
  **Ei `CULL_FACE`-kutsua** — renderöijä on kaksipuolinen, joten kolmion
  kääre ei vaikuta näkyvyyteen. Päivä/yö-varjostus:
  `window.AstralDayNightD14I?.shade?.(face) || face.c`.
- `shade()` käyttää `Math.abs(diffuse)` — "Double-sided surfaces get
  gentle light regardless of winding" — joten kääre ei vaikuta myöskään
  varjostukseen. `face.unlit` ohittaa varjostuksen (käytössä D14B:n
  varjo- ja taivaankasvoissa); tämä moduuli käyttää sitä emissiivisille
  valoille.

### Päivä/yö (`board-source/board/liitutaulu/daynight-d14i.js`)

- Yksi aurinko/kuu/kello koko Astralille: `lightAt(hour)` laskee
  `sunPower`, `moonPower`, `ambient = .27 + .19*sunPower + .04*moonPower`,
  `color` ja `isNight`. Kello 22: korkeus sin(π·16/12) = -0.866 →
  `sunPower` 0, `moonPower` 0.19, `ambient` 0.28, väri `[0.70, 0.79, 1]`.
  Kello 12: `sunPower` 1, `ambient` 0.46, väri `[1, 1, 1]`.
  Moduulin `LIGHTING`-suositukset on laskettu tästä kaavasta (ks. §2);
  moduuli ei kutsu D14I:tä itse.

## 2. Käyttöesimerkki

```js
import { createSenateSquare } from './astral-helsinki-senate-square01.mjs';

// Oletukset: yöversio, suunnitelman mittakaava (1 yksikkö = 1 m),
// 12 kojua, kuusessa 20 valoa.
const square = createSenateSquare();

// Renderöijälle: pelkät D14B-sopimuksen mukaiset kasvot.
const faces = square.polygons(); // [{ v: [[x,y,z] x3], c: [r,g,b], unlit? }]

// Kyselyt: maan korkeus, vyöhyke, esteet, askelkelpoisuus.
square.heightAt(0, 0);      // 0 (torin taso)
square.heightAt(0, -28);    // 4 (terassi)
square.heightAt(0, -20.5);  // 2.8 (portaat, 0.4 askel)
square.heightAt(0, 40);     // -0.5 (ulkokehys)
square.heightAt(60, 0);     // null (alueen ulkopuolella)
square.zoneAt(0, -20);      // { zone:'stairs', height:2.4, walk:'stairs', obstacle:null }
square.obstacleAt(2, -3.25); // { id:'stall:north-3', kind:'aabb', ... }
square.isBlocked(2, -3.25); // true
square.stepBlocked(0, -13, 0, -14.5); // false (yksi 0.4 askel on kiivettävissä)
square.stepBlocked(16, -28, 14, -28); // true (terassin 4 m reuna)
square.describe(); // { schema, variant, scale, faces: 3464, parts: 148, kinds, ... }

// Päiväversio: sama geometria, eri paletti.
const day = createSenateSquare({ variant: 'day' });

// Sovitus Chasen (±10) tai D14B:n (±5) maailmaan on kutsujan päätös:
// const chase = createSenateSquare({ scale: 2 / 9 }); // 90 -> 20 leveä
// const d14b = createSenateSquare({ scale: 1 / 9 });  // 90 -> 10 leveä
// Alle 12 kojua tai ilman kuusen valoja:
// createSenateSquare({ stalls: 8 }); createSenateSquare({ treeLights: 0 });
```

Luokat pidetään erillään: `walk` ∈ `walkable | stairs | blocked`.
Korkeushyppy > 0.5 (yksi porras + marginaali) estää askelen
`stepBlocked()`:ssa; terassin/kirkkotason 4 m reunat eivät ole kiivettäviä.
Pelin elämä, vahinko ja hahmofysiikka eivät kuulu tähän moduuliin.

## 3. D14B-yhteensopivuus (polygons()-sopimus)

- `square.polygons()` palauttaa täsmälleen D14B:n kasvomuodon: `{v, c}`
  ja `unlit` vain emissiivisillä kasvoilla. Metatieto (`kind`, `part`,
  `material`) poistetaan tässä — täysi metadata on `square.faces()`:ssa.
- Koordinaatisto on sama: Astral XYZ, Y-up. Värit ovat lineaarisia 0..1
  RGB-arvoja, kuten D14B:ssä.
- Kääre: maakasvot noudattavat D14B:n `land()`-kuviota täsmälleen
  (kolmiot `(a,b,c),(b,d,c)`, oikean käden normaali -y). Kiinteät
  perusmuodot käyttävät ulospäin osoittavia normaaleja (oikean käden
  sääntö); testit tarkistavat molemmat suunnat numeerisesti.
- Yhdistäminen D14B:n kanssa ilman D14B:n muuttamista:
  `[...AstralTerrainD14B.polygons(), ...square.polygons()]`.
  Huom: yhdistäminen on vasta ehdotus (§4); tässä työssä sitä ei tehty.
- **Mittakaavaero on avoin integraatiopäätös, ei piilotettu:**
  esiasetus on suunnitelman mittakaavassa (jalanjälki x [-45, 45],
  z [-48, 30], kirkko 27.5 korkea), D14B:n maailma on ±5 ja Chasen ±10.
  Moduuli tarjoaa `scale`-option (oletus 1) ja dokumentoi muuntimet
  yllä (§2); skaalaamatonta latausta D14B:hen tai Chaseen ei tehdä.
- Korkeusverkko on analyyttinen (`heightAt` laskee tarkan arvon joka
  pisteessä), ei ruudukko: tasainen tori ei tarvitse 1 yksikön ruudukkoa
  (se olisi 10 800 turhaa kolmiota), ja portaat ovat 10 askelmaa oikeaa
  geometriaa (askelma + nousu). `polygons()`-maaverkko (80 kolmiota:
  tasot, askelmat, reunat, ulkokehys) vastaa `heightAt`:ia täsmälleen.
  Tiheän ruudukon sijaan valittu minimiverkko on toteutuspäätös,
  kirjattu tässä — suunnitelman ruudukkovaatimus (§3) täyttyy
  `heightAt`:n tarkkuudella, ei kolmiotiheydellä.

## 4. Toteutusreitit Astralin sisällä (vain Astralin omat työkalut, ROADMAP §12)

### (a) Liitutaulun maisemakirjastoon / renderöijään

- **Reitti A1 (suositeltu, pienin):** yksi `skinPolygons.push(...)`-rivi
  `02cz-3d.js`:n `buildGeometry()`:hin, muodossa
  `...(window.AstralSenateSquare01?.polygons?.()||[])`, sekä pieni
  lataaja, joka luo instanssin kerran (`createSenateSquare()`).
  D14B:tä ei muuteta. Vaatii renderöijän kosketuksen — erillinen päätös,
  ei tässä työssä.
- **Reitti A2:** esiasetus D14B:n `model`-rakenteeseen (`heights` /
  `features`). Ei suositella: ruudukko on 25×25 ja ±5, korkeusraja
  [-0.98, 1.35] — 90×60 tori ja 4 m portaat eivät mahdu siihen, ja
  pystysuorat rakennukset eivät mahdu korkeusverkkoon lainkaan.

### (b) Chase-pelin renderöijään

- Chase (`board-source/board/pupupeli/game.js`, integraatiohaara) käyttää
  omaa WebGL-renderöijäänsä, ei `02cz-3d.js`:ää. Reitti: `boot()`:ssa
  dynaaminen import try/catchilla (kuten muut jaetut moduulit),
  `square.polygons()`:n kasvot Chasen kolmiolistoon.
- **Avoin muunnos:** Chasen maailma on ±10 m. Suunnitelman mittakaavassa
  tori on 90 leveä — skaala 2/9 sovittaa sen Chasen leveyteen, mutta
  silloin pupu (koko 1) on suhteessa isompi kuin suunnitelmassa
  (kirkko 5.3 leveä vs. pupu 1). Vaihtoehto: Chase lataa esiasetuksen
  omassa mittakaavassaan ja maailman raja laajenee — isompi päätös.
  **Pysähdy tähän päätökseen — älä arvaa.**
- Chasen `terrainHeight` on D14B-näyte muunnettuna
  (`sample(x/2, z/2) + 1`). Jos Chase käyttää esiasetuksen `heightAt`:ia,
  muunnos on tehtävä samassa kohdassa — älä sekoita kahta
  korkeuslähdettä.
- Emissiiviset valot (`unlit`) ja läpinäkyvyys: Chasen shaderit eivät
  välttämättä tue `unlit`-käsittelyä; tarkista ennen liittämistä.
  Tässä moduulissa ei ole läpinäkyviä kasvoja (`a` ei käytössä).

### (c) Karttaan / apuikkunaan

- Hybrid-companion piirtää kartan `terrainHeight`:sta 2D-canvakselle.
  Reitti: kartan `draw()`-funktioon toinen kerros samasta
  `createSenateSquare()`-instanssista — tori, portaat, kirkko, kojut
  (esteinä), kuusi ja patsas — käyttäen samaa `worldToMap`-muunnosta
  kuin maasto. Ei uutta ikkunaa, ei uutta hostia.
- Napautuksen luokittelu: `obstacleAt()` kertoo, osuiko napautus koju
  un, kirkkoon vai vapaaseen toriin; esteeseen ei saa asettaa kohdetta.
- **Avoin:** kartta vaatii mittakaavamuunnoksen (§2) samoin kuin 3D.

### (d) Törmäyksiin / kulkemiseen

- Kyselypiste on `obstacleAt(x, z)` / `stepBlocked(x0, z0, x1, z1)` pelin
  `step()`-silmukassa, samasta instanssista kuin renderöinti ja kartta —
  yksi geometria, kolme näkymää (3D, kartta, fysiikka).
- Esteet: 33 kpl — kirkon runko + siivet (AABB), 6 pylvästä (ympyrä),
  12 kojua (AABB), kuusen runko, patsaan jalusta, 6 lyhtypylvästä,
  4 paljaan puun runkoa (ympyrät). Valonauhat torin yllä eivät ole
  esteitä (y 4.5, pään yläpuolella).
- **Avoin:** nykyinen liike tarkistaa vain maailman reunan (±10) ja
  `caveInside()`-luolan. Esteiden ja askelrajan tarkistus vaatii uuden
  tarkistuskohdan `step()`:iin — se on pelikoodin muutos, ei tämän
  moduulin asia. Portaiden kiipeäminen vaatii lisäksi, että hahmon
  maankorkeus tulee `heightAt`:sta (tai sen skaalatusta versiosta).

## 5. Tehdyt oletukset — Mikan 8 päätöskohtaa (ei vastauksia, ei väitetä päätöksiksi)

Suunnitelman §10 kohdat olivat avoimia. Toteutus käyttää suunnitelman
suosituksia / ensimmäisiä vaihtoehtoja; jokainen on oletus, jonka Mika
voi muuttaa:

1. **Yö vai päivä ensin?** Yö (suunnitelman suositus). Päivä on mukana
   samalla geometrialla (`variant: 'day'`), eri paletti (§7.2).
2. **Mitkä kuvat mukaan?** Pääreferenssit kuvat 2 ja 9; tukena 3, 5, 7,
   8. Kuva 4 (Uspenski) ei mukana — erillinen esiasetusaihe myöhemmin.
3. **Kuusen valot:** 20 pientä palloa (suunnitelman ensimmäinen
   vaihtoehto), deterministinen kultaisen kulman spiraali kartioiden
   pinnoilla. `treeLights: 0` jättää ne pois.
4. **Kojujen määrä:** 12 (suunnitelman mukainen), kaksi riviä × 6,
   käytävä 4 leveä. `stalls: 8` pudottaa ulomman parin.
5. **Patsas:** yksinkertaistettu patsas jalustalla (jalusta + pylväs +
   2 laatikon hahmo, yhteensä 4 osaa). Väri #9A958C on oletus —
   suunnitelma ei anna patsaalle väriä.
6. **Kameran rajaus:** pupun kamera (etäisyys 10) riittää pelattavuuteen
   lähikuvassa; kirkko on kaukomaamerkki. Erillistä maisemakameraa /
   zoomausta ei rakennettu — se on pelikoodin päätös, ei esiasetuksen.
7. **Esiasetuksen laajuus:** vain Senaatintori. Kuvan 7 katua ei otettu
   mukaan; eteläreunana on 6 yksikön katu (z 30–36) ja ulkokehys.
8. **Ajoitus / avoimet kysymykset:** toteutettu nyt Mikan hyväksynnällä
   2026-12-10, vaikka §6:n kysymykset eivät olleet selvillä. Kysymysten
   tila koodin lukemisen jälkeen (§6 alla) on kirjattu rehellisesti;
   arvaamisen sijaan avoimet kohdat on jätetty auki.

Muut toteutuksessa tehdyt oletukset / poikkeamat suunnitelmasta:

- **Kokonaisjalanjälki 90×60** on luettu koko torin mitaksi (x [-45,45],
  z [-48,30]); tasainen osa on siksi 90×44, kun portaat (10 syvä) ja
  terassi (8 syvä) lasketaan mukaan. Suunnitelman taulukko (§3) listaa
  alueet erikseen ilman kokonaissummaa, joten tämä on tulkinta.
- **Kirkon runko (16 syvä) ei mahdu 8 syvälle terassille.** Runko
  seisoo terassin takana olevalla pohjoistasolla (x [-22,22],
  z [-48,-32], y +4); terassi on vain sen etutasanne. Tämä on
  poikkeama suunnitelman mitoista, kirjattu tässä.
- **Kapiteelit jätetty pois** (6 lisäosaa) suunnitelman §4.2
  varavaihtoehdon mukaan, jotta kirkko on tasan ~38 osaa (38).
- **Reunarakennukset (keltaiset) eivät ole mukana** geometriana;
  suunnitelman §5.3 ei listaa niitä osina, vain §7.1 paletissa.
  Tori rajautuu etelässä katuun ja ulkokehykseen.
- **Patsaan hahmo** on 2 laatikkoa (vartalo + pää), ei tunnistettava
  henkilö — suunnitelman §5.3 mukainen yksinkertaistus.
- **Valonauhat** ovat suoria ohuita laatikoita lyhtyrivien välillä
  (y 4.5), eivät roikkuvia köysiä; z = 12 ohitettu, jotta nauha ei
  leikkaa patsasta.
- **Osamäärä 148** (kirkko 38 + kojut 48 + kuusi 25 + patsas 4 +
  lyhdyt 12 + paljaat puut 16 + valonauhat 5). Hieman suunnitelman
  arvion (120–150) ylärajalla; kolmioita 3464. Maan verkko (80
  kolmiota) ei ole mukana osaluvussa.

## 6. Kirjastokytkentäkysymykset (§6) — tila koodin lukemisen jälkeen

1. **Esiasetuksen tiedostomuoto / rakenne?** — *Selvitetty osin:*
   mainissa ei ole esiasetusmuotoa lainkaan. Tämä moduuli määrittelee
   muodon itse (`createSenateSquare`, `polygons()`-sopimus), samalla
   tavalla kuin `astral-world-surfaces01`.
2. **Miten Chase lataa esiasetuksen?** — *Avoin.* Latausmekanismia ei
   ole; reitti (b) §4 vaatii päätöksen (skaala, korkeusmuunnos).
3. **Tukeeko korkeusverkko jyrkkiä portaita?** — *Selvitetty
   moduulin tasolla:* portaat ovat oikeaa geometriaa sekä
   `heightAt`:ssa että `polygons()`:ssa (askelma + nousu, 0.4/askel).
   D14B:n ruudukkoon (25×25, ±5) niitä ei ole sovitettu — ks. §3.
4. **Pystysuorien esteiden törmäys?** — *Selvitetty moduulin
   tasolla:* 33 esteen lista (`obstacles()`, `obstacleAt()`,
   `stepBlocked()`). Pelisilmukan kytkentä on auki (§4d).
5. **Maisemaobjektien osa-/polygoniraja?** — *Avoin.* Rajaa ei löytynyt
   koodista. Nyt tiedossa: 148 osaa, 3464 kolmiota (vertailu: D14B:n
   maasto 1152, pupu ~5000 polygonia suunnitelman mukaan).
6. **Yövalaistus / emissiiviset valot / valonlähteiden määrä?** —
   *Selvitetty osin:* D14I on olemassa (yksi aurinko/kuu, `setHour`);
   emissiivisyys on `unlit`-lippu + kirkas väri. Todellinen hehku
   (glow) vaatisi shader-tuen — erillinen tehtävä, kuten
   `astral-world-surfaces01`:n laavalla. Valonlähteiden määrälle ei
   löytynyt rajaa; tässä moduulissa ei ole dynaamisia valoja.
7. **Tuleeko kartta samasta geometriasta automaattisesti?** —
   *Avoin.* Ei; kartta vaatii oman kerroksensa samasta instanssista
   (§4c). Moduuli antaa siihen `heightAt`/`obstacleAt`-kyselyt.

## 7. Testitulokset

- `node --check astral-helsinki-senate-square01.mjs` — läpi.
- `node --check astral-helsinki-senate-square01.test.mjs` — läpi.
- `node --test astral-helsinki-senate-square01.test.mjs` — **18/18 PASS**
  (oletusarvot, determinismi, osamäärät, kolmioiden kelvollisuus,
  D14B-sopimus, maan kääre, ulospäin osoittavat normaalit, `heightAt`,
  `zoneAt`, esteet, `stepBlocked`, kirkon geometria, kuusen valot,
  päiväversio, skaala, optiot, virheelliset syötteet, `describe()`).
- Yksi korjaus testiajon aikana: kultaisen huipun pallo ylitti
  ilmoitetun ylärajan 27.5 (pallon keskipiste 27.4 + säde 0.3 = 27.7);
  keskipiste siirretty 27.2:een, yläraja nyt tasan 27.5.
- Yksi korjaus ennen testiajoa: pohjoiset maakaistat portaiden /
  terassin sivuilla palauttivat virheellisesti -0.5 (`heightAt`),
  koska erillinen "pohjoinen maa" -tarkistus puuttui; korjattu.
- **Ei tehty:** selaintesti, fyysinen mobiilitesti (Galaxy A16),
  D14B/Chase-yhdistämisen ajo, build-ajo, renderöinti Liitutaulussa —
  niitä ei ole merkitty tehdyiksi.

## 8. Git-tila

- Pohja: main `ba7bb91e694722f9e8a496b7e3259cdf4f7ca4aa`.
- Haara, push ja draft PR: katso raportti (tämän dokumentin mukana
  toimitettu tilanne). Mitään olemassa olevaa tiedostoa ei muutettu.
  Tuotantoon, Verceliin, reitteihin tai build-ketjuun ei koskettu.
  INBOXiin ei kirjoitettu.
