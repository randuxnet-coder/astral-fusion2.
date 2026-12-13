# Astral Graphics Engine

Tämä kansio sisältää Astralin yhteisen 3D-moottorin kehityspohjan.

- `BabylonRuntime.mjs`: ainoa Babylon.js-luokkien import-rajapinta.
- `AstralGraphicsCore.mjs`: yhteinen engine, scene-rekisteri, moduulisovittimet ja renderöintisilmukka.
- `attachAstralBrowserLifecycle`: näkyvyys-, resize-, BFCache- ja poistumiselinkaari.
- `EngineFactory.mjs`: WebGPU-ensin ja WebGL2-varareitti; WebGL1 hylätään.
- `NativeGeometryAdapter.mjs`: validoi Astralin XYZ-osat, trianguloi pintapolygonit, laskee normaalit ja muodostaa teksturoinnin UV-koordinaatit muuttamatta lähdegeometriaa.
- `DragonSurfaceMaterials.mjs`: käyttää jaettuja PBR-materiaaleja, asteikkokuvioista pintatekstuuria ja erillisiä silmä-, luu-, harja- ja siipikalvopintoja; matala laatutaso ohittaa bump-kartan.
- `DragonPerformanceGovernor.mjs`: lohikäärmemoduulin oma säädin; se voi säätää lohikäärmeen renderöinnin resoluutiota ja nivelpäivitysten taajuutta FPS-havaintojen perusteella. Sitä ei käytetä staattisessa Senaatintorin katseluversiossa.

- `BabylonAstralPartAdapter.mjs`: luo ja päivittää Babylon-meshit sekä viivageometrian vakailla `sourceId`-tunnisteilla.
- `SenaatintoriPreset.mjs`: tuottaa Senaatintorin 76 × 62 XYZ-torin (Space-mallin mukaan, z käännetty Astraliin), portaat, 54 m tuomiokirkon, 39 kojua, karusellin, patsaan, rakennusrivit, kadut, raitiotien ja 3 kristallia.
- `SenaatintoriChunks.mjs`: lohkojen tilamäärittely ja vanha etäisyys-/LOD-apurakenne. Aktiivinen SenaatintoriWorldAdapter ei käytä etäisyyspiilotusta: kaikki 7 lohkoa pysyvät ladattuina täydellä tarkkuudella.
- `SenaatintoriDragonAdapter.mjs`: liittää kaupungin ja natiivin lohikäärmeen samaan Babylon-sceneen; lohikäärmeen pose tulee Astralin omasta nivel-/lentoputkesta.
- `*.test.mjs`: moottorinvalinnan, UV-geometrian, PBR-materiaaliprofiilien ja natiivin geometriaputken automaattitestit.
- `ChaseGraphicsScene.mjs`: nykyinen valaistus-/materiaalikohtauksen tekninen koestus.

Lohikäärmeen materiaaliprofiili ja FPS-ohjain koskevat vain lohikäärmemoduulia. Senaatintorin staattinen katseluversio pitää valitun laatuprofiilin ja renderöinnin resoluution kiinteänä; se ei käytä automaattista laadunlaskua.

Chase on testausympäristö, ei erillinen Astral-tuote. Seuraava yhdistetty testimaailma käyttää yhtä jaettua sceneä: Senaatintorin Astral-XYZ-geometria + Astralin oma lohikäärmemalli, nivel- ja lentodataa hyödyntäen.

API-sopimus ja hyväksymisportit: `docs/graphics/ASTRAL-GRAPHICS-CORE-API.md`.
Älä käytä tuotannossa ennen erillistä hyväksyntää. Vanha renderöinti säilytetään siirtymäajan.


## Seikan ensimmäinen maanpäällinen maailma — Senaatintori

Uusi map-first-katseluversio on erillinen kokeilu, ei vielä peli eikä tuotantoreitti.

**Lähdeaineisto**
- Karttageometria ja kyselyrajapinta: games/astral-world-senatintori01.mjs + data.mjs.
- Tekstuurit ja valot: games/astral-world-senatintori01.details.mjs + textures.md.
- Renderöinti: SenaatintoriWorldAdapter, SenaatintoriBatchAdapter ja SenaatintoriSurfaceMaterials.
- Alkuperäiset 1 782 osaa, 75 112 kolmiota ja 535 deduplikoitua geometriaa säilyvät kirjastossa.

**Rakenna ja testaa**
```bash
npm install
npm run test:graphics
npm run test:senatintori
npm run build:senatintori-world
```

Avaa paikallisella HTTP-palvelimella:
```bash
python -m http.server 8000
```
Sivu: http://localhost:8000/experiments/astral-senatintori-world01/

- WebGL2 on oletus kaikilla laitteilla, kunnes WebGPU:n visuaalinen QA on valmis; ?backend=webgpu pakottaa WebGPU:n kokeiluun. WebGL2-pakotus: ?backend=webgl2.
- Diagnostiikka opt-in: ?diagnostics=1 (ikkunan AstralSenaatintoriWorldDiag).
- Kamera: pyöritys, zoomaus ja pan; ei vielä lohikäärmettä, taikuria, tehtäviä tai peliohjausta.
- Staattiset osat yhdistetään materiaaliryhmittäin; identtiset sijainti-/normaali-/UV-kärjet käytetään uudelleen ilman saumojen tai kovien reunojen yhdistämistä.
- Kaikki 1 782 osaa ja 7/7 lohkoa pysyvät ladattuina täydellä geometria- ja tekstuuritarkkuudella. Kameran liike ei päivitä tai rakenna staattisia eräobjekteja uudelleen.
- Staattisen kaupungin varjokartta piirretään kerran; tulevat liikkuvat hahmot tarvitsevat erillisen dynaamisen varjopolun.
- Katseluversio ei laske laatua eikä renderöinnin resoluutiota automaattisesti.

**Avoin hyväksyntä**
- [ ] Selaimen visuaalinen tarkistus WebGPU- ja WebGL2-reiteillä.
- [ ] Julkisivujen, tekstuurien ja valaistuksen tarkistus lähikuvassa ja yleisnäkymässä.
- [ ] Mobiilin FPS, kehysajat, muisti ja lämpö 5–10 minuutin ajossa.
- [ ] Fyysinen Android-laite ja selain kirjattuna.
- [ ] Käyttäjän hyväksyntä ennen taikurin rig-työtä tai pelimekaniikkaa.

Kehityshaara: feature/seikka-world-realistic-mobile01. Tuotantoa, reittejä tai tuotantoaliaksia ei muuteta tämän katseluversiotyön yhteydessä.
