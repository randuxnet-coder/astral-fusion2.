# Astral / Fusion 2 — GitHub-tiekartta

Päivitetty: 8.12.2026 (Chase-preview READY, 53/53 build ja reittitarkistus)

Tämä on projektin ajantasainen etenemissuunnitelma. Tila perustuu GitHubin PR-/haaratietoihin ja Vercelin projektien sekä deploymentien tarkistukseen. READY tarkoittaa Vercelin rakennuksen valmistumista, ei selaimessa tai puhelimessa hyväksyttyä toimintaa.

## 0. Varmennettu nykytila 8.12.2026

### Yhteinen Astral-projekti ja Astral Chase
- Uusin yhteisen Astral-projektin Chase-preview on READY: deployment `dpl_GdLnHV5vU9mpK3sP38kBF2xEjChL`, URL `https://astral-fusion2-alfa-7ihc62ypv-randuxnet-4977.vercel.app`, haara `integration/astral-chase-single-project01`, commit `64425bb42d5118c78a47ec8df21f2350b8d2b46b`.
- GitHub Actions run `48154033809` on PASS. Vercelin preview-loki vahvistaa yhden `npm run build` -ajon, yhden `BUILD01 PASS 53/53 stages` -tuloksen, Chase-testit 86/86 (0 epäonnistumista) ja `ASTRAL-CHASE-INTEGRATION01 PASS`. Tämä osoittaa buildin ja automaattitestit, ei koko visuaalista tai laitetason hyväksyntää.
- Aiemmasta korjaus-previewsta on Playwright/Chromium-smoke-tulos: Reaktorin yhteinen renderer valmis, `extraCanvasCount=0`, `extraCameraCount=0`, `error=null`, 76 hahmo-osaa renderöinnissä. Tämä smoke ei ole fyysisen Android-laitteen testi eikä sitä pidä siirtää automaattisesti uusimman SHA:n hyväksynnäksi.
- Fyysinen Android / Samsung Galaxy A16 -kosketus-, WebGL- ja suorituskykytesti sekä nykyisen previewn visuaalinen hyväksyntä ovat edelleen AVOINNA.
- Uuden previewn HTTP-tarkistus palautti 200 reiteille /, /reaktori/, /liitutaulu/, /observatorio/, /astral-chase/ ja /tarot/. Chasen game.js, lohikäärmeen animaatiomoduuli, ketun malli ja käärmeen animaatiosilta palauttivat myös 200.
- Chase-animaation lähdetestien avoimet rajaukset on säilytettävä näkyvissä: ratsastajan istuma-asento ja tapahtumajaksoanimaatio puuttuvat, maastokävely-/laskeutumis- ja yksittäisten jalkojen IK-ominaisuuksissa on keskeneräisiä kohtia. Kaikki 86 automaattitestiä läpäisivät, mutta tämä ei tarkoita kaikkien suunniteltujen liikkeiden olevan valmiita.
- Aiempi selain-smoke (784deb1, deployment dpl_2ZwuqwRoui81y3h6y8u8iNhU3fdc) vahvisti yhteisen Reaktori-renderöijän käynnistyksen vain kyseisellä vanhemmalla SHA:lla. Sitä ei pidä tulkita uuden 64425bb-previewn visuaaliseksi hyväksynnäksi.
- Uusi preview ja aiempi tuotanto on tarkistettu erikseen: tuotanto on yhä READY deploymentissa dpl_ECXjrM5uZ5mqoLyWustv7ijbeezC, commit 97be302741dcdbcefaa74bd5d4e511985ad39209. Tuotantoaliasia ei muutettu.
- PR #39 pysyy avoimena. Tuotanto on edelleen aiemmassa deploymentissa; tuotantoaliasia tai Vercel-projektiasetuksia ei muuteta tässä työssä.

### Build-ketju ja julkaisukoko
- Vanhan 11 × 53 -toiston syy on tunnistettu: API-funktiot perivät juuritason `vercel-build`-hookin. `api/package.json` eristää API-buildit, ja tämän haaran korjaus siirtää root-koonnin `build`-skriptiin.
- Tähän haaraan lisätään regressiotesti: yksi static builder, yksi API-wildcard builder, rootissa ei `vercel-build`-hookia ja API-paketissa ei omaa build-hookia.
- Astralin kokonaiskoko tai aiempi 2 Mt offline-HTML-tavoite eivät ole julkaisun esteitä. Offline-tiedoston kokoa voidaan raportoida mittaustietona; todelliset resurssi-, reitti-, toiminta- ja alustarajat testataan erikseen.
- `package-lock.json` puuttuu edelleen. Riippuvuuksien lukitus käsitellään erillisenä tehtävänä; tätä build-korjausta ei pidä esittää lukitun riippuvuusgraafin hyväksyntänä.


## 1. Lukittu arkkitehtuuripäätös

- Yksi Astral-tuote, yksi yhteinen aloitussivu ja yksi ensisijainen Vercel-projekti: `astral-fusion2-alfa`.
- Ominaisuudet pidetään itsenäisesti rakennettavina moduuleina: Reaktori, Liitutaulu, Tarot, Observatorio ja Astral Chase.
- Astral Chase on käyttäjälle näkyvä nimi. `Pupupeli` säilyy toistaiseksi teknisenä lähdekoodin ja yhteensopivuusreitin nimenä; sitä ei saa esittää käyttäjälle vanhana Pupupeli-julkaisuna Astral Chasena.
- Reaktorin alkuperäinen WebGL-renderöijä on yhteisen 3D-esityksen auktoriteetti. Pelin logiikka voi pysyä omana moduulina, mutta rinnakkaista vanhaa pelirenderöijää ei hyväksytä lopulliseksi integraatioksi.
- Vercelissä ei tehdä tuotantoaliasin vaihtoa, tuotantojulkaisua eikä erillisen projektin poistoa tämän tiekartan päivityksen perusteella.

## 2. Vercel-tilanne 7.12.2026 (historiallinen lähtötilanne)

| Kohde | Varmennettu tila |
|---|---|
| Ensisijainen projekti | `astral-fusion2-alfa` — `prj_etg2FUOQ10rqrcvrD6HJ5QNpWHM3` |
| Nykyinen tuotanto | READY `dpl_3tApQgfQmn2k6ZSwN5FwwZEgZbMt`, haara `integration/liitutaulu-pupupeli-bridge01`, commit `7075224347b1a7e88c38f1069173b0ae5d0ec36b` |
| Uusin yhteisen projektin preview | READY `dpl_Avrqk8uzuiZci7iz5bXWhqPHbBCc`, haara `fix/pupupeli-dragon-shared-renderer01`, commit `1d3edb79803919226f4ad31a79dc80381d6a1b2d`; ei tuotanto |
| Erillinen Astral Chase -Vercel-projekti | `astral-chase-preview` — `prj_DpihYgMUZrX7b9W3zcdLkfjKmpBj`; sillä on oma READY tuotantodeployment `dpl_5GtsoCwk6973PfuhJTpyn7Kqie84` ja SSO-suojaus |
| Projektien yhdistäminen | EI VALMIS. Erillinen `astral-chase-preview` on yhä olemassa; sen sisältöä ja reititystä ei ole osoitettu kokonaisuudessaan siirretyksi ensisijaiseen projektiin. |



Lähdekoodikartoitus 7.12.2026: GitHub-repossa on Astral Chase -pelin `games/astral-chase/core.mjs`, `levels.mjs` ja `prototype.html` haaroissa `experiments/astral-chase-core01` ja `experiments/astral-chase-3d01`. Tarkistetut SHA:t ovat vastaavasti `d840cbbd7e4e950e43a1c5bfbff9b9c894adf9c1`, `3483b20ba5042bc0a0e2eca904aa81acfec52861` ja `5cf925048cd1c93222226b4432f9833f81534024`; samat tiedostot ovat samoilla SHA-tarkistussummilla molemmissa haaroissa. Erillisen Vercel-deploymentin lähdetiedostopuuta ei saatu Vercelin tiedostopuu-rajapinnasta (404 / file tree not found), joten sen täsmällistä sisältöä ei voi vielä verrata suoraan. Ennen siirtoa on hankittava tai vahvistettava erillisen projektin lähdepaketti sekä Git-kytkentä.
Tärkeä reitityshavainto: `main`-haaran `vercel.json` ei tällä hetkellä sisällä Astral Chase / Pupupeli -reittiä. `release/astral-chase-public-name01` sisältää teknisen `/pupupeli/`-reitin, mutta se ei ole tuotantoon yhdistetty julkaisu. Siksi erillisen pelin preview tai READY-tila ei todista, että peli olisi Astralin yhteisellä aloitussivulla.

## 3. GitHub-työn tämänhetkinen tila

- **PR #21 — Integrate standalone Pupu game into Astral home:** avoin, ei yhdistetty. Se lisää teknisen `/pupupeli/`-reitin ja aloitussivun kortin; selain-/mobiili-QA on yhä avoin. Tätä ei pidä hyväksyä sellaisenaan lopulliseksi Astral Chase -integraatioksi.
- **PR #38 — native Liitutaulu dragon / Astral WebGL:** avoin draft, mergeable. Head `fix/pupupeli-dragon-shared-renderer01`, base `feature/pupupeli-triangle-detail-cp06d-g2b`. Ilmoitettu automaattitulos 116/116 ja PUPU-INTEGRATION01 PASS; selainvisuaalinen hyväksyntä ja Samsung Galaxy A16 -testi ovat tekemättä.
- **PR #35 / #36:** lohikäärmeen oletushahmo ja ketun kolmioverkkogeometrian tarkennus ovat erillisiä avoimia kehityshaara-/PR-vaiheita. Niiden tuloksia ei saa niputtaa yhdeksi hyväksytyksi julkaisuksi.
- **PR #37:** 3D-ylämaailman ja 2D-tunnelimaailman hybridikokeilu; avoin draft erillisessä prototyyppipohjassa.
- **PR #29:** yhteisen Astral-renderöijän integraatioluonnos; kehitystyö ja G2D/G3/G4 sekä selain-/laite-QA ovat avoimia.
- **Baseline:** `work/astral-webgl-cp06d-g1-baseline01` säilytetään muuttumattomana palautuspisteenä.

## 4. Seuraavat työvaiheet — tässä järjestyksessä

### A. Lähteiden ja projektien yhdistämisen kartoitus
- Vertaa erillisen `astral-chase-preview`-projektin kolmea prototyyppilähdettä ja nykyistä Astral-repon `games/astral-chase/`-lähdettä.
- Tunnista puuttuvat tiedostot, assetit, reitit, build-komennot ja ympäristöasetukset. Älä kopioi vanhaa projektia kokonaisena päällekkäin nykyisen lähteen päälle.
- Säilytä erillinen Vercel-projekti ja kaikki palautuspisteet, kunnes siirto on testattu.

### B. Yhteinen WebGL ja oikea hahmogeometria
- Vie Astral Chasen hahmot yhteisen Astral WebGL -rajapinnan kautta.
- Lohikäärme on oletushahmo, kun kelvollinen Liitutaulun geometria on saatavilla.
- Ketun on oltava oikea kolmioverkkomalli, ei oranssi pallo tai muu paikkageometria.
- Pupu, kettu, käärme ja lohikäärme säilyttävät tarkoituksenmukaiset ohjaimet; pupun kolo- ja porkkanatoiminnot pysyvät pupukohtaisina.
- Käynnistysvirheiden, puuttuvien moduulien ja hahmonvaihdon regressiot testataan.

### C. Yksi aloitussivu ja reititys
- Integroi Astral Chase ensisijaisen Astral-projektin buildiin ja yhteiselle aloitussivulle.
- Näytä käyttäjälle nimi Astral Chase; tekninen Pupupeli-nimi ei saa vuotaa näkyviin käyttöliittymään.
- Säilytä Reaktorin, Liitutaulun, Tarotin ja Observatorion toimivat reitit.
- Tarkista suorat URL:t, uudelleenohjaukset, aloitussivun linkit ja 404-vastaukset.

### D. Hyväksymistestaus
- Puhdas build ja automaattitestit.
- Previewn selaintesti: ensimmäinen käynnistys, aloitusnäkymä, hahmomallit, hahmonvaihto, kamera, ohjaimet, tasot ja virhetilanteet.
- Samsung Galaxy A16: kosketusohjaus, WebGL, suorituskyky ja kaikki uudet reitit.
- Vertaa previewn lähde-SHA:ta, deployment-ID:tä ja testattua URL:ia; älä hyväksy eri commitista tehtyä testausta.
- Kirjaa jokaisesta vaiheesta PASS/FAIL/OPEN ja säilytä palautuspaketti sekä tarkistussummat.

### E. Julkaisuportti
- Tuotanto julkaistaan vasta, kun yhdistetty lähde, reititys, käynnistys ja hahmot on hyväksytty.
- Testaa tuotantoympäristön build ennen aliasin vaihtoa ja varmista lopuksi tuotanto-URL.
- Älä poista tai arkistoi `astral-chase-preview`-projektia ennen kuin yhteinen julkaisu on todistettavasti toimiva ja palautuspolku on tallessa.

## 5. Julkaisun hyväksymiskriteerit

- [ ] Vain yksi ensisijainen Astral Vercel -projekti ja yksi yhteinen aloitussivu käyttäjälle.
- [ ] Astral Chase on oikea integroitunut moduuli, ei vanhan Pupupeli-deploymentin uudelleennimeäminen.
- [ ] Pelin 3D-hahmot käyttävät yhteistä Astral WebGL -renderöijää.
- [ ] Lohikäärme on oletus ja kettu näkyy oikeana kolmioverkkogeometriana.
- [ ] Kaikki viisi moduulia ja niiden reitit säilyvät toimivina.
- [ ] Automaattitestit, selain-QA ja laite-QA kirjattu erikseen.
- [ ] Testattu commit-SHA vastaa julkaistavaa buildia.
- [ ] Palautuspiste ja SHA256-tarkistukset säilytetty.
- [ ] Tuotantoalias vaihdetaan vasta erillisellä hyväksytyllä julkaisuvaiheella.

## 6. Työskentelysäännöt

GitHub on ensisijainen lähdekoodi ja tiekartta. Vercel on preview- ja hyväksyttyjen julkaisujen ympäristö. Älä tee tuotantoon testimuutoksia, älä siivoa vanhoja koonteja tai palautuspisteitä ennen niiden riippuvuuksien tarkistusta, äläkä merkitse selaimessa tai puhelimessa testaamatonta ominaisuutta hyväksytyksi.


## 7. Astral Chase -integraation toteutus 7.12.2026

- Toteutushaara: `integration/astral-chase-single-project01`.
- Draft PR: [#39 — Integrate Astral Chase into the shared Astral project](../pull/39).
- Yhteiseen buildiin on siirretty nykyisen WebGL-peliversion lähdekoodi: 17 Liitutaulun hahmo-/runtime-moduulia, 3 pelitiedostoa, 26 yhteisen hahmo-/animaatiorajapinnan moduulia sekä sisäänrakennettu lohikäärmeen mallipaketti.
- Julkinen reitti on `/astral-chase/`; aloitussivulle lisätään Astral Chase -kortti. `pupupeli` säilyy vain sisäisenä lähdekoodin kansiona ja teknisissä tunnisteissa.
- Buildiin lisättiin automaattiset tarkistukset: lähdetiedostojen olemassaolo ja JavaScript-syntaksi, hahmo-/animaatiosovittimien testit, lohikäärmeen 71 osan / 32 nivelen mesh-validointi, alkuperäisen Reaktorin renderöijän käyttö ja yhteisen aloitussivun reittikortti.
- `board-source/asset-manifest.json` päivitettiin 20 uudella lähdeassetilla.
- **Tila:** lähdekoodi ja build-integraatio ovat PR:ssä; Vercel-previewn build-tulos ja selaintestaus odottavat. PR ei ole yhdistetty eikä tuotantoa ole muutettu.
- Erillinen `astral-chase-preview`-Vercel-projekti säilytetään palautus-/vertailupisteenä. Sen deploymentin Git-lähdettä ei ole Vercelin metatiedoista voitu todentaa, joten sitä ei poisteta eikä sen aliaksia muuteta ennen yhteisen previewn hyväksyntää.


### Buildin ensimmäinen palautesykli

- Ensimmäinen yhteisen projektin preview-build `dpl_GYUewY2cLceYNuS6ZgkaPzzPGsBr` pysähtyi `board-source/verify.cjs`-tarkistukseen: uudet manifestirivit käyttivät Git-blob-SHA:ta, vaikka projektin tarkistin odottaa tiedoston raakasisällön SHA-1:tä.
- Korjaus tehty: 21 manifestimerkintää (20 uutta pelin/lähdemoduulien assettia ja päivitetty Liitutaulun HTML) laskettiin uudelleen raakasisällöstä oikeilla UTF-8-tavukooilla.
- Lisäksi Liitutaulun HTML:ään lisättiin lohikäärmeen vienti- ja yhteisten pupu/kettu-hahmojen latausmoduulit, joita buildin integraatiotesti edellyttää.
- Epäonnistunutta previewta ei käytetä julkaisuun. Seuraava preview tehdään korjatusta commitista.


### Reaktorin yhteisen WebGL-renderöijän lähde

- Buildin lisävalidointi paljasti, että Astral Chase -pelin integrointiin tarvittava `AstralSharedAnimationSceneV1` ei vielä sisältynyt `main)-haaran Reaktorin lähdepakettiin.
- Siirsin yhteisen renderöijän kanssa validoidun Reaktorin kuusi lähdechunkia ja niitä vastaavan `reactor-source/manifest.json`-tiedoston samasta lähdehaarasta kuin nykyinen lohikäärme-/hahmointegraatio.
- Näin pelin iframe voi käyttää Reaktorin alkuperäistä WebGL-kontekstia; rinnakkaista toista renderöijää ei tehdä oletukseksi.
- Seuraava preview testaa nyt myös tämän Reaktori–Astral Chase -rajapinnan. Tuotanto pysyy koskemattomana.


### Previewn toinen palautesykli ja animaatiotilan eteneminen — 8.12.2026

- Yhteisen projektin Vercel-preview on valmistunut tilaan **READY**: deployment dpl_7Q8T3TTa7JWwvWN6KHxchwNJzJZ1.
- Preview-URL: https://astral-fusion2-alfa-r53yi0vy9-randuxnet-4977.vercel.app
- Deploymentin lähdehaara: integration/astral-chase-single-project01; commit: 97be302741dcdbcefaa74bd5d4e511985ad39209; commit-viesti: use validated shared-renderer overlay as Astral Chase reactor host.
- Tämä vahvistaa yhteisen projektin buildin valmistumisen, ei vielä selainkäytön, reittien, hahmojen tai mobiilin hyväksyntää. Julkista reittiä /astral-chase/ ei ole vielä varmennettu selaimessa.
- Aiempi GitHub Actions -ajo 609 (47830495009) on PASS haaran fix/pupupeli-dragon-shared-renderer01 commitille 1d3edb79803919226f4ad31a79dc80381d6a1b2d; se ei ole sama commit kuin yllä oleva yhteisen projektin preview, joten sitä ei kirjata integraatiobranchin CI-hyväksynnäksi.
- Vercelin deploymentin lisätietojen ja runtime-/build-lokien lukeminen palautti käyttöoikeusvirheen 403. READY-tila on vahvistettu preview-kortista; lokien sisältöä ei väitetä tarkistetuksi.
- **Seuraava työ:** selain-QA yhteisen previewn aloitussivulle ja /astral-chase/-reitille; tarkista oletuslohikäärme, oikea kettuverkko, hahmonvaihto, kameran ja kosketusohjainten toiminta sekä Reaktori–Liitutaulu–Chase-renderöijän yhteys. Sen jälkeen Galaxy A16 -testi.
- Tuotantoalias, nykyinen tuotanto ja erillinen astral-chase-preview säilyvät koskemattomina. PR #39 pysyy avoimena, kunnes hyväksymisportit on läpäisty.


### Lohikäärmeen nivelletyn animaation auditointi — 8.12.2026

- Kooditarkistus löysi animaatiointegraatiosta avoimen aukon: Chase-pelin game.js julkaisee lohikäärmeen yhteiseen WebGL-renderöijään noin 30 Hz, mutta kutsuu createDragonSharedFrame-apuria staattisella dragonSharedMesh-mallilla. Apuri muodostaa pose-kentän tyhjänä (joints: {}); game.js ei tällä hetkellä evaluoi lohikäärmeen 32 nivelen asentoa eikä deformoi 71 mesh-osaa animaatiokellon perusteella.
- Siksi muuttuva tick/clipId ei yksin todista siipien, raajojen tai hännän liikettä. Lohikäärmeen 3D-meshin ja renderer-yhteyden build-tuki on olemassa, mutta nivelletty lentoanimaatio on edelleen OPEN.
- Seuraava tekninen työ: deterministinen lohikäärmeen pose-evaluator 32 nivelelle; siipikalvojen wingAttachments- ja hännän tailSeam-yhteyksien säilytys; 71 osan deformointi ja yhteiseen renderer-frameen julkaisu; testit, jotka todistavat nivelasentojen ja verteksien muuttuvan ajan mukana sekä osamäärän, materiaalien ja geometrian pysyvän validina.
- Tämä löydös on kirjattu PR #39 keskusteluun. Se on korjattava ennen kuin lohikäärmeen animaatiotila voidaan hyväksyä. Tuotanto pysyy koskemattomana.


### Lohikäärmeen nivelanimaatio ja uusi build-kierros — 8.12.2026

- Lisätty `games/astral-chase/dragon-animation-runtime.mjs`: deterministinen nivelhierarkian arviointi ja alkuperäisen kolmioverkon vertex-deformaatio liike-/idle-tilassa. Geometriaa ei korvata ellipsoideilla.
- Pelin 30 Hz yhteiseen renderöintiin kytkettiin animaatioruntime; renderöintisilta välittää nyt myös laskettujen nivelten pose-tiedot.
- Lisätty animaation geometria- ja determinismitestit. Testit on kytketty sekä Astral Chase -integraation build-tarkistukseen että `test:astral-chase`-komentoon.
- Päivitetty `board-source/asset-manifest.json` vastaamaan muuttuneen `pupupeli/game.js`-tiedoston raakasisällön SHA-1:tä ja UTF-8-kokoa. SHA-1-laskenta tarkistettiin vanhan lähdeversion tunnettua tarkistussummaa vasten ennen manifestin päivitystä.
- Ensimmäinen uusi Vercel-build pysähtyi lähdemanifestin vanhaan SHA-1-tietueeseen; syy korjattiin. Toinen build-kierros on käynnistetty commitista `1ef81133035fc3b008e1ef85254e8873fae63011`, deployment `dpl_3HTyZSVyq8VUzhjN9gru9hxfWtRz`. Sen testitulosta ei ole vielä vahvistettu.
- **Avoimet hyväksyntätestit:** 71 osan todellinen nivel-/siipigeometrian liike, siipikalvojen kiinnitysten ja hännän saumojen käyttäytyminen, visuaalinen selain-QA ja Galaxy A16 -kosketus/WebGL-QA.
- Tuotantoaliasia ei muutettu. PR #39 pysyy avoimena; aiempi READY-preview ei sisällä tätä uutta animaatiototeutusta.


### Lohikäärmeen geometriakiinnitykset ja testien yhteensovitus — 8.12.2026

- Jaettu mesh-silta säilyttää nyt jokaisen kolmioverkon kärjen alkuperäisen pisteindeksin (`sourcePointIndices`). Animaatioruntime käyttää tätä tietoa siipikalvojen `wingAttachments`-kiinnitysten seuraamiseen ja hännän `tailSeam`-saumojen sulkemiseen.
- Lisätty erillinen synteettinen testi siipikalvon liikkeelle ja hännän saumapisteen yhtäsuuruudelle viereisen segmentin kanssa. Koko 71-osaisen / 32-nivelisen oletuslohikäärmeen testi tarkistaa lisäksi muuttuvan geometrian ja säilyvän topologian.
- Edellinen build saavutti 53/53 yleistä projektivaihetta, mutta integraation oma Node-testisarja pysähtyi vanhaan renderöintisiltatestin staattiseen kutsuodotukseen. Testi päivitettiin tarkistamaan animoitu mesh ja uusi frame-kutsu. Tämä ei ollut renderöijän tai tuotannon virhe.
- Uusi preview-build käynnissä commitista `1d5a95d5733bb96e69ffbd5521efd98da20b6750`, deployment `dpl_6bpMzZB9AsAzxygW5zgB6Qd5TND5`. Testitulosta ja selaimen visuaalista QA:ta ei ole vielä vahvistettu.
- Tuotantoaliasia ei muutettu. Selain-, Android- ja Galaxy A16 -testit ovat edelleen avoinna.


### Lohikäärmeen nivelruntime — hyväksytty preview-build — 8.12.2026

- Korjattu molemmista animaation integraatiotesteistä kirjaimellinen `\\n`-rivinvaihto syntaksivirheeksi oikeaksi rivinvaihdoksi. Testitiedostot: `pupupeli-dragon-default.test.mjs` ja `dragon-renderer-bridge.test.mjs`.
- Vercel preview-build `dpl_3PwuWxjwL18QBr84pJwSePfFJU5B` on **READY** commitista `d252b4abe64c65084a429869a61f500330ca38b8`. Koonti: 53/53 projektivaihetta läpi; Astral Chase -integraatiotesti 82/82 läpi, 0 epäonnistumista; `ASTRAL-CHASE-INTEGRATION01 PASS`.
- Lohikäärmeen testitulokset: 71 osaa / 32 niveltä; geometria muuttuu, topologia säilyy, idle on deterministinen, siipikalvot seuraavat kiinnityspisteitä ja hännän saumapisteet pysyvät yhtenäisinä. Yhteisen renderöintisillan ja pelin kutsupolun testit läpäisty.
- Preview: `https://astral-fusion2-alfa-lsn0d4o1b-randuxnet-4977.vercel.app/astral-chase/`. Vercelin build on valmis, mutta selainpohjainen visuaalinen QA ei ollut saatavilla tässä tarkistuksessa (esikatselureitti ei auennut selaintyökalulla). Android/Galaxy A16 -testi on edelleen tekemättä.
- **Ei tuotantojulkaisua:** tuotantoalias ja erilliset tuotantoreitit jätettiin ennalleen.



### Astral Chase -kettuverkon ja yhteisen renderöinnin testit — 8.12.2026

- Korjattu `board-source/asset-manifest.json`-tiedoston `pupupeli/game.js`-tietue vastaamaan tiedoston raakasisällön SHA-1:tä ja UTF-8-kokoa. Tarkistussumman laskenta ristiintarkistettiin tunnetulla lähdetiedostolla.
- Lisätty `games/astral-chase/fox-shared-character-adapter.test.mjs`: neljä testiä tarkistaa ketun 40+ osan lähdemallin, kolmioverkon muodostuksen, yhteisen nivelskeletin ja materiaalit, verteksikohtaiset skinning-painot, kävelyanimaation geometriamuutoksen sekä renderöintikehyksen julkaisemisen.
- Uusi testitiedosto on kytketty sekä `test:astral-chase`-komentoon että `ASTRAL-CHASE-INTEGRATION01`-preview-buildiin. PUPU-24:n olemassa olevat testit varmistavat ketun liikkumisen, hypyn ja kameran; pupun pesä- ja porkkanatehtävät jäävät vain pupulle.
- Vercel-preview `dpl_Ca5EisujRc5xVuee6PpqLAPpsxLK` on **READY** commitista `979c8b3b8439398b030c54fff9177c825b3306e0`. Build: 53/53 vaihetta; Astral Chase -testisarja: **86/86 läpi, 0 epäonnistumista**; `ASTRAL-CHASE-INTEGRATION01 PASS`.
- Preview: https://astral-fusion2-alfa-m1f4c685b-randuxnet-4977.vercel.app/astral-chase/
- Tämä on lähdekoodin, geometria-/animaatiotestien ja preview-buildin hyväksyntä, ei visuaalinen selain- tai laitehyväksyntä. Selaimen visuaalinen tarkistus ja Android/Galaxy A16 -testi ovat edelleen avoinna.
- **Tuotantoa ei muutettu:** tuotantoalias ja erilliset tuotantoreitit säilyvät ennallaan. PR #39 pysyy avoimena, kunnes selain- ja laitetestit on hyväksytty.


### Astral Chase — käynnistysvirheen juurisyy ja korjaus — 8.12.2026

- Käyttäjän ilmoittama käynnistyskaatuminen käsitellään julkaisun estävänä. Aiempi 86/86-testitulos ei ollut selaimen käynnistystesti.
- Toistettu previewn selaimessa Playwright/Chromiumilla. Pelin HTML, kaikki kymmenen Pupun riippuvuusmoduulia sekä yhteisen animaation/ketun moduulit latautuvat HTTP 200; pelisivulla ei ollut JS pageerror-virheitä tässä testissä.
- Todellinen integraatiovirhe löytyi piilotetusta Reaktori-iframe:sta: `/reaktori/` palautti vanhan CP241G126-sivun, jossa `AstralCutawayV1` ja WebGL olivat valmiina, mutta `AstralSharedAnimationSceneV1` puuttui. Peli odotti tätä API:a 8 sekuntia ja siirtyi sitten omaan canvas-WebGL-renderöintiin, vaikka iframe:n oma WebGL-konteksti jäi käyntiin. Tämä aiheuttaa tarpeettoman rinnakkaisen WebGL-kuorman ja on uskottava mobiilin käynnistyskaatumisen syy.
- Build-skripti `experiments/ASTRAL-CHASE-INTEGRATION01/publish.mjs` validoi kuudesta SHA/size-tarkistetusta lähdechunkista kootun uuden Reaktori-overlayn, mutta ei aiemmin kopioinut sitä `dist/reaktori/index.html`-tiedostoon. Siksi preview julkaisi vanhan Reaktorin vaikka integraatiotesti tarkisti uuden lähdekoodin.
- Korjaus commitissa `dec8c7047f7142894a0e9a5071d1a91f621631ee`: julkaise täsmälleen validoitu `reactorHtml` Reaktorin dist-sivuksi ja tarkista julkaistusta tiedostosta samat neljä integraatiomerkkiä. Tämä estää testejä hyväksymästä pelkkää lähde-overlayta, jota käyttäjä ei oikeasti saa.
- Korjaus on integraatiohaarassa; uusi preview-build ja selaimen iframe-API:n käynnistystarkistus odottavat. Tuotantoa tai tuotantoaliaksia ei muuteta. PR #39 pysyy avoinna.
- Avoin hyväksyntä: uuden previewn on ladattava `AstralSharedAnimationSceneV1`, raportoitava `contextReady=true` ja `glReady=true`, pelin on valittava Reaktorin renderöijä ilman toista WebGL-kontekstia; tämän jälkeen Android/Galaxy A16 -testi.


### Astral Chase — korjatun previewn selainkäynnistys — 8.12.2026

- Korjaus julkaistu previewyn: `dpl_2ZwuqwRoui81y3h6y8u8iNhU3fdc`, READY, commit `784deb12005bb389e49705f727c32c154918b469`.
- Build läpäisi 53/53 projektivaihetta, Astral Chase -testit 86/86 (0 fail) ja `ASTRAL-CHASE-INTEGRATION01 PASS`.
- Playwright/Chromium-smoketesti 390×844-viewportilla: `/astral-chase/` HTTP 200; pelisivun JS-virheet 0; epäonnistuneet pyynnöt 0; HTTP-virheet 0.
- Reaktori-iframe: `AstralSharedAnimationSceneV1` löytyy, `contextReady=true`, `glReady=true`; alkuperäinen Reaktorin WebGL on käytössä. Pelin oma canvas on piilotettu (`display:none`), renderöijän `extraCanvasCount=0`, `extraCameraCount=0`, virhe `null`, Reaktorin fysiikka-/poimintakirjoituksia 0.
- Reaktorin yhteinen kohtaus raportoi 76 osaa ja lohikäärmeen animaatiokehyksen; selainkäynnistys ei enää käytä vanhaa rinnakkaisen WebGL:n fallback-polkuansa.
- **Hyväksytty:** korjatun previewn selainkäynnistys ja Reaktorin yhteisen renderöijän yhteys. **Avoin:** käyttäjän todellisen Android/Galaxy A16 -laitteen kosketus-/GPU-testi ja visuaalinen hyväksyntä. Tämä headless-smoketesti ei korvaa laitetestiä.
- Tuotantoaliasia ei muutettu. PR #39 pysyy avoinna.


### Astral Chase — Reaktorin kammionäkymän erottaminen pelistä — 8.12.2026

- Syy löytyi: pelin iframe käyttää parametria `astralEmbedded=PUPUPELI`, jonka nykyinen Reaktorin upotustila nostaa Reaktorin 3D-paneelin koko näytölle ja näyttää sen kammiorenderöinnin. Sama WebGL-konteksti piirtää myöhemmin pelihahmot, mutta aiemmin myös Reaktorin omat meshit ja näkymä piirtyivät ensin.
- Korjaus commitissa `2753daa28d5661adb77388097f6cdd8a8be03e59`: build-skripti lisää upotettuun renderöintitilaan erillisen haaran. Se käyttää alkuperäistä Reaktorin WebGL-kontekstia, kameraa ja shaderia, tyhjentää näkymän ja piirtää vain `AstralSharedAnimationSceneV1)-rajapinnan hahmoframet. Reaktorin kammion osat, lämpö-/jäähdytys- ja muut Reaktorin overlay-piirrot ohitetaan tässä tilassa. Normaali Reaktorin sivu ei muutu.
- Build tarkistaa, että render-only-haara on mukana julkaistussa Reaktorin HTML:ssä. Seuraava vaihe on preview-build sekä selain-QA: varmista, että Astral Chase näyttää pelimaailman/hahmot eikä Reaktorin kammiota, ja että hahmojen animaatio, kamera sekä peliohjaimet säilyvät.
- Tila: lähdekoodikorjaus tehty integraatiohaaraan; preview- ja selainvarmennus odottavat. Samsung Galaxy A16 -testi on tämän jälkeen yhä erillinen hyväksyntäportti. Tuotantoa tai tuotantoaliaksia ei muutettu.


### Astral Chase — yhden WebGL-näkymän käynnistyskorjaus — 8.12.2026

- Poistettu pelin käynnistyksestä piilotettu Reaktori-iframe ja sen rinnakkainen WebGL-konteksti. Peli käyttää nyt suoraan näkyvää `#pupu-world`-canvas-näkymää; renderöijän ennenaikainen valmiustila ei voi enää piilottaa ainoaa näkyvää pelikuvaa.
- Sisäänrakennettu 71-osainen lohikäärme valitaan oletukseksi vain, kun sen paikalliset WebGL-meshit on luotu. Sama paikallinen renderöintipolku piirtää pelimaailman ja animaation.
- Reaktorin julkaistun HTML-koonnin kirjaimellinen `\\n<style`-tekstisolmu normalisoidaan ja sille lisättiin build-esto. Tämä poistaa kuvassa näkyneen ylimääräisen `\\n`-tekstin.
- Lisätty regressiotestit, jotka varmistavat yhden näkyvän WebGL-canvasin, iframe-riippuvuuden poistumisen ja natiivin lohikäärmeen paikallisen mesh-renderöinnin.
- Tämä on lähdekoodikorjaus integraatiohaarassa. Preview-build, selainkuva/visuaalinen QA ja fyysinen Android-testi ovat vielä suoritettava; tuotantoa ei muuteta.


### Astral Chase — preview-buildin hyväksyntä — 8.12.2026

- Vercel Preview: READY (`dpl_6bck7s678oMUgTGBLpgPnNCNRyNU`), commit `9918bfdf8ab69df1b4b6a086340bc1a8dd84dc34`.
- Build: 53/53 vaihetta onnistui. Pupupeli/Astral Chase -testit: 87/87 läpi, 0 virhettä. `ASTRAL-CHASE-INTEGRATION01 PASS` (17 moduulia, 27 jaettua hahmotiedostoa, 5 lohikäärmeen runtime-tiedostoa).
- Esikatselujulkaisu on valmis, mutta selainpohjainen visuaalinen hyväksyntä ja fyysinen Android-kosketustesti ovat vielä tekemättä. Tuotantoon ei ole julkaistu eikä tuotantoaliaksia muutettu.


### Astral Chase — mobiililennon ja silmäkameran korjauskierros — 8.12.2026

- Puhelintestissä preview käynnistyi, mutta lohikäärmeen lentoonlähtö ei aktivoitunut luotettavasti ja `Hahmon silmät` -kamera näytti siipeä/kehoa sivusta. Tämä on hyväksyntätestin havainto; tuotantoon ei tehdä muutosta.
- `game.js`: lohikäärmeen silmäkameran silmäpistettä siirrettiin eteen ja ylemmäs sekä katselupistettä kauemmas eteen; lentotilan painike käyttää nyt mobiilissa `click`-tapahtumaa ja yhteistä lentotilan vaihtofunktiota. Lentokorkeuden katto pidettiin aiemman pelisopimuksen mukaisena 2,8 yksikössä.
- Lentokyky rajataan vain lohikäärmeen capability-olioon, jotta pupun, ketun ja käärmeen vanhat ohjaussopimukset eivät muutu. `asset-manifest.json` päivitettiin vastaamaan täsmälleen muokattua `game.js`-tiedostoa.
- Ensimmäinen korjaus-CI (#56) epäonnistui: vanhat testit odottivat aiempaa 2,8-korkeuden lentoa, aiempaa `leaveBurrow`-lähdekoodimuotoa sekä capability-olion vanhaa rakennetta. Korjasin pelin yhteensopivuuden ja päivitin regressiotestit näihin todellisiin sopimuksiin. Uuden korjauscommitin CI-tulos odottaa vielä GitHub Actions -ajoa.
- Viimeisimmät korjauscommitit: `38962cc9989d9d0015e73855278c5fba30b6cb6e` (pelikoodi), `6e589ad824159b45e775091e227c4c20945d6d8e` (pelin tarkistussumma manifestissa) ja `32c7e4cc2220483b2f1e59344c7ecfca88737ddb` (regressiotestit).
- Seuraavat hyväksyntäportit: (1) CI/build + kaikki testit, (2) uusi Vercel Preview ja julkaistujen assettien/manifestin tarkistus, (3) selaimen silmäkameran ja lentopainikkeen visuaalinen QA, (4) fyysinen puhelintesti. Vasta käyttäjän hyväksymän puhelintestin jälkeen voidaan julkaista loppukäyttäjille. Tuotantoaliaksia ei ole muutettu.


### Astral Chase — CI:n jälkivarmennus ja mobiilihuomiot — 9.12.2026

- Integraatiohaaran nykyinen PR #39 head on `cda89885d6bcb61f4c4e3cc2313291ae4da23d7d`. GitHub Actions -ajo #88 (`48172975811`) valmistui 8.12.2026 klo 22:09:27 UTC tuloksella SUCCESS. Kaikki jobin vaiheet, mukaan lukien Node-ympäristön tarkistus, yhden staattisen buildin/API-eristyksen tarkistus, offline-build ja reittien tarkistus, valmistuivat onnistuneesti.
- Edellinen saman haaran push-ajo #81 (`48172749157`) epäonnistui, mutta sitä seurannut PR-ajo #88 onnistui eri head-SHA:lla. Aiemman virheen yksityiskohtia ei tulkita korjatuksi yleisesti ilman kyseisen ajon lokien tarkastusta; nykyinen todistettu hyväksyntä koskee vain SHA:ta `cda89885...`.
- PR #39 pysyy avoimena, kohdehaara on `main`; sitä ei yhdistetä eikä tuotantoa muuteta tässä työvaiheessa.
- Käyttäjän viimeisimmät käyttöhuomiot: vapaa kamera lukittuu yhteen paikkaan ja pupu renderöityy valittuna virheellisesti. Nämä ovat toistettavuutta ja visuaalista tarkistusta vaativia avoimia vikoja; onnistunut CI ei osoita niiden korjaantuneen. Lohikäärmeen lento-/silmäkamera-korjausten selain- ja fyysisen laitteen hyväksyntä pysyy erillisenä.
- Preview: viimeisin roadmapissa yksilöity READY-preview on aiempi build; tälle `cda89885...`-headille ei tässä ajossa varmennettu uutta Vercel Preview -deploymentia. Preview-tilaa ei siten merkitä tämän SHA:n osalta hyväksytyksi.
- Seuraava konkreettinen vaihe: toista kamera- ja pupun renderöintivirheet nykyisellä preview-headillä, tarkista kameran päivitys-/ohjauspolku sekä valitun hahmon mesh- ja scene-tilan synkronointi, lisää kummallekin regressiotesti ja varmista julkaistut assetit. Älä merkitse puhelintestiä läpäistyksi ilman fyysistä laitetta.


## 5. TESTI33 — alkuperäinen 2D-peli yhteisellä etusivulla (9.12.2026)

- TESTI33 on alkuperäinen erillinen 2D-peli, ei Astral Chasen 3D-versio. Säilytettävät lähteet ovat `observatorio/pupu-ja-pako.html` ja `observatorio/pupu-engine.mjs`; pelisivu käyttää omaa 2D Canvas -näkymää ja omaa determinististä pelimoottoria.
- Pelin ominaisuuksiin kuuluvat porkkanoiden kerääminen, maanalainen pesä/tunnelit, ketut, käärmeet, hyppyvoima, paikallinen tallennus sekä käyttäjän erikseen kutsuma paikallinen AI-mock. Pelisivun koodi ei tee verkkokutsuja; tämä on erotettava Astral Chasen 3D-renderöijästä ja sen hahmomoduuleista.
- Integraatiohaaraan on lisätty Vercelin erillinen `/testi33/`-reitti, joka palvelee alkuperäistä 2D-pelisivua osoitteesta `/observatorio/pupu-ja-pako.html`. Pelin engine pysyy omana tiedostonaan ja suhteellinen moduulituonti säilyy.
- Yhteisen etusivun build-skripti lisää omat kortit sekä Astral Chaselle (`/astral-chase/`) että Testi33 2D -pelille (`/testi33/`); kortit lisätään sekä juurietusivulle että vanhalle `/aloita/`-reitille. Tarot-kortin nimi erotetaan pupupelistä.
- Build-skriptiin lisättiin sulkeutuvat tarkistukset: 2D-sivun ja engine-tiedoston olemassaolo, moduulituonnin ja canvasin tunnisteet, paikallisen AI-mockin ilmoitus, verkkokutsujen puuttuminen, engine-moduulin Node-syntaksitarkistus sekä molempien etusivukorttien reittitarkistus.
- **Tila (9.12.2026):** GitHub CI PASS: 53/53 build-vaihetta, 96/96 Astral Chase -testiä ja 10/10 alkuperäisen 2D-pelimoottorin testiä. Vercel Preview READY commitilla `816562ba4794f55ad081b25a50ac6636a13eec00`: `https://astral-fusion2-alfa-m2043r8dy-randuxnet-4977.vercel.app/`. HTTP-smoke PASS (200): `/`, `/aloita/`, `/testi33/`, `/observatorio/pupu-engine.mjs` ja `/astral-chase/`. Molemmat pelikortit löytyvät yhteiseltä etusivulta; sisäinen ALFA-testibanneri, tekniset QA-linkit ja vanhentunut puhelintestausväite on poistettu, AI-avusteisen ohjelmoinnin varoitus säilytetty.
- **Avoinna:** fyysistä Android-laitetestiä ja pelien varsinaista vuorovaikutteista selain-/kosketustestausta ei ole tehty tässä työvaiheessa. HTTP 200 ja automaattiset testit eivät todista pelattavuutta puhelimella.
- **Tuotanto:** tuotantoaliasia ei ole muutettu. Preview on valmis puhelintestiä varten; tuotantoon siirto tehdään vasta laitetestin hyväksynnän jälkeen.


## 6. Julkaisutilanne ja pelien erillinen työjono — 9.12.2026
Tämä osio on uusin tilannekuva ja syrjäyttää aiemmat vanhentuneet julkaisu-/reititysväitteet siltä osin kuin ne ovat ristiriidassa tämän osion kanssa.

### Yhteinen Astral-julkaisu (vain aidosti yhteiset muutokset)
- Yksi Astral-projekti ja yhteinen aloitussivu säilyvät. Pupu ja pako sekä Astral Chase ovat kaksi eri peliä, omilla sivuillaan, pelimoottoreillaan, ohjauksillaan ja hyväksymistesteillään.
- Yhteiseen aloitussivuun ja julkaisuputkeen tehdyt yhteiset korjaukset koskevat molempia: molemmilla on oma kortti/linkki, näkyvät \`\\n\`-rivinvaihtomerkit on korjattu oikeiksi rivinvaihdoiksi, julkisen sivun sisäinen ALFA/QA-teksti on poistettu ja AI-avusteisen ohjelmoinnin varoitus on säilytetty.
- Pysyvä tuotanto-osoite https://astral-fusion2-alfa.vercel.app/ on päivitetty viimeisimpään hyväksyttyyn yhteisen etusivun julkaisuun. Julkaisun lähdecommit: 306941dc180ca5bd3b77a23a2df938f9a94d3e7f. Julkaisun HTTP-tarkistukset: /, /aloita/, /observatorio/pupu-ja-pako.html, /astral-chase/ ja /observatorio/pupu-engine.mjs palauttivat 200. Tämä todistaa reittien latautumisen, ei pelien kaikkien toimintojen hyväksyntää.
- Molempien pelien julkaisukortit ovat käyttäjän mukaan näkyvissä tuotannossa. Pelien omia toiminnallisia korjauksia ei saa kuitata yhteisen etusivun tai julkaisupolun korjauksilla.

### Peli A — Pupu ja pako (alkuperäinen 2D-peli)
- Käyttäjälle näkyvä nimi on **Pupu ja pako**. Se on alkuperäinen 2D-peli omalla sivullaan ja omalla moottorillaan; sitä ei nimetä Astral Chaseksi eikä sen ohjauslogiikkaa yhdistetä Astral Chasen 3D-ohjaukseen.
- Julkaisusivun dokumenttiotsikko on korjattu muotoon "Astral · Pupu ja pako"; tekninen TESTI33-nimi ei ole käyttäjän näkyvä otsikko.
- **AVOIN UI-korjaus:** pelin AI-ohje jää näkyviin porkkanan noudon jälkeen. Ohjeen tulee poistua tai päivittyä, kun porkkana on noudettu; tarkka käyttäytyminen validoidaan pelitilasta.
- **AVOIN, erillinen myöhempi työvaihe:** Pupu ja pako -pelin omat ohjausongelmat. Ne ratkaistaan ja testataan tässä 2D-pelissä erikseen. Niitä ei saa sekoittaa Astral Chasen ohjaimiin.
- Näitä kahta pelikohtaista korjausta ei ole toteutettu tai varmennettu tässä julkaisutyössä. Aiemmat moottorin automaattitestit eivät todista AI-ohjeen tai käyttäjän ohjausongelmien korjaantumista.

### Peli B — Astral Chase (3D-peli)
- Astral Chase on erillinen 3D-peli. Se käyttää omaa pelitilaansa ja 3D-hahmo-/kamera-/ohjauspolkua; sitä ei saa yhdistää Pupu ja pako -pelin 2D-moottoriin.
- Astral Chasen aiemmin raportoidut kamera-, hahmon renderöinti- ja ohjaushavainnot pysyvät Astral Chase -työjonossa. Ne eivät ole Pupu ja pako -pelin vikoja eivätkä ratkea automaattisesti Pupu ja pako -pelin muutoksilla.
- Astral Chasen hyväksyntä vaatii omat selain- ja laitetestit. Pupu ja pako -pelin testituloksia ei saa käyttää niiden korvikkeena.

### Muutosten kohdistussääntö
- Jos muutos koskee vain yhtä peliä (AI-ohje, porkkanan keruu, 2D-ohjaimet, 3D-kamera, 3D-hahmomallit tai pelikohtainen animaatio), toteuta ja testaa se vain kyseisessä pelissä.
- Jos muutos aidosti koskee yhteistä infrastruktuuria (aloitussivu, yhteinen navigaatio, julkaisuputki, jaetut saavutettavuus- tai turvallisuusvaatimukset), toteuta se molempien pelien osalta ja lisää regressiotestit kummankin pelin reiteille.
- Jokaisessa tiekarttamerkinnässä ilmoitetaan selvästi kohde: **Yhteinen**, **Pupu ja pako** tai **Astral Chase**. Yhden pelin PASS ei ole toisen pelin PASS.
- Peli- ja laitetestit raportoidaan erikseen: build/HTTP, selainkäyttö, kosketusohjaus ja fyysisen laitteen hyväksyntä eivät ole sama asia.


## 7. Pupu ja pako — AI-opastuksen korjaus ja lisätasot — 9.12.2026
Kohde: **vain Pupu ja pako (alkuperäinen 2D-peli)**. Astral Chasen 3D-peliin ei tehdä tässä muutoksia.

- **AI-opastuksen korjaus lähdekoodissa:** #ai-intro piilotetaan ensimmäisen pienen porkkanan noudon jälkeen. Se piilotetaan myös silloin, kun suuri porkkana on jo mukana tai porkkanoita on toimitettu pesään. AI-vihjepainike jää näkyviin ja sitä voi käyttää myöhemmillä tasoilla. Tallennetussa pelissä jo kerätty porkkana pitää opastuksen piilotettuna myös uudelleenlatauksen jälkeen.
- **Taso 1 — Metsä:** nykyinen pintataso säilyy aloitustasona. Ketut ja pienet porkkanat säilyvät.
- **Taso 2 — Maanalainen sokkelo:** nykyinen tunnelimaailma on nostettu selkeäksi toiseksi tasoksi. Käärmeet, suuri porkkana ja pesään palautus säilyvät. Kun suuri porkkana toimitetaan pesään, peli siirtyy tasolle 3.
- **Taso 3 — Taivas:** lisätty uusi pilvitasanteisiin perustuva maailma, taivaan suuri porkkana ja linnut vaaratekijöiksi. Porkkana kerätään taivaan oikeasta yläkulmasta ja kuljetetaan takaisin pilvipesään. Pelin voitto tapahtuu tämän tehtävän jälkeen.
- **Suuren porkkanan visuaalinen erottuvuus:** suuri tehtäväporkkana piirretään molemmilla lisätasoilla selvästi pikkuporkkanoita suurempana, kultaisella hehkurenkaalla, leveämmällä oranssilla muodolla ja koristelehdillä. Porkkanan alle ei piirretä tekstiä. Pikkuporkkanan alkuperäinen pieni muoto ja väri säilyvät. Renderöinnin regressiotesti tarkistaa erottuvat esitystavat.
- Pelin tilanne näyttää tason nimen (Metsä / Maan alla / Taivas). Tallennus ja vanhat v1-tallennukset säilyvät yhteensopivina; aiemmin tallennettu pinta-/maanalainen peli jatkaa oikealla tasolla.
- Pelikohtaiset testit kattavat karttojen mitat, siirtymän tasolta 2 tasolle 3, taivaan porkkanan keruun ja palautuksen, AI-vihjeen kohteet sekä taivastason tallennuksen palautuksen.
- **Toteutuksen tila:** lähdekoodimuutokset ovat haarassa feature/pupu-ja-pako-levels01 ja luonnos-PR:ssä #46 (kohdehaara integration/astral-chase-single-project01). GitHub Actionsin pelimoottoritestit: **12/12 PASS**; koko Astral CI/build: **53/53 PASS**. Vercel Preview READY: deployment dpl_CaKzNoyPYXcHYtGc8PcNiriwUGvd, commit 43eabb976647d6f91ceb67c14b261014f9a18f06, URL https://astral-fusion2-alfa-3h5oqo9sa-randuxnet-4977.vercel.app. HTTP 200 varmennettu etusivulle, Pupu ja pako -pelisivulle ja moottorimoduulille; julkisessa etusivussa molempien pelien kortit säilyvät. Tuotantoa ei muutettu.
- **Avoimet hyväksyntäportit:** pelattava selain-QA (kolmen tason visuaalinen toiminta, siirtymät, AI-opastuksen katoaminen ensimmäisen porkkanan jälkeen ja tallennus) sekä erillinen fyysinen puhelintesti. HTTP 200 ja automaattitestit eivät todista koko pelattavuutta. Pupu ja pako -pelin ohjausongelmat on edelleen rajattu myöhempään erilliseen työvaiheeseen.

## 8. Senaatintori — Taikurin talon hissiperustus ja D16M — 14.12.2026
Kohde: **Astral / Senaatintorin Taikurin talo / Liitutaulun yhteinen XYZ-geometriaydin**. Senaatintori on Astralin kartta, ei erillinen peli tai renderöijä.

### Perustukset ja kerrosaukot
- **Toteutettu lähdekoodissa haarassa `feature/astral-wizard-elevator-d16m01`:** D16K Taikurin talon perustusrakenne sovitettiin D16M-hissikuilun mittoihin. Hissikuilulle varataan keskelle taloa 0,98 × 1,02 yksikön vapaa aukko; D16M:n nimellinen kuilu on 0,78 × 0,82 yksikköä, joten aukkoon jää asennusvara.
- Kolmen kerroksen tasot yhdenmukaistettiin hissin pysäkkikorkeuksiin: kellari −0,79, keskikerros 0 ja yläkerta +0,79. Jokaiselle tasolle piirretään kuilun aukon rajaus ja hissin kerroskynnys.
- Kellarin alapuolelle lisättiin hissikuilun perustusrengas sekä sivuille sidospalkit. Ne jäävät hissikorin liikeradan ulkopuolelle.
- Taikurin talon aloituskortin kuvaus kertoo nyt hissivarauksista. Muutos käyttää edelleen D16K:n ja Liitutaulun natiivia XYZ-geometriaa; rinnakkaista renderöijää ei lisätä.

### Hissin nykytila ja avoimet työt
- **D16M hissiydin:** natiivi kuilu- ja korigeometria, kolme pysäkkiä, kerroksen valintakysymys, ovien ohjaustila sekä matkustajan tunnisteen rajapinta on lisätty samaan kehityshaaraan. Yksikkötestin paikallinen tarkistus on aiemmin raportoitu PASS.
- **AVOIN — Astral-ajonaikainen integraatio:** D16M:n `onFrame`-tilaa ei ole vielä kytketty pelimaailman hahmon liikkeeseen. Hissikorin todellinen siirtymä, ovilehtien visuaalinen liike, Taikurin mukana kulkeminen, kerroskohtainen poistuminen ja törmäysten/putoamisen esto pitää toteuttaa ja testata ennen kuin hissiä kutsutaan pelissä toimivaksi.
- **AVOIN — karttaan sijoitus:** hissin ja Taikurin talon tarkkaa Senaatintorin sinisen talon ankkurikoordinaattia ei ole tässä muutoksessa vahvistettu. Perustusmuutos ei vielä sijoita tai julkaise taloa kartalle.
- **AVOIN — visuaalinen hyväksyntä:** D16K/D16M-yhdistelmää ei ole vielä vahvistettu selaimen 3D-esikatselussa eikä fyysisellä puhelimella. Lähdekoodimuutos ja yksikkötesti eivät ole sama asia kuin pelattavuuden hyväksyntä.

### GitHub ja palautusraja
- Muutokset ovat kehityshaarassa `feature/astral-wizard-elevator-d16m01`; hissiytimen luonnos-PR on **#110**. Tiekartta ja D16K-perustusmuutos kuuluvat samaan kehityshaaraan.
- PR:ää ei yhdistetä eikä tuotantoa tai Vercel-aliasta muuteta tämän työn perusteella.
- Seuraava hyväksyntäportti: tarkista Liitutaulun actorin päivitysrajapinta ja Astralin pelisilmukka, kytke hissikorin XYZ-liike ja matkustajan liike samaan koordinaattimuunnokseen, lisää ovien liike sekä kerroksesta poistuminen, ja aja automaattiset sekä selaimen 3D-testit.


### Taikurin talon hissin rakennekuvat ja XYZ-rakennusosat — 14.12.2026

- **Lisätty D16K-lähdekoodiin:** KONE MonoSpace DX- ja KONE 3000 MonoSpace -suunnitteluohjeiden pohjapiirros-, pystyleikkaus- ja kuilun 3D-leikkausperiaatteet on muunnettu pelin mittakaavan Liitutaulu-XYZ-rakenneosiksi.
- Talomallissa näkyvät nyt hissikuilun pystysuuntaiset ohjainkiskot ja sivutuet, jokaisen kerroksen ovipielet ja yläpalkki, kerrosaukkojen reunapalkit, kuilun yläpuolinen tukipalkki sekä hissikuopan pohjalaatta ja perustusrengas. Hissikorin liikerata jätetään vapaaksi.
- Rakenneosat ovat osa D16K:n natiivia XYZ-geometriaa ja samaa muokattavaa talomallia; erillistä renderöijää ei lisätä.
- **Mittakaavarajaus:** KONE-ohjeiden millimetrimittoja ei kopioida pelin yksiköiksi. Pelin hissikuilu ja kerroskorkeudet pysyvät D16M:n määrittäminä (kuilun nimellismitat 0,78 × 0,82; kerrokset −0,79 / 0 / +0,79). Rakennekuvat ovat geometrisen suunnittelun vertailumateriaalia, eivät rakennuslupapiirustuksia tai oikean henkilöhissin mitoitus.
- **Lähteet:** [KONE MonoSpace DX home lift planning guide](https://www.kone.co.th/th/Images/KONE_MonoSpace_HomeLift_SOC_221_WEB_tcm148-123827.pdf#page=4) (pohjapiirros ja pystyleikkaus); [KONE 3000 MonoSpace planning guide](https://and-au-syd-strapi-prod-public.s3.ap-southeast-2.amazonaws.com/KONE_Home_Lifts_with_Low_Ongoing_Costs_and_Excepti_1735614772_2cf84426a3.pdf#page=2) (kuilun pohja, leikkaus ja 3D-hahmotelma); [Helsingin kaupungin hissien hankinta- ja suunnitteluohje, 2026](https://www.hel.fi/static/liitteet-2019/Kymp/Att/Hissien_hankinta_ja_suunnitteluohje.pdf#page=9); [Tukes: Hissitöiden tekeminen](https://tukes.fi/tuotteet-ja-palvelut/hissit/hissitoiden-tekeminen); [Valtioneuvoston asetus hissiturvallisuudesta 1433/2016](https://www.finlex.fi/fi/lainsaadanto/2016/1433).
- **Vercel Preview:** READY, deployment `dpl_5YCx7J4KDHArHPEXFtqZNqFuDnij`, commit `d94deeddc591d3fdb7d7d3b902af8a75a96edb42`. Esikatselu: https://astral-fusion2-alfa-9322h1r0b-randuxnet-4977.vercel.app/liitutaulu/?view=3d
- **Selaimen smoke-testi:** Vercel Preview avattiin Chrome-selaimessa. D16K:n rakentaja palautti `ok:true`: 17 huonetta, 2 portaikkoa, 2 runko-/kattoryhmää sekä 4 kalustetta, jotka kaikki linkittyivät huoneisiin. 3D-geometria näkyi.
- **Renderöinnin rajaus:** selaintestissä `renderer=canvas` ja `webglReady=false`; tätä ei kirjata WebGL-testiksi. Kamerakulman ja lattioiden peittävyys vaativat vielä visuaalisen viimeistelyn, eikä fyysistä puhelintestiä ole tehty.
- **Avoin hissi-integraatio:** D16K:n kuilun rakenteet ja ovikehykset näkyvät talossa, mutta D16M:n liikkuvaa hissikoria, ovilehtien animaatiota tai Taikurin mukana kulkevaa hissimatkaa ei ole vielä liitetty tähän talomalliin.
- **Tila:** rakennekuvien periaatteet ja D16K:n XYZ-rakenneosat on lisätty ja Vercel Previewn selainkäynnistys on vahvistettu. Karttaan sijoitus, D16M:n runtime-integraatio, kameran/kerrosleikkauksen visuaalinen hyväksyntä ja fyysisen puhelimen QA ovat edelleen avoinna. Tuotantoa tai Vercel-aliasta ei muutettu.


## 9. Taikurin talon talotekniikka ja veden virtaussuunnat — 14.12.2026

- Uusi Liitutaulun XYZ-moduuli: `board-source/board/liitutaulu/d16v-house-services.js` (D16V).
- Taloon mallinnetaan viisi erillistä järjestelmäryhmää: sähkökeskus ja ryhmäjohdot sekä hissin syöttö/ohjaus; kylmä- ja lämminvesi; jätevesiviemäri ja tuuletettu nousu; kattosadevedet; perustusten salaojitus.
- Sähkökeskuksen mallipaikka on siirretty D16J:n kellarin tekniseen tilaan; vesi- ja sähköreitit seuraavat kolmen kerroksen huonejakoa. Sähkö- ja vesinousut on sijoitettu hissin keskikuilun ulkopuolelle. Hissin syöttö ja ohjaus ovat omana reittinään. Todellisia jännitteitä, kaapelikokoja, suojauksia tai putkimitoituksia ei ole määritelty.
- Kattokouru seuraa räystäslinjaa ja viettää erilliselle sadevesisyöksylle. Jätevesihaarat kulkevat kaltevina kohti erillistä pystynousua ja kellarin pääviemäriä. Sadevesi ja salaojat on erotettu jätevesistä. Salaojalla on oma tarkastus-/kokoojapisteen mallinnus.
- D16V sisältää `validateFlow()`-tarkistuksen, joka käy läpi jätevesi-, sadevesi- ja salaojareittien segmentit ja hylkää ylämäkeen kulkevat vaakasuuntaiset osuudet. Tämä on geometrian suuntatarkistus, ei hydraulinen mitoitus tai todellisen putkiston hyväksyntä.
- Liitutaulun `index.html` lataa D16V-moduulin, ja D16K:n talon täydennys kutsuu D16V:n `insert()`-toimintoa. Talotekniikka syntyy viitenä erillisenä muokattavana XYZ-ryhmänä.
- **Tila:** lähdekoodi lisätty kehityshaaraan. Automaattinen selaintesti, 3D-visuaalinen tarkistus, oikeiden huonekalusteiden ja putkipisteiden tarkka kohdistus, sadevesikaivon lopullinen sijoitus sekä puhelin-QA ovat AVOINNA. Reitit ovat suunnittelumallin koordinaatteja; ne eivät vielä osoita todellisia rakennuspiirustuksia.
- D16M-hissin liike-/ovisovitin on yhä erillinen avoin integraatiotehtävä. D16V ei sulje hissikuilua eikä siirrä putkia hissin liiketilaan.
- Ensimmäinen preview-build pysähtyi lähdemanifestin vanhaan D16K-tarkistussummaan; D16K-, Liitutaulu-index- ja D16V-hashit päivitettiin manifestiin. Korjatun SHA:n build on käynnistettävä ja tarkistettava uudelleen.
- Ei mergeä, tuotantoaliasin muutosta eikä julkaisua. Seuraava hyväksyntä edellyttää `validateFlow()`-testiä, buildia, selaimen 3D-tarkistusta ja sen jälkeen laite-QA:ta.

## 9. Taikurin talon ja hissin yhdistäminen — D16N — 14.12.2026

### Toteutettu lähdekoodissa
- Uusi `board-source/board/liitutaulu/d16n-house-lift.js` kokoaa olemassa olevan D16K-talorakentajan ja D16M-hissimallin samaan nykyiseen Liitutaulun 3D-työtilaan. Se ei kutsu D16K:n `startNew()`-toimintoa eikä tyhjennä aiempaa työtilaa.
- Liitutaulun `index.html` lataa D16M-hissiytimen ja D16N-kokoajan. D16K:n talon täydennystoiminto ohjataan käyttämään kokoajaa, kun se on ladattu.
- D16M tuottaa erilliset natiivin XYZ-geometrian hissikuilu- ja hissikoriryhmät sekä kellari-, keski- ja yläkerran pysäkit. D16N välittää kutsu-, kerrosvalinta-, askellus- ja tilatapahtumat Astralille.
- Talon perustuksen hissiaukko on 0,98 × 1,02 yksikköä; D16M:n nimellinen kuilurunko on 0,78 × 0,82 yksikköä. Kerrostasot ovat -0,79 / 0 / +0,79.

### Varmennetut testit
- D16N:n erillinen Node-harness: PASS — talon rakennuskutsun orkestrointi, hissin lisäys, kutsu, kerrosvalinta, askellus ja valmis-tapahtuma.
- D16N-tiedoston `node --check`: PASS.
- Tämä on moduulitason mock-/rajapintatesti. Se ei ole koko Liitutaulun build, selaintesti eikä fyysisen laitteen testi.

### Avoinna — ei saa merkitä valmiiksi
- D16M:n `onFrame`-tilatapahtuma on käytettävissä, mutta hissikorin XYZ-sijainnin muuttamista ei ole vielä kytketty vahvistettuun Liitutaulun actor-transform-rajapintaan eikä Astralin pelisilmukkaan. Siksi hissin näkyvää liikettä ja matkustajan mukana kulkemista ei ole vielä hyväksytty.
- D16N:n hissin lähtökoordinaatti on nykyisen erillisen talotyötilan paikallinen [0,0,0]. Taikurin talon ensimmäisen sinisen Senaatintori-talon tarkkaa kartta-ankkuria ei ole vahvistettu eikä taloa ole vielä sijoitettu kartalle tämän muutoksen perusteella.
- Hissin ovilehtien liike, kerroskutsun käyttöliittymä sekä Taikurin automaattinen nousu/poistuminen odottavat Astral-runtime-integraatiota.
- Ensimmäinen Vercel-preview-build pysähtyi QA02-lähdevarmistukseen vanhentuneen D16K-SHA1:n vuoksi. Korjasin `board-source/asset-manifest.json`-tiedostoon D16K:n sekä Liitutaulun index-, D16M- ja D16N-tiedostojen SHA1-/kokotiedot. Korjauksen jälkeinen build on käynnistettävä uudelleen.
- Selaimen visuaalinen smoke, WebGL ja Android-laite-QA ovat tekemättä tälle D16N-muutokselle.

### GitHub
- Kehityshaara: `feature/astral-wizard-house-lift-d16n01`.
- D16N-moduulin Node-harness-testi läpäisi paikallisesti; testitiedosto on `board-source/board/liitutaulu/tests/d16n-house-lift.test.cjs`.
- Draft PR #111: https://github.com/randuxnet-coder/astral-fusion2./pull/111. PR-keskusteluun lisättiin seuraavalle tarkistajalle luovutuspyyntö ja avoimet hyväksymiskriteerit.
- PR avataan tarkistusta varten; mitään ei yhdistetä tuotantoon eikä Vercel-tuotantoaliasia muuteta.

## 10. Taikurin poistumiskatse mobiilinosturiin — 14.12.2026

### Toteutettu lähdekoodissa
- Lisätty `games/astral-chase/wizard-exit-gaze.mjs`: Taikurin suunta kääntyy pehmeästi kohti mobiilinosturin tämänhetkistä XZ-sijaintia. Kääntyminen käyttää samaa yaw-suuntaa kuin Astral Chasen hahmo-ohjaus.
- Katse pysyy nosturissa lyhyen hetken. Jos mobiilinosturi liikkuu kääntymisen aikana, Taikuri seuraa sen uutta sijaintia.
- Jos nosturin sijaintia ei vielä ole saatavilla, toiminto odottaa sitä. Se ei käytä vanhan torninosturin koordinaattia eikä käännä Taikuria virheelliseen suuntaan.
- Astral Chasen pelisilmukka käyttää uutta ohjainta Taikuri-hahmon yaw-arvon päivittämiseen. Liitutaulun alkuperäinen Taikuri-geometria ja sen kävelyanimaatio säilyvät.
- Käynnistysrajapinta: peli kuuntelee tapahtumaa `astral:wizard-house-exited`; myös `window.AstralWizardExitGazeV1.start()` käynnistää katseen kääntämisen. Mobiilinosturin sijainti luetaan rajapinnasta `window.AstralMobileCrane.getPosition()` tai `window.AstralMobileCrane.position`.

### Testit ja rajaukset
- Lisätty kolme Node-testiä: odotus ilman nosturia, pehmeä kääntyminen ja katseen seuraaminen nosturin liikkuessa.
- Testit on lisätty `test:astral-chase`-komentoon.
- Uusi runtime-moduuli lisätty Astral Chasen julkaistavaan lähdeluetteloon.
- **Avoinna:** Senaatintorin mobiilinosturin omaa liikkuvaa hahmoa/koordinaattirajapintaa ei ole vielä toteutettu, eikä talosta poistumisen automaattista tapahtumaa ole vielä kytketty hissi-/ovikävelyn runtimeen. Siksi uusi katseohjain on pelisilmukassa ja sen käynnistysrajapinta on valmis, mutta koko talosta ulos → nosturiin katsominen -animaatioketjua ei voi vielä merkitä visuaalisesti valmiiksi.
- Selaimen WebGL-smoke ja fyysisen Android-laitteen QA ovat avoinna. Tuotantoa, tuotantoaliasta tai PR:n merge-tilaa ei muutettu.


## 11. Taikuri vapaan seikkailun päähahmoksi — 14.12.2026

- Päätös: Astral Seikan oletushahmo on Taikuri, kun Liitutaulun D08a/D16ZB-malli latautuu. Jos mallia ei saada, vanha varahahmon valinta säilyy eikä käynnistystä teeskennellä Taikuriksi.
- Taikuri käyttää Astralin liike-, törmäys- ja kameraohjausta. Taikurin hyppy ja lento ovat estettyjä; erillinen lentotoiminto säilyy vain siihen oikeutetulla hahmolla. Pelaajalle ei aseteta pakollista porkkana- tai muuta hahmokohtaista tehtäväketjua; vapaassa pelissä hän voi tutkia Senaatintoria ja käyttää pelimaailman toimintoja omaan tahtiinsa.
- Pupu, kettu, käärme ja lohikäärme säilyvät valittavina hahmoina. Liitutaulu pysyy yhteisenä hahmo- ja 3D-geometriaytimenä.
- Tämä muutos asettaa Taikurin oletukseksi ja näyttää vapaan pelin aloitusohjeen. Se ei vielä todista selaimessa Taikurin mallin latautumista, kartan koko liikkumisaluetta, hissiä, nosturin toimintaa eikä mobiililaitteen ohjausta.
- Preview on build-tilassa READY commitille `057a141d7525d32ec04f1722ad953dc74814d064`; kyseinen deployment on ennen tätä Taikurin oletushahmoksi muuttavaa commitia. Uusi preview ja selain-QA tarvitaan.
- PR #111 pysyy draftina ja tuotanto koskemattomana.


### Yhden sormen hahmo-ohjaus ja taikurin liikkumisen rajat — 14.12.2026

- Toteutushaara: `feature/astral-wizard-house-lift-d16n01`; työ on PR:ssä #111, ei yhdistetty.
- Lisätty Astral Chasen Senaatintori-pelin liikuteltava ja kokoa muuttava suuntaikkuna. Yhden sormen valinta asettaa pysyvän kulkusuunnan; keskimmäinen pysäytyspainike pysäyttää hahmon. Suuntaikkuna on erillinen 3D-kamerasta, joten vapaa kamera ei muuta kulkusuuntaa.
- Vanha erillinen virtuaalisauva piilotetaan tämän ohjausnäkymän yhteydessä. Hahmon liike käyttää samaa pelin ohjaus- ja animaatiorunkoa.
- Pintaliikkeeseen lisätty pienin askelin etenevä törmäystarkistus, hahmon vaakasuuntaisen säteen huomioiva esteiden tarkistus ja seinän suuntainen liukuminen. Senaatintorin karttasovitin tarjoaa myös pistekohtaisen estehaun.
- Taikurin hyppy- ja lentokyky on poistettu käytöstä. Lohikäärmeen erillinen lentotoiminto säilyy omana hahmokohtaisena kykynään. Taikuri ei saa lentää liikeohjauksella.
- Automaattitestit lisätty: taikurin kyvyt, seinään pysähtyminen, seinän suuntainen liukuminen ja suuntaikkunan ohjaimet.
- **Tila:** `pupu-game09.test.cjs` 13/13 PASS; ASTRAL-CHASE-integraation Vercel-build PASS ja `ASTRAL-CHASE-INTEGRATION01 PASS` (20 moduulia, 34 yhteistä hahmomoduulia, 3 pelitiedostoa). Preview on READY commitille `d8812e1e7d725d2b1b7a46629919988af7b2695e`: https://astral-fusion2-alfa-56tqnubxd-randuxnet-4977.vercel.app/astral-chase/ . Selaimen visuaalinen/WebGL-testi ja Android-kosketus-QA ovat edelleen tekemättä; käyttäjän tarkistus tarvitaan.
- Tuotantoa ei muutettu, PR:ää ei yhdistetty, eikä aiempia palautuspisteitä muutettu.

- Preview-buildin jälkeinen korjaus: vanha karttasovittimen testi päivitettiin käyttämään uutta pyyhkäisevää törmäysratkaisijaa ja kartan pistekohtaista estekyselyä. Tämä korjaus sisältyy PR-haaraan; preview-build ajettiin samalle lopulliselle koodille commitissa `d8812e1e7d725d2b1b7a46629919988af7b2695e`.
