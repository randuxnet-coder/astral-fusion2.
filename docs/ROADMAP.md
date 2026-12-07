# Astral / Fusion 2 — GitHub-tiekartta

Päivitetty: 7.12.2026 (ilta, Vercel-uusintatarkistus)

Tämä on projektin ajantasainen etenemissuunnitelma. Tila perustuu GitHubin PR-/haaratietoihin ja Vercelin projektien sekä deploymentien tarkistukseen. READY tarkoittaa Vercelin rakennuksen valmistumista, ei selaimessa tai puhelimessa hyväksyttyä toimintaa.

## 0. Iltatarkistus 7.12.2026 — ajantasainen korjaustilanne

- Ensisijaisen projektin tuotanto on edelleen READY: `dpl_Cp4Nkfzwuux9w5sDjS3Zb1QDLP4A`, URL `https://astral-fusion2-alfa.vercel.app/`, lähdehaara `main`, commit `4ca7216aee622fd450acfa630ae32e5a5947e3c6`. Tuotantoa ei muutettu tässä työssä.
- Yhteisen integraatiohaaran aiempi preview `dpl_Li65EwUkSW6Kesgdo538vkv63yu9` epäonnistui buildissä: `SyntaxError: Unexpected identifier 'ChaseRootToReactor'`. Syy oli integraatioskriptin liian laaja `Pupupeli` → `Astral Chase` -tekstikorvaus myös JavaScript-tiedostossa, jolloin sisäisiä tunnisteita rikottiin.
- Korjaus tehtiin integraatiohaaraan commitilla `e6a4b505d62685ce5c9a46dd6c617beccc11e336`: näkyvät HTML-otsikko-/aria-tekstit brändätään täsmällisillä korvauksilla; pelin JavaScriptin teknisiä tunnisteita ei enää muuteta.
- Korjauksen Vercel-preview `dpl_D3a8pHTgBAkbdEZ5AkBbZBCununB` oli tarkistushetkellä BUILDING, URL `https://astral-fusion2-alfa-d3mi5kosw-randuxnet-4977.vercel.app/`. Sitä ei vielä merkitä READYksi eikä selain- tai puhelintestatuksi.
- Erillinen `astral-chase-preview` on yhä olemassa; sen tuotantodeployment `dpl_5GtsoCwk6973PfuhJTpyn7Kqie84` on READY ja projektissa on SSO-suojaus. Projektien yhdistäminen ei siis ole valmis.
- Viimeisin aiemmin READYksi todettu yhteisen WebGL-lohikäärmeen preview on `dpl_Avrqk8uzuiZci7iz5bXWhqPHbBCc` / commit `1d3edb79803919226f4ad31a79dc80381d6a1b2d`. Se ei korvaa uudemman integraatiohaaran build- ja selaintestausta.

## 1. Lukittu arkkitehtuuripäätös

- Yksi Astral-tuote, yksi yhteinen aloitussivu ja yksi ensisijainen Vercel-projekti: `astral-fusion2-alfa`.
- Ominaisuudet pidetään itsenäisesti rakennettavina moduuleina: Reaktori, Liitutaulu, Tarot, Observatorio ja Astral Chase.
- Astral Chase on käyttäjälle näkyvä nimi. `Pupupeli` säilyy toistaiseksi teknisenä lähdekoodin ja yhteensopivuusreitin nimenä; sitä ei saa esittää käyttäjälle vanhana Pupupeli-julkaisuna Astral Chasena.
- Reaktorin alkuperäinen WebGL-renderöijä on yhteisen 3D-esityksen auktoriteetti. Pelin logiikka voi pysyä omana moduulina, mutta rinnakkaista vanhaa pelirenderöijää ei hyväksytä lopulliseksi integraatioksi.
- Vercelissä ei tehdä tuotantoaliasin vaihtoa, tuotantojulkaisua eikä erillisen projektin poistoa tämän tiekartan päivityksen perusteella.

## 2. Vercel-tilanne 7.12.2026

| Kohde | Varmennettu tila |
|---|---|
| Ensisijainen projekti | `astral-fusion2-alfa` — `prj_etg2FUOQ10rqrcvrD6HJ5QNpWHM3` |
| Nykyinen tuotanto | READY `dpl_Cp4Nkfzwuux9w5sDjS3Zb1QDLP4A`, haara `main`, commit `4ca7216aee622fd450acfa630ae32e5a5947e3c6` |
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
