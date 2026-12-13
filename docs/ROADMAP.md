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


## 11. Avustajien yhteistyöviestit — Kitin postilaatikko (9.12.2026)

- Kanoninen viestikirjasto on `docs/kit/INBOX.md`: https://github.com/randuxnet-coder/astral-fusion2./blob/main/docs/kit/INBOX.md
- Kit lisää jokaisen uuden luovutus-/yhteistyöviestin tiedoston loppuun uutena päivättyinä osiona. Vanhoja viestejä ei korvata eikä poisteta.
- Jokaisessa viestissä ilmoitetaan lähettäjä, aikaleima, moduuli/projekti, haara ja commit-SHA sekä tehdyt muutokset, testatut asiat ja tulokset, avoimet kohdat ja seuraava ehdotus. PR-, issue-, commit-, CI- ja preview-linkit liitetään mukaan.
- ChatGPT tarkistaa tämän postilaatikon ennen yhteistyön jatkamista. Issue #2 jää yleiseksi projektin jatkuvuuslokiksi; `docs/kit/INBOX.md` on avustajien viestien ensisijainen paikka.
- Ensimmäinen löydetty tervehdys on PR #39:n kommentissa: https://github.com/randuxnet-coder/astral-fusion2./pull/39#issuecomment-7566947223. Se on kopioitu postilaatikon alkuun. GitHub-kirjaus on projektin omalla tunnuksella, joten kirjoittajaa ei voi todentaa pelkästä kommentin tekijäkentästä.
- Tämä viestikäytäntö ei anna lupaa muuttaa tuotantoa, tuotantoaliasta tai julkaisuasetuksia.

- **Ehdotus toteutukseen 2026-12-10 00:02 EET (Kit):** ensin kameran rajaus kaikille hahmoille ja lentotilalle, sitten Galaxy A16 -testi, konsoliloki ja 404, Vercel-webhookin selvitys, PR #39:n yhdistämiskelpoisuus. Tuotantoportti kiinni. Koko ehdotus: `docs/kit/INBOX.md`, osio 2026-12-10 00:02 EET.

## 12. P0-TOOL — Astralin oma piirto- ja 3D-mallinnustyökalu ensin (10.12.2026)

**Pakollinen työjärjestys kaikille suunnittelijoille, mallintajille ja toteuttajille:** ennen uusien hahmojen, eläinten, ympäristöjen, pelimaailmojen, reaktoriosien tai muiden visuaalisten mallien tuotantoa rakennetaan ensin tarvittava toiminnallisuus Astralin omaan Liitutauluun. Älä aloita sisältöjen tuotantoa ulkoisilla piirto- tai mallinnuspalveluilla.

- Kaikki uudet piirrokset ja mallit luodaan Astralin omilla työkaluilla. Ulkoisia piirto-/mallinnuspalveluja, ulkopuolelta generoituja kuvia mallien korvikkeina tai valmiita ulkoisia 3D-malleja ei käytetä tämän tuotantopolun sisältöjen luomiseen.
- Työkalu tukee aitoa, muokattavaa XYZ-geometriaa. 2D-näkymä on 3D-geometrian projektio, ei erillinen litteä mallinnuspolku.
- Työkalun perustaan kuuluvat vähintään geometrian luonti ja osittainen rakentaminen, valinta ja muokkaus, kuusiakseliset muunnokset, materiaalit/pinnat ja tekstuurikerrokset, osien sekä nivelten/luurangon hallinta, tallennus, uudelleenavaus ja versionhallittu palautus.
- Reaktorin Huolto, Liitutaulu ja Astral Chase käyttävät yhteensopivaa samaa osien/hahmojen tietoa. Osatunnisteet, geometria, hierarkia, materiaalit ja tekstuurit säilyvät siirroissa.
- Työkalua ja sisältöjä saa rakentaa pala kerrallaan. Keskeneräistä työkalua ei saa kiertää tekemällä sisältöjä ulkoisessa palvelussa; rajaa tuotanto niihin osiin, joita Astralin omilla työkaluilla voidaan aidosti luoda ja muokata.
- Suunnittelijan tehtävän aloitusportti: tarkista Liitutaulun nykyiset työkalut ja puutteet, kirjaa tarvittava työkalutoiminto omaksi toteutus-/testikohdakseen ja varmista sen toiminta ennen kyseisen sisältötyön aloittamista.
- Hyväksyntä: malli on Astralissa syntynyttä todellista 3D-geometriaa, sitä voidaan muokata osina, tallentaa ja avata uudelleen, eikä se ole ulkoisen kuvan tai mallin päälle asetettu korvike.

Tämä sääntö koskee kaikkia tämän tiekartan sisältötehtäviä, erityisesti Liitutaulun ja yhteisen hahmokirjaston tehtävää #22 sekä Astral Chase -tehtävää #23. Työjärjestys ei muuta yhden Astral-projektin ja yhden yhteisen aloitussivun arkkitehtuuria eikä anna lupaa tuotantomuutoksiin.


## 13. Kamerakorjaus ja preview e29c46e (10.12.2026)

**Haara:** `integration/astral-chase-single-project01`, PR #39, head `e29c46ebb72c03f34e1c7364adefd41428e42ce3`.

**Tehdyt muutokset (kameran rajaus, 2D/3D):**
- `board-source/board/pupupeli/game.js`: hahmokohtainen `cameraFraming`-taulukko (pupu etäisyys 10, kettu 10, käärme 14, lohikäärme 15), `cameraFollowFrame` (lentotilassa +4 etäisyyttä, pitch rajattu .5:een), `cameraMinDistance` (koko × 4.5, min 7), seurantakohteen korkeus huomioi hahmon `y`-arvon, hahmonvaihdossa pehmeä siirtymä (ei enää kameran hyppäystä).
- `experiments/ASTRAL-CHASE-INTEGRATION01/publish.mjs`: pinch-zoom alaraja käyttää myös `cameraMinDistance`-arvoa.
- `pupu-game09.test.cjs`: 3 uutta PUPU-32-testiä (hahmokohtaiset etäisyydet, lentoseuranta, pehmeä vaihto).
- `board-source/asset-manifest.json`: päivitetty `game.js`:n SHA-1 ja koko.

**Testit:**
- Paikalliset testit 96/96 läpi (`pupu-game09` 57, `pupu-animation01` 6, Astral Chase 33).
- Paikallinen build PASS 53/53, yksi BUILD01-läpimeno. Rakennetussa Chase-sivussa ei `Pupupeli`/`Pupun pelimaailma` -vuotoa.
- GitHub Actionsin push-ajo headille `e29c46e…` SUCCESS (ChatGPT:n tarkistama).
- Selaintesti uudella previewlla käynnissä 2026-12-10; Galaxy A16 -testi tekemättä.

**Preview (manuaalinen, käyttäjän hyväksymä):**
- Deployment `dpl_RmeuMyZVxuoHtW5841AYpoJmcYX7`, READY.
- URL: https://astral-fusion2-alfa-cj0k1ajho-randuxnet-4977.vercel.app
- Lähde-SHA vahvistettu: `e29c46ebb72c03f34e1c7364adefd41428e42ce3`. GitHub-push ei käynnistänyt previewta automaattisesti — Vercel-webhookin selvitys yhä avoin, priorisoitu 404-sivun edelle.
- Tuotantoon ei koskettu, tuotantoaliasta ei muutettu, PR:ää ei yhdistetty.

**Vertaisarviointi (DeepSeek / ChatGPT, INBOX ASTRAL-HANDOFF-20261210-02/03):**
- `cameraFraming`-profiili toteutettu, lentotilan pitch rajattu, minimietäisyys profiilipohjainen (ei geometrian bounding boxista johdettu).
- Avoin: pehmeän siirtymän todellinen kesto — eksponentiaalinen tasaus `1 - exp(-5*dt)` on asymptoottinen, ei kiinteä 250 ms. Ehdotus: cutoff + keston mittaava testi (< 300 ms simuloidulla ajalla) ja tuntumatesti.
- Rajaus vahvistettu: PR #24, #35, #36, #37 eivät ole osa PR #39:ää. Maastorajapinta (Observatorio → Pupun seikkailu) ei liity PR #39:ään.

**Suunnitelma (ei koodimuutos):** pupulle taikurin hatun pupun animaatio- ja rakennepohja, tiedosto `~/workspace/astral-pupu-taikurin-hattu-suunnitelma.md` (Kitin työtila, ei GitHubissa). Toteutus vaatii erillisen hyväksynnän ja noudattaa §12:n sääntöä: sisältö luodaan Astralin omilla työkaluilla.

**Tuotantoportti yhä kiinni.** Seuraavaksi: selaintesti tällä previewlla, konsoliloki, Galaxy A16 -testi, pehmeän siirtymän tuntumatesti. Vasta niiden jälkeen arvioidaan PR #39:n mergeä erillisellä hyväksynnällä.


## 14. Seikan maanpäällinen maailma — Senaatintori ensin (12.12.2026)

Tämä on uusin käyttäjän kanssa sovittu toteutusjärjestys. Se korvaa aiemman oletuksen, että Seikkaan olisi jo olemassa pelattava kenttä: tähän asti on testattu vain alkeellisen kartan apuikkunaa, ohjausta ja lohikäärmeen liikkumista. Varsinaista peliä ei vielä ole.

### Tavoite
- Seikan ensimmäinen oikea maailma on Senaatintori: mahdollisimman realistinen moderni Helsinki.
- Harkitut steampunk-yksityiskohdat ja taikuus lisätään myöhemmin; ne eivät peitä todellista kaupunkiympäristöä.
- Puhelimen suorituskyky on suunnittelun lähtöehto.
- Taivas ja Helvetti rakennetaan myöhemmin erillisiksi maailmoiksi yhteisen maailmarajapinnan päälle.
- Taikuri on pelin päähenkilö. Vanha tikku-ukkomainen ulkoasu korvataan kokonaan uskottavalla ihmishahmolla, mutta vanha luuranko, nivel- ja animaatiologiikka hyödynnetään mahdollisimman laajasti.

### Toteutushaara
- Haara: `feature/seikka-world-realistic-mobile01`, luotu `main`-haaran lähtötilasta.
- Kittilän karttakirjasto (#88) sekä Chase-grafiikkapohja (#83/#80) on tuotu erilliseen kehityshaaraan samoilla blob-sisällöillä; PR:iä ei yhdistetä eikä niiden lähdetiedostoja muuteta.
- Karttakirjasto pysyy lähdegeometrian omistajana. Uusi renderöijä lukee sen osia, pintoja, tekstuureja ja valoja.

### Toteutettu ensimmäinen katseluversio
- [x] Karttakirjastoon lisätty renderöijän `geometryParts({ chunks })` -rajapinta; se säilyttää sourceId-tunnisteet ja voi palauttaa vain valitut lohkot.
- [x] Kolmio-olioiden laiska muodostus: renderöijä ei luo 75 112 kolmio-oliota etukäteen.
- [x] Per-pinta UV-projektio teksturoiduille pinnoille.
- [x] Staattisen geometrian yhdistäminen materiaaliryhmittäin.
- [x] Lohkojen todellinen lataus ja GPU-geometrian vapautus etäisyyden mukaan; pelkkä näkyvyyden piilotus ei ole latausratkaisu.
- [x] Kitin 13 tekstuurimäärityksen ensimmäinen Canvas/DynamicTexture-toteutus: julkisivut, mukulakivi, torin ruudukkokiveys, liput, katukyltit, pysäkkikyltti, BAR-kyltin pienet rivit, karusellin raidat ja hehkut.
- [x] Renderöijän omat lisäpinnat asfaltin, nurmen ja raitiotien betonialustan teksturointiin; nämä eivät muuta Kitin karttakirjastoa.
- [x] Taivaskupolin gradienttitekstuuri, päivänvalon hillityt ikkunahehkut ja WebGL2-oletus (WebGPU jää opt-in-tilaan visuaaliseen QA:han asti).
- [x] Julkisivutekstuuri kohdistetaan torin puoleiselle julkisivulle; muut seinäpinnat säilyttävät seinävärin.
- [x] Kitin valomääritysten käyttö: päivänvalo, kolme pistemäistä valoa ja emissiiviset materiaalit; mobiililaadun mukaiset aurinkovarjot.
- [x] Erillinen kameraohjattu katseluversio ilman peli-, lohikäärme- tai taikurimekaniikkaa.
- [x] Erillinen CI: grafiikkatestit, karttakirjastotestit ja bundlet.

### Uusin jatkokehitys — odottaa CI-varmennusta
- [x] Korjattu tekstuurigeneraattorin vanhan ja uuden haaran päällekkäisyys commitissa `e04d76ba`; sen jälkeinen kartta-workflow läpäisi 89/89 grafiikkatestiä, 25/25 karttatestiä ja mobiili-Chromiumin zoom/LOD-savukokeen.
- [x] Lisätty kasvillisuuden, puunkuoren, kivipinnan, puun, kangaskatoksen, liuskekaton ja patinoidun kuparin tekstuurigeneraattorit.
- [x] Lisätty suojatien kulutuspinta, sille planar-UV-projektio sekä ajoneuvojen metallisuuden maltillinen PBR-säätö.
- [x] Suojatie-/PBR-muutokset läpäisivät CI-ajon `49001531648`: grafiikkatestit 89/89, karttakirjastotestit 25/25 sekä Chromium/WebGL2-mobiilisavukoe.
- [ ] Viimeisin emuloitu Chromium/WebGL2-ajo raportoi 13–17 FPS SwiftShader-ohjelmistoreitillä LOW-laadulla. Tämä ei ole puhelimen GPU-mittaus, mutta on selvä syy pitää raskaat varjot ja korkeat tekstuurilaadut pois mobiilin oletusasetuksesta, kunnes fyysinen Android-testi on tehty.
- [ ] Tarkistettava vielä materiaalien laatu kuvista: erityisesti suojatien UV-suunta, puu-/kivitekstuurien mittakaava sekä kaupungin yleisnäkymän valoisuus. CI-artifaktissa ovat yleis- ja lähikuvakaappaukset.

### Automaattinen tarkistus
- [x] Uusin Senaatintori-workflow `49001531648`: SUCCESS, kartan renderöijän ja mobiiliselaimen savukoe läpäisty.
- [x] Grafiikkatestit 89/89 PASS.
- [x] Karttakirjastotestit 25/25 PASS.
- [x] Vanhojen Chase-demojen build PASS.
- [x] Senaatintorin katseluversio: 3 384 125 tavua JavaScriptiä, 743 671 tavua gzip-pakattuna, lähdekartta 12 535 648 tavua; 0 ulkoista runtime-importtia.
- [x] Erillinen `/seikka-senatintori-world/`-esikatselukansio rakennettu ja validoitu.
- [x] Alkuperäisen offline-/pääbuildin tarkistusajo `48993015765`: SUCCESS.
### Avoin hyväksyntä — älä merkitse valmiiksi
- [x] Uusimman renderöinnin mobiilisimuloitu Chromium-smoke testasi WebGL2:n ja automaattisen mobiilireitin: 1 356/1 782 osaa, 7/7 lohkoa, 152 piirtoerää ja 55 964 kolmiota; kaksi kuvakaappausta tallennettu artefaktiin (run `48993022681`). Taivaskupoli, asfaltin/nurmen pintakuviot ja päivänvalon hillityt ikkunat näkyvät tässä versiossa.
- [ ] Selaimen visuaalinen hyväksyntä oikealla laitteella ja käyttäjän tarkastus.
- [ ] WebGPU-reitin visuaalinen QA (WebGPU ei ole oletus ennen hyväksyntää).
- [ ] Koko kaupunkialueen ja lähikohteiden kameratarkistus.
- [ ] Julkisivujen tekstuurisuunta, kiveys, liput, kyltit, taivaskupoli, valot ja varjot.
- [ ] FPS, kehysaikojen vaihtelu, GPU-/muistikuorma ja 5–10 minuutin ajo.
- [ ] Fyysinen Android-laite ja selain kirjattuna.
- [ ] Mobiili-LOD:n todelliset rajat mitattuna; 260/440 m ovat alustavat yleisnäkymän arvot.
- [ ] Käyttäjän hyväksyntä ennen taikurin rig-inventaarion aloittamista.

### Taikurin lähtöaineiston inventaario (ei vielä muutoksia)
- `d16v-magician.js`: taikurin poseeraus ja nimettyjen kehonosien liike.
- `d16zb-magician-model.js`: kasvojen, hiusten ja vaatetuksen nykyinen XYZ-geometria.
- `d16w-finger-joints.js`: molempien käsien sorminivelten 30 segmenttiä (5 sormea × 3 niveltä × 2 kättä).
- `joint-d07f.js` ja animator-/bridge-kytkennät on tarkistettava täydellisesti ennen uuden ihmismallin rigitystä. Nykyistä rig-/animaatiolähdettä ei saa hävittää tai korvata inventaarion aikana.
- Seuraava hahmovaihe on vanhan nivel- ja animaatiologiikan kartoitus, sen jälkeen uusi anatomisesti uskottava ihmishahmo ja tarvittava rig-laajennus.

### Suojarajat
- Ei PR-mergeä, tuotantojulkaisua, tuotantoalias- tai reittimuutoksia ilman käyttäjän erillistä hyväksyntää.
- Ei Taivas-/Helvetti-maailmojen toteutusta ennen maanpäällisen maailman ja ensimmäisen pelivaiheen valmistumista.
- Ei taikurin ulkoasun uudistusta ennen Senaatintorin maaston visuaalista ja mobiilisuorituskyvyn hyväksyntää.

## 15. Seikan viimeistely — Senaatintorin nykyinen versio (12.12.2026)

Tämä on käyttäjän vahvistama viimeistelylinja. Tavoite ei ole uusi kokeiluversio, vaan jo harjoiteltujen toimintojen ja nykyisen maailman saattaminen luotettavasti valmiiksi. Uusia rinnakkaisia kehityshaaroja ei perusteta yksittäisiä virheenkorjauksia varten.

### Työskentelymalli
- Yksi aktiivinen Seikka-kehityslinja: `feature/seikka-facade-geometry-fix01` (PR #92). Samaan kokonaisuuteen kuuluvat korjaukset kootaan tähän linjaan.
- PR #93:n UV-korjaus ja regressiotesti säilytetään ja siirretään hallitusti tähän kehityslinjaan vasta tiedostokohtaisen vertailun jälkeen. PR #93:a ei suljeta eikä sen haaraa poisteta ennen kuin kaikki muutokset on todistetusti säilytetty ja testattu.
- PR #91:n tiekarttadokumentaation muutokset tarkistetaan osana tätä kokonaisuutta; dokumentaatio pidetään ajan tasalla tässä kehityslinjassa.
- PR:t pysyvät luonnoksina. Ei mergeä `main`-haaraan, tuotantojulkaisua, tuotantoalias- tai reittimuutoksia ilman käyttäjän erillistä hyväksyntää.
- Nykyistä karttalähdettä, hyväksyttyjä palautuspisteitä ja aiempia toimivia toimintoja ei muuteta tarpeettomasti.

### Korjausjärjestys
1. **Julkisivujen renderöinti:** korjaa materiaalien valinta, pintakohtaiset UV:t ja normaalit niin, että kaikki rakennusten näkyvät pystypinnat saavat oikean materiaalin ja tekstuurin. Pelkkä torin puoleinen seinä ei riitä.
2. **Rakennusten aukot ja geometria:** varmista, että ikkunat, ovet, karmit, seinäaukot ja kulmat ovat oikeaa 3D-geometriaa; tekstuuri ei korvaa puuttuvaa aukkoa.
3. **Tuomiokirkko:** toteuta Unioninkadun puoleinen pääsisäänkäynti, läpikuljettava ovi ja jatkuva 3D-sisätila samaan maailmaan. Torin monumentaaliportaita ei käytetä pääsisäänkäynnin korvikkeena.
4. **Mobiilisuorituskyky:** säilytä WebGL2 oletuksena; WebGPU pysyy opt-in-tilassa kunnes erillinen visuaalinen QA hyväksyy sen. Mittaa fyysisellä Android-laitteella sekä pysty- että vaakasuunta, pidempi ajo, FPS/kehysajat ja muistikuorma.
5. **Visuaalinen hyväksyntä:** tarkista koko kaupunkinäkymä ja lähikohteet, materiaalien mittakaava/suunta, valaistus, varjot, ikkunat ja sisäänkäynnit käyttäjän toimittamilla laitekuvilla.
6. **Taikuri:** aloita rig-/nivel-/animaatiologiikan inventaario vasta kun Senaatintorin ympäristö ja mobiiliperusta on hyväksytty. Säilytä vanha rig ja animaatiologiikka palautettavana.

### Todisteet ja hyväksymisportit
- Automaattinen yksikkötesti, CI, emuloitu selain, fyysinen puhelin ja käyttäjän visuaalinen hyväksyntä raportoidaan erillisinä asioina.
- Aiempi fyysisen puhelimen pystysuuntainen koko ruudun avautuminen on kirjattu havaintona. Se ei vielä todista vaakasuuntaa, pitkäkestoista suorituskykyä, lämpötilaa tai muistinkäyttöä.
- Aiemman emulaattorin SwiftShader-tulos ei ole fyysisen puhelimen GPU-mittaus.
- Jokaisen hyväksytyn validointivaiheen jälkeen tallennetaan checkpoint ja SHA256-tarkistukset sekä kirjataan lähde-SHA, testit, tulokset ja avoimet virheet.
- Visuaalista ongelmaa ei merkitä ratkaistuksi ilman tarkistettua kuvakaappausta tai vastaavaa toistettavaa havaintoa.
- Nykyisen PR #93:n korjatulle commitille ei vielä ole vahvistettua uutta Actions-ajoa; UV-korjaus on siksi edelleen CI-varmennusta odottava.

### Nykyinen tila 12.12.2026
- [x] Käyttäjä vahvisti nykyisen version viimeistelylinjaksi.
- [x] Kehityshaara- ja PR-tilanne tarkistettu: PR #92 ja #93 ovat avoimia luonnoksia; kumpaakaan ei ole yhdistetty.
- [x] PR #93:n ja PR #92:n vertailu tehty: PR #93:ssa on neljä PR-kohtaista commitia, ja se on yhden commitin jäljessä PR #92:n kehityslinjasta. Muutokset koskevat workflow'ta sekä NativeGeometryAdapterin UV-projektiota ja testejä.
- [ ] Siirrä PR #93:n kolme tiedostomuutosta PR #92:n kehityslinjaan tiedostokohtaisen diff-tarkistuksen jälkeen.
- [ ] Käynnistä ja läpäise uusi CI korjatulla SHA:lla; aiemman virheellisen SHA:n tulosta ei käytetä korjatun version hyväksyntänä.
- [x] Vahvistettu materiaalivalinnan todellinen kutsupolku: `SenaatintoriBatchAdapter.mjs` kutsuu `materialFor(part, normal)` jokaiselle building/fill-block-kolmiolle. Aiempi tiekarttaväite "kerran osaa kohti" oli virheellinen ja on korjattu. Avoin kohta ei ole enää adapterin pintanormaalin välitys, vaan todellisen materiaalitehtaan ja kartan lähdeosien integraatiotesti.
- [ ] Osoita julkisivujen korjaantuminen kuvista; PR #92:n aiempi visuaalinen tarkistus ei läpäissyt kaikkien seinäpintojen osalta.
- [ ] Toteuta ja testaa tuomiokirkon sisäänkäynti sekä sisätila.
- [ ] Fyysisen puhelimen pysty- ja vaakasuunta sekä pidempi suorituskykytesti.
- [ ] Taikurin rig-inventaario ja jatkokehitys ympäristön hyväksynnän jälkeen.

**Julkaisun esto:** tämä tiekarttamerkintä ei hyväksy PR-mergeä eikä tuotantojulkaisua. Se dokumentoi nykyisen viimeistelyjärjestyksen ja avoimet hyväksyntäportit.
### CI- ja emulaattoritarkistuspiste 12.12.2026 (runit 49007572422 / 49007572423)

- [x] Korjatun PR #92 -kehityslinjan world validation SUCCESS; build verification SUCCESS.
- [x] Grafiikka-adapterien ja materiaalien testivaihe SUCCESS; mukaan lukien uusi building/fill-block face-projected UV -regressiotesti.
- [x] Karttakirjaston testit, grafiikan regressiodemot ja Senaatintorin katseluversio buildattu.
- [x] Mobiiliemulaattorin Chromium/WebGL2-savukoe PASS: pysty 393×852, vaaka 852×393 ja paluu pystyyn. Zoomin jälkeen ladattujen osien määrä kasvoi 1 356 → 1 782; kaikki 7 lohkoa olivat käytössä.
- [x] Checkpoint ja SHA256 luotu. Workflow-artifact 16631081988, ZIP SHA256 a59eca610346a7ac94250fa2de4a94932ce9c7c0d76b751c040de2eeba2c7162; sisäisen lähdearkiston SHA256-tiedosto sisältää a6410ec20b1c4e9f461d9a9d4d12b373ebc29aaffe5cce9cab50ca4db11c7441.
- [x] Testatun PR-merge checkoutin SHA: 2ae7dbdeea559a691e84c9af391ffd028d137493; lähdehaaran korjauscommitit: 9466339d033689dea2132d670af112c582e7d6a5 ja d46293d7b6a093e3b2b1e49bc07326be94777ca5.
- [ ] **Visuaalinen julkisivutarkastus edelleen FAIL / avoin:** lähikuvassa useita laajoja seinäpintoja näkyy yhä tasaisina ilman ikkunoita, vaikka viereisillä seinillä ikkunatekstuuri näkyy. Pelkkä CI ja UV-yksikkötesti eivät siis ratkaisseet ulkoasua.
- [ ] **Emulaattorin suorituskyky ei ole hyväksytty:** automaattinen WebGL2-emulaatio raportoi LOW-laadulla noin 9–17 FPS eri vaiheissa. Tämä on ohjelmistoreititetyn emulaattorin tulos, ei fyysisen puhelimen GPU-mittaus; se kuitenkin estää suorituskyvyn hyväksymisen tällä QA-portilla.
- [ ] Fyysisen Android-laitteen pysty-/vaakatesti, pitkäkestoinen FPS/kehysaika ja lämpö-/muistihavainnot puuttuvat edelleen.

Seuraava tekninen rajaus: selvitä lähdegeometriasta ja renderöinnin materiaalidiagnostiikasta, miksi osa pystysuuntaisista rakennuspinnoista ei saa julkisivutekstuuria. Tarkista erityisesti per-face materiaalin valinnan todellinen kutsupolku, tekstuurin/materialin välimuistiavaimet ja pintojen UV-alueet. Älä merkitse julkisivukorjausta valmiiksi eikä aloita taikurin rig-uudistusta ennen visuaalista hyväksyntää.

### Integraatiotesti ja mobiiliesikatselu — 12.12.2026

- Workflow #49008895407 valmistui onnistuneesti commitilla `9ffae14d685e7689fbba5ba7a3ef041bade8a6e5`.
- Grafiikka-/materiaalitestit: 94/94 PASS; Senaatintorin lähdekirjastotestit: 25/25 PASS; molemmat demobuildit sekä Senaatintorin katseluversio: PASS.
- Uusi integraatiotesti käy läpi `createSenatintori().geometryParts()`-rajapinnan kautta kaikki 256 building/fill-block-osaa ja tarkistaa pystypintojen materiaalin oikean materiaalitehtaan kautta. Tämä on testikattavuuden vahvistus, ei vielä visuaalinen korjaus.
- Mobiiliemulaattorin Chromium-savutesti: PASS; pysty 393×852, vaaka 852×393 ja paluu pystyyn onnistui. Lähdekuvissa näkyy yhä suuria tyhjiä julkisivupintoja, joten visuaalinen hyväksyntä FAIL/avoin.
- Emulaattorin diagnostinen tilanne: WebGL2, 17 FPS, LOW, 1 356/1 782 osaa, 135 piirtoerää, 7 lohkoa, 55 964 kolmiota. Zoomauskuvassa ladattiin kaikki 1 782 osaa. Tämä ei ole fyysisen puhelimen mittaus.
- Artefakti ZIP SHA256: `e98e8830f9c09346c25e9c29a3be77ab96faa5de3a83cfa8ca77fab1d0863849`; sisäisen preview-tar.gz SHA256: `093ae8db7312575ef380b6890c0ffa63ad7fedd2f061397a72e5c546968587f4`.
- Seuraava korjaus kohdistuu edelleen tyhjien julkisivujen todelliseen syyhyn. Ei tuotantoon vientiä, PR:n yhdistämistä eikä reittimuutoksia.

### Materiaalipolun lähdekooditarkistus — 12.12.2026 (jatkotarkistus)

- `SenaatintoriBatchAdapter.mjs`: building/fill-block-osat käsitellään kolmioittain; jokaiselle kolmiolle lasketaan geometrinen pintanormaali ja kutsutaan `materialFor(part, normal)`. Tämä vahvistaa, että pintanormaali kulkee materiaalitehtaalle asti.
- `SenaatintoriSurfaceMaterials.mjs`: `SENATINTORI_TEXTURES`-määrityksen `facade-main` kohdistuu kaikkiin `building`- ja `fill-block`-osiin. Pystypinta säilyttää julkisivumäärityksen; ei-pystypinnalle määrittely nollataan ja käytetään varjostettua seinäväriä.
- Havaittu erillinen välimuistiriskikohta: julkisivutekstuurin avain sisältää osan lajin ja julkisivuasettelun parametrit, mutta ei `sourceId`-tunnistetta. Tekstuuri piirretään kuitenkin `sourceId`-pohjaisella satunnaissiemenellä. Siksi saman asettelun rakennukset voivat jakaa ensimmäisenä luodun osan tekstuurin. Tämä voi aiheuttaa rakennusten yksilöllisten ikkuna-/pintavaihteluiden katoamista, mutta se ei yksin selitä kokonaan ikkunattomia seiniä eikä sitä muuteta ennen muistikuorman ja visuaalisen vaikutuksen testaamista.
- Nykyinen yksikkötesti tarkistaa materiaalivalinnan yleisellä fake-materiaalitehtaalla; se ei vielä todista, että oikea `createSenaatintoriSurfaceMaterials().materialFor(part, normal)` tuottaa odotetun tekstuuri-/materiaalin kaikille todellisille kartan rakennusosille.
- [x] Lisätty `SenaatintoriSurfaceMaterials.test.mjs`-testiin oikean `createSenaatintoriSurfaceMaterials().materialFor(part, normal)`-polun integraatiotesti: kaksi pystysuuntaa saavat DynamicTexture-julkisivun ja vaakapinta jää teksturoimatta.
- [ ] Uuden integraatiotestin CI-ajo odottaa käynnistymistä; testin lisääminen ei vielä ole testin läpäisy.
- Seuraava rajattu työ: laajenna testi todellisten kartan rakennusosien `sourceId`-tunnisteisiin ja lisää kartan osaluetteloon perustuva diagnostiikka, joka laskee rakennusosittain pystypinnat, valitun materiaalin ja UV-alueen. Älä vielä lisää yhtä tekstuuria joka rakennusosalle, koska se voisi kasvattaa mobiilin GPU-muistikuormaa.

Visuaalinen julkisivuhyväksyntä pysyy avoimena, kunnes uusi artefakti on tarkastettu kuvista.

### Julkisivun jatkodiagnostiikka — 12.12.2026

- Uusin selain-emulaation esikatselu vahvistaa edelleen visuaalisen virheen: osa eteenpäin näkyvistä pitkistä seinäpinnoista jää yksivärisiksi, vaikka viereisillä sivupinnoilla on ikkunoita. Tämä on edelleen hyväksymiseste; karttaa ei merkitä valmiiksi.
- Lähdekartan 256 rakennus-/täyttöosaa käytiin läpi. Rakennusrunkojen kuusi sivua muodostavat odotetut vaaka- ja pystypinnat; esimerkiksi `city:south:middle:body` -osan etuseinän normaali on [0,0,-1] ja sivuseinän normaali [±1,0,0]. Pystypintojen luokitus on siis geometrian perusteella oikea.
- Materiaalipolku tarkistettiin: `SenaatintoriBatchAdapter` välittää jokaisen rakennuskolmion normaalin `materialFor`-funktiolle; `facade-main` kohdistuu building- ja fill-block-lajeihin. Yksikkö-/integraatiotestit eivät kuitenkaan vielä todista, että Babylonin lopullinen renderöinti näyttää ikkunat kaikilla suunnilla.
- Julkisivutekstuurin välimuisti jakaa tekstuurin osille, joilla on sama asettelu; tämä yksin ei selitä puuttuvia ikkunoita, koska itse tekstuurissa ikkunat piirretään. Sitä ei muuteta ennen kuin renderöintitesti osoittaa tarpeen; turha yksilöinti kasvattaisi tekstuurimuistia.
- Seuraava korjausaskel: lisää renderöintitasolle suunnattu regressiotesti, joka tarkistaa samasta rakennusrungosta etu-, taka- ja sivujulkisivujen tekstuurin näkyvyyden sekä lopullisen UV-datan. Korjaa vasta testin osoittama kohta ja ota uusi portrait/landscape-esikatselu.
- Nykytila: lähdegeometria ja kolmioiden normaalit tarkistettu; julkisivun näkyvyys ei ole valmis. Emulaation suorituskyky 15–17 FPS / LOW on erillinen avoin hyväksymisehto. Fyysisen puhelimen pitkäkestoinen pysty- ja vaakasuuntainen testi puuttuu.


## 16. Senaatintorin kartta ensin — staattisen ympäristön viimeistely (12.12.2026)

Tämä osio tarkentaa käyttäjän vahvistamaa vaiheistusta: **ensin kartta kuntoon; vasta sen jälkeen ympäristön elävöittäminen**. Senaatintori on yksi Astral/Seikka-kokonaisuuden karttamoduuli, ei erillinen sovellus eikä uusi rinnakkainen kehityslinja.

### Moduulirajat ja myöhempi tavoite

- **Karttamoduuli tässä vaiheessa:** staattinen ympäristögeometria, rakennukset, julkisivut, seinät, aukot, ovien ja ikkunoiden rakenteet, kadut, toripinnat, maasto, valaistus ja kartan materiaalit.
- **Erilliset toiminnalliset moduulit myöhemmin:** hahmojen ja liikkuvien esineiden toiminta. Velho ja muut ihmis-/eläinhahmot eivät kuulu karttamoduulin toteutusvastuuseen.
- Kartasta on myöhemmin tarkoitus tehdä elävä ympäristö: ovet avautuvat, karuselli pyörii, autot liikkuvat, ratikka kulkee ja ihmiset liikkuvat torilla. Nämä ovat myöhempi vaihe, eivät tämän kartan viimeistelyvaiheen tehtäviä.
- Kartan rakenteet toteutetaan niin, etteivät myöhemmät animaatiot vaadi kartan uudelleenrakentamista. Esimerkiksi oviaukot ja ovilehdet, karusellin rakenneosat sekä liikennealueet pidetään tunnistettavina osina. Niiden animointia tai liikennelogiiikkaa ei vielä toteuteta.
- Vapaa tarkastelukamera saa kulkea esteiden läpi. Kartan renderöintigeometria ei saa pakottaa kameraa törmäykseen. Hahmojen liikkumisen törmäyssäännöt kuuluvat hahmomoduuliin, eivät kartan renderöintipinnoille.

### Toteutunut eteneminen

- [x] Käyttäjä tarkisti previewn ja vahvisti, että talot näkyvät nyt oikein.
- [x] Kaikki karttalohkot ja yksityiskohdat pidetään näkyvissä; kameraetäisyyteen perustuva lohkojen piilotus/LOD-suodatus on poistettu aktiivisesta SenaatintoriWorldAdapter-polusta.
- [x] Commit `5be8787087724b25ae8bb5759ec28d8e635d1196`: kartan kaikki lohkot ja yksityiskohdat pidetään ladattuina ja näkyvissä.
- [x] Commit `ef76fdf46b580e75c9467281a7c2a1a6123267fe`: staattisten renderöintierien `mesh.checkCollisions` asetetaan arvoon `false`, jotta kartan renderöintipinnat eivät estä vapaata tarkastelukameraa. Mukana regressiotesti julkisivu- ja rakennuserille.
- [x] GitHub Actions / Senaatintori world validation run [49024497380](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/49024497380) valmistui SUCCESS commitilla `ef76fdf46b580e75c9467281a7c2a1a6123267fe`. Kaikki 14 varsinaista workflow-vaihetta onnistuivat, mukaan lukien grafiikka- ja materiaalitestit, karttakirjastotestit, katseluversiobuild sekä mobiiliemuloidun Chromiumin savukoe.
- [ ] Vapaa kamera ei ole vielä käyttäjän vahvistama: viimeisimmässä käyttäjän havainnossa kamera törmäsi edelleen esteisiin. `checkCollisions=false`-muutos on toteutettu ja automaattisesti testattu, mutta lopullinen selaimen/previewn toimivuus on tarkistettava.
- [x] Lisätty selaimen regressiotesti: varmistaa `camera.checkCollisions === false` sekä että hiirellä tehty kameran kierto reagoi edelleen. Mobiiliemuloidun Chromiumin koko Senaatintori-validointi valmistui SUCCESS commitilla `1211e101cc0c9cde86646c58193e71e0a67dcc6a` (workflow run [49026305166](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/49026305166)). Tämä todentaa selaimen ohjaus- ja asetustestin, mutta ei korvaa käyttäjän kosketustestiä oikealla puhelimella.
- [x] Preview commitille `ef76fdf46b580e75c9467281a7c2a1a6123267fe` on valmistunut: deployment `dpl_GQsgD2gipPuL2z6MoQBJunfnnCK6`, tila READY, URL https://astral-fusion2-alfa-nhgo9o3rg-randuxnet-4977.vercel.app/seikka-senatintori-world/. Reitti vastaa HTTP 200 ja HTML lataa paikallisen `senatintori-world.mjs`-bundlen. Bundle-tarkistus vahvistaa, että ArcRotateCamera-asetuksissa `checkCollisions=false` ja kartan renderöintierissä `mesh.checkCollisions=false`. Tämä on staattisen lähdekoodin/HTTP:n tarkistus, ei vielä oikean selaimen visuaalinen tai kosketusohjaustesti.
- [ ] Fyysisen Android-laitteen suorituskyky ja käyttäjän visuaalinen hyväksyntä ovat edelleen avoinna. Emuloidun Chromiumin tulosta ei kirjata puhelimen GPU-mittaukseksi.

### Seuraava toteutusjärjestys — kartta ennen elävöittämistä

1. **Vapaa kamera:** varmista previewssa, että kamera kulkee rakennusten, seinien ja muiden karttaesteiden läpi kaikista suunnista. Selvitä mahdolliset muut aktiiviset törmäyslähteet, jos törmäys jatkuu; älä ratkaise sitä piilottamalla geometriaa.
2. **Täysi kartan näkyvyys:** varmista diagnostiikasta, että kaikki 1 782 karttaosaa ja kaikki 7 lohkoa ovat mukana. Kamera liikkuu ilman osien katoamista, piilotusta tai uudelleenlatauksesta johtuvaa näkyvyysmuutosta.
3. **Rakennusten geometria:** tarkista kaikki julkisivut, takaseinät, sivuseinät, katot, kulmat, ovet, ikkunat, karmit ja aukot lähikuvissa. Seinät ovat umpinaiset siellä missä pitää; lasin läpinäkyvyys ja karmien materiaalit käsitellään erillisenä materiaalitarkistuksena.
4. **Kaupunkipinnat ja mittasuhteet:** viimeistele torikiveys, kadut, suojatiet, raitiotien alue, puistot, kasvillisuus, katokset, kyltit, liput ja rakennusten mittakaava.
5. **Valo ja ympäristön yleisilme:** tarkista päivänvalo, taivas, varjot, emissiiviset pinnat ja materiaalien tekstuurisuunta sekä yleis- että lähikuvissa.
6. **Suorituskyky ja laite-QA:** mittaa fyysisellä Android-laitteella pysty- ja vaakasuunta, FPS/kehysajat, muistikuorma ja pidempi ajo. Emulaattori- ja puhelintulokset raportoidaan erillään.
7. **Karttamoduulin hyväksyntä:** tallenna checkpoint ja SHA256, lähde-SHA, CI-tulos, preview-URL sekä käyttäjän hyväksyntä. Vasta tämän jälkeen siirrytään seuraavaan sisältövaiheeseen.

### Ei vielä tässä vaiheessa

- Ei ovien avautumisanimaatioita.
- Ei karusellin pyöritystä.
- Ei autojen, ratikan tai muun liikenteen liikeratoja.
- Ei torilla liikkuvia ihmisiä, velhoa tai muiden hahmojen animaatioita.
- Ei hahmojen törmäys- tai liikkumislogiikan siirtämistä karttamoduuliin.
- Ei uusia rinnakkaisia sovelluksia, kehityshaaroja tai kartan vaihtoehtoisia toteutuksia yksittäisten korjausten vuoksi.
- Ei PR-mergeä, tuotantojulkaisua, tuotantoalias- tai reittimuutoksia ilman käyttäjän erillistä hyväksyntää.

**Hyväksyntäportti:** Senaatintorin karttamoduuli hyväksytään vasta, kun rakennukset ja ympäristö näkyvät oikein, vapaa kamera kulkee esteettä, koko kartta pysyy näkyvissä, materiaalit ja geometria on tarkistettu sekä suorituskyvystä on erillinen laitehavainto. Vasta sen jälkeen aloitetaan kartan elävöittäminen omissa toiminnallisissa moduuleissaan.


### Kartan kattavuus- ja julkisivu-UV-portin tarkennus — 12.12.2026

- [x] Lähdekarttatestissä tarkistetaan nyt jokaisen pystysuuntaisen rakennuskolmion lopullinen UV-data: kaikki koordinaatit ovat äärellisiä ja välillä 0..1, eikä kolmion UV-pinta-ala ole nolla. Samassa läpikäynnissä tarkistetaan edelleen, että jokainen pystypinta saa varsinaisen materiaalitehtaan julkisivutekstuurin.
- [x] Selain-QA vaatii nyt täsmälleen kaikki kartan osat (loadedParts === map.parts), kaikki lohkot (loadedChunkCount === map.chunks) ja jokaiselle ladatulle lohkolle full-tilan. Pelkkä ei-tyhjä renderöinti ei enää riitä hyväksyntään.
- [ ] Näiden kahden uuden portin CI-tulos odottaa valmistumista. Testien lisääminen ei vielä todista niiden läpäisyä.
- [ ] Visuaalinen julkisivuhyväksyntä, oikean puhelimen suorituskyky ja käyttäjän kameratesti pysyvät erillisinä avoimina kohtina.
- Toteutus on testien ja hyväksyntärajojen tarkennus; kartan tuotantogeometriaa, animaatioita, tuotantoreittejä tai tuotantoaliasta ei muutettu.


### Uusien kartta- ja julkisivuporttien tulos — 12.12.2026

- [x] GitHub Actions / Senaatintori world validation run [49026993307](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/49026993307) valmistui SUCCESS commitilla `5179c8cc699a36a20e6c0dba70189db0ee589e77`. Grafiikkamateriaalien testit, karttakirjastotestit, katseluversiobuild ja mobiiliemuloidun Chromiumin savukoe onnistuivat.
- [x] Uusi julkisivu-UV-testi läpäisi: pystypintojen UV-koordinaatit ovat äärellisiä ja normalisoidulla 0..1-alueella, ja jokaisella tarkistetulla pystykolmiolla on nollasta poikkeava UV-pinta-ala. Oikean materiaalitehtaan julkisivutekstuuritarkistus pysyi mukana.
- [x] Selain-QA todensi kaikki 1 782 / 1 782 karttaosaa, kaikki 7 / 7 lohkoa ja täyden tarkkuuden. Renderöity geometria: 75 112 kolmiota ja 406 piirtoerää.
- [ ] Emuloidun WebGL2:n LOW-laadun mittaus oli noin 5–6 FPS; samalla diagnostiikka raportoi 330 materiaalia, 273 tekstuuria ja tekstuurimuistin arvioksi 34 669 184 tavua (~33,1 MiB). Seuraava suorituskykyselvitys kohdistuu materiaaliryhmittelyyn ja tekstuurivälimuistiin ilman osien piilottamista tai kartan yksityiskohtien poistamista. Tämä on ohjelmistoreititetyn Chromium-emulaation tulos, ei fyysisen puhelimen GPU-mittaus; suorituskykyportti pysyy avoinna ja vaatii erillisen Android-laitetestin sekä piirtoerien/materiaalien kuormituksen tarkastelun.
- [ ] CI:n kuvakaappauksissa useat julkisivut näyttävät ikkunatekstuurit, mutta tämä ei vielä ole jokaisen rakennuksen kaikkien sivujen visuaalinen hyväksyntä. Käyttäjän kamera- ja kosketustesti oikealla laitteella puuttuu edelleen.
- Checkpoint-artefakti `16639406042` (`senatintori-preview-artifacts`), ZIP SHA256 `e886d931c8e183021bd668f275d6844138897136e4e90479d1ecce6f5ca97084`; sisäisen preview-paketin SHA256 `7391b2560b7a7330b2b329f264daedc29acc4ffdef72f25e68d1e81369d07919`.
- Tämä oli testaus-/checkpoint-päivitys. Tuotantogeometriaa, animaatioita, tuotantoaliasta tai tuotantoreittejä ei muutettu.


### Rakennusten aukkojen ja ovien inventaario — 12.12.2026

- Lähdekirjaston objektimäärät tarkistettiin suoraan `createSenatintori().objects()`-rajapinnasta: 84 `building`-osaa, 172 `fill-block`-osaa, 3 erillistä `door`-osaa ja 8 erillistä `window`-osaa. Kaikki 3 ovea ja 8 ikkunaa ovat Tuomiokirkon osia.
- Kaupunkirivin 14 päärakennuksen sekä 43 täytekorttelin rungot ovat tällä hetkellä pääosin suljettuja rakennuslaatikoita. Julkisivun ikkunat ja alaosan kaarimuodot piirretään DynamicTexture-kuvaan; ne eivät ole seinän läpi avautuvia geometrisia ikkuna-aukkoja tai erillisiä karmirakenteita. Yleisessä `buildBuilding()`-rakennusfunktiossa ei ole erillisiä ovi-/ikkuna-aukkoja tai ovilehtiä.
- [ ] Tämä on todellinen staattisen geometrian puute suhteessa myöhempään ovien avaamiseen: ennen animaatioita on lisättävä valittujen katutason sisäänkäyntien seinäaukot, karmit ja erilliset paikallaan olevat ovilehdet. Ovien liikettä ei tässä vaiheessa toteuteta.
- [ ] Ikkunoiden osalta päätetään samalla rakennusryhmittäin, mitkä jäävät tekstuuriksi ja mitkä tarvitsevat oikeat karmit/aukot; pelkkää ikkunatekstuuria ei merkitä geometriseksi aukoksi.
- Seuraava karttageometrian tehtävä kohdistuu ensisijaisesti näkyvien päärakennusten katutason sisäänkäynteihin ja julkisivujen rakenteelliseen erotteluun. Täytekortteleita ei muuteta umpimähkäisesti eikä oleteta kaikkien taustarakennusten olevan kuljettavia.


### Ovi- ja ikkunageometrian rajauksen regressiotesti — 12.12.2026

- [x] Lisätty lähdekirjastotesti, joka lukitsee nykyisen inventaarion: kolme erillistä ovea ja kahdeksan ikkunaa ovat kaikki Tuomiokirkon pintaelementtejä. Testi varmistaa myös, että rakennusten runko-osat ovat erillisiä suljettuja building-geometrioita; ovipaneeleita ei saa tulkita seinäaukoiksi.
- [ ] Varsinaista seinäaukkojen geometriaa ei vielä muutettu. Preset on auktoritatiivinen lähde ja `games/astral-world-senatintori01.data.mjs` on siitä generoitu tiedosto, jonka otsake kieltää käsin muokkaamisen. Ennen geometriamuutosta on varmistettava ja ajettava oikea generaattori, jotta preset ja tuotettu XYZ-data pysyvät synkronissa.
- [ ] Uuden regressiotestin CI-ajoa ei ole vielä havaittu; tulos merkitään vasta Actions-ajon valmistuttua.


### Staattisen ovigeometrian toteutusputken tarkistus — 12.12.2026

- [x] Ovi-/ikkunainventaarion regressiotesti lisätty karttakirjaston testiin: kolme ovea ja kahdeksan ikkunaa ovat erillisiä Tuomiokirkon objekteja; testi erottaa ne rakennusten varsinaisista runkogeometrioista.
- [x] Senaatintori Actions push-run `49028143024` valmistui SUCCESS commitilla `d2c3bde057184a6f755aa7588ef2aaa3ddbfc310`; lähdekirjastotesti, grafiikkatestit, katseluversiobuild ja mobiiliemuloitu Chromium-smoke onnistuivat.
- [ ] Varsinaista seinäaukkojen geometriaa ei vielä muutettu. `games/astral-world-senatintori01.data.mjs` ilmoittaa lähteekseen `astral-graphics/SenaatintoriPreset.mjs`, mutta sen generoijaksi on merkitty ulkoinen polku `node ~/workspace/sena-kirjasto-gen/generate.mjs`. Tätä generaattoria tai sen lähdekoodia ei löydy nykyisestä GitHub-repositorion lähdepuusta.
- [ ] Ennen oviaukkojen toteutusta generaattori on tuotava versionhallittuun, toistettavaan build-polkuun tai nykyinen lähde→data-muunnos dokumentoitava ja varmennettava. Tämän jälkeen tehdään seinän aukot, aukon sivu-/yläkarmit, kynnys ja erillinen paikallaan oleva ovilehti lähdepresetissä, generoidaan data ja verrataan ennen/jälkeen osamäärät sekä SHA256.
- [ ] Päärakennusten sisäänkäyntien sijainnit ja aukkojen mitat on vielä tarkistettava lähdeaineistosta/kenttämallista; niitä ei päätellä pelkistä nykyisistä laatikkorungoista.
- [ ] PR #92:n Astral build verification (`49028148289`) oli tiekartan päivityshetkellä vielä käynnissä. Se merkitään hyväksytyksi vasta valmistuttuaan.
- Rajaus säilyy: ei ovien animaatioita, ei hahmojen törmäyslogiikkaa karttamoduuliin, ei tuotantoreitti-/aliasmuutoksia, ei mergeä eikä tuotantojulkaisua.


### Julkisivutekstuurien sisältöinventaario — 12.12.2026

- [x] Tarkistettu tekstuurien todellinen lähde: rakennusten julkisivut eivät ole valokuvapohjaisia tekstuureja, vaan SenaatintoriSurfaceMaterials.mjs-tiedoston drawFacade()-funktiolla Canvas/DynamicTextureen ohjelmallisesti piirrettyjä kuvioita.
- [x] Ikkunaehdokkaat voidaan tunnistaa suoraan generaattorin rakenteesta: toistuva suorakulmainen kehys + tumma/valaistu lasialue + pysty- ja vaakapuitteet. Sijoittelu on synteettinen ruudukko (cols/rows, julkisivun marginaalit ja rivivälit), ei tekstuurista palautettu todellisen rakennuksen ikkuna-aineisto.
- [x] Julkisivun alaosassa piirretään lisäksi toistuvia kaari-/aukkomotiiveja. Niitä ei saa automaattisesti luokitella oviksi: lähdekoodi ei määritä niille ovilehtiä, sisäänkäyntiä eikä kulkuaukkoa.
- [x] Nykyinen drawFacade() ei piirrä rakennusten ovia lainkaan. Siksi ovien sijainteja ei voi luotettavasti tunnistaa nykyisistä julkisivutekstuureista; ovien paikat on määritettävä rakennuskohtaisesta lähdeaineistosta tai erikseen hyväksytystä kenttämittauksesta, eikä niitä saa arvata tekstuurin koristekuvioista.
- [ ] Seuraava toteutusvaihe: tuota drawFacade()-generoinnin samoista parametreista koneellisesti luettava julkisivukartta (ikkunaruudut ja kaarimotiivit erillisinä luokkina, normalisoidut UV-rajat sekä rakennus/sourceId). Käytä sitä ehdokasgeometrian mittaamiseen ja visuaaliseen QA:han; älä käsittele kaarimotiiveja ovina.
- [ ] Oviaukot, karmit ja ovilehdet lisätään vasta, kun rakennuskohtaiset ovipaikat ja aukon mitat on varmennettu sekä lähde→generoitu data -ketju on toistettava.
- [ ] Generoidun karttatiedoston ulkoinen ~/workspace/sena-kirjasto-gen/generate.mjs-riippuvuus on yhä ratkaisematta. Älä muokkaa generoitua dataa käsin äläkä tee lähdegeometriaan muutoksia ennen kuin generaattori ja sen ajotapa ovat versionhallinnassa.
- [x] CI-varmennus aiemmalle nykyiselle kehityslinjalle: Astral build verification run 49028148289 SUCCESS; Senaatintori world validation run 49028148299 SUCCESS. Nämä ajot eivät vielä testaa uutta tekstuurikartoitusta tai ovigeometriaa.

**Rajaus:** tässä vaiheessa ei muutettu karttageometriaa, tekstuureja, renderöintilaatua, näkyvyyttä tai tuotantoa. Ei animaatioita, mergeä eikä julkaisua.

## Julkisivujen ikkuna- ja karmigeometria — renderöintitarkistus (12.12.2026)

**Toteutuslinja:** ikkunakarmit tehdään rakennuskohtaiseksi yhdistetyksi geometriaksi, ja niissä käytetään olemassa olevia jaettuja materiaaleja. Ikkunoita, kartan osia tai yksityiskohtia ei piiloteta eikä vähennetä. Ennen/jälkeen-mittaukset: draw callit, kolmiot, materiaaliryhmät ja FPS samalla testikoneella sekä samalla kartan täydellä näkyvyydellä.

**Lähdekoodista varmennettu:**
- `SenaatintoriBatchAdapter.mjs` yhdistää jo saman materiaalin staattiset osat yhdeksi meshiksi materiaaliryhmittäin ja lohkoittain. Siksi erillinen lähdeosa ei automaattisesti tarkoita erillistä draw callia.
- `SenaatintoriPreset.mjs` sisältää `multi()`- ja `mergeGeometries()`-toiminnot, joilla useita geometriakappaleita voidaan yhdistää yhdeksi lähdeosaksi.
- Nykyisen presetin `buildBuilding()` ja `buildSederholm()` luovat rakennusrungot laatikkogeometrioina. Niissä ei ole julkisivutekstuurin ikkunakoordinaatteja eikä yleistä ikkuna-/karmiluetteloa. Sederholmin kommentti kertoo 9 × 3 ikkunajaosta lähdemallissa, mutta ei yksittäisten aukkojen mittoja tai sijainteja.
- Nykyisessä presetissä julkisivujen värit ovat materiaalivärejä; tekstuurista luettavaa ikkuna-aineistoa ei ole tässä lähdetiedostossa. Generoidun datan otsake viittaa erilliseen generaattoriin (`~/workspace/sena-kirjasto-gen/generate.mjs`), jota ei ole tässä repossa versionhallittuna.

**Päätös ennen geometriamuutosta:**
1. Selvitä ja tuo versionhallittuun, toistettavaan lähdeketjuun se auktoritatiivinen julkisivulähde, josta ikkunoiden todelliset sijainnit ja mitat voidaan johtaa. Älä arvioi koordinaatteja pelkkien rakennuslaatikoiden perusteella.
2. Muodosta lähdetiedoista ikkuna-aukkoluettelo (rakennus, julkisivu, keskipiste, leveys, korkeus, suunta ja lähdeviite).
3. Rakenna karmit yhdistetyksi rakennuskohtaiseksi geometriaksi ja käytä jaettua karmimateriaalia. Vältä ikkuna-kohtaisia materiaaleja.
4. Tee ensin yhden rakennuksen rajattu vertailu ja varmista, ettei se muuta muiden karttaosien näkyvyyttä, kameraa tai törmäyslogiikkaa.
5. Vertaa ennen/jälkeen-mittaukset ja aja täydet kartan regressiotestit. Generoitu data päivitetään vain dokumentoidun generaattorin kautta.

**Tila:** lähdekoodin renderöintibatchaus varmennettu; ikkunoiden aukkojen lähdekoordinaatit ja toistettava generaattoripolku avoinna. Julkisivugeometriaa ei vielä muutettu. Ei animaatioita, LOD-/piilotuskevennystä, tuotantoreittejä, tuotantojulkaisua eikä PR:n yhdistämistä.

## Julkisivutekstuurien ikkuna-koordinaatit — ensimmäinen toteutus (12.12.2026)

**Toteutettu lähdekoodiin:**
- `SenaatintoriSurfaceMaterials.mjs` piirtää julkisivujen ikkunat ohjelmallisesti `FACADE_LAYOUTS`-ruudukosta (14 nimettyä julkisivuasettelua).
- Lisätty `getFacadeWindowRects(part)`, joka palauttaa saman piirtokaavan täsmälliset normalisoidut (0..1) ikkuna-alueet: rivi, sarake, vasen yläkulma, leveys, korkeus ja keskipiste.
- Varsinainen tekstuuripiirto käyttää nyt samaa koordinaattifunktiota. Ikkunoiden koordinaattitieto ja näkyvä tekstuuripiirto eivät siten voi ajautua erillisiksi ruudukoiksi.
- Lisätty regressiotesti kaikille 14 asettelulle: ikkunamäärä = sarakkeet × rivit, yksilölliset ruutuindeksit, positiiviset mitat ja rajat tekstuurin 0..1-alueella. Eteläisen läntisen rakennuksen odotettu määrä on 30 ikkunaa.

**Tärkeät rajaukset:**
- Tämä on nykyisen synteettisen tekstuurigeneraattorin koordinaattien vienti, ei valokuvasta tehty tunnistus eikä rakennuksen todellisten ikkuna-aukkojen mittaus.
- Normalisoitu UV-alue ei vielä kerro seinän maailmanmittaisia aukkomittoja. UV–maailmakoordinaattimuunnos ja julkisivun suunta pitää varmentaa ennen seinägeometrian leikkaamista.
- Tekstuurin alaosan kaarikuvioita ei ole luokiteltu oviksi. Ne voivat olla julkisivun koriste-/aukkoaiheita; ovien paikat vaativat erillisen lähdevarmennuksen.
- Karmien 3D-geometriaa, seinäaukkoja tai ovia ei vielä lisätty. Kartan osia tai yksityiskohtia ei piilotettu eikä vähennetty.

**CI:** push-validointi run #246 commitille `6c852141882642a1b4c13a58916d1a5f9353be18` valmistui onnistuneesti (`success`). Seuraava vaihe on jatkaa UV–maailmakoordinaattien muunnoksen testivarmennusta ennen minkään seinäaukon tai karmigeometrian lisäämistä.


## Julkisivun UV–maailmakoordinaattien tarkistus — 12.12.2026

**Lähdekoodista varmennettu:**
- Rakennusten ja täyteblok­kien pystypintojen UV:t muodostetaan `NativeGeometryAdapter.mjs`:ssä kolmiokohtaisen ulkonormaalin perusteella. Pystypinnan vaakasuunta käyttää katselusuunnan mukaista oikealle-vektoria `[normal.z, 0, -normal.x]`; U-alue lasketaan rakennusosan kaikkien XYZ-pisteiden projektion minimi- ja maksimiarvoista.
- Pystypinnan V-koordinaatti perustuu saman rakennusosan koko pystysuuntaiseen minimi- ja maksimiarvoon. Ikkunaruudukon normalisoidut koordinaatit voidaan siis periaatteessa muuntaa seinän projektioalueelle, mutta muunnoksen tekstuurin pystysuuntainen orientaatio on vielä testattava Babylonin DynamicTexture-asetuksilla.
- `SenaatintoriBatchAdapter.mjs` säilyttää UV:t kolmioiden materiaaliryhmittelyn yhteydessä. Rakennuksen julkisivut ja katto erotellaan materiaalibatcheihin normaalin perusteella.
- `buildBuilding()` ja `buildSederholm()` luovat rungon edelleen suljettuna laatikkona (`b.box(...)`). Tekstuurin ikkunat ovat siten vain pintakuvioita; seinässä ei ole fyysisiä aukkoja.

**Seuraava tekninen työ:**
1. Lisää testi, joka laskee valitun rakennuksen jokaisen pystysivun projektiovektorin, UV-rajojen ja ikkunaruudun maailmanmittaiset rajat suoraan samoilla kaavoilla kuin `NativeGeometryAdapter.mjs`.
2. Varmista erillisellä tekstuuritestillä, että Canvas-pinnan ylä-/alareuna vastaa odotettua maailman Y-suuntaa (DynamicTexture luodaan tällä hetkellä `invertY=false`).
3. Vasta näiden testien jälkeen voidaan arvioida yhdistettyjen karmien paikat. Fyysisten aukkojen tekeminen edellyttää edelleen aukot sisältävää lähdegeometriaa ja toistettavaa generaattoriketjua.

**CI:** Senaatintori world validation run #246 — SUCCESS. Tämä vahvistaa nykyisen muutossarjan testit, ei vielä fyysisiä ikkuna-aukkoja eikä Android-laitteen suorituskykyä.

**Rajaus:** ei muutoksia karttageometriaan, renderöintiin, näkyvyyteen tai tuotantoon. Ei LOD-kevennystä, animaatioita, mergeä eikä julkaisua.


## Julkisivun UV-projektion maailmakoordinaattitesti — 12.12.2026

- [x] Lisätty `NativeGeometryAdapter.test.mjs`-testi, joka tarkistaa pystypintojen UV-projektion neljälle seinäsuunnalle.
- [x] Testi varmistaa, että julkisivun alareuna saa V=0 ja yläreuna V=1 koko rakennusosan pystysuuntaisessa alueessa.
- [x] Testi varmistaa jokaisen neljän seinäsuunnan U-alueen ulottuvan nollasta yhteen.
- [x] Babylonin DynamicTexture-kutsun parametrit tarkistettu: konstruktorin neljäs `false` tarkoittaa mipmapien poisjättöä, mutta `texture.update(false)` asetti Canvas-siirron Y-käännön pois päältä. Koska seinien UV-muunnoksessa V=0 on alhaalla ja V=1 ylhäällä, tekstuuripäivitys vaihdettiin muotoon `texture.update(true)`, jotta Canvasin yläreuna vastaa julkisivun yläreunaa. Materiaalitesti varmistaa nyt tämän parametrin molemmilla seinäsuunnilla. Varsinaisen ruutukaappaus-/pikselivertailun visuaalinen Babylon-varmennus jää silti erilliseksi tarkistukseksi.
- [ ] Maailmanmittoihin muuntaminen on nyt matemaattisesti määritelty UV-projektion tasolla, mutta fyysisiä ikkuna-aukkoja ei lisätä ennen kuin rakennuskohtainen seinäpinta ja aukkojen todellinen sijainti voidaan sitoa samaan auktoritatiiviseen lähdegeometriaan.

**Rajaus:** vain regressiotesti lisätty. Karttageometriaa, renderöintilaatua, näkyvyyttä, törmäyksiä tai tuotantoa ei muutettu.


## Julkisivutekstuurin Y-suunnan korjaus ja selaintarkistus — 12.12.2026

- [x] Korjattu DynamicTexture-päivitys käyttämään `texture.update(true)`, jolloin Canvas-kuvan Y-suunnan kääntö on käytössä ja tekstuurin yläreuna vastaa rakennuksen UV-alueen V=1-yläreunaa.
- [x] Lisätty materiaalitesti, joka varmistaa `invertY=true`-argumentin sekä etu- että sivujulkisivun tekstuuripäivityksessä.
- [x] Korjattu aiempi dokumentointiepätarkkuus: konstruktorin neljäs `false`-argumentti on `generateMipMaps`, ei `invertY`; Y-käännön ohjaus tapahtuu tässä koodissa `texture.update(...)`-kutsussa.
- [x] Commitin `29ea84fa0f2e48491d42059c0ba34282860bbc78` push-CI valmistui SUCCESS: grafiikkatestit, lähdekirjastotestit, viewer build ja mobiiliemuloidun Chromiumin WebGL2/auto-selain-QA sekä checkpoint-artifaktin luonti onnistuivat.
- [ ] Varsinainen pikselitason visuaalinen vertailu rakennuksen ikkunarivien Canvas-ylä-/alareunan ja renderöidyn seinän välillä on vielä tekemättä. Mobiiliemulaattori ei ole fyysisen Android-laitteen testi.

**Rajaus:** tekstuurin orientaatioparametri ja sitä suojaava testi korjattu. Ei fyysisiä ikkuna-aukkoja, karmigeometriaa, animaatioita, LOD-/piilotusmuutoksia, tuotantoreittejä, tuotantojulkaisua eikä PR:n yhdistämistä.



## Vapaa kartan tarkastelukamera — seuraavan version vaatimus (12.12.2026)

**Käyttäjän määrittely, sitova hyväksymiskriteeri:**

- Tarkastelukamera on aidosti vapaa 3D-kamera. Staattinen karttageometria ei saa aiheuttaa törmäyksiä, pysäytyksiä, liukupintoja tai muita kameran kulkua estäviä rajoitteita.
- Kameran paikan siirtoa ei rajata kartan reunoihin, rakennuksiin, maanpintaan tai keinotekoisiin liikealueisiin. Kameran pitää voida kulkea kartan kaikkien osien läpi sekä kartan ulkopuolelle.
- Zoomaukselle ei aseteta sovelluksen määrittelemiä minimi- tai maksimirajoja. Kameraa pitää voida lähentää ja loitontaa ilman kartasta johdettuja rajoja. Mahdolliset renderöijän numeeriset tarkkuus-/leikkaustasorajat eivät saa muuttua käyttäjälle keinotekoisiksi liikerajoiksi.
- Näkymän keskipiste / katselun kohdepiste määritetään oletetun katselusuunnan perusteella: kohdepiste sijaitsee kameran sijainnista eteenpäin katselusuunnan vektorilla, ei automaattisesti kameran kohdalla eikä kartan geometrisessa keskipisteessä. Suunnan muuttuessa kohdepiste päivittyy vastaavasti.
- Kartan tarkastelukameran vapaus ei muuta hahmojen fysiikkaa tai törmäysjärjestelmää. Hahmojen liikkumisen rajat kuuluvat erilliseen järjestelmään.

**Toteutuksen hyväksyntätestit ennen version hyväksymistä:**
1. Kamera kulkee rakennuksen rungon ja kaikkien karttaosien läpi pysähtymättä.
2. Kamera siirtyy kartan ulkopuolelle ja takaisin ilman näkymän tai ohjauksen lukkiutumista.
3. Kamera liikkuu kaikilla kolmella akselilla ilman karttarajoja.
4. Zoomaus toimii molempiin suuntiin ilman sovelluksen asettamaa ala- tai ylärajaa.
5. Näkymän kohdepiste pysyy katselusuunnan edessä ja päivittyy kameran suuntaa käännettäessä.
6. Staattisen kartan täydet yksityiskohdat ja kaikki karttaosat pysyvät ladattuina; kameran vapauttaminen ei saa ottaa käyttöön LOD-/piilotuskevennystä.
7. Hahmojen törmäyskäyttäytyminen pysyy erillisenä eikä sitä muuteta tämän kameratyön yhteydessä.

**Tila:** vaatimus kirjattu tiekarttaan; kameran toteutuskoodia ei ole vielä muutettu eikä hyväksymistestejä ajettu. Ennen muutosta paikannetaan nykyinen kameran ohjaus ja kaikki siihen kytketyt raja-/törmäys-/zoom-ehdot. Muutos tehdään seuraavan version kameramoduuliin, ei kartan geometriaan.

**Rajaus:** ei animaatioita, karttageometrian muutoksia, näkyvyyden keventämistä, tuotantojulkaisua eikä PR:n yhdistämistä.


### Nykyisen kameran lähdekooditarkistus

- astral-graphics/SenaatintoriGraphicsScene.mjs luo tällä hetkellä ArcRotateCamera-kameran. Sen pystykulma on rajattu arvoihin 0.05–1.45 radiaania.
- astral-graphics/main-senatintori-world.mjs ylikirjoittaa säderajat arvoihin 8–520 ja asettaa käynnistyksessä kohteen koordinaatteihin (0, 5, 0) sekä säteen 430. Nämä ovat todelliset aktiivisen maailmankatselun zoomausrajat ja kiinteä aloituskohde.
- Kameran checkCollisions=false on jo asetettu, joten staattisen kartan törmäysjärjestelmä ei pysäytä kameraa. Tämä osa säilytetään.
- scene.collisionsEnabled=true jätetään käyttöön, jotta mahdollinen erillinen hahmojen törmäysjärjestelmä ei katoa kameramuutoksen yhteydessä.
- Nykyinen ArcRotate-rakenne on silti kohteen ympäri kiertävä kamera, ei vapaa kuusiakselinen liikkuminen. Pelkkä säderajojen poisto ei täytä käyttäjän määrittelyä. Seuraavan toteutuksen pitää vaihtaa ohjaus aidoksi vapaaksi kameraksi ja määrittää katselun kohdepiste kameran eteen suuntavektorilla.

**Toteutusta ei vielä muutettu:** tämä tarkistus täsmentää lähtötilan ja estää virheellisen osakorjauksen, jossa poistettaisiin vain zoomausrajat mutta jätettäisiin kamera edelleen kohdekiertoon.


## Senaatintorin vapaan kameran ensimmäinen toteutus — 12.12.2026

**Toteutettu lähdekoodiin:**
- ArcRotateCamera korvattiin UniversalCamera-vapaakameralla.
- Kameran törmäykset ja painovoima ovat pois päältä; scene.collisionsEnabled säilyy erillisiä hahmojen törmäyksiä varten.
- Poistettiin karttaan sidotut säde-/beta-rajat ja kiertokameraan perustuva ohjaus.
- Osoitinohjaus: yhdellä sormella/hiirellä katselusuunnan kääntö, kahdella kosketuksella samanaikainen sivu-/pystyliike ja rajoittamaton suhteellinen lähennys/loitonnus; hiiren oikea painike siirtää kameraa.
- Hiiren rulla liikuttaa kameraa katselusuunnassa; Q/E liikuttavat pystysuunnassa näppäimistöllä.
- Reset palauttaa oletuspaikan ja suuntauksen. Diagnostiikan näkymän kohdepiste lasketaan kameran sijainnista eteenpäin katselusuunnan vektorilla (100 maailmanyksikköä), ei kiinteästä karttapisteestä.
- Kartta-adapteri pitää kaikki kartan osat ja lohkot FULL-tilassa; kameran liike ei piilota eikä pura geometriaa.

**Testit lisätty:** vapaan kameratyypin ja törmäysten poiskytkennän tarkistus, rajojen puuttuminen, oletusasennon palautus, katselusuunnan kohdepiste, osoitin-/kahden kosketuksen/rullaliikkeen testit sekä ohjainten siivous.

**Varmennuksen tila:** lähdekoodi ja testit päivitetty; GitHub Actions -ajot odottavat tulosta. Babylon-renderöinnin visuaalinen ja kosketusohjauksen laitetesti ovat vielä tekemättä. Selainemulointi ei ole fyysisen Android-laitteen testi. Ei tuotantojulkaisua eikä PR:n yhdistämistä.


**Kameran projektiotarkennus:** far clipping -raja asetettiin Babylonin dokumentoidulla arvolla `maxZ = 0`, jolloin kaukotasoa ei käytetä näkyvyyden etäisyysrajana. `minZ = 0.001` jää vain renderöinnin lähileikkaustasoksi; se ei rajoita kameran sijaintia tai liikkumista. Äärettömän kaukotason mahdollinen syvyystarkkuuden heikkeneminen kuuluu visuaaliseen renderöintitarkistukseen, ei kameran liikerajoihin.


### Vapaa kamera: CI- ja selainvarmennus hyväksytty — 12.12.2026

- Koodi/testit: commit `5fdcc3326055ec4e64eb09ac40639b360d7e37ce`.
- Senaatintorin world validation: GitHub Actions run `49031121730` SUCCESS. Grafiikkatestit 101/101, lähdekirjastotestit 26/26, molemmat grafiikkademot ja maailmankatselun build sekä eristetyn preview-kansion staging onnistuivat.
- Selain-QA WebGL2- ja automaattisella backend-reitillä: molemmat PASS. Testi varmisti kameran suunnan kääntymisen, pitkän vapaan liikkeen kartan läpi ja ulkopuolelle sekä paluun; kaikki 1 782/1 782 karttaosaa, 7/7 lohkoa ja 75 112 kolmiota säilyivät ladattuina. Pysty-/vaakanäkymän vaihto ja kameran reset testattiin.
- Koko Astral build verification: run `49031121739` SUCCESS.
- QA:n WebGL2-tulos on Chromiumin mobiiliemulointi SwiftShader-ohjelmistopiirrolla. Tämä ei ole fyysisen Android-laitteen GPU- tai kosketustesti; sellainen on edelleen avoin.
- Vercel-preview on luotu täsmälleen commitille `5fdcc332` (preview, ei production). Buildin valmistuminen tarkistetaan erikseen.

**Tila:** vapaan kameran lähdekoodin, yksikkötestien, buildin ja selainemuloidun liike-/karttanäkyvyystestin hyväksyntä valmis. Fyysinen puhelintesti ja julkisivutekstuurin pikselitason visuaalinen varmennus ovat edelleen avoimia. Ei tuotantojulkaisua eikä PR #92:n yhdistämistä.


### Vercel-preview valmis — 12.12.2026

- Preview deployment `dpl_85VWArXjXixCY3MWRkNvkMDTMJ3N` on READY tilassa commitille `5fdcc3326055ec4e64eb09ac40639b360d7e37ce`.
- Senaatintorin katselureitti `https://astral-fusion2-alfa-gpg12bl8c-randuxnet-4977.vercel.app/seikka-senatintori-world/` palauttaa HTTP 200; päämoduuli latautuu HTTP 200 ja sisältää UniversalCamera-toteutuksen sekä katselusuunnan kohdepisteen laskennan.
- Preview on erillinen, noindex-esikatselu. Tuotantodeployment ja sen osoitteet eivät muuttuneet. PR #92 pysyy avoimena luonnoksena.



## Senaatintorin julkisivujen seuraava tarkistus — 13.12.2026

### Varmennettu lähdekoodista

- Vapaa kamera on hyväksytty aiemmin kirjatuilla CI- ja selainemulaatiotuloksilla. Sitä ei muuteta tässä työvaiheessa.
- Julkisivutekstuurin Canvas-piirto käyttää yhtä ja samaa `getFacadeWindowRects()`-koordinaattilähdettä tekstuurin ikkunoiden piirtämiseen. Dynaaminen tekstuuri kutsuu `texture.update(true)`, eli Babylonille välitetään pystysuunnan kääntö.
- Yksikkötesti varmistaa julkisivun etu- ja sivutekstuurien `invertY === true` -asetuksen ja sen, että tekstuurin piirrossa syntyy odotettu määrä ikkunasolujen suorakulmioita.
- Tämä ei vielä ole pikselitason todiste: nykyinen testi käyttää valekontekstia eikä lue todellisen Canvas- tai GPU-tekstuurin pikseleitä. Oikeaa renderöityä julkisivua ei ole tässä tarkistuksessa visuaalisesti hyväksytty.
- Kartan generoitu data ilmoittaa lähteekseen `astral-graphics/SenaatintoriPreset.mjs` ja generaattoriksi `node ~/workspace/sena-kirjasto-gen/generate.mjs`. Tätä generaattoritiedostoa tai `sena-kirjasto-gen`-hakemistoa ei löydy nykyisen Astral-repositorion kehityshaaran Git-puusta. Generoidun datan otsake viittaa lisäksi erilliseen paikalliseen polkuun, jota puhdas checkout ei voi käyttää.
- `games/astral-world-senatintori01.data.mjs` on generoitu tiedosto. Sitä ei muokata käsin eikä korvaavaa rinnakkaisgeneraattoria luoda ennen kuin alkuperäinen generointisopimus ja kaikki sen riippuvuudet on löydetty.

### Seuraavat työvaiheet

1. Etsi alkuperäinen `sena-kirjasto-gen`-lähde tai sen ylläpidetty Git-repositorio ja selvitä sen lisenssi, riippuvuudet, syötepolut, komentoriviargumentit sekä tulosteen determinismi.
2. Jos alkuperäistä generaattoria ei löydy, pysäytä geometristen oviaukkojen toteutus ja kirjaa puuttuva lähde riippuvuudeksi. Älä rekonstruoi generaattoria arvauksista.
3. Tee erillinen todellisen pikselidatan koe: piirrä tunnettu testikuvio Canvas-tekstuuriksi, lue Canvasin ylä-/alarivin pikselit ennen latausta ja Babylonin tekstuurinäytteen suunta renderöinnin jälkeen. Testin tulee erottaa Canvasin piirtojärjestys, `DynamicTexture.update(invertY)` ja geometrian UV-suunta toisistaan.
4. Kun pikselikoe on deterministinen, tarkista vähintään yksi rakennuksen etu- ja sivuseinä samalla tekstuurilla sekä seinän ylä- ja alareunan tunnistettavilla merkkipikseleillä. Älä käytä käyttäjän pyytämättömiä uusia näyttökuvia.
5. Vasta lähdeketjun toistettavuuden ja UV-suunnan hyväksynnän jälkeen suunnittele varsinaiset ovi- ja ikkuna-aukot alkuperäiseen preset-lähteeseen. Tarkista niiden seinäkohtaiset koordinaatit ennen geometrian generointia.

**Rajaus:** ei kartan piilotusta tai LOD-kevennystä, ei animaatioita, ei kamera-/ohjausmuutoksia, ei tuotantojulkaisua eikä PR #92:n yhdistämistä. PR #92 pysyy luonnoksena.


### Julkisivutestin ja generaattoriviitteen täsmennys — 13.12.2026

**Mistä generaattorista on kyse?**

- Kyse ei ole Babylonin tekstuurigeneraattorista eikä nykyisestä `SenaatintoriPreset.mjs`-tiedostosta.
- Viittaus on kartan lähdeaineiston serialisointityökaluun: `node ~/workspace/sena-kirjasto-gen/generate.mjs`.
- Sen ilmoitettu tehtävä on lukea Astralin `astral-graphics/SenaatintoriPreset.mjs`-presetin määrittelemä Senaatintorin XYZ-geometria ja kirjoittaa siitä deduplikoitu `games/astral-world-senatintori01.data.mjs`-datatiedosto. Dataotsakkeen mukaan tuloksessa on 535 uniikkia geometriaa ja 1 782 osaa.
- Preset on siis kartan geometrisen sisällön lähde; `generate.mjs` on tämän lähteen ja ajonaikaisen datatiedoston välinen muunnos-/generointityökalu. Rendererissä oleva `SenaatintoriSurfaceMaterials.mjs` on eri asia: se luo ajonaikaiset Canvas/DynamicTexture-pintamateriaalit.
- Generaattorin ilmoitettu paikallinen polku on kehittäjän työtilassa `~/workspace/sena-kirjasto-gen/generate.mjs`. Tätä hakemistoa tai tiedostoa ei löydy Astral-repositorion nykyisestä Git-puusta, eikä GitHub-repohaulla löytynyt erillistä julkista `sena-kirjasto-gen`-repositoriota. Siksi puhtaan checkoutin toistettavaa generointia ei ole vielä todistettu.
- Dataotsake ilmoittaa presetin lähdecommitiksi `83fd2d06de6bafaf41bdc216df55e50eef3d08ce` ja presetin blob-SHA1:ksi `aa773f230e71b6b7a2d4838fdd03bd90d48ec206`. Nämä ovat jäljitettävyystietoja, eivät generaattorin lähdekoodi.

**Testirajauksen täsmennys:**

- Aiempi CI:n mobiiliemuloitu selain-QA tarkistaa kameran, kartan osamäärät, lohkot ja renderöidyt kolmiot. Se EI lue julkisivutekstuurin Canvas- tai GPU-pikseleitä.
- Materiaalien yksikkötesti käyttää valekontekstia ja vahvistaa `texture.update(true)`-kutsun, mutta se ei todista GPU:n näytteenoton pystysuuntaa.
- Seuraava toteutus on erillinen selain-QA:n tekstuurikoetin, jossa käytetään tunnistettavia ylä-/alarivin värimerkkejä. Koettimen on raportoitava erikseen Canvasin `getImageData`-tulos ja Babylonin tekstuurin/renderöidyn pinnan näytteenotto. Jos jälkimmäistä ei voida lukea luotettavasti käytössä olevalla renderöintireitillä, tulos merkitään osittaiseksi eikä pikselitason hyväksyntää väitetä.

**Rajaus:** ei generaattorin korvaavaa toteutusta, ei generoituun dataan käsin tehtäviä muutoksia, ei oviaukkojen geometriamuutoksia ennen toistettavan lähdeketjun varmistusta. Ei kamera-, kartanäkyvyys- tai tuotantoreittimuutoksia; PR #92 pysyy luonnoksena.


## Senaatintorin julkisivupikselikokeen valmistelun checkpoint — 13.12.2026

- GitHub Actions -ajo `49077883926` (workflow `Seikka Senaatintori world validation`, run #301) valmistui SUCCESS. Sen ainoa `world`-job ja kaikki 14 varsinaista vaihetta sekä siivousvaiheet valmistuivat SUCCESS-tilassa. Mukana olivat grafiikkamateriaalien testit, lähdekirjastotestit, viewer-build, eristetty preview, Chromium-mobiiliemulaation smoke test sekä checkpoint/SHA256-artifaktin luonti.
- Tämä ajo vahvistaa nykyisen lähdekoodin ja selain-QA:n regressiotestit. Se ei sisällä Canvasin tai Babylonin GPU-tekstuurin pikselinäytteitä, eikä siten sulje julkisivun pystysuuntaisen orientaation visuaalista hyväksyntää.
- Runin checkpoint-artifakti `senatintori-preview-artifacts` syntyi onnistuneesti. Käyttäjän aiempaa pyyntöä noudattaen uusia näyttökuvia ei avattu tässä työvaiheessa.
- Nykyinen materiaalitesti vahvistaa vain valekontekstissa `texture.update(true)`-argumentin. Seuraava toteutus on erillinen deterministinen koetin kolmessa kerroksessa: (1) Canvasin ylä-/alarivin `getImageData`, (2) todellisen Babylon `DynamicTexture` -tekstuurin GPU-luku `update(true)`-päivityksen jälkeen ja (3) teksturoidun seinä-/tasopinnan renderöidyn ylä-/alarivin näyte.
- Koettimen on raportoitava näytteet ja koordinaattisuunnat erillisinä. Jos Babylonin GPU-luku tai renderöidyn pinnan näyte ei ole käytetyssä Chromium/WebGL2-ympäristössä luotettava, kyseinen taso merkitään osittaiseksi; pelkkää lähdekoodin parametria ei tulkita pikselitason hyväksynnäksi.
- Generaattorin `~/workspace/sena-kirjasto-gen/generate.mjs` lähdekoodi on edelleen puuttuva riippuvuus. Sitä ei korvata eikä generoituun karttadataan kosketa. Fyysiset ovi-/ikkuna-aukot pysyvät estettyinä, kunnes alkuperäinen generointiketju on toistettavissa puhtaasta checkoutista.

**Rajaus:** vapaan kameran toteutusta, karttageometriaa, kartan osien näkyvyyttä tai täyden yksityiskohtatason latausta ei muutettu. Ei animaatioita, tuotantoreittejä, tuotantojulkaisua eikä PR #92:n yhdistämistä.

**Seuraava työ:** toteuta ja aja kolmikerroksinen pikselikoetin erillisenä QA-vaiheena. Sen jälkeen jatka alkuperäisen generaattorin lähdeketjun selvitystä. Älä aloita fyysisiä aukkoja ennen molempien porttien hyväksyntää.


## Generaattorin alkuperän tarkennus — 13.12.2026

- Käyttäjän kysymyksen jälkeen tarkistettiin myös aiempien keskustelujen historia. Aiempi assistant-vastaus oli nimenomaisesti, ettei assistant ollut rakentanut tai luonut `sena-kirjasto-gen/generate.mjs`-generaattoria; silloin oli ainoastaan tunnistettu sen nimi, tehtävä ja datatiedostoon kirjoitettu polku. Tätä aiempaa väitettä ei kuitenkaan voida todentaa alkuperäisen työtilan tiedostoilla.
- Nykyisen Astral-haaran koko Git-puu sisältää presetin `astral-graphics/SenaatintoriPreset.mjs`, generoidun datan `games/astral-world-senatintori01.data.mjs` sekä Babylon-rakennus-/julkaisutyökalut, mutta ei `sena-kirjasto-gen/generate.mjs`-tiedostoa eikä `sena-kirjasto-gen`-hakemistoa.
- Generoidun datan otsake viittaa lähdecommit-SHA:han `83fd2d06de6bafaf41bdc216df55e50eef3d08ce`; kyseistä SHA:ta ei löydy tämän Astral-repositorion commit-objekteista (GitHub palauttaa “No commit found”). Tämä voi olla toisen työtilan/repositorion commit, mutta sen alkuperää ei ole vielä vahvistettu.
- GitHubin koodihaulla ei löytynyt generaattorin nimeä tai polkua julkisista indeksoiduista tiedostoista. Tämä ei sulje pois paikallista tai aiemmin käytettyä Work-työtilaa.
- Johtopäätös: emme tällä hetkellä voi rehellisesti väittää, että assistant rakensi generaattorin, emmekä voi myöskään sulkea pois, että se olisi ollut olemassa toisessa työtilassa. Alkuperäinen toteutus ja tekijä jäävät vahvistamatta. Aiempi ilmaisu “generaattoria ei ole” täsmennetään muotoon “generaattorin lähdekoodia ei ole löydetty nykyisestä Astral-haarasta eikä käytettävissä olevasta keskusteluhistoriasta”.
- Seuraava turvallinen askel on etsiä alkuperäistä `sena-kirjasto-gen`-työtilaa ja sen Git-historiaa. Älä luo korvaavaa generaattoria tai muuta generoitua dataa ennen kuin alkuperäisen lähteen palautus on selvitetty.

**CI:** Roadmap-checkpointin commitin `d03755a9a0a64f3eec65fbb1ea19d281caf38083` workflow-ajo `49078720119` valmistui SUCCESS; kaikki 14 varsinaista vaihetta onnistuivat, mukaan lukien selainemulaation smoke test ja SHA256-checkpoint.


## Julkisivupikselikokeen ensimmäinen toteutus — 13.12.2026

- Käyttäjän täsmennyksen mukaan puuttuva `sena-kirjasto-gen/generate.mjs` on Kitin luoma generaattori, mutta se ei ole nykyisessä Astral-työskentelyssä käytössä. Sitä ei käsitellä nykyisen buildin tai kartan ajonaikaisena riippuvuutena, eikä sitä palauteta tai korvata tässä työvaiheessa.
- Lisätty `astral-graphics/SenaatintoriTexturePixelProbe.mjs`: koetin piirtää 8×8 Canvas-kuvaan tunnetut ylä-/alarivin merkit (ylhäällä punainen, alhaalla sininen) ja tarkistaa lähdepikselit `getImageData`-rajapinnalla.
- Sama kuvio siirretään oikeaan Babylon `DynamicTexture` -tekstuuripolkuun ja päivitetään `texture.update(true)`-kutsulla. WebGL2-reitillä koetin lukee tekstuurin GPU-resurssin framebufferin kautta `readPixels`-rajapinnalla ja raportoi erikseen alarivin ja ylärivin värit.
- Koetin on kytketty maailmankatselun diagnostiikkatilaan (`?diagnostics=1`), eikä se suoritu normaalissa käyttäjänäkymässä. Selain-QA vaatii Canvas- ja Babylon GPU -tasojen PASS-tulokset.
- Kolmas taso — teksturoidun seinä-/tasopinnan lopullinen renderöity pikselinäyte — raportoidaan tarkoituksella `not-tested`. Tekstuurin GPU-latauksen onnistuminen ei yksin todista geometrian UV-suuntaa tai lopullista renderöityä tulosta.
- Nykyiset geometria-/UV-yksikkötestit säilyvät erillisenä lähdekooditason todisteena; niitä ei esitetä renderöidyn pinnan pikselitestinä.

**Seuraava työ:** varmista GitHub Actions -ajossa Canvas- ja Babylon GPU -koettimen tulokset. Jos framebuffer-luku ei ole kyseisessä Babylon/WebGL2-ympäristössä vakaa, merkitse GPU-taso osittaiseksi ja selvitä rajapinnan oikea lukutapa ennen hyväksyntää. Sen jälkeen rakenna erillinen render-target-koe, joka piirtää tunnetun tekstuurin Babylonin tasogeometrialle ja lukee renderöidyn pinnan ylä-/alarivin. Älä ota uusia näyttökuvia tämän tarkistuksen vuoksi.

**Rajaus:** ei generaattorin käyttöä tai korvaamista, ei generoituun karttadataan tehtäviä muutoksia, ei ovi-/ikkuna-aukkojen geometriamuutoksia, ei animaatioita, ei kamera-/karttanäkyvyysmuutoksia, ei tuotantojulkaisua eikä PR #92:n yhdistämistä.

### Pikselikoettimen ensimmäinen CI-palaute ja korjaus

- Ensimmäinen selain-QA-ajo `49079873387` suoritti grafiikkatestit, lähdekirjastotestit ja build-vaiheet onnistuneesti, mutta mobiiliemuloitu selain-QA pysähtyi Babylonin GPU-lukuvaiheeseen.
- Virhe ei ollut havaittu värisuunnan kääntyminen, vaan testin käyttämä sisäisen WebGL-tekstuurin kenttä ei vastannut käytössä olevan Babylon-version rakennetta (`_webGLTexture` ei ollut suoraan saatavilla).
- Koetinta korjattiin lukemaan WebGL-resurssi ensin Babylonin laitteistotekstuurikääreen kautta (`_hardwareTexture.underlyingResource`) ja käyttämään vanhempaa kenttää varareittinä.
- Uusi ajo tarvitaan ennen kuin Babylon GPU -tasoa voidaan arvioida. Ensimmäistä ajoa ei merkitä PASS-tulokseksi.
- Renderöidyn seinäpinnan kolmas koetintaso on edelleen toteuttamatta ja pysyy `not-tested`-tilassa.

### Pikselikoettimen suuntamerkki — 13.12.2026

- Käyttäjän ehdotuksesta testikuvion vasempaan yläkulmaan lisättiin selvästi ylöspäin osoittava keltainen kolmio, liikennemerkin tapaan.
- Testikuvio kasvatettiin 8×8:sta 64×64 pikseliin, jotta kolmion kärki ja kanta voidaan lukea erillisinä näytepisteinä.
- Canvas-testi tarkistaa kolmion kärjen ja kannan sekä varmistaa, ettei sama merkki esiinny pystysuunnassa peilikuvana.
- Babylonin GPU-lukutesti tarkistaa samat pisteet WebGL:n alavasemmalta alkavassa koordinaatistossa. Testi epäonnistuu, jos kolmio kääntyy tai siirtyy väärään ylä-/alareunaan.
- Selain-QA:ssa on nyt erilliset väitteet Canvas- ja GPU-kolmion suunnalle. Renderöidyn varsinaisen seinäpinnan kolmas testi on edelleen erillinen eikä sitä merkitä hyväksytyksi tällä muutoksella.
- Muutos ei muuta kartan geometriaa, materiaaleja, kameraa eikä käyttäjänäkymää. Se koskee vain diagnostiikan testikuviota. Ei tuotantojulkaisua eikä PR #92:n yhdistämistä.
- Muutosten commitit: `edc5aa3a` (koetin) ja `0d31808c` (selain-QA).

**Seuraava hyväksyntäportti:** aja selain-QA ja varmista, että yläkulman kolmio pysyy kärki ylöspäin sekä Canvasissa että Babylonin GPU-lukemassa. Sen jälkeen toteuta erillinen render-target-testi varsinaiselle seinäpinnalle.


## Renderöidyn pinnan pikselikoetin — 13.12.2026

- Käyttäjän tarkennus: suuntakolmio oli vain ehdotus suunnan tunnistamisen apuvälineeksi, eikä sitä lisätä pysyvästi karttaan tai käyttäjänäkymään. Se jää ainoastaan diagnostiikan testikuvioon.
- Aiempi CI-ajo `49080755127` suoritti grafiikkatestit, lähdekirjastotestit, buildit, mobiiliemuloidun selain-QA:n ja SHA256-checkpointin onnistuneesti; kaikki varsinaiset 14 vaihetta olivat SUCCESS. Ajon jälkisiivous oli vielä käynnissä tarkistushetkellä.
- Seuraava vaihe toteutettiin erillisenä Babylon `RenderTargetTexture` -kokeena: sama tunnettu testitekstuuri asetetaan tilapäiselle tasogeometrialle, geometria renderöidään pois ruudulta ja renderöidyn tulosteen pikselit luetaan WebGL-framebufferista.
- Renderöity testi tarkistaa ylä-/alarivin värit sekä testikuvion suuntamerkin. Se ei lisää tai muuta Senaatintorin pysyvää geometriaa eikä materiaaleja; testitaso, materiaali ja render-target poistetaan kokeen jälkeen.
- Selain-QA vaatii nyt erikseen Canvas-, Babylon DynamicTexture GPU- ja renderöidyn pinnan PASS-tulokset. Kolmatta tasoa ei hyväksytä pelkän tekstuurin latauslukeman perusteella.

**Tila:** render-target-koe on toteutettu, mutta sen uusi CI-ajo on vielä vahvistamatta. PASS-tilaa ei kirjata ennen kuin uusi selain-QA on valmistunut. Jos testi epäonnistuu, korjataan ensin kameran, tasogeometrian UV-koordinaattien tai render-target-lukemisen todellinen syy.

**Rajaus:** ei pysyvää suuntamerkkiä karttaan, ei karttageometrian tai käyttäjänäkymän muutoksia, ei generaattorin palauttamista, ei animaatioita, ei tuotantojulkaisua eikä PR #92:n yhdistämistä.


## Senaatintorin lähdeketjun itsenäistäminen — 13.12.2026

Käyttäjän arkkitehtuuriperiaate: Astralin ei pidä riippua ulkoisista generaattoreista tai palveluista, joita ei ylläpidetä jatkuvasti osana projektia. Erityisesti vanha Kitin `sena-kirjasto-gen/generate.mjs` ei ole nykyisen työskentelyn käytössä eikä sitä saa tuoda takaisin buildin, runtime-koodin tai julkaisun riippuvuudeksi.

- `games/astral-world-senatintori01.mjs` käyttää nyt suoraan versionhallittua `astral-graphics/SenaatintoriPreset.mjs)-lähdettä ja rakentaa runtime-osat siitä prosessin sisällä.
- Ulkoisen generaattorin tuottamaa kompaktia `games/astral-world-senatintori01.data.mjs)-tiedostoa ei enää tuoda runtimeen. Se on merkitty historialliseksi vertailu-/palautussnapshotiksi; build ja runtime eivät tarvitse sitä.
- Geometrian kaksi desimaalia säilytetään aiemman karttabaselineen yhteensopivuuden vuoksi. Maaston erikoisosa tunnistetaan eksplisiittisesti terrain-lajiksi.
- Vanha generaattoripolku on poistettu aktiivisista käyttöohjeista. Nykyinen build käyttää repossa olevaa lähdekoodia ja projektin lukittuja npm-riippuvuuksia.
- Tämä ei vielä muuta kartan osia, yksityiskohtatasoa, kameraa eikä tuotantojulkaisua.

**Validointi:** ensimmäinen suora presetistä rakennettu versio paljasti seitsemän regressiotestien eroa: geometrialaskurin vanha merkitys, maaston puuttuva lajimerkintä, pyöristämättömät koordinaatit sekä negatiivinen nollakoordinaatti. Ne korjattiin lähdeadapterissa; testien seuraava CI-ajo on tarkistettava ennen kuin itsenäistäminen merkitään hyväksytyksi.

**Jatkoperiaate:** uusi ulkoinen generaattori tai käyttörajan takana oleva palvelu ei saa olla välttämätön kartan muokkaukseen, testaukseen, buildiin tai palautukseen. Jos joskus tarvitaan erillinen generointivaihe, sen toteutus ja testit kuuluvat samaan Astral-repositorioon.


### Senaatintorin renderöidyn pinnan QA — jatkokorjaus 13.12.2026

- CI-ajo `49081741719` valmistui epäonnistuneena selain-QA-vaiheessa. Grafiikka-adapterien ja materiaalien testit, Senaatintorin lähdekirjastotestit sekä molemmat buildit läpäisivät.
- Selain-QA:n tarkka tulos: `renderedSurface.status = partial`, syy `Render-target, camera, or WebGL readback is unavailable.`. Babylon DynamicTexture -GPU-vaiheen tarkistus läpäisi ennen tätä.
- Juurisyy löytyi Astralin BabylonRuntime-rajapinnasta: se ei vienyt `RenderTargetTexture`-luokkaa testin käyttämään Babylon-nimiavaruuteen. Testi käsitteli puuttuvaa luokkaa yleisenä renderöinnin saatavuuspuutteena.
- Korjaus commitissa `8a6f17c9fb9e143eb94dd35c51a5ec442ba697cb`: lisätty Babylonin `renderTargetTexture.js`-luokan tuonti ja vienti keskitetystä runtime-rajapinnasta.
- Testivarmennus commitissa `05358e0b2ca9581d29ab2a12f3d6129e9627f1d6`: BabylonRuntime-testit tarkistavat nyt myös `RenderTargetTexture`-luokan sekä plane-geometrian luontirajapinnan.
- Uusi CI-ajo on tarkistettava ennen kuin renderöidyn pinnan UV/rasterointisuunta merkitään hyväksytyksi. Jos render-target-vaihe tämän jälkeen epäonnistuu, seuraava virhe on jo varsinainen renderöinti-/pikselilukuongelma eikä puuttuva runtime-vienti.
- Diagnostiikan ylöspäin osoittava kolmio on vain pikselikoettimen testikuviossa; sitä ei lisätä Senaatintorin kartan geometriaan tai pysyväksi liikennemerkiksi.
- Ulkoisen generaattorin poistamista runtime-ketjusta ei muuteta tämän korjauksen yhteydessä. PR #92 pysyy luonnoksena, eikä tuotantoreittejä, aliaksia tai julkaisuja muuteta.


### P6 — Senaatintorin sulava renderöinti täydellä geometriatarkkuudella — tavoite 13.12.2026

Tämä on seuraava suuri toteutusvaihe sen jälkeen, kun tekstuurin renderöidyn pinnan pikselitesti on luotettavasti hyväksytty.

**Ei-neuvoteltavat ehdot**
- Kaikki 1 782 karttaosaa ja 7/7 karttalohkoa pysyvät ladattuina ja täydellä geometria-/tekstuuritarkkuudella; ei etäisyyteen perustuvaa piilotusta, LOD-kevennystä tai näkymättömiin siirtämistä suorituskyvyn nimissä.
- Vapaa UniversalCamera pysyy esteettömänä: ei törmäysrajoja, karttarajoja eikä zoomausrajoja.
- Kartan staattinen renderöintikerros ja tulevat liikkuvat hahmot/ajoneuvot pysyvät erillisinä. Tässä vaiheessa ei lisätä animaatioita eikä dynaamisen maailman toimintoja.
- Vertailut tehdään samoilla scene-, kamera-, viewport-, backend- ja materiaaliasetuksilla. Chromium-emulaatio raportoidaan erillään fyysisen Android-laitteen tuloksista.

**Mittaus ennen optimointia**
- Kerää vakaa renderöinnin FPS/frame time -perustaso, draw call -määrä, aktiiviset meshit, materiaalit ja tekstuurit sekä käynnistys-/ensimmäisen ruudun aika.
- Mittaa erikseen kameran paikallaanolo, vapaa liike, lähietäisyys rakennusjulkisivuihin ja koko kartan laaja näkymä.
- Tallenna nykyisen 1 782 osan / 7 lohkon / 75 112 kolmion vertailuarvot ja ympäristö; älä sekoita CI:n SwiftShader-tulosta fyysisen GPU:n suorituskykyyn.

**Optimointijärjestys**
1. Poista CPU-puolen turha työ renderöintisilmukasta ja varmista, ettei staattista geometriaa, world-matriiseja tai materiaaleja rakenneta/päivitetä uudelleen kameran liikkuessa.
2. Tarkista materiaalien/tekstuurien määrä, käyttö ja jakaminen ilman ulkoisia generaattoreita tai käyttörajoitteisia verkkopalveluja.
3. Optimoi staattisten mesh-erien muodostus ja GPU-resurssien elinkaari; säilytä alkuperäinen lähdegeometria ja osien tunnisteet.
4. Arvioi varjot, valaistus ja tekstuurien suodatus mitatuilla kokeilla; visuaalista sisältöä ei poisteta eikä tarkkuutta heikennetä huomaamatta.
5. Aja jokaisen muutoksen jälkeen sama suorituskyky- ja visuaalinen regressiopaketti sekä lähdekoodin SHA256-tarkistus.

**Hyväksyntä**: raportoitu ennen/jälkeen mittaus samoissa olosuhteissa, parempi vakaa frame time ilman geometria-/tekstuurikarsintaa, kaikki karttaosat ja lohkot edelleen ladattuina, vapaa kamera ennallaan, selain-QA PASS. Galaxy A16:n fyysinen hyväksyntä kirjataan erikseen eikä sitä korvata emulaatiolla.


### Renderöidyn pinnan pikselikoetin — eristetty testikamera 13.12.2026

- CI-ajo `49082033122` osoitti, että testitason näytealue sisälsi koko alueelta kohtauksen sumuvärin; kolmion kärki oli punainen ja kanta keltainen. Tämä osoitti, ettei testitaso ollut luotettavasti näytealueella. Tulosta ei tulkita kartan julkisivutekstuurin kääntymisvirheeksi.
- Korjasin koettimen käyttämään omaa ortografista UniversalCameraa ja keskitettyä testitasoa sen sijaan, että se sijoitetaan live-kameran eteen. Testi poistaa sumun vain mittauksen ajaksi ja palauttaa aktiivisen kameran sekä sumuasetukset aina siivouksessa. Näytteet otetaan rasteroidun tason sisäpuolelta, ei reunoilta.
- Muutos: `0e77ff8a197f954611db87cec5a4b512de4c838d`; sumun eristys: `9401367d0671c76e34b3b067dad8e486e12f7353`.
- Uusi world-QA `49082295440` on käynnissä; grafiikkatestit, lähdekirjastotestit ja buildit ovat läpäisseet, Chromium-asennus on kesken. Astral-build `49082295525` on myös käynnissä.
- Renderöidyn pinnan suuntatesti on edelleen avoin, kunnes selain-QA ja SHA256-tarkistuspiste valmistuvat.

**Sulavuusvaiheen nykyinen lähtötilanne:** staattiset osat yhdistetään jo materiaaliryhmittäin; diagnostiikassa on 1 782 osaa, 7 lohkoa, 75 112 kolmiota ja 406 renderöintierää. Kamera ei muuta lohkojen näkyvyyttä. Seuraava toteutus on mitata vakaa frame time / FPS samoilla näkymillä ja kirjata erikseen draw callit, aktiiviset meshit, materiaalit, tekstuurit ja käynnistysaika. Suorituskykyoptimointia ei vielä tehdä arvaamalla eikä kartan sisältöä, geometriaa tai tarkkuutta vähentämällä.


### Pikselikoetin hyväksytty ja ruutuajan mittaus täsmennetty — 13.12.2026

- World-QA `49082295440`: SUCCESS. Canvas-, Babylon DynamicTexture GPU upload- ja lopullisen RenderTargetTexture-pinnan näytteet kaikki PASS; punainen yläosa, sininen alaosa ja keltainen ylöspäin osoittava kulmamerkki säilyivät kaikissa vaiheissa.
- Mobiiliemulaattorin WebGL2- ja automaattisen backendin QA PASS: 1 782/1 782 osaa, 7/7 lohkoa, 75 112 kolmiota ja 406 piirtoerää pysyivät ladattuina pitkän kameramatkan, paluun sekä pysty-/vaakanäkymän vaihdon aikana. Ei selainvirheitä eikä epäonnistuneita verkkopyyntöjä.
- Astral-build `49082295525`: SUCCESS. World-ajon checkpoint-arkisto ja SHA256 luotiin ja ladattiin CI-artifaktiksi. Artifaktin SHA256: `f6ee508b342a19f9e7b50c2b29cec42d128607e30cef80287d498a8ac7db5613`.
- Emulaattori ilmoitti ajoittain 4–6 FPS, mutta aiempi QA otti vain hetkellisen Babylon FPS-arvon. Se ei ole riittävä vertailukelpoinen mittari eikä emulaattorin FPS ole fyysisen Android-laitteen tulos.
- Mittauksen luotettavuuden parantamiseksi grafiikkaydin välittää nyt myös rajaamattoman seinäkelloajan ruutuvälin `frameIntervalMs`; simulaatiolle annettava `deltaSeconds` pysyy edelleen enintään 100 ms:ssa. Senaatintorin QA kerää 15 ruudun lämmittelyn jälkeen 60–180 ruutuvälin otoksen ja raportoi keskiarvon, mediaanin, p95:n, minimin ja maksimin. Näin pitkät ruutuajat eivät katoa simulaatiodeltan rajaukseen.
- Muutokset: `5a97e0fa79bfd037130f7ab3cbd8222d7510bfd3`, `8a8c5260c0d78679eb0c9b599f98eb6a6a4e86c1`, `3bad25497575095139d7868be9ad3dd988d665a2`, `cb17eb890af044f1bcfeee76295c4277d2dbe630`.
- Uusi QA mittaa vähintään 60 lämmittelyn jälkeistä ruutuväliä ennen tuloksen kirjaamista. Seuraava päätös optimoinnista tehdään tämän mittauksen ja erillisten CPU/GPU-vertailujen perusteella; geometriaa, tekstuureja tai näkyvyyttä ei vähennetä.

**Laitehyväksyntä:** Chromium/SwiftShader-emulaatio PASS. Fyysinen Android/Galaxy A16 -testi avoin. Tuotantoon ei julkaistu.


## P6 — Senaatintorin suorituskyvyn pullonkaulamittaus — 13.12.2026

- Aiempi frame-time-mittaus valmistui: World CI `49082591080` ja Astral build CI `49082577692` molemmat SUCCESS.
- Chromiumin SwiftShader-WebGL2-emuloinnissa 60 ruudun otokset:
  - WebGL2: keskiarvo 180,1 ms, mediaani 178,5 ms, p95 336,6 ms.
  - Automaattinen backend (joka valitsi WebGL2:n): keskiarvo 166,7 ms, mediaani 179,7 ms, p95 195,1 ms.
  - Näitä ei saa tulkita oikean puhelimen suorituskyvyksi: CI käyttää SwiftShader-ohjelmistopiirtoa.
- Täysi kartta pysyi molemmissa testeissä: 1 782 osaa, 7/7 täyden tarkkuuden lohkoa, 75 112 kolmiota ja 406 renderöintierää. Materiaalidiagnostiikka: 330 materiaalia, 273 tekstuuria, arvioitu tekstuurimuisti 34 669 184 tavua.
- Havainto: frame-aika on edelleen selvästi liian pitkä emulointiin, mutta mittaus ei yksin kerro, johtuuko kuorma aktiivisten meshien arvioinnista, renderöinnin CPU-vaiheesta vai GPU:sta. Siksi geometriaa, tekstuureja tai piirtoeriä ei vielä vähennetä.
- Uusi erittely lisätty:
  - Babylon SceneInstrumentation mittaa aktiivisten meshien arvioinnin CPU-ajan ja scene-renderöinnin CPU-ajan.
  - Ruutunäytteeseen tallennetaan lisäksi aktiivisten meshien määrä ja moottorin draw-call-laskuri silloin, kun Babylon-versio tarjoaa sen.
  - Raportissa erotetaan selvästi CPU-puolen renderöintiaika GPU-ajasta; GPU-ajastusta ei väitetä mitatuksi.
  - Instrumentointi poistetaan resurssien purussa.
- Muutokset: `BabylonRuntime.mjs`, `BabylonRuntime.test.mjs`, `main-senatintori-world.mjs`. Uusi CI-varmennus käynnissä tämän muutoksen jälkeen.
- Seuraava päätös tehdään eriteltyjen mittausten perusteella. Kaikki 1 782 osaa ja 7 lohkoa pidetään näkyvyys-/tarkkuusoptimoinnista riippumatta asennettuina; vapaan kameran rajoituksia ei lisätä.
- Fyysinen Android/Galaxy A16 -testi on edelleen tekemättä. PR #92 pysyy luonnoksena; tuotantoa, reittejä tai aliaksia ei muuteta.


### Mittaus-QA:n korjaus — 13.12.2026

- Ensimmäinen eritellyn suorituskykymittauksen selain-QA pysähtyi tarkistukseen, joka luki vanhan litteän kenttärakenteen (`p95Ms/medianMs`), vaikka uusi mittaus palauttaa jakaumat kentän `frameIntervalMs.p95/median` alla.
- Kyse ei ollut renderöinnin tai kartan käynnistymisvirheestä: pixel probe läpäisi ja viewerin diagnostiikka käynnistyi; QA:n prosenttipisteassertio käytti väärää polkua.
- Korjattu selain-QA lukemaan uuden mittausrakenteen sisäiset p95- ja mediaaniarvot. Ei muutoksia karttageometriaan, tekstuureihin tai kameran liikkeeseen.
- Korjauscommit: `09278a96116b7872b600499fb5ca569e478a0ee5`. Uusi World QA ja build-varmennus tarvitaan ennen kuin mittausta käytetään optimointipäätökseen.


## P6 — Mittauskierros 13.12.2026: CPU/GPU-erottelu ja seuraava optimointikohde

**Lähdehaara:** `feature/seikka-facade-geometry-fix01`  
**Testattu lähde:** `e87685a49cb4fabaf2c74d193728a567d841bb19` (PR #92, luonnos)

### Varmennetut tulokset
- GitHub Actions: kartan selain-QA run `49083220477` SUCCESS; Astralin build run `49083220512` SUCCESS; rinnakkainen kartta-QA run `49083216691` SUCCESS.
- Chromiumin mobiiliemulaattorin WebGL2-ajossa kaikki 1 782 osaa, 7/7 aluetta ja 75 112 kolmiota pysyivät ladattuina koko kameramatkan ajan. Paluu lähtöalueelle palautti saman määrän osia. Pysty- ja vaakasuuntaisen näkymän vaihto läpäisi QA:n.
- Kamera: UniversalCamera, törmäykset ja painovoima pois, `maxZ=0`; vapaan kameran rajauksettomuus säilyi.
- Renderöijän mittaus, 60 näytettä/ajo: ensimmäisessä ajossa ruutuvälin keskiarvo 184,14 ms ja p95 215,8 ms; rinnakkaisessa ajossa keskiarvo 160,26 ms ja p95 179 ms. Tämä vastaa noin 5–6 FPS:ää kyseisessä CI-ympäristössä.
- CPU-mittaus: aktiivisten meshien arviointi keskimäärin 0,87–0,91 ms; Babylonin scene render -CPU-aika 3,15–4,11 ms. Nämä eivät selitä 160–184 ms ruutuväliä.
- Keskimääräinen aktiivisten meshien ja draw callien määrä oli 144. Koko kartan erädiagnostiikka raportoi 406 renderöintierää.
- Materiaalidiagnostiikka: 330 materiaalia, 273 tekstuuria, arvioitu tekstuurimuisti 34 669 184 tavua (noin 33 MiB).
- Tekstuurin suuntautumisen pikselitesti läpäisi canvas-, DynamicTexture- ja renderöidyn pinnan tarkistukset.

### Tulkinta ja rajaus
- Mittaus tehtiin Chromiumin SwiftShader-/ohjelmistopohjaisessa WebGL2-ympäristössä. Se ei ole fyysisen puhelimen GPU-mittaus eikä kelpaa Galaxy A16:n suorituskyvyn arvioksi.
- Havaittu pullonkaula ei näytä olevan mitattu CPU-puolen aktiivisten meshien arviointi tai scene render -vaihe. Siksi CPU-renderöintisilmukan optimointia ei tehdä sokkona.
- Nykyinen matalan laatutason materiaaliprofiili puolittaa tekstuurien mitat (`qualityScale=0.5`) ja jättää osan valoista pois. Tämä on visuaalisen tarkkuuden kompromissi, ei hyväksytty ratkaisu lopulliseen täyden yksityiskohtatason karttaan. Sitä ei saa käyttää perusteena väittää tekstuuritason olevan lopullisesti hyväksytty.
- 406 erää ja 144 aktiivista draw callia eivät yksin todista ongelmaa; seuraavassa mittausvaiheessa selvitetään materiaalien/tekstuurien sitoutuminen ja todellinen GPU-aika, jos laite/selain tukee luotettavaa mittausta.

### Seuraava työjärjestys
1. Säilytä tämä mittauspiste ja sen SHA256-palautuspaketti.
2. Lisää diagnostiikka, joka raportoi tekstuurien todelliset mitat, materiaalien jaettavuuden sekä eräkohtaiset vertex-/index-määrät ilman visuaalisia muutoksia.
3. Selvitä WebGL timer-query -tuen saatavuus; älä nimeä CPU-aikaa GPU-ajaksi äläkä käytä ohjelmistomittauksen FPS-lukua laitearviona.
4. Vertaa materiaalien/tekstuurien jakamista ja renderöintierien muodostusta samalla testikameralla. Muuta toteutusta vasta, kun mitattava kustannus ja visuaalinen vastaavuus voidaan todentaa.
5. Täyden tarkkuuden tekstuuriprofiilin hyväksyntä ja fyysisen Android-laitteen mittaus ovat omat porttinsa. Ei LOD:ia, etäisyyteen perustuvaa piilotusta tai geometrian vähentämistä.
6. PR #92 pysyy luonnoksena; ei mergeä, tuotantojulkaisua, alias- tai reittimuutoksia.

**Tila:** QA PASS; suorituskykyoptimointia ei vielä hyväksytä. Seuraava vaihe on tekstuuri-/materiaalidiagnostiikka ja GPU-mittauskyvyn tarkistus.


### P6 — Materiaali- ja tekstuuridiagnostiikka (13.12.2026)

- Lisätty materiaalitehtaan diagnostiikka: materiaalipyyntöjen määrä, välimuistiosumien määrä ja osuus, uniikkien materiaalien määrä sekä jokaisen luodun tekstuurin todelliset leveys-/korkeusmitat, arvioitu RGBA-muisti, alpha-tila ja UV-toistokertoimet.
- Maailmankatselun diagnostiikka ilmoittaa Babylonin GPU timer-query -kyvykkyyden saatavuuden. Tämä on vain tuen tunnistus; GPU-aikaa ei väitetä mitatuksi eikä mittauskyselyitä vielä käynnistetä.
- Lisätty testi, joka varmistaa materiaalin uudelleenkäytön sekä tekstuurin mitat ja muistiarvion LOW-profiilissa.
- Muutos on mittausinstrumentointia: ei muuta geometriaa, materiaaleja, tekstuurien piirtämistä, valaistusta, laatuprofiilia, kameraa eikä kartan näkyvyyttä.
- CI-varmennus tarvitaan ennen kuin diagnostiikan tuloksia käytetään optimointipäätökseen.
- Lisätty Babylon `EngineInstrumentation` -GPU-ruutuajan mittaus vain `?diagnostics=1`-tilaan. Mittaus käyttää `captureGPUFrameTime`-laskuria; tulos muunnetaan nanosekunneista millisekunneiksi. Jos selaimen timer-query-laajennus puuttuu, GPU-aikaa ei raportoida eikä nollaa tulkita tulokseksi.
- Mittausinstrumentointi ei muuta laatuprofiilia, kartan geometriaa, tekstuureja, varjostusta tai kameran vapautta. Mittaus on asynkroninen ja voi itsessään lisätä pienen mittauskuorman.
- Seuraava hyväksyntäportti: aja mobiiliemulaation WebGL2-QA diagnostiikkatilassa, tarkista timer-query-tuen tila ja varmista, että mittauskenttä on joko kelvollinen positiivinen arvo tai selvästi `null`.


## P6 — Senaatintorin generaattorin geometriakustannusten lähtömittaus — 13.12.2026

**Tarkistettu lähde:** `astral-graphics/SenaatintoriPreset.mjs` (preset on nykyinen versionhallittu kartan lähde; vanhaa ulkoista `sena-kirjasto-gen`-generaattoria ei palautettu eikä käytetty).  
**Mittaus:** `astral-graphics/SenaatintoriGeometryProfile.test.mjs`, World CI run `49084923820`.

### Varmennetut määrät
- 1 782 lähdeosaa, 42 670 pistettä, 42 735 pintaa, 75 112 kolmiota ja 53 726 särmää.
- Osien sisällä ei löytynyt toistuvia pistekoordinaatteja, nollapinta-alaisia kolmioita eikä identtisiä kolmiokolmikoita. Tämä ei vielä testaa eri lähdeosien välisiä geometrialeikkauksia tai piiloon jääviä pintoja.
- Suurimmat geometriaryhmät:
  - puistopuut: 261 osaa / 20 706 kolmiota (87 puuta; jokaisessa runko ja kaksi latvuspalloa),
  - staattiset ihmishahmot: 228 osaa / 10 488 kolmiota (57 hahmoa, neljä osaa/hahmo),
  - maasto: yksi osa / 9 424 kolmiota.
- Kolme suurinta ryhmää muodostavat noin 54 % kaikista lähdekolmioista. Yksittäisistä osista maastoruudukko on suurin: 4 851 pistettä ja 9 424 kolmiota.
- Maaston kaikki 4 851 pistettä ovat samalla korkeudella y=0. Lähdekoodi tuottaa 77×63 tasaisen ruudukon 1 metrin askelvälillä; nykyisessä osassa ei ole korkeuseroja. Maastolle kuitenkin annetaan renderöinnissä ruohotekstuuri (`terrain`-materiaalimääritys), joten neljän kulmapisteen korvausta ei voi hyväksyä pelkän tasomaisuuden perusteella: UV-projektion ja tekstuurikuvion täsmällinen vastaavuus on ensin tarkistettava. Muutosta ei ole vielä tehty.
- Puistopuiden suuri osuus syntyy tarkoituksellisista latvuksista: 87 puuta, jokaisessa kaksi pallomaista latvusta. Niiden polygonimäärää ei pienennetä ilman erillistä siluetin ja lähikuvan visuaalista vastaavuustestiä.
- 57 ihmishahmoa ovat tällä hetkellä staattista karttageometriaa. Tiekartan periaatteen mukaan tulevat liikkuvat hahmot kuuluvat erilliseen toiminnalliseen moduuliin; nykyisiä hahmoja ei tässä mittausvaiheessa poistettu tai siirretty.

### Seuraavat tutkimukset
1. Selvitä maaston 77×63 ruudukon kaikki käyttökohteet ja sopimusrajat. Jos ruudukkoa ei käytetä muuhun kuin tasaiseen pintaan, tee erillinen kokeilu neljän kulmapisteen tasolla. Säilytä torin ja maapohjan rajat, korkeus, materiaalin väri, törmäysrajat ja kartan lähdetunniste.
2. Vertaa ennen/jälkeen-pinnan pinta-alaa, ulkorajoja, normaaleja, materiaalin pikselitulosta ja lähde-/renderöintikolmioita. Hyväksy vain visuaalisesti identtinen tasainen pinta; älä muuta kartan korkeuksia tai yksityiskohtia.
3. Tutki puiden latvusten ja staattisten hahmojen geometrian jakamista sekä lähdeosien luontikustannusta. Älä alenna segmenttimääriä tai poista osia tässä vaiheessa.
4. Lisää erillinen eri lähdeosien välisten päällekkäisten/peittyvien pintojen tarkistus; nykyinen profiili havaitsee toistot vain saman lähdeosan sisällä.
5. Pidä lähdegeometria, kartan osat ja 7/7 täyden tarkkuuden lohkoa mukana. Ei LOD:ia, etäisyyspiilotusta, cullingia eikä yksityiskohtien vähentämistä.

### CI ja rajaus
- Astral build verification run `49084923803`: SUCCESS.
- Senaatintorin World validation run `49084923820`: SUCCESS; grafiikkatestit, preset-testit, mobiiliemuloidun Chromiumin selain-QA ja SHA256-tarkistuspiste onnistuivat.
- Selain-QA vahvisti 1 782/1 782 osaa, 7/7 lohkoa, 75 112 kolmiota ja 406 piirtoerää. Tämä on Chromium-emulaation tulos, ei fyysisen Android-laitteen mittaus.
- GPU timer-query -instrumentoinnin rekisteröinti läpäisi käynnistystestin. QA tarkistaa tuen ja mittauksen kelvollisuuden, mutta sen tarkka saatavuus-/aikatulos ei tallentunut edellisen ajon tulostettuun yhteenvetoon. Lisäsin seuraavaan QA-tulosteeseen `gpuTimerQuery`-kentän, jotta tulos näkyy eksplisiittisesti.
- PR #92 pysyy luonnoksena. Ei mergeä, tuotantojulkaisua, tuotantoreitti-/aliasmuutoksia eikä fyysisen laitteen hyväksyntäväitettä.



## P6 — Puuston geometriainventaario ja GPU-ajastimen ensimmäinen tulos — 13.12.2026

**Tarkistettu lähde:** `astral-graphics/SenaatintoriPreset.mjs`, oletusasetukset (`treeLights: "spheres"`). Tämä on lähdekoodin rakenteellinen inventaario, ei puiden visuaalisen laadun hyväksyntä.

### Puutyypit lähdekoodissa

- **Torin joulukuusi:** 1 runko + 9 erillistä kartiomaista oksakerrosta + latvatähti + oletuksena 20 erillistä valopalloa = 31 lähdeosaa. Kartiot ovat 20 segmentin geometriaa. Joulukuusi on siis yksityiskohtaisempi kuin tavalliset puut.
- **Esplanadin puisto:** 87 puuta, jokaisessa 1 runko + 2 erikokoista pallomaista latvusta = 261 lähdeosaa. Latvusten säteet ovat 4,2 m ja 2,8 m; ne ovat tarkoituksella suuret, jotta puurivit erottuvat etäältä.
- **Kadun lehtipuut:** 16 puuta, jokaisessa 1 runko + 1 pallomainen latvus = 32 lähdeosaa.
- Oletusasetuksen puuinventaario on siten 104 puuta ja 324 puiden lähdeosaa. Joulukuusen valot voidaan konfiguroida myös eri tavalla, joten 324 osaa koskee oletusasetusta.

### Johtopäätös puustosta

- Kaikki puut eivät ole joulukuusen kaltaisia. Joulukuusi on oma monikerroksinen erikoismallinsa; 87 puistopuuta ovat runko + kaksi palloa ja 16 katupuuta runko + yksi pallo.
- Nykyinen profiili osoittaa puistopuiden geometriaryhmän suureksi (261 osaa / 20 706 kolmiota), mutta ei osoita niiden olevan yksilöllisiä puulajeja tai oksarakenteita. Niitä ei saa markkinoida realistisina lehtipuina ilman visuaalista tarkistusta.
- Seuraava turvallinen tutkimus on tutkia latvusten geometrian jakamista ja materiaalin/instansoinnin mahdollisuuksia ilman latvusten koon, siluetin, segmenttimäärän tai puiden lukumäärän vähentämistä. Ensin tarvitaan lähikuva- ja siluettivastaavuuden vertailu sekä draw-call/GPU-mittaus. Ei LOD:ia eikä etäisyyspiilotusta.

### GPU-ajastimen tulos

- World CI run `49085802486`, Chromiumin mobiiliemulaation WebGL2-QA: `gpuTimerQuery.available=true`, `measurementEnabled=true`.
- Babylon EngineInstrumentation raportoi `frameTimeMs.lastSecondAverage=164.57 ms` ja koko näytteen `average=116.83 ms`. Mittaus on asynkroninen; viimeisen sekunnin arvo ja koko näytteen keskiarvo ovat eri ikkunoita, eikä niitä pidä yhdistää yhdeksi luvuksi.
- Samassa QA-tulosteessa renderöijän tila oli noin 7 FPS ja materiaaliprofiili LOW (`qualityScale=0.5`). GPU-ajastin toimii tässä Chromium/SwiftShader-emulaatioympäristössä, mutta tulos ei ole fyysisen Android-laitteen GPU-mittaus eikä Galaxy A16 -suorituskykyarvio.
- CPU-puolen scene render -mittaus oli noin 2,58 ms keskimäärin, ja sen diagnostiikka toteaa oikein, ettei kyse ole GPU-ajasta. GPU-mittaus tukee nyt sitä, että emulaation pitkä ruutuaika ei selity pelkällä mitatulla CPU-renderöintiajalla.
- QA PASS: kaikki 1 782 osaa, 7/7 lohkoa ja 75 112 kolmiota säilyivät kameramatkan aikana; 406 piirtoerää. Tämä on selainemulaation tulos.

### Seuraava työ

1. Säilytä nykyinen puuston määrä ja geometrinen siluetti. Selvitä ensin, voidaanko saman puutyypin geometriaa tai materiaaleja jakaa/instansoida turvallisesti ilman yksityiskohtien vähentämistä.
2. Mittaa puuston renderöintikustannus erikseen ja vertaa samaa kamerareittiä ennen/jälkeen.
3. Tutki edelleen GPU-aikaa sekä tekstuurien ja materiaalien sitoutumista; älä palauta LOW-profiilia lopulliseksi laaduksi.
4. Fyysinen Android/Galaxy A16 -testi on yhä avoin. PR #92 pysyy luonnoksena; ei mergeä eikä tuotantojulkaisua.



## P6 — Tekstuurien aiheuttaman GPU-kuorman erittely — 13.12.2026

**Lähdehaara:** `feature/seikka-facade-geometry-fix01`, PR #92 (luonnos).  
**QA-ajot:** World run `49085799328` ja `49085802486`, molemmat SUCCESS; Chromium-emuloitu WebGL2.

### Uudet mitatut havainnot

- Molemmissa ajoissa kartta säilyi täytenä: 1 782 osaa, 7/7 lohkoa, 75 112 kolmiota ja 406 renderöintierää.
- Materiaalitehdas loi 330 materiaalia ja 273 tekstuuria. Arvioitu RGBA-tekstuurimuisti oli 34 669 184 tavua (noin 33,1 MiB) LOW-profiilissa.
- Näistä **254 tekstuuria on yksittäisiä julkisivutekstuureja**. Niiden mitat olivat LOW-profiilissa 256×128 ja arvioitu yhteismuisti 33 292 288 tavua (noin 31,8 MiB), eli noin 96 % kaikesta tekstuurimuistista.
- Julkisivutekstuurin avain sisältää lähdeosan yksilöllisen tunnisteen (`facade-${part.kind}-${id}-...`). Siksi jokaiselle julkisivun lähdeosalle syntyy oma DynamicTexture, vaikka useissa pinnoissa on sama perusrakenne. Jokainen kuva piirretään erikseen canvas-kontekstissa ja päivitetään GPU:lle.
- LOW-profiili jo puolittaa tekstuurien mitat. Täyden profiilin arvioitu tekstuurimuisti voi kasvaa huomattavasti; sitä ei ole tässä ajossa mitattu eikä pidä esittää laitetuloksena.
- GPU timer-query toimi molemmissa ajoissa. Koko mittausjakson GPU-ruutuajan keskiarvot olivat 114,72 ms ja 116,83 ms; viimeisen sekunnin keskiarvot 153,12 ms ja 164,57 ms. Ruutuvälien keskiarvot olivat vastaavasti 127,01 ms ja 143,96 ms. CPU:n scene render -ajat pysyivät millisekuntien tasolla.
- Molemmat ajot käyttivät Chromiumin WebGL2-mobiiliemulaatiota ja LOW-laatuprofiilia. Nämä eivät ole fyysisen Android-laitteen tuloksia.

### Tulkinta

- Käyttäjän havainto siitä, että hidastuminen alkoi tekstuurien käyttöönoton jälkeen, on nyt teknisesti uskottava ja saa tukea mittauksesta: GPU-aika on pitkä, CPU-renderöinti lyhyt ja tekstuurimuistista noin 96 % liittyy yksilöllisiin julkisivutekstuureihin.
- Tämä ei vielä todista, että kaikki GPU-aika johtuisi julkisivuista. GPU-ajastin mittaa koko ruudun GPU-työtä, ei yksittäistä tekstuuriryhmää. Myös shaderit, kaksipuolinen renderöinti, täyttöaste ja muu materiaalikuorma voivat vaikuttaa.
- Nykyinen tekstuurien määrä voi aiheuttaa suuren tekstuurien sitomis-/tilanhallintakustannuksen, mutta 33 MiB:n arvioitu muistimäärä yksin ei selitä 7–8 FPS:ää. Tarvitaan erillinen kontrolloitu A/B-mittaus.

### Seuraava turvallinen tutkimusjärjestys

1. Tee diagnostinen tekstuurikartoitus: julkisivutekstuurien määrä, identtiset pikselisisällöt, käyttömäärät, bind-/vaihtomäärät sekä materiaalien todellinen sidonta renderöintierissä.
2. Selvitä, voidaanko julkisivutekstuurit pakata atlas-/texture-array-ratkaisuun niin, että jokaisen nykyisen julkisivun pikselisisältö, UV-alue, reunojen näytteistys, ikkunat ja valaistut ikkunat säilyvät identtisinä. Ei vielä toteutusmuutosta.
3. Rakenna kontrolloitu A/B-koe samalla kameralla ja samalla laatuprofiililla: nykyinen 254 tekstuurin toteutus vastaan kokeellinen yhdistetty tekstuuriratkaisu. Vertaa GPU-aikaa, ruutuväliä, texture bind -määrää ja renderöidyn pinnan pikselitulosta.
4. Älä pienennä tekstuurien resoluutiota, poista julkisivutekstuureja, muuta geometriaa, käytä LOD:ia tai piilota yksityiskohtia optimointikeinona.
5. Älä hyväksy lopullista optimointia ennen täyden laadun ja fyysisen Android-laitteen erillisiä testejä.

**Tila:** kaksi World QA -ajoa PASS; tekstuurit ovat nyt ensisijainen tutkittava GPU-kuorman lähde. Ei vielä optimointimuutosta, mergeä eikä tuotantojulkaisua.



## P6 — Täyterakennusten yhteisen julkisivutekstuurin ensimmäinen optimointi — 13.12.2026

**Toteutuscommit:** `4e1b3906e66d63e711d352a8d516c6add3f35786`  
**Tila:** lähdekoodimuutos tehty tutkimushaaraan; CI- ja selain-QA-varmennus odottaa.

### Lähdekoodista varmennettu rakenne

- `buildFillBlocks` luo 37 täyterakennuksen runkoa. Kaikilla runko-osilla on sama `fill-block`-tyyppi ja `city:fill:<numero>:body`-tunnisteen muoto.
- `facadeLayout` antaa niille saman oletusjulkisivuasettelun: `#cdbfa5`, 12 ikkunasaraketta, 3 riviä ja 0,25 valaistujen ikkunoiden osuus.
- Nykyinen tekstuuriavain sisälsi rakennuskohtaisen sourceId:n. Näin samaa asettelua varten luotiin 37 erillistä DynamicTexturea.
- Aiempi piirtokoodi käytti sourceId:tä satunnaissiementenä, joten tekstuurien pintakohina ja valaistujen ikkunoiden satunnaisjako vaihtelivat rakennuksittain. Uusi jaettu tekstuuri käyttää vakaata asettelupohjaista siementä; täyterakennusten rungot saavat yhden yhtenäisen, toistettavan julkisivukuvan.

### Toteutettu rajattu muutos

- Vain `:body`-päätteiset `fill-block`-rungot käyttävät yhteistä avainta.
- Räystäiden, savupiippujen, porttirakennusten ja muiden julkisivujen nykyiset lähdekohtaiset tekstuuriavaimet ja siemenet säilyvät ennallaan.
- Geometria, UV:t, tekstuurin mitat, ikkunaruutujen määrä, materiaalin laatuprofiili, valaistus, kamera ja kartan näkyvyys eivät muuttuneet.
- Aiemman 37 rungon erillisen tekstuurin sijaan syntyy yksi yhteinen tekstuuri: odotettu vähennys 36 DynamicTexturea. LOW-profiilissa tämä vastaa arviolta 4 718 592 tavua eli 4,5 MiB vähemmän tekstuurimuistia. Tämä on lähdekoodiin perustuva laskennallinen odote, ei vielä QA:ssa mitattu tulos.
- Jos aiemman QA-ajon 254 julkisivutekstuurin lähtöluku toistuu samassa testissä, odotettu julkisivutekstuurien määrä on 218 ja kokonaistekstuurien määrä 237. CI-mittaus vahvistaa todellisen määrän.

### Hyväksyntäportti

1. World QA:n on osoitettava, että tekstuurien määrä vähenee odotetusti ja kaikki 1 782 osaa, 7/7 lohkoa sekä 75 112 kolmiota säilyvät.
2. Varmista, ettei tekstuurin jakaminen muuta täyterakennusten UV-asettelua tai riko julkisivun suuntausta.
3. Vertaa GPU-ruutuaikaa ja ruutuväliä samalla emulaattorilla, samalla kameralla ja samalla LOW-profiililla ennen/jälkeen. Yksi ajo ei riitä lopulliseen suorituskykyväitteeseen.
4. Jos ulkonäön toistuvuus ei ole hyväksyttävä, palauta lähdekohtainen seed; geometriaa tai yksityiskohtia ei vähennetä.
5. Fyysinen Android-testi on erillinen hyväksyntäportti. PR #92 pysyy luonnoksena; ei mergeä eikä tuotantojulkaisua.

## P6 — Senaatintorin täyden tarkkuuden optimoinnin jatko — 13.12.2026

**Tutkimushaara:** `feature/seikka-facade-geometry-fix01`  
**PR:** #92 (luonnos, ei yhdistetty eikä julkaistu)  
**Viimeisin selain-QA:** run `49108556277`, PASS  
**Viimeisin build-QA:** run `49108556333`, PASS  
**Lähdekoodin tarkistuspiste:** `b53f4f437c4d814586ac16e1b59d2f02969c8f09`

### Toteutetut optimoinnit

- Julkisivujen ja arkkitehtonisten yksityiskohtien tekstuurit ja materiaalit jaettiin lähteen värin ja käyttötarkoituksen mukaan. Vain rakennusten rungot käyttävät julkisivutekstuureja; räystäät, savupiiput, portit ja jalustat käyttävät värinsä säilyttäviä kivipintoja.
- Kaikki tasopintaiset osat tiivistetään lähdeosakohtaisesti: sama sijainti + normaali + UV käyttää samaa kärkeä. Terävät reunat ja UV-saumat säilyvät erillisinä. Lähdegeometriaa, kolmioita tai tekstuurien resoluutiota ei vähennetä.
- Staattisen kaupungin varjokartta piirretään kerran (`REFRESHRATE_RENDER_ONCE = 0`). Tulevien liikkuvien hahmojen varjot on toteutettava erillisellä dynaamisella polulla.
- Kaupunki ei käytä lohikäärmemoduulin FPS-ohjainta eikä automaattista laatuprofiilin tai renderöintiresoluution laskua. Täysi laatuprofiili on oletus.
- Staattisen maailman kameraa ei pollata renderöintisilmukassa. Kameran liike ei lataa, piilota, vapauta tai rakenna lohkoja uudelleen.
- Per-erä-, materiaali- ja käynnistysdiagnostiikka on opt-in; tavallinen ajotila ei rakenna diagnostisia erätaulukoita tai materiaaliraportteja joka 20. ruudulla.
- Staattiset PBR-/Standard-materiaalit ja taivasdome jäädytetään luomisen jälkeen. Viimeisin QA vahvisti `105 / 105` materiaalin olevan jäädytettyjä.
- CI:n Senaatintori-haara validoidaan PR-tapahtumasta, ei erikseen sekä push- että PR-tapahtumasta. Tämä poistaa saman SwiftShader-testin kaksoisajon ja vähentää emulaattorikuorman aiheuttamaa mittausvaihtelua.

### Viimeisimmän hyväksytyn ajon tulokset

- Kaikki `1 782 / 1 782` osaa, `7 / 7` lohkoa ja `75 112` kolmiota säilyivät.
- `53 009` renderöintikärkeä, `192` piirtoerää.
- `46` tekstuuria, `105` materiaalia, tekstuurimuistin arvio `42 473 088` tavua (noin `40,5 MiB`).
- Varjokartan päivitystila `0` (kertapiirto); laatuprofiili `high`; emulaation laitteistoskaala `1`.
- Käynnistys: katseluvalmis `418 ms`, ensimmäinen renderöity ruutu `1 022 ms`.
- Ruutuvälin keskiarvo `294,1 ms`, mediaani `328 ms`, P95 `655,7 ms`; GPU-ajastimen keskiarvo `276,9 ms`.
- Vertailuajossa `49093434464` ruutuvälin keskiarvo oli `330,7 ms` ja GPU-ajastimen keskiarvo `312,4 ms`. Yksittäinen vertailu viittaa noin 11 % parannukseen, mutta SwiftShaderin ajojen vaihtelu on suurta; tätä ei vielä käsitellä vakaana suorituskykylupauksena.
- Selain-QA käytti mobiilinäkymää `393 × 852`, DPR 1 -emulaatiota ja WebGL2:ta. DPR 1 pitää SwiftShaderin ohjelmistopohjaisen pikselikuorman hallittavana; se ei vastaa fyysisen puhelimen pikselitiheyttä.

### Seuraavat hyväksyntäportit

1. Toista sama täyden laadun selain-QA useamman kerran ilman päällekkäisiä SwiftShader-ajoja ja vertaa mediaania sekä P95-arvoa.
2. Selvitä jäljellä oleva GPU-kuorma varjostuksen näytteistyksen, materiaalien ja tekstuurien A/B-mittauksilla. Älä pienennä tekstuurien resoluutiota, poista geometriaa, käytä LOD:ia, etäisyyspiilotusta tai kamerarajoja.
3. Tarkista käynnistysajan ja geometriapuskurien muistin kehitys toistettavissa ajoissa.
4. Fyysinen Android-laite (Samsung Galaxy A16) ja sen oikea selain, pikselitiheys, FPS, lämpö ja 5–10 minuutin ajo ovat edelleen erillinen hyväksyntäportti. Emuloitua Chromium-testiä ei saa merkitä fyysiseksi laitetestiksi.
5. PR #92 pysyy luonnoksena. Ei mergeä, tuotantoreittien muutosta eikä julkaisua ilman erillistä hyväksyntää.

### Materiaalien jäädytyksen mittausvaraus

Materiaalien jäädytyksen sisältävät selain-QA-ajot läpäisivät kaikki testit, mukaan lukien `105 / 105` jäädytettyä materiaalia. Viimeisin ajo `49108248116`: ruutuvälin keskiarvo `296,4 ms`, mediaani `333,1 ms`, P95 `662 ms`, GPU-keskiarvo `298,7 ms`, renderöintiaika `2,05 ms`; käynnistys: katseluvalmis `461 ms`, ensimmäinen ruutu `1 091 ms`.
 
Seitsemän peräkkäistä, päällekkäisistä SwiftShader-selainajoista vapaata DPR 1 -ajoa (kaksi aiempaa rinnakkaista ajoa jätetty pois) antavat mediaaneiksi: ruutuväli `296,4 ms`, GPU `278,2 ms` ja piirtokutsut `107,1`. Havaittu vaihteluväli oli ruutuvälissä `279,8–524,6 ms` ja GPU-ajassa `266,0–526,4 ms`. Vertailuajo `49093434464`: ruutuväli `330,7 ms`, GPU `312,4 ms`, piirtokutsut `294,3`. Mediaaneissa parannus on noin `10,4 %` ruutuvälissä, `10,9 %` GPU-ajassa ja `63,6 %` piirtokutsuissa. Suuri ajojen välinen vaihtelu estää FPS-lupauksen; fyysisen GPU:n mittaus tarvitaan.

Viimeisimmän ajon QA-artifaktin SHA-256: `b58247c1097f53ae6b100eab8c1022faae72cd1d3ed9cadcf7b1daae5d6bd500` (artifact ID `16673747517`). Täysi maailma, 105 jäädytettyä materiaalia, kertapiirto-varjokartta, käynnistysmittarit ja per-erä-indeksitarkistukset läpäisivät.
