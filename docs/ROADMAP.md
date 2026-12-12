# Astral / Fusion 2 — GitHub-tiekartta

Päivitetty: 12.12.2026 (Astral Graphics Engine G0/G1 ja Chase-koe)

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
- Astral Graphics Enginen tavoitemoottori on Babylon.js: WebGPU ensisijainen ja WebGL2-varareitti. Yhteinen Astral-rajapinta palvelee kaikkia Astralin 3D-moduuleja; moduulien omat käyttöliittymät ja toimintalogiikat säilyvät. Vanhoja renderöijöitä käytetään rinnakkain siirtymäajan, eikä niitä poisteta ennen moduulikohtaista hyväksyntää.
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


## 14. Astral Graphics Engine — yhteinen 3D-moottori ja Chase-koe (12.12.2026)

### Lukittu päätös
- Grafiikkamoottori: Babylon.js.
- Kattavuus: koko Astralin 3D-moduulien yhteinen grafiikka-arkkitehtuuri.
- Ensisijainen backend: WebGPU; varareitti: WebGL2. Backend valitaan ennen scenen ja GPU-resurssien luontia. Käynnissä olevaa sceneä ei vaihdeta lennossa.
- Ensimmäinen toteutus- ja koeympäristö: Chase.
- Vanha renderöinti säilyy toimivana rinnakkaisreittinä siirtymäajan. Ei kerralla tehtävää korvausta.
- Tarot ja tavalliset 2D-näkymät pysyvät HTML/CSS-/2D-toteutuksina; ne eivät siirry 3D:hen tämän työn vuoksi.
- Reaktorin laskenta ja deterministiset mallit pysyvät erillään renderöijästä.
- Ei tuotantojulkaisua, mergeä, tuotantoalias- tai reittimuutoksia ilman erillistä hyväksyntää.

### G0 — lähtötila
- Alkuperäinen G0-haara/checkpoint: `experiments/astral-graphics-engine-g0-g1`, lähtö-SHA `4b5662723de6e9d5510de2ee97673cc12d75d5fe`.
- Jatkohaara: `experiments/astral-graphics-engine-g0-g1b`, luotu ajantasaisesta mainista `e15443f5b2ad57ea09b2f8b24d3f105f42885daa`. Alkuperäinen G0-checkpoint säilytetään muuttumattomana.
- Vanha Chase-prototyyppi `experiments/astral-chase-3d01` on erillinen kokeiluhaara; sen pelilogiikkaa voidaan hyödyntää, mutta sen omaa WebGL-renderöijää ei nimetä eikä käsitellä Babylon-moottorina.
- G0:n palautuspiste on haaran lähtöcommit. Mainiin tai tuotantoon ei ole tehty muutoksia.

### G1 — toteutuksen nykytila
- Babylon.js riippuvuus on lukittu haaraan (tällä hetkellä `@babylonjs/core 9.39.0`).
- `astral-graphics/BabylonRuntime.mjs` keskittää Babylon-luokkien importit.
- `astral-graphics/EngineFactory.mjs` yrittää WebGPUa ensin ja luo WebGL2-varareitille uuden engine-instanssin. WebGL1 hylätään.
- `astral-graphics/ChaseGraphicsScene.mjs` sisältää ensimmäisen valaistus-, materiaali- ja tekstuurikokeen.
- `experiments/astral-graphics-chase01/index.html` on erillinen koesivu. Sen bundle rakennetaan paikallisesti esbuildillä; demo ei hae runtime-kirjastoja CDN:stä.
- Koesivu sisältää proseduraalisesti luodun tekstuurin, valaistun mesh-testikappaleen, kiertokameran, kosketuszoomauksen ja backend-diagnostiikan. WebGL2-varareitin voi pakottaa erilliseen testiin parametrilla `?backend=webgl2`.
- Tämä on tekninen pystyleikkaus, ei vielä valmis Chase-peliin integroitu grafiikkamoottori eikä selaimessa hyväksytty tulos.

### G1:n jäljellä olevat hyväksymisportit
1. CI:n puhdas riippuvuuksien asennus, Babylon-importtien tarkistus, bundlaus ja yksikkötestit PASS.
2. Bundle-tiedostojen ulkoiset runtime-importit = 0; tarvittavat shader-/WASM-resurssit ovat paikallisia ja offline-testattuja.
3. Oikeassa selaimessa todellinen WebGPU-polku PASS.
4. Pakotettu WebGL2-varareitti PASS ja diagnostiikka kertoo todellisen backendin.
5. WebGPU-alustuksen virhetilanteessa engine vapautetaan ja WebGL2 rakennetaan uutena instanssina.
6. Renderöity scene näyttää valaistuksen, tekstuurin ja kameran; ei pelkkää staattista HTML-/canvas-kuorta.
7. Pitkä käyttö, taustalta palaaminen, resize, resurssien vapautus ja muistinkäyttö tarkistetaan.
8. Fyysinen puhelintesti raportoidaan erikseen laitteella ja selaimella; automaattitesti ei korvaa sitä.

### G2 — Astral Graphics API ja Chase-integraatio
- Yhtenäistä scene-, kamera-, geometria-, materiaali-, valo-, animaatio- ja elinkaarirajapinnat.
- Kytke Chase-koe pelin nykyiseen näkymään vasta, kun pystyleikkaus ja molemmat backendit on todennettu.
- Pidä pelilogiikka ja fysiikka riippumattomina renderöijästä.
- Lisää resurssibudjetti, laiteprofiilit, laadunhallinta ja näkyvyys-/idle-tilan renderöinnin pysäytys.
- Vanha Chase-renderöinti säilyy palautusvaihtoehtona.

### G3 — ensimmäinen hahmopäivitys: Astralin lohikäärme
Lohikäärme on ensimmäinen sisältö, jonka ulkoasu päivitetään yhteisen grafiikkamoottorin valmistuttua. Hahmotyötä ei aloiteta kesken G1:n.

- Lähde on Astralin oma Liitutaulun natiivi XYZ-hahmo (dragon-d01/AstralSkin tai sen ajantasainen hyväksytty hahmopaketti); tarkka lähde-SHA ja hahmo-ID kirjataan ennen muutosta.
- Käytä Astralin omia mallinnus-, materiaali-, UV-/tekstuurikerros-, nivel- ja tallennustyökaluja. Jos jokin tarvittava työkalu puuttuu, tee ensin Liitutaulun työkalutehtävä P0-TOOL-säännön mukaisesti.
- Ensimmäinen visuaalinen vaihe: normaalit ja valaistus, sitten materiaalit, tekstuurit/UV, valikoidut varjot ja lopuksi luustoinen siipien/hännän animaatio.
- Säilytä hahmon ID, geometriaosien tunnisteet, nivelhierarkia, XYZ-muunnokset ja animaatioviitteet. Ei ulkoisia valmiita malleja eikä generoituja kuvia mallin korvikkeena.
- Testaa ensin Chase-koeympäristössä, sen jälkeen Seikan erillisessä preview-/kehityspolussa. Seikan nykyisiä tuotantokorjauksia ja kamera-asetuksia ei muuteta tämän työn yhteydessä.
- Hyväksy ulkoasu vasta visuaalisen selain-QA:n ja fyysisen mobiilitestin jälkeen. Kirjaa suorituskyky ja vanhan rendererin vertailu.

### G4 — moduulisovittimet
1. Liitutaulu: nykyinen XYZ-geometria Babylon-meshiksi; erottele valaistavat pinnat ja valaistuksesta riippumattomat viivat/ohjausgeometria.
2. Seikka: yhteinen hahmoruntime, luusto ja animaatiot; pelimekaniikka ja kameran omat ohjaussäännöt säilyvät.
3. Reaktori: kammion meshit, materiaalit ja kamerat; laskenta ei siirry grafiikkamoottoriin.
4. Observatorio: vain aidot 3D-kohtaukset; nykyiset 2D-näkymät säilyvät.
5. Tarot: ei muutosta, ellei myöhemmin erikseen hyväksytä rajattua 3D-elementtiä.

### G5 — vanhan renderöinnin rinnakkaiselo ja tuotantovalmiuden arvio
- Moduulikohtainen valinta ja palautus vanhaan renderöintiin.
- Testiraportti erottaa automaattitestit, selain-QA:n, WebGPU-/WebGL2-backendit ja fyysiset laitetestit.
- Palautuspisteet ja SHA-256 säilytetään jokaisessa hyväksytyssä vaiheessa.
- Tuotantoon siirtymisestä päätetään erillisellä hyväksynnällä.

**Nykytila 12.12.2026:** G0 valmis. PR #80:n grafiikkakoodi ja Chase-pystyleikkaus ovat kehityshaarassa. Kitin manifest-korjaus mainissa (`72571c70f6cbdebf5a3db1d4fff060d7331fc39c`) vahvistui myös PR #80:n GitHubin testatussa merge-refissä: CI run #512 (`48955509995`), merge-ref commit `c428be7cd720f3d4a381568955417bf43ef9af63`, **SUCCESS**. Grafiikan EngineFactory 7/7, paikallinen Chase-bundle ja 0 ulkoista runtime-importtia; alkuperäinen Astral BUILD01 53/53; Seikan testit 191/191; kohdepolkujen tarkistus ja SHA-256-vaihe onnistuivat. Offline-HTML on edelleen 6 003 128 tavua, yli 2 Mt tavoitteen. PR-haaran omaa headia ei muutettu eikä mainiin yhdistetty. Selain-WebGPU/WebGL2, shader/WASM offline-selainajo, pitkäkestoisuus/FPS/muisti ja fyysisen Android-laitteen testit ovat avoinna. PR #80 pysyy draftina; ei mergeä eikä tuotantojulkaisua.

## 15. Grafiikkamoottorin CI-portti 12.12.2026 — #505

- PR #80: https://github.com/randuxnet-coder/astral-fusion2./pull/80
- Haara: experiments/astral-graphics-engine-g0-g1b
- Head: 7d2d36a59ba48ad6178a625e5e7741d972413c96
- Base main: e15443f5b2ad57ea09b2f8b24d3f105f42885daa
- GitHub Actions run #505: https://github.com/randuxnet-coder/astral-fusion2./actions/runs/48953253216 — **SUCCESS**, kaikki jobin vaiheet valmiit.
- EngineFactory: **7/7 PASS**, mukaan lukien WebGPU-ensin, WebGL2-varareitti, pakotettu WebGL2-diagnostiikka, WebGPU-alustusvirheen fallback ja WebGL1:n hylkäys.
- Chase-demo: paikallinen esbuild-bundle PASS; ulkoisia runtime-importteja **0**.
- Astralin alkuperäinen verkkoyhteydetön build: **BUILD01 PASS 53/53 stages**. Seikan testit: **186/186 PASS**.
- Offline-HTML: **6 003 128 tavua**. CI varoittaa, että reaktorin 2 000 000 tavun tavoite ylittyy; tätä ei merkitä hyväksytyksi.
- SHA-256 (CI run #505, head yllä):
  - package.json — 60a168e40f4bdaa1869d3a7676b068d6b0418cbc218d9b9fd287b3bf182158f4
  - .github/workflows/astral-ci.yml — ac4d6be2fdfc3d82af8b72ec1178b88f527b0d597de2dffe26c3d0112eed0f23
  - astral-graphics/BabylonRuntime.mjs — 4e20c5741d28f384df8616613f0111f3597ca6b06e303913ffc771597810859f
  - astral-graphics/ChaseGraphicsScene.mjs — 003fe1ae3706aceea9e9b5ed3878e97543dea1e530f821b51a5409cf7f3eba2a
  - astral-graphics/EngineFactory.mjs — 21aedfdb7aa2b7838515679c0b036e0b7a9d5235e1135b789d6d5136802aeae8
  - astral-graphics/EngineFactory.test.mjs — 7527f56aef4249e2e73b0a8e918905cd1165d7762e50dcc4cda42b5ef1ec2cfc
  - astral-graphics/build-chase-demo.mjs — 049c8df81616ce3663ee47b4a5e53ede28c008a5095b437da8cfc27e72443fe6
  - astral-graphics/main-chase-demo.mjs — fa9ae97a39aae6dbf7c98f2ce1ea448f67ee0c1aa2fbf319d69c0ffe112df4a8
  - astral-graphics/README.md — dab6ec9276f9e24556208587633391db5b8f95c532e45af437bc5bc91af48799
  - docs/ROADMAP.md — d4a0c36773a8405adc287fa5031336536bb888412252bfd9a26d6b5eb5bd444e
  - docs/graphics/ASTRAL-GRAPHICS-G0-G1.md — 200f34fc094c963a57031eadf6a46c4418abb1eb8f9ccad1fec07a2a17f502fe
  - experiments/astral-graphics-chase01/index.html — 27f74b64264b1dcf72cb93b7c359fc077f13651d6c543f5c49d97e3c7e58ea8f
  - experiments/astral-graphics-chase01/.gitignore — fbc032243c81b1423df2b516af99dfe3313642e1fd9355df70af9931ae9c9e31

### Jäljellä olevat G1-hyväksyntäportit

1. Oikeassa selaimessa todellinen WebGPU-backend ja renderöity scene.
2. Sama sivu erikseen parametrilla ?backend=webgl2; varmista backend-diagnostiikka ja näkymä.
3. Verkkoyhteys katkaistuna shader-/WASM-resurssien todellinen offline-toiminta.
4. Resize, taustalta paluu, pitkä käyttö, FPS ja muistinkäyttö.
5. Fyysinen Android-puhelintesti; kirjaa laite, selain, backend ja tulokset.
6. Vasta näiden jälkeen G1:n hyväksyntä ja G2:n Chase-integraation arvio.

PR #80 pysyy draftina. Main, tuotanto, Vercel-reitit ja tuotantoalias pysyvät koskemattomina. Lohikäärmeen G3-työ alkaa vasta G1:n hyväksynnän jälkeen.
## 16. CI #508 — Liitutaulun eheystarkistuksen esto 12.12.2026

- PR #80:n grafiikkavaihe läpäisi ajon #508 (`48953940370`), mutta koko Astralin build pysähtyi `board-source/verify.cjs`-tarkistukseen: `SHA mismatch liitutaulu/02cz-3d.js`. Seuraavat verify-/SHA-vaiheet ohitettiin. Tämä ei ole Babylon EngineFactory -testin epäonnistuminen.
- `board-source/asset-manifest.json` odottaa `liitutaulu/02cz-3d.js`-tiedostolle kokoa **462 818 tavua** ja SHA-1:tä `dccc91f0aba73949af30f84982c785f6b15fcaa0`.
- Nykyisen main-haaran sama lähdetiedosto on **462 517 tavua**. Mainiin yhdistetty CAMERA07-muutos (`d53e74a7325e2a670af9c5a92d99b969c7ab20e3`, yhdistetty commit `d4df1baca60259ce41675ecb3debaa2fa2c84810`) muutti `02cz-3d.js`-tiedostoa; commit-diffissä `asset-manifest.json` ei muuttunut. Manifestin odotettu koko ja tiedoston nykyinen koko eivät täsmää.
- Main on kaksi commitia PR #80:n lähtöpisteen (`e15443f5b2ad57ea09b2f8b24d3f105f42885daa`) edellä. PR-haaraa ei rebaseta tai yhdistetä sokkona.
- Omistajuusraja: `board-source/board/liitutaulu/02cz-3d.js` ja `board-source/asset-manifest.json` ovat Liitutaulun/Kitin aktiivisen työn aluetta. Grafiikkahaara ei muuta niitä eikä päivitä manifestia arvaamalla. Kitiltä pyydetään lähdetiedoston ja manifestin eheä checkpoint sekä sen oma toistettava testi.
- CI #508:n grafiikkavaihe: PASS. Koko Astralin build: FAIL asset-SHA-tarkistukseen. Selain-WebGPU, selain-WebGL2, shader/WASM offline ja fyysinen puhelintesti: edelleen avoinna.
- Seuraava askel: odota Kitin manifest-/lähde-eheyskorjaus omassa työssään; päivitä PR #80:n lähtöpohja hallitusti vasta tämän jälkeen ja aja koko CI uudelleen. Älä ohita `verify.cjs`-tarkistusta.

PR #80 pysyy draftina. Mainiin, tuotantoon tai Vercel-reitteihin ei tehdä muutoksia tämän kirjauksen perusteella.

## 17. Liitutaulun manifest-korjauksen vahvistus 12.12.2026

- Kitin omistamassa Seikka/Liitutaulu-työssä manifestin korjaus yhdistettiin mainiin commitissa `72571c70f6cbdebf5a3db1d4fff060d7331fc39c` (merge PR #81). `liitutaulu/02cz-3d.js`-merkinnäksi asetettiin SHA-1 `951f323a3d97ad5a94a4d771f50740edb40b229d` ja koko 463 589 tavua.
- Mainin GitHub Actions run `48955277740`: **SUCCESS**. Build- ja `Verify main targets and measure offline HTML` -vaiheet valmistuivat onnistuneesti. Tämä vahvistaa main-haaran eheyskorjauksen; grafiikkahaara ei muuttanut Liitutaulun lähdettä, manifestia eikä tarkistinta.
- PR #80:n head `ee32e32fe8099218e9602d72706a6cd54a4906d4` on edelleen neljä commitia mainia jäljessä. PR:n grafiikkatestit #508/#509 PASS, mutta koko buildin uudelleenajo uuden main-pohjan kanssa on vielä tekemättä. Seuraava turvallinen askel on päivittää PR-haara hallitusti ja ajaa koko CI uudelleen; ennen sitä säilytetään nykyinen head palautuspisteenä.
- G1:n oikean selaimen WebGPU-, pakotetun WebGL2-, shader/WASM-offline-, pitkäkestoisuus-, suorituskyky- ja fyysisen Android-laitteen testit ovat edelleen avoinna. G1:tä ei hyväksytä eikä lohikäärmettä päivitetä ennen näitä portteja.
- PR #80 pysyy draftina. Ei mergeä, previewta, tuotantoreitti- tai aliasmuutoksia.


## 18. PR #80:n koko CI hyväksytty mainin korjauksen kanssa 12.12.2026

- GitHub Actions run #512: `48955509995`, job `150572439892`, **SUCCESS**.
- GitHub Actions checkout haki PR #80:n merge-refin `refs/remotes/pull/80/merge`: commit `c428be7cd720f3d4a381568955417bf43ef9af63`, joka yhdistää PR-headin `27d97fa31073619190593fe22f6d2fe566514ba4` main-pohjaan `72571c70f6cbdebf5a3db1d4fff060d7331fc39c`. Tämä on testattu yhdistelmä, ei PR:n headin päivitys eikä PR:n merge.
- EngineFactory: **7/7 PASS**; Chase-demo paikallinen bundle PASS; ulkoisia runtime-importteja **0**.
- Alkuperäinen Astral-build: **BUILD01 PASS 53/53 stages**. Seikan testit: **191/191 PASS, 0 fail**.
- `Verify main targets and measure offline HTML`: PASS. Liitutaulun manifest-eheyseste on poissa testatusta yhdistelmästä.
- Offline HTML: **6 003 128 tavua**; 2 Mt tavoite ylittyy edelleen (CI warning, ei build-failure).
- SHA-256 (täsmälleen CI:n testatusta merge-refistä `c428be7...`):
  - `package.json` — `60a168e40f4bdaa1869d3a7676b068d6b0418cbc218d9b9fd287b3bf182158f4`
  - `.github/workflows/astral-ci.yml` — `ac4d6be2fdfc3d82af8b72ec1178b88f527b0d597de2dffe26c3d0112eed0f23`
  - `astral-graphics/BabylonRuntime.mjs` — `4e20c5741d28f384df8616613f0111f3597ca6b06e303913ffc771597810859f`
  - `astral-graphics/ChaseGraphicsScene.mjs` — `003fe1ae3706aceea9e9b5ed3878e97543dea1e530f821b51a5409cf7f3eba2a`
  - `astral-graphics/EngineFactory.mjs` — `21aedfdb7aa2b7838515679c0b036e0b7a9d5235e1135b789d6d5136802aeae8`
  - `astral-graphics/EngineFactory.test.mjs` — `7527f56aef4249e2e73b0a8e918905cd1165d7762e50dcc4cda42b5ef1ec2cfc`
  - `astral-graphics/build-chase-demo.mjs` — `049c8df81616ce3663ee47b4a5e53ede28c008a5095b437da8cfc27e72443fe6`
  - `astral-graphics/main-chase-demo.mjs` — `fa9ae97a39aae6dbf7c98f2ce1ea448f67ee0c1aa2fbf319d69c0ffe112df4a8`
  - `astral-graphics/README.md` — `dab6ec9276f9e24556208587633391db5b8f95c532e45af437bc5bc91af48799`
  - `docs/ROADMAP.md` — `49f8c10502021240392e1cb29dd45ab8292b30e66095f487544f07d29468b874`
  - `docs/graphics/ASTRAL-GRAPHICS-G0-G1.md` — `4329b3c7cad43203dab6fdda98c81e87283868ddfd4214fb396e76de9e1bced4`
  - `experiments/astral-graphics-chase01/index.html` — `27f74b64264b1dcf72cb93b7c359fc077f13651d6c543f5c49d97e3c7e58ea8f`
  - `experiments/astral-graphics-chase01/.gitignore` — `fbc032243c81b1423df2b516af99dfe3313642e1fd9355df70af9931ae9c9e31`
- Tämä on CI:n automaattinen hyväksyntä testatulle merge-refille. Se ei ole selaimen WebGPU/WebGL2- eikä fyysisen puhelimen hyväksyntä. Shader/WASM-resurssien offline-käyttö on vielä testattava oikeassa selaimessa verkkoyhteys katkaistuna; pitkäkestoisuus, FPS ja muisti ovat myös avoinna.
- PR #80:n head on edelleen `27d97fa31073619190593fe22f6d2fe566514ba4`; CI:n merge-refiä ei työnnetty PR-haaraan. PR pysyy draftina. Ei mergeä, previewta, tuotantoreittiä eikä tuotantoaliasmuutosta.


## 19. PR #80 CI #513 — dokumenttipäivityksen jälkeinen täysi tarkistus (12.12.2026)

- GitHub Actions run `48955941582` (#513), job `150573831059`: **SUCCESS**; testattu PR-head `6b7c493220b19e7b5704c82b68c00fbe442b56fa`.
- Kaikki jobin vaiheet valmistuivat onnistuneesti: riippuvuuksien asennus, grafiikan syntaksi/yksikkötestit/offline-bundle, alkuperäinen build ja testit ilman verkkoa, kohdepolkujen/HTML-koon tarkistus sekä SHA-256.
- Tämä vahvistaa dokumenttipäivityksen jälkeisen PR-haaran CI-ajon. Se ei korvaa erillistä selaimen WebGPU/WebGL2-, shader/WASM-offline- eikä fyysisen Android-laitteen testausta.
- Offline-HTML:n 2 000 000 tavun tavoite on edelleen avoin; aiempi mitattu koko 6 003 128 tavua ylittää tavoitteen. Tätä ei merkitä hyväksytyksi.
- PR #80 pysyy avoimena draftina. Ei mergeä, preview-julkaisua, tuotantoreittiä eikä tuotantoaliasmuutosta.


## 20. Chase-koesivun julkaisuputki korjattu ja esikatselu READY 12.12.2026

- Kartoituksessa havaittiin, että aiempi `vercel-build` paketoi grafiikkademon CI:n erillisessä vaiheessa mutta ei kopioinut Chase-koesivua eikä bundlea Vercelin lopulliseen `dist`-julkaisuun.
- Korjaus tehtiin vain PR #80:n kehityshaaraan: lisättiin `astral-graphics/publish-chase-demo.mjs`, joka rakentaa paikallisen esbuild-bundlen ja kopioi HTML-sivun sekä bundle-tiedoston polkuun `dist/astral-graphics-chase01/`. `package.json` ajaa julkaisuvaiheen `qa02-seikka-preview.mjs`-vaiheen jälkeen. CI tarkistaa sekä HTML-sivun että bundle-tiedoston olemassaolon lopullisessa distissä.
- PR #80 head: `731050da3be572a8b3beeb0f56197aaf42bcb15e`. GitHub Actions run #515 (`48957846581`): **SUCCESS**; grafiikan syntaksi/yksikkötestit/offline-bundle sekä alkuperäinen build ilman verkkoa ja julkaisun kohdetiedostojen tarkistus läpäisivät.
- Vercel preview deployment: `dpl_Eh7Xfn9NrqqemdpdTUCeCLkHo7NC`, **READY**, URL: https://astral-fusion2-alfa-aoxmzqveo-randuxnet-4977.vercel.app . Vercelin build-logissa vahvistui `ASTRAL-CHASE-PREVIEW-PUBLISH PASS /astral-graphics-chase01/ (HTML + paikallinen bundle)` ja `external runtime imports: 0`.
- Verkkonäkymän automaattinen avaustyökalu ei saanut esikatselun URL:ää luettua. Siksi HTTP-sisällön, WebGPU/WebGL2-renderöinnin tai oikean selaimen toimintaa ei merkitä todennetuksi. Fyysistä Android-testiä ei ole tehty.
- G1:n selaintestit, shader/WASM-offline-ajo, resize/taustalta paluu, pitkäkestoinen vakaus, FPS/muisti ja Android-testi ovat edelleen avoinna. PR #80 pysyy draftina; ei mergeä eikä tuotantomuutoksia. Lohikäärmeen grafiikkapäivitys odottaa G1-hyväksyntää.


## 21. G1:n käyttäjän tekemä WebGPU/WebGL2-perustarkistus 12.12.2026

- Käyttäjä vahvisti Chase-koesivun toimivan sekä oletusreitillä (WebGPU-ensisijainen) että pakotetulla WebGL2-reitillä (`?backend=webgl2`). Tämä on käyttäjän ilmoittama visuaalinen smoke test molemmille backend-poluille.
- Käytettyä selainta, käyttöjärjestelmää ja fyysistä laitetta ei yksilöity; tulosta ei kirjata tietyn Android-mallin laitetestiksi.
- CI #516 (`48958491673`), head `b2bbabaa8005ca467b93322b2e255bdac7f284f7`: **SUCCESS**, kaikki vaiheet valmiit.
- Offline-verkon katkaisutesti, shader-/WASM-resurssien offline-toiminta, resize, taustalta paluu, pitkäkestoinen vakaus, FPS/muistiseuranta sekä yksilöity fyysinen Android-testi ovat edelleen avoimia G1-portteja.


## 22. G1 — selaimen välimuistista palautumisen korjaus 12.12.2026

- Käyttäjän WebGPU- ja WebGL2-perustarkistukset: molemmat käyttäjän ilmoituksen mukaan toimivat.
- Commit `4213fa7698527fcdd97b5c4963ac7334af57bea1` korjaa Chase-demoa BFCache-palautumisessa: GPU-resursseja ei vapauteta, kun sivu jää selaimen takaisin-/eteenpäin-välimuistiin; renderöinti käynnistetään uudelleen `pageshow.persisted`-tapahtumassa.
- CI #519 (`48959335397`): **SUCCESS**.
- Preview deployment `dpl_9ei35NJR1rdkzS5WcqPpaftzr97B`: **READY**. Chase-sivu ja paikallinen bundle HTTP 200, ulkoisia runtime-importteja 0.
- Todellinen BFCache-selaintesti, offline-kylmäkäynnistys, resize, taustalta paluu, pitkä vakaus, FPS/muisti ja yksilöity Android-laite-QA ovat avoimia. Tuotantoa ei muutettu.


## 23. G1 — käyttäjän selaimen paluu-/BFCache-testi hyväksytty 12.12.2026

- Käyttäjä testasi uuden previewn (`4213fa7698527fcdd97b5c4963ac7334af57bea1`) selaimessa: avasi Chase-demon, siirtyi toiselle sivulle ja palasi takaisin. Käyttäjän ilmoituksen mukaan näkymä toimii edelleen.
- BFCache-palautumisen käytännön selaintesti: **USER-REPORTED PASS**. Laitteen ja selaimen tarkat versiot eivät ole tiedossa.
- Arkkitehtuurilinja vahvistettu: Astral Graphics Engine suunnitellaan Astralin yhteiseksi grafiikkaytimeksi. Chase on moottorin eristetty koestusympäristö, ei erillinen lopputuote eikä uusi Astral-projekti.
- Seuraava vaihe ei ole vanhojen renderöijien laaja kertakorvaus. Ensin määritellään yhteisen ytimen sopimus: engine/backend-elinkaari, scene- ja resurssienhallinta, kamera/input, materiaalit/valaistus, resize/lifecycle, virheraportointi sekä moduulien adapteriraja. Sen jälkeen valitaan yksi rajattu integraatiopilotti ja todistetaan vanhan moduulin palautettavuus.
- Avoinna: offline-kylmäkäynnistys ja shader/WASM-resurssien offline-lataus, resize/kierto, pitkäkestoinen vakaus, FPS/muistiseuranta sekä yksilöity fyysinen Android-laite-QA. G1:tä ei vielä merkitä kokonaan hyväksytyksi.
- PR #80 pysyy luonnoksena; tuotantoa, vanhoja renderöijiä, Seikkaa tai Kitin aktiivisia tiedostoja ei muutettu tässä vaiheessa.


## 15. Grafiikkaytimen estävien ongelmien korjaus ja varmennus (12.12.2026)

### Työnjako ja rajaus
- Kittilä vastaa Senaatintorin kartan lähdegeometriasta, mittatarkkuudesta ja kartan omista puutteista.
- Grafiikkaytimen rinnakkaistyö keskittyy renderöintiin, lohikäärmeen materiaaleihin, suorituskykymittauksiin ja CI:hin.
- Karttalähteitä, tuotantoa, tuotantoaliaksia tai PR:ien merge-tilaa ei muuteta ilman erillistä hyväksyntää.

### Toteutettu CI-korjaus
- PR #80:n .github/workflows/astral-ci.yml: pull_request-triggerin haararajaus poistettiin, jotta myös ketjutetut PR:t voivat käynnistää testit.
- Workflow'n grafiikkatarkistukset pidettiin grafiikkaytimen tiedostoissa; ensimmäinen ajo osoitti, että PR #80:n yksittäinen haara ei sisältänyt PR #83:n karttatiedostoja.
- CI-ajon 48975551465 commitille 2f80ae7e3a26b1326a3115d4fe27a1fca09d2aa0 tulos SUCCESS: grafiikan syntaksi/yksikkötestit, alkuperäinen offline-build, kohdepolkujen tarkistukset ja SHA-256-vaihe onnistuivat.
- PR #85:n CI-ajo 48975657429 commitille 95f2bc795cce33cd24e3ece8a0235d6720a96217 tulos SUCCESS samoilla build-portin vaiheilla.
- Tämä ei vielä todista PR #83:n yhdistetyn HEAD-version CI:tä eikä selain-/puhelin-QA:ta.

### Lohikäärmeen normaalikartta — PR #85
- Harmaasävyinen korkeustekstuuri korvattiin RGB tangent-space normal map -tekstuurilla.
- Normaalikartta generoidaan jaksollisena; gammaSpace poistetaan normaalidatalta.
- Testi tarkistaa RGB-kanavien normaalivektorit, kaltevuudet ja alpha-kanavan.
- PR #85: https://github.com/randuxnet-coder/astral-fusion2./pull/85 — Draft, CI SUCCESS, WebGPU/WebGL2 visuaalinen tarkistus ja Android-testi avoinna.

### Geometriadiagnostiikka — PR #86
- Lisätty adapterin rakennetason mittarit: partCount, solidMeshCount, lineMeshCount, vertexCount, triangleCount ja edgeCount.
- Mittarit kuvaavat adapterin luomia geometrioita; ne eivät ole Babylonin todellisia draw call -lukuja, GPU-muistimittaus tai FPS.
- PR #86: https://github.com/randuxnet-coder/astral-fusion2./pull/86 — Draft; CI-ajo odottaa tarkistusta.
- Seuraava vaihe on mitata todellinen draw call -määrä, frame time/FPS ja muistinkäyttö selaimessa ennen meshien yhdistelyä tai instansointia.

### Avoimet hyväksyntäportit
- [x] PR #83:n täsmällisen nykyisen HEAD-commitin koko CI: run `48976096324` SUCCESS.
- [x] PR #86:n CI ja geometria-diagnostiikan testit: run `48975990005` SUCCESS.
- [ ] WebGPU- ja WebGL2-selaintarkistus.
- [ ] Fyysisen Android-laitteen 5–10 minuutin ajo, suunta-asennot sekä tausta–etuala-paluu.
- [ ] Todelliset draw call-, kehysaika- ja muistimittaukset.
- [ ] PR #83:n haaran synkronointi ajantasaisen grafiikkaytimen kanssa Kittilän karttalähteitä muuttamatta.

**Julkaisun esto säilyy:** PR:iä ei yhdistetä eikä tuotantoa tai tuotantoaliaksia muuteta. Automaattinen CI PASS ei ole laite-QA PASS.


## 24. Grafiikkadiagnostiikan CI hyväksytty; Senaatintorin yhdistelmäajo käynnissä (12.12.2026)

### PR #86 — geometriadiagnostiikka
- PR #86 head: `d2958e6330b6306000c23dc5e12cd33d0df6ccaa`.
- GitHub Actions run `48975990005`: **SUCCESS**, job `150637449555`.
- Kaikki vaiheet SUCCESS: grafiikan syntaksi/yksikkötestit, alkuperäinen offline-build ja testit, kohdepolkujen/HTML-koon tarkistus sekä SHA-256.
- Ensimmäinen testiajo löysi odotusvirheen: solid-geometrian edge-indeksejä ei pidä laskea erillisiksi line-system-mesheiksi. Korjaus tehtiin commitissa yllä ja koko CI meni sen jälkeen läpi.
- Mittarit ovat edelleen adapterin rakennetason laskureita, eivät todellisia Babylon draw calleja, GPU-muistia tai FPS:ää.
- PR #86 pysyy Draft-tilassa; ei mergeä eikä tuotantojulkaisua.

### PR #83 — Senaatintorin yhdistetty CI
- GitHubin PR-metatiedon tämänhetkinen HEAD on `5a16223cbee4af882ad71aade6032bdff46c2328`. PR-kuvauksen aiempi head-merkintä `4bcd91d4` on vanhentunut.
- Täsmälleen nykyiselle HEADille käynnistyi GitHub Actions run `48976096324`: **SUCCESS**, job `150637801175`; kaikki vaiheet PASS (grafiikkatestit/offline-bundle, alkuperäinen offline-build/testit, kohdepolkujen/HTML-koon tarkistus ja SHA-256).
- Karttalähteet ja Kittilän haara ovat tämän työn ulkopuolella. Tämä on testaus, ei karttamuutos.

### Seuraava tekninen vaihe
- Odota PR #83:n nykyisen HEADin CI-tulos ja tarkista epäonnistumiset jobi-/askeltasolla.
- Kun yhdistetty CI on vihreä, lisää selaimessa mitattavat Babylon draw call-, frame time/FPS- ja muistidiagnostiikat erilliseksi, rajatuksi kehitysmuutokseksi. Älä yhdistä meshejä tai muuta LOD:n muistinhallintaa ennen lähtötason mittausta.
- WebGPU/WebGL2 visuaalinen QA, offline-kylmäkäynnistys, pitkäkestoinen ajo ja fyysisen Android-laitteen 5–10 minuutin testi pysyvät erillisinä hyväksyntäportteina.

**Julkaisun esto:** PR #80, #85 ja #86 pysyvät luonnoksina. PR:iä ei yhdistetä eikä tuotantoa, tuotantoaliaksia tai Vercel-reittejä muuteta.


## 25. Selaimen runtime-suorituskykymittaus — PR #87 (12.12.2026)

- PR #87: https://github.com/randuxnet-coder/astral-fusion2./pull/87, haara `feat/graphics-runtime-instrumentation-p1`, HEAD `148b6ad88d2139a2dfdbd87d622e2e4caaeaf5b2`.
- Mittaus aktivoidaan vain Chase-koesivun parametrilla `?diagnostics=1`; normaali ajo ei luo SceneInstrumentation-kerrosta.
- Raportoitavat arvot: Babylon SceneInstrumentation draw calls, aktiiviset/kaikki meshit, vertex-määrä, kehysaika, renderöintiaika ja aktiivisten meshien arviointiaika.
- Instrumentaatio vapautetaan scenen yhteydessä. GPU-muistia ei väitetä mitattavan; GPU timer query jätettiin pois selaintuen vaihtelevuuden vuoksi.
- Testi kattaa mittarien välityksen ja instrumentaation siivouksen.
- CI run `48976420140` on käynnissä täsmälleen yllä mainitulla HEADillä. Grafiikan syntaksi/yksikkötestit/offline-bundle: **SUCCESS**; alkuperäinen offline-build on vielä käynnissä. Koko CI:tä ei merkitä PASSiksi ennen loppuvaiheita.
- Seuraava hyväksyntä: CI kokonaan läpi, sitten previewn selaimessa mittaus WebGPU- ja WebGL2-reiteillä. Tulokset kirjataan erikseen; mitään mesh-/LOD-optimointia ei tehdä ennen lähtötason mittausta.
- PR #87 pysyy Draft-tilassa. Ei mergeä, tuotantojulkaisua eikä tuotantoreitti-/aliasmuutoksia.
