# Astral / Fusion 2 – vertaisarvioijan ajantasainen katselmointisivu

Päivitetty 28.11.2026. Julkinen lukupiste; **ei toteutuslupa, ei toinen työjono**. Käyttäjän hyväksymä toimintamalli: riippumaton arvioija lukee lähdekoodin ja testitulokset, ei kirjoita repoon, ei käynnistä CI:tä eikä julkaise. Toteuttava agentti varmentaa havainnot, tallentaa hyväksytyt päätökset ja päivittää tämän sivun merkittävillä tarkistuspisteillä. Käyttäjä hyväksyy merkittävät suunnanmuutokset.

## Aloita tästä

| Kohde | Linkki |
|---|---|
| Uusin tässä katselmoinnissa varmennettu lähde | [ed946c0d1060607f461351d86c6dbfa61433a92b](https://github.com/randuxnet-coder/astral-fusion2./tree/ed946c0d1060607f461351d86c6dbfa61433a92b) · [CI #244](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46162375412) (blokkitestin kohdistusvaraus alla) |
| Uusin testattava ehdokas (ei vielä hyväksytty) | [47ff35ca](https://github.com/randuxnet-coder/astral-fusion2./tree/47ff35caf64516530ffc2c53b67aa5dfc36d5bdd) · OWN01b3 · [CI #250 FAIL 6/7](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46164569248) |
| Omistajuussopimus (suunnitelma) | [MENU-CORE01-OWN01](MENU-CORE01.md#menu-core01-own01--omistajuussopimus-vertaisarvio-suunnitelma) |
| Elävä eristetty kehityshaara (tarkista SHA ennen arviointia) | [fix/actor05c-camera-frame](https://github.com/randuxnet-coder/astral-fusion2./tree/fix/actor05c-camera-frame) |
| Yhteinen kehityshaara | [fix/bug-cam01, 05bad943](https://github.com/randuxnet-coder/astral-fusion2./tree/05bad943c440f3f52805fe4b00617cedb026744a) |
| Ainoa priorisoitu työjono | [ROADMAP.md](ROADMAP.md) |
| Toimintaperiaatteet | [DEVELOPMENT-PROTOCOL.md](DEVELOPMENT-PROTOCOL.md) |
| Rakennusvaiheiden kartoitus | [BUILD-DEPENDENCIES.md](BUILD-DEPENDENCIES.md) |
| Tarkistuspisteloki | [Issue #2](https://github.com/randuxnet-coder/astral-fusion2./issues/2) |
| Rakennus- ja perustyön aiempi auditointi | [Issue #1](https://github.com/randuxnet-coder/astral-fusion2./issues/1) |
| Eristetty kehitysmuutos | [PR #5](https://github.com/randuxnet-coder/astral-fusion2./pull/5) |
| Viimeisin varmennettu tuotannon lähde | [864d7fb5](https://github.com/randuxnet-coder/astral-fusion2./tree/864d7fb5b831b0b65143b0a71075d13530078999) |

Repo on julkinen, nimi sisältää loppupisteen. Main on projektimuisti, ei rakennettava sovellus. Tarkasteltava koodi on yllä olevassa SHA-linkissä. Julkinen lukeminen ei vaadi kirjoitusoikeuksia; arvioijan oma selain-/hakurajoite voi kuitenkin estää tiedostojen lukemisen. Älä päättele koodin puuttumista pelkästä README:stä. Jos lähde ei aukea, ilmoita mitä pystyt lukemaan ja mitä et. Älä pyydä käyttäjätunnuksia tai API-avaimia. Ei automaattista AI-katselmointia vielä.

## Uusin kehitystarkistuspiste – OWN01b3

**CI #250 – lopputulos varmennettu 28.11.2026:** [ajo #250](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46164569248) päättyi FAIL (browser 6/7); source/build 53/53 ja PERF 10/10 PASS. K055L:n korjaus osoitettiin toimivaksi: OWN01B3 native dock reservation lokissa dockBottom=326, statusTop=326, inlineBottom=86px, reserved=86, priority=important, parent=BODY. Aiempi #248:n dock-sijaintivirhe siis läpäistiin. Seuraava este rivi 649: `no exposed neutral input guard segment after layout settles`; 40px neutraalia guard-kaistaa ei löydetty, estettyä kosketusta ja native drawer/eraser handoffia ei suoritettu. Älä tulkitse tätä vielä kamera- tai piirtomoottorin virheeksi. Vertaisarvioinnin kohde: guardin todellinen DOM-sijainti, stacking context, näkyvyys, hit-test ja peittävät vanhat ohjaimet; selvitä täsmällinen syy ennen uutta CSS- tai syötesuojakerrosta. Tarkasta myös bodyyn siirrettyjen natiivipaneelien syöteomistajuus, koska stage.inert ei ulotu niihin. Ei uutta sovelluskoodimuutosta tässä päivityksessä. Viimeinen vihreä ed946c0d (#244, blokkitestin kohdistusvaraus); nykyinen ehdokas 47ff35ca, PR #5 Draft. Fyysinen puhelin, koko OWN01 ja muut avoimet auditoinnit edelleen kesken.

OWN01b2 902aba82 CI [#248](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46163889859) FAIL 6/7; lähde/build 53/53 ja PERF 10/10 PASS. Vaaka rivi 629 legacy dock overlaps shared status/menu area. Lokki dock y313–400, status y326–356. Lähdekoodista varmennettu juurisyy: K055L layout r() k055g-tools.js:ssä siirtää cz-dockin bodyyn ja kirjoittaa inline bottom:Math.round(l)px!important visualViewportin mukaan (12px), joka syrjäyttää pilotin CSS bottom:86px!important. OWN01b3 beee9a4f + 47ff35caf64516530ffc2c53b67aa5dfc36d5bdd: K055L säilyy ainoana bottom-kirjoittajana, lukee nykyisen koordinaattorin dockBottomReserve()-varauksen (tilarivin todellinen yläreuna) vain explicit legacy-selector-tilassa. Omistajan vaihdossa kutsutaan olemassa olevaa layoutia; poistettu kilpaileva CSS bottom. Testi vaatii todellisen inline-arvon, priorityn ja rectin ennen/jälkeen drawer-avauksen; guard-osuman, kamera/scene/world-invariantit ja native handoff säilytetty. CI #250 lopputulos yllä. Viimeinen vihreä ed946c0d (#244, kohdistusvaraus). 17/38 aiemmin testattu. Täysi OWN01, fyysinen puhelin, shark 9/12, täydellinen runtime-graafi ja historia-auditointi avoinna. Ei mergeä, taustakuva- tai tuotantomuutoksia.

## OWN01b2 (historia)

OWN01b1 ec9ea18d9c746c8dac5e5ababba32456239c4b00, CI [#246](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46163040647) FAIL kokonaisuutena: source/build 53/53 PASS, browser 6/7 PASS, PERF 10/10 PASS. Vaaka rivi 638: asettuneesta inert-canvasin alueesta ei löytynyt vaadittua yhtenäistä 40px board-wrap-kaistaa; elettä ja legacy-handoffia ei suoritettu. Lokissa vanha cz-dock rect y313–400, uusi tilarivi y326–356 ja pääpalkki y356–412. Tämä osoittaa sijaintiristiriidan; ei vielä vahvista kameran lukitusvikaa. OWN01b2 2f8c4d8c + 902aba82b872705d55576db89f6caaece97a5fc3: nykyisen uiOwner-päätöksen johdannaisena läpinäkyvä, ei-renderöivä menu-core01-input-guard natiivin board-wrapin sisään; näkyvillä vain legacy-selector-tilassa. Canvas inert ennallaan, ei uutta moottoria/valikkoa. Vanhat kontrollit säilyvät kosketettavina suojan yläpuolella; rajattu cz-dockin sijainti matalan vaakaruudun legacy-selector-tilassa uuden tilarivin yläpuolelle. Testi vaatii todellisen guard-osuman, kameran/scene/world-invariantit, dockin sijainnin, suojan poistumisen, oikean legacy-drawer/eraser-handoffin ja paluun. Vain editor-patch.mjs ja actor-ui-camera01.py muuttuneet. Uusi CI avoin. Viimeinen vihreä palautus ed946c0d (#244, blokkitestin kohdistusvaraus). 17/38 yhdistettyä komentoa testattu molemmissa asennoissa aiemmin; täydellinen OWN01, fyysinen puhelin, shark 9/12, täydellinen runtime-graafi ja historia-auditointi edelleen avoinna. Ei mergeä, taustakuva- tai tuotantomuutoksia.

## OWN01b1 (historia)

OWN01b ed946c0d1060607f461351d86c6dbfa61433a92b, CI [#244](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46162375412) SUCCESS: source/build 53/53, browser 7/7, PERF 10/10. Kamera/geometria/reitit invariantit, sulun orbit ja orientaation vapautus PASS. Käyttäjän pyytämässä lisätarkistuksessa OWN01B:n pre-hit targets board-wrap, mutta todelliset pointerdown/up target astral-d16d-open; testin estetty kosketus ei siis todista luotettavasti taustaan kohdistunutta estoa. Mahdollinen dock ResizeObserver -asettumisviive, ei varmistettu juurisyy. OWN01b1 ec9ea18d9c746c8dac5e5ababba32456239c4b00: vain tests/actor-ui-camera01.py. Varmista --dock-height ja toteutuneen dockin korkeuden vastaavuus, kaksi RAF, 40px board-wrap-kaista, todellinen pointerdown/up target board-wrap, kameran/scene/world-invariantit. Lisäksi aito legacy-drawer ja b5-3d-erase valinta: drawer ei vapauta, natiivi työkalu vapauttaa, Valmis/Kamera palauttaa. Uusi CI avoin. Viimeisin vihreä palautus ed946c0d; #244:n blokkauskokeen evidenssi rajallinen, 17/38 kytkettyä komentoa testattu. Täysi OWN01, muut natiivipaneelit, fyysinen puhelin, shark 9/12, täydellinen runtime-graafi ja historia-auditointi avoinna. Ei sovellus-, taustakuva-, merge- tai tuotantomuutoksia.

## OWN01b (historia)

OWN01a 3443040cb4ba5e1398386d29e7db2cdee0c936bd, CI [#242](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46161151394) SUCCESS: source/build 53/53, browser 7/7, PERF 10/10. Runtime legacy-selector: stage.inert=false, drawArmed=false, canvas pointerEvents auto, aito 40px kosketus x78.75 y110.515625 -> camera_changed=true; geometry/route invariantit PASS. Canvas 263->176px, stage --dock-height 0->87px. Yhteinen paneeli stage.inert=true, sulussa false; piirto ja paluu kameraan PASS. Käyttäjän OK. OWN01b 12bd590b + ed946c0d1060607f461351d86c6dbfa61433a92b: nykyisessä installMenuCorePilot-koordinaattorissa layoutPreference (initial/canvas/legacy) ja johdettu uiOwner; explicit legacy-valitsimessa vain natiivi/preview-canvas inert, aiempi inert-arvo palautetaan. Natiivin actorUiToolOwnsPointer-tieto luetaan status.explicitOwner, aktiivinen natiivi työkalu/scene/transaktio vapauttaa canvasin; suunta vaihtuu ilman pysyvää inert-porttia. Testit vaativat estettyä oikeaa kosketusta legacy-tilassa, sallittua orbitia sulussa ja orientation release; aikaisemmat regressiot säilyvät. Vain editor-patch.mjs ja actor-ui-camera01.py muuttuneet. Uusi CI avoin. Viimeisin vihreä palautus 3443040c. 17/38 kytketty ja testattu molemmissa asennoissa. Rajattu legacy-omistajuuden korjaus, ei koko OWN01:n hyväksyntä; natiivien legacy-työkalujen erilliset luovutukset, muut paneelit, fyysinen puhelin, shark 9/12, täydellinen runtime-graafi ja historia-auditointi avoinna. Ei mergeä, taustakuva- tai tuotantomuutoksia.

## OWN01a (historia)

MENU-CORE01M3 2caaaec56b004841326b0fb2c6558f6396009496, CI [#240](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46160644125) SUCCESS: source/build 53/53, browser 7/7, PERF 10/10. M3 draw/idle orbit ja reversible legacy PASS vaaka; M pysty/vaaka PASS. 17/38 kytkettyä komentoa testattu molemmissa asennoissa. Käyttäjän OK OWN01-suunnitelmalle. OWN01a 3443040cb4ba5e1398386d29e7db2cdee0c936bd: vain tests/actor-ui-camera01.py, rajatut ajonaikaiset DOM-attribuuttimuutoshavainnot, pointerdown/up/cancel, canvas/paneelien rect/display/inert/pointer-events, draw/route/animator state, käyttäjän oikea legacy-tilan canvas-ele jos vapaa 40px kaista löytyy; kameran muutos/ei kaistaa kirjataan, geometria ja reitit eivät muutu. Ei DOM-ohitusta tai tuotanto-hookeja. Uusi CI avoin. Lähtö/palautus 2caaaec5. Staattinen R/W-lähtökartta alla, ajonaikainen kirjoittajan identiteetti ei selviä MutationObserverista. Täysi OWN01 hyväksyntä, suunnanvaihto, kaikki legacy-siirtymät, fyysinen puhelin, shark 9/12, runtime-graafi ja historia-auditointi avoinna. Ei sovellus-, taustakuva-, merge- tai tuotantomuutoksia.

## MENU-CORE01M3 (historia)

MENU-CORE01M2 d54f01bd, CI [#238](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46160132454) FAIL 6/7 browser, source/build 53/53 ja PERF 10/10 PASS. Pysty M PASS; vaaka suora viiva, pyyhintä ja vapaa piirto etenivät; legacy overlay clearance PASS. FAIL rivi 543 nimenomaan Valmis/Kamera jälkeen, jolloin legacy-palkit palautuivat canvasin päälle. MENU-CORE01M3 e2989e1e + 2caaaec56b004841326b0fb2c6558f6396009496: yhteinen canvas-tila säilyy matalassa vaakaruudussa piirrosta kameraan, legacy-ohjaimet saa näkyviin tilarivin Vanhat työkalut -kytkimellä, aktiivinen piirto/transaktio/modal/valikko estää kytkimen; natiivi animaatiotyötila säilyttää omat ohjaimet. Testit: sama vapaa piirto ja orbit, legacy auki/kiinni, geometrian säilyvyys. Vain editor-patch.mjs ja actor-ui-camera01.py muuttuneet; uusi CI avoin. 17/38 kytketty, 12 molemmissa asennoissa aiemmin varmennettu, M:n vaaka kokonaisuus kesken. Viimeinen vihreä palautus 4fbf9f9c. Vertaisarvio #202 historiallinen; D16C city/reload/saved/empty ja vehicle/rabbit nykyisessä #238 PASS. Täysi runtime R/W -graafi, historian salaisuustarkastus, shark 9/12 ja fyysinen testi avoinna. Ei uutta työjonoa, mergeä, taustakuva- tai tuotantomuutoksia.

### Vertaisarvio – omistajuussopimus

M3:n näkyvyyskorjaus ei vielä todista yksiselitteistä syöteomistajuutta: legacy-kytkin vaihtaa canvasFocus-arvon; stage.inert suojaa yhteistä paneelia, ei legacy-tilaa. Suunnitelma ja hyväksyntäehdot MENU-CORE01-OWN01 kohdassa [MENU-CORE01.md](MENU-CORE01.md). CI #240 tarkistushetkellä kesken, source/build ja pysty PASS, vaaka kesken. Ei uutta sovelluskoodimuutosta ennen tulosta ja merkittävän suunnitelman hyväksyntää.

## MENU-CORE01M2 (historia)

MENU-CORE01M1 4f214f2e, CI [#236](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46159626700) FAIL 6/7 browser, source/build 53/53 ja PERF 10/10 PASS. Pysty M PASS; vaaka suora viiva ja pyyhintä PASS, vapaan piirron alku rivi 519 FAIL: canvas 773.5×176.48 ja vanhojen ohjainten hit-testit, ei aiemman viivan virhettä. MENU-CORE01M2 c869a9ce + d54f01bdc6326efd6100685cbd787bd9e62b1c11: matalan vaakaruudun (orientation:landscape, max-height:600px) pilotissa aktiivisen piirron ajaksi piilotetaan legacy-overlayt cz-top, board-3d-choice, cz-dock, K055J, K04W edit overlay sekä kolme launcher-kohdetta. Natiivi piirto-omistajuus määrää luokan, uusi pääpalkki ja Valmis/Kamera säilyvät. Ohjaimet palautuvat idle-tilassa. Testit vaativat peittävien elementtien piilotuksen, canvasin näkyvyyden ja ohjainten palautuksen; vapaan piirron kosketusvaatimuksia ei muutettu. Vain editor-patch.mjs ja actor-ui-camera01.py muuttuneet. Uusi CI vahvistamatta. 17/38 kytketty, 12 molemmissa asennoissa aiemmin varmennettu, M:n vaaka kokonaisuus kesken. Viimeinen vihreä palautus 4fbf9f9c. Fyysinen puhelintesti, 21 muuta komentoa, haialtaan auditointi, runtime R/W -graafi ja historian salaisuustarkastus avoinna. Ei mergeä, taustakuva- tai tuotantomuutoksia.

## MENU-CORE01M1 (historia)

MENU-CORE01M 0ac6d7ff, CI [#234](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46158927798) kokonaisuutena FAIL: source/build 53/53 PASS, browser 6/7 PASS, PERF 10/10 PASS. Pysty M PASS (kaikki 17 kytkettyä komentoa testattu); vaaka rivi 469 ennen suoran viivan ensimmäistä kosketusta, points() ei löytänyt viiden kiinteän offsetin elealuetta. Canvas 773.5 x176.48, hit-testissä sekä canvas että vanhat ohjaimet. Ei näyttöä viivamoottorin virheestä; layoutin käyttökelpoisuus avoin. MENU-CORE01M1 4f214f2ef6f98ace72a1ab67edcf49e2fb124015: vain tests/actor-ui-camera01.py; 70 px vaakasuora viiva, aidot canvas-hit-testit 9 pisteessä, keskikohdan pyyhintä; enintään 3 s layoutin asettumisodotus. Säilytetty viivan kaksi XYZ-pistettä, pyyhintä, kamerainvariantit ja vanha vapaapiirron elevaatimus; ei force-clickiä. Uusi CI vahvistamatta. 17/38 kytketty, 12/38 molemmissa asennoissa suoraan varmennettu, viisi lisää pystyssä PASS mutta vaakaportti kesken. Palautus 4fbf9f9c (#232). Ei sovellus-, taustakuva-, merge- tai tuotantomuutoksia. Fyysinen testi ja muut portit avoinna.

## MENU-CORE01M (historia)

MENU-CORE01L1 4fbf9f9c509f05411af913901d397f2ec025fe38, CI [#232](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46158430660) SUCCESS: source/build 53/53, browser 7/7, PERF 10/10; count 1/10/25/50/100 readiness PASS omissa Chromium-prosesseissaan. Aiempi timeout ei toistunut, yksinomainen juurisyy ei varmistettu. Käyttäjän OK. MENU-CORE01M 0ac6d7ffd572a0f2c2bcabf169a3c4c78c5a2057: vain tests/actor-ui-camera01.py; viimeiset viisi jo kytkettyä komentoa testataan pysty/vaaka (edit.draw, edit.line, edit.erase, camera.free, camera.reset), todellinen viiva/pyyhintä tyhjällä taululla ja turvallinen paluu kameraan. Uusi CI vahvistamatta. 17/38 kytketty, 12 suoraan testattu, 5 uuden testin piirissä. Palautus 4fbf9f9c. Haialtaan diagnostiikka 9/12, fyysinen puhelintesti, 21 muuta komentoa, runtime R/W -graafi ja koko historian salaisuustarkastus avoinna. Ei sovellus-, taustakuva-, merge- tai tuotantomuutoksia.

## MENU-CORE01M – kattavuuden tilanne

CI #232 täysin vihreä, 12/38 komentoa suoraan varmennettu, 17/38 kytketty pilottiin. M lisää viiden aiemmin kytketyn komennon testit, CI vielä avoin. 21 rekisteröityä komentoa kytkemättä. Aiempi inventaario on historiallinen; tämä on uusin tilanne. Taustakuva vasta valikkokokonaisuuden jälkeen.

## MENU-CORE01L1 (historia)

MENU-CORE01L ef4ea8c7, CI [#230](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46157685274) kokonaisuutena FAIL: source/build 53/53 ja browser 7/7 PASS, zoom +/- ja undo/redo molemmissa asennoissa PASS. PERF-BASE01 2/10 mittausta valmistui, count=10 uuden kontekstin page.goto wait_until load aikakatkaisu 120 s. Ei mitattua suorituskykyrajan ylitystä. Juurisyy avoin; mahdollinen Chromium/software WebGL -prosessin elinkaari. MENU-CORE01L1 4fbf9f9c509f05411af913901d397f2ec025fe38: oma Chromium-prosessi ja konteksti jokaiselle hahmomäärälle, timeout-loki count/phase/pending/failed/page_errors. Säilytetty load/READY, 120 s, kaikki mittaukset ja assertiot, ei retryä. Vain tests/actor-perf-baseline.py muuttunut. Uusi CI vahvistamatta. Viimeinen kokonaan vihreä palautus 383d06a6 (#228); L:n 12/38 suoraan testattua komentoa, 5 kytkettyä erillistesti puuttuu, 21 kytkemättä. Fyysinen testi avoin. Ei sovellus-, taustakuva-, merge- tai tuotantomuutoksia.

## MENU-CORE01L (historia)

MENU-CORE01K1 383d06a6ce2d4e26056b1dbddd259277603471c0, CI [#228](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46157000395) SUCCESS: source/build 53/53, browser 7/7, PERF PASS. Native expanded library / cancelled replacement ja route ownership pysty/vaaka PASS. Käyttäjän OK. MENU-CORE01L ef4ea8c7134b3132b9c0e2e6c9d19024924f1f72: vain tests/actor-ui-camera01.py, nykyisten zoom +/- ja kumoa/toista-komentojen oikeat painallukset molemmissa asennoissa, XYZ-draft ja reitit säilyvät. Uusi CI vielä vahvistamatta. Viimeinen vihreä palautus 383d06a6. Ei sovellus-, taustakuva- tai tuotantomuutoksia. Vertaisarvio 28.11.: integraatiotesti on nyt läpäisty ja D16C:n normal/reload, saved ja empty/vehicle on eriytetty ja hyväksytty. PR #5 pysyy Draft-tilassa; fyysinen puhelintesti, 9/12 diagnostinen auditointi (haialtaan kolme timeoutia), muut komennot, runtime R/W -graafi ja koko Git-historian salaisuustarkastus avoinna. Työvaraus ei ole atominen lukko; tarkista SHA ennen kirjoittamista. Taustakuvan päivitys vasta MENU-CORE01-kokonaisuuden jälkeen.

## Ajantasainen valikkoinventaario – 28.11.2026

Varmennettu lähde `383d06a6`, CI #228. Rekisterissä 38 komento-ID:tä, pilotin supported-listassa 17, joista 12 on suoraan testattu yhteisen valikon kautta pysty/vaaka (#230, browser 7/7; erillinen PERF-BASE01 FAIL). Ei jokaisen alitoiminnon hyväksyntä. L1 suorituskykytestin uusinta avoin.

| Päävalikko | Kytketty / rekisteri | Suoraan testattu #230 | L: avoin | Muut kytketyt, ei erillistä testiä | Ei kytketty |
|---|---:|---|---|---|---|
| Kamera | 4/8 | zoomIn, zoomOut | — | free, reset | views, eyes, find, gyro |
| Mallit | 2/4 | library, rooms | — | — | outfits, import3mf |
| Muokkaa | 6/14 | free, undo, redo | — | draw, line, erase | select, native, magnet, group, joints, transform, explode, light |
| Animoi | 4/6 | workspace, tracks, route, sequence | — | — | browser, presentation |
| Esiasetukset | 1/1 | library (valinta, rajattu ajoneuvopaluu) | — | — | — |
| Projekti | 0/5 | — | — | — | library, save, import, recover, clear |
| Yhteensä | 17/38 | 12 | 0 | 5 | 21 |

Tämä on rekisteri-/testikattavuuslaskenta, ei koko sovelluksen valmistumisprosentti. Vanhoja toimintoja ei poisteta ennen korvaavan käyttöpolun todentamista. Projektitoimintojen sijoittelu sovittava erikseen. Fyysinen käyttötesti, kaikki esiasetusten käynnistykset ja haialtaan auditointi avoinna. Seuraava: varmista L:n CI; jatka rajattuja olemassa olevien natiivikomentojen kytkentöjä. Taustakuva vasta valikkokokonaisuuden jälkeen.

## MENU-CORE01K1 (historia)

MENU-CORE01K 6d6f0b99, CI [#226](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46156142575) FAIL: source/build 53/53 ja perf PASS, browser 5/7. Molemmat pilotit G/H/I PASS; K04h-paneeli avautui, #k04h-start piilossa, 20 s timeout. Juurisyy d16z-visible-characters.js: tidyModels luo natiivin Muut mallit ja asetukset -detailsin, data-expanded=false ja CSS piilottaa vanhat kortit. Testi ohitti alavalikon avaamisen. MENU-CORE01K1 8ee6c168 + 383d06a6ce2d4e26056b1dbddd259277603471c0: todellinen summary-painallus ja laajennus, korvaamisen peruutus, laajennetun ja suppean valikon omat Sulje-painikkeet sekä siirtyminen Kameraan. Pilotin paneelin asettelu korjattu D16Z:n !important-sääntöjen kanssa yhteensopivaksi; ei poistettu natiivia piilotusta tai vahvistusta. Vain editor-patch.mjs ja actor-ui-camera01.py muuttuneet. Uusi CI vahvistamatta. Viimeinen vihreä palautus e51a0678 (#224). Ei tuotanto- tai taustakuvamuutoksia. Taustakuvan päivitys vasta MENU-CORE01-kokonaisuuden jälkeen.

## MENU-CORE01K (historia)

MENU-CORE01J e51a0678, CI [#224](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46155488097) SUCCESS: source/build 53/53, browser 7/7, PERF PASS; reittityökalun omistajuus ja kameraan paluu pysty/vaaka PASS, todellinen pistekosketus pystyssä PASS. Käyttäjän OK. MENU-CORE01K 00528612 + 6d6f0b99f1a9118309ab79b0edd7e0d94c511180: Mallit/Mallikirjasto kytketty nykyiseen K04h-käsittelijään; yhteiseen paneeliin vaihdettaessa suljetaan natiivipaneeli sen omalla Sulje-käsittelijällä; animaatiotyötila suljettava ensin. Testit pysty/vaaka: natiivi mallikirjasto, olemassa olevan piirroksen korvaamisen vahvistusdialogin peruutus, työtilan säilyminen ja paneelien omistajuus. Muutos vain editor-patch.mjs ja actor-ui-camera01.py; uusi CI vahvistamatta. Palautus e51a0678. Käyttäjän määräys: MENU-CORE01-osakokonaisuus ensin loppuun, sen jälkeen liitutaulun taustakuvan päivitys erillisenä tehtävänä: säilytä yläosan pupukuvitus jatkokäyttöön, poista vanhat kuvaan piirretyt ohjainpainikkeet hyväksytyn suunnitelman mukaan. Taustakuva ennallaan tässä vaiheessa. Muiden alavalikkojen integraatio, kaikki esiasetusten käynnistykset, haialtaan diagnostiikka 9/12, runtime R/W -kartta ja fyysinen hyväksyntä avoinna. Ei mergeä eikä tuotantopäivitystä.

## MENU-CORE01J (historia)

MENU-CORE01I c1bc5143, CI [#222](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46154404622) SUCCESS: source/build 53/53, browser 7/7, PERF PASS; Aikajana/Kohtausketju pysty/vaaka PASS. Käyttäjän OK. MENU-CORE01J 3d5fec4d + e51a067867597494c893e83f0c4890e93db4dce8: Animoi/Reitit kytketty nykyiseen D07a-natiivitoimintoon. Valikon avaus ei aktivoi reittipiirtoa eikä toistoa; reittitila näkyy tilarivillä, aktiivinen reittityökalu estää päävalikkosiirtymän, natiivi Kamera palauttaa ohjauksen. Testit pysty/vaaka: natiivi XYZ-hahmofixture, reitin luonti ja omistajuus, pystyssä aito pistekosketus, piirros säilyy, reitti säilyy aikajanaan palattaessa. Muutos vain editor-patch.mjs ja actor-ui-camera01.py; uusi CI vahvistamatta. Palautus c1bc5143. Kaikki reittieleet ja fyysinen puhelintesti edelleen avoinna. Haialtaan diagnostiikka 9/12, muut alavalikot, runtime R/W -kartta avoinna. Ei mergeä tai tuotantopäivitystä.

## MENU-CORE01I (historia)

MENU-CORE01H1 545c3651, CI [#220](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46152908139) SUCCESS: source/build 53/53, browser 7/7, PERF PASS. D16B close open true→false, display block→none, rect 0, dialogit 0 molemmissa asennoissa; native animation workspace enter/exit PASS. Käyttäjän OK. MENU-CORE01I 5f4d9972 + c1bc51438981b332ef14853f966fadbe4b3b939e: yhteiseen Animoi-valikkoon Aikajana ja Kohtausketju nykyisillä natiivin animaattorin tab-käsittelijöillä, tarvittaessa avataan työtila eksplisiittisestä komennosta, ei automaattista toistoa. Handoff estetään kesken muokkauksen/toiston. Testit molemmissa asennoissa, raidat/aikajana/geometria/reitit säilyvät. Vain editor-patch.mjs ja actor-ui-camera01.py muuttuneet; uusi CI vahvistamatta. Palautus 545c3651. Reitin muokkaus, muut alavalikot, haialtaan auditointi 9/12, runtime R/W -kartta ja fyysinen hyväksyntä avoinna. Ei mergeä tai tuotantopäivitystä.

## MENU-CORE01H1 (historia)

MENU-CORE01H 39069567, CI [#218](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46152236208) FAIL: source/build 53/53 ja perf PASS, browser 5/7. Molemmat pilotit G-katalogi/paluu ja D16B-dialogin avaus PASS; rivi 525 Sulje-painalluksen jälkeen näkyvyysassertio FAIL. Animoi-osuus ei saavutettu. Tarkka mekanismi open/CSS/close-kohde ei varmennettu. MENU-CORE01H1 9a8ec751 + 545c3651844e8efaa17f9f368356a84950060c07: pilotin alkuperäiselle D16B Sulje-painikkeelle vakaa ID, natiivi close säilytetty ja stopPropagation pilotissa, suljetun dialogin display:none -sääntö vain pilotissa. Testi kirjaa open/display/rect ennen ja jälkeen, vaatii !open, hidden ja nolla avointa dialogia. Ei testin lieventämistä. Git-vertailu vain editor-patch.mjs ja actor-ui-camera01.py. Uusi CI vahvistamatta. Viimeinen vihreä/palautus af412933 (#216), H1 lähtö 39069567. Ei mergeä, fyysistä testiä tai tuotantopäivitystä.

## MENU-CORE01H (historia)

MENU-CORE01G af412933, CI [#216](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46151697283) SUCCESS: source/build 53/53, browser 7/7, PERF PASS. Native preset catalog pysty/vaaka ja pilotin tallennetun piirroksen paluu pystyssä PASS. Käyttäjän OK. MENU-CORE01H c94539a4 + 3906956788f7de2a22d859b38ff6577c6f8af9ce: kaikki viisi päävalikkoa kytketty vähintään yhteen nykyiseen toimintoon eristetyssä pilotissa; Mallit/Huoneet ja kalusteet D16B-dialogiin, Animoi/Animaatiotyötila nykyiseen AstralAnimator enter/exit -käsittelijään. Ei uutta animaatiomoottoria, ei automaattista toistoa; testit oikeille painalluksille pysty/vaaka, geometrian ja reittien säilymiselle ja paneelin sulkemiselle. Vain editor-patch.mjs ja actor-ui-camera01.py muuttuneet. Uusi CI vahvistamatta, palautus af412933. Muiden alavalikkojen integraatio, legacy-painikkeiden poistaminen, kaikki esiasetusten käynnistykset, haialtaan auditointi 9/12, runtime R/W -kartta ja fyysinen hyväksyntä avoinna. Ei mergeä tai tuotantopäivitystä.

## MENU-CORE01G (historia)

STAB-INPUT04 f2838d59, CI [#214](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46151200882) SUCCESS: source/build 53/53, D16D 10/10, browser 7/7, PERF 10/10; city zoom 1→2.4 (distance 3.24 ennallaan); pilot pysty/vaaka, toggle/vaihto/piirto/kamerapaluu PASS. Audit 9/12 (haialtaan kolme timeoutia). Käyttäjän OK; ei fyysistä tai tuotantotestiä. MENU-CORE01G c1355696 + af4129337d462c17ea950bb903a57a6b9d8a333c: yhteiseen pilotin valikkopalkkiin Esiasetukset olemassa olevan preset.library-käsittelijän kautta, yksi paneeli kerrallaan, ei rinnakkaista rekisteriä; vanha launcher piilotetaan vain pilotissa kun natiivikohde on olemassa. Testit: esiasetuksen valinta ei käynnistä, sulkeminen molemmissa asennoissa, ajoneuvon eristetty paluu pilotin tallennettuun piirrokseen pystyssä. Vain editor-patch.mjs ja actor-ui-camera01.py muuttuneet. Uuden CI:n ajo/tulos vielä vahvistamatta. Palautus f2838d59. Mallit/Animoi, haialtaan auditointi, runtime R/W -kartta, fyysinen hyväksyntä avoinna. Ei mergeä tai tuotantopäivitystä.

## STAB-INPUT04 (historia)

STAB-INPUT03 (a21d5059), CI [#212](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46150368678) FAIL: source/build 53/53 ja perf 10/10 PASS; 4/7 browser PASS (saved, normal/vehicle, rabbit-top ja rabbit-preset). Kaupungin käynnistys/reload ja orbit läpäisty ennen pinch-etäisyysassertiota; native 02cz-3d.js 2438–2492 turn-mode muuttaa zoom-kerrointa, ei välttämättä etäisyyttä. Pilot pysty/vaaka FAIL: dialog#menu-core01-panel intercepts pointer events, showModal() estää pääpalkin uudelleenpainalluksen. STAB-INPUT04 772f3928 + f2838d59579d38fa4e5ccaeea6c115db30ad3809: zoomtesti lukee todellisen natiivin projektiokertoimen (AstralTerrainNativeD14C.camera()), ei poista invariantteja; pilotissa show() ja paneeli alapalkin yläpuolelle, stage.inert paneelin ajan, palautus suljettaessa, Escape, aria-expanded ja suora paneelivaihto testataan. Git-vertailu vain editor-patch.mjs ja actor-ui-camera01.py. Ei uutta CI-tulosta vielä; viimeisin kokonaan PASS c6ca535a (#209:n sijasta käytä run-ID:tä 46149084368). Palautus a21d5059, viimeinen vihreä c6ca535a. Fyysinen testi, kaikki esiasetukset, haialtaan auditointi (9/12), runtime R/W -kartta ja laaja historiaturvallisuus avoinna. Ei julkaisua tai mergeä. Vertaisarvio #202: A/B toteutuneet ja vehicle läpäisty myös #212; C/D ovat edelleen perustellut, 77 staattisesti indeksoitua rakennusvaihetta, ei 77 tiedostoa. 4 min CI sisältää myös selaintestit, eikä epäonnistunut rakennusvaiheeseen.

## STAB-INPUT03 (historia)

STAB-INPUT03 a21d5059da929378b6a8b76a3dda20a00bbd1fb0 (PR #5, fix/actor05c-camera-frame), palautus c6ca535a. Vain tests/actor-ui-camera01.py muuttui (+50/-5, Git-vertailu). Olemassa olevat seitsemän tapausta säilyvät; city-reload jälkeen todellinen valikon avaus/sulku, yhden sormen orbit, kahden sormen zoom ja touchCancel, geometrian/reittien/6 talon ja 2 hahmon säilyminen. Kamera/Muokkaa-pilotissa toggle, suora paneelivaihto ja todellinen piirtäminen sekä takaisin kameraan myös vaakasuunnassa. Uuden CI:n ajoa/tulosta ei vielä saatu commit-haulla; ei hyväksyntää. Aiempi c6ca535a CI 7/7 PASS säilyy viimeisenä varmennettuna. Haialtaan diagnostiikka 9/12 (kolme timeoutia), muu tallennettujen objektityyppien suoja ja fyysiset testit avoinna. Ei sovellus- eikä tuotantomuutoksia.

## STAB-BOOT02

[Lähde c6ca535ae63893341f9e62728c6c34126b46fc74](https://github.com/randuxnet-coder/astral-fusion2./tree/c6ca535ae63893341f9e62728c6c34126b46fc74) · [CI 46149084368](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46149084368) valmis SUCCESS. Käyttäjä hyväksyi vertaisarvioijan ehdottaman lähtötilanteiden erottelun: normaali kaupunki, eksplisiittisesti tyhjä työtila ja tallennetun työn suoja omiksi testitapauksiksi. Commitit f310a06b + c6ca535a. Git-vertailussa vain tests/actor-ui-camera01.py ja .github/workflows/bug-cam01.yml muuttuneet lähtöön 649f5752 verrattuna, ei sovelluslogiikan tai tuotannon muutosta.

Seitsemän erillistä selaintapausta (aiemmin viisi): city-startup, saved-startup, pilot-portrait, pilot-landscape, normal (tyhja=1 + ajoneuvopaluu), rabbit-top, rabbit-preset. City-testissä odotetaan todellista D16C-alustusta, varmennetaan 6 taloa ja 2 hahmoa sekä reload ilman monistumista. Saved-testissä piirretään aidosti tyhjälle taululle ja avataan normaali URL ilman tyhja-parametria; D16C existing-work -suojan on säilytettävä tallennettu sisältö. Tyhjän työtilan testi edellyttää user-override-tulosta ja nollageometriaa ennen invariantteja. Kaikki seitsemän tapausta läpäisty CI:ssä. Ei fyysistä testiä eikä julkaisua. Palautus 649f5752c33c19dcf656727ad2cad39dd39cdfbb.

## Viimeisin varmennettu testitulos – STAB-BOOT02

CI 46149084368: source-checks ja integration-build SUCCESS; BUILD01 53/53, generated D16D 10/10, kaikki 7/7 erillistä selaintapausta PASS, PERF-BASE01 10/10. City/reload: 100 strokes, 6 taloa ja 2 hahmoa säilyivät, previously-loaded. Saved: 1 aidolla kosketuksella piirretty viiva säilyi normaalilla URL:lla, existing-work, ei kaupunkia. Tyhjä: user-override, 0 geometriaa/undo/hahmoa/objektia lähtötilassa; kamera-, piirto- ja vehicle-paluutesti PASS. Molemmat rabbit-paluut ja pilot pysty/vaaka PASS. 100 mixed redraw p50 127,5 ms / p95 143,4 ms; Chromium software WebGL, ei laitteen FPS eikä optimointiväite. Ei fyysistä testiä tai julkaisua. Palautus 649f5752.

[Integraatioloki](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46149084368/job/140991463759). Koodikatselmus: D16C boot tarkistaa URL-ylikirjoituksen, aiemman aloituksen ja olemassa olevan työn ennen openCity-kutsua (d16c-anchors.js 42–59); testit käyttävät eri selainprofiileja, tallennettua oikeaa piirrosta ja vertailukelpoista maailmakuvaa. Rajaus: normaalin kaupungin käynnistystesti ei vielä tee kameraeleitä; yhden viivan tallennustesti ei kata kaikkia objektityyppejä tai epäonnistuvaa tallennusta. Ei näyttöä tarpeesta muuttaa käynnistyskoordinaattoria nyt. Seuraava: omistajuus- ja MENU-CORE01-regressioiden rajaus sekä fyysinen hyväksyntä, ennen integrointia.

## Aiempi testitulos (historia)

[CI 46147718269](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46147718269), lähde 649f5752c33c19dcf656727ad2cad39dd39cdfbb. Integraatiotyön kokonaistulos **FAIL**, ei julkaisulupaa.

| Tarkastus | Tulos |
|---|---|
| source-checks | PASS |
| BUILD01 | 53/53 PASS |
| Generoidun D16D-paluuohjaimen testit | 10/10 PASS |
| MENU-pilot pysty | PASS |
| MENU-pilot vaaka | PASS |
| Normal board ja vehicle round trip | FAIL ennen kameraelettä; vehicle-osuutta ei saavutettu |
| Rabbit-top | PASS, oikea +1-painallus ja Esitys/Muokkaa |
| Rabbit-preset | PASS, oikea +1-painallus ja Esitys/Muokkaa |
| PERF-BASE01 | PASS, 10 kuormituskoetta; Chromium software WebGL, ei puhelimen FPS |
| Fyysinen puhelintestaus tästä SHA:sta | Ei varmennettu |
| Vercel-julkaisu tästä SHA:sta | Ei tehty |

[Integraatioloki](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46147718269/job/140987316869). Vanha 46146075954: 3/5 selaintapausta. Uusin: 4/5. Rabbit-top-juurisyy varmennettiin: vanha D16D Animoi-käsittelijä käynnisti esityksen, piilotti dockin ja aloitti toiston. Korjaus 64763cf3 rajaa eristetyn rabbit test -paluun pois automaattisesta esityksestä; normaali ja erillinen Esitys jätetään ennalleen. Molemmat paluut ja oikea +1 toimivat uusimmassa selaintestissä. Palautuspiste ennen korjausta b72570e2; viimeinen aikaisempi kokonaan läpäissyt CI 36743eed.

## D16C-alustuksen diagnoosi (historia)

STAB-BOOT01-loki: initial lastBoot=null, startFlag=null, 0 strokes, 0 undo, 0 actors, 0 objects. Valikkotarkastuksen jälkeen lastBoot={ok:true,actors:2,houses:6}, startFlag=loaded, 100 strokes, 2 undo, 2 actors, 6 objects. Tämä tapahtui ennen ensimmäistä varsinaista kameraelettä. Varmennettu viivästetty vanha kaupungin alustus, ei näyttöä siitä että valikon avaaminen tai kamera tuotti geometrian. Normaalia alustusta ei ole muutettu. Nykyisen normaalin aloituskaupungin säilyttäminen vs. eksplisiittisesti tyhjän työtilan käyttö on erotettava toisistaan; testin lähtötason muuttamisella ei saa peittää alustuksen sivuvaikutuksia.

Vertaisarvioinnissa hyväksytty lähtötilanteiden erottelu; uusi testiversio yllä. Aiemmat arviointikysymykset; STAB-BOOT02:n testierottelu läpäisi CI:n. Muut omistajuus- ja rakennusriippuvuuskysymykset jäävät avoimiksi:
- Onko tarkoituksenmukaisin ratkaisu erottaa dokumentoitu normaali käynnistysskenaario omaksi testikseen ja käyttää natiivia tyhjän työtilan valintaa (tyhja=1) kamera-/valikkoinvarianteissa, vai tarvitaanko varsinainen käynnistyskoordinaattorin muutos? Perustele koodista ja säilytä hyväksytyt esiasetukset.
- Tarkista D16C boot, D16D init, valikkojen omistajuus, native canvas -elinkaari ja generated editor-patch. Kuvaa oikea rajaus ja todennettavat invariantit, ei uutta rinnakkaista moottoria.
- Arvioi testien riippumattomuus ja mitkä tiedostomuunnokset tulisi ensimmäiseksi yhdistää varsinaiseen lähteeseen. 77/77 staattisesti indeksoitu; täysi runtime R/W-graafi puuttuu.

## Lähdekoodin suorat linkit

- [package.json](https://github.com/randuxnet-coder/astral-fusion2./blob/649f5752c33c19dcf656727ad2cad39dd39cdfbb/package.json) ja [build.mjs](https://github.com/randuxnet-coder/astral-fusion2./blob/649f5752c33c19dcf656727ad2cad39dd39cdfbb/build.mjs)
- [editor-patch.mjs](https://github.com/randuxnet-coder/astral-fusion2./blob/649f5752c33c19dcf656727ad2cad39dd39cdfbb/experiments/SCENE-CLOCK01/editor-patch.mjs)
- [d16c-anchors.js](https://github.com/randuxnet-coder/astral-fusion2./blob/649f5752c33c19dcf656727ad2cad39dd39cdfbb/board-source/board/liitutaulu/d16c-anchors.js), [presentation-d16d.js](https://github.com/randuxnet-coder/astral-fusion2./blob/649f5752c33c19dcf656727ad2cad39dd39cdfbb/board-source/board/liitutaulu/presentation-d16d.js)
- [02cz-3d.js](https://github.com/randuxnet-coder/astral-fusion2./blob/649f5752c33c19dcf656727ad2cad39dd39cdfbb/board-source/board/liitutaulu/02cz-3d.js), [app.js](https://github.com/randuxnet-coder/astral-fusion2./blob/649f5752c33c19dcf656727ad2cad39dd39cdfbb/board-source/board/liitutaulu/app.js)
- [UI03a policy](https://github.com/randuxnet-coder/astral-fusion2./blob/649f5752c33c19dcf656727ad2cad39dd39cdfbb/experiments/UI03a/ui03a-policy.js), [UI03b patch](https://github.com/randuxnet-coder/astral-fusion2./blob/649f5752c33c19dcf656727ad2cad39dd39cdfbb/experiments/UI03b/patch.mjs), [UI03c patch](https://github.com/randuxnet-coder/astral-fusion2./blob/649f5752c33c19dcf656727ad2cad39dd39cdfbb/experiments/UI03c/patch.mjs)
- [actor-ui-camera01.py](https://github.com/randuxnet-coder/astral-fusion2./blob/649f5752c33c19dcf656727ad2cad39dd39cdfbb/tests/actor-ui-camera01.py), [bug-cam01.yml](https://github.com/randuxnet-coder/astral-fusion2./blob/649f5752c33c19dcf656727ad2cad39dd39cdfbb/.github/workflows/bug-cam01.yml)

Huomaa, että alkuperäiset board-source-tiedostot ja generoidut dist-tiedostot eivät ole sama asia. Myöhemmät patchit muuttavat ajettavaa koodia. Lue myös patchit ennen päätelmää lopullisesta toiminnasta.

## Arvioinnin palautusmuoto

1. Tarkasteltu commit SHA, luetut tiedostot, puuttuvat lähteet ja mahdolliset suoritetut testit.
2. Varmennetut havainnot: tiedosto, koodikohta, vaikutus, näyttö.
3. Hypoteesit erikseen: mikä koe vahvistaa tai kumoaa?
4. Vaihtoehdot ja riskit, pienin turvallinen muutos, säilytettävät ominaisuudet.
5. Hyväksyntäehdot, palautuspiste ja ehdotus seuraavaksi. Arvioija ei muuta työjonoa, lähdekoodia tai tuotantoa.

## Rajaukset

Koko julkisen Git-historian salaisuustarkastus, täydellinen tuotannon puhdas uudelleenrakennus, riippuvuuksien lukitus, ajonaikainen rakennusriippuvuuskartta sekä fyysiset käyttötestit ovat avoinna. Älä sisällytä salaisuuksia, yksityisiä tallennustietoja tai käyttäjän tunnuksia raporttiin. Ei automaattista Vercel-julkaisua. Arviointisivun päivitys ei merkitse sovellusversion hyväksyntää. 
