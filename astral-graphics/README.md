# Astral Graphics Engine

Tämä kansio sisältää Astralin yhteisen 3D-moottorin kehityspohjan.

- `BabylonRuntime.mjs`: ainoa Babylon.js-luokkien import-rajapinta.
- `AstralGraphicsCore.mjs`: yhteinen engine, scene-rekisteri, moduulisovittimet ja renderöintisilmukka.
- `attachAstralBrowserLifecycle`: näkyvyys-, resize-, BFCache- ja poistumiselinkaari.
- `EngineFactory.mjs`: WebGPU-ensin ja WebGL2-varareitti; WebGL1 hylätään.
- `NativeGeometryAdapter.mjs`: validoi Astralin XYZ-osat, trianguloi pintapolygonit, laskee normaalit ja muodostaa teksturoinnin UV-koordinaatit muuttamatta lähdegeometriaa.\n- `DragonSurfaceMaterials.mjs`: käyttää jaettuja PBR-materiaaleja, asteikkokuvioista pintatekstuuria ja erillisiä silmä-, luu-, harja- ja siipikalvopintoja; matala laatutaso ohittaa bump-kartan.
- `BabylonAstralPartAdapter.mjs`: luo ja päivittää Babylon-meshit sekä viivageometrian vakailla `sourceId`-tunnisteilla.
- `SenaatintoriPreset.mjs`: tuottaa Senaatintorin 90 × 60 XYZ-aukion, portaat, tuomiokirkon, kojut ja karttatasoon johdetut kohteet.
- `SenaatintoriDragonAdapter.mjs`: liittää kaupungin ja natiivin lohikäärmeen samaan Babylon-sceneen; lohikäärmeen pose tulee Astralin omasta nivel-/lentoputkesta.
- `*.test.mjs`: moottorinvalinnan, UV-geometrian, PBR-materiaaliprofiilien ja natiivin geometriaputken automaattitestit.
- `ChaseGraphicsScene.mjs`: nykyinen valaistus-/materiaalikohtauksen tekninen koestus.

Lohikäärmeen ensimmäinen materiaaliprofiili valitsee aloituslaadun laitteen muistiarvion ja suoritinsäikeiden perusteella. Lentoposen päivitystaajuus on tässä vaiheessa 6–12 Hz. Tämä on kuormaa rajoittava lähtöasetus, ei vielä puhelimella varmennettu suorituskykylupaus.\n\nChase on testausympäristö, ei erillinen Astral-tuote. Seuraava yhdistetty testimaailma käyttää yhtä jaettua sceneä: Senaatintorin Astral-XYZ-geometria + Astralin oma lohikäärmemalli, nivel- ja lentodataa hyödyntäen.

API-sopimus ja hyväksymisportit: `docs/graphics/ASTRAL-GRAPHICS-CORE-API.md`.
Älä käytä tuotannossa ennen erillistä hyväksyntää. Vanha renderöinti säilytetään siirtymäajan.
