# Astral shared 3D object gallery — CP06

Date: 2026-12-06  
Branch: integration/liitutaulu-pupupeli-bridge01  
Status: **CP06c PASSED — 84/84 tests; integrated QA build passed**

## Goal

Extend the shared, versioned character library into a shared 3D object catalog without forcing all assets into a living-character rig or control model. Liitutaulu remains the authoring/editing owner; Pupupeli remains the owner of game physics, input, navigation and runtime behavior. Both projects remain independently buildable.

## Object classes

1. **Living characters** — Pupu, Kettu, Käärme, Lohikäärme, Taikuri and Avustaja. May use skeletons, skinning, animation, AI and player control.
2. **Vehicles** — UFO first. Vehicle motion is independent of biological locomotion and supports free 3D flight, hover, speed, turning and landing through declared capabilities.
3. **Fixed props** — static objects by default; may expose interaction or an explicit movable capability.
4. **Environment characters** — autonomous creatures such as Hai; may swim, navigate, use AI and optionally accept player control.
5. **Environments** — composed areas such as Haiallas, with geometry, boundaries, physics volumes and references to contained objects.

## Shared descriptor contract

games/astral-chase/shared-object-catalog.mjs defines a small versioned descriptor, not a second geometry format. Each entry declares stable ID, model ID/version, class, display name, capabilities, motion mode, control modes, physics, geometry reference/type, optional rig/material references, and environment contents. Mesh, rig, material and texture payloads remain in the existing shared model package and are referenced rather than duplicated.

The validator rejects class/capability mismatches, vehicle-flight on non-vehicles, controllable static objects, missing model references, invalid controls and malformed environment references. It does not yet migrate existing character packets or connect the catalog to the live gallery UI.

## CP06a scope and result

- Added the object-class taxonomy and descriptor validator.
- Added tests for living characters, free-flight vehicles, fixed props, composed environments, invalid capability combinations and descriptor creation.
- No existing character, game control, saved model or runtime renderer is changed.
- The catalog module is included in the independent Pupupeli/QA build copy list and guarded by the build contract test.
- GitHub Actions push run 408 and pull-request run 409 passed: 66/66 tests, syntax checks, QA01b 145/145 resources, zero missing/external resources, zero build network fetches; integrated QA build passed.
- No browser/device QA or production deployment is claimed.

## Incremental implementation sequence

- **CP06a — Descriptor and taxonomy:** define object classes and validate descriptors. (Current slice.)
- **CP06b — Catalog registry:** add stable object registration, version lookup and compatibility-approved selection; preserve previous approved versions.
- **CP06c — Existing character adapters:** register Pupu first, then Fox, Snake and Dragon without changing their active runtime paths.
- **CP06d — Wizard and Assistant:** audit existing source assets, then register only after their model/rig/material references validate.
- **CP06e — Vehicle capability:** implement generic vehicle movement contract, then register UFO and add free-flight controls in Pupupeli.
- **CP06f — Environment composition:** register Shark independently, then define Shark Pool as a composed environment referencing the shark and pool assets.
- **CP06g — Integration acceptance:** independent builds, import/export, version rollback, browser visuals, performance and device checks.

## Scope discipline

Only one checkpoint is active at a time. Each checkpoint has a narrow deliverable, explicit tests and a report separating implemented, automated-tested, browser-tested, device-confirmed and published status. Do not start the next checkpoint until the current one is validated. Do not modify production, merge the development branch, change aliases or deploy without explicit user approval.


## CP06b — versioned registry and first Pupu candidate — 2026-12-06

- Added `games/astral-chase/shared-object-registry.mjs`, a storage- and renderer-neutral registry layered over the CP06a object descriptor. It tracks stable object IDs, immutable version records, asset references, deterministic content checksums, candidate/approved/superseded states, approval history and registry revision.
- Added explicit staging, compatibility-gated approval, approved-version lookup and rollback operations. A candidate is never returned as the approved version; a failed compatibility check leaves the registry unchanged. Rollback changes the approved pointer without deleting either model version.
- Added guarded persistence helpers for same-origin storage: schema validation, readback verification, previous-registry backup and validated restore. The registry stores references and checksums, not a second copy of the geometry/rig/material payload.
- Added the first Pupu gallery record as a candidate fixture using stable ID `astral-pupu` and the existing shared Pupu mesh storage reference. It is not marked approved and does not change Pupupeli's active renderer or current saved model.
- Added registry tests for empty state, Pupu candidate registration, duplicate/non-increasing versions, invalid assets, compatibility-gated approval, non-activation of new candidates, rollback, checksum stability and persistence recovery. Also verifies that rollback is refused when only one version has been approved.
- Added the registry module to the independent Pupupeli build list and added CI syntax/test/build-contract coverage.
- **Verified:** GitHub Actions push run **420**, commit `d39c1769cbc55acb91ea6dc4428ded717457fbff`: **78/78 tests**, syntax checks, QA01b **145/145** resources, zero missing/external resources, zero build network fetches; integrated QA build passed. No deployment.
- **Scope boundary:** no live gallery UI, no Pupupeli runtime lookup, no Liitutaulu save-path change, no other character/object registration, and no browser/device QA in this checkpoint.
- **Next:** CP06c will connect only the existing Pupu packet to the registry in a non-activating development path.


## CP06c — actual Pupu packet adapter and explicit candidate registration — 2026-12-06

- Added `createPupuGalleryDescriptor()` and `stagePupuRuntimePacket()` to the registry adapter. They accept only the actual shared-character packet schema, stable identity `astral-pupu`, and the existing model ID `astral-pupu-anatomy`. The registry version is monotonically assigned independently of the runtime packet's internal version field.
- Added `registerStoredPupuRuntimePacket()`: reads the existing `astral.character.shared-mesh.pupu.v1` packet from same-origin storage, validates the complete mesh/rig/material/skin contract, stages a candidate, persists the registry with backup/readback verification, and verifies the packet checksum again.
- Registry records store only a stable asset reference and deterministic content checksum; they do not duplicate the large mesh packet. `verifyPupuGalleryAsset()` detects missing, invalid or changed source packets. Identical content cannot be registered twice; changed content receives the next gallery version.
- Added an explicit Liitutaulu button **“Rekisteröi galleriaan ehdokkaana”**. It is separate from “Tallenna ja päivitä pupupeliin”. Registration never approves or activates a version and does not change Pupupeli's renderer or current model.
- Updated the Liitutaulu asset manifest for the changed D16ZR script and added independent build-contract coverage.
- **Verified:** GitHub Actions push run **437**, commit `9d292785fc93eafd97890e23b09725c5075a7c97`: **84/84 tests**, syntax checks, asset manifest/QA01b **145/145** resources, zero missing/external resources, zero build network fetches; integrated QA build passed. No deployment.
- **Still open:** browser and phone interaction tests for the new Liitutaulu button and same-origin registry persistence. No visual or device QA is claimed.
- **Next:** CP06d audit/register Fox, Snake and Dragon one at a time; each requires its own packet adapter and compatibility tests. Do not mix in Wizard, Assistant, UFO or Shark yet.


## CP06d-A — Kettu: lähdemallin yhteensopivuusauditointi — 2026-12-06

- Aloitettu CP06d vain Ketulla. Käärmeen ja lohikäärmeen siirtoa ei aloitettu.
- Lisätty `games/astral-chase/fox-gallery-audit.mjs`, joka tarkastaa Liitutaulun kettukirjaston todellisen tallennusrakenteen: XYZ-pisteet, reunat, yksilölliset lähdetunnisteet, nivelten nimet ja vanhempi–lapsi-sidokset, materiaalit sekä lähdeluurangon hierarkian.
- Auditointi käyttää Kettu-mallin todellista `buildFoxCharacter()`-luurankoa ja `toLiitutauluFoxStrokes()`-geometriaa. Se ei rakenna synteettistä esimerkkihahmoa eikä muuta olemassa olevaa tallennusta.
- **Tärkeä yhteensopivuushavainto:** nykyinen Kettu-kirjasto tallentaa osat kolmen ortogonaalisen XYZ-rengasjoukon ja reunojen avulla. Tallennetuissa osissa ei ole kolmioindeksejä/pintakolmioita. Siksi nykyistä Kettu-pakettia ei saa vielä rekisteröidä yhteisen mesh-gallerian hyväksyttävänä mallikandidaattina eikä nimetä jatkuvaksi kolmioverkoksi.
- Auditointi palauttaa erikseen rakenteellisen kelpoisuuden ja rekisteröintivalmiuden. Kelvollinen XYZ-/rig-/materiaalipaketti voi olla rakenteellisesti kunnossa mutta silti estetty rekisteröinniltä, kunnes todellinen kolmioverkkogeometria on rakennettu.
- Lisätty kolme testiä: kanonisen lähteen rakenteellinen eheys, kolmioverkon puuttumisen aiheuttama rekisteröintiesto sekä virheellisten pisteiden/nivelten/materiaalien hylkäys.
- Auditointimoduuli lisätty itsenäisen koonnin jaettuun tiedostolistaan, syntaksitarkistukseen ja CI-testiajoon. Pupu-runtimea, Kettu-runtimea, aktiivisia hahmoja tai tallennuksia ei vaihdettu.
- **Tämä tarkastuspiste ei vielä rekisteröi Kettua.** Se tekee näkyväksi todellisen esteen eikä ohita sitä nimeämällä rengasviivoja meshiksi.
- **Seuraava CP06d-B:** tuota Kettu-osista oikeat kolmioidut pintaverkot säilyttäen osien XYZ-muokkaukset, materiaalit ja luusiteet. Lisää vertailu- ja eheystestit; rekisteröi ehdokkaana vasta kun kaikki osat läpäisevät kolmioverkon tarkistuksen.
- Ei selain-/puhelin-QA:ta eikä tuotantojulkaisua tässä vaiheessa.


## Yhteinen laatuehto kaikille hahmoille ja objekteille — vahvistettu 2026-12-06

Tämä ehto koskee kaikkia nykyisiä ja tulevia malleja: Pupu, Kettu, Käärme, Lohikäärme, Taikuri, Avustaja, UFO, Hai, Haiallas sekä myöhemmin lisättävät objektit.

- Muokattava lähdegeometria, XYZ-koordinaatit, osat, tunnisteet, materiaalit, tekstuurit, nivel-/rig-sidokset ja objektin omat ominaisuudet säilytetään.
- Pelkkä pistejoukko, rengasviiva, ellipsoidikuvaus tai kapseli ei kelpaa lopulliseksi meshiksi. Mallista on muodostettava oikea kolmioitu pintageometria, jonka indeksit, normaalit, UV:t ja materiaaliviitteet voidaan validoida.
- Elävillä hahmoilla tarkistetaan lisäksi luuranko, nivelhierarkia, painotukset ja animaatiosidokset. Ajoneuvoilla, kiinteillä objekteilla ja ympäristöillä tarkistetaan niiden omat geometria-, fysiikka-, liike- ja ympäristöominaisuudet; niille ei pakoteta biologista luurankoa.
- Muunnos ei saa hävittää Liitutaulussa tehtyjä muutoksia. Jokainen lähdeversio sidotaan tarkisteeseen ja yhteensopivuustarkistukseen. Ehdokas ei korvaa hyväksyttyä mallia ennen erillistä hyväksyntää.
- Jokainen hahmo ja objektityyppi käsitellään omana pienoisvaiheenaan. Yhden mallin onnistuminen ei merkitse muiden mallien hyväksyntää.
- Automaattitestit, visuaalinen selain-/laitetestaus ja tuotantohyväksyntä ovat erillisiä vaiheita.

## CP06d-B — Kettu: kolmioidun pintageometrian rakentaja

- Lisätty `games/astral-chase/fox-gallery-mesh.mjs`. Se muodostaa jokaisesta muokattavasta XYZ-rengasjoukosta kolmioidun ellipsoidipinnan PCA-pohjaisella suunnan ja mittojen sovituksella.
- Lähteen `points` ja `edges` säilyvät muuttumattomina. Pintaverkko lisätään erillisinä `surfaceVertices`, `triangles`, `normals` ja `uvs` -kenttinä. Nivel-, vanhempi- ja materiaalitunnisteet säilyvät.
- Auditointi tarkistaa myös pintaverkon pisteet, kolmioindeksit, normaalit ja UV:t. Pelkkä `triangles`-kentän olemassaolo ei riitä rekisteröintivalmiuteen.
- Testit tarkistavat jokaisen osan pintaverkon, lähdegeometrian säilymisen, XYZ-muutoksen vaikutuksen uuteen pintaan sekä virheellisen/degeneroituneen lähteen hylkäämisen.
- Rakentaja on lisätty itsenäisen QA-koonnin tiedostolistaan. Se ei vielä kytke Kettua Pupupelin aktiiviseen renderöijään eikä rekisteröi tai hyväksy mallia.
- Seuraava vaihe: CI-tulosten perusteella tarkennetaan geometriaa ja rakennetaan Kettu yhteisen hahmosopimuksen rig-/skin-/materiaalimuotoon.

- CI-vahvistus CP06d-B: GitHub Actions run 463 läpäisi 92/92 testiä, syntaksitarkistukset ja integroidun QA-koonnin. Resurssitarkistus: 145/145, 0 puuttuvaa, 0 ulkoista, 0 build-verkkohakua. QA-koonti ei julkaissut tuotantoon.
- Rajaus: nykyinen pintageneraattori sovittaa jokaisen lähdeosien XYZ-pistejoukon ellipsoidipinnaksi ja kolmioi sen. Se säilyttää muokattavan lähteen, mutta ei vielä muodosta koko ketusta yhtä anatomisesti jatkuvaa, saumattomasti suljettua pintaa. Se ei myöskään vielä tuota yhteisen sopimuksen rig-painotettua mesh-pakettia eikä aktivoi Kettua Pupupelissä.


### CP06d-C – Kettu yhteisen hahmosopimuksen ehdokaspaketti – 2026-12-06

- Lisätty `fox-shared-character-adapter.mjs`, joka muuntaa Liitutaulun tallennetun Kettu-kirjaston yhteisen `astral.character.shared.v1`-sopimuksen mukaiseksi ehdokaspaketiksi.
- Sovitin rakentaa pintaverkot aina uudelleen tallennetuista XYZ-pisteistä; vanhaa generoituja pintatietoja ei käytetä lähteenä. Lähteen pisteet, reunat, osatunnisteet, nivel-/vanhempisidokset ja materiaalit säilyvät myös `editableSource`-osassa.
- Paketti sisältää validoitavat kolmioverkot, normaalit, UV:t, materiaalit, luurankohierarkian, kullekin verteksille normalisoidut 1–2 nivelvaikutusta, bind-matriisit sekä lähdeversion tarkisteen. Liitutaulun tallennetun XYZ-muutoksen vaikutus uuteen peligeometriaan tarkistetaan testissä.
- Animaatiokanavia ei ole vielä sidottu: Ketun nykyinen rig on tilapohjainen/proseduraalinen, eikä adapteri väitä sitä valmiiksi yhteiseksi animaatioklipiksi. Paketin `animationReady` on epätosi ja `animationBindings` tyhjä. Tämä on hyväksyntäportti, ei ohitettava huomautus.
- Pintaverkko on edelleen osakohtainen ellipsoidipohjainen pinta, ei yksi saumaton koko Ketun anatominen pinta. Nykyiset bind-matriisit käyttävät osakeskipisteisiin perustuvaa siirtosidontaa; nivelen todelliset kiertoakselit ja animaatiokanavat vaativat seuraavan tarkennuksen ennen hyväksyntää.
- Paketti validoidaan yhteistä sopimusta vasten ja sen 1,5 MB:n kokoraja tarkistetaan. Se ei rekisteröidy automaattisesti, sitä ei hyväksytä eikä se muuta Pupupelin aktiivista Kettua.
- Adapteri ja testit lisätty itsenäiseen QA-koontiin ja GitHub Actions -putkeen. Selain-/puhelinvisuaalinen QA ja tuotantojulkaisu ovat edelleen tekemättä.
- Seuraava CP06d-D: tarkenna Ketun luurangon todelliset bind-asennot ja proseduraalisten liikkeiden animaatiosidokset; tutki anatomisesti jatkuvan pinnan muodostus. Rekisteröinti ehdokkaaksi vasta näiden ehtojen ja yhteensopivuustestien jälkeen.

- **CI-vahvistus CP06d-C:** GitHub Actions run **474**, commit `266f962abece89ffff57a88669773a2fcf0ece51`: **97/97 testiä**, syntaksitarkistukset ja integroitu QA-koonti läpäisivät. Resurssitarkistus 145/145, 0 puuttuvaa, 0 ulkoista, 0 koonnin verkkohakua. QA-koonti ei julkaissut tuotantoon.


### CP06d-D – Kettu: bind-asennon matriisit todellisista pintakehyksistä – 2026-12-06

- Ketun pintageneraattori palauttaa nyt kullekin muokattavasta XYZ-geometriasta muodostetulle osapinnalle myös sovitetun paikallisen kehyksen: keskipisteen, kolme ortonormaalia akselia ja mitat.
- Yhteisen hahmosopimuksen sovitin rakentaa neutraalin lähtötilan ja muodostaa nivelten maailmakehykset näistä todellisista pintakehyksistä. Lapsinivelen paikallinen bind-asento lasketaan suhteessa vanhemman maailmakehykseen; bind-kierto muunnetaan normalisoiduksi kvaternioniksi.
- Kullekin nivelelle lasketaan käänteinen bind-matriisi maailmakehyksestä. Testi kertoo matriisin ja sen käänteisen tulon identiteetiksi kaikissa 43+ nivelessä sekä tarkistaa kvaternionien normalisoinnin.
- Painotukset käyttävät nyt samaa lähteestä johdettua nivelkeskusta ja parent-suhdetta. Tämä korvaa CP06d-C:n alustavan pelkän siirtomatriisin; se on edelleen pintakohtainen bind-ratkaisu, ei vielä valmis deformaatio-/animaatiojärjestelmä.
- Lisätty pintakehyksen akselien yksikköpituuden ja kehyksen rakenteen testit. Tallennetut XYZ-pisteet ja reunat säilyvät; pintakehykset generoidaan aina uudelleen tallennetusta lähteestä.
- Animaatiokanavia ei vielä sidota. Ketun nykyinen liike on proseduraalinen, ja seuraava vaihe on näytteistää neutraali-, kävely-, ravi-, juoksu-, hyppy-, syönti- ja ilmetilat yhteiseksi nivelkanavamuodoksi. Ennen sitä ei hyväksytä hahmoa eikä rekisteröidä ehdokkaaksi.
- Koko Ketun malli koostuu edelleen erillisistä ellipsoidipinnoista. Yhtä saumattomasti jatkuvaa anatomista pintaa ei ole vielä rakennettu.
- Ei rekisteröintiä, hyväksyntää, Pupupelin runtime-vaihtoa eikä tuotantojulkaisua.

- **CI-vahvistus CP06d-D:** GitHub Actions run **483**, commit `bdbafd664480f37247cc9a87b6d203b6a86a3e8a`: **97/97 testiä**, syntaksitarkistukset ja integroitu QA-koonti läpäisivät. QA01b: 145/145 resurssia, 0 puuttuvaa, 0 ulkoista, 0 build-verkkohakua. Ei tuotantojulkaisua.


### CP06d-E – Kettu: proseduraalisten liikkeiden yhteiset animaatiokanavat – 2026-12-06

- Lisätty `games/astral-chase/fox-procedural-animation.mjs`. Se näytteistää nykyisen `fox-rig.mjs`-luurangon todelliset tilapohjaiset/proseduraaliset liikkeet yhteisen hahmosopimuksen nivelkanaviksi.
- Ehdokaspakettiin tuotetaan neljä liikkumisklippiä (idle, walk, trot, run), kaksi toimintaklippiä (jump, eat) sekä viisi ilmetilaa (neutral, alert, curious, happy, cautious).
- Jokaisessa näytteessä on kaikille rig-nivelille sidottu sijainti- ja kiertotieto. Näytteet retargetoidaan lähderigin neutraalin paikallismatriisin ja geometriasta johdetun bind-local-matriisin erotuksena. Tämä säilyttää muokatun mallin bind-asennon; erillinen testi varmistaa, että idle-klipin ensimmäinen näyte vastaa täsmälleen bind-asentoa.
- Animaatiokanavat pakataan niveljärjestyksen mukaisiin numeerisiin taulukoihin. Yhteinen sopimus validoi klippien sidokset, ja ehdokaspaketti pysyy 1,5 MB:n sopimusrajan sisällä.
- Liitutaulun XYZ-lähdegeometria ja sen tarkiste säilyvät. Pintaverkko on edelleen osakohtainen; animaatiodatan luonti ei tee siitä yhtä jatkuvaa anatomista pintaa.
- **Tärkeä rajaus:** klipit on muodostettu ja validoitu, mutta Pupupelin runtime-toistoa, GPU-skinningiä, visuaalista liiketestiä tai mobiilitestausta ei ole vielä kytketty/todennettu. `runtimePlaybackReady` pysyy epätotena. Kettua ei rekisteröidä eikä aktivoida.
- Uusi animaatiomoduuli sisältyy itsenäiseen QA-koontiin, syntaksitarkistukseen ja CI-putkeen.
- **CI-vahvistus CP06d-E:** GitHub Actions run **512**, commit `2ba34c4238a925743dec51653ed944427d5efcc1`: **98/98 testiä**, syntaksitarkistukset ja integroitu QA-koonti läpäisivät. QA01b: 145/145 resurssia, 0 puuttuvaa, 0 ulkoista, 0 build-verkkohakua. Ei tuotantojulkaisua.
- Seuraava vaihe: liitä klippien näytteistys testattavaan Pupupelin runtime-deformaatioon erillisessä kehityksen esikatselussa; mittaa nivelten liike ja geometrian eheys. Älä aktivoi Kettua pelissä ennen visuaalista ja laitetestausta.

- **Uusimman kooditilan CI-vahvistus:** GitHub Actions run **514**, commit `2f0a6b97b01ac96d53f26a83743281dad1a09d3a`: **98/98 testiä**, syntaksitarkistukset ja integroitu QA-koonti läpäisivät. QA01b 145/145 resurssia, 0 puuttuvaa, 0 ulkoista, 0 build-verkkohakua. Ei tuotantojulkaisua.


### CP06d-F – yhteinen animaation näytteistys ja CPU-deformaatio Pupupelin pääajossa – 2026-12-06

- Lisätty yleiskäyttöinen `games/astral-chase/shared-character-animation-runtime.mjs`. Se näytteistää yhteisen sopimuksen kompaktit animaatioklipit, interpoloi sijainnit ja kiertotiedot (kvaternionien SLERP), laskee nivelhierarkian maailmamatriisit ja käänteisiin bind-matriiseihin perustuvat skin-matriisit.
- Sama moduuli deformoi kolmioverkon kärjet ja normaalit nivelpainotusten perusteella. Lähdepakettia ei muuteta; virheelliset klipit, puuttuvat nivelmatriisit ja virheelliset painotukset pysäyttävät käsittelyn virheeseen.
- Pupupelin pääajon `game.js` lataa yhteisen runtime-moduulin ja tarjoaa rajatun `evaluateSharedCharacterAnimation`-rajapinnan. Nykyisten aktiivisten hahmojen ohjausta tai renderöintiä ei vaihdettu, eikä hyväksymätöntä Kettua aktivoida automaattisesti.
- Testit tarkistavat bind-pose-matriisien identiteetin, muuttumattoman lähdegeometrian, kävelyklipin todellisen verteksideformaation, interpoloinnin, silmukoinnin ja virhetilanteet.
- **CI-vahvistus CP06d-F:** GitHub Actions run **525**, commit `850b16881b145471a1248a54aada1bdd6618bd1b`: **103/103 testiä**, syntaksitarkistukset ja integroitu QA-koonti läpäisivät. QA01b: 145/145 resurssia, 0 puuttuvaa, 0 ulkoista, 0 build-verkkohakua. Integroitu QA-koonti sisältää nyt 21 jaettua hahmo-/runtime-moduulia. Ei tuotantojulkaisua.
- **Avoinna:** selain-/puhelinvisuaalinen QA, WebGL-kolmioverkon piirtäjä, hyväksytyn version rekisteröinti ja Ketun liittäminen varsinaiseen hahmovalintaan. Nykyinen CPU-deformaatio on testattu automaattisesti, ei visuaalisesti.
- Seuraava CP06d-G: toteuta yhteisen kolmioverkon WebGL-renderöintipolku ja kytke se Pupupelin pääajoon hyväksytyn galleria-version kautta. Ehdokasta ei saa käyttää pelissä ennen hyväksyntäporttia.


### CP06d-G – renderöinti nykyisen reaktorikammion WebGL-moottorilla (suunnitelman tarkennus, 2026-12-06)

Käyttäjän nimenomainen arkkitehtuuripäätös: **ei uutta WebGL-moottoria eikä rinnakkaista kamerajärjestelmää.** Pupupelin ja yhteisen hahmogallerian 3D-renderöinti rakennetaan nykyisen Astralin reaktorikammion WebGL-moottorin päälle. Nykyisen moottorin lähde on reaktorin palautetun HTML:n osissa reactor-source/recovered/reaktori/index.html.part001 ja .part002.

Lähdekooditarkastuksessa tunnistetut uudelleenkäytettävät osat:
- nykyinen WebGL 1 -konteksti ja shader-ohjelma (initGL), kärki-/normaalipuskurit, kolmioiden piirto, perspektiivi-, look-at- ja matriisikertolaskut;
- nykyinen kamera: azimuth, elevation, distance, camera() ja sama alkuperäinen #reactor-3d-canvas-v0130;
- yhden sormen orbit-ohjaus, kahden sormen zoomaus ja pan, napautuspohjainen 3D-osan valinta, dynaaminen kohdistus sekä gyro-ohjaus;
- AstralCP198DynamicCamera-rajapinnan nykyiset tila-, ele- ja palautustoiminnot;
- AstralF2WNative-laajennuspassi esimerkkinä siitä, miten lisägeometria piirretään alkuperäisellä shaderilla, MVP-matriisilla ja samalla GL-kontekstilla ilman lisäcanvasia tai muutoksia fysiikkaan, poimintaan tai alkuperäiseen mesh-listaan.

Tärkeä tekninen havainto: reaktorin renderöijä ja kamera ovat tällä hetkellä suuren inline-skriptin suljetussa näkyvyysalueessa. Pupupeli on erillinen sivu, joten se ei voi käyttää toisen sivun WebGL-kontekstia suoraan. Siksi yhteinen toteutus tehdään **nykyisen moottorin hallittuna modulaaristamisena**, ei uutena moottorina: ensin rajataan nykyisestä toteutuksesta uudelleenkäytettävä renderöinti- ja kameraydin säilyttäen nykyinen reaktorikäyttäytyminen, sitten sekä reaktori että Pupupeli käyttävät samaa lähdekoodia ja samaa rajapintaa. Jokaisella sivulla on selaimen vaatima oma konteksti, mutta ei kahta erillistä moottoritoteutusta.

Toteutusjärjestys:
1. CP06d-G1: dokumentoi ja testaa nykyisen kammion rendererin sekä kameran rajapinnat; ota talteen muuttumattoman reaktorin vertailutaso. Ei vielä renderöinnin muutosta.
2. CP06d-G2: eriytä nykyisestä moottorista yhteinen renderer-/camera-moduulirajapinta ilman shaderin tai kameran käyttäytymisen uudelleenkirjoittamista. Reaktorin on käytettävä tätä samaa koodia ja säilytettävä yksi canvas, nykyinen poiminta, leikkaustasot, lämpökartta ja kameratoiminnot.
3. CP06d-G3: lisää samaan renderöijään eristetty objektipiirron lisäpassi. Se käyttää olemassa olevia shader-/GL-resursseja, MVP:tä, valoa ja materiaaliasetuksia. Hahmopassi ei muuta reaktorin mesh-listaa, BVH-poimintaa, fysiikkaa eikä laskentaa.
4. CP06d-G4: kytke Pupupeli samaan jaettuun renderer- ja camera-moduuliin. Peli saa oman pelimaailman kameratilan, mutta eleiden käsittely, kameramatematiikka, zoomaus/pan/orbit ja kontekstin palautus tulevat samasta moottorista. Hahmon liike ja kamera pysyvät erillisinä ohjauskerroksina.
5. CP06d-G5: syötä yhteisen hahmosopimuksen meshit nykyisen moottorin piirto-passiin. Ensimmäinen vaihe käyttää jo testattua CPU-skinnausta ja dynaamisia puskuripäivityksiä; ei lisätä toista shader-/WebGL-moottoria. Mahdollinen GPU-skinning on myöhempi optimointi vain nykyisen shaderin laajennuksena, jos mobiilimittaus osoittaa tarpeen.
6. CP06d-G6: testaa kontekstin menetys/palautus, puskurien vapautus, materiaalit, kameran eleet, valinta, suorituskyky ja reaktorin regressiot. Vasta tämän jälkeen jatketaan Kettu-ehdokkaan visuaalista hyväksyntää.

Rajaukset ja ehdot:
- Älä luo Pupupeliin uutta getContext('webgl')-/shader-/render loop -toteutusta yhteisille hahmoille. Nykyinen vanha piirto saa jäädä väliaikaiseksi fallbackiksi vain siihen asti, kun jaettu moottoripolku on validoitu.
- Älä kopioi kammion shaderia toiseen tiedostoon ja kutsu sitä uudeksi moottoriksi. Yhteinen toteutus on yksi ylläpidetty koodipolku.
- Reaktorin kameraohjausta ei muuteta huomaamatta. Orbit, kahden sormen pinch+pan, kohdepisteen säilyminen zoomissa, valinta, gyro ja palautus testataan ennen/ jälkeen.
- Hahmojen materiaalit sovitetaan nykyiseen shaderiin hallitusti. Reaktorin leikkaus-, lämpö-, portti- ja teollisuusmateriaalitoiminnot eivät saa vuotaa hahmoihin tai päinvastoin.
- CPU-skinnaus on ensimmäinen yhteensopiva ratkaisu, koska nykyinen shader ei vielä sisällä yhteisen hahmosopimuksen nivelpainoattribuutteja. GPU-skinning lisätään vain nykyiseen moottoriin ja mitatun tarpeen perusteella.
- Pupupelin kamera käyttää samaa kameraohjausydintä, mutta pelin kamera-asetukset eivät saa ohjata hahmon liikettä vahingossa. Lohikäärmeen erillinen lentosuuntatila on nimenomainen poikkeus.
- Ei tuotantojulkaisua, mergeä tai alias-muutosta ilman erillistä hyväksyntää.

Lähdekoodin tarkastus on tehty; tämä suunnitelman tarkennus ei vielä tarkoita, että renderer olisi modulaaristettu tai Pupupeli olisi siirretty siihen. Selain-/puhelinvisuaalinen QA puuttuu edelleen.
