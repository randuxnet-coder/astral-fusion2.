# AI-BRIDGE01E – AI Gateway -sovittimen rajaus

Tila: E1-PAIKALLINEN MOCK VARMENNETTU · E2 SULJETTU PALVELINRAJA VARMENNETTU · E3 CI-VARMENNETTU · E4 MAKSUTURVAVARTI CI-VARMENNETTU (DORMANTTI)
Päivä: 03.12.2026
Perusta: `release/ai-bridge01a-integration` / `0523b5ccb5a0fdf6a71f0b160d9902bdf7fe3e04`
Työhaara: `experiments/ai-bridge01e-menu-diagnostics02`

## Tavoite

Lisätä Astraliin palvelinpuolisen AI Gateway -sovittimen turvallinen rajapinta siten, että AI tuottaa vain validoituja natiivien Astral-komentojen ehdotuksia. Astralin nykyinen XYZ-projekti, tunnisteet, editori ja paikallinen tallennus säilyvät auktoritatiivisina. AI ei saa ohittaa editorin komentojen hyväksyntäketjua.

## E1 – paikallinen sopimus ja mock (ei verkkoyhteyttä)

Toteutuksen tarkistuspiste 03.12.2026:
- `experiments/AI-BRIDGE01A/gateway-mock.mjs` sisältää versioidut `astral.ai.request.v1`- ja `astral.ai.response.v1`-sopimukset sekä deterministisen paikallisen mockin.
- Tässä ensimmäisessä rajauksessa sallitaan vain yksi `shape.create`-komento ja seitsemän ennalta määriteltyä perusmuotoa. Pyyntö on enintään 4096 merkkiä; aikaraja on 100–5000 ms. Vastaus sallii yhden ehdotuksen, enintään 8 rajattua varoitusta ja resurssiarvion, jossa ulkoiset kutsut ja kustannus ovat nolla.
- Vastaus tarkistetaan uudelleen olemassa olevalla `createCommandAdmission`-portilla. Mock ei sisällä verkkokutsua, SDK:ta, avainta eikä suorituspolkua; `executionEnabled` pysyy epätotena.
- Testi: `gateway-mock-test.mjs`. GitHub Actions [ajo #3](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47049588428) SUCCESS: syntaksitarkistus, paikallisen sopimuksen ja hylkäysten testit, olemassa olevan komentoadmissionin regressio, parametriluettelon validointi sekä istuntoluonnoksen regressio.
- Ensimmäinen E1-tarkistuspiste oli sopimus-/mock-tasolla. Jatkossa mock sidottiin natiivin SHA-256-projektirevision muotoon ja kytkettiin `native-shape-command.mjs`-valikon luonnospainikkeeseen. Ehdotus kulkee olemassa olevaan `previewAIShape`-esikatseluun ja `confirmAIShape`-vahvistukseen; natiivi preview/commit tarkistaa projektirevision uudelleen. Käyttöliittymän nykyinen kokeilu rajautuu kuutioon.
- Uusi testikierros [GitHub Actions #6](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47050375293) SUCCESS (commit `6e65f171ad3bd6ab2c2c6a10146feec8373e9e66`): syntaksitarkistus, paikallisen mockin sopimus/hylkäykset, komentoadmission-, parameter draft- ja session draft -regressiot, `npm run vercel-build`, generoitu editorin selaintesti sekä katalogin selaintesti kaikki PASS.
- Uusi jatkovaihe 03.12.2026: paikalliseen gatewayyn lisättiin AbortSignal-peruutus molempien asynkronisten työtilalukujen ympärille. Natiivin kuutiokokeen Peruuta- ja syötteen muutos -polut keskeyttävät odottavan ehdotuksen. Käyttöliittymä tarkistaa lisäksi projektin ja SHA-256-revision uudelleen juuri ennen luonnoksen näyttämistä; vaihtuneen työtilan ehdotus hylätään.
- `gateway-mock-test.mjs` sisältää peruutustestit ennen ensimmäistä työtilalukua, toisen työtilatarkistuksen aikana sekä jo valmiiksi peruutetulle pyynnölle. Natiivikäyttöliittymä tarkistaa vielä projektin ja SHA-256-revision ennen ehdotuksen näyttämistä.
- GitHub Actions [ajo #15](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47051558978) SUCCESS, commit `53f98d5ba2665b36430d7643342ad1f4fdd2a256`: syntaksi, paikallisen mockin sopimus/peruutustestit, komentoadmission-, parameter draft- ja session draft -regressiot, Vercel-build, generoitu editorin selaintesti ja katalogin selaintesti kaikki PASS. Tämä hyväksyntä koskee CI-tasoa, ei fyysistä laitetestiä.
- Actions #15:n generoitu editorin selaintesti sisältää lisäksi B3-kuution yhden atomisen natiivin Undo/Redo-askeleen sekä C-vaiheen paikallisen projektiversion tallennuksen, sulkemisen, uudelleenavauksen ja XYZ-geometrian palautuksen. Nämä tarkistukset menivät samalla ajolla läpi.
- Avoinna seuraavaan hyväksyntävaiheeseen: odottavan käyttöliittymäpyynnön peruutuksen ja projektinvaihdon päästä päähän -testi, pysty-/vaakanäkymien manuaalinen QA sekä fyysinen puhelintesti. Automaattinen selaintesti ei yksin todista fyysistä laiteyhteensopivuutta. Ei tuotantopromootiota.

- Määritä versioitu pyyntömuoto: tehtävätyyppi, rajattu projektikonteksti, sallitut natiivikomentotyypit, pyyntötunniste ja aikaraja.
- Määritä vastausmuoto: sama pyyntötunniste, sopimusversio, ehdotetut natiivikomennot, perustelut/varoitukset ja validoitava resurssiarvio.
- Hylkää tuntematon versio, ylimääräiset kentät, puuttuvat tunnisteet, virheelliset XYZ-arvot, liian suuret listat ja tuntemattomat komentotyypit.
- Mock palauttaa deterministisen testivastauksen paikallisesti. Se ei käytä fetchiä, verkkoyhteyttä, avainta, SDK:ta tai ulkoista mallia.
- Mock-vastaus kulkee saman esikatselu-, hyväksyntä-, Undo/Redo- ja natiivin komentoadmission-polun kautta kuin tuleva palvelinvastaus.

## E2 – suojattu palvelinsovitin (ei aktivoida live-kutsua)

- Palvelinpuolen adapteriraja erotetaan selaimesta; salaisuuksia ei koskaan toimiteta asiakkaalle.
- Yhteys oletusarvoisesti suljettu. Live-tila vaatii eksplisiittisen palvelinpuolen konfiguraation ja käyttäjän erillisen hyväksynnän.
- Pyyntökohtainen kustannusraja, aikakatkaisu, peruutus, virhetilat ja lokitus ilman projektigeometriaa tai henkilötietoja.
- Ei API-avaimen luontia, gateway-budjetin muutosta, live-pyyntöä tai kustannusta tässä vaiheessa.

## E3 – hyväksyntätestit

1. Mock-pyyntö/vastaus on deterministinen ja sopimusversion mukainen.
2. Virheellinen tai liian suuri pyyntö hylätään ennen adapteria.
3. Hylätty, peruttu tai muokkaamaton ehdotus ei muuta projektia.
4. Esikatselun hyväksyntä luo vain validoidun natiivin komentoehdotuksen; käyttäjän natiivi hyväksyntä vaaditaan soveltamiseen.
5. Undo/Redo ei monista eikä kadota komentoa.
6. Projektinvaihto katkaisee vanhaan projektiin sidotun pyynnön.
7. Pysty-, vaaka- ja työpöytänäkymät eivät muuta sopimuksen semantiikkaa.
8. Paikallinen tallennus ja uudelleenavaus säilyvät AI-yhteydestä riippumattomina.

## Turvallisuus- ja julkaisurajat

- Ei mielivaltaista koodia, evalia, skriptien suorittamista tai ulkoisia työkalu-/verkko-oikeuksia.
- Ei suoraa projektin tai geometrian kirjoitusta AI-adapterista.
- Ei käyttäjän hyväksynnän ohitusta; natiivin komentoadmissionin ja Undo/Redo:n on pysyttävä ainoina soveltamispolkuina.
- Ei live-kutsuja, avaimia, kustannuksia, Vercel-asetusmuutoksia, mergeä tai tuotantopromootiota ilman erillistä käyttäjän lupaa.
- Aiemmat palautuspisteet säilytetään. PR #10 on jo aiemmin yhdistetty haaraan `fix/410-legacy-model-recovery`; tämä AI-BRIDGE01E-haara ei sisälly siihen eikä ole tuotannossa.

## Valmis kun

E1:n sopimus ja mock on toteutettu erilliseen työhaaraan, deterministiset ja hylkäystestit läpäisevät, verkkokutsujen puuttuminen on todennettu staattisesti ja testiajossa, eikä nykyinen tuotanto tai sen asetukset ole muuttuneet.


## E-vaiheen jatko – päästä päähän -peruutus ja projektinvaihto (03.12.2026)

- Edellisen selainregression juurisyy oli testikoodin Python/JavaScript-tyyppivirhe: `String(target_call)` korjattiin muotoon `str(target_call)` commitissa `2b01f9ee93fd92b1e0a316809d6861d18163bd5e`.
- Testiin lisättiin tämän jälkeen B3a/B3b: todellisen käyttöliittymän Peruuta-toiminto keskeyttää odottavan ensimmäisen natiivin revisioluvun ja yhdyskäytävän toisen kontekstintarkistuksen aikana. Lisäksi B3c vaihtaa projektin odottavan pyynnön aikana ja vapauttaa vanhan pyynnön vasta uuden projektin revision saatuaan; vanhan projektin ehdotus ei saa näkyä eikä uuden projektin geometria tai komentohistoria muuttua.
- Uusi testikoodi on commitissa `8c4ba0c4321f76744277f50aa461b71109d35238`.
- Näitä uusia B3a/B3b/B3c-selainkokeita ei ole vielä varmennettu Actions-ajolla. Commit-haku ei palauttanut uutta push-triggeröityä ajoa; aiemman ajon #18 tulos ei kelpaa näiden muutosten hyväksynnäksi. Siksi E-vaiheen tarkistuspistettä ei nosteta.
- Seuraava portti: aja kyseisen commitin koko workflow luotettavasti, korjaa mahdolliset selainregression virheet ja hyväksy B3c vain todellisen CI-tuloksen perusteella. Fyysinen puhelin sekä manuaalinen pysty-/vaakatestaus ovat edelleen avoinna.
- Ei live-kutsua, API-avaimia, mergeä eikä tuotantopromootiota.


## E-vaiheen testikorjaus – Actions #20 (03.12.2026)

- Actions [#20](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47057205448) valmistui FAILURE-tilaan. Syntaksi-, paikallisen mockin, admission-, parameter-, session-regressiot sekä Vercel-build PASS.
- Generoitu selaintesti ei käynnistynyt: `generated-context-browser-test.py` rivillä 744 kaksi muuttuja-asetusta oli samalla rivillä (`geom_key` ja `anim_key`). Kyse on testitiedoston Python-syntaksivirheestä, ei B3a/B3b/B3c-toiminnallisuuden testituloksesta.
- Korjaus tehty työhaaraan commitissa `8bfe865da4cfe69e27c15d4d89f8e7faf85eb8ad`: asetukset erotettu omille riveilleen. Korjausta ei ole vielä varmennettu uudella Actions-ajolla.
- Actions #20:n selaintesti ei siis antanut B3a/B3b/B3c:lle hyväksyntää. Seuraava portti on saada korjattu commit ajettua GitHub Actionsissa; jos push-API ei käynnistä workflow'ta, tätä ei saa merkitä PASS-tilaan.
- Ei mergeä, live-kutsua, API-avaimia eikä tuotantopromootiota.

- Jatkotarkistus: korjatulle commitille `8bfe865da4cfe69e27c15d4d89f8e7faf85eb8ad` käynnistyi GitHub Actions [ajo #21](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47058944249). Syntaksi-, mock-, admission-, parameter- ja session-testit PASS; Vercel-build on vielä käynnissä, selaintestit odottavat. Ei hyväksyntää ennen koko ajon valmistumista.


## E-vaiheen testitulokset – Actions #21 ja #22 (03.12.2026)

- Actions [#21](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47058944249), SHA `8bfe865da4cfe69e27c15d4d89f8e7faf85eb8ad`: syntaksi, paikallinen mock, admission-, parameter- ja session-regressiot sekä Vercel-build PASS. Selainregressio epäonnistui B3a-testin avausvaiheessa, koska `#astral-b3-open` oli DOM:ssa mutta piilossa. B3a/B3b/B3c eivät tulleet suoritetuiksi.
- Testin `open_trial()`-valikon käsittelyä muutettiin commitissa `4bd56c871b5c4a8f2c07ffc91b587fbac1fabf20`: valikon avaus riippuu painikkeen näkyvyydestä eikä pelkästä oletetusta valikkotilasta.
- Actions [#22](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47065672743), SHA `4bd56c871b5c4a8f2c07ffc91b587fbac1fabf20`: syntaksi, mock, admission-, parameter- ja session-regressiot sekä Vercel-build PASS. Selainregressio pysähtyi edelleen samaan piilossa olevaan `#astral-b3-open`-painikkeeseen. Tämä on testin UI-avauseste; ei näyttö varsinaisen AI-gatewayn toiminnallisesta virheestä eikä hyväksyntä B3-testeille.
- Seuraava korjaus kohdistuu Edit-valikon tilan ja `#astral-b3-open`-painikkeen näkyvyyden selvittämiseen todellisessa generoidussa editorissa. Lisää diagnostiikka ennen seuraavaa korjausta; älä oleta valikon tilaa.
- B3a/B3b/B3c pysyvät avoimina. Fyysinen puhelin sekä manuaalinen pysty-/vaakatestaus pysyvät avoimina. Ei live-kutsua, API-avaimia, mergeä eikä tuotantopromootiota.


## E-vaiheen varmennus – Actions #115 ja #116 (03.12.2026)

- Diagnostiikkahaara `experiments/ai-bridge01e-menu-diagnostics02` perustuu commitin `2f5f0779ae4046cc55233458129f0f128b02fc42` jälkeiseen erilliseen työtilaan. Vertailu tähän perustaan: 11 commitia edellä, 0 jäljessä; muutokset rajautuvat workflow-tiedostoon ja selaintestiin. Tuotantolähteitä ei muutettu.
- Actions [#115](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47193565158), testikoodi commitissa `1042ea1f5231d4b91ba13b70a89a351a9049967e`: koko `local-mock`-job SUCCESS. Syntaksi, sopimus-/hylkäystestit, admission-, parameter- ja session-regressiot, Vercel-build sekä molemmat selainregressiot PASS.
- Actions [#116](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47193623112), haaran HEAD `bf46446ac9c68ecb80a16585522bb252a92cce62`: koko job SUCCESS. Generoidun editorin selainkoe suoritti myös B3a (peruutus ensimmäisen revisionluvun aikana), B3b (peruutus gatewayn toisen kontekstintarkistuksen aikana) ja B3c (projektinvaihto odottavan pyynnön aikana); lisäksi kuution esikatselu, natiivi hyväksyntä, tallennusvirheen käsittely, atominen Undo/Redo ja C-vaiheen paikallinen tallennus/uudelleenavaus tarkistettiin.
- Valikkodiagnostiikan koe ei enää estä eikä epäonnistu tässä ajossa. Aiempi non-blocking-asetus säilyy varmistuksena.
- Tulos nostaa B3a/B3b/B3c:n CI-selaintestin osalta PASS-tilaan. Se ei korvaa fyysisen puhelimen eikä manuaalisen pysty-/vaakanäkymän QA:ta. Live-Gateway, API-avaimet, kustannukset, merge ja tuotantopromootio pysyvät suljettuina.


## E2 – suljettu palvelinsovittimen rajapinta (03.12.2026)

- Lisätty `experiments/AI-BRIDGE01A/server-gateway-adapter.mjs`: palvelinpuolen sovitin validoi rajatun E1-pyynnön, vaatii kaksi erillistä palvelinympäristön lupaehtoa (`ASTRAL_AI_GATEWAY_ENABLED=true` ja `ASTRAL_AI_LIVE_APPROVED=true)) sekä pyyntökohtaisen `consent: true) -hyväksynnän. Se lukee projektikontekstin palvelinresolverilta, tarkistaa revision uudelleen vastauksen jälkeen, rajoittaa aikakatkaisun 100–5000 ms:iin, välittää peruutuksen ja kirjaa virheistä vain pyyntötunnisteen ja virhekoodin.
- Sovittimen tämänhetkinen vastaussopimus hyväksyy vain paikallisen, nollakustannuksisen mock-vastauksen (`externalCalls=0`, `costMicros=0)). Tämä ei vielä ole ulkoisen mallin integraatio eikä salli verkkokutsuja.
- Lisätty `api/astral-ai-gateway.js`. Vercel-reitti on tarkoituksella suljettu: siinä ei ole provideria eikä palvelinpuolista projektinrevision resolveria. Se palauttaa oletuksena 503 eikä voi tehdä AI-kutsua, vaikka asiakkaalta tulisi hyväksyntäotsake. Lisäksi reitti rajaa POST-metodin, JSON-sisällön, 4096 merkin pyynnön, no-store-vastaukset ja turvallisuusotsakkeet.
- Testit `server-gateway-adapter-test.mjs` kattavat oletussulun, kaksi ympäristöporttia, pyyntökohtaisen hyväksynnän, virheellisen/ylikokoisen pyynnön, providerin puuttumisen, kontekstin vaihtumisen, aikakatkaisun, peruutuksen, metadataan rajatun lokituksen sekä HTTP-reitin 405/413/415/503-vastaukset.
- CI lisätty workflow'hun: sovittimen, testin ja API-reitin syntaksitarkistus sekä E2-turvallisuusregressio. Actions #117 (commit `7ffd56735b057546182ba00d0c25555d5a09aa59`) ja #118 (commit `4e18236285bcd1dfd4fb1a8b83b1d9e88e68ff1a`) valmistuivat SUCCESS-tilaan. Molemmissa E2-turvallisuusregressio, aiemmat sopimus- ja regressiotestit, editorin koonti, generoitu editoriselainkoe ja luettelon selainkoe läpäisivät.
- Ei API-avaimia, SDK:ta, ulkoista verkkopyyntöä, kustannusta, provider-konfiguraatiota eikä tuotantopromootiota. E2:n jatko edellyttää erikseen hyväksyttyä palvelinpuolista projektikontekstin lähdettä ja varsinaista provider-sopimusta ennen live-integraation suunnittelua.


### E2 CI -lopputulos

- Actions [#117](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47196591383): SUCCESS.
- Actions [#118](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47196653678): SUCCESS.
- Molemmissa kaikki varsinaiset vaiheet läpäisivät: syntaksi, paikalliset sopimus-/hylkäystestit, E2-sovittimen turvallisuustestit, admission-, parameter- ja session-regressiot, editorin koonti sekä molemmat selainregressiot. #118 vahvistaa dokumentoidun E2-kooditilan.


### Jatkotarkistus 2026-12-03

- Korjattu ajo `28a15f684a57ffdf870cecc2348f810e7572bdec` (Actions run ID `47197364511`) läpäisi syntaksin, paikalliset sopimustestit, E2-palvelinsovittimen turvallisuustestit, aiemmat regressiot, editorin koonnin sekä molemmat selainregressiot. Työn jälkisiivous oli viimeisessä tilannekyselyssä vielä käynnissä.
- Uudempi ajo `7d1c35616e86d044065a4947e54cb4d6eef09f95` (Actions run ID `47197388018`) valmistui SUCCESS-tilaan. Kaikki 13 varsinaista vaihetta läpäisivät: syntaksi, paikalliset sopimus-/hylkäystestit, E2-turvallisuusregressio, aiemmat regressiot, riippuvuuksien asennus, editorin koonti, generoitu editorin selainregressio sekä luettelon selainregressio. Jälkisiivous ja jobin päättäminen onnistuivat.
- Korjaukset: väärentämistesti käyttää determinististä kontekstiversion muutosta; luettelon selainregressio ei enää ohita riippuvuuksien asennusvaihetta.
- Vertailu alkuperäiseen epäonnistuneeseen pohjaan: 26 commitia edellä, 0 jäljessä. Muutokset rajautuvat AI-integraation kokeilu-/testitiedostoihin, API-suljettuun reittiin, dokumentaatioon ja CI-työnkulkuun. Tuotantokäyttöliittymää ei ole muutettu.
- Varmennettu lopputulos: Actions #119 SUCCESS, [ajo](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47197388018). Tämä on CI-varmennus kyseiselle työhaaralle, ei fyysisen laitteen QA eikä tuotantojulkaisu.


## E2 lisäsuojaus – kontekstiresolverin aikakatkaisu ja peruutus (03.12.2026)

- Tarkastuksessa havaittiin, että palvelinpuolinen projektikontekstin resolver saattoi jäädä odottamaan rajatta, vaikka provider-kutsulla oli aikakatkaisu.
- `server-gateway-adapter.mjs` käyttää nyt rajattua kontekstihakua sekä ennen provideria että vastauksen jälkeisessä revision tarkistuksessa. Resolverille välitetään pyynnön AbortSignal; käyttäjän peruutus katkaisee odotuksen. Kontekstin luku päättyy viimeistään viiden sekunnin aikarajaan.
- `server-gateway-adapter-test.mjs` sisältää testin, jossa resolver jää odottamaan ja pyyntö peruutetaan kesken odotuksen.
- GitHub Actions [ajo #47198212429](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47198212429), HEAD `2740a28ecad8cec67d3728014fcf90565b82fce1`: SUCCESS. Kaikki vaiheet läpäisivät, mukaan lukien E2-turvallisuusregressio, editorin koonti, generoitu editorin selainregressio ja katalogin selainregressio.
- Tämä vahvistaa kyseisen eristetyn haaran CI-testit. Se ei ole fyysisen puhelimen QA eikä tuotantojulkaisu. Live-provider, API-avaimet, ulkoiset kutsut ja kustannukset pysyvät poissa käytöstä.


## E3 – natiivin hyväksyntäketjun päästä päähän -varmennus (03.12.2026)

Tila: **PAIKALLINEN E3-INTEGRAATIO VARMENNETTU CI:SSÄ**. Tämä ei ole live-AI-integraatio eikä tuotantojulkaisu.

- Natiivin käyttöliittymän paikallinen AI-kuutiokoe käyttää vain createLocalGateway-mockia. Ehdotus sidotaan projektin natiiviin SHA-256-revisioon, tarkistetaan ennen luonnoksen näyttämistä ja tarkistetaan uudelleen esikatselussa sekä vahvistuksessa.
- AI ei kirjoita projektia eikä suorita komentoja. Se voi tuottaa vain yhden rajatun shape.create-luonnoksen. Käyttäjä näkee natiivin XYZ-esikatselun; erillinen luotettu Vahvista-toiminto soveltaa sen Astralin oman tallennuksen ja komentohistorian kautta.
- Selainregressio kattaa B3a/B3b-peruutuksen odottavan revisionluvun eri vaiheissa, B3c-projektinvaihdon, väärän luonnoksen hylkäyksen, vanhentuneen revision hylkäyksen, esikatselun peruuttamisen, tallennusvirheen ilman projektimuutosta, yhden atomisen Undo/Redo-askeleen sekä paikallisen projektiversion tallennuksen ja uudelleenavauksen.
- Actions [#116](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47193623112) suoritti B3a/B3b/B3c-, esikatselu-, natiivi hyväksyntä-, tallennusvirhe-, Undo/Redo- ja uudelleenavaustestit onnistuneesti.
- E2:n viimeisin koko CI-ajo [#47198212429](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47198212429) valmistui SUCCESS-tilaan. Kaikki vaiheet onnistuivat, mukaan lukien E2-turvallisuusregressio, editorin koonti, generoitu editoriselainregressio ja katalogin selainregressio. Generoidun editorin selainregressio on kuitenkin workflow'ssa tarkoituksella non-blocking, koska erillinen julkaistun valikon diagnostiikka ei ole tämän integraation julkaisun portti.
- Haaran vertailu alkuperäiseen eristettyyn perustaan 2f5f0779ae4046cc55233458129f0f128b02fc42: 34 commitia edellä, 0 jäljessä. Työhaara: experiments/ai-bridge01e-menu-diagnostics02. Tuotantokäyttöliittymää, tuotantohaaraa tai julkaisuasetuksia ei ole muutettu.

### Avoimet portit ennen mahdollista live-vaihetta

1. Fyysisen Android-puhelimen QA sekä manuaalinen pysty-/vaakanäkymän tarkistus ovat tekemättä. CI-selainkoe ei korvaa laitetestiä.
2. Vercel API -reitti on tarkoituksella suljettu: palvelinpuolista projektikontekstin resolveria ja provideria ei ole kytketty. Nykyinen sopimus hyväksyy vain nollakustannuksisen paikallisen mockin.
3. Varsinaisen AI-palvelun provider-sopimus, palvelinpuolisen projektikontekstin turvallinen lähde ja kustannusrajan toteutus on määriteltävä ennen ulkoista kutsua. Niitä ei saa korvata keksityllä tai asiakkaan toimittamalla projektirevisiolla.
4. Live-kutsut, avaimet, SDK/provider-asetukset, kustannukset, merge ja tuotantopromootio pysyvät suljettuina, kunnes niihin annetaan erillinen lupa.

**Johtopäätös:** paikallinen AI-ehdotus → natiivi esikatselu → käyttäjän vahvistus → Astralin tallennus/Undo/Redo -ketju on toteutettu ja CI:ssä varmennettu. Seuraava tekninen työ on turvallisen palvelinkontekstin ja provider-sopimuksen suunnittelu; live-kytkentää ei tehdä tämän hyväksynnän perusteella.


## E4 – maksullisen toiminnon kaksinkertainen hyväksyntä ja maksuraja (03.12.2026)

- Lisätty erillinen, fail-closed käytäntömoduuli `paid-action-authorization.mjs`. Se ei ole kytketty API-reittiin eikä providerille; se ei voi käynnistää maksua.
- Maksullisen toiminnon hyväksyntä edellyttää kahta erillistä palvelimelta haettua hyväksyntätietuetta. Tietueiden on oltava eri hyväksyntä- ja tapahtumatunnisteilla, saman tunnistetun käyttäjän, saman toiminnon tiivisteen ja saman kustannustarjouksen mukaisia sekä järjestyksessä vahvistettuja.
- Molempien tietueiden allekirjoitukset tarkistetaan erillisellä palvelinpuolen verifier-funktiolla. Puuttuva tallennus, verifier, virheellinen allekirjoitus tai muu epäselvä tieto hylkää pyynnön.
- Kustannusraja tulee palvelimen käyttäjäkohtaisesta asetuksesta, ei luoteta pyynnön mukana saapuvaan rajaan. Arvio ja raja ovat kokonaislukuisia mikro-euroja (EUR); arvio ei saa ylittää rajaa. Vahvistukset sidotaan täsmälleen samaan kustannusarvioon, rajaan, toiminnon tiivisteeseen ja tarjous-ID:hen.
- Lisätty testit erillisille vahvistuksille, käyttäjä-/toimintosidonnalle, allekirjoituksen epäonnistumiselle, kustannusrajan ylitykselle, valuuttapoikkeamalle ja puuttuvalle palvelinpuolen hyväksyntäverifioinnille.
- **Rajaus:** tämä on hyväksyntäpolitiikan koodattu vartija, ei vielä valmis maksujärjestelmä. Tarvitaan palvelinpuolinen hyväksyntätietueiden tallennus, allekirjoitusavainten hallinta, käyttäjän maksurajan hallittu tallennus sekä käyttöliittymä, joka näyttää euromääräisen arvion ja pyytää vahvistukset erillisinä vaiheina. Moduulia ei saa kytkeä maksulliseen provider-kutsuun ennen näiden toteutusta ja erillistä lupaa.
- API-reitti pysyy suljettuna. Ei live-provideria, avaimia, ulkoisia kutsuja, maksuja, mergeä eikä tuotantopromootiota.


### E4 CI -lopputulos (03.12.2026)

- GitHub Actions [ajo #47202037120](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47202037120), HEAD `139b910dadbbb37d0ab54a9e23a9091150a2a2d4`: koko `local-mock`-job SUCCESS.
- Kaikki 14 varsinaista vaihetta onnistuivat: syntaksitarkistus, paikalliset sopimus-/hylkäystestit, E2-palvelinsovittimen turvallisuusregressio, E4-maksutoiminnon hyväksyntäpolitiikan regressio, admission-, parameter- ja session-regressiot, selaintestien riippuvuuksien asennus, natiivieditorin koonti, generoitu editorin selainregressio sekä katalogin selainregressio. Myös jobin siivous ja päättäminen onnistuivat.
- E4:n hyväksyntäpolitiikan testit ovat siis CI:ssä PASS. Tämä vahvistaa vain dormantin politiikkamoduulin testit; se ei tarkoita maksutoiminnon käyttöönottoa.
- Maksuvartija ei ole kytketty API-reittiin tai provider-kutsuun. API-reitti on edelleen oletusarvoisesti suljettu eikä käytössä ole provideria, avaimia, ulkoisia kutsuja tai maksupolkua.
- Avoinna ennen mitään mahdollista maksullista toimintoa: palvelinpuolinen hyväksyntätietueiden pysyvä tallennus, allekirjoitusavainten turvallinen hallinta, palvelimella hallittu euromääräinen maksuraja, kustannusarvion muodostus ja näyttö sekä kaksi erillistä, toisistaan riippumatonta vahvistusvaihetta. Tavallinen AI:n käyttöhyväksyntä ei ole maksulupa.
- Omistajankin maksullinen toiminto edellyttää kahta erillistä nimenomaista vahvistusta kustannusarvion ja käyttäjän asettaman maksurajan näyttämisen jälkeen. Jos maksuton suoritus ei ole mahdollinen eikä erillistä maksulupaa ole, toiminto pysähtyy.
- Ei mergeä, tuotantopromootiota, live-kutsua, API-avaimia eikä maksuja.


### E4 jatkovarmennus – palvelintarjous, palvelinmaksuraja ja hyväksyntöjen kertakäyttö (03.12.2026)

- Maksuvartijan rajapintaa tiukennettiin: kustannusarviota ei enää anneta hyväksyntäfunktiolle asiakkaan arvoina. Se haetaan palvelinpuolisesta `loadQuote`-palvelusta, ja sen on oltava käyttäjään ja toimintotiivisteeseen sidottu, EUR-valuuttainen sekä voimassa oleva.
- Käyttäjän maksuraja haetaan palvelimelta `loadUserBudgetCap`-palvelulla. Hyväksyntä hylätään, jos palvelimen raja puuttuu, ei ole kelvollinen tai arvio ylittää sen.
- Kaksi hyväksyntätietuetta tarkistetaan edelleen erikseen ja allekirjoitukset varmennetaan. Lisäksi `consumeApprovals`-palvelun on kulutettava molemmat hyväksynnät yhtenä atomisena kertatoimintona. Puuttuva tai epäonnistuva kertakulutus hylätään; tämä estää saman hyväksyntäparin uudelleenkäytön.
- Testit kattavat palvelintarjouksen puuttumisen/vanhenemisen, valuuttapoikkeaman, puuttuvan palvelinmaksurajan, maksurajan ylityksen, virheelliset hyväksynnät, kertakulutuksen epäonnistumisen sekä hyväksyntäparin uudelleenkäyttöyrityksen.
- GitHub Actions [ajo #134](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47203922675), HEAD `efa11a2e92d51ab172445b09222135a492b0e9c4`: koko `local-mock`-job SUCCESS. Syntaksi, paikalliset sopimus-/hylkäystestit, E2-turvallisuusregressio, E4-maksuturvapolitiikan regressio, aiemmat admission-/parameter-/session-regressiot, editorin koonti sekä molemmat selainregressiot läpäisivät; myös siivous ja jobin päättäminen onnistuivat.
- Tämä on edelleen vain testattu, dormantti käytäntömoduuli. `loadQuote`, `loadUserBudgetCap`, allekirjoitusten tarkistus ja atominen `consumeApprovals` ovat injektoitavia palvelinpalveluita, eikä niitä ole vielä toteutettu kestävänä tuotantotallennuksena tai kytketty API-reittiin.
- Avoinna: turvallinen ja pysyvä palvelintallennus, allekirjoitusavainten hallinta/rotaatio, tarjous- ja maksurajapalvelut, atomisen hyväksyntöjen kulutuksen toteutus tietokannassa, kaksivaiheinen käyttöliittymä sekä erillinen maksulupa. Ei provideria, live-kutsua, API-avaimia, maksuja, mergeä eikä tuotantopromootiota.


## E4 – pysyvän maksuturvatallennuksen sopimus (03.12.2026)

- Lisätty erillinen suunnittelusopimus: `docs/AI-BRIDGE01E-PAID-STORAGE-CONTRACT.md`.
- Määritelty palvelinpuolisten quote-/kulukattotietojen lähteet, allekirjoitetut vahvistukset sekä tietokantatransaktion atominen kertakulutus. Sopimus kattaa myös rinnakkaisten pyyntöjen kilpailun, replay-eston, rollbackin ja fail-closed-käyttäytymisen.
- Repossa näkyvä `@vercel/blob` ei yksin tarjoa vaadittua transaktionaalista kertakulutusta; tarkistetussa `package.json`-tiedostossa ei ole valmista tietokanta-ajuria. En valinnut tai lisännyt uutta maksullista/pilvipalveluriippuvuutta.
- Tämä on rajapinta- ja hyväksymistestisuunnitelma, ei pysyvän tallennuksen toteutus. Nykyinen E4-portti pysyy dormanttina eikä sitä ole kytketty API-reittiin tai provider-kutsuun.
- Seuraava tekninen päätös ennen toteutusta: hyväksytty transaktionaalinen tietokanta ja sen käyttöoikeus-/kulurajat. Siihen asti ei avaimia, live-kutsuja, maksuja, mergeä eikä tuotantopromootiota.


## E4 tallennusratkaisun esiselvitys (03.12.2026)

- Tarkistettu repo: `package.json` sisältää vain tässä yhteydessä olennaisen `@vercel/blob`-tallennuksen; valmista SQL-/Postgres-ajuria tai tietokantakytkentää ei ole.
- Vercel Postgres ei ole enää uusien tietokantojen tuote. Vercel Marketplace tarjoaa Postgres-vaihtoehtoina muun muassa Neonin ja Supabasen. Postgres soveltuu ACID-transaktioihin; Blob/KV ei korvaa kahden hyväksynnän atomista kertakulutusta.
- Neon on alustava Vercel-ympäristöön sopiva ehdokas, mutta sitä ei ole valittu eikä asennettu. Neonin HTTP-kyselypolun transaktiorajoite huomioidaan ennen ajurin hyväksyntää.
- Tarkempi lähteistetty vaihtoehtoarvio, kustannusrajat ja seuraavan vaiheen hyväksymiskriteerit: `docs/AI-BRIDGE01E-PAID-STORAGE-CONTRACT.md`.
- Ei tietokannan luontia, riippuvuuksia, salaisuuksia, ympäristömuutoksia, maksuja, live-provideria, mergeä eikä tuotantopromootiota.


## E4 PostgreSQL -transaktiotesti (03.12.2026)

- Lisätty toimittajariippumaton PostgreSQL-testiskeema ja atominen kahden hyväksynnän kulutusfunktio: `experiments/AI-BRIDGE01A/sql/paid-approval-storage.sql`.
- Lisätty kahden erillisen psql-yhteyden kilpailu- ja rollback-integraatiotesti: `experiments/AI-BRIDGE01A/paid-approval-postgres-test.mjs`.
- GitHub Actions käynnistää testejä varten väliaikaisen PostgreSQL 16 -kontin. Tämä ei luo pysyvää tietokantaa tai tuotantoyhteyttä.
- CI-ajo on käynnissä; hyväksyntää ei merkitä ennen lopullista onnistunutta ajoa.
- Ei provideria, API-avaimia, maksullisia kutsuja, pysyvää tietokantaa, mergeä eikä tuotantopromootiota.
- Tietokannan käyttöönotto ja tuotantoroolien oikeudet vaativat myöhemmän erillisen hyväksynnän.


### PostgreSQL CI -päivitys

- Actions #141 valmistui koko workflow'n osalta SUCCESS.
- Uusin testikoodi commitissa `3bad4c8593956e1ee00a9bf95c709bb4aa457598` läpäisi Actions #148:ssa PostgreSQL 16 -integraatiovaiheen: kahden yhteyden kilpailu, kertakulutus, digest-sidonta ja pakotetun kesken päivityksen tapahtuvan virheen rollback.
- #148:n muu paikallinen regressiopaketti PASS; selainriippuvuuksien asennus oli vielä käynnissä dokumentointipäivityksen hetkellä, joten koko uusinta workflow'ta ei vielä merkitä valmiiksi.
- Aiemmat delimiter-virheet on korjattu yksilöllisillä SQL-delimitereillä. Tarkempi erittely tallennussopimuksen dokumentissa.
- Ei pysyvää tietokantaa, API-avaimia, provideria, maksullisia kutsuja, mergeä eikä tuotantopromootiota.


## E4 PostgreSQL CI – koko Actions #148 varmennettu (03.12.2026)

- Actions [#148](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47208693694), HEAD `3bad4c8593956e1ee00a9bf95c709bb4aa457598`: koko `local-mock`-job valmistui SUCCESS-tilaan.
- Kaikki 16 varsinaista vaihetta PASS: syntaksitarkistus, paikalliset sopimus-/hylkäystestit, E2-palvelinsovittimen turvallisuustestit, E4-maksuturvapolitiikan regressio, PostgreSQL 16 -transaktiotesti, admission-, parameter- ja session-regressiot, editorin koonti, generoitu editorin selainregressio sekä katalogin selainregressio.
- PostgreSQL-testi varmisti kahden erillisen yhteyden kilpailun (vain yksi kulutus onnistuu), käytetyn hyväksyntäparin replay-eston, väärän digestin hylkäyksen sekä pakotetun kesken päivityksen virheen täyden rollbackin.
- Aiempi dokumentin maininta siitä, että #148 oli vielä kesken, on vanhentunut. Koko CI on nyt valmis.
- Tämä on eristetyn työhaaran CI-varmennus. Se ei ole fyysisen puhelimen QA eikä tuotantojulkaisu. Pysyvä tietokanta, tuotantoroolien GRANT-malli, avainhallinta/rotaatio, palvelinresolver ja provider ovat edelleen toteuttamatta. API-reitti pysyy suljettuna.
- Ei live-kutsuja, API-avaimia, maksuja, tietokantapalvelun käyttöönottoa, mergeä eikä tuotantopromootiota.


## E4 avainrotaatio ja tietokannan käyttöoikeustestit (03.12.2026)

- Lisätty dormantti palvelinpuolen HMAC-SHA-256 -allekirjoitusmoduuli sekä rotaatiotestit: aktiivinen allekirjoitusavain, määräaikainen vanhan avaimen tarkistusikkuna, revokointi ja fail-closed.
- PostgreSQL-testissä tarkistetaan nyt myös SECURITY DEFINER, kiinteä search_path sekä PUBLIC-roolin suoritus- ja tauluoikeuksien puuttuminen.
- Actions #151:n PostgreSQL-vaihe pysähtyi testikyselyn sulutusvirheeseen; korjaus tehtiin. Actions #152:ssa HMAC-, E2/E4-, PostgreSQL-transaktio- ja muut paikalliset regressiot PASS. Selainriippuvuuksien asennus oli dokumentointipäivityksen hetkellä käynnissä, joten koko workflow'n tulos on vielä avoin.
- Tarkempi erittely: `docs/AI-BRIDGE01E-PAID-STORAGE-CONTRACT.md`.
- Ei pysyvää tietokantaa, salaisuuksia, provideria, live-kutsuja, maksuja, mergeä eikä tuotantopromootiota.


### E4 PostgreSQLin omistaja/runtime-eristys – toteutus ja testaus käynnissä (03.12.2026)

- CI-testiskeemaan lisättiin erillinen NOLOGIN-omistajarooli ja rajattu runtime-rooli.
- Runtime saa vain skeeman USAGE- ja atomisen hyväksyntäfunktion EXECUTE-oikeuden; suorat taulujen luku- ja kirjoitusoikeudet sekä skeeman CREATE-oikeus puuttuvat.
- Testi yrittää myös omistajaoikeuksien väärinkäyttöä ja varmistaa, että rajattu funktiokutsu toimii.
- Tämä on eristetty CI-testimuutos, ei tuotantotietokannan käyttöönotto. Uuden roolitestin CI-tulos on vielä vahvistettava.
- Actions #152:n koko ajo on valmistunut SUCCESS-tilaan (17/17 vaihetta): [GitHub Actions #152](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47209861333).
- Sovelluspalvelimen on tuotannossa sidottava käyttäjätunniste todennettuun istuntoon; tietokannan yhteinen runtime-rooli ei itsessään tunnista loppukäyttäjää.
- Ei pysyvää tietokantaa, API-avaimia, live-kutsuja, maksuja, mergeä eikä tuotantopromootiota.

### PostgreSQL-roolitestin korjaus ja välitulos (03.12.2026)

- Actions #155:n roolin eskalaatiotesti havaitsi testiasetelman puutteen: superuser-yhteys voi aina vaihtaa roolia. Testi muutettiin käyttämään erillistä runtime-kirjautumista.
- Actions #156:n PostgreSQL-vaihe PASS: runtime ei voi lukea tai kirjoittaa maksuturvatauluja suoraan, luoda public-skeeman objekteja, muuttaa funktion omistajaa eikä siirtyä owner-rooliin. Rajattu atominen funktiokutsu toimii.
- #156:n koko CI on vielä kesken editorin build -vaiheessa. Ei merkitä koko ajoa onnistuneeksi ennen viimeisiä selainregressioita.
- [Actions #155](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47211126066) · [Actions #156](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47211393972).


### Migraatio- ja runtime-identiteettien erottelu (03.12.2026)

- PostgreSQL-testimalliin lisättiin kolmas rooli: NOLOGIN-omistaja, erillinen migraatiokirjautuminen sekä rajattu runtime.
- Migraattori ei peri omistajan oikeuksia automaattisesti; sen on tehtävä eksplisiittinen `SET ROLE` DDL-toimia varten. Runtime ei voi siirtyä kumpaankaan rooliin.
- Testaus käyttää vain kertakäyttöistä CI-tietokantaa ja satunnaisia testisalaisuuksia. Ei tuotantokäyttöönottoa.
- CI-ajot #157–#159 ovat käynnissä: [#157](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47212526676), [#158](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47212534636), [#159](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47212556350).

### Kolmen PostgreSQL-roolin CI-varmennus – Actions #157 (04.12.2026)

- Actions [#157](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47212526676) valmistui kokonaan SUCCESS-tilaan. Kaikki 17 päävaihetta onnistuivat, mukaan lukien PostgreSQL 16 -roolitesti, editorin build sekä molemmat selainregressiot.
- Testattu roolijako: `astral_e4_owner` on NOLOGIN-omistaja; `astral_e4_migrator` on erillinen kirjautumisidentiteetti, joka ei peri omistajan oikeuksia vaan käyttää eksplisiittistä `SET ROLE` -vaihtoa; `astral_e4_runtime` on rajattu sovellusrooli.
- Erillinen runtime-kirjautuminen ei voi lukea tai muuttaa maksuturvatauluja suoraan, luoda public-skeeman objekteja, muuttaa funktion omistajaa eikä siirtyä owner- tai migrator-rooliin. Se voi kutsua vain sille myönnettyä atomista hyväksyntäfunktiota.
- Migraattori ei voi tehdä DDL:ää suoraan, mutta voi tehdä sen eksplisiittisesti owner-rooliin vaihtamisen jälkeen. Testi käyttää vain väliaikaista CI-PostgreSQL-palvelua ja satunnaisia testiaikaisia salasanoja.
- Tämä vahvistaa testimallin oikeusrajat, ei tuotantotietokannan provisioningia, salaisuuksien hallintaa, sovelluspalvelimen käyttäjäsidontaa tai tuotantoympäristön asetuksia. API-reitti pysyy suljettuna.
- Ei pysyvää tietokantaa, provideria, live-kutsuja, maksuja, mergeä eikä tuotantopromootiota.


### Erillinen hyväksyntöjen kirjoittajarooli ja sarakekohtaiset oikeudet – Actions #162/#165 (04.12.2026)

- CI-skeemaan lisättiin erillinen `astral_e4_issuer`-kirjautumisrooli. Se ei ole superuser eikä sillä ole tietokannan/roolien hallintaoikeuksia. Sille myönnetään vain skeeman USAGE ja sarakekohtainen INSERT hyväksyntärivin allekirjoitettuihin sisältökenttiin; `consumed_at` jää pois.
- Rooli ei saa SELECT-, UPDATE- tai DELETE-oikeuksia hyväksyntätauluun, kirjoitusoikeuksia quote- tai kulukattotauluihin eikä EXECUTE-oikeutta kulutusfunktioon. Testi kirjautuu issuer-roolilla erilliseen PostgreSQL-yhteyteen, varmistaa sallitun INSERTin ja tarkistaa kielletyt operaatiot sekä yrityksen asettaa `consumed_at` jo INSERTissä.
- Actions [#162](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47213412717) varmisti issuer-roolin perusrajauksen. Tiukennettu sarakekohtainen oikeustesti epäonnistui ensin (#163); korjauksessa lisättiin skeeman USAGE ja tarkemmat ACL-diagnostiikat.
- Actions [#165](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47214052449) valmistui kokonaan SUCCESS-tilaan. Kaikki 17 päävaihetta onnistuivat, mukaan lukien PostgreSQL-rooli- ja transaktiotesti, editorin build, generoitu editorin selainregressio ja katalogin selainregressio.
- Tärkeä rajaus: PostgreSQL ei itse tarkista HMAC-allekirjoitusta. Luotetun palvelinpuolisen issuer-palvelun on tarkistettava allekirjoitus ja avainversio ennen INSERTiä. Issuer-tunnusta ei saa koskaan antaa selaimelle. Tätä palvelinpolkua ei ole vielä kytketty API-reittiin.
- Tämä on eristetyn CI:n PostgreSQL 16 -testimalli, ei tuotantotietokannan käyttöönotto. Ei pysyvää tietokantaa, API-avaimia, provideria, live-kutsuja, maksuja, mergeä eikä tuotantopromootiota.


### Dormant palvelinpuolinen hyväksynnän myöntäjä – Actions #168 (04.12.2026)

- Lisättiin `experiments/AI-BRIDGE01A/paid-approval-issuer.mjs`: hyväksyntä luodaan vain tunnistetulle käyttäjälle, erillisellä `confirmed`-, kustannuksen näyttö- ja maksurajan näyttöehdoilla.
- Hinta-arvio ja käyttäjän euromääräinen kulukatto ladataan palvelinpuolisista lähteistä; asiakkaan antamaa hintaa tai kattoa ei hyväksytä. Hinta-arvion on oltava voimassa, EUR-määräinen ja sidottu käyttäjään sekä toimintotiivisteeseen. Arvio ei saa ylittää kattoa.
- Myöntäjä muodostaa rajatun voimassaoloajan hyväksyntätietueen, allekirjoittaa sen olemassa olevalla HMAC-avaimenhallintarajapinnalla, tarkistaa allekirjoituksen itse ja välittää tietueen injektoidulle tallennussovittimelle. Tallennus epäonnistuessa toiminto sulkeutuu.
- `paid-approval-issuer-test.mjs` testaa onnistumisen lisäksi puuttuvan hyväksynnän/ilmoitusten, virheellisen tai vanhentuneen tarjouksen, puuttuvan kulukaton, katon ylityksen, virheellisen elinajan ja tallennusvirheen hylkäämisen. CI ajaa testin ennen PostgreSQL-integraatiota.
- Actions [#168](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47214856799) valmistui SUCCESS-tilaan. Kaikki 18 varsinaista testaus-/build-vaihetta onnistuivat, mukaan lukien issuer-regressio, PostgreSQL, editorin build ja molemmat selainregressiot.
- Rajaus: tämä on edelleen injektoitava, eristetty helper. Sitä ei ole kytketty API-reittiin, käyttöliittymään, pysyvään avainvarastoon tai tuotannon tietokantaan. Kahden eri hyväksyntätietueen luonti ja niiden atominen kertakulutus pysyvät erillisen valtuutusketjun vastuulla. Ei provideria, live-kutsuja, maksuja, mergeä eikä tuotantopromootiota.


## E4 – kahden hyväksynnän palvelinvaltuutuksen yhdistäminen (04.12.2026)

- Lisättiin `paid-authorization-service.mjs`, joka yhdistää hyväksyntöjen palvelinpuolisen latauksen, molempien HMAC-allekirjoitusten tarkistuksen sekä atomisen kertakulutuksen aiempaan fail-closed-valtuutusporttiin.
- Hyväksyntä- ja tarjouslataajat rajataan tunnistetun käyttäjän tunnisteella. Kulukatto haetaan palvelimelta. Kulutusadapterille välitetään vain palvelimella muodostettu käyttäjä-/tarjous-/toimintokonteksti ja täsmälleen kaksi hyväksyntätunnistetta.
- Uusi regressio testaa kelvollisen kahden hyväksynnän ketjun, saman hyväksynnän toistamisen eston, allekirjoitetun tietueen muuttamisen hylkäyksen ja puuttuvien palveluiden fail-closed-toiminnan.
- Actions [#169](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47261462520) valmistui SUCCESS-tilaan. Kaikki 19 päävaihetta onnistuivat, mukaan lukien uusi yhdistelmätesti, PostgreSQL-kilpailu-/rollback-testi, editorin build ja selainregressiot.
- Rajaus: tämä on edelleen injektoitava palvelinkerros. Se ei sisällä tuotannon istuntotodennusta, pysyvää salaisuuksien hallintaa tai tuotantotietokantayhteyttä eikä ole kytketty API-reittiin/provideriin. Ei live-kutsuja, maksuja, mergeä eikä tuotantopromootiota.


## E4 – luotetun palvelinistunnon identiteettiraja (04.12.2026)

- Lisättiin `paid-session-boundary.mjs`, joka hakee käyttäjäidentiteetin vain injektoidulta palvelinpuoliselta istuntoresolverilta. Asiakkaan pyynnössä antama `authenticatedUserId` ohitetaan ja korvataan resolverin vahvistamalla tunnisteella.
- Istunto hylätään, jos resolver puuttuu, todennus ei ole voimassa, käyttäjätunniste puuttuu/ei ole kelvollinen, istunto on vanhentunut tai resolver epäonnistuu. Sama identiteettiraja ympäröi sekä hyväksynnän myöntämisen että kahden hyväksynnän valtuutuksen.
- Testit kattavat väärennetyn asiakastunnisteen ohituksen, tunnistamattoman ja vanhentuneen istunnon, puuttuvan resolverin sekä resolver-virheen.
- Actions [#170](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47262197166), commit `8338b81f5d45d4f89bee07548efb7b132a6a39f2`: koko workflow SUCCESS. Kaikki 20 varsinaista vaihetta onnistuivat, mukaan lukien istuntorajan regressio, PostgreSQL-kilpailu-/rollback-testi, editorin build, generoitu editoriselainregressio ja katalogin selainregressio.
- **Tuotantoraja:** resolver on edelleen injektoitava sopimus; oikeaa Astralin tuotantoistuntoa ei ole kytketty tähän helperiin. Testin `request.trustedSession` on vain testifixture, ei tuotannon todennusmekanismi. API-reitti pysyy suljettuna eikä käytä tätä istuntorajaa, issueria tai valtuutuspalvelua.
- Ei provideria, API-avaimia, live-kutsuja, maksuja, pysyvää tuotantotietokantaa, mergeä eikä tuotantopromootiota. CI-menestys ei ole fyysisen puhelimen QA eikä tuotantojulkaisu.


## E4 – nykyisen kirjautumisratkaisun lähdeauditointi (04.12.2026)

- Tarkastetusta työhaarasta ei löytynyt sovelluksen käyttäjätili-, kirjautumis-, OAuth-, istuntoeväste- tai palvelinpuolista käyttäjäidentiteettiratkaisua eikä auth-palveluntarjoajan riippuvuutta.
- Julkisen liitutaulun IP-pohjainen nopeusrajoitus on väärinkäytön esto, ei käyttäjän tunnistus. Moderointireitin jaettu Bearer-salaisuus on ylläpitotunniste, ei loppukäyttäjän istunto. Kumpaakaan ei käytetä E4:n käyttäjäidentiteettinä.
- `paid-session-boundary.mjs` jää odottamaan hyväksyttyä, todellista palvelinpuolista identiteetin lähdettä. Uutta kirjautumispalvelua ei valita tai kytketä ilman erillistä päätöstä.
- Tarkempi lähdekohtainen auditointi ja turvallinen jatkosuunnitelma: [AI-BRIDGE01E-SESSION-INTEGRATION-AUDIT.md](AI-BRIDGE01E-SESSION-INTEGRATION-AUDIT.md).
- Auditointi oli vain lukuoperaatio; ei sovellus-, API-, Vercel- tai tuotantomuutoksia.


## Google OIDC -kirjautuminen (04.12.2026)

Google-kirjautumisen ensimmäinen toteutus lisätty erilliseen kehityshaaraan. Se käyttää OAuth Authorization Code + PKCE S256 -virtaa, allekirjoitettua statea, OIDC noncea, Google JWKS/RS256-ID-tokenin varmennusta ja Astralin omaa 8 tunnin HttpOnly/Secure-istuntoevästettä. Google `sub` on sisäinen pysyvä tunniste; sähköpostia ei käytetä käyttäjäavaimena. Suomenkieliseen aloitussivun lähteeseen lisättiin kirjautumis-/uloskirjautumisnäkymä.

Google Cloud OAuth -asiakas ja Vercelin ympäristömuuttujat puuttuvat vielä. Istuntoresolver on olemassa mutta sitä ei ole kytketty AI-gatewayhin tai maksupolkuun. AI-gateway pysyy suljettuna, provideria ei ole, eikä maksullisia kutsuja tehdä. Istunto on tällä hetkellä tilaton; yksittäisen istunnon peruutus vaatii myöhemmän palvelinpuolisen istuntovaraston. Facebook jätetään pois.

Toteutuksen asetukset ja rajaukset: `docs/AI-BRIDGE01E-GOOGLE-OIDC.md`.
