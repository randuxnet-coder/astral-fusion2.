# Astral / Fusion 2 — GitHub-tiekartta

Päivitetty: 8.12.2026 (Astral Chase -integraation ja build-ketjun auditointi)

Tämä on projektin ajantasainen etenemissuunnitelma. GitHub on lähdekoodin ja tiekartan ensisijainen lähde. Vercelin READY tarkoittaa rakennuksen valmistumista, ei selaimessa tai puhelimessa hyväksyttyä toimintaa.

## 0. Tilanne 8.12.2026

### Vercel
- Ensisijainen projekti: `astral-fusion2-alfa`. Yksi Astral-tuote ja yhteinen aloitussivu säilyvät tavoitteena.
- Uusin tarkistettu Astral Chase -integraation preview: READY, deployment `dpl_5yeQTF6a7u3aRicMUiBfA9xvR3CB`, commit `544092883f413b7ec5678b810a56feb563099f8e`, URL: https://astral-fusion2-alfa-rju2ue6s1-randuxnet-4977.vercel.app/
- Previewn build-loki raportoi `ASTRAL-CHASE-INTEGRATION01 PASS`, 86 testiä läpi ja 0 epäonnistunutta. Tämä on automaattinen build-/testitulos; ei vielä selaimen tai fyysisen Android-laitteen hyväksyntä.
- Runtime-virhehaussa ei löytynyt virheitä valitulta 24 tunnin aikaväliltä. Tämä ei yksin todista kaikkien näkymien toimivuutta.
- Nykyinen tuotanto on edelleen erillinen vanhempi deployment: `dpl_ECXjrM5uZ5mqoLyWustv7ijbeezC`, commit `97be302741dcdbcefaa74bd5d4e511985ad39209`. Tuotantoa ei muutettu.
- Erillinen `astral-chase-preview`-projekti säilytetään palautus-/vertailupisteenä, kunnes yhteinen toteutus on selain- ja puhelintestattu. Sitä ei poisteta tämän tiekarttapäivityksen perusteella.

### GitHub
- PR #39, “Integrate Astral Chase into the shared Astral project”, on avoin eikä yhdistetty. Se tuo Chase-moduulin yhteiseen projektiin ja reitille `/astral-chase/`; tuotantoon yhdistämistä ei ole hyväksytty.
- Korjaushaaran aiempi JavaScript-syntaksivirhe (`ChaseRootToReactor`) on korjattu erillisellä commitilla, ja uudempi preview on READY. Tämä ei sulje selain-/puhelin-QA-porttia.
- Buildin 11-kertainen toisto on jäljitetty Vercelin builderien käyttäytymiseen: juuritason `vercel-build`-skripti käynnistyi staattisen buildin lisäksi jokaiselle kymmenelle Node-funktiolle. Korjaus ja preview-varmennus on tehty PR:ssä #44; yksityiskohdat kohdassa 11–12. Node 24.22.3 on lukittu CI:ssä ja `engines.node` on 24.x. `package-lock.json` puuttuu edelleen ja on erillinen ylläpitotehtävä. Offline-HTML:n koko kirjataan mittaustietona, mutta Astralin kokonaiskoko ei ole julkaisun este eikä 2 MB:n tavoite ole hyväksyntäportti.

## 1. Lukitut arkkitehtuuripäätökset

- Yksi Astral-tuote, yksi yhteinen aloitussivu ja yksi ensisijainen Vercel-projekti.
- Moduulit pidetään itsenäisesti rakennettavina: Reaktori, Liitutaulu, Tarot, Observatorio ja Astral Chase.
- Astral Chase on käyttäjälle näkyvä nimi. Pupupeli voi säilyä teknisenä lähdekoodin/yhteensopivuuden nimenä, mutta vanha käyttöliittymä ei saa vuotaa julkiseen näkymään.
- Reaktorin alkuperäinen WebGL-renderöijä on yhteisen 3D-esityksen auktoriteetti. Liitutaulun ja pelin tulee käyttää samaa hahmotietoa ja hyväksyttyä renderöintisopimusta.
- Reaktorin ja Liitutaulun toimivia polkuja ei saa rikkoa Chase-integraation vuoksi. Liitutaulu ei saa pudota vanhaan käyttöliittymään.
- Tuotantoaliasia, tuotantoreittejä tai erillistä Vercel-projektia ei muuteta ilman erillistä julkaisuvaiheen hyväksyntää.

## 2. P0 — Palauta ja lukitse toimiva perusta

1. Säilytä tuotannon nykyinen deployment ja hyväksytyt palautuspisteet muuttumattomina.
2. Varmista PR #39:n head-SHA, Vercel-previewn deployment-ID ja testatun URL:n vastaavuus.
3. Tarkista yhteisen aloitussivun ja suorien reittien toiminta: Reaktori, Liitutaulu, Tarot, Observatorio ja `/astral-chase/`.
4. Varmista, ettei Chase-integraatio käytä vanhaa erillistä deploymentia tai vanhaa Liitutaulu-käyttöliittymää varareittinä.
5. Jos reitti tai moduuli epäonnistuu, korjaa kehityshaarassa; älä muuta tuotantoa testin vuoksi.

Hyväksyntä: kaikki viisi moduulia avautuvat samasta Astral-projektista; Liitutaulun uusi käyttöliittymä ja reaktorin nykyiset toiminnot säilyvät; lähde-SHA, deployment-ID ja testitulokset kirjataan.

## 3. P1 — Korjaa build-ketjun toistuminen ja tee buildista ennustettava

1. **Valmis PR:ssä #44:** juuritason 53-vaiheinen projektikoonti siirrettiin `vercel-build`-hookista `build`-skriptiin. Näin staattinen builder suorittaa koonnin kerran eikä kymmenen API-funktiota toista sitä.
2. **Varmennettu previewssa:** yksi `npm run build`, yksi `BUILD01 PASS 53/53`; ei `vercel-build`-kutsua eikä toista BUILD01-alkua.
3. Kaikki 53 vaihetta ja niiden järjestys säilytettiin; build-komentoa ei typistetty eikä patch-vaiheita ohitettu.
4. Node 24.22.3 on lukittu CI:ssä, `.nvmrc`:ssä ja `engines.node: 24.x` -asetuksella. `package-lock.json` puuttuu edelleen; lisääminen tehdään erillisenä, tarkistettuna riippuvuusmuutoksena.
5. Jatkuva seuranta: säilytä buildin lokijälki ja varmista, ettei API-funktioiden build-hookkiin palaudu koko Astralin projektikoontia.

Hyväksyntä: **53/53 kerran — hyväksytty PR #44:n previewssa.** Riippuvuuslukitus on erillinen avoin ylläpitotehtävä.

## 4. P2 — CI ja offline-julkaisun portit

1. Aja CI vähintään `main`- ja kehityshaaraan sekä PR:issä.
2. Tee Node-versiosta ja riippuvuuksista lukitut; varmista puhtaan checkoutin toiminta.
3. Mittaa offline-HTML:n koko ja raportoi se diagnostiikkatietona. **Kokonaiskoko tai aiempi 2 MB tavoite eivät ole Astralin julkaisun esteitä.** Arvioi sen sijaan, että tarvittavat resurssit latautuvat, offline-toiminto toimii ja yksittäiset tekniset alustarajat täyttyvät.
4. Lisää reitti-, resurssi-, MIME-, 404- ja offline-tarkistukset. Testaa erityisesti aloitussivun kaikki kortit ja suorat URL:t.
5. Erota raportissa automaattitestit, selaintestit ja fyysisen laitteen testit.

Hyväksyntä: main/PR-CI PASS, Node-versio määritelty, offline-toiminta ja resurssit tarkistettu, reitit eivät palauta 404:ää. Offline-HTML:n kokonaiskoko raportoidaan, ei julkaisun estävänä ehtona.

## 5. P3 — Liitutaulun ja mobiilikäyttöliittymän regressioportti

1. Korjaa mobiilivalikoiden päällekkäisyys, avaus/sulkeminen ja näkymäalueen rajaus.
2. Varmista, että Liitutaulu käynnistyy uudella käyttöliittymällä ja tyhjällä/odotetulla työpöydällä; vanha käyttöliittymä ei saa latautua fallbackina.
3. Korjaa aloitussivun “Taikurin talo” -kortin reitti niin, että se avaa oikean uuden työtilan.
4. Testaa huolto → Liitutaulu → tallennus/palautus → takaisin huoltoon; varmista, ettei vanha piirros tai hahmo ilmesty odottamatta.
5. Testaa Samsung Galaxy A16: valikot, kosketus, WebGL, kamera, zoom, reitit ja työtilan palautuminen. Kirjaa testattu build-SHA ja laiteympäristö.

Hyväksyntä: mobiilivalikot eivät peitä toisiaan ja ne sulkeutuvat; uusi Liitutaulu avautuu; vanha käyttöliittymä ei palaudu; fyysisen laitteen testit raportoitu erikseen.

## 6. P4 — Astral Chase ja yhteinen hahmokirjasto

- PR #39:n automaattinen 86/86-tulos on build-tason hyväksyntä, ei visuaalinen tai mobiilihyväksyntä.
- Varmista, että sisäänrakennettu Liitutaulun lohikäärme on oletushahmo ja että kettu on oikea kolmioverkkomalli, ei pallofallback.
- Pupu, kettu, käärme ja lohikäärme käyttävät yhteistä hahmosopimusta; pupun kolo- ja porkkanatoiminnot ovat pupukohtaisia.
- Testaa Liitutaulu → Chase → Liitutaulu jokaiselle sovitulle hahmolle: ID, versio, geometria, osat, nivelet, XYZ, materiaalit, tekstuurit ja animaatioviitteet säilyvät.
- Testaa pelattava ydin, tasosiirtymät, tunnelin seinätörmäykset, kamera, zoom ja kosketusohjaus.
- Aiemmat tehtävät: yhteinen hahmosilta #22, Chase-tiekartta #23; PR:t #19–#21 ovat taustalla olevia erillisiä kehitysvaiheita, eivät yksinään hyväksytty kokonaisuus.

Hyväksyntä: selain-QA ja Galaxy A16 -QA läpäisty samalla commitilla, kaksisuuntainen hahmokierros säilyttää datan, pelin tärkeimmät toiminnot toimivat.

## 7. P5 — Työjonon ja lähdepuun hallittavuus

- Jaa #2:n laaja työjono pienempiin tehtäväkohtaisiin varauksiin; vältä satojen kommenttien kasaamista yhteen keskusteluun.
- Jokaisessa varauksessa: tehtävätunnus, tekijä, haara, lähtö-SHA, tiedostot, hyväksymiskriteerit ja palautuspiste.
- Juurihakemiston siivous ja `src/`-rakenteeseen siirtyminen tehdään erillisenä refaktorointina vasta buildin riippuvuuskartoituksen jälkeen. Älä siirrä tiedostoja samassa muutoksessa toiminnallisten korjausten kanssa.
- Säilytä baseline-, checkpoint- ja palautuspaketit sekä SHA256-tarkistukset.

## 8. Hyväksymisjärjestys ja julkaisupäätös

- [ ] P0: yhteisen previewn viisi moduulia ja reitit avautuvat; Liitutaulu ei putoa vanhaan UI:hin.
- [x] P1: build-toiston juurisyy selvitetty ja yksi 53/53-läpimeno varmennettu PR #44:n previewssa.
- [ ] P2: CI kattaa main/PR, Node-versio lukittu, offline- ja reittitestit PASS; `package-lock.json` on erillinen avoin tehtävä.
- [ ] P3: mobiilivalikot ja Liitutaulun uusi UI hyväksytty selaimessa ja Galaxy A16:ssa.
- [ ] P4: Chase-hahmot, pelattavuus ja kaksisuuntainen hahmosilta hyväksytty selaimessa ja laitteessa.
- [ ] Palautuspiste, lähde-SHA, deployment-ID ja testattu URL täsmäävät.
- [ ] Käyttäjä on hyväksynyt erillisen tuotantojulkaisun.

**Julkaisun esto:** PR #39:ää ei yhdistetä tuotantoon eikä Vercelin tuotantoaliasia siirretä tämän tiekartan päivityksen perusteella. READY-preview ei korvaa selain- tai laite-QA:ta.

## 9. Työskentelysäännöt

GitHub on ensisijainen lähdekoodi ja tiekartta. Vercel on preview- ja hyväksyttyjen julkaisujen ympäristö. Älä tee tuotantoon testimuutoksia, älä poista palautuspisteitä tai erillistä Chase-projektia ennen riippuvuuksien tarkistusta, äläkä merkitse testaamatonta ominaisuutta hyväksytyksi. Tee korjaukset vaiheittain, checkpoint jokaisen validointivaiheen jälkeen.


## 10. Toteutusjatko 8.12.2026 — CI-portti ja build-toiston lokijälki

- Avasin erillisen PR:n #41: https://github.com/randuxnet-coder/astral-fusion2./pull/41 (haara `fix/ci-main-node-pin01`, head `c3db8046f2e1f731fbf9eb8b129719da1780ac9e`). Se laajentaa Astral CI:n push- ja pull_request-kohteet sekä `main`- että `development`-haaraan, lisää `.nvmrc`-tiedoston arvolla `24.22.3`, lukitsee GitHub Actionsin Node-version samaan arvoon ja nostaa timeoutin 60 minuuttiin muuttamatta build-vaiheita.
- PR #41 on avoin; CI:n tulosta ei ole vielä saatu näkyviin. Sitä ei merkitä hyväksytyksi ennen GitHub Actions -ajon valmistumista.
- Riippuvuuslukitus on edelleen avoin: `main`-haarassa ei ole `package-lock.json`-tiedostoa. PR #41 säilyttää siksi toistaiseksi `npm install` -asennuksen eikä vaihda virheellisesti `npm ci`:hin.
- Offline-HTML:n koko mitataan ja raportoidaan, mutta 2 000 000 tavun tavoite ei ole julkaisun ehto. Astralin kokonaiskoko on poistettu julkaisun esteistä.
- Vercelin alkuperäisen pitkän buildin `dpl_ig1zmJQdK1SpSrKgYkVP1pf5esYE` lokit vahvistavat 11 erillistä `BUILD01 PASS 53/53 stages` -riviä 26.11.2026 välillä 08:09:01Z–08:39:10Z. Tämä todistaa 11 täyttä 53 vaiheen suoritusta kyseisessä buildissa. Lokeista näkyy myös toistuvia `Running "npm run vercel-build"` -aloituksia. Juurisyy ratkaistiin myöhemmin PR:ssä #44: juuritason `vercel-build`-hookki poistettiin ja koko 53 vaiheen ketju siirrettiin staattisen buildin `build`-skriptiin.
- Nykyisen 8.12. preview-buildin `dpl_5yeQTF6a7u3aRicMUiBfA9xvR3CB` loki näyttää yhden 53 vaiheen BUILD01-läpimenon ja erillisen Astral Chase -integraation hyväksynnän. Tämä ei yksin selitä eikä korjaa 26.11. toistoa.

Seuraava tekninen tehtävä (päivitetty): selainpohjainen visuaalinen/interaktiivinen regressiotarkistus sekä Chase/Reaktori-upotuksen tarkistus varmennetulla previewlla. Build-toiston lisäjäljitys ei ole enää avoin tehtävä. Älä muuta legacy-vaiheiden järjestystä ilman vastaavaa tiedosto-/SHA-vertailua.


### PR #41:n CI-varmennus 8.12.2026

- GitHub Actions run `48139500668` (`Astral CI`) valmistui SUCCESS; build-jobin kaikki vaiheet olivat SUCCESS.
- Varmennettu Node.js `v24.22.3`; `main`-haaraan kohdistuvan PR:n workflow käynnistyi kuten tarkoitettu.
- Koko nykyinen `npm run vercel-build` suoritettiin ilman verkkoa. Kohdepolkujen tiedostotarkistukset läpäisivät.
- Offline-HTML mitattiin täsmälleen `6 003 128` tavuksi. CI voi raportoida koon varoituksena, mutta 2 Mt:n tavoite on poistettu julkaisuehdoista; koko ei estä Astralin julkaisua.
- PR #41 pysyy avoimena; CI:n onnistuminen ei itsessään yhdistä PR:ää eikä julkaise tuotantoon.


## 11. Build-toiston juurisyy ja korjaus — 8.12.2026

**Juurisyy tunnistettu lähdekoodin, Vercel-lokien ja Vercelin builder-dokumentaation ristiintarkistuksella.**

- Deploymentin `dpl_ig1zmJQdK1SpSrKgYkVP1pf5esYE` lokissa sama `npm run vercel-build` käynnistyi toistuvasti ja BUILD01 suoritti 53/53-vaihetta jokaisessa ajossa.
- Deploymentin commitissa `d52232f95b3ea5c246051a16aaeb67c906ba478f` `vercel.json` määritteli yhden `@vercel/static-build`-kohteen sekä `api/*.js`-kuvion `@vercel/node`-builderille. `api/` sisälsi 10 JavaScript-funktiotiedostoa. Yksi staattinen build + 10 funktiobuildia vastaa lokissa näkyvää 11 täyttä ajokertaa.
- Vercelin Node.js Function -dokumentaatio määrittelee `package.json`in `vercel-build`-skriptin funktion omaksi build-vaiheeksi: https://vercel.com/docs/functions/runtimes/node-js/advanced-node-configuration. Sama juuritason `vercel-build`-skripti sisälsi koko Astralin 53-vaiheisen koontiketjun. Siksi myös API-funktioiden builderit suorittivat koko projektikoontia. Tämä ei ollut BUILD01:n sisäinen rekursio eikä 11 erillistä käyttäjän käynnistämää deploymentia.
- Korjaus tehdään lähdekoodissa erillisessä PR:ssä: juuritason kokonaiskoonti nimetään `build`-skriptiksi, jolloin staattinen builder suorittaa sen; `vercel-build` poistetaan, jotta Node-funktiot eivät kutsu koko projektikoontia omana funktion build-hookinaan. CI käyttää samaa `npm run build` -komentoa ja tarkistaa, ettei `vercel-build`-hookia ole.
- Build-vaiheita ei poisteta, ohiteta eikä järjestetä uudelleen. 53 vaiheen järjestys ja kaikki jälkimmäiset patch-skriptit säilyvät. API-lähteitä, reittejä tai tuotantoasetuksia ei muuteta.
- Node lukitaan lähdekoodissa Vercelin dokumentoimalla `engines.node: 24.x` -asetuksella ja CI:n tarkka versio on `.nvmrc`:ssä `24.22.3`. Riippuvuuslukitus `package-lock.json` puuttuu edelleen ja jää erilliseksi tehtäväksi.
- Varmennusportti täyttyi PR #44:n previewssa: yksi `npm run build` / yksi `BUILD01 PASS 53/53`; yksikään API-funktio ei käynnistänyt BUILD01-ketjua. API-reitit ja staattiset moduulit palauttivat odotetut vastaukset. Offline-koko kirjataan vain mittaustietona.
- Korjaushaara: `fix/single-static-build01`. PR avataan main-haaraan. PR #41:n CI-muutokset sisällytetään tähän ajantasaiseen haaraan, koska #41:n vanha lähtö-SHA on erkaantunut nykyisestä mainista. PR #41 jätetään toistaiseksi avoimeksi; mitään PR:ää ei yhdistetä automaattisesti.

**Julkaisun tila:** korjaus on lähdekoodimuutos preview-/CI-varmennukseen. Tuotantoaliasia, tuotantoreittejä ja tuotantodeploymentia ei muuteta.


## 12. PR #44 — build-toiston korjaus varmennettu previewssa (8.12.2026)

- PR: [#44 Run the Astral build once, only for static output](https://github.com/randuxnet-coder/astral-fusion2./pull/44), haara `fix/single-static-build01`. PR on avoin ja yhdistämätön; varmennettu preview vastaa commitia `0344f816fb18ebab74b06915669ba40db06bc707`.
- Vercel Preview deployment `dpl_CvYa8686XVgHUkRgG34naLUAt9ib` saavutti READY-tilan. Build-lokissa näkyy yksi `Running "npm run build"`, yksi `BUILD01 [1/53]` ja yksi `BUILD01 PASS 53/53 stages`; ei `npm run vercel-build` -kutsua eikä toista BUILD01-alkua.
- GitHub Actions run `48142484538` (Astral CI) SUCCESS: Node 24.22.3, hookin poissaolon tarkistus, offline-build ja kohdepolkujen tiedostotarkistukset läpäisivät.
- Previewn HTTP-tarkistukset palauttivat 200 reiteille `/`, `/reaktori/`, `/liitutaulu/`, `/suunnittelupoyta/`, `/observatorio/`, `/tarot/`, `/aloita/`, `/liitutaulu/palapeli/`, `/aloita/aiempi/` sekä Tarot API -aliaksille `/api/tarot-public.js`, `/api/tarot-questions.js` ja `/api/tarot-rabbit.js`.
- Rabbit-tallennusrajapinnat palauttivat preview-ympäristössä odotetun `production_storage_unavailable_in_preview`-vastauksen ja `writesEnabled:false`; kirjoitusta ei yritetty. `rabbit-core.js` on apumoduuli eikä julkinen HTTP-reitti.
- Offline-HTML:n mittaustulos on 6 003 128 tavua. Se on mittaustieto, ei julkaisun este.
- **Avoinna:** selainpohjainen visuaalinen/interaktiivinen hyväksyntä, fyysinen Android/Galaxy A16 -kosketus- ja WebGL-testaus sekä riippuvuuksien `package-lock.json`-lukitus. Nämä pidetään erillisinä buildin automaattisista testeistä.
- **Turvarajat:** tuotantoaliasia, tuotantoreittejä, tuotantodeploymentia tai `main`-haaraa ei muutettu. PR #44:ää ei yhdistetä eikä tuotantoa promotoida tämän varmennuksen perusteella.

Seuraava korjausvaihe: tee PR #44:n selaintason visuaalinen regressiotarkistus ja tarkista Astral Chase -upotuksen Reaktori-renderöintipolku samalla preview-SHA:lla. Kirjaa mahdolliset virheet erillisiksi korjauksiksi ja checkpointtaa ennen muutoksia. Älä muuta tuotantoa.
