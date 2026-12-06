# Astral Character Foundation CP05 — Pupu mesh migration audit

Date: 2026-12-06  
Branch: `integration/liitutaulu-pupupeli-bridge01`  
Status: **SOURCE AUDIT COMPLETE — SHARED MESH MIGRATION NOT YET IMPLEMENTED**

This checkpoint inspects the current PUPU-01…PUPU-07 source pipeline against the shared character contract introduced in CP04. It does not replace the current rabbit model or change the game runtime.

## Existing source facts

### Geometry and anatomy
- `pupu-skeleton01.js` supplies XYZ bone segments, parent IDs, joint marker positions, spine, ribs, skull, ears, fore/hind limbs, hocks, tail and toes.
- `pupu-body03.js` creates 61 visible body-part records in its current build: 55 ellipsoid-like surface parts and six whisker polylines. Each surface patch has three 16-point rings (48 source vertices), XYZ points, edges, `pupuSkinBone`, `pupuMaterial` and `pupuTextureFrame`.
- Surface parts are separate overlapping volumes. They are not yet one continuous welded anatomical surface. A direct export of each ellipsoid as a separate mesh would preserve seams and the current segmented visual style; it is therefore not an acceptable final CP05 result.
- `xyz-skin.js` can derive polygon faces for supported ring/closed surfaces and tubular polygons for line geometry. PUPU body construction calls `AstralSkin.fit(part, 'solid')` where available.
- Whiskers are line geometry and need a real tube mesh before the shared triangle-mesh contract can represent them without line artifacts.

### Rig and deformation
- `pupu-rig02.js` has 12 named joint controls and a bone-parent hierarchy. Its `poseBodyWeighted()` computes smoothstep-based point displacement around a joint pivot with a configurable blend radius; this is a preview calculation, not persistent per-vertex GPU skin weights.
- Body parts are currently tagged to one `pupuSkinBone`. The source has enough bone IDs and parent links to derive an initial bind hierarchy, but it does not yet contain a production bind-pose matrix set or normalized per-vertex influences.
- `pupu-animation01.js` exposes deterministic locomotion joint-angle channels. `pupu-animation22.js` exposes burrow entry/emergence channels. These can be mapped to shared animation bindings without changing their existing samplers.

### Materials and textures
- `pupu-material04.js` generates fur-strand geometry as additional detail.
- `pupu-texture07.js` deterministically generates UV and per-face UV metadata from `pupuTextureFrame`, and declares material base colours, roughness and pattern descriptors.
- PUPU-07 explicitly prepares UV metadata only. The current Astral WebGL renderer is vertex-colour based and does not sample these UVs as image textures. Texture appearance is therefore not yet visually verified in the game renderer.

## CP05 implementation design

1. Preserve PUPU-01…PUPU-07 source data as the immutable reference and generate a separate candidate packet.
2. Build a continuous core body surface from the overlapping ellipsoid implicit volumes. Do not treat each current ellipsoid as a final independent body mesh. Preserve intentional material regions as submeshes sharing the same remeshed surface.
3. Convert whiskers to thin tubular triangle meshes; keep eyes, claws, ear interiors and other intentional detail geometry as explicit material submeshes.
4. Derive a bind hierarchy from the existing bone parent map. Store local bind positions, identity bind rotations where appropriate, unit scales and inverse world-bind matrices.
5. Generate no more than four normalized joint influences per vertex. Initial weights must use the source part's bone and its anatomically adjacent parent/child joints; do not assign arbitrary nearest joints across the whole skeleton.
6. Reuse PUPU-07 UV mapping and material descriptors. Mark image-texture sampling as pending until a compatible renderer is implemented.
7. Map PUPU-ANIM-01 and PUPU-ANIM-22 channels to the corresponding shared joint IDs while keeping the original samplers unchanged.

## Acceptance gates

- Every visible source part is accounted for in the candidate packet; no missing ears, whiskers, eyes, toes, claws, belly, tail or fur detail.
- Core body surface has no open internal seams; manifold edge and degenerate-triangle checks pass.
- Mesh normals and UVs are finite and correctly sized.
- Every vertex has 1–4 valid joint influences and weights sum to 1 within the CP04 tolerance.
- Bind hierarchy has no cycles or missing parents; inverse bind matrices are finite.
- Material and animation references resolve to declared IDs.
- Candidate silhouette and surface deviation are compared with the source model before visual approval.
- Existing Pupu game model remains active until browser and device comparison is explicitly accepted.

## Result and next action

CP05 source audit is complete. The current Pupu model has useful anatomical source geometry, joint tags, UV metadata and deterministic animation samplers, but the missing continuous surface and persistent vertex weights are substantive gaps. No Pupu runtime or saved model was replaced.

Next: implement the continuous-surface candidate generator as a separate, testable module, beginning with core body geometry. Keep it outside the active game path until all acceptance gates pass.

## CP05 implementation result — 2026-12-06

Status: **SOURCE-DRIVEN CANDIDATE GENERATED AND CONTRACT-VALIDATED — NOT YET A RUNTIME REPLACEMENT**

### Implemented
- Added `games/astral-chase/pupu-shared-mesh-candidate.mjs`, a separate candidate adapter. It reads the existing PUPU-03 XYZ source and does not mutate or replace it.
- Core fur volumes are combined into a continuous implicit union surface and polygonized with marching tetrahedra. This is not a relabeling of the old ellipsoids as separate final body parts.
- Anatomical detail surfaces with their own materials (eyes, paws, nose, claws, inner ear and other non-core regions) are retained as separate low-poly triangle submeshes. This avoids hiding small details inside the continuous core union.
- Six whisker paths are converted to tubular triangle geometry.
- Each mesh vertex receives up to two normalized influences selected from the nearest bone and its parent/child neighborhood. Bind transforms use bone-axis quaternions, parent-local positions/rotations and inverse bind matrices.
- UV coordinates are generated for both the continuous core and detail surfaces. PUPU-07 material base colours, roughness and pattern descriptors are carried into the candidate.
- PUPU-ANIM-01 and PUPU-ANIM-22 channels are mapped to actual PUPU skeleton bone IDs rather than guessed joint names.
- Candidate packet is validated by the CP04 shared contract, including mesh indices, normals, UVs, weights, bind hierarchy, materials and packet size.
- Liitutaulu loads the adapter as a module. The independent build script copies it to `dist/games/astral-chase/`; the Liitutaulu QA verifier now validates and copies root-level `/games/` shared modules into its own QA output.

### Source-driven verification
- Added a Node VM test that executes the actual `pupu-skeleton01.js`, `pupu-body03.js` and `pupu-texture07.js` sources in an isolated test context, then builds and validates a candidate from their real output.
- Candidate test also checks deterministic output, no mutation of source records, closed core mesh edges, tube whiskers, anatomical detail materials, bind orientation, parent-local bind positions and real animation-to-bone mappings.
- **Verified:** GitHub Actions run **267**, commit `4ccec931f111a063f948a50e56962b5259363b1a`, passed **41/41 tests**. Syntax checks passed. QA01b asset verifier passed **144/144** assets, 0 missing resources, 0 external resources, 0 build network fetches; it also confirmed the shared Pupu module was copied into the QA output.

### Still open — no premature acceptance
- PUPU-04 procedural fur strands are not yet merged into the candidate packet; they remain a separate detail stage.
- The candidate has not yet been rendered beside the existing Pupu in a browser. Silhouette, seam visibility, eye/paw placement, shading and mobile performance still require visual QA.
- UV coordinates and material descriptors are present, but image texture sampling is not implemented or visually verified in the Pupupeli renderer.
- The candidate is not saved as the approved shared character version and Pupupeli does not load it as the active rabbit. Existing game model and user controls remain unchanged.
- The actual Liitutaulu-to-Pupupeli round trip, animation playback and device test are still open.

## CP05b — PUPU-04 fur detail included — 2026-12-06

- Added `addFurStrandMeshes()`: PUPU-04's actual deterministic strand output is converted into thin, two-sided XYZ ribbon meshes. Each strand retains its three source points and gets a single normalized nearest-bone influence so the extra detail stays compact.
- The source-driven test now also executes `pupu-material04.js` and passes its real output into the candidate builder. The result includes the source's fur-strand groups instead of leaving PUPU-04 outside the candidate.
- Numeric payload is quantized to five decimal places for positions, normals and UVs, and skin weights are compacted to five decimals. This keeps the complete candidate within the existing 1.5 MB shared-contract packet limit without reducing the 43-bone hierarchy or dropping the 61 source body records.
- **Verified:** GitHub Actions run **277**, commit `38795a71f12c7a23c4b64004c610cfbfab19cb60`, passed **41/41 tests**, syntax checks and the QA01b asset/resource verification (144/144, 0 missing, 0 external, 0 network fetches).
- Actual source candidate metrics at 0.07 grid resolution: **6,961 vertices**, **11 mesh parts**, **43 rig joints**, **456 fur strands**, **17 detail-surface groups**, **1,066,624-byte packet**. The candidate passed the CP04 contract.
- Fur strands are ribbon meshes, not round tubes. Whiskers remain tubular meshes.
- Remaining acceptance gates are still browser rendering and visual comparison, texture sampling in the game renderer, animation playback, mobile performance and actual Liitutaulu–Pupupeli transfer. No active Pupupeli character was replaced and no production deployment was made.

## CP05c–CP05d — preview and deformation foundation — 2026-12-06

- Added `pupu-candidate-preview.html` to the independent Pupupeli build list. It provides a side-by-side WebGL bind-pose view of the old PUPU-03 source and the shared candidate, with shared orbit/zoom controls. It is an isolated QA page; no production link or active character is changed.
- Added `deformSharedMeshParts()` to apply caller-supplied combined joint skin matrices to candidate vertices and normals. It returns cloned mesh data and fails closed if any required influence matrix is missing.
- Added tests for weighted position changes, normal handling, no source mutation and missing-matrix rejection.
- **Verified:** GitHub Actions run **300**, commit `ebb5609d14118fa944161ec6b71b0d490917e0a5`, passed **44/44 tests**, syntax checks (including the independent build script and preview module), and QA01b asset verification (144/144, no missing or external resources).
- **Not yet verified:** the preview page has not been opened in a real browser or phone. The deformation helper is not yet connected to PUPU-ANIM-01/22 pose matrices or Pupupeli's GPU renderer. It does not yet prove animated skinning.

## CP05e — todelliset animaatiokanavat ja nivelmatriisit — 2026-12-06

Status: **SOURCE-DRIVEN CPU ANIMATION PATH TESTED — BROWSER PREVIEW AND GAME RUNTIME STILL OPEN**

- Lisätty buildSharedSkinMatrices(): se rakentaa hierarkian bind-asennot, yhdistää nivelten paikalliset ja maailmanasennot, käsittelee nivelkierron oikean nivelpisteen ympäri ja muodostaa currentWorld × inverseBind -skin-matriisit.
- Lisätty buildSharedAnimationPoseChannels(), joka muuntaa valitun animaatioklipin kulmakanavat nivelkohtaisiksi akseli-/nivelpiste-/kulmaohjauksiksi.
- Tarkistettiin oikeat lähteet pupu-rig02.js, pupu-animation01.js, pupu-animation22.js sekä Pupupelin nykyinen animatedFrame()-ketju. Sidoksia ei enää arvata: molempien klippien 12 nivelkanavaa mapataan 24 sopimussidokseksi. Esimerkiksi olkapään kierto ankkuroidaan lapaluuhun, niskan kierto kaularankaan ja hännän tyven kierto hännän tyveen, jotta nykyisen pelin nivelketjut ja nivelpisteet säilyvät.
- body-bounce, body-lean, spine-pitch ja PUPU-ANIM-22:n rootDrop jätetään tarkoituksella luuston skin-kanavien ulkopuolelle. Nykyinen Pupupeli soveltaa niitä hahmon juuritason siirtymänä/kiertona; niiden sitominen yksittäiseen luuhun olisi virheellinen muunnos.
- CPU-matriisitestit varmistavat bind-asennon identiteetin, tunnetun nivelkierron vaikutuksen, virheellisten nivelten hylkäyksen ja lähdegeometrian muuttumattomuuden. Testi suorittaa oikeat PUPU-ANIM-01- ja PUPU-ANIM-22-samplereiden näytteet, rakentaa niiden nivelmatriisit ja deformoi kandidaatin mesh-geometrian.
- **Vahvistettu:** GitHub Actions run 314, commit e26b844cb4925d4f40256c1bad80aef189720d08, onnistui: **49/49 testiä**, syntaksitarkistukset sekä QA01b:n **144/144** resurssin tarkistus, 0 puuttuvaa, 0 ulkoista resurssia ja 0 koonnin verkkohakua.
- Lähteistä rakennettu kandidaatti: **6 961 verteksiä, 11 mesh-osaa, 43 luuta/niveltä, 456 turkkisäiettä, 17 yksityiskohtaverkkoryhmää, 24 animaatiosidosta ja 1 067 666 tavun paketti**. Paketti läpäisee edelleen 1,5 MB:n sopimusrajan.
- **Ei vielä vahvistettu:** selainrenderöinti, visuaalinen niveldeformaatio, GPU-skinning, todellinen Pupupelin runtime-kytkentä, puhelimen suorituskyky tai Liitutaulun ja Pupupelin tallennus-/palautuskierros. Nykyinen Pupupelin aktiivinen Pupu säilyy ennallaan.

Seuraava CP05f: lisää erilliseen vertailusivuun CPU-pohjainen kävely-/kaivautumisasennon esikatselu samoilla lähdesamplereilla. Esikatselun pitää deformoida vain kandidaattimallia eikä tallentaa tai korvata aktiivista pelihahmoa. Sen jälkeen tarkistetaan sivun oikea selain- ja puhelintoiminta.


## CP05f — CPU-animaatioesikatselu vertailusivulla — 2026-12-06

Status: **ANIMATED PREVIEW IMPLEMENTED AND CI-VALIDATED — REAL BROWSER / DEVICE VISUAL QA OPEN**

- Päivitetty erillinen pupu-candidate-preview.html: oikeanpuoleiselle kandidaattimallille voi valita bind-asennon, kävelyasennon ja kaivautumisasennon.
- Esikatselu lataa oikeat PUPU-02-, PUPU-ANIM-01- ja PUPU-ANIM-22-lähdemoduulit, muodostaa lähdekanavista pose-matriisit, deformoi kandidaatin CPU:lla ja päivittää vain oikeanpuoleisen kandidaatin WebGL-puskurit. Vasemmanpuoleinen PUPU-03-lähdemalli pysyy muuttumattomana.
- Esikatselun alaviite kertoo, että root-tason liikkeet (body-bounce, body-lean, spine-pitch ja rootDrop) eivät sisälly tähän nivelten skinning-vertailuun.
- Lisätty esikatselusivu asset-manifestiin SHA-1-tarkisteella ja tavumäärällä. Itsenäinen Pupupeli-koonti kopioi jo valmiiksi kaikki tarvittavat PUPU-02- ja animaatiolähteet sekä esikatselusivun.
- Päivitetty koontisopimustesti tarkistamaan esikatselun lähdemoduulit, kävely-/kaivautumispainikkeet, CPU-matriisi- ja deformaatiorajapinnat sekä moduulikoodin syntaksi.
- **Vahvistettu:** GitHub Actions run **322**, commit 81d399428240ffb6e5cf029f00b0a3fd3431d66c, onnistui: **49/49 testiä**, syntaksitarkistukset sekä QA01b:n **145/145** resurssia, 0 puuttuvaa, 0 ulkoista resurssia ja 0 koonnin verkkohakua.
- **Ei vielä vahvistettu:** esikatselusivua ei ole avattu oikeassa selaimessa eikä puhelimessa. Siksi animaation visuaalista laatua, pintojen repeämättömyyttä, nivelten anatomista käyttäytymistä tai mobiilisuorituskykyä ei voi vielä hyväksyä. Pupupelin aktiivista hahmoa, tallennuksia tai tuotantoa ei muutettu.

Seuraava CP05g: tarkista riippumattoman Pupupeli-koonnin todellinen tulos (ei vain tiedostolista ja syntaksi), ja suorita visuaalinen selain-/puhelintarkistus ennen kuin CPU-deformaatio siirretään Pupupelin varsinaiseen renderöijään.


## CP05g — erillisen esikatselupaketin riippuvuustesti — 2026-12-06

Status: **PREVIEW DEPENDENCY SUB-BUILD VERIFIED — FULL PROJECT BUILD AND BROWSER QA STILL OPEN**

- Lisätty automaattinen erillinen alikoontitesti, joka kopioi animoidun esikatselusivun ja kaikki sen PUPU-lähdemoduulit sekä yhteiset mesh-/sopimusmoduulit puhtaaseen väliaikaiseen koontihakemistoon.
- Testi tarkistaa rakennetun HTML:n kaikki /liitutaulu/-skriptipolut ja /games/-moduulipolut, kandidaattimoduulin suhteellisen sopimusriippuvuuden sekä tiedostojen todellisen olemassaolon koontituloksessa. Väliaikainen koontihakemisto poistetaan testin jälkeen.
- **Vahvistettu:** GitHub Actions run **326**, commit 6768f0d5142d7cf62689b088fc5408f4e901533c, onnistui: **50/50 testiä**, syntaksitarkistukset sekä QA01b **145/145** resurssia, 0 puuttuvaa, 0 ulkoista resurssia ja 0 koonnin verkkohakua.
- Tämä on esikatselun riippuvuuksien alikoonti, ei koko Astral-julkaisukoonti. experiments/PUPU-INTEGRATION01/publish.mjs -koko skriptiä ei ole ajettu, koska se edellyttää ensin valmiiksi tuotettua dist/index.html -aloitussivua.
- **Ei vielä vahvistettu:** selain- ja puhelinrenderöinti, visuaalinen animaatiotulos, mobiilisuorituskyky, GPU-skinning tai aktiivisen Pupupeli-hahmon runtime-kytkentä. Tuotantoa ei muutettu.

Seuraava CP05h: selvitä ja suorita koko projektin oikea itsenäinen koontipolku niin, että jaettu aloitussivu säilyy mukana; tämän jälkeen tarvitaan esikatselun selain-/puhelintarkistus ennen runtime-vaihtoa.


## CP05h — yhdistetty Astral QA-koonti — 2026-12-06

Status: **INTEGRATED LIITUTAULU + PUPUPELI QA OUTPUT BUILT IN CI — PRODUCTION LANDING / BROWSER QA NOT CHANGED**

- Lisätty build-qa.mjs, joka poistaa vanhat QA-koontihakemistot, suorittaa Liitutaulun 145 resurssin tarkistuksen, kopioi QA-tuloksen puhtaaseen dist-hakemistoon ja ajaa PUPU-INTEGRATION01-koontiskriptin erillisessä ASTRAL_QA_BUILD-tilassa.
- publish.mjs:n QA-tila rakentaa Liitutaulun ja Pupupelin tiedostot sekä yhteiset hahmomoduulit, mutta jättää QA01b-aloitussivun ennalleen. Se ei yritä muuttaa oikeaa jaettua aloitussivua eikä julkaise mitään.
- **Rakennettu tulos:** 17 Liitutaulun integraatiomoduulia, 4 Pupupelin tiedostoa ja 13 yhteistä hahmomoduulia; esikatselusivu ja sen 7 PUPU-lähdeskriptiä löytyvät koontituloksesta. Vaaditut 6 ydintulostiedostoa tarkistetaan.
- **Vahvistettu:** GitHub Actions run **339**, commit e79a9602664955de4d10ffac6d325e1f52cb22ed, onnistui. Testit **50/50**, syntaksitarkistukset, QA01b **145/145** resurssia, 0 puuttuvaa, 0 ulkoista resurssia ja 0 koonnin verkkohakua. Integroitu QA-koonti tulosti PUPU-INTEGRATION01 PASS ja PUPU_INTEGRATED_QA_BUILD_PASS.
- **Rajaus:** tämä on todellinen integroitu QA-koonti, mutta sen aloitussivu on tarkoituksella QA01b:n testisivu. Oikean tuotannon jaetun aloitussivun korttia ei rakennettu eikä tuotantokoontia tai Vercel-julkaisua tehty.
- **Ei vielä vahvistettu:** selaimen/puhelimen visuaalinen animaatiotesti, GPU-skinning Pupupelin varsinaisessa pelirenderöijässä, tekstuurikuvien näytteistys tai aktiivisen pelihahmon vaihto.

Seuraava CP05i: avaa animoitu vertailusivu oikeassa selaimessa ja puhelimessa, tarkista nivelten anatominen liike, pinnan jatkuvuus ja suorituskyky. Vasta hyväksytyn visuaalisen testin jälkeen jatketaan GPU-skinningin ja peliruntime-kytkennän toteutukseen.


## CP05i — yhteinen Pupu-mesh varsinaisissa Liitutaulun ja Pupupelin versioissa — 2026-12-06

Status: **LIVE GAME RENDERER PATH IMPLEMENTED; LIITUTAULU PUBLISH / ROLLBACK CONTROLS IMPLEMENTED; BROWSER AND DEVICE VISUAL QA OPEN**

### Varsinaiseen Liitutauluun
- D16ZR-pupun hahmokirjastoon lisätty painike, joka rakentaa yhteisen versionoidun mesh-paketin todellisista PUPU-01/02/03/04/07-lähdemoduuleista ja tarkistaa sen CP04-sopimuksella ennen tallennusta.
- Paketti tallennetaan samaan alkuperään Pupupelin kanssa avaimella `astral.character.shared-mesh.pupu.v1`. Tallennus tarkistetaan lukemalla se takaisin; aiempi paketti säilytetään erillisessä palautusavaimessa.
- Lisätty erillinen mesh-vertailun avaus sekä yhden painalluksen edellisen mesh-paketin palautus. Virheellinen tai sopimusta rikkova paketti ei korvaa toimivaa versiota.
- Käyttöliittymä kertoo näkyvästi, että nykyinen mesh-paketti rakennetaan PUPU-01–07-lähdemallista. D16ZR:n erikseen käsin muokattujen vanhan kirjastomallin osien automaattinen siirto tähän uuteen mesh-pakettiin ei ole vielä valmis.

### Varsinaiseen Pupupeliin
- Pelin käynnistys lataa yhteisen mesh-runtime-sovittimen. Pupu-hahmon valinnan yhteydessä peli käyttää tallennettua, sopimuksella validoitua Liitutaulun mesh-pakettia tai muodostaa turvallisen PUPU-01–07-lähdemallin varapaketin.
- Uusi mesh ladataan WebGL-puskureihin ja piirretään Pupupelin varsinaisessa pelinäkymässä. Jos lataus tai validointi epäonnistuu, peli säilyttää aiemman ellipsoidipohjaisen Pupu-mallin varareittinä.
- Kävelyn PUPU-ANIM-01- ja kaivautumisen PUPU-ANIM-22-kanavat muodostavat yhteiset nivelmatriisit; CPU-skinning päivittää mesh-puskureita enintään noin 30 kertaa sekunnissa. Nykyinen pelin ohjaus, kamera, porkkanat ja tunnelitoiminnot jätetään ennalleen.
- Pupupeli kuuntelee saman alkuperän tallennustapahtumaa ja voi vaihtaa uuteen mesh-versioon ilman, että pelin lähdekoodia tai tuotantoa tarvitsee julkaista uudelleen.

### Testit ja rajaus
- Lisätty `pupu-shared-mesh-runtime.mjs`: mesh-pakkaus, WebGL-puskureiden luonti/päivitys, CPU-deformaatio, validointi, tallennuksen readback, rollback ja palautus.
- Testit kattavat indeksien ja verteksien validoinnin, materiaaliviitteet, GPU-bufferien päivityksen, tallennuksen, backup-vaihdon ja palautuksen.
- **Vahvistettu:** GitHub Actions run **374** (push) ja **375** (pull request), commit `d2edd429667bed6405ab2c542554bfc61455c359`: **57/57 testiä**, syntaksitarkistukset, asset-manifest **145/145**, 0 puuttuvaa, 0 ulkoista resurssia, 0 koonnin verkkohakua. Integroitu QA-koonti läpäisi `PUPU-INTEGRATION01 PASS` ja `PUPU_INTEGRATED_QA_BUILD_PASS`.
- **Ei vielä vahvistettu:** oikean selaimen visuaalinen mesh-renderöinti, kävely-/kaivautumisanimaation pinnan jatkuvuus, WebGL-suorituskyky mobiilissa tai todellinen Liitutaulu–Pupupeli-välilehtien tallennus-/storage-tapahtuma.
- **Ei muutettu:** aktiivinen tuotannon Pupupeli, vanhat tallennukset, tuotannon jaettu aloitussivu, Vercel-julkaisu tai julkaistut alias-osoitteet.

### CP05j – seuraava vaihe
1. Aja oikea selain- ja puhelintesti, tarkista bind-/kävely-/kaivautumisasennot, pinnan saumattomuus ja mobiilin ruudunpäivitys.
2. Kytke D16ZR:n muokattujen hahmo-osien geometria yhteiseen mesh-pakettiin niin, että osamuutokset säilyvät eikä vanha kirjastoversio katoa.
3. Lisää materiaalien/UV-kuvatekstuurien näytteistys yhteiseen mesh-renderöijään vasta erillisillä vertailutesteillä.
4. Siirry sen jälkeen ketun ja käärmeen vastaavaan yhteiseen jatkuvan mesh-verkon migraatioon.


## CP05j — D16ZR:n oikea muokattu geometria yhteiseen mesh-pakettiin — 2026-12-06

Status: **EDITED LIITUTAULU GEOMETRY NOW FEEDS THE LIVE PUPU MESH PACKET — BROWSER / DEVICE VISUAL QA OPEN**

- Lisätty `buildPupuBodyFromLibraryParts()`, joka muuntaa D16ZR-hahmokirjaston tallennetut 3D-osat pelikoordinaatistoon ja rekonstruoi niiden XYZ-pintarenkaat yhteisen mesh-generaattorin lähdepinnaksi.
- Tallennettu osa- ja materiaalitieto säilyy: rabbit-fur, cream, pink, dark ja white mapataan yhteisen mesh-järjestelmän turkki-, vaalea turkki-, sisäkorva-/nenä-, silmä- ja valokorostusmateriaaleihin. Valkoiset silmäheijastukset eivät huku vaalean turkin materiaaliin.
- Geometria painotetaan yhteisen PUPU-01-luurangon lähimpiin anatomisiin luihin; PUPU-ANIM-01/22 käyttävät samoja 24 hyväksyttyä animaatiosidosta. Vanha D16ZR-kirjastopaketti säilyy omassa tallennusavaimessaan.
- D16ZR:n `saveSelected()` on nyt asynkroninen: se tallentaa muokatun kirjastogeometrian, muodostaa sen jälkeen yhteisen mesh-paketin ja päivittää Pupupelin version. Jos mesh-muunnos epäonnistuu, vanha mesh-paketti säilyy ja tallennustoiminto ilmoittaa virheestä; peliä ei vaihdeta osittaisella paketilla.
- Pupupeli muodostaa ensikäynnistyksellä yhteisen mesh-paketin myös olemassa olevasta D16ZR-kirjastosta, jos uutta mesh-pakettia ei vielä ole. Näin tallennettu muokattu geometria ei jää vain Liitutaulun paikalliseksi malliksi.
- Lisätty lähdetesti, joka käyttää oikeaa `rabbit-character.mjs`-mallia, `shared-character-bridge.mjs`-muunnosta ja muuttaa yhden Liitutaulun osan XYZ-pisteitä ennen mesh-paketin rakentamista. Testi varmistaa, että muutos näkyy pelikoordinaatiston geometriassa ja että lopullinen paketti läpäisee yhteisen sopimuksen ja animaatiodeformaation.
- **Vahvistettu:** GitHub Actions run **396** (push) ja **397** (pull request), commit `658516ac0166ec6cf60b52028eddf1504e73f058`: **59/59 testiä**, syntaksitarkistukset, asset-manifest **145/145**, 0 puuttuvaa, 0 ulkoista resurssia, 0 koonnin verkkohakua. Integroitu Liitutaulu–Pupupeli QA-koonti läpäisi.
- **Ei vielä vahvistettu:** oikean selaimen visuaalinen vastaavuus D16ZR-muokkaukseen, pinnan saumattomuus kävelyssä/kaivautumisessa, mobiilin ruudunpäivitys ja kahden oikean selainvälilehden storage-tapahtuma.
- **Ei muutettu:** tuotanto, jaettu aloitussivu, Vercel-julkaisu tai julkaistut osoitteet.

### CP05k — seuraava vaihe
1. Visuaalinen selain-/puhelintesti muokatulla pupumallilla, ei vain alkuperäisellä lähdemallilla.
2. Tarkista erityisesti korvat, kuono, silmät, tassut, hännän tyvi, materiaalirajat ja nivelten liike.
3. Mittaa CPU-skinningin ruudunpäivitys mobiilissa; tarvittaessa siirrä vain hyväksytty deformaatio GPU-skinningiin.
4. Kun Pupu on visuaalisesti hyväksytty, siirrä Kettu ja Käärme samaan yhteiseen jatkuvan mesh-verkon ja materiaalien sopimukseen.
