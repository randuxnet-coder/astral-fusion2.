# Astral Graphics Engine

Tämä kansio sisältää Astralin yhteisen 3D-moottorin kehityspohjan.

- `BabylonRuntime.mjs`: ainoa Babylon.js-luokkien import-rajapinta.
- `AstralGraphicsCore.mjs`: yhteinen engine, scene-rekisteri, moduulisovittimet ja renderöintisilmukka.
- `attachAstralBrowserLifecycle`: näkyvyys-, resize-, BFCache- ja poistumiselinkaari.
- `EngineFactory.mjs`: WebGPU-ensin ja WebGL2-varareitti; WebGL1 hylätään.
- `NativeGeometryAdapter.mjs`: validoi Astralin XYZ-osat, trianguloi pintapolygonit, laskee normaalit ja muodostaa teksturoinnin UV-koordinaatit muuttamatta lähdegeometriaa.
- `DragonSurfaceMaterials.mjs`: käyttää jaettuja PBR-materiaaleja, asteikkokuvioista pintatekstuuria ja erillisiä silmä-, luu-, harja- ja siipikalvopintoja; matala laatutaso ohittaa bump-kartan.
- `DragonPerformanceGovernor.mjs`: säätää renderöinnin resoluutiota ja nivelpäivitysten taajuutta FPS-havaintojen perusteella; laadun lasku ja nosto käyttävät hystereesiä.

- `BabylonAstralPartAdapter.mjs`: luo ja päivittää Babylon-meshit sekä viivageometrian vakailla `sourceId`-tunnisteilla.
- `SenaatintoriPreset.mjs`: tuottaa Senaatintorin 76 × 62 XYZ-torin (Space-mallin mukaan, z käännetty Astraliin), portaat, 54 m tuomiokirkon, 39 kojua, karusellin, patsaan, rakennusrivit, kadut, raitiotien ja 3 kristallia.
- `SenaatintoriChunks.mjs`: kentän 6 lohkoa, näkymärajaus ja LOD-kevennys (kaukana yksityiskohdat piilossa, kaukaisin lohko kokonaan piilossa); kristallit aina ladattuna.
- `SenaatintoriDragonAdapter.mjs`: liittää kaupungin ja natiivin lohikäärmeen samaan Babylon-sceneen; lohikäärmeen pose tulee Astralin omasta nivel-/lentoputkesta.
- `*.test.mjs`: moottorinvalinnan, UV-geometrian, PBR-materiaaliprofiilien ja natiivin geometriaputken automaattitestit.
- `ChaseGraphicsScene.mjs`: nykyinen valaistus-/materiaalikohtauksen tekninen koestus.

Lohikäärmeen materiaaliprofiili valitsee aloituslaadun laitteen muistiarvion ja suoritinsäikeiden perusteella. FPS-ohjain säätää renderöinnin skaalausta ja lentoposen päivitystaajuutta (6–12 Hz) sekä ottaa varjot käyttöön vain keski- ja korkealla laatutasolla. Tämä on kuormaa rajoittava lähtöasetus, ei vielä puhelimella varmennettu suorituskykylupaus.

Chase on testausympäristö, ei erillinen Astral-tuote. Seuraava yhdistetty testimaailma käyttää yhtä jaettua sceneä: Senaatintorin Astral-XYZ-geometria + Astralin oma lohikäärmemalli, nivel- ja lentodataa hyödyntäen.

API-sopimus ja hyväksymisportit: `docs/graphics/ASTRAL-GRAPHICS-CORE-API.md`.
Älä käytä tuotannossa ennen erillistä hyväksyntää. Vanha renderöinti säilytetään siirtymäajan.
