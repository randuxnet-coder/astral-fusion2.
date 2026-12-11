# ASTRAL – Fotorealistinen lohikäärme: rasitustesti, VAIHE 2 — RAPORTTI

Päivä: 2026-12-11. Haara (tavoite): `test/dragon-photoreal-stress01`.
Pohja: main `8f8fd4bac45ad3cf85eb81b8b6eaf9ca0e0e044a`
("ci: verify production builds on main", 2026-12-11T00:56:18Z, varmennettu
GitHub API:lla). Ei mergeä, ei tuotantojulkaisua, ei INBOX-kirjoitusta.
Alkuperäiset lohikäärmemallit koskemattomia. Testimallit generoitu
proseduraalisesti Astralin omilla työkaluilla — ulkoisia GLB/3MF-malleja
ei ladattu eikä tuotu (P0-TOOL).

## 0. Tärkeä rajaus: vm-ajo tehtiin erillisellä luvalla 2026-12-11

Vaiheen 2 työ jakaantui kahteen osaan:

- **Tehty ja ajettu ensin:** staattinen varmennus (tiedostojen luku),
  staattinen testi 15/15 PASS, puskurimittaus (puhdas JS), 3MF-fixturejen
  generointi + rakennevarmennus, harnessin ja testien kirjoitus + syntaksitarkistus.
- **Vm-ajo tehty 2026-12-11 ~06:10–06:15 EET Mikan erillisellä luvalla**
  ("Saa ajaa vm-testit", 2026-12-11 ~06:07 EET): `stress-harness.mjs`
  (M0–M13) + `node --test dragon-stress.test.mjs` (14/14 PASS).
  Lähdekoodi haettiin GitHubista kiinnitetyssä commitissa
  `8f8fd4bac45a` (SHA256-varmennettu §1:n taulukkoa vasten) ja ajettiin
  Node-vm-hiekkalaatikossa. Selainmittauksia ei tehty tässä ajossa.
  **Mitään vm-ajoa ei ole merkitty onnistuneeksi ilman suoritusta.**

Tämän vuoksi alla oleva PASS/FAIL-taulukko erottaa:
`AJETTU` = mitattu tässä sessiossa; `STAATTINEN` = varmennettu koodista
lukemalla; `NOT TESTED` = ei mitattu.

## 1. Varmennetut lähdetiedostot (main HEAD, git blob SHA-1)

Paikallisen kopion ja mainin vertailu (GitHub trees API, rekursiivinen):
401 yhteistä `.js`/`.mjs`-tiedostoa ovat tavuidenttisiä (0 eroa).
Vain paikallisia: 2 (day-night-weather-haaran tiedostot). Vain mainissa: 15
(Seikka-pelin tiedostot) — kaikki 15 haettu ja tarkistettu erikseen:
ei PBR/GLB-osumia. Kaikki alla luetut avaintiedostot täsmäävät mainiin.

| Tiedosto | SHA256 |
|---|---|
| `board-source/board/liitutaulu/02cz-3d.js` | `1ecffdbd74131b0178a43c14f01d75d1df648c574ffc703caeef448c308f68dd` |
| `board-source/board/liitutaulu/xyz-skin.js` | `103f29c47e787e98030132efe4a00d5560ac8adb0e26c190dfa620bebd31d9d7` |
| `board-source/board/liitutaulu/dragon-d01.js` | `6592a3189a954f787d4186d50fccd8497c1221d0551338e1893367c648d4d5c9` |
| `board-source/board/liitutaulu/dragon-joints.js` | `b67ce9ffa28363704975f3ac8dfd0b6ce9a159ca270789007515f29570874e2c` |
| `board-source/board/liitutaulu/dragon-flight.js` | `74eff96d1a968260606ef79aa558ceb4bac81a704cb6e8726eacccbbcc744b02` |
| `board-source/board/liitutaulu/three-mf-d12.js` | `bb90fb23cadc0bd31a79fdddb8f0526f6be8902cd148a3df985f80a7c8025f8a` |
| `board-source/board/liitutaulu/k04m-image.js` | `f67573147e86f26a7ce236871a9cf0ca71362283cc7374c71c6b015d5948e5da` |
| `board-source/board/liitutaulu/k04l-fur.js` | `a28a4da674202fdd6de52d8f846a75ed34a4f9577fee555d1eb78c5819d670d0` |
| `board-source/board/liitutaulu/animator-d05a.js` | `d6484f65ca636bd39973cae73cbb290102a88a7da947afaae316d534b7928ba6` |

## 2. Staattinen testi — AJETTU 15/15 PASS

`node --test experiments/DRAGON-STRESS01/dragon-stress-static.test.mjs`
(ASTRAL_ROOT=paikallinen kopio; kaikki avaintiedostot täsmäävät mainiin,
ks. §1). Kesto 214 ms.

| # | Väite | Tulos |
|---|---|---|
| S1 | `AstralSkin.fit`: polygon `a.length>512`, yleinen `i.length>3200`, lajit `["glass","solid"]` | PASS |
| S2 | Pääshaderi: vain `a_pos` + `a_col`, `gl_FragColor=v_col;`; ei `drawElements`/frustum/`CULL_FACE`; `gl.drawArrays(gl.TRIANGLES,0,count)`; `new Float32Array(data)` | PASS |
| S3 | Taulun katto 2048 koodissa (`strokes.length>=2048`, `strokes.length + parts.length > 2048`) | PASS |
| S4 | PBR-kenttiä ei ole missään (koko puu, 416 tiedostoa): `roughness\|metalness\|normalMap\|displacementMap\|specular\|envMap` = 0 osumaa | PASS |
| S5 | GLB/glTF-käsittelijää ei ole missään: `gltf\|\.glb\|GLTFLoader` = 0 osumaa | PASS |
| S6 | Painotettua skinningiä ei ole: `weight`/`skinn` 0 osumaa; `bindings()` on paikallinen `{joints, owners}`-apuri, ei painoja | PASS |
| S7 | 3MF-rajat koodissa: 5 Mt / 35 Mt / 40 000 per osa / 70 000 pistettä / 45 000 yht. / 40 osaa / 64 ZIP-osaa / ZIP64-hylkäys | PASS |
| S8 | Nivelrajoitukset: spine 30°, jaw 40°, oletus 65° | PASS |
| S9 | Lentorata kiinteä 9,5 s spline (9 avainta, viimeinen `[9.5,-.50,.26,1.22]`) | PASS |
| S10 | K04M-drape: 24×14 UV-ruudukko, oma `a_uv`-shaderi, vaatii 23 viivaa / 561 reunaa | PASS |
| S11 | Turkin LOD: max 6000 säiettä, near stride 1 / far stride 3 | PASS |
| S12 | Tallennusrajat 7 Mt / 12 Mt | PASS |
| S13 | Klipit koodissa: fly/cityflight/walk/run/hop/jump/bow | PASS |
| S14 | `test:build` viittaa puuttuvaan `tests/build01-runner.mjs`:ään | PASS |
| S15 | b13c5-tessellaatio kiinteä: rengas 40, sylinteri/kartio 24 segmenttiä | PASS |

Korjaus matkalla: S1:n ja S10:n alkuperäiset regexit olivat väärin
(`kind:"solid"` / `!===561`); korjattu vastaamaan todellista koodia
(`["glass","solid"].includes(i.kind)` / `!==561`) — testit valehtelivat
ensin itsestään, eivät koodista.

## 3. Puskurimittaus — AJETTU (puhdas JS, ei repo-koodia)

`node experiments/DRAGON-STRESS01/measure-buffer.mjs`.
Renderöijän malli: yksi indeksoimaton `Float32Array`, 7 floatia/kärki,
3 kärkeä/kolmio, rakennetaan ensin tavallisena JS-taulukkona.

| Kolmioita | Puskuri | Varaus+täyttö | JS-taulukko (build) | Muunnos `Float32Array(data)` |
|---|---|---|---|---|
| 5 454 (lohikäärme) | 447 KiB | 0,3 ms | 3,1 ms | 4,6 ms |
| 45 000 (3MF-katto) | 3,6 MiB | 8,6 ms | 68,1 ms | 29 ms |
| 100 000 | 8,0 MiB | 12,7 ms | 159,2 ms | 23,9 ms |
| 1 000 000 | 80,1 MiB | 118,9 ms | 308,3 ms | 423,9 ms |
| 5 000 000 | 400,5 MiB | 522,8 ms | ohitettu (>1M: JS-taulukko >840 Mt) | — |
| 20 000 000 | 1,56 GiB | **7 098 ms** | ohitettu | — |

- 20M kolmiota = 420M floatia = 1,56 GiB **yhdessä** puskurissa; pelkkä
  varaus+täyttö vei 7,1 s tällä koneella. JS-taulukkovaihe (kuten
  `buildGeometry` tekee) olisi vienyt gigatavuja lisää, joten sitä ei
  ajettu yli 1M kolmion.
- Tallennus: JSON-koko lohikäärmeen mittakaavassa (oma generaattori,
  71 osaa × 44 pistettä) = 153 KiB, ~50 tavua/piste. 1M kolmion
  tallennus JSON:na olisi ~50 Mt pistettä kohden laskettuna — selvästi
  yli 7 Mt / 12 Mt tallennusrajojen (S12).

## 4. 3MF-fixturet — AJETTU (generointi + rakennevarmennus)

`python3 fixtures/generate-3mf-fixtures.py` (10 fixtureä, ZIP_STORED).
Rakenne varmennettu Pythonilla: jokaisessa tasan yksi merkintä
`3D/3dmodel.model`, pakkaamaton, objektit/kolmiot/pisteet täsmäävät.

| Fixture | Osia | Pisteitä | Kolmioita | Koko | Tarkoitus |
|---|---|---|---|---|---|
| `tri-1000.3mf` | 1 | 546 | 1 000 | 73 Kt | alle rajan |
| `tri-10000.3mf` | 1 | 5 151 | 10 000 | 743 Kt | alle rajan |
| `tri-40000.3mf` | 1 | 20 286 | 40 000 | 3,0 Mt | per-objekti max |
| `tri-45000.3mf` | 2 | 22 932 | 45 000 | 3,4 Mt | kokonaisraja tasan |
| `tri-45001.3mf` | 2 | 22 933 | 45 001 | 3,4 Mt | yksi yli rajan |
| `tri-100000.3mf` | 3 | 50 773 | 100 000 | 7,5 Mt | yli rajan + yli 5 Mt (kokoraja laukeaa ensin) |
| `parts-40.3mf` | 40 | 120 | 40 | 15 Kt | osaraja tasan |
| `parts-41.3mf` | 41 | 123 | 41 | 15 Kt | yksi osa yli rajan |
| `verts-70001.3mf` | 1 | 70 001 | 1 | 3,8 Mt | yksi piste yli rajan |
| `tris-per-object-40001.3mf` | 1 | 20 287 | 40 001 | 3,0 Mt | yksi kolmio yli per-objekti-rajan |

## 5. PASS/FAIL-taulukko (suunnitelman §4 mukaisesti)

| # | Testikohta | Tulos | Peruste / huomio |
|---|---|---|---|
| 2.1 | Testimalli erillisenä, alkuperäiset koskemattomina | **PASS** | Uudet tiedostot vain `experiments/DRAGON-STRESS01/`; alkuperäisiin ei koskettu (0 eroa mainiin) |
| 2.2 | High-poly 5–20M kolmiota | **FAIL** | Rajat 2–3 kertaluokkaa alla: 3MF ≤45 000, `fit` ≤3 200 p./osa (pinta vain ≤512), taulu ≤2 048 objektia, kiinteä tessellaatio; 20M kolmiota = 1,56 GiB puskuri + 7,1 s varaus (§3). Odotettu FAIL on tulos |
| 2.3 | Suomut / iho / sarvet / kynnet / siipirakenne | **PARTIAL** | Karkea anatomia primitiiveistä KYLLÄ (nykyinen lohikäärme on todiste); fotorealistinen pintadetalji EI (litteä väri, ei suomugeometriaa). M4 AJETTU: suomu = kartio-primitiivi 26 p. / 48 kolmiota; max 1 977 suomua = 94 896 kolmiota (vie 1 977/2 048 objektipaikkaa) |
| 2.4 | Materiaalit: UV, PBR, normaalikartat, karheus, metallisuus, displacement | **FAIL** | S4 (0 osumaa koko puussa) + shaderi S2 + M6 AJETTU: `polygons()` palauttaa vain `{v, c}`; PBR-kenttien asetus ei muuta tulostetta. Ainoa tekstuuripolku K04M-drape (24×14, vaatii turkkiluonnoksen + kuvan + WebGL:n) — renderöinti NOT TESTED Nodessa (M7) |
| 2.5 | Luuranko + painotettu ihon deformaatio | **PARTIAL** | Luuranko KYLLÄ (M9 AJETTU: 32 niveltä, kaikki leikkautuvat rajoilleen); painotus EI (M8 AJETTU: jäykkä kierto todistettu — parittaisten etäisyyksien max-virhe 3,1e-16; kalvo seuraa luuta kovalla liitoksella; osien avaimissa ei `weight`/`skinn`-kenttiä) |
| 2.6 | Nivelten liike (siivet, hartiat, kaula, leuka, raajat, häntä) | **PARTIAL** | M9 AJETTU: 32 niveltä, kaikki leikkautuvat rajoilleen (spine 30°, jaw 40°, muut 65°). Ajo selaimessa NOT TESTED |
| 2.7 | Animaatiot: lepo, kävely, lento, siipien isku, laskeutuminen, leuan liike | **PARTIAL** | Klipit koodissa (S13); lentorata on kiinteä 9,5 s spline (S9), ei vapaa lento. M10 AJETTU nivel-tasolla: fly-klipin 7/7 niveltä liikkuu samoilla kulmilla; oikea `applyDragonPose` on taulun sulkeumassa — sen ajo vaatii taulun kontekstin |
| 2.8 | Vapaa kamera, valinta, nivelten ohjaus, peruutus, tallennus | **PARTIAL** | Kaikki on koodissa (kamera D08e, `AB.pick` 2D-poiminta 20/28 px, Ctrl+Z, tallennus 7/12 Mt); ajo selaimessa NOT TESTED |
| 2.9 | GLB-tuonti / -vienti | **FAIL** | S5 (0 osumaa) + M11 AJETTU: käsittelijää ei ole; `importFile(.glb)` → `{ok:false, error:'Valitse .3mf-tiedosto'}` |
| 2.10 | 3MF-tuonti rajoineen | **PASS** | M5 AJETTU: 45 000 kolmiota ok (2 osaa), 45 001 → `3MF:n kokonaiskolmiomäärä ylittää esikatselurajan`, 41 osaa → `3MF-osia on liikaa`, 70 001 pistettä ja 40 001 kolmiota/osassa → `3MF-verkon koko tai kolmiot virheellisiä`; 100 000 kolmion fixture (7,5 Mt) hylätään ensin 5 Mt:n kokorajalla. Turvatarkistukset (M5 safety): tyhjä, ylisuuri, 36 Mt:n purkuväite, ZIP64 ja osamäärät 0/65 hylätään kukin omalla virheellään |
| 3.1 | High-poly-käsittely (tuonti + avaus) | **PARTIAL** | 45 000 kolmioon asti (M5 AJETTU Nodessa); selainmittaus NOT TESTED |
| 3.2 | Optimointi / retopologia | **FAIL** | Työkalua ei ole koodissa (ei desimointia, ei verkko-LOD:ia; ainoa LOD on turkin near/far, S11) |
| 3.3 | High/medium/low-LOD | **FAIL** | Vain turkin near/far (S11); verkko-LOD:ia ei ole |
| 3.4 | Animaatio + materiaalit eri tarkkuuksilla | **NOT TESTED** | Vaatii selaimen + 45 000 kolmion 3MF-mallin (fixture valmis); FPS-mittaus perf-harnessilla |
| 3.5 | Latausaika, muisti, FPS työpöydällä | **NOT TESTED** | Mittaus rakennettu (`perf-harness.mjs/.html`); ajo selaimessa odottaa parentia |
| 3.6 | Sama Galaxy A16:lla | **NOT TESTED** | Sama kuin 3.5, puhelimessa |

## 6. Harnessin mitatut tulokset (vm-ajo 2026-12-11 ~06:10–06:15 EET)

`stress-harness.mjs` (M0–M13) ajoi oikeaa koodia vm:ssä (Node v24.22.1).
`node --test dragon-stress.test.mjs`: **14/14 PASS**. Yhteenveto:
**PASS 12, PARTIAL 1 (M10), NOT TESTED 1 (M7), FAIL 0.**
Koneellinen tulos: `experiments/DRAGON-STRESS01/vm-run-2026-12-11.json`.

| # | Mittaus | Tulos (ajettu) |
|---|---|---|
| M0 | Moduulit vm:ään | PASS — skin, b13c5, dragon, joints, flight, 3MF, k04m latautuivat 8 ms:ssa (seinäkello 10 ms) |
| M1 | Baseline | PASS — 71 osaa / 3 128 pistettä / 4 422 reunaa / 5 454 kolmiota; max 121 p./osa; 70/71 osaa skinnattuja; build 135,7 ms, polygons 27,2 ms |
| M2 | `AstralSkin.fit` | PASS — 3→faces/1, 100→faces/98, 512→faces/510, 513→tube/0, 1 000→tube/0, 3 200→tube/0, 3 201→null; kupera runko (100 p.)→faces/196; tetra→faces/4 |
| M3 | Tessellaatio | PASS — pallo 120 p. / 224 kolmiota, sylinteri 50/94, kartio 26/48, kuutio 8/12, taso 4/2; max 224 kolmiota/objekti → 458 752 kolmiota 2 048 objektilla (< 1M); 1M kolmiota vaatisi ~4 465 palloa |
| M4 | Suomut | PASS — suomu (kartio) 26 p. / 48 kolmiota; 1 977 vapaata objektipaikkaa → max 1 977 suomua = 94 896 kolmiota |
| M5 | 3MF-rajat | PASS — ks. §5 rivi 2.10 |
| M6 | PBR/UV | PASS — `polygons()` ennen/jälkeen identtinen; tulosteen avaimet vain `v`, `c` |
| M7 | K04M-drape | NOT TESTED — moduuli latautuu, mutta renderöinti vaatii WebGL:n + kuvan + turkkiluonnoksen; selaimessa testattava erikseen |
| M8 | Skinning | PASS — jäykkä kierto (parittaisten etäisyyksien max-virhe 3,1e-16), 16 osaa liikkui neck1+30°:lla, tail1 ei liikkunut, kalvo seuraa luuta (4 pistettä), leikkaukset spine 30 / jaw 40 / neck1 ±65, ei painoavaimia |
| M9 | Nivelet | PASS — 32 niveltä, kaikki leikkautuvat rajoilleen (plus = raja, miinus = −raja) |
| M10 | Klipit | PARTIAL — fly-klipin 7/7 niveltä liikkuu (humerusL/R, forearmL/R, tail1, tail2, neck1); oikea `applyDragonPose` on taulun sulkeumassa, ei ajettu |
| M11 | GLB | PASS — käsittelijää ei ole; `importFile(.glb)` → `{ok:false, error:'Valitse .3mf-tiedosto'}` |
| M12 | Taulun katto | PASS — 2 048 objektia; lohikäärmeen jälkeen 1 977 vapaata paikkaa |
| M13 | polygons-aika | PASS — 10 kierrosta × 5 454 kolmiota = 236,2 ms yhteensä, 23,6 ms/kierros (Node); selaimen FPS/muisti NOT TESTED tässä ajossa |

## 7. Uudet havainnot (Discoveryyn nähden)

1. **3MF-tuonnin per-objekti-rajat ovat tiukemmat kuin kokonaisraja:**
   ≤40 000 kolmiota ja ≤70 000 pistettä **objektia kohden** — yksi 45 000
   kolmion objekti hylätään, vaikka kokonaisraja on 45 000.
2. **`fit` 513–3200 pisteelle ei tuota pintaa:** se palauttaa
   tube-asettelun ilman `faces`-listaa. Pinta syntyy vain ≤512 pisteellä.
   Discovery sanoi "yleinen polku ≤3 200" — tarkennus: 3 200 on
   null-raja, ei pintaraja.
3. **`vendor/fflate` puuttuu lähdepuusta, mutta build tuo sen:**
   `editor-patch.mjs` (MENU-CORE01W1) kopioi `node_modules/fflate/`-hakemistosta
   `vendor/fflate-0.8.3.umd.js`:n rakennettuun sivustoon ja testaa
   round-tripin. Päästä-päähän-3MF-tuonti toimii siis vain rakennetulla
   sivustolla.
4. **Viivan piirrossa on 16 000 segmentin katto** (`buildGeometry`:
   `if(added++>=16000)break;`) — lisäkatto tiheille viivageometrioille.
5. **Discovery-korjaus:** `weight|bind|skinn`-haku antaa `bindings()`-
   apufunktion nimen osumaksi sanalle `bind`; oikea väite on: ei
   `weight`/`skinn`-osumia eikä `bindPose`-painoja. (S6 korjattu.)
6. **Vm-ajon korjaukset harnessissa (testikoodia, ei repositorion koodia):**
   alkuperäinen harness ei ajanut lainkaan — kolme vikaa löytyi ja korjattiin
   ajon yhteydessä (2026-12-11 ~06:10–06:15 EET):
   (a) `b13c5Compute`-poiminta pudotti funktion parametrilistan, jolloin
   generoitu koodi oli syntaksivirheellinen (`function b13c5Compute{...}`);
   nyt parametrilista poimitaan mukaan.
   (b) Cross-realm `Uint8Array`: repositorion koodi tarkistaa
   `bytes instanceof Uint8Array` vm-alueen konstruktorilla, joten ulkopuolelta
   annetut tavut hylättiin virheellä "3MF-tiedoston koko ei kelpaa" sisällöstä
   riippumatta (kaikki M5-tapaukset kaatuivat ensin tähän); nyt tavut
   rakennetaan vm-alueella (`vmBytes`) ja fflate-shim muuntaa takaisin
   ulkopuolen tyypiksi.
   (c) Oletusjuuri oli yhden tason liian ylhäällä (kolme tasoa tiedostosta
   ylös = repositorion juuren vanhempi); korjattu kahteen tasoon, jotta
   `node --test experiments/DRAGON-STRESS01/dragon-stress.test.mjs`
   toimii suoraan repositorion juuresta.
7. **M1/M13-ajat (Node, tämä kone):** moduulit 8 ms, lohikäärmeen
   rakentaminen 135,7 ms, polygons-kierros 27,2 ms; 10 polygons-kierrosta
   236,2 ms (23,6 ms/kierros). Ajoajat vaihtelevat hieman ajokerrasta
   toiseen; järjestysluku on vakaa.

## 8. Toimitetut tiedostot + SHA256

Haara (tavoite): `test/dragon-photoreal-stress01`, kaikki
`experiments/DRAGON-STRESS01/` alla. (Tämän raportin oma SHA256 puuttuu
listasta, koska raportti ei voi sisältää omaa tiivistettään.)

**Huomio binääreistä:** `push-files`-työkalu hyväksyy vain UTF-8-tekstiä,
joten 10 `.3mf`-fixtureä EI ole haarassa. Ne generoidaan yhdellä komennolla
mukana olevalla skriptillä (`python3 fixtures/generate-3mf-fixtures.py`),
ja ne ovat myös paikallisessa pushroot-varmuuskopiossa
(`~/workspace/dragon-stress-test-phase2/pushroot/`).

| Tiedosto | SHA256 |
|---|---|
| `README.md` | `21a04a39c886b576569852876ea8ac10ea5b67162da8a4977ad8b32eee4aa322` |
| `stress-harness.mjs` | `a579b6f97f50637717ee31f89f238dbf464232c75d12891d0df778535af6c4c3` |
| `vm-run-2026-12-11.json` | `3273753a10d411e489865f8f488eea9905d7cbcce2298f8ee8c49f5ee95eede7` |
| `dragon-stress.test.mjs` | `fb38c35ae8a7fa02f8c99bc73d160877f9297f27ff378b9e1a55462adc014450` |
| `dragon-stress-static.test.mjs` | `934eb80523b5d61913b0832d9c99dae538904018820ce87841fa85d2d33ac0e9` |
| `measure-buffer.mjs` | `ccb80c01207cb2bd9af7eef4a3a0f195ab13f14652233249977886ad0c8e72de` |
| `perf-harness.mjs` | `0c80e7e188eacd423977b8f78b6c824372e5b7ebd53c033d35940632c19b2604` |
| `perf-harness.html` | `149fc169cebb8d3f7ef9a1c480ccb735f2375f724752dcf88f60ab34f6be68fe` |
| `fixtures/generate-3mf-fixtures.py` | `357c693cf9a40b0c67e1f89ca1494f02b58dac0c625ca41304beb87367ea7013` |
| `fixtures/parts-40.3mf` | `daa9f3cf35823838942d4c57a3a4441e48548303747e4593de2f73f0cda3f890` |
| `fixtures/parts-41.3mf` | `bbe561a2b897fdf16ef108e18eceb797173c698c7743680a1c994e630ab074a4` |
| `fixtures/tri-1000.3mf` | `97cb3b6a541a2c1eb387703f3304e6e990b4ce1f35aa28d8ae6040374448da55` |
| `fixtures/tri-10000.3mf` | `a8f9f87bbe089377109081d70b22c4ee8743309308fb6a6f5e1f9dcf6ee11d8c` |
| `fixtures/tri-100000.3mf` | `e43169eacbd33471465278f082d3af2bc224548e451968feb53ddf54294fc29d` |
| `fixtures/tri-40000.3mf` | `eb0d17f5263cbebe43daf8a5185b474a93e774712be1b453fb3e79a8d167c74e` |
| `fixtures/tri-45000.3mf` | `8f4d3d55ac2e7d9b210db78fb30ee27292c6a021b5e1bbfdf4d412e3f9da5822` |
| `fixtures/tri-45001.3mf` | `3698ef8293366f0071f4f079c38e9002f619092d60c236a1bf080035cddc2282` |
| `fixtures/tris-per-object-40001.3mf` | `fbe92ba0ee543d889b4b29518f39077424c3c9842093205192f142ecb74224e6` |
| `fixtures/verts-70001.3mf` | `60d910fcf14ebcfb4c03252c4be289acad37c8d3668427386d35296869b0cfa2` |

Patch-varmuuskopio: `~/workspace/astral-dragon-stress-test-phase2.patch`.

## 9. Jäljellä (parentille / Mikalle)

1. **Vm-ajo TEHTY 2026-12-11 ~06:10–06:15 EET** (Mikan lupa "Saa ajaa
   vm-testit", ~06:07 EET): M0–M13 ajettu, `node --test` 14/14 PASS.
   Jäljellä vm-puolelta: M7 (K04M-drape) vaatii selaimen/WebGL:n ja M10:n
   oikea `applyDragonPose` vaatii taulun kontekstin.
2. **Selainmittaus (vaihe 3):** `perf-harness.html` työpöydällä +
   Galaxy A16:lla; laitteet/selaimet päätettävä.
3. **Päätös 5–20M-tavoitteesta:** mittaukset osoittavat, ettei tavoite
   mahdu nykyiseen työkaluun (2–3 kertaluokkaa). Vaihtoehdot:
   (a) pienennä tavoite 45 000 kolmion 3MF-kattoon, tai
   (b) aloita uuden renderöinti-/materiaalijärjestelmän rakentaminen
   (P0-TOOL-portti). Vaihe 2 ei ota kantaa — se mittasi rajat.
4. **Push:** päivitetty raportti + korjattu harness + vm-ajon JSON
   odottavat pushia haaralle `test/dragon-photoreal-stress01`
   (GitHub-kirjoitus estyy alisessiossa; pushroot + patch valmiina
   `~/workspace/dragon-stress-test-phase2/`). Huomio: 10 `.3mf`-
   fixtureä ei voi pushaa `push-files`-työkalulla (vain UTF-8) — ne
   generoidaan haarassa olevalla skriptillä.
