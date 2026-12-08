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
- Käyttäjän 8.12. toimittama auditointi nostaa lisäksi esiin buildin mahdollisen 11-kertaisen toiston (53 vaihetta × 11 = 583 suoritusta), `vercel-build`-ketjun noin 30 peräkkäistä patch-skriptiä, CI:n rajautumisen development-haaraan, puuttuvan lockfilen/Node-version lukituksen, 6 002 028 tavun offline-HTML:n sekä aiemmin hylätyt mobiilinäkymät. Nämä ovat tutkittavia auditointihavaintoja; niiden syitä ja nykytilaa ei merkitä ratkaistuiksi ennen toistettavaa tarkistusta.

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

1. Jäljitä, miksi sama 53-vaiheinen BUILD01-ketju näyttää käynnistyvän 11 kertaa yhden deploymentin aikana. Erota Vercelin uudelleenyritykset, build-komennon sisäiset kutsut ja lokien monistuminen.
2. Tallenna jokaisesta buildistä yksilöllinen run-ID, vaiheiden määrä, vaiheiden aloitus/lopetus ja kutsuva skripti.
3. Selvitä `package.json`in `vercel-build`-ketjun noin 30 peräkkäistä patch-skriptiä ja niiden riippuvuudet. Älä poista tai ohita vaiheita ennen riippuvuus- ja tulosvertailua.
4. Tee ensin kontrolloitu vertailu puhtaalla checkoutilla: nykyinen ketju vastaan yksi hallittu läpimeno. Tulosten ja tiedostojen SHA-tarkistusten on vastattava.
5. Lisää riippuvuuksien lukitus (`package-lock.json`) ja dokumentaation kanssa yhtäpitävä Node-versio. Älä arvaa versiota; käytä repo-/CI-todistetta ja pinnaa sama versio kaikkialle.
6. Varmista, että build ei hae verkosta tuotantoon tarvittavia tiedostoja, ja että puhdas build on toistettava.

Hyväksyntä: yksi tarkoituksellinen build-ajokerta, 53 vaihetta vain kerran (tai dokumentoitu perusteltu määrä), sama lopputulos ja tarkistussummat, ei piilotettuja verkkohakuja.

## 4. P2 — CI ja offline-julkaisun portit

1. Aja CI vähintään `main`- ja kehityshaaraan sekä PR:issä.
2. Tee Node-versiosta ja riippuvuuksista lukitut; varmista puhtaan checkoutin toiminta.
3. Muuta offline-HTML:n 2 MB tavoite eksplisiittiseksi hyväksyntäportiksi. Nykyinen raportoitu koko 6 002 028 tavua ylittää tavoitteen; älä merkitse offline-vaatimusta hyväksytyksi ennen mitattua korjausta tai erikseen hyväksyttyä tavoitteen muutosta.
4. Lisää reitti-, resurssi-, MIME-, 404- ja offline-tarkistukset. Testaa erityisesti aloitussivun kaikki kortit ja suorat URL:t.
5. Erota raportissa automaattitestit, selaintestit ja fyysisen laitteen testit.

Hyväksyntä: main/PR-CI PASS, lukittu riippuvuusympäristö, offline-koko ja resurssit tarkistettu, reitit eivät palauta 404:ää.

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
- [ ] P1: build-toiston syy selvitetty ja yksi toistettava läpimeno osoitettu.
- [ ] P2: CI kattaa main/PR, Node ja riippuvuudet lukittu, offline- ja reittitestit PASS.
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
- Offline-HTML:n 2 000 000 tavun tavoite on edelleen varoitus ja julkaisun avoin ehto. Nykyistä noin 6 002 028 tavun kokoa ei naamioida hyväksytyksi.
- Vercelin alkuperäisen pitkän buildin `dpl_ig1zmJQdK1SpSrKgYkVP1pf5esYE` lokit vahvistavat 11 erillistä `BUILD01 PASS 53/53 stages` -riviä 26.11.2026 välillä 08:09:01Z–08:39:10Z. Tämä todistaa 11 täyttä 53 vaiheen suoritusta kyseisessä buildissa. Lokeista näkyy myös toistuvia `Running "npm run vercel-build"` -aloituksia. Kutsuketjun juurisyy on silti avoin; build-skriptejä ei ole vielä muutettu eikä vaiheita ohitettu.
- Nykyisen 8.12. preview-buildin `dpl_5yeQTF6a7u3aRicMUiBfA9xvR3CB` loki näyttää yhden 53 vaiheen BUILD01-läpimenon ja erillisen Astral Chase -integraation hyväksynnän. Tämä ei yksin selitä eikä korjaa 26.11. toistoa.

Seuraava tekninen tehtävä: jäljitä Vercelin buildin jokainen `npm run vercel-build` -kutsu samaan build ID:hen ja vertaa kutsun alkusyitä, ympäristöä sekä output-hakemiston tilaa. Tee vasta sen jälkeen erillinen kontrolloitu yhden läpimenon vertailu. Älä muuta legacy-vaiheiden järjestystä ilman vastaavaa tiedosto-/SHA-vertailua.


### PR #41:n CI-varmennus 8.12.2026

- GitHub Actions run `48139500668` (`Astral CI`) valmistui SUCCESS; build-jobin kaikki vaiheet olivat SUCCESS.
- Varmennettu Node.js `v24.22.3`; `main`-haaraan kohdistuvan PR:n workflow käynnistyi kuten tarkoitettu.
- Koko nykyinen `npm run vercel-build` suoritettiin ilman verkkoa. Kohdepolkujen tiedostotarkistukset läpäisivät.
- Offline-HTML mitattiin täsmälleen `6 003 128` tavuksi. CI raportoi siitä varoituksen; 2 Mt:n tavoite on edelleen avoin eikä tätä tulosta merkitä hyväksytyksi.
- PR #41 pysyy avoimena; CI:n onnistuminen ei itsessään yhdistä PR:ää eikä julkaise tuotantoon.


## 11. Build-toiston juurisyy ja korjaus — 8.12.2026

**Juurisyy tunnistettu lähdekoodin, Vercel-lokien ja Vercelin builder-dokumentaation ristiintarkistuksella.**

- Deploymentin `dpl_ig1zmJQdK1SpSrKgYkVP1pf5esYE` lokissa sama `npm run vercel-build` käynnistyi toistuvasti ja BUILD01 suoritti 53/53-vaihetta jokaisessa ajossa.
- Deploymentin commitissa `d52232f95b3ea5c246051a16aaeb67c906ba478f` `vercel.json` määritteli yhden `@vercel/static-build`-kohteen sekä `api/*.js`-kuvion `@vercel/node`-builderille. `api/` sisälsi 10 JavaScript-funktiotiedostoa. Yksi staattinen build + 10 funktiobuildia vastaa lokissa näkyvää 11 täyttä ajokertaa.
- Vercelin Node.js Function -dokumentaatio määrittelee `package.json`in `vercel-build`-skriptin funktion omaksi build-vaiheeksi: https://vercel.com/docs/functions/runtimes/node-js/advanced-node-configuration. Sama juuritason `vercel-build`-skripti sisälsi koko Astralin 53-vaiheisen koontiketjun. Siksi myös API-funktioiden builderit suorittivat koko projektikoontia. Tämä ei ollut BUILD01:n sisäinen rekursio eikä 11 erillistä käyttäjän käynnistämää deploymentia.
- Korjaus tehdään lähdekoodissa erillisessä PR:ssä: juuritason kokonaiskoonti nimetään `build`-skriptiksi, jolloin staattinen builder suorittaa sen; `vercel-build` poistetaan, jotta Node-funktiot eivät kutsu koko projektikoontia omana funktion build-hookinaan. CI käyttää samaa `npm run build` -komentoa ja tarkistaa, ettei `vercel-build`-hookia ole.
- Build-vaiheita ei poisteta, ohiteta eikä järjestetä uudelleen. 53 vaiheen järjestys ja kaikki jälkimmäiset patch-skriptit säilyvät. API-lähteitä, reittejä tai tuotantoasetuksia ei muuteta.
- Node lukitaan lähdekoodissa Vercelin dokumentoimalla `engines.node: 24.x` -asetuksella ja CI:n tarkka versio on `.nvmrc`:ssä `24.22.3`. Riippuvuuslukitus `package-lock.json` puuttuu edelleen ja jää erilliseksi tehtäväksi.
- Varmennusportti: Vercel-previewn lokissa täytyy näkyä yksi `npm run build` / yksi `BUILD01 PASS 53/53`; yksikään API-funktio ei saa käynnistää BUILD01-ketjua. Lisäksi kaikki API-reitit, staattiset moduulit ja offline-koko tarkistetaan.
- Korjaushaara: `fix/single-static-build01`. PR avataan main-haaraan. PR #41:n CI-muutokset sisällytetään tähän ajantasaiseen haaraan, koska #41:n vanha lähtö-SHA on erkaantunut nykyisestä mainista. PR #41 jätetään toistaiseksi avoimeksi; mitään PR:ää ei yhdistetä automaattisesti.

**Julkaisun tila:** korjaus on lähdekoodimuutos preview-/CI-varmennukseen. Tuotantoaliasia, tuotantoreittejä ja tuotantodeploymentia ei muuteta.
