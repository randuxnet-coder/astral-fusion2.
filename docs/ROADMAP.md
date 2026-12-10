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


### Seikka — valokuvasta muodostettavan kenttäeditorin jatko — 10.12.2026

- **Kohde: Seikka / Astral Chase -kehityshaara** `feature/seikka-first-field-preservation01`. Valokuvasta muodostettavan kentän perusmoottori on lisätty samaan Seikan kenttä-, reitti-, XYZ-geometria- ja törmäysarkkitehtuuriin; kyse ei ole erillisestä irrallisesta editorista.
- Moottori muuntaa paikallisesti selaimessa luetun kuvan muokattavaksi ruudukoksi, ehdottaa kulkukelpoiset/seinät sekä väriensävyistä vesi- ja laavaruudut, johtaa luminanssista korkeusarvot ja muodostaa validoidun XYZ-kenttäluonnoksen.
- Käyttäjän pitää voida korjata automaattista tulkintaa, valita aloitus ja uloskäynti, nähdä reitin jatkuvuus ja hyväksyä kenttä ennen sen ottamista peliin. Kuvan tulkinta on ehdotus, ei automaattinen varma kartan ymmärtäminen.
- **CI-havainto:** ajo 48528879904 epäonnistui 135/136 testituloksella. Ainoa epäonnistuminen koski päätepisteitä: analyysi hyväksyi seinäruudun aloitus-/uloskäyntipisteeksi. Korjaus lisäsi vaatimuksen, että molemmat päätepisteet ovat kuljettavia ruutuja; virheellinen syöte pysähtyy ennen reittikentän rakentamista. Korjauksen CI-varmistus odottaa uutta ajoa.
- **Seuraavat toteutusportit:** (1) näkyvä suomenkielinen editori nykyisen pelin sisään: kuvan valinta paikallisesti, analyysin esikatselu, maalaus-/pyyhintätyökalut, aloitus/uloskäynti, kynnys- ja korkeussäädöt; (2) reitti- ja törmäystarkistus sekä kentän esikatselu; (3) hyväksytyn kentän käyttöönotto pelissä ja paikallinen tallennus/vienti; (4) oikeilla valokuvilla testaus, selaimen WebGL-tarkistus ja fyysinen Android-kosketustesti.
- **Ei vielä valmis:** näkyvä käyttöliittymä ja pelin runtime-kytkentä ovat tekemättä; nykyinen moottoritesti ei ole selaimen tai laitteen hyväksyntä. Portaat, saaret ja perspektiivikorjaukset eivät vielä muodostu valokuvasta automaattisesti.
- **Julkaisurajaus:** ei tuotantojulkaisua, ei main-haaraan yhdistämistä, ei etusivumuutoksia eikä deployta.


### Seikka — apuikkuna editorin aktiiviseksi työpariksi — 10.12.2026

- **Vaatimus lisätty kenttäeditorin suunnitteluun:** editori hyödyntää apuikkunaa laajasti, ei vain irrallisena ohjetekstinä. Apuikkuna toimii kontekstuaalisena kentänrakennusavustajana nykyisen editorin rinnalla.
- Apuikkuna näyttää valitun kuvan/kentän analyysin tulkinnan ja epävarmat kohdat, selittää seinä-, kulku-, vesi-, laava- ja korkeusehdotukset sekä kertoo, miksi reitti ei ole yhtenäinen tai miksi kenttä ei vielä läpäise pelattavuustarkistusta.
- Se voi ehdottaa korjauksia, vaihtoehtoisia reittejä, aloitus-/poistumispaikkoja, maaston korkeuksia ja ympäristöalueita sekä ohjata käyttäjää vaiheittain. Ehdotukset esitetään ennen muutoksia; käyttäjä hyväksyy soveltamisen. Ei hiljaisia automaattimuutoksia.
- Apuikkuna voi näyttää valitun ruudun/alueen tiedot, tarjota pikakomentoja (esim. valitse seinät, korjaa katkennut reitti, tasaa korkeuksia, lisää vesialue) ja pitää kirjaa viimeisistä muutoksista sekä kumoamisesta/palautuksesta.
- Apuikkuna ja editori jakavat saman valinta- ja esikatselukontekstin: apuikkunasta valittu alue korostuu kentässä ja kentästä valittu ongelmakohta avaa siihen liittyvän selityksen. Mobiilissa apuikkuna voidaan avata/sulkea ja sijoittaa siten, ettei se peitä pelattavan kentän olennaista osaa.
- Apuikkuna ei saa korvata editorin suoria työkaluja eikä käyttäjän päätösvaltaa. Kentän hyväksyntä, pelitesti ja käyttöönotto säilyvät erillisinä selvinä vaiheina.
- **Toteutustila 10.12.2026:** ensimmäinen editorin käyttöliittymä on nyt lisätty nykyiseen Seikka-pelinäkymään: paikallinen kuvan valinta, ruudukkoesikatselu, kuljettavan/seinä-/vesi-/laavaruudun muokkaus, alku- ja maalipisteiden asetus, reittitarkistus, muutoshistoria/peruminen sekä JSON-vienti. Apuikkuna näyttää valitun ruudun luokituksen ja korkeusarvon sekä tarjoaa erikseen hyväksyttävän kuljettavaksi muuttamisen ehdotuksen. Ensimmäinen CI-ajo 48530167664 pysähtyi vanhentuneeseen HTML-eheystarkisteeseen; lähde-HTML:n SHA-1 ja koko päivitettiin `board-source/asset-manifest.json`-tiedostoon. Uusi CI-ajo 48530366341 on käynnissä.\n- **Runtime-kytkentä lisätty kehityshaaraan:** tarkistettu kenttä voidaan nyt käynnistää editorista erillisellä **Käynnistä kenttätesti** -painikkeella. Pelin runtime muodostaa kentän seinä- ja lattiameshit, ympäristömeshit, käyttää kentän korkeuskarttaa, reuna-alueita ja vesi-/laavatörmäyksiä sekä asettaa hahmon aloituspisteeseen. Pelimaailma ei vaihdu pelkästä luonnoksen rakentamisesta; käyttäjä käynnistää testin erikseen.
- **Ei vielä hyväksytty:** runtime-kytkentä läpäisi koko CI-ajon 48531580838 (testit, runtime-tarkistus, build ja julkaisureitit); selain/WebGL-pelitesti on vielä tekemättä. Apuikkuna ehdottaa nyt myös lyhintä reitinavausta seinien läpi säilyttäen vesi- ja laavaruudut esteinä; hyväksyminen on yksi peruttava muutos. Korkeuksien tasaus ja alueiden automaattiset ehdotukset ovat vielä jatkokehitystä. Fyysinen Android-testi on tekemättä.


### Seikan hahmot alusta asti: UFO, lohikäärme ja hai

Jokainen Seikan kenttäluonnos sisältää ensimmäisen luokan toimijaprofiilit UFOlle, lohikäärmeelle ja hai-hahmolle. Profiilit viittaavat Astralin olemassa oleviin UFO-gallerian, Liitutaulun lohikäärmeen (astral-dragon-d01) ja hain liike-/ympäristötyön lähteisiin; malleja ei kopioida uusiksi erillisiksi hahmoiksi. Kenttäeditori näyttää toimijakohtaiset puuttuvat kenttäehdot ennen pelitestiä. UFO tarvitsee yhtenäisen lentotilan ja laskeutumisalueet, lohikäärme lentokäytävät sekä korkeustietoisen törmäystarkistuksen, hai yhtenäisen riittävän syvän vesireitin ja rantasiirtymän. Näitä ei merkitä valmiiksi ennen kuin navigointi ja törmäykset on toteutettu ja testattu.

### Seikan kolmen hahmon yhteinen XYZ-kenttä — 10.12.2026

Lisätty `seikka-actor-field01.mjs`, joka muodostaa valokuvakentästä kaikille kolmelle hahmolle yhteisen 3D-kenttäkuvauksen: kuljettavien ruutujen yläpuoliset ilmatilavuudet, seinien korkeudelliset lentoesteet, yhtenäisistä vesiruuduista muodostetut vesistöt, kulkureittien lentokäytäväalueet sekä alku-/maalipisteiden laskeutumisehdokkaat. Editorin tarkistus näyttää näiden määrät ja erottaa ehdokkaat hyväksytyistä laskeutumispaikoista.

**Rajaus:** vesialueiden todellista syvyyttä ja rantasiirtymän toimivuutta ei voi päätellä luotettavasti yhdestä pohjakuvan pikseliluokituksesta. Laskeutumispaikat ovat tarkistamattomia ehdokkaita. Ilmatila ja seinien korkeusesteet ovat kenttädataa, mutta nykyinen peliruntime ei vielä käytä niitä lentohahmojen korkeustietoiseen törmäystarkistukseen. Lentokäytävien ja uintialueiden toiminnallinen navigointi on yhä avoin. Uusi moduuli on lisätty julkaisu-/build-kopioiden luetteloon ja yksikkötestit on lisätty; viimeisin CI-ajo odottaa tulosta. Ei tuotantojulkaisua, main-yhdistämistä eikä deployta.


## Seikka — kahdeksan hahmon yhteinen kenttämalli (10.12.2026)

Seikan kenttäsuunnittelu kattaa nyt kahdeksan olemassa olevaa Astral-hahmoa: UFO, lohikäärme, hai, avustaja, taikuri, pupu, kettu ja käärme. Hahmot käyttävät samaa kentän XYZ-geometriaa ja yhteistä kenttädataa; profiilit määrittävät hahmokohtaisen liikkumistavan sekä kentältä vaadittavat alueet ja vuorovaikutuskohteet.

- UFO: lentotila, leijunta, kääntyminen ja laskeutuminen; lentokorkeuden törmäykset ja laskeutumispaikat ovat edelleen avoimia.
- Lohikäärme: lento, liito ja maassa liikkuminen; lentokäytävien ja pystysuuntaisten törmäysten runtime-kytkentä on avoin.
- Hai: uinti ja pintahyppy; veden syvyys ja rantasiirtymät vaativat vielä kenttäkohtaisen datan.
- Avustaja: maastossa liikkuminen, seuraaminen ja vuorovaikutus; vuorovaikutuspisteet vaativat määrityksen.
- Taikuri: maastossa liikkuminen, vuorovaikutus ja esiintymistoiminnot; esiintymisalueet eivät ole vielä valmiita.
- Pupu: hyppiminen, juoksu, kerääminen ja kolotoiminnot; kolot ja kerättävien kohteiden alueet vaativat kenttädataa.
- Kettu: kävely ja juoksu; eläinhahmon kulkuvara ja esteiden mitoitus vaativat tarkistuksen.
- Käärme: luikertelu ja matala kulkureitti; matalan tilan törmäysrajoitteet vaativat runtime-kytkennän.

Kenttäeditorin luomassa kenttäluonnoksessa on nyt kaikkien kahdeksan hahmon profiilit ja tilaraportti. Build-varmistus ajaa myös hahmoprofiilien sekä valokuvakenttäeditorin testit. Tämä ei vielä tarkoita, että kaikki kahdeksan hahmoa olisivat pelattavissa jokaisessa kentässä: puuttuvat liike-, törmäys-, vesi-, lento- ja vuorovaikutusominaisuudet pidetään näkyvästi keskeneräisinä.

Ei tuotantojulkaisua, main-haaran muutosta eikä PR:n yhdistämistä.


### Seikan hahmokohtaisen liikkeen runtime-kytkentä — 10.12.2026

Valokuvakentän aktiivinen pelisilmukka käyttää nyt hahmoprofiilin liikeporttia ennen siirtymän hyväksymistä. Maastohahmojen liike vaatii kuljettavan ruudun, lohikäärmeen liike tarkistetaan kentän ilmatilan ja korkeuden suhteen. X- ja Z-akselin erilliset liike-ehdotukset tarkistetaan myös erikseen. Pupun kolo- ja keräilytoiminnot sidottiin profiilin sallittuihin toimintoihin.

Turvalliset puuttuvat tiedot estävät liikkeen: käärmeen kattovapaus, hain uintisyvyys ja UFO:n lento-/laskeutumisvalmius eivät ole valokuvakentästä automaattisesti pääteltävissä. Kahdeksan hahmon profiilit ovat kentässä, mutta tämä runtime-kytkentä ei tee kaikista kahdeksasta vielä pelattavia. Uusi CI-ajo tarkistaa kytkennän ja regressiotestit. Selaimen WebGL- ja fyysisen Android-laitteen hyväksyntä ovat edelleen avoinna.


### Seikka: hain syvyysmalli

Kenttäeditori tukee nyt vesiruutukohtaista, käyttäjän määrittämää uintisyvyyttä (metreinä). Kuvan sininen sävy luokittelee vain vesialueen; se ei tuota syvyysarvoa. Hain liikeportti lukee positiivisen syvyyden samasta XYZ-kenttädatasta ja pysähtyy tuntemattoman syvyyden kohdalla. Rantasiirtymät ja veden 3D-pohjageometria ovat vielä avoinna.


## Seikan veden ja laavan fyysinen ympäristömalli — 10.12.2026

Käyttäjän täsmennys: vesi on läpinäkyvää, eikä laava ole vain väri. Nämä ovat kentän geometria-, materiaali-, fysiikka- ja pelimekaniikkavaatimuksia, eivät pelkkiä tekstuurivalintoja.

- **Vesi:** renderöitävä läpinäkyvä pinta, jonka läpi vedenalainen pohja ja syvyys ovat nähtävissä. Läpinäkyvyys ei saa poistaa veden tilavuus-/syvyysdataa, törmäyksiä eikä hain uintialueen rajoja. Syvyys määritetään edelleen ruutukohtaisesti käsin; sitä ei päätellä kuvan sinisestä väristä.
- **Laava:** erillinen kolmiulotteinen ympäristöelementti, jolla on pinta ja kenttäkohtainen syvyys/tilavuus, lämpöä säteilevä tai hehkuva materiaali sekä vaaravaikutus. Laava estää kulun ja aiheuttaa vaaran myös silloin, kun sen väri tai valaistus ei näy; vaaravyöhyke perustuu kenttädataan, ei pikseliväriin.
- **Yhteinen totuus:** renderöinti, navigointi, törmäykset ja hahmojen vaarareaktiot käyttävät samaa ympäristödataa. Puuttuva vesi- tai laavatieto merkitään tuntemattomaksi ja vaatii editorissa käyttäjän tarkistuksen.
- **Seuraavat tekniset portit:** veden läpinäkyvä WebGL-materiaali ja pohjan näkyvyys; veden pinnan/pohjan meshit; laavan tilavuus-/pintageometria ja vaaravaikutus; yhteiset törmäys-/navigointitestit; lopuksi selain- ja Android-laitetestaus.

**Tila:** vaatimus kirjattu tiekarttaan. Nykyinen editori tunnistaa vesi-/laavaruutuja ja rakentaa ympäristöalueiden perustietoja, ja hain syvyys voidaan määrittää käsin. Läpinäkyvää vesimateriaalia, vedenalaisen pohjan renderöintiä tai laavan lämpö-/tilavuusfysiikkaa ei ole vielä tämän kirjauksen perusteella toteutettu tai hyväksytty. Ei tuotantojulkaisua, main-yhdistämistä eikä deployta.


## Täsmennys: haialtaan vesi uudelleenkäyttöön, laava ja tulivuorenpurkaukset uutena järjestelmänä — 10.12.2026

Käyttäjän tarkennus korvaa edellisen veden toteutusjärjestyksen:

### Vesi — ei uutta rinnakkaistoteutusta
- Haialtaassa on jo veden toteutus. Se on Seikan veden visuaalinen ja toiminnallinen lähtökohta; sitä ei kirjoiteta uudelleen eikä korvata ympäristömesh-moduulin geneerisellä läpinäkymättömällä pinnalla.
- Ennen kytkentää auditoidaan haialtaan nykyinen pinta, materiaalin läpinäkyvyys, vedenalaisen pohjan näkyvyys, syvyys, uinti-/törmäysrajat ja renderöintijärjestys. Seikan tulee käyttää samaa hyväksyttyä vesikomponenttia tai yhteistä sovitinta siihen.
- Valokuvakentän ruutukohtainen syvyysdata täydentää olemassa olevaa vesitoteutusta; kuvan sinisestä väristä ei päätellä syvyyttä.

### Laava ja tulivuorenpurkaukset — rakennetaan alusta
- Laavalle tehdään oma 3D-geometria ja materiaali: hehkuva/itsevalaiseva pinta, epätasainen virtaava pinta, reuna-/kuorikerros sekä määritettävä syvyys tai tilavuus. Laava ei ole pelkkä punainen/oranssi ruutuluokka tai tasainen väripinta.
- Laavavirrat ovat kentän muotoon sidottuja kolmiulotteisia alueita. Niillä on erillinen renderöinti, navigointieste, törmäysalue ja lämpövaaran kenttä. Vaaran pitää toimia myös ilman näkyvää hehkua.
- Tulivuori on oma maastonmuotonsa: kartiomainen runko, kraatterin reuna ja sisäosa sekä kraatteriin sidottu laavan lähde. Geometrian tulee liittyä olemassa olevaan XYZ-maastoon ja säilyttää kentän koordinaatisto.
- Purkaus on ajastettu tapahtumajärjestelmä, ei jatkuva koristeanimaatio. Tilat: lepo/esivaroitus, paineen nousu, purkaus, laavan/sirpaleiden lentoradat, laavavirran eteneminen ja jäähtyminen/pysähtyminen. Tapahtuman pitää olla deterministisesti toistettava ja testattava.
- Purkaus tuottaa näkyvät savun/tuhkan ja hehkuvien kappaleiden efektit, mutta pelimekaniikka perustuu erillisiin osuma-, lämpö- ja vaaravyöhyketietoihin. Hahmot voivat havaita varoituksen ja poistua; turvalliset alueet ja poistumisreitit validoidaan ennen tapahtumaa.
- Purkaus voi muuttaa kentän kulkukelpoisuutta: uusi laavavirta lisää esteen ja vaaran, jäähtynyt alue voi saada erillisen myöhemmän tilan. Muutos päivittyy renderöintiin, navigointiin ja törmäyksiin samasta tapahtumadatasta.

### Toteutusportit
1. Auditoi haialtaan vesikoodi ja määritä uudelleenkäytettävä vesirajapinta; älä muuta vesitoteutusta ennen vertailutestiä.
2. Rakenna laavan XYZ-meshit, materiaali, syvyys/tilavuus ja lämpö-/törmäysalueet.
3. Rakenna tulivuoren kartio/kraatteri ja sen laavalähde.
4. Rakenna purkauksen tilakone, varoitus, heitteet, savuefektit, laavavirran eteneminen ja jäähtyminen.
5. Kytke tapahtuman vaikutukset samaan navigointi-/törmäysdataan; testaa determinismi, kenttärajat, hahmojen vaarareaktiot ja turvalliset reitit.
6. Tee selain/WebGL-visuaalinen QA ja fyysisen Android-laitteen suorituskyky-/ohjaustesti.

**Nykyinen varmennettu rajaus:** seikka-environment-mesh01.mjs sisältää tällä hetkellä veden ja laavan yksinkertaiset trianguloidut pinnat ja estemerkinnät; game.js käyttää erillistä Liitutaulun D14B-vesialueiden lähdettä. Koodista ei löytynyt tulivuori- tai purkaustilakonetta. Näitä nykyisiä yksinkertaisia laavapintoja ei hyväksytä valmiiksi laavajärjestelmäksi. Ei tuotantojulkaisua, main-yhdistämistä eikä deployta.


## Seikan tulivuori- ja laavaytimen ensimmäinen toteutus — 10.12.2026

Uusi moduuli `games/astral-chase/seikka-volcano01.mjs` toteuttaa nyt erillisen, testattavan geometriaytimen:
- tulivuoren kartiorunko, kraatterin reuna ja sisäosa sekä eksplisiittinen purkausaukko;
- laavavirran pinnan lisäksi paksuus ja sivukuori, segmenttikohtaiset lämpövaarat sekä ei-kuljettava törmäys-/tilavuusalue;
- deterministinen purkauksen tilakone (varoitus, paine, purkaus, virtaus, jäähtyminen, lepotila), toistettavat heitteiden lähtönopeudet ja ajasta laskettavat efektit;
- virheelliset mitat ja tapahtuma-asetukset hylätään.

Uusi testitiedosto `games/astral-chase/seikka-volcano01.test.mjs` kattaa geometrian, laavavirran tilavuuden, vaarat, deterministisen vaihejärjestyksen ja virheelliset syötteet. Molemmat tiedostot on lisätty Astral Chase -rakennuksen ja testien lähdeluetteloon.

**Rajaus:** tämä on geometrian ja tapahtumien ydinkirjasto. Sitä ei ole vielä kytketty kenttäeditorin käyttöliittymään, pelin renderöintisilmukkaan, hahmojen väistölogiikkaan eikä aktiivisen kentän navigoinnin päivitykseen. Savun/tuhkan ja heitteiden varsinaiset piirtoefektit ovat vielä renderer-integraation työ. Haialtaan olemassa olevaa vesitoteutusta ei muutettu.


## Seikka / Taivas — elävän maailman suunnittelutavoitteet ja ensisijainen testattava maailma — 10.12.2026

**Ensisijainen tavoite: saada ensin testattava Seikan maailma.** Taivaan koko avoimen maailman ominaisuusjoukkoa ei rakenneta kerralla eikä sen laajuus saa estää ensimmäisen pelattavan maailman saamista käyttäjän testiin. Ensimmäinen toimitettava tavoite on pieni mutta oikeasti toimiva ja laajennettava maailman osa, jota voidaan käynnistää, pelata, muokata ja testata selaimessa sekä myöhemmin fyysisellä Android-laitteella.

### Ensimmäinen tavoite — testattava maailma (P0)

Ensimmäisen testattavan maailman vähimmäissisältö:
- Yksi käynnistyvä, näkyvä 3D-maailma ja selkeä aloitusalue; ei pelkkää editorin esikatselua tai staattista maisemaa.
- Yksi yhtenäinen, oikeaa XYZ-geometriaa käyttävä kelluva saari, jossa on kuljettavat pinnat, reunat, korkeuserot, törmäykset ja turvallinen aloitus-/paluualue.
- Pelaajan ohjattava hahmo, toimiva kamera ja mobiilissa käytettävät ohjaimet. Hahmon liike hyväksytään vain kentän todistaman kulkukelpoisuuden perusteella.
- Vähintään yksi selkeä vuorovaikutuskohde ja yksi tehtävä-/tavoiteketju, joiden eteneminen muuttaa maailman tilaa.
- Ensimmäinen rakentamistoiminto: pelaaja voi lisätä tai muokata rajattua 3D-maaston/rakennelman osaa ja nähdä muutoksen heti pelimaailmassa. Rakentaminen on käyttäjän hyväksymää ja peruttavaa.
- Maailmantilan tallennus ja palautus: vähintään pelaajan hyväksymä rakennemuutos ja tehtävän eteneminen säilyvät uudelleen avattaessa.
- Yksi elävä maailmanilmiö tai aikaperusteinen tapahtuma, jonka tila näkyy pelissä ja jonka vaikutus on sama renderöinnissä ja pelilogiikassa.
- Testit: automaattiset geometrian, törmäysten, reittien, vuorovaikutuksen ja tallennuksen regressiot; selain/WebGL-käynnistys ja pelattavuus; tämän jälkeen fyysisen Android-laitteen kosketus-/GPU-testi. Testitulokset kirjataan erillisinä.

P0 ei tarkoita, että kaikki kahdeksan hahmoa, koko taivaankaupunki tai kaikki alueet olisivat valmiita. Ensimmäiseen testiversioon valitaan yksi hahmo ja yksi rajattu maailma-alue; muiden hahmojen profiilit ja vaatimukset säilyvät yhteisessä arkkitehtuurissa, mutta keskeneräisiä kykyjä ei esitetä valmiina. Testattava maailma hyväksytään vasta, kun se käynnistyy ja on oikeasti pelattavissa, ei pelkän buildin tai yksikkötestien perusteella.

### Taivaan pitkän aikavälin sisältötavoitteet (P1–P3)

Taivas suunnitellaan Seikan sisäiseksi avoimeksi, eläväksi seikkailu- ja rakentamismaailmaksi, ei yksittäiseksi esteradaksi tai irralliseksi projektiksi. Kaikki ominaisuudet käyttävät yhteistä maailmantilaa ja Astralin olemassa olevia malleja, 3D-liitutaulua ja kenttäeditoria.

1. **Elävä taivaankaupunki:** asukkaat, keskustelut, kaupat, työpajat, tehtävät, päivittäiset rutiinit ja yhteisön kehittyminen.
2. **Lentäminen ja kulkuvälineet:** UFO, ilmalaivat, lentävät eläimet ja pelaajan rakentamat lentolaitteet; ohjaus, nousu, laskeutuminen ja tutkimusmatkat.
3. **Vapaa saarten rakentaminen:** uusien kelluvien saarten luominen tyhjästä, saarten kasvattaminen, muodon/korkeuden muokkaus, sillat, rakennukset, tornit, puutarhat, vesistöt ja saarten yhdistäminen. Geometria, fysiikka, törmäykset ja kuljettavuus kuuluvat samaan malliin.
4. **Luonto ja ekosysteemit:** kasvit, eläimet, lentävät olennot, pesät, ravintoketjut, viljely, kalastus ja pelaajan toimintaan reagoiva luonto.
5. **Tutkimus ja pulmat:** muinaiset temppelit, salaiset huoneet, mekanismit, aarteet, monivaiheiset arvoitukset ja löydettävät alueet.
6. **Dynaaminen sää ja luonnonilmiöt:** tuulet ja nostevirtaukset, myrskyt, salamat, sade, revontulet, tähtisateet, pilvien eri ominaisuudet ja painovoiman vaihtelut. Ilmiöt vaikuttavat liikkumiseen, rakentamiseen ja maailman tilaan.
7. **Talous, käsityö ja teknologia:** materiaalien kerääminen, kaupankäynti, esineiden valmistus, koneet, energiajärjestelmät, puutarhat ja asutusten kehittäminen.
8. **Portit ja maailmojen yhteydet:** salaiset saaret, luolastot, taivaan rajaseutu ja yhteydet muihin Seikan maailmoihin.
9. **Pelaajan oma sisältö:** omien haasteiden, rakennelmien ja tutkimusreittien luominen sekä jakaminen.
10. **Pysyvä, itsenäisesti elävä maailma:** asukkaat, eläimet ja luonto toimivat myös pelaajan poissa ollessa tallennetun/ajastetun simulaation avulla; mobiililaite ei joudu pyörittämään koko maailmaa jatkuvasti taustalla. Pelaajan muutokset säilyvät ja vaikuttavat reitteihin, asutuksiin ja tehtäviin.

### Kahdeksan hahmoa ja yhteistyö

Yhteinen hahmovalikoima on täsmälleen kahdeksan: **UFO, lohikäärme, hai, avustaja, taikuri, pupu, kettu ja käärme**. Jokaisella on omat aidot liikkumis-, vuorovaikutus- ja erikoistoimintonsa. Hahmojen yhteistyö mahdollistaa yhdistelmätehtäviä: esimerkiksi lohikäärme sulattaa jäätyneen mekanismin, taikuri aktivoi sen ja avustaja rakentaa avautuneesta reitistä toimivan kulkuyhteyden. Hahmokohtaisia puuttuvia kykyjä ei saa merkitä valmiiksi profiilin olemassaolon perusteella.

### Yhteisen maailmantilan periaate

Maailman simulaatio, renderöinti, navigointi, törmäykset, vuorovaikutukset, tehtävät ja tallennus lukevat ja muuttavat samaa auktoritatiivista maailmantilaa. Esimerkiksi rakennettu silta on yhtä aikaa näkyvä geometria, kuljettava reitti, asukkaiden käyttämä yhteys ja mahdollinen tehtävän edellytys. Käyttäjän tekemät muutokset vaativat hyväksynnän, ne ovat peruttavissa ja ne tallennetaan.

### Toteutusjärjestys ja hyväksyntäportit

- **P0 — Testattava maailma:** yksi pelattava saari, yksi hahmo, kamera/ohjaus, vuorovaikutus, rajattu rakentaminen, tallennus/palautus ja vähintään yksi toimiva maailmanilmiö. Tämän vaiheen valmistuminen on tärkein prioriteetti.
- **P1 — Maailman peruslaajennus:** saarten rakentamisen laajentaminen, resurssit, käsityö, ensimmäiset asukkaat/eläimet, tehtäväketjut ja sääjärjestelmä.
- **P2 — Hahmojen ja alueiden laajennus:** kahdeksan hahmon kyvyt ja yhteistyö, kaupunki, lentävä satama, temppelit, kristalli-/myrskyalueet ja portit.
- **P3 — Elävä laaja maailma:** ekosysteemien syventäminen, itsenäinen ajastettu simulaatio, pelaajan jakama sisältö, laajat tapahtumat ja muiden Seikan maailmojen yhteydet.

Jokaisesta portista raportoidaan erikseen: suunniteltu, toteutettu, automaattitestattu, selain/WebGL-testattu, fyysisellä Android-laitteella testattu ja julkaistu. Build PASS ei ole pelattavuuden tai laitteen hyväksyntä. Käyttäjän hyväksyntä ja testaus säilyvät erillisinä portteina.

**Rajaus:** tämä tiekarttapäivitys ei itsessään toteuta Taivaan ominaisuuksia. Ei tuotantojulkaisua, main-yhdistämistä, etusivumuutoksia eikä deployta. Kehitystyö pysyy Seikan nykyisessä Astral-projektissa ja sen omalla kehityshaaralla.

## Seikan kolmen maailman ydin — maanpinta, Taivas ja Helvetti — 10.12.2026

Tämä päätös täsmentää ja korvaa aiemman Taivas-keskeisen P0-rajauksen: Seikan ensimmäinen testattava kokonaisuus sisältää kaikki kolme maailmaa. Kyse ei ole kolmesta irrallisesta minipelistä, vaan yhdestä pelistä, yhteisestä etenemisestä ja tallennettavasta maailmantilasta.

### Maailmojen tehtävät

- **Maanpäällinen maailma:** pelaajan aloitus- ja paluupaikka sekä yhteinen keskus. Se sisältää oman tutkittavan alueen, reittejä, luontoa, asutusta ja tehtäviä. Se ei ole pelkkä valikko tai siirtymäruutu.
- **Taivas:** kelluvat saaret, rakentaminen ja saarten kasvattaminen, lentäminen, asutus, luonto, tutkimus, tekniikka ja yhteisön kehittäminen.
- **Helvetti:** vaarallinen tutkimusalue, jossa tulivuoret, laava, luolat ja harvinaiset materiaalit/energiat muodostavat omat esteensä ja tehtävänsä. Helvetistä saatavat palkinnot avaavat konkreettisia kehitysmahdollisuuksia Taivaassa ja tarvittaessa maanpäällisessä maailmassa.

### P0 — testattava kolmen maailman pystyleikkaus

Ensimmäinen hyväksyttävä testiversio on rajattu mutta oikeasti pelattava läpikulku kolmen maailman välillä:

1. Kaikki kolme maailmaa käynnistyvät saman Seikka-pelin sisällä. Jokaisessa on pieni, tunnistettava ja kuljettava 3D-alue.
2. Pelaaja voi liikkua, käyttää kameraa ja mobiiliohjausta sekä siirtyä maailmasta toiseen toimivien porttien/reittien kautta. Siirtymä ei saa kadottaa tai nollata yhteistä etenemistä.
3. Käytössä on aluksi yksi pelattava hahmo. Muut seitsemän säilyvät suunnitellussa hahmovalikoimassa, mutta niiden keskeneräisiä kykyjä ei esitetä valmiina.
4. Mukana on vähintään yksi tehtäväketju, joka ylittää maailmojen rajat ja muuttaa tallennettavaa maailmantilaa. Esimerkiksi maanpinnalta löydetty piirustus tai vihje johtaa Taivaassa avattavaan laitteeseen; Helvetistä haettu harvinainen lämpöydin/energiakomponentti mahdollistaa Taivaan koneen, saaren tai rakennelman kehittämisen.
5. Helvetin palkinto ei ole vain pistemäärä tai koriste-esine: sen pitää avata tai mahdollistaa jokin konkreettinen Taivaan kehitysaskel, kuten saaren kasvatus, uusi rakennus-/käsityöresepti, energiajärjestelmä tai lentolaitteen osa.
6. Taivaan ja maanpinnan tehtävillä on myös omat palkintonsa ja etenemisensä. Maailmat eivät ole olemassa vain Helvetin resurssien vastaanottajina.
7. Pelaajan rakennus- tai maailmamuutos on rajattu, käyttäjän hyväksymä, peruttava ja tallennettava. Ensimmäinen rakennustyökalu voi olla pieni, mutta sen tuloksen pitää näkyä todellisessa XYZ-geometriassa ja vaikuttaa kuljettavuuteen tai maailmantilaan.
8. Automaattitestit kattavat maailmojen latauksen/siirtymät, reitit ja törmäykset, tehtävän ehdot, palkinnon vaikutuksen, tallennuksen ja palautuksen. Tämän jälkeen tehdään erillinen selain/WebGL-pelitesti ja fyysinen Android-testi.

P0:n hyväksyntä edellyttää, että sama tehtäväketju voidaan pelata maanpinnalta Taivaaseen ja Helvettiin sekä takaisin, Helvetin palkinto voidaan käyttää Taivaan kehittämiseen ja tila säilyy tallennuksen jälkeen. Kolmen maailman alueet voivat olla pieniä; laajuus ei saa korvata toimivaa kokonaisuutta.

### P1–P3 — laajentaminen

- **P1:** tehtäväketjujen ja palkintojen laajennus, resurssit ja käsityö, saaren kasvattamisen työkalut, ensimmäiset asukkaat/eläimet, maanpinnan ja Taivaan omat kehityspolut sekä Helvetin vaarojen reaktio-/turvareitit.
- **P2:** kahdeksan hahmon kyvyt ja yhteistyö, taivaankaupunki ja lentävä satama, laajemmat maanpäälliset alueet, Helvetin luolat/tulivuorotapahtumat, temppelit, portit ja maailmojen väliset pidemmät tehtäväketjut.
- **P3:** laaja ekosysteemi ja asukkaiden ajastettu itsenäinen toiminta, dynaaminen sää ja suuret maailmanilmiöt, pelaajien luomat ja jaettavat sisällöt sekä laajeneva avoin maailma.

### Yhteinen eteneminen ja tekninen auktoriteetti

Kaikilla kolmella maailmalla on yksi yhteinen pelaajan etenemis-/tallennusmalli: avatut portit, tehtävät, palkinnot, resurssit, rakennelmat ja maailmamuutokset. Maailmakohtaiset geometriat ja ympäristöt voivat olla erillisiä, mutta renderöinti, XYZ-geometria, törmäykset, navigointi, vuorovaikutukset, tehtäväehdot ja tallennus eivät saa olla keskenään ristiriidassa. Helvetin palkinto muuttaa Taivaan todellista pelitilaa, ei vain käyttöliittymän tekstiä.

Olemassa olevat Liitutaulun Taivas- ja Helvetti-3D-presetit sekä Seikan nykyiset kenttä-, reitti-, valokuvakenttä- ja tulivuorimoduulit ovat uudelleenkäytettäviä lähteitä. Niitä ei rakenneta uudelleen irrallisina korvikkeina. Maanpäällisen maailman sisältöä kehitetään samaan Seikka-kokonaisuuteen. Seikka pysyy nykyisen Astral-projektin osana.

**Tila:** tämä on hyväksytty suunnittelupäätös ja tiekarttavaatimus, ei väite kolmen maailman valmiista toteutuksesta. Nykyiset kooditoteutukset ja niiden avoimet puutteet pysyvät erillisinä. Ei tuotantojulkaisua, main-yhdistämistä, etusivumuutoksia eikä deployta tämän dokumenttipäivityksen perusteella.


## Seikka: moninpeli — tiekarttaan lisätty 10.12.2026

Moninpeli kuuluu Seikan pitkän aikavälin tavoitteisiin. Se toteutetaan saman Astral-projektin sisällä ja samojen Maanpinta-, Taivas- ja Helvetti-maailmamoduulien päällä. Moninpeli ei muodosta erillistä peliprojektia eikä pakota kaikkia maailmoja latautumaan jokaiseen istuntoon.

### Moninpelin perusperiaatteet

- Yksi jaettu Seikka-maailman sääntö- ja etenemistila: tehtävät, palkinnot, inventaario, porttien lukitukset ja hyväksytyt rakennusmuutokset ovat saman huoneen pelaajille yhtenevät.
- Palvelin on auktoritatiivinen: asiakas lähettää toiminto- ja liikkumispyyntöjä, mutta palvelin tarkistaa oikeudet, sijainnin, törmäykset, resurssit, tehtäväehdot ja maailman revision ennen hyväksyntää.
- Maailman renderöinti ja käyttöliittymä pysyvät asiakkaalla. Vain aktiivisen maailman runtime ladataan; palvelin simuloi ja tallentaa yhteisen maailman tilaa ilman grafiikkakuormaa.
- Pelaajilla on yksilölliset tunnisteet, valitut hahmot ja omat käyttöliittymäasetukset. Yhteiset resurssit ja tehtäväpalkinnot eivät kahdennu rinnakkaisiksi asiakastiloiksi.
- Samanaikaiset rakennus- ja tehtävätoiminnot ratkaistaan palvelimen revisionumeroinnilla ja hyväksytyillä tapahtumilla. Vanhentunut tai toistettu pyyntö ei muuta maailmaa.
- Yhteyskatkon jälkeen pelaaja voi liittyä takaisin ja saada palvelimelta uuden tilannekuvan sekä tapahtumapäivitykset. Tallennus ei riipu siitä, että selain tai puhelin pysyy taustalla käynnissä.

### Vaiheistus

**MP0 — moninpelin tekninen perusta**
- Määrittele huoneen, pelaajan, roolin, maailman revision ja komentoviestin versionoidut tietomallit.
- Määrittele palvelimen hyväksyntärajat, komentojen idempotenssi, järjestysnumerot ja virhevastaukset.
- Pidä yhteinen yksinpelin maailmasessio toimivana; moninpelisopimus ei muuta yksinpelin oletuskäyttäytymistä.
- Testaa virheelliset viestit, tuntemattomat pelaajat, väärä maailma, vanhentunut revisio ja toistettu komentotunniste.
- Tässä vaiheessa ei väitetä verkkoyhteyden tai moninpelin olevan toteutettu.

**MP1 — yksityinen kahden pelaajan yhteispeli**
- Kutsulla avattava yksityinen huone, ensin kaksi pelaajaa; ei julkista matchmakingia.
- Pelaajat näkevät toisensa samassa aktiivisessa maailmassa ja voivat tehdä yhdessä rajattuja tehtäviä.
- Palvelin synkronoi sijainnit, hahmot, animaatiotilan, vuorovaikutukset ja hyväksytyt maailmanmuutokset.
- Ensimmäinen yhteistehtävä käyttää Maanpinta → Taivas → Helvetti → Taivas -etenemistä; palkinto kirjataan huoneen yhteiseen tilaan vain kerran.
- Yhteyden katkeaminen, takaisin liittyminen ja huoneen tallennus testataan ennen pelaajamäärän kasvattamista.

**MP2 — yhteisrakentaminen ja roolit**
- Pelaajat voivat rakentaa, muokata ja korjata saaria, siltoja, rakennuksia ja reittejä yhteisessä maailmassa.
- Omistaja voi määrittää rakentamis-, muokkaus- ja kutsuoikeudet; muutokset ovat versioituja, peruttavia ja palvelimen hyväksymiä.
- Kahdeksan hahmon erilaiset kyvyt mahdollistavat yhteistyötehtävät; sama hahmo voi olla vain yhden pelaajan ohjauksessa samassa huoneessa, ellei tehtävä erikseen salli muuta.
- Pelaajakohtaiset saavutukset erotetaan huoneen yhteisestä etenemisestä.

**MP3 — suuremmat yhteisöt ja jaetut maailmat**
- Pelaajamäärää kasvatetaan vasta kuormitus-, viive-, synkronointi- ja mobiilitestien perusteella.
- Jaetut pysyvät maailmat, yhteisöt, vierailuoikeudet, tapahtumat ja pelaajien luomat haasteet.
- Julkiset huoneet ja matchmaking vasta erillisen turvallisuus-, moderointi- ja väärinkäytöstestauksen jälkeen.

### Turvallisuus, yksityisyys ja hyväksyntä

- Ensimmäinen moninpeliversio käyttää yksityisiä kutsuhuoneita ja tekstipohjaisia viestejä; ei avointa julkista keskustelua.
- Ei äänen tallennusta, puheentunnistusta eikä ääniohjausta. Mahdollinen myöhempi äänitoiminto vaatii erillisen nimenomaisen luvan eikä kuulu MP1:een.
- Ei evästepohjaista seurantaa tai piilotettua analytiikkaa. Välttämättömät istunto- ja tietoturvatiedot rajataan käyttötarkoituksen mukaan.
- Huoneen omistajan oikeudet, pelaajien poistaminen/estäminen, ilmoitukset, viestirajoitukset, palvelinpuolen nopeusrajat ja väärinkäytösten käsittely määritellään ennen julkisia huoneita.
- Testausportit kirjataan erikseen: automaattitestit, kahden selaimen verkkotesti, viive-/katkostestit, selain/WebGL, Android ja fyysinen Samsung Galaxy A16.
- Yksinpelin tallennus ja eteneminen säilyvät käyttökelpoisina myös ilman verkkoyhteyttä; verkkopeli ei saa olla yksinpelin käynnistymisen edellytys.

**Nykytila:** moninpeli on nyt tiekartalla tavoitteineen ja vaiheineen. Verkkopalvelinta, huonepalvelua, verkkosynkronointia tai käyttöliittymää ei ole vielä toteutettu. MP0-sopimus voidaan rakentaa nykyisten maailmamoduulien ja session päälle; MP1 alkaa vasta, kun yksinpelin runtime on kytketty nykyiseen peliin ja sen tallennus/siirtymät on testattu. Ei tuotantojulkaisua, main-yhdistämistä, aloitussivumuutoksia eikä deployta.
