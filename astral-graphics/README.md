# Astral Graphics Engine

Tämä kansio sisältää Astralin yhteisen 3D-moottorin kehityspohjan.

- `BabylonRuntime.mjs`: ainoa Babylon.js-luokkien import-rajapinta.
- `AstralGraphicsCore.mjs`: yhteinen engine, scene-rekisteri, moduulisovittimet ja renderöintisilmukka.
- `attachAstralBrowserLifecycle`: näkyvyys-, resize-, BFCache- ja poistumiselinkaari.
- `EngineFactory.mjs`: WebGPU-ensin ja WebGL2-varareitti; WebGL1 hylätään.
- `NativeGeometryAdapter.mjs`: validoi Astralin XYZ-osat, trianguloi pintapolygonit ja laskee normaalit muuttamatta lähdegeometriaa.
- `BabylonAstralPartAdapter.mjs`: luo ja päivittää Babylon-meshit sekä viivageometrian vakailla `sourceId`-tunnisteilla.
- `SenaatintoriPreset.mjs`: tuottaa Senaatintorin 90 × 60 XYZ-aukion, portaat, tuomiokirkon, kojut ja karttatasoon johdetut kohteet.
- `SenaatintoriDragonAdapter.mjs`: liittää kaupungin ja natiivin lohikäärmeen samaan Babylon-sceneen; lohikäärmeen pose tulee Astralin omasta nivel-/lentoputkesta.
- `*.test.mjs`: moottorinvalinnan ja natiivin geometriaputken automaattitestit.
- `ChaseGraphicsScene.mjs`: nykyinen valaistus-/materiaalikohtauksen tekninen koestus.

Chase on testausympäristö, ei erillinen Astral-tuote. Seuraava yhdistetty testimaailma käyttää yhtä jaettua sceneä: Senaatintorin Astral-XYZ-geometria + Astralin oma lohikäärmemalli, nivel- ja lentodataa hyödyntäen.

API-sopimus ja hyväksymisportit: `docs/graphics/ASTRAL-GRAPHICS-CORE-API.md`.
Älä käytä tuotannossa ennen erillistä hyväksyntää. Vanha renderöinti säilytetään siirtymäajan.
