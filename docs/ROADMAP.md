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


## 14. Taikuri 3.0 — avoauto ja Senaatintorin ajettava pelialue (26.12.2026)

**Tila: ensimmäinen integraatioversio toteutettu; GitHub CI 385/385 PASS. Uusin Vercel Preview odottaa build-jonossa; selain- ja Android-QA kesken.** Tämä työ kuuluu yksinomaan Taikuri 3.0:n Senaatintorin karttapohjan pelinäkymään (/senatintori-karttapohja/karttapohja.html?hahmo=taikuri-3-0). Sitä ei toteuteta Seikka-/lohikäärmekenttään eikä kristallikentän vanhaan näkymään.

### Tavoite
- Lisää Senaatintorin maailmaan yksi ajettava avoauto (3D-malli, ei pelkkä merkki tai käyttöliittymäkuvake).
- Taikuri voi kävellä auton luo, nousta kuljettajan paikalle ja poistua autosta.
- Autolla voi ajaa nopeasti Senaatintorin ympäristössä ja suunnistaa nykyiselle Senaatintorin kristallille.
- Ajon aikana NPC-ihmisten kosketus ei vähennä taikurin elämiä eikä pysäytä autoa. Rakennusten, kioskien ja muiden kiinteiden ympäristöesteiden törmäykset säilyvät.
- Autosta poistuttaessa normaali taikurin liikkuminen, NPC-kosketus ja elämäsäännöt palautuvat.
- Kamera seuraa autoa ajon aikana. Ohjauksen on toimittava yhdellä sormella mobiilissa sekä näppäimistöllä.

### Toteutusjärjestys
1. Tarkista nykyiset ajoneuvomallit/-logiikat, Senaatintorin este- ja törmäysaineisto, kävelyohjaus, kamera sekä pelin NPC-/elämälogiikka. Älä tee rinnakkaista tai vanhaan kenttään kytkeytyvää toteutusta.
2. [TEHTY] Lisätty avoauton oma geometria Babylonin perusmesheistä (runko, konepelti, tuulilasi, istuimet, neljä pyörää). Ei ulkoista mallia tai ulkoista mallinnuspalvelua.
3. [TEHTY KOODISSA] Ajofysiikan moduuli on kytketty stepWizardin jatkuvaan pelisilmukkaan. Sisään-/ulosnousu, kiihtyvyys, ohjaus, nopeusraja, peruutus ja kiinteiden esteiden törmäystarkistus on lisätty. Jarrutus toimii Space-näppäimellä ja erillisellä kosketusnäytön JARRU-painikkeella; jarru ohittaa kaasun ja pysäyttää auton.
4. [TEHTY KOODISSA] Ajotilassa `ignorePeople: true` ohittaa vain NPC-kosketusrangaistuksen; aktiivinen keräys säilyy ja avoautolla voi kerätä kristalleja. Ulos noustessa normaali NPC-kosketussääntö palautuu. Pelilogiikan integraatiotesti läpäisee.
5. [OSITTAIN TEHTY] Kamera seuraa autoa; sisään-/ulosnousupainike, olemassa oleva yhden sormen joystick, kosketusjarru ja nopeusnäyttö on kytketty. Kristallin voi kerätä ajamalla sen luo. Automaattinen reitti-/opastustoiminto kristallille on vielä tekemättä.
6. [TEHTY] Ajofysiikan testit 8/8 PASS; lisätestit kattavat kioskin kaltaisen kiinteän esteen ja kaasun ohittavan jarrun. Pelilogiikan testi varmistaa, että autossa NPC-kosketus ohitetaan mutta kristalli kerätään. Lähdekooditesti varmistaa ajofysiikan live-loopin, kosketusjarrun ja kuljettajan istumapaikan. GitHub Actions run 51974796772: 385/385 PASS.
7. [KESKEN] Uusin Preview-deployment `dpl_7WDc6aXB6Roxs2ZWGyHR8ajYre72`, SHA `6b10a9cb016a948ed37e76c529197268a8a4178e`, URL https://astral-fusion2-alfa-ejkqu07v4-randuxnet-4977.vercel.app — tila QUEUED. Selain- ja Android-testit eivät ole vielä tehtyjä. Kirjaa niiden tulokset ennen PR:n muuttamista valmiiksi.

### Hyväksymiskriteerit
- Auto näkyy oikeassa Senaatintori-maailmassa ja taikuri istuu sen kuljettajan paikalla.
- Yhden sormen ohjaus on käyttökelpoinen; kamera seuraa autoa ja auton voi pysäyttää sekä siitä poistua.
- Auto ei läpäise kiinteitä ympäristöesteitä; NPC-ihmiset eivät vahingoita taikuria ajon aikana.
- Jalankulkutilassa aiemmat NPC- ja elämäsäännöt toimivat muuttumattomina.
- Kristallille pääsee ajamalla; testit eivät koske Seikka-/lohikäärmekenttää.
- Preview on testattu; tuotantoon yhdistäminen/julkaisu vaatii erillisen hyväksynnän.

**Rajaus:** ei moninpeliautoilua, liikennesimulaatiota, uusia NPC-ajoneuvoja eikä lohikäärmekentän muutoksia tässä ensimmäisessä versiossa.


### 14.1 Lisätty hyväksymistesti: Taikurin todellinen 3D-liike ja kameraseuranta (26.12.2026)

Käyttäjän havainto: 2D-apuikkunan nuoli näyttää liikkuvan, mutta 3D-näkymässä Taikuria ei näy vastaavassa kohdassa eikä kamera näytä seuraavan häntä. Tätä ei saa kuitata pelkäksi käyttöliittymä-/nuoliongelmaksi.

**Pakollinen tarkistus ennen PR:n hyväksyntää:**
- [ ] Liikuta Taikuria WASD-/nuolinäppäimillä ja yhden sormen joystickillä; varmista, että 2D-nuolen koordinaatit, wiz.x/z ja 3D-hahmon juuren maailman koordinaatit (wizardRenderer.root.absolutePosition) vastaavat toisiaan.
- [ ] Varmista, että 3D-meshit ovat käytössä ja näkyvät kamerassa (ei vain että mesh-oliot ovat olemassa).
- [ ] Kun seuranta on päällä, kameran kohde seuraa 3D-juurta jokaisella pelisilmukan askeleella; vapaan kameran tila testataan erikseen.
- [ ] Testaa sekä 3D pääikkunana että 3D apuikkunassa / 2D pääikkunan kanssa. Varmista, ettei canvasin siirto tai tallennettu näkymäasetus jätä 3D:tä pois käytöstä tai väärään paikkaan.
- [ ] Kirjaa selaintestissä ennen/jälkeen-arvot: looginen sijainti, 3D-juuren absoluuttinen sijainti, rootEnabled, kameran kohde, follow ja swapped. Ota kuvakaappaus liikkeen aikana.
- [ ] Tarkista lopuksi myös autosta poistumisen jälkeen, että Taikurin kävely ja kameraseuranta toimivat normaalisti.

Lähdekoodissa 2D-kartan nuoli käyttää wiz.x/z-arvoja, kun taas 3D-hahmo siirretään erikseen Babylon-juuren kautta. Siksi pelkkä 2D-nuolen liike tai lähdekoodin olemassaolotesti ei ole hyväksyntä: selaimessa on osoitettava, että 3D-juuri todella liikkuu ja näkyy. Nykyisen Previewn ollessa QUEUED tätä testiä ei ole vielä suoritettu.


### 14.2 Korjaus: 3D-renderöinnin oletuspolku (26.12.2026)

- [TEHTY KOODISSA] Selaintestissä oletus-WebGPU tuotti tyhjän harmaan canvasin, vaikka moottori raportoi 216 näkyvää erää. Taikuri ei näkynyt eikä W-liike päivittynyt.
- [SELAIMESSA VARMENNETTU] Sama Preview URL parametrilla `backend=webgl2` piirsi Senaatintorin 3D-maailman ja Taikurin; W muutti sijainnin (11, 7) → (11, 8). Näin ollen liikelogiikka toimii WebGL2-polulla.
- [TEHTY KOODISSA] WebGL2 on nyt oletus. WebGPU käynnistyy vain erikseen pyydettäessä `?backend=webgpu`; tämä rajaa kokeellisen polun pois tavallisesta pelikäynnistyksestä.
- [LISÄTTY TESTI] Lähdekoodiregressio varmistaa, ettei backend-parametrin puuttuminen valitse WebGPU:ta.
- [KESKEN] Uusi commit pitää ajaa GitHub Actionsissa ja Vercel Previewssa; sen jälkeen testataan oletus-URL ilman backend-parametria, 3D-hahmon näkyvyys, kävely ja kameraseuranta uudelleen. WebGL2:n 1–2 FPS TinyFish-ympäristössä ei ole vielä luotettava suorituskykymittaus eikä sitä tulkita puhelimen tulokseksi.
