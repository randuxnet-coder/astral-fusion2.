# BUG-CAM01 / UI04 — 2026-11-26

User mobile feedback: UFO scene opens but overlapping top/bottom menus and floating UFO/circus controls obstruct the 3D workspace. Touch validation deferred by user until controls are readily accessible. Device model not confirmed. Screenshot confirms layout issue, not gesture behavior.

## Agreed priority
1. Reuse shark-pool simplified UI and existing UI01c/UI03 coordinator across the chalkboard, starting with UFO and animation contexts. No parallel menu controller.
2. Default to clear 3D workspace; contextual controls only; one independent menu at a time; accessible close/back and camera; preserve all existing tools and intentional route recording.
3. Validate portrait/landscape, menu reachability and no overlap; then resume BUG-CAM01 physical touch tests. Animation playback itself previously accepted.
4. Extend shared UI principles to maintenance, reactor, observatory and Tarot after board validation; before shared joint engine.

## Verified baseline
GitHub full build success run 45862662362; Vercel preview READY dpl_AEN1bEqG2kMxi7RxnUv6kyy25UDw, source 9cd6bf7c12e09fe50f893aacc88bb6a059fa8325. Production not changed by this preview. No physical gesture tests accepted yet. This note does not implement UI04 or authorize production promotion.

## UI04 acceptance gate (user approved)
Usability before feature expansion. Contextual controls, consistent navigation, discoverability, unobstructed workspace, no accidental edits, easy return. Use the existing shark-pool menu as the reference. First target UFO presentation; validate portrait and landscape on phone before expanding. Do not equate build success with usability acceptance.

## UI04a phone feedback — ba0a0c18
Preview READY dpl_DQGzNKrrvt7nm74kQ9r7kjrZAsq3. User screenshots confirm unified launcher visible in UFO scene. FAILED: Close menus does not collapse launcher; header occupies excessive viewport; legacy floating buttons and bottom drawer overlap; user reports unintended drawing persists, yellow lines visible in second screenshot. Device model not independently confirmed. UI04b: true collapsible launcher with accessible reopen, contextual legacy controls, explicit camera default and deliberate drawing activation; investigate actual gesture dispatch and route visibility independently. Do not promote UI04a. Restore prior preview 9cd6bf7c; pre-UI04 code d7f6febd. Animation playback previously accepted, no redundant validation required.

## Next release: public homepage maturity disclosure (user requested)
Add a very compact visible development status for every Astral project on the existing homepage. Explicitly state that Astral is unfinished and features may change. Cover reactor, chalkboard, animations, Tarot, 3D printing and observatory; verify current homepage inventory before implementation. Use evidence-based maturity labels, not invented completion percentages; distinguish software tests from physics validation. Preserve existing links and layout. Include in next release candidate alongside UI04b, verify mobile readability. No production deployment of UI04a.

## UI04 / MENU-CORE02 — käyttäjän hyväksymä jatkosuunnitelma 30.11.2026
- Astral mukautuu käyttäjään: käyttäjä muokkaa työympäristöään eikä vain projektin sisältöä. Yksi yhteinen valikkojärjestelmä, ei rinnakkaisia ohjaimia.
- Nykyisen alavalikon paikalle yksirivinen sivusuunnassa vieritettävä ohjauspaneeli. Koko toimintojen nimet, selkeä vieritysvihje ja esteettömät kosketuskohteet. Käyttäjä voi tarkoituksellisessa muokkaustilassa vaihtaa toimintojen järjestystä nuolilla ja/tai vetämällä; tavallinen vieritys ei muuta järjestystä. Oletusjärjestyksen palautus, ei toimintojen katoamista. Pysyvät toimintotunnisteet, järjestys säilyy kielenvaihdossa, työympäristöasetukset erillään projektipaketeista. A/B-työkalupalkkien olemassa olevaa periaatetta hyödynnetään.
- Löydettävyys: toiminnon löytää ilman ennakkotietoa, nimi/ohje kuvaa vaikutuksen, toiminnasta näkyvä palaute, helppo paluu, yksi sulkemispainike. Esiasetuksen valinta ja erillinen käynnistys hyväksytty, käynnistys pysyvästi näkyvillä. Ei piilotettuja välttämättömiä valikkoja.
- Järjestys: 1 kahden nopan esiasetus, 2 animaation kameran vaste (mittaa pysäytetty/toisto × apuikkuna kiinni/auki), 3 muokattava yksirivinen alavalikko, 4 löydettävyys/yhdenmukaisuus, 5 fyysinen puhelintesti, 6 soveltaminen muihin Astralin osiin. Oletus vapaa kamera lukitulla horisontilla. Ulkoisessa selaimessa apuikkunan siirto ja koko hyväksytty. Ei valojen tai heijastusten laajennusta.
- Ajo 518: lähdetarkistukset läpäisty, integraatio keskeytyi kahden nopan esiasetuksen valmiustarkistukseen; aiemmat valikko-, kamera-, XYZ- ja yhdistetyn noppakohtauksen testit läpäisty. Ei fyysistä kokonaishyväksyntää. Suunnitelma ei muuta tuotantoa.

## CAMERA-PERF02a / MENU-ORDER01–02 — 30.11.2026
- Ajo 526 https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46404180983: T2 PASS, CPU-vasteen mediaanit 0,2/0,5/0,3/0,6 ms; shader-haut 0, geometriarakennukset 0/0/16/16. Vertailu aiempaan ajoon suuntaa antava, ei fyysisen laitteen mittaus. Palautuspiste c7d9401c.
- Ajo 528 https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46407428114: MENU-ORDER01 PASS täydet nimet, järjestys, uudelleenlataus, oletusten palautus; T2 PASS, T3 ohitettu. Tarkistuspiste 73ba4de8.
- MENU-ORDER02: vain ohjauspaneelin juurivalikoiden järjestys tallennetaan erilliseen esikatselun selainprofiilin asetukseen. Ei projektien tai muiden tallennusten eristyksen purkua. Uudet testit: riippumaton englanninkielinen välilehti, uusi selainkonteksti palautetulla alkuperätallennuksella, suomenkieliset täydet nimet ja vaakavieritys muuttamatta järjestystä. Tulos vielä avoin. Ei tuotantopäivitystä eikä fyysistä puhelinhyväksyntää.

## Julkaisukäytäntö — käyttäjän päätös 30.11.2026
- Aiempi itse asetettu enintään viiden julkaisun päiväraja ja kuuden tunnin julkaisuväli on kumottu. Esikatselujulkaisut tehdään tarpeen mukaan, ilman keinotekoisia päivä- tai aikavälirajoja. Peruutetut ajot eivät muodosta omaa julkaisukiintiötä.
- GitHubin välitallennukset ja testit jatkuvat normaalisti. Vercelin ja GitHubin todellisia palvelurajoja noudatetaan. Tuotantoversiota ei muuteta ilman käyttäjän lupaa. Testaus- ja palautuspistevaatimukset säilyvät.
- Tämä päätös korvaa kaikki aiemmat ristiriitaiset projektin julkaisuaikatauluohjeet.

## MENU-BOOT01 — puhelintestin hylkäys 30.11.2026
- Ajo 530 PASS (https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46410960485); esikatselu dpl_2uo2GHaKihu6xinfKFujYUtUvyc9 READY ja palvelimen HTML sekä ui01c.js sisältävät MENU-ORDER02. Fyysinen puhelin näyttää vanhat Gyro/Sormi-ohjaimet, tyhjän taulun ja lataustekstin. Hylätty; tarkka syy ei vielä varmistunut. Älä pidä READY-tilaa puhelinhyväksyntänä.
- MENU-BOOT01: valikko ja hyväksytty grafiikka alustetaan DOMContentLoaded-vaiheessa, ei kaikkien resurssien window.load-tapahtumasta. Vain eristetyssä yhtenäisessä esikatselussa näkyy käynnistyspeite, joka poistuu kun valikko, grafiikka ja 3D ovat valmiit; virheessä näkyvät uudelleenlataus ja rajatut käynnistystiedot. Uusi viivästetyn resurssin regressiotesti. Ei muutoksia XYZ-geometriaan tai tuotantoon. Tarkka puhelinvirhe ja uusi CI avoinna.

## FIRSTPAINT03 / MENU-BOOT01b — käyttäjän vaatimus 30.11.2026
- Vanha liitutaulun tausta.webp poistetaan nykyisestä lähteestä, manifestista, rakennuksen suojattujen tiedostojen listasta sekä valmiista julkaisusta; ei enää ehdollista palautuskoodia. Uusi hyväksytty menu-core02-approved.webp, pupugrafiikka ja observatorion oma tausta säilytetään. Aiemmat Git-historiat säilyvät palautuspisteinä.
- Ajo 534 hylättiin viivästetyn resurssin testissä: valikko odotti puuttuvaa policy-rajapintaa. Valikon deferred-skripti voi suorittua document.readyState=interactive ennen myöhempää UI02a-policy-skriptiä. MENU-BOOT01b odottaa DOMContentLoaded-vaiheen tai käyttää load-varmistusta; testiin lisätty epäonnistumisen diagnostiikka. Käyttäjän fyysisen laitteen varsinainen käynnistysvirhe edelleen avoin. Ei tuotantopäivitystä.

## MENU-ROW03 — fyysinen palaute 30.11.2026
- FIRSTPAINT03 ajo 536 PASS; puhelimella uusi hyväksytty grafiikka ja 3D-liitutaulu avautuvat. Käyttäjä hylkäsi alavalikon: kaksi riviä, ylimmän rivin Kamera oli tilateksti, järjestäminen ei löydettävissä. Käyttäjä pyysi 2D/3D-vaihdon alarivin viimeiseksi.
- MENU-ROW03: yksi vaakavieritettävä alarivi, näkyvä Järjestä ensimmäisenä, juurivalikot käyttäjän järjestyksessä, Työkalut/pikakomennot avautuvat samalle riville, Valmis tilanteen mukaan ja olemassa oleva 2D/3D-vaihto viimeisenä. Ei ylimääräistä Kamera-tilariviä. Järjestä avaa suoraan saman yhteisen valikon järjestysmuokkauksen; ei uutta rinnakkaista valikkoa. Testit: kuusi näyttökokoa, yksi geometrinen rivi, 44 px kohteet ja todellinen osumatesti vierityksen jälkeen, järjestys ja kielenvaihto. CI ja fyysinen hyväksyntä avoinna. Tuotanto ei muutu.

## PUBLIC-SCENE-ROUTES01 — käyttäjän puhelinpalaute 30.11.2026
- Julkinen etusivu a0a12790 / dpl_MTrJxrUGvUk8TTmp5oxzZA6dJTAf READY, alias astral-fusion2-alfa.vercel.app vahvistettu. Uusi 3D-liitutaulu dcdafc3e hyväksytty käyttäjän puhelintestissä; etusivulta avautuva eristetty testityötila.
- HYLÄTTY: etusivun Taikurin talo -kortti avaa edelleen /liitutaulu/?view=3d&astralAloitus=taikurintalo vanhassa tuotantotyötilassa. Käyttäjän kuvassa vanha pupukehys, 2D/3D/Animoi/Mallit-ylävalikko, päällekkäiset huone-, kamera- ja animaatio-ohjaimet sekä vanha alavalikko. UFO-kortilla sama vanha reititysperiaate (astralAloitus=ufo-nouto), mutta fyysinen UFO-testi ei tehty.
- Olemassa olevat MENU-ROW03-reitit view=3d&menuCore=1&menuSkin=1&astralPreset=house tai ufo palauttavat HTTP 200 ja oikean yhtenäisen käynnistyskoodin; varsinainen kohtauksen käynnistys käyttää Esiasetukset/Käynnistä-toimintoa. Ei vielä fyysistä vahvistusta näille reiteille. P0: yhdenmukaista julkiset kohtauslinkit niin, että avattu kohtaus käyttää samaa hyväksyttyä valikkoa; varmista suora alustus, eristetty tallennus, paluu ja 2D/3D. Tarkasta myös seikkailu, huolto ja observatorion maastoreitit erillisinä. Älä korvaa vanhoja tallennuksia tai muita moduuleita. Ei tuotantopäivitystä tässä tarkastuksessa.

## PUBLIC-SCENE-ROUTES01 / EDU01 — hyväksytty suunnitelma 30.11.2026
- Etusivun talo- ja UFO-testit ohjataan samalle MENU-ROW03-kuorelle. Erillinen sceneLaunch=1 käynnistää vain valmiin native preset -toiminnon tyhjässä eristetyssä työtilassa, ei muuta geometriaa eikä käynnistä uudelleen olemassa olevaa työtä. Suora reittitesti molemmille. Seikkailun ja huollon erikoisreitit eivät kuulu tähän automaattikäynnistykseen.
- EDU01-PREP alkuperäinen kaksikielinen opas palautettu tiedostosta astral-verkko-opas.html; lähdetiedosto home/astral-verkko-opas.html. Sijoitetaan kohtauskorttien jälkeen ennen huolto-ohjeita omana linkkinä. Julkinen päivitys vasta kun reittitesti ja julkaistavat osoitteet varmistettu.

## UI-WORKSPACE01 — hyväksytty kokonaisuus, ensimmäinen palautuspiste
- Kamera: pan 25–1000 %, oletus 250 %, muut herkkyydet ennallaan. Ryhmän pivot oletuksena piilossa, näyttöasetus ei muuta XYZ:tä. Esiasetusten juuripainike avaa suoraan varsinaisen katalogin uudessa kuorissa.
- A/B/otsikko: nykyinen pitkä painallus avaa palkin asetukset; yksittäisen toiminnon pitkä painallus näyttää vain saman paneelin info-alueella kuvauksen ja käyttöpaikan, ei suorita toimintoa. Palkkiasetukset tallennetaan origin-tasolla. B:n oletuksia laajennettu hahmoihin, reitteihin, niveliin ja aikajanaan. Kamera-valikkoon pivot ja hahmon valinta, Mallit-valikkoon Lisää hahmo.
- Hahmonvalinnasta reitti olemassa olevaan animaattorin lisää mallia -kirjastoon. Avoinna: kaikkien hahmojen kattava suodatettu kirjasto, tähtäinristikkosijoitus ilman ennenaikaista lisäystä, yleinen hahmon kohdistus ja ei-animoidut hahmot, kattava työkalujen inventaario, haku/aktiivisen työkalun korostus ja profiilien vienti. Ei tuotantopäivitystä; regressiotestit käynnistetään.

## UI-WORKSPACE02 — 30.11.2026
- Run 544 source-checks PASS, integration-build FAIL: native clock had already inserted importOpening09 into animator API anchor. Corrected exact anchor; no browser test yet.
- Approved visible long-press hints in A/B/title normal menus and configuration; general hints toggle stored separately across project contexts, per-tool descriptions remain. Search added over registered names, descriptions and use locations; existing command IDs retained. Still open: complete actor catalog + safe preview placement, exhaustive tool inventory, settings export/import, physical test. Production untouched.

## UI-WORKSPACE02a — run 546
- Source-checks and integration build PASS. Browser test stopped at line 1001: old six-root loop expected the generic shared panel even for Esiasetukset. New approved direct catalog opens instead; no browser JS errors reported. Updated regression to verify five shared root toggles plus one real preset dialog, single close, canvas release, unchanged camera/world, in all six viewports. Also updated B-default route description assertions and added hint visibility round-trip. No application changes in this checkpoint; new browser run needed to confirm behaviour. Production untouched.

## UI-WORKSPACE02b — run 548
- Source/build PASS. PRESET-DIRECT01 and panel dismissal PASS portrait 393×873. Search failed at canonical Finnish 'kiertokeskus': the description contains inflected 'kiertokeskuksen', not the exact nominative substring. Added explicit FI/EN search aliases for pivot and actor selection, keeping existing command IDs; extended browser checks to 'keskipiste', 'keskus', 'XYZ'. All other tests remain enabled. Production untouched.

## UI-WORKSPACE03a — settings transfer checkpoint
- Run 550 PASS source/build/browser; 41 bilingual descriptions, direct preset catalog at six viewport sizes, camera sensitivity and tool help. Physical acceptance pending.
- Added versioned UI-only JSON export/import in all three toolbar configuration panels. Whitelist schema and known command/root IDs, rejects project fields, validates ranges, requires confirmation, writes five preference keys as a batch, refreshes active UI without reload; camera preferences share origin store with other UI preferences. Browser import regression added. No production changes.
- Placement audit: prior PLACE01 preview/crosshair factory currently bound to sharkTest+placeTest; must reuse transform/support and native render integration, generalize scope and ownership before unifying actor library. Do not insert permanent geometry prior to confirmation. Actor placement remains open; no new parallel renderer.

## UI-WORKSPACE03b — shared native actor placement, first integration
- Run 552 PASS (source, build, browser import rejects invalid schema and preserves project). Return point ca101672.
- Reused native PLACE01 state, transform, renderer preview and commit, not a second geometry engine. Generic isolated 3D scope supports existing rabbit, assistant, magician and dragon factories. Unconfirmed preview never enters strokes; confirm creates native group and stable per-placement actor ID, cancel discards preview. Existing shark route unchanged. Added ordinary board regression for preview/cancel and two independent rabbits; not yet run.
- Open: connect the common user-facing catalog and crosshair gesture/controls to this API; selection of non-animated actors, automatic selection after addition, other character factories (cat, shark, UFO etc.) and contact/overlap verification. No phone or production change.

## UI-WORKSPACE03c — common picker and placement control integration
- Run 554 source/build/browser PASS; native preview/cancel and two unique rabbit groups confirmed. Stable return point 03feeba1.
- Both Lisää hahmo and Valitse hahmo lead to the same native character drawer, which now lists recognized static actors as well as animation entries. Added Focus and catalog controls. Native PLACE01 placement row replaces ordinary dock during preview; existing free-camera gesture handler handles single touch placement and two-finger camera, with explicit camera toggle, numeric X/Z/Y, size and heading, confirm/cancel. No separate 3D renderer or alternate insertion path. Added actual UI opening/list/cancel regression. Still need physical touch, all model factories, collision/support, and static-eye/follow tests; no production changes.

## UI-WORKSPACE03c1 — run 556 failure
- Source/build PASS. Existing UI, dice, projection, camera performance, direct scene route and preset tests PASS. New actor picker listed both static rabbits, and add opened native placement; failed at test line 2568 because camera root was still visible. Cause confirmed in source: actual bar ID menu-core01-bar but new placement CSS used menu-core02-bar. Fixed selector, reset scroll at placement entry and strengthened regression to require exactly the placement row visible and normal roots restored on cancel. No test disabled, no old UI restored. Await fresh CI. Production untouched.

## UI-WORKSPACE03d — expanded placement and surface tests
- Run 558 fully passed source/build/current browser suite; accepted checkpoint b87c5dad. Historical suite skipped; no physical Android test.
- Added existing native shark factory as fifth placeable model (geometry only; swimming remains its original water-dependent tool). Added reference selector terrain/air/absolute Y/construction surface to shared single placement row. Existing native transform checks ground contact; clearance exposed for tests. Added conservative AABB rejection between independently placed character groups; not full mesh collision and not arbitrary house/scene collision. Preview stays visible but confirm is disabled for overlaps. Tests cover no writes on overlap rejection, shark ground contact, actual touch selection and cancel. Cat JSON file absent from full source tree and previous preview asset HTTP 404; not exposed as broken button. Puppet, cat recovery, UFO and remaining model integration open. Production unchanged; tests pending.
