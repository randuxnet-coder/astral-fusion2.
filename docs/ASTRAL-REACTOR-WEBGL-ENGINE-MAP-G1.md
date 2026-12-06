# Astralin nykyisen reaktorikammion WebGL-moottorin rajapintakartta – CP06d-G1

Päiväys: 2026-12-06  
Haara: `integration/liitutaulu-pupupeli-bridge01`  
Tarkastelun kohteet:
- `reactor-source/recovered/reaktori/index.html.part001`
- `reactor-source/recovered/reaktori/index.html.part002`
- `board-source/board/pupupeli/game.js`
- `board-source/board/liitutaulu/camera-navigation-d08e.js`
- `games/astral-chase/dragon-mesh-renderer.mjs`
- `games/astral-chase/shared-character-animation-runtime.mjs`

## Päätös

Pupupeli ja Astralin yhteinen hahmo-/oliogalleria käyttävät nykyisen reaktorikammion WebGL-moottoria. Uutta moottoria, rinnakkaista shader-putkea tai toista kamerajärjestelmää ei rakenneta. Reaktori ja Pupupeli tarvitsevat erilliset selaimen WebGL-konteksti-instanssit, koska ne ovat eri dokumenteissa, mutta niiden tulee käyttää samaa ylläpidettyä renderer-/camera-ydintä ja samaa rajapintaa.

## 1. Nykyisen kammion rendererin rakenne

### Konteksti ja elinkaari

- Canvas: `#reactor-3d-canvas-v0130`.
- Konteksti luodaan `initGL()`-funktiossa: `canvas.getContext('webgl', { alpha:false, antialias:true, depth:true, premultipliedAlpha:false, preserveDrawingBuffer:false })`.
- Kyseessä on WebGL 1. Ei WebGL 2 -kontekstia.
- Shaderien käännös tehdään `shader(type, source)`-funktiolla; linkitys `initGL()`-funktiossa.
- Nykyinen shader käyttää sijainti- ja normaalikärkiattribuutteja (`aPosition`, `aNormal`) sekä MVP-matriisia ja nykyisiä materiaalin, valaistuksen, leikkauksen, kuormakartan ja erikoistoimintojen uniform-arvoja.
- GL-konteksti, shader-ohjelma, uniform-/attribuuttipaikat ja nykyinen mesh-lista ovat IIFE-sulkeuman sisäisiä. Ne eivät ole yleisesti saatavilla Pupupelille.

### Geometriapuskuri

- `gpuMesh(data)` luo erilliset position- ja normal-bufferit.
- Geometrian piirto käyttää `gl.drawArrays(gl.TRIANGLES, 0, count)`.
- Nykyinen mesh sisältää myös CPU-puolen position-kopion ja poiminnan BVH:n. Hahmojen lisäpassi ei saa lisätä niitä reaktorin varsinaiseen scene-listaan eikä muuttaa reaktorin BVH-poimintaa.
- Nykyinen shader ei ota UV-attribuuttia eikä näytteistä hahmojen pintatekstuureja. Materiaali annetaan tällä hetkellä pääosin draw-kohtaisilla uniform-arvoilla.
- Nykyinen shader käsittelee muun muassa valaistuksen, metallisuuden/karheuden kaltaisia pintaparametreja, leikkausgeometrian, lämpökartan, locator-korostuksen ja reaktorin porttien/aukkojen hylkäyksiä.

### Kamera ja matriisit

- Kameran tila: `azimuth`, `elevation`, `distance`, kohdepiste `focusTarget82` sekä tarvittaessa valitun osan/plant-näkymän kohde.
- `camera()` palauttaa `eye`, `target` ja `up`.
- Renderöintipolku muodostaa `perspective()`, `lookAt()` ja `multiply()`-funktioilla projection × view -matriisin, joka asetetaan `locations.mvp`-uniformiin.
- Kameran ohjaus ei muuta reaktorin fysiikka- tai laskentatilaa.

### Eleet ja kohdistus

- `canvas.addEventListener('pointerdown'/'pointermove'/...)` on nykyinen eleiden sisääntulo.
- Yhden sormen veto kiertää kameraa: azimuth/elevation.
- Kahden sormen ele käsittelee zoomauksen ja panoroinnin sekä rebasesi orbit-eleen.
- Napautus käyttää `pickPart(clientX, clientY, isTouch)`- ja raycast/BVH-polkuja.
- Dynaaminen kohdistus on `window.AstralCP198DynamicCamera`-rajapinnassa: tilan luku, eleiden ohjaus, pysäytys ja reset.
- `requestRender()` yhdistää renderöintipyynnöt yhdeksi requestAnimationFrame-kutsuksi.
- `resize()` sovittaa canvasin pikselitiheyden laatutilan, näytön koon, kosketuskuorman ja pikselibudjetin mukaan.
- Gyro on kytketty nykyiseen kameran kulmatilaan. Sen käyttö ja oikeudet pysyvät nykyisen moottorin omassa hallinnassa.
- Liitutaulun `AstralCameraD08e` on erillinen maailman koordinaatiston kameramoduuli ja tarjoaa hyödyllisiä kulma-/suuntamatematiikan malleja, mutta se ei ole reaktorin WebGL-kameran toteutus eikä sitä saa sekoittaa kammion nykyiseen kameraan.

## 2. Jo olemassa oleva lisäpiirtorajapinta

`window.AstralF2WNative` on todellinen esimerkki lisäpiirtopassista nykyisen rendererin sisällä:
- käyttää alkuperäistä canvasia, GL-kontekstia, shaderia, kameraa ja MVP-matriisia;
- luo lisägeometrialle erilliset position-/normal-bufferit;
- piirtää ne samassa renderöintikierrossa;
- pitää lisägeometrian erillään reaktorin scene-listasta, fysiikasta ja poimintatiedoista;
- tarjoaa `importScene`, `show`, `clear` ja `getStatus`-toiminnot.
- Sen nykyinen X-ray-tyyppinen lisäpassi muuttaa joitakin GL-tiloja (depth test/mask ja uniformit), joten seuraava yleinen lisäpassi tarvitsee eksplisiittisen GL-tilan talteenoton ja palautuksen. Pelkkä `enable(DEPTH_TEST)` ei riitä, jos muut tilat ovat voineet muuttua.

Reaktorin renderöintikierros kutsuu `f2wDraw()`-lisäpassin alkuperäisten komponenttien ja muiden visuaalisten passien jälkeen. Tämä on ensisijainen laajennuskohta yhteisille hahmoille ja objekteille.

## 3. Nykyisen Pupupelin ero

Pupupelin `game.js` luo oman `pupu-world`-canvasin WebGL 1 -kontekstilla, oman shader-ohjelman, omat mesh-puskurit, omat draw-funktiot ja oman render loopin. Nykyinen peli piirtää hahmojen osia ellipsoidipohjaisina osina; yhteinen kolmioverkko-/animaatioruntime ei ole vielä tämän piirron täysi ensisijainen polku.

Tämä tarkoittaa, että moottoria ei ole vielä yhteiskäytössä. Pelkkä moduulin lataaminen tai kameraohjeen kopiointi ei täytä käyttäjän päätöstä. Pupupelin vanha renderer on poistettava vasta, kun yhteinen nykyisestä kammion moottorista johdettu runtime on validoitu ja fallbackin poistolle on hyväksyntä.

## 4. Täydellisen yhteisen 3D-käytön vaatimuslista

Yhteisen moottorin julkisen sopimuksen on katettava:
1. WebGL-kontekstin luonti, alustus, virhetilat ja kontekstin menetys/palautus.
2. Kolmioverkot: position, normal, UV, indeksit (16/32-bit rajoitukset WebGL 1:n laajennusten mukaan), osat ja materiaaliviitteet.
3. Materiaalit: perusväri, alpha/blend, roughness/metallic-sovitus nykyiseen shaderiin, tekstuurit ja UV-näytteistys.
4. Muunnokset: object/world/view/projection; skaala, kierto, siirto ja hierarkia.
5. Valaistus ja varjostus nykyisen moottorin kanssa yhteensopivasti.
6. Syvyys, läpinäkyvyysjärjestys, culling, clipping sekä lisäpassien GL-tilan turvallinen palautus.
7. Animaatio: CP06d-F yhteinen animaation näytteistys ja CPU-skinnaus, dynaamisten bufferien päivitys. GPU-skinning on myöhempi nykyisen shaderin laajennus vain mitatun tarpeen perusteella.
8. Kamera: nykyinen orbit, pinch-zoom, pan, kohteen säilytys zoomissa, valinta, reset, gyro ja kontekstikohtaiset rajat.
9. Objektin valinta/raycast ilman reaktorin BVH:n tai fysiikan muuttamista; pelin valinta käyttää omaa pelimaailman osumadataa samalla matemaattisella kamerarajapinnalla.
10. Renderöinnin elinkaari, resurssien vapautus, budjetointi, laatu-/DPR-säätö, mobiilisuorituskyvyn mittaus.
11. Laajennuspassit, joiden scene data, materiaalit ja render-state ovat erillään muista passeista.
12. Objektikategoriat: elävät hahmot, ajoneuvot, kiinteät objektit, ympäristöhahmot ja kootut ympäristöt.

**WebGL-rajauksen tarkennus:** nykyinen moottori on WebGL 1. "Täysi WebGL-käyttö" tarkoittaa tässä koko tarvittavan 3D-ominaisuusjoukon käyttöönottoa nykyisen WebGL 1 -moottorin päälle, ei automaattista siirtymistä WebGL 2:een. WebGL 2 -ominaisuudet voidaan arvioida erillisenä valinnaisena parannuksena myöhemmin; WebGL 1 fallback säilyy, kunnes mobiililaitteiden tuki on testattu.

## 5. Yhteinen rajapintasopimus (tavoitetila)

- `createAstralRenderer({ canvas, profile, contextAttributes })`: alustaa nykyisen moottoriperheen sivukohtaisen kontekstin.
- `renderer.getCapabilities()`: palauttaa WebGL-version, attribuutit, laajennukset, tekstuurirajat ja indeksituen.
- `renderer.uploadMesh(meshPacket, materialTable)`: validoi ja lataa kolmioverkon; ei muuta lähdepakettia.
- `renderer.updateMesh(meshHandle, positions, normals)`: päivittää dynaamisen CPU-skinnausgeometrian.
- `renderer.drawPass(passDescriptor, cameraState, sceneState)`: suorittaa eristetyn lisäpassin ja palauttaa GL-tilan myös virhetilanteessa.
- `renderer.releaseMesh(meshHandle)` / `renderer.dispose()`: vapauttaa kaikki GL-resurssit.
- `camera.createState()`, `camera.applyGesture()`, `camera.getMatrices()`, `camera.focus()`, `camera.reset()`: sama kameramatematiikka ja elepolitiikka eri sivuilla.
- `renderer.getStatus()`: aktiivinen context, shader, buffer count, draw calls, triangle count, frame time, DPR, context-loss tila ja viimeisin virhe.

Nämä ovat tavoiterajapinnan nimiä, eivät väite jo olemassa olevista funktioista. Toteutuksessa nykyiset kammion funktiot kääritään tähän sopimukseen mahdollisimman pienin muutoksin.

## 6. Turvallinen toteutusjärjestys

- **G1 – valmis lähdekartoitus:** tämä dokumentti; ei rendererin muutoksia.
- **G2 – nykyisen kammion ytimen eriytys:** ota nykyinen shader-, bufferi-, matriisi-, kamera- ja elelogiikka yhteiseen ylläpidettyyn moduuliin. Reaktori käyttää samaa moduulia ennen kuin Pupupeli kytketään siihen. Säilytä vanha canvas, shaderin nykyiset erikoisuniformit ja kaikki kammion toiminnot.
- **G3 – yhteinen yleinen mesh/material-pass:** UV-/tekstuurituki, alpha/culling ja GL-tilan palautus hallitusti nykyisen shaderin laajennuksina. Ei muutoksia fysiikkaan, poimintaan tai reaktorin scene-listaan.
- **G4 – Pupupelin siirto:** peli käyttää samaa renderer-/camera-ydintä. Siirto tehdään rinnakkaisessa QA-haarassa, vanha renderöinti on väliaikainen palautuspolku.
- **G5 – hahmot ja objektit:** yhteiset mesh-paketit, CP06d-F animaatio-runtime, CPU-skinnaus ja dynaamiset puskurit; sitten UFO/hai/ympäristöjen omat descriptorit.
- **G6 – visuaalinen ja mobiili-QA:** reaktorin regressiot, Pupupelin hahmot, materiaalit, UV-tekstuurit, kamera, ohjaus, suorituskyky ja context-loss. Vasta hyväksytyn version jälkeen vanha Pupupeli-renderöijä voidaan poistaa.

## 7. G1:n tila

- Lähdekoodin rajapintakartoitus: valmis tämän haaran tiedostoista.
- Reaktorin alkuperäinen WebGL-konteksti ja renderöintiputki: tunnistettu.
- Reaktorin kamera- ja elepolku: tunnistettu.
- Lisäpiirtopassi: tunnistettu.
- Pupupelin rinnakkainen WebGL-putki: tunnistettu.
- UV-tekstuurit, yleinen objektimuunnos, materiaalien täysi sopimus, GL-tilan turvallinen palautus ja context-loss: vaativat yhteisen moottorin laajennusta.
- Selain-/puhelinvisuaalinen QA: tekemättä.
- Tuotanto: muuttamaton.

G1 ei siis tarkoita, että täysi WebGL-käyttö olisi jo päällä Pupupelissä. Se on rajapintojen kartoitus ja toteutuksen lähtökohta.
