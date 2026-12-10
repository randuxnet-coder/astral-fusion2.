# ASTRAL – SEIKKA: ensimmäisen kentän säilytyspiste

Päivitetty: 10.12.2026
Tarkoitus: koota 9.–10.12. aloitettu työ yhteen paikkaan, jotta ensimmäistä Seikka-kenttää jatketaan olemassa olevista lähteistä eikä aloiteta uudelleen.

## Työrajaus

- Kehitys tapahtuu nykyisessä Astral-projektissa.
- Ei tuotantomuutoksia, tuotantoaliaksen muutoksia, julkaisuja eikä PR:ien yhdistämistä tämän säilytyspisteen yhteydessä.
- Tämä commit lisää vain tämän dokumentin uuteen kehityshaaraan.
- Älä rakenna toista kartta-apuikkunaa. Säilytettävä pelin karttaikkuna on hybrid-companion; Liitutaulun mini-view on eri editoritoiminto eikä sitä siirretä peliin.
- Seikan ensimmäisen kentän 3D-maailman, kartan ja kulkureittien tulee perustua samaan maastoon/geometriaan. Karttakohde on liikkumiskäsky tai reittitavoite, ei teleportti. Törmäykset ja seinät estävät kulun.

## Löydetyt olemassa olevat työt

### A. Taivas ja Helvetti: Liitutaulun 3D-maisemat

Lähdecommit: `23fa11ba770634490ec0936c80ae5ead6f5615f6`
Commitin otsikko: “Pupu ja pako: Taivas ja Helvetti sekä 3D-maisemakirjasto” (9.12.2026).

Keskeiset tiedostot:
- `board-source/board/liitutaulu/terrain-d14b.js`
  - sisältää `fantasyPreset('heaven')` ja `fantasyPreset('hell')`
  - muodostaa korkeusverkon XYZ-maastomallina
  - Taivas: kelluvien saarten korkeusmuodot ja sinertävä paletti
  - Helvetti: laavakuiluja ja punainen/oranssi paletti
  - sisältää maisemakirjaston tallennuksen/latauksen sekä `applyLandscape(id))-rajapinnan
  - maaston pintavärit ja vesipinnat käyttävät maisemakohtaista palettia
- `board-source/board/liitutaulu/terrain-d14c.js`
  - Liitutaulun käyttöliittymään lisätty Maisemakirjasto ja Taivas 3D / Helvetti 3D -valinnat
- `board-source/board/liitutaulu/d16zk-project-library.js`
  - projektikirjaston tallennusavaimiin lisätty maisemakirjaston data
- `board-source/asset-manifest.json`
  - lähteiden tarkistussummat päivitetty commitissa

Varmistus nykyisistä kehityshaaroista:
- `feature/pupu-hybrid-control02`: terrain-d14b.js SHA `c653056de62e42b070dff7a48b5856f2043a19ac`
- `feature/pupu-ja-pako-levels01`: sama terrain-d14b.js SHA `c653056de62e42b070dff7a48b5856f2043a19ac`
- Molemmissa terrain-d14c.js SHA `db6b93206df5e44104201dad310a49a3802d72de`

Tulkinta: Taivas- ja Helvetti-maisemien 3D-maastopresetit ovat jo olemassa Liitutaulussa. Niitä ei pidä mallintaa uudelleen. Niiden pelikäyttöön lataaminen, törmäysgeometria ja karttakytkentä on kuitenkin varmennettava erikseen.

### B. Pupu ja pako: 2D-tasot ja reitit

Kehityshaara: `feature/pupu-ja-pako-levels01`
Dokumentoitu luonnos-PR: #46 (kohdehaara `integration/astral-chase-single-project01`).

Keskeiset tiedostot:
- `observatorio/pupu-engine.mjs` — SHA `70e58359442e865cad1b1086f0c1298fdeb987f9`
- `observatorio/pupu-engine.test.mjs` — SHA `4d1d961423d2b57976a14a77c7dfde6e2b9ff7c8`
- `observatorio/pupu-ja-pako.html` — SHA `07d68a3ba6fbc961648a6dabaacd0fab051f3b41`

Moottorissa on viisi erillistä 2D-karttaa: surface, underground, sky, heaven ja hell. Taivas- ja Helvetti-haaroissa on omat reitit, sisään-/uloskäynnit ja saavutettavuustestit. Tämä on hyödyllistä kenttäsuunnittelun ja reittien referenssinä, mutta se on alkuperäinen 2D-peli omalla moottorillaan. Sitä ei pidä sekoittaa Seikan 3D-maailman geometriaan eikä kopioida sellaisenaan pelin liikefysiikaksi.

Dokumentoidut automaattitulokset kyseisessä tiekarttamerkinnässä: moottoritestit 12/12 ja Astral CI/build 53/53 PASS. Ne eivät todista 3D-kentän, karttakytkennän tai fyysisen puhelimen toimivuutta.

### C. Pelin nykyinen kartta-apuikkuna: hybrid-companion

Kehityshaara: `feature/pupu-hybrid-control02`
Keskeinen tiedosto:
- `games/astral-chase/pupu-hybrid-companion01.mjs` — SHA `402bc265603887022597692ac52a5cd9c77d4ce9`
- pelin kytkentä: `board-source/board/pupupeli/game.js`

Olemassa oleva toiminta:
- kartta on ylhäältä piirretty projektio nykyisestä maastokorkeudesta
- kartta saa snapshotin pelin pelaajasta, suunnasta, porkkanoista, koloista ja tilasta
- karttakohde palautetaan pelille callbackina
- liike kulkee pelin normaalin liikesilmukan ja fysiikan kautta; karttapainallus ei kirjoita pelaajan XYZ-sijaintia suoraan
- automaattinen liike keskeytyy muun muassa manuaalisesta ohjauksesta, hahmonvaihdosta ja kielletyistä liikkumistiloista
- ikkunan kokoa/sijaintia voi säätää; kosketus ja hiiri käyttävät Pointer Events -tapahtumia

Avoimet kohdat:
- tämä on nykyinen hybridikartta, ei vielä valmis yleinen Seikka-reitinhakija
- kameran raahaus ei aiemman auditin mukaan varmasti keskeytä kohdekäskyä
- fyysinen Android/Galaxy A16 -kosketustesti puuttuu
- D14B-maaston ja pelin todellisen 3D-maaston vastaavuus on tarkistettava nykyisestä kytkennästä
- automaattisen liikkeen este-/seinätestit on laajennettava todelliselle kenttägeometrialle

### D. Erillinen sokkelomodulien kokeilu

Kehityshaara: `feature/pupu-maze-world01`
Tunnettu commit: `f40b733b79d2930b14255702b6d0f49d15b934cd`
Myöhempi testauscommit: `a39af89`.

Tiedostot:
- `games/astral-chase/pupu-maze-world01.mjs`
- `games/astral-chase/pupu-maze-world01.test.mjs`
- `games/astral-chase/pupu-maze-companion01.mjs`

Moduuli sisältää ruudukkopohjaisen testisokkelon, XYZ-muunnokset, seinälaatikoiden datamallin, reitinhaun, karttasnapshotin ja waypoint-ehdotuksen. Testit kattavat muun muassa reitin saavutettavuuden sekä sen, ettei waypoint muuta pelaajan sijaintia.

Tärkeä auditointihavainto: tämä haara sisältää oman erillisen maze-karttaikkunan. Se ei ole sama ikkuna kuin hybrid-companion. Älä ota molempia käyttöön. Säilytä hybrid-companion ainoana pelin apuikkunana ja hyödynnä maze-haarasta vain tarpeelliset puhtaat reitinhaku-/geometriatoiminnot ja testit, jos ne soveltuvat oikeaan kenttään. Älä korvaa nykyistä 3D-maastoa testiruudukolla.

## Ensimmäisen Seikka-kentän suositeltu jatkopolku

1. **Lähteiden lukitus:** käytä olemassa olevia Taivas- ja Helvetti-3D-preset-tiedostoja sekä hybrid-companionia. Säilytä Pupu ja pako -2D-kartat referensseinä, älä sekoita niiden moottoria Seikan 3D-moottoriin.
2. **Kentän valinta ja sisältö:** vahvista ensimmäisen kentän täsmällinen teema, rajat, reitit, kohteet ja esteet käyttäjän jo antamien taustakuvien/reittien perusteella. Älä oleta, että 2D-kartta on suoraan 3D-geometria.
3. **Yksi geometrinen totuus:** 3D-maasto, pystysuorat seinät/esteet, kartan projektio ja reitinhaku käyttävät samaa kenttämallia tai siitä johdettua dataa.
4. **Esteellinen reitinhaku:** kartan kohde muutetaan reitiksi, jonka jokainen osuus tarkistetaan kulkukelpoisuutta ja törmäyksiä vasten. Ei seinien läpi kulkemista, ei teleporttausta eikä pelaajan koordinaattien suoraa asettamista.
5. **Yksi karttaikkuna:** liitä reittitavoite nykyiseen hybrid-companioniin. Älä lisää maze-companionia rinnalle.
6. **Regressiotestit:** esteet, seinät, reitin mahdottomuus, reitin keskeytys, manuaalinen ohjaus, hahmonvaihto, maaston ja kartan koordinaattivastaavuus sekä mobiilipaneelin sijoittelu.
7. **Hyväksyntä erikseen:** automaattitestit, selaimen visuaalinen pelattavuus ja fyysisen puhelimen kosketustesti ovat erilliset portit.

## Tässä säilytyspisteessä tekemättä jätetty

- Ei muutettu peli- tai Liitutaulu-lähdekoodia.
- Ei yhdistetty haaroja tai PR:iä.
- Ei poistettu vanhoja 2D- tai 3D-kenttiä.
- Ei tehty tuotanto- tai Vercel-muutoksia.
- Ei julkaistu mitään.
- Ei väitetä, että ensimmäinen Seikka-kenttä olisi jo kokonaan pelattava 3D-maailma.

Tämä dokumentti on työmuistin ja jatkokehityksen kartta, ei tekninen hyväksyntäraportti.


## Kehityksen aloitus 10.12.2026 — kenttäydin 01

Kehitys on aloitettu säilytyshaarassa ilman tuotantoon tai julkaisupolkuun koskemista.

Lisätyt lähteet:
- `games/astral-chase/seikka-field-core01.mjs`
- `games/astral-chase/seikka-field-core01.test.mjs`

Ensimmäisen vaiheen toteutus:
- Kentän navigointiprojektio muodostetaan annetuista kentän rajoista, maaston korkeuskyselystä ja varsinaisen geometrian kulkukelpoisuustarkistuksesta.
- Reitinhaku käyttää A*-hakua ja palauttaa XYZ-reittipisteet.
- Suljetut/esteelliset solut, kentän ulkopuoliset koordinaatit ja saavuttamattomat kohteet hylätään.
- Reitin muodostus ei muuta pelaajan sijaintia eikä toteuta teleporttausta.
- Moduuli ei luo omaa renderöityä maastoa eikä toista karttaikkunaa; se on tarkoitettu käyttämään myöhemmin samaa kenttägeometriaa kuin 3D-näkymä ja nykyinen hybrid-kartta.

Testaus:
- Paikallinen Node.js-testi: 6/6 PASS.
- Testit kattavat XYZ-projektion, esteelliset solut, reitin esteiden ympäri, kentän rajat, saavuttamattoman kohteen sekä sen, ettei reitin suunnittelu muuta pelaajan koordinaatteja.

Tärkeä rajaus:
- Tämä on erillinen navigoinnin perusmoduuli, ei vielä pelin ajonaikaan kytketty ominaisuus.
- Nykyinen hybrid-kartta käyttää edelleen vanhaa suoraa suuntakomennon toteutusta.
- Nykyisen pelimaaston todelliset seinät ja esteet on vielä vietävä kulkukelpoisuustarkistukseen samasta XYZ-geometriasta. Nykyisessä pintamaastossa on rajat ja maaston korkeudet, mutta dokumentoitu lähdekoodi ei vielä osoita täydellistä seinä-/sokkelotörmäysmallia.
- Ennen ajonaikaista kytkentää on tehtävä kenttäkohtainen estegeometrian kartoitus sekä testit, jotka todistavat, ettei reitti leikkaa esteitä.
- Ei tuotantokytkentää, PR-yhdistämistä eikä julkaisua.


## Jatkokehitys 10.12.2026 — reitti, kulkukelpoisuus ja Taivas/Helvetti-kenttä

Lisätyt lähteet:
- `games/astral-chase/seikka-terrain-navigation01.mjs`
- `games/astral-chase/seikka-terrain-navigation01.test.mjs`
- `games/astral-chase/seikka-grid-field01.mjs`
- `games/astral-chase/seikka-grid-field01.test.mjs`

Yhdistämiset kehityshaarassa:
- Nykyisen pelin `game.js` lataa Seikan navigointisovittimen.
- Kartta-apuikkunasta valittu kohde suunnitellaan A*-reitiksi. Reittipisteet seuraavat pelaajan todellista lähtöpaikkaa; pelaajan koordinaatteja ei aseteta suoraan kohteeseen.
- Nykyinen kartta-apuikkuna näyttää lasketun reitin omassa karttanäkymässään. Uutta apuikkunaa ei luoda.
- Pintaliikkumisen eteneminen tarkistaa reitin lisäksi maaston korkeuden, jyrkkyyden sekä D14-maaston joen ja järven vesialueet. Esteen kohdalla liike estetään tai yritetään turvallista akselisuuntaista liukua.
- Nykyinen manuaalinen ohjaus keskeyttää kartalta annetun reittikomennon kuten aiemminkin.
- Aiemmat `pupu-engine.mjs`-tiedoston Taivas- ja Helvetti-ruudukot voidaan nyt muuntaa XYZ-seinälaatikoiksi ja niiden kanssa samaa ruudukkoa käyttäväksi kulkukelpoisuuskentäksi. Seinägeometria tuotetaan todellisina kolmioina, ei taustakuvana eikä erillisenä 2D-karttana.

Testaus:
- Reitinhaun ydintestit: 6/6 PASS.
- Maaston kulkukelpoisuus- ja vesialuetestit: 5/5 PASS.
- Taivas/Helvetti XYZ-seinä- ja reittitestit: 5/5 PASS.
- Yhteensä 16/16 paikallista Node.js-testiä PASS.
- Testit suoritettiin paikallisilla testifiksuureilla; tämä ei ole vielä selaimen, 3D-renderöinnin eikä Android-laitteen hyväksyntätesti.

Rajaukset ja seuraava vaihe:
- Taivas/Helvetti-muunnin tuottaa XYZ-seinien geometrian ja reittikentän, mutta seinäverkkoa ei ole vielä liitetty pelin varsinaiseen WebGL-renderöintiin eikä nykyiseen karttaikkunaan.
- Nykyisen pelin runtime-kytkentä käyttää pintamaaston korkeus-, jyrkkyys-, joki- ja järvitarkistuksia. Se ei vielä käytä Taivas/Helvetti-sokkelon seinälaatikoita, koska näiden kenttien 3D-näkymän ja karttaikkunan kenttävalintaa ei ole vielä yhdistetty.
- Seuraava vaihe on kytkeä valittu Taivas/Helvetti-kenttä samaan XYZ-seinäverkkoon, reitinhakuun ja nykyisen apuikkunan karttanäkymään; sen jälkeen testataan todellinen törmäys, seinien läpi kulkemisen esto, manuaalinen keskeytys sekä puhelimen kosketusohjaus.
- Ei tuotantokytkentää, PR-yhdistämistä eikä julkaisua.


## Kenttien runtime-yhdistäminen 10.12.2026 — Taivas ja Helvetti

Edellisen kohdan "seuraava vaihe" on nyt osittain toteutettu kehityshaarassa:

- Nykyiseen pelinäkymään lisättiin kenttävalinta: Taivas, Helvetti ja Avoin maasto. Oletuksena säilyy Avoin maasto.
- Taivas- ja Helvetti-kentät luetaan alkuperäisistä `observatorio/pupu-engine.mjs` MAPS-tiedoista.
- Kentän seinälaatat muunnetaan XYZ-kolmioverkoksi ja piirretään nykyiseen 3D-renderöijään.
- Sama kenttäruudukko muodostaa reitinhaun kulkukelpoisuustiedon; seinälaatoille muodostetaan myös törmäysalueet.
- Nykyinen siirrettävä kartta-apuikkuna näyttää valitun kentän seinät ja uloskäynnin sekä piirtää lasketun reitin. Uutta apuikkunaa ei luoda.
- Hahmo asetetaan kentän määritettyyn aloitusruutuun. Reitti ei aseta hahmoa suoraan kohteeseen.
- Kentän törmäystarkistuksen puuttuessa kenttää ei aktivoida (fail-closed). Lentävän lohikäärmeen maastoliikkumista ei sidota maanpinnan vesialueisiin.
- Avoin maasto palauttaa aiemman pelitilan ja nykyisen apuikkunan toimintatavan.

Päivitetyt tiedostot:
- `board-source/board/pupupeli/index.html`
- `board-source/board/pupupeli/game.js`
- `games/astral-chase/pupu-hybrid-companion01.mjs`
- `games/astral-chase/seikka-grid-field01.mjs`

Testaus ja rajaus:
- Paikalliset reitinhaku-, törmäys- ja kenttägeometriatestit: 16/16 PASS.
- Pelin `game.js` parsintatarkistus: PASS.
- Uusien moduulien syntaksitarkistus: PASS.
- Nämä eivät vielä ole selaimen/WebGL:n, kameran, kosketusohjauksen tai Android-puhelimen hyväksyntätestejä.
- Kentän seinäverkko on tässä vaiheessa liitetty pelin omaan WebGL-renderöintiin. Erillistä Astral Reaktorin jaetun renderöijän seinäverkon siirtoa ei ole vielä varmennettu.
- Aiemman kohdan väite siitä, ettei seinäverkkoa ole liitetty pelin 3D-renderöintiin ja karttaan, on tämän runtime-yhdistämisen myötä vanhentunut. Mobiili- ja fyysiset testit ovat edelleen avoinna.
- Ei tuotantokytkentää, PR-yhdistämistä eikä julkaisua.


Build-polun liitokset:
- `experiments/ASTRAL-CHASE-INTEGRATION01/publish.mjs` kopioi nyt myös Seikan kenttäytimen, maastonavigoinnin ja Taivas/Helvetti XYZ-kenttämoduulin nykyiseen staattiseen julkaisuvalmisteluun.
- Rootin `package.json` test:astral-chase-komento sisältää nyt kaikki kolme uutta Seikka-testitiedostoa.
- Tämä muuttaa vain kehityshaaran tulevaa build/test-pakkausta; buildia ei ole ajettu kokonaisuutena eikä tuotantoon ole julkaistu.


## Kenttäpelin tavoite ja viimeiset tarkennukset

- Taivas- ja Helvetti-kentissä vanhan avoimen maaston porkkanat ja kolot eivät enää näy tai keräänny sokkelon päällä.
- Kentän kultainen uloskäynti näkyy sekä 3D-maailmassa että kartta-apuikkunassa. Uloskäynnille saapuminen päättää kentän tavoitteen ja pysäyttää reittikomennon.
- Kentän uudelleenkäynnistys palauttaa hahmon kyseisen kentän omaan aloitusruutuun.
- Hahmon vaihtaminen säilyttää sijainnin aktiivisessa sokkelossa. Lohikäärmeen lento on rajattu pois seinällisistä sokkelokentistä, koska lentokorkeuden ja seinien pystysuuntaista törmäystä ei ole vielä mallinnettu.
- Maaston joki- ja järvialueet sisältyvät nyt myös Taivas/Helvetti-kentän reitinhaun kulkukelpoisuuteen, eivät vain liikkeen törmäystarkistukseen.
- Jos kentän navigointi- tai törmäysmoduuli puuttuu, kenttä jää aktivoimatta ja avoimen maaston sijainti palautetaan.

Päivitetty paikallinen testikokonaisuus: 17/17 PASS (reitinhaku 6, maasto ja törmäykset 5, Taivas/Helvetti ja vesialueet 6). Testit eivät korvaa selaimen ja fyysisen laitteen hyväksyntää.


## Reititysruudukon mittakaavakorjaus 10.12.2026

Tarkastuksessa löytyi ja korjattiin tärkeä koordinaattivirhe: ruudukosta johdetun reittikentän sisäinen näytteenottoväli oli aiemmin oletusarvoinen 0,5, vaikka Taivas/Helvetti-kentän ruudun koko oli 1,0. Tämä siirsi aloitus- ja reittipisteitä suhteessa 3D-seiniin. Reittikenttä käyttää nyt samaa `cellSize`-arvoa kuin seinägeometria ja kartta. Testeihin lisättiin tarkistus, että aloitusruudun XYZ-koordinaatit ja kentän rivit/sarakkeet vastaavat täsmälleen lähderuudukkoa.

Build-portin vahvistus:
- `npm run build` suorittaa nyt myös koko `npm run test:astral-chase`-testikokonaisuuden ennen varsinaista staattista buildia.
- Astral CI käynnistyy myös tämän kehityshaaran push-tapahtumista, jotta koko build/test-pipeline voidaan todentaa ilman tuotantojulkaisua.
- Tämä muutos ei muuta tuotannon reititystä eikä käynnistä Vercel-julkaisua.
- CI-ajon tulos on vielä odottamassa tämän commitin jälkeen.


## CI-havainto ja regressiotestin päivitys 10.12.2026

Ensimmäinen Astral CI -ajo (run 48518908340) pääsi riippuvuuksien asennuksen ja build-scope-tarkistuksen läpi. Laaja testivaihe pysähtyi yhteen vanhentuneeseen `pupu-game09.test.cjs`-odotukseen: testi vaati porkkanoiden keräysehdon ilman sokkelotilan rajausta. Pelikoodi oli jo oikein rajannut porkkanat avoimeen maastoon. Päivitin regressiotestin vastaamaan tätä vaatimusta. Samalla korjasin uudelleenkäynnistyksen kameran kohdepisteen seuraamaan aktiivisen kentän aloituskoordinaattia eikä aina maailman origoa. Uusi CI-ajo tarvitaan ennen kuin build voidaan merkitä hyväksytyksi.


## Täysi Astral CI hyväksytty 10.12.2026

Koko kehityshaaran GitHub Actions -build/test-polku suoritettiin onnistuneesti (run 48519405907):
- Node 24.22.3 ja riippuvuuksien asennus: PASS.
- Vercel build scope -tarkistus: PASS.
- Observatorio-moottorin testit: 13/13 PASS.
- `npm run test:astral-chase`: 120/120 PASS. Näihin sisältyvät Seikan reitinhaku-, maastonavigointi-, vesieste- sekä Taivas/Helvetti XYZ-geometriatestit.
- Buildin 53 QA-/integraatiovaihetta: PASS.
- Astral Chase -integraation testiryhmä: 106/106 PASS.
- Julkaisureittien staattiset tiedostotarkistukset: PASS (etusivu, Reaktori, Liitutaulu, Observatorio, Astral Chase, Tarot ja QA-offline HTML).
- Seikan offline-HTML-koko mitataan CI:ssä tiedoksi; tässä vaiheessa ei aseteta kiinteää 2 MB julkaisurajaa.

Tämä on täyden lähde- ja build-polun hyväksyntä, ei selaimen/WebGL:n visuaalinen hyväksyntä eikä fyysisen puhelimen kosketustesti. Taivas/Helvetti-kenttien toiminta Reaktorin jaetussa renderöijässä on edelleen estetty, kunnes erillinen siirtotesti on tehty. Ei tuotantoon julkaisemista, PR-yhdistämistä eikä Vercel-deployta.

CI-ajo: https://github.com/randuxnet-coder/astral-fusion2./actions/runs/48519405907


## Alkuperäiseen karttakuvaan jäljitetty kenttägeometria 10.12.2026

Tarkistin Libraryssa olevan alkuperäisen yhdistelmäkuvan `Taivaan ja helvetin pelimaailmat.png`. Se on nyt kenttien ensisijainen visuaalinen lähde. Aiempi 20×13 `observatorio/pupu-engine.mjs` -ruudukko ei vastannut kuvan pyöreitä keskuksia ja kaartuvia käytäviä; sitä ei enää käytetä pelin aktiivisena Taivas/Helvetti-geometriana.

Uusi `games/astral-chase/seikka-art-field01.mjs` jäljittää molempien 2D-karttojen pääkäytävät, rengasreitit ja aukiot lähdekuvan 640×480 kartta-alueen koordinaateista. Sama lähde tuottaa nyt:
- todelliset XYZ-kulkupintojen kolmiot;
- 3D-seinien kolmioverkot ja seinälinjojen törmäysrajat;
- 0,25 yksikön reitinhakuprojektion;
- saman geometrisen rajauksen manuaaliselle liikkeelle ja apukartan kohdevalinnalle;
- aloitus- ja uloskäyntimerkit.

Olemassa oleva siirrettävä/kooltaan muutettava apuikkuna säilyy yhtenä kappaleena. Sen karttanäkymä ja kohdeklikkaus käyttävät nyt aktiivisen kentän omia rajoja. Reaktorin jaetun renderöijän käyttö pysyy edelleen estettynä, kunnes seinä- ja lattiamallien siirto on erikseen testattu.

Tämä on kuvan pohjalta jäljitetty ensimmäinen pelattava geometrinen prototyyppi, ei vielä lopullinen visuaalinen jäljennös. Keskelle on lisätty ensimmäinen 3D-temppeli pylväineen ja kattorakenteineen sekä aloitusportti. Yksityiskohtaiset portaat, koristeet, sivurakennelmat, kasvillisuus, laava-/vesiefektit, kelluvat saaret ja mobiiliselaimen visuaalinen testaus ovat vielä avoinna. Reitin jokainen liikesegmentti tarkistetaan samaa kulkupintaa vasten.


## Alkuperäiskarttaan jäljitetyn XYZ-kentän CI-hyväksyntä 10.12.2026

Hyväksytty koodiversio: `06ef675365225aa26c264d6d50662f93acaf3da9`.

GitHub Actions -ajo 48522916176 hyväksyi koko kehityspolun:
- Observatorio-moottori 13/13 PASS.
- `npm run test:astral-chase` 125/125 PASS, mukaan lukien Taivas/Helvetti-karttakoordinaatit, reitit, 3D-lattia- ja seinäkolmioverkkojen muodostus sekä reittisegmenttien liikkumiskelpoisuus.
- Buildin 53/53 QA- ja integraatiovaihetta PASS.
- Astral Chase -integraation 106/106 testiä PASS.
- Julkaisureittien staattiset tiedostotarkistukset PASS; CI:n tulos ilmoittaa `deployment:false`.

Tarkennus törmäysmalliin: reitinhaku ja pelihahmon liikkeen jatkuva segmenttitarkistus käyttävät samaa lähdekartasta johdettua `containsWalkable`-pintaa sekä Liitutaulun korkeuskenttää. Seinämesh ja seinien kapselirajat tuotetaan samasta polkugeometriasta; liikkeen rajaus ei kuitenkaan nojaa erilliseen kapseliluetteloon, vaan samaan kulkupintamaskiin, jotta kaartuvien käytävien liitokset eivät sulkeudu väärin.

Tämä hyväksyntä koskee lähdekoodia ja automaattista build/test-polkua. Selaimen todellinen WebGL-kuvanlaatu, kosketusohjaus fyysisellä puhelimella, koristeelliset 3D-rakennelmat sekä kentän siirto Reaktorin jaettuun renderöijään ovat edelleen avoimia. Reaktorin jaetussa renderöijässä kenttä pysyy turvallisesti pois käytöstä. Ei tuotantojulkaisua, haarojen yhdistämistä eikä deployta.

CI-ajo: https://github.com/randuxnet-coder/astral-fusion2./actions/runs/48522916176


## Temppeli- ja porttigeometrian CI-hyväksyntä 10.12.2026

Temppelin ja aloitusportin 3D-kolmioverkot sekä niiden kulkupintaan sisällytetyt pylväsesteet on lisätty. GitHub Actions -ajo 48523810725 hyväksyi tämän koodiversion koko build-polun:
- Observatorio-moottori 13/13 PASS.
- Astral Chase -testit 125/125 PASS.
- Buildin QA-/integraatiovaiheet 53/53 PASS.
- Astral Chase -integraatiotestit 106/106 PASS.
- Staattisten julkaisureittien tarkistus PASS; `deployment:false`.

Hyväksyntä ei vielä korvaa selaimen WebGL-visuaalitarkistusta tai fyysisen puhelimen kosketustestiä. Reaktorin jaetun renderöijän käyttö pysyy estettynä, kunnes sen erillinen seinä-, lattia- ja landmark-siirtotesti on tehty. Ei tuotantoon julkaisemista, haarojen yhdistämistä eikä deployta.

CI-ajo: https://github.com/randuxnet-coder/astral-fusion2./actions/runs/48523810725


## Ympäristögeometrian ensimmäinen moduuli 10.12.2026

Lisätty:
- `games/astral-chase/seikka-environment-mesh01.mjs`
- `games/astral-chase/seikka-environment-mesh01.test.mjs`

Moduuli muodostaa erillisistä kenttäkohtaisista vyöhykemäärittelyistä:
- vesialueiden trianguloidut XYZ-pinnat;
- laavavirtojen trianguloidut XYZ-pinnat;
- korotettujen sivusaarten 3D-pinnat;
- askel kerrallaan nousevat portaiden XYZ-meshit ja niiden rajauslaatikot.

Vesi- ja laavavyöhykkeet palautetaan samalla datalla, jota navigoinnin kulkukelpoisuus käyttää. Pinnat eivät ole kuljettavia. Saari- ja porrasgeometria tuotetaan vain annetuista kenttäkohtaisista koordinaateista; tässä vaiheessa ei ole keksitty alkuperäiskarttaan kuulumattomia sijainteja.

Build-polku:
- uusi moduuli lisättiin Astral Chase -buildin kopioitaviin runtime-lähteisiin;
- uusi testitiedosto lisättiin `npm run test:astral-chase`-kokonaisuuteen.

Tarkka rajaus:
- moduuli ja testit ovat nyt kehityshaarassa, mutta niitä ei ole vielä kytketty aktiivisen kentän renderöijän draw-kutsuihin;
- Taivas/Helvetti-kentille ei ole vielä lukittu alkuperäiskuvan perusteella mitattuja vesi-, laava-, saari- tai porraskohtaisia koordinaatteja;
- siksi mitään näistä ympäristöpinnoista ei vielä väitetä näkyvän pelissä;
- selaimen WebGL- ja fyysisen puhelimen testit ovat edelleen tekemättä;
- ei tuotantojulkaisua, haarojen yhdistämistä, etusivumuutoksia eikä deployta.

Automaattinen CI-ajo käynnistyy kehityshaaran pushista. Tulokset kirjataan tähän tarkistuspisteeseen vasta ajon valmistuttua.


## Kentän ympäristögeometrian renderöinti-integraatio 10.12.2026

Toteutettu nykyisessä kehityshaarassa:
- `seikka-art-field01.mjs` muodostaa nyt ympäristömeshit osana samaa Taivas/Helvetti-kenttäoliota.
- Vesien ja laavan vyöhykkeet vaikuttavat kentän kulkukelpoisuuteen.
- Korotetuille sivusaarille tuotetaan XYZ-mesh ja erillinen kulkueste, jotta hahmo ei kulje visuaalisen saaren alla.
- Portaille tuotetaan askelittainen XYZ-mesh ja rajauslaatikot. Portaat eivät vielä muodosta kuljettavaa korkeuseroreittiä; ne pidetään toistaiseksi turvallisesti kulkuesteinä, kunnes korkeusprofiili ja askelkohtainen liike voidaan testata.
- `game.js` luo kenttäkohtaiset WebGL-meshit ja piirtää saaret, portaat, veden ja laavan saman aktiivisen kentän renderöintipolussa.
- `publish.mjs` kopioi ympäristömoduulin buildiin.
- `asset-manifest.json` lähdetiedoston tarkistussumma päivitettiin `game.js`-muutoksen jälkeen.

Regressiohavainto ja korjaus:
- Ensimmäinen CI-ajo paljasti, että visuaaliset seinäkuoret eivät saa päätyä suoraan navigoinnin yleiseen estelistaan: se rikkoi reittisegmenttien liikkumistestit.
- Seinien visuaaliset meshit ja navigoinnin varsinaiset esteet erotettiin. Seuraava testi-ajo hyväksyi Astral Chase -testit 131/131, mutta build pysähtyi vanhentuneeseen `pupupeli/game.js` SHA-1 -merkintään.
- Tarkistussumma ja tiedostokoko päivitettiin `board-source/asset-manifest.json)-tiedostoon.
- CI-ajo 248 testaa tämän korjauksen. Myöhemmät sivusaarien estelistaa ja testivarmistusta täydentävät commitit ovat vielä oman CI-varmistuksensa tarpeessa.

Avoin ja tarkoituksella tekemättä:
- Aktiivisten Taivas/Helvetti-kenttien vesi-, laava-, saari- ja porrasvyöhykkeiden tarkat koordinaatit. Niitä ei täytetä arvauksilla: alkuperäisen karttakuvan tarkka lähdetiedosto ei ollut käytettävissä tässä työvaiheessa.
- Portaisiin liittyvä askelkohtainen korkeudenmuutos ja kuljettava navigointi.
- Selaimen WebGL-visuaalinen tarkistus ja fyysisen puhelimen kosketustestaus.

Ei tuotantojulkaisua, haarojen yhdistämistä eikä etusivumuutoksia.



## Ympäristömeshin CI-varmistus ja seuraava kenttäkohtainen vaihe 10.12.2026

GitHub Actions -ajo 48526451348 (commit `3ab9f646ac6b0ae5abe857654bcbc04a838e3f12`) päättyi onnistuneesti: `conclusion: success`. Tämä vahvistaa kyseisen commitin koko määritellyn CI-polun. Ajo ei ole selaimen visuaalinen eikä fyysisen laitteen hyväksyntä.

Tarkennus lähdekoodin todelliseen tilaan:
- Ympäristömeshit ovat nyt mukana aktiivisen Taivas/Helvetti-kentän WebGL-piirtokierrossa; aiemman kohdan väite, ettei niitä olisi liitetty draw-kutsuihin, on vanhentunut.
- Nykyinen `game.js` muodostaa kentät kuitenkin edelleen tyhjillä `waterZones`, `lavaZones`, `islands` ja `stairs` -taulukoilla. Siksi rendererissä ei vielä piirry näitä ympäristökohteita. Moduulin kyky tuottaa niitä on testattu, mutta kenttäkohtainen sisältö puuttuu.
- Taivas/Helvetti-kentän korkeusfunktio käyttää tällä hetkellä pelin nykyistä jaettua D14B/legacy-korkeusdataa. Liitutaulun `fantasyPreset('heaven'/'hell')` on olemassa oleva erillinen korkeusmallin lähde, mutta sitä ei ole vielä siirretty tai sovitettu Seikan sokkelon koordinaatistoon. Tätä ei saa tehdä oletuksena ilman sovitus- ja törmäystestejä.
- Portaiden askelmeshit ovat edelleen ei-kuljettavia esteitä, kunnes askelkohtainen Y-liike ja korkeus-aware reititys on toteutettu.

Seuraava toteutusjärjestys:
1. Säilytä sokkelon nykyinen XY-reittigeometria ja sen yksi koordinaatisto.
2. Tee erillinen, testattava sovitin Taivas/Helvetti Liitutaulun XYZ-korkeusmalleista Seikan koordinaatistoon. Tarkista rajat, korkeusnäytteet, kaltevuudet ja kentän aloitus/uloskäynti ennen runtime-kytkentää.
3. Lisää vesi-, laava-, saari- ja porrasvyöhykkeet vain karttalähteestä varmennetuilla sijainneilla. Alkuperäisen käyttäjän karttakuvan tarkkaa tiedostoa ei ole tässä työympäristössä saatavilla, joten sijainteja ei arvata.
4. Tee navigoinnin ja törmäysten testit samoilla vyöhyketiedoilla kuin renderöinti; sen jälkeen selaimen WebGL- ja Android-kosketustestit.

Rajaukset pysyvät: ei tuotantojulkaisua, ei haarojen yhdistämistä, ei etusivumuutoksia eikä deployta.

CI-ajo: https://github.com/randuxnet-coder/astral-fusion2./actions/runs/48526451348



## Valokuvasta muodostettavan Seikka-kenttäeditorin perusmoottori 10.12.2026

Lisätty kehityshaaraan:
- `games/astral-chase/seikka-photo-field-editor01.mjs`
- `games/astral-chase/seikka-photo-field-editor01.test.mjs`

Toteutettu editorimoottorin ensimmäinen toimiva kerros:
- rasterikuvan analysointi muokattavaksi ruudukkokentäksi (valoisa tai tumma kulkureitti, automaattinen Otsu-kynnys tai käyttäjän kynnysarvo);
- värisävyistä tunnistettavat vesi- ja laavaruudut;
- kentän aloitus- ja poistumispisteiden valinta sekä reitin yhteystarkistus;
- ruutujen käsin muokkaus ja reitin uudelleenvalidointi;
- valokuvan luminanssista johdettu XYZ-korkeusnäyte;
- pelattavan reitin, kulkukelpoisuusprojektion, lattia- ja seinämeshin sekä vesi-/laavapintojen muodostus;
- seinä- ja lattiameshien paloittelu WebGL:n 16-bittisten indeksien rajaan;
- lähdekuvan pikseleitä ei tarvitse ladata ulkoiseen palveluun: moottori ottaa vastaan selaimessa luetun ImageData-rasterin.

Kytkennät:
- editorimoottori lisättiin Astral Chase -runtime-buildin kopioitaviin moduuleihin;
- viisi automaattista editoritestiä lisättiin Astral Chase -testikokonaisuuteen.

Tarkka keskeneräisyys:
- tämä on kentän muodostus- ja validointimoottori, ei vielä näkyvä käyttöliittymä: valokuvan valinta, esikatselun muokkaustyökalut, korkeus-/kynnysliukusäätimet, tallennus ja editorista peliin siirtymisen painikkeet on vielä kytkettävä pelin käyttöliittymään;
- automaattinen kuvatulkinta on ehdotus, ei erehtymätön kartan ymmärtäjä. Käyttäjä tarkistaa ja korjaa reitit, aloituksen, uloskäynnin sekä vesi-/laavaluokituksen ennen kentän hyväksymistä;
- oikean valokuvan monimutkaisten perspektiivi-, varjo- ja käsin piirrettyjen merkintöjen tulkinta vaatii vielä testikuvia ja editorin korjaustyökaluja;
- selaimen WebGL- ja fyysisen Android-laitteen testit ovat tekemättä.

Editorin periaate: valokuvasta tulee muokattava ja pelattavuuden osalta validoitu XYZ-kenttä, ei taustakuva. Editorin hyväksytty kenttä käyttää Seikan samaa kenttä-, törmäys- ja reittijärjestelmää. Ei tuotantojulkaisua, haarojen yhdistämistä, etusivumuutoksia eikä deployta.


## Seikka-valokuvakenttäeditorin virheportin korjaus ja tiekartta 10.12.2026

CI-ajo 48528879904 suoritti Astral Chase -testit 135/136 PASS. Yksi testi osoitti, että seinäruutu voitiin asettaa aloitus- tai poistumispisteeksi. `setSeikkaPhotoEndpoints` validoi nyt myös sen, että molemmat päätepisteet ovat kuljettavia ruutuja (`.`); seinä-, vesi- tai laavaruudulle asetettu päätepiste hylätään ennen kentän muodostusta. Korjaus odottaa uutta CI-ajoa.

GitHubin `docs/ROADMAP.md` päivitettiin samalla Seikan valokuvakenttäeditorin työjonolla. Seuraava toteutus on näkyvä suomenkielinen käyttöliittymä nykyisen pelin sisään, ei erillinen sovellus: paikallinen kuvan valinta, ruudukon esikatselu ja korjaus, alku-/loppupisteet, kynnys- ja korkeussäädöt, reitin validointi, kentän testaus, hyväksyntä sekä paikallinen tallennus/vienti.

Nykytila: editorimoottori on kehityshaarassa; käyttöliittymä ja pelin runtime-käyttöönotto eivät ole vielä valmiit. Kuvantulkinta vaatii käyttäjän tarkistuksen. Selain/WebGL- ja fyysisen Android-laitteen testit ovat tekemättä. Ei tuotantojulkaisua, main-yhdistämistä, etusivumuutoksia eikä deployta.


## Apuikkunan rooli Seikan kenttäeditorissa — 10.12.2026

Käyttäjän täsmennyksen mukaisesti kenttäeditori hyödyntää apuikkunaa laajasti. Apuikkuna suunnitellaan editorin kontekstuaaliseksi työpariksi: se tulkitsee nykyisen kuvan/kentän analyysin, nostaa epävarmat luokitukset, selittää reitin ja pelattavuuden virheet, ehdottaa korjauksia sekä opastaa korkeuksien ja ympäristöalueiden rakentamisessa. Se voi tarjota valitulle alueelle pikatoimintoja ja linkittää apuikkunan valinnat suoraan kentän esikatseluun.

Kaikki muutosehdotukset näytetään käyttäjälle ennen soveltamista. Ei hiljaisia muutoksia; käyttäjä säilyttää suoran hallinnan, kumoamisen/palautuksen sekä erillisen kentän hyväksyntä- ja pelitestausvaiheen. Mobiilissa apuikkunan pitää olla avattava ja suljettava niin, ettei se peitä kenttää.

Tämä on nyt tiekartan vaatimus, ei valmis ominaisuus. Apuikkunan ja editorin yhteistä valinta-/esikatselukontekstia ei ole vielä toteutettu eikä testattu.


## Seikan valokuvakenttäeditorin ensimmäinen käyttöliittymä — 10.12.2026

Nykyiseen Astral Chase -pelinäkymään on lisätty Kenttäeditori-painike ja editorin avattava paneeli. Käyttäjä voi valita paikallisen kuvatiedoston (kuvaa ei lähetetä palvelimelle), muodostaa siitä muokattavan ruudukon, vaihtaa vaalean/tumman reitin tulkintaa ja kynnysarvoa, luokitella ruutuja kuljettaviksi/seinäksi/vedeksi/laavaksi, asettaa alku- ja maalipisteen, tarkistaa reitin sekä perua muutoksia. Kenttäluonnoksen voi viedä JSON-tiedostona.

Apuikkuna jakaa editorin valitun ruudun kontekstin: se näyttää ruudun luokan ja korkeusarvon, selittää miksi ruutu on tai ei ole kuljettava ja voi ehdottaa valitun ruudun muuttamista kuljettavaksi. Ehdotus ei muutu kentäksi ennen käyttäjän hyväksyntää; hyväksytty muutos menee perumishistoriaan.

Editorin rakentama kenttä käy läpi Seikan XYZ-reitti-, seinägeometria-, törmäyseste- ja vesi-/laava-alueiden muodostuksen. Se laukaisee myös paikallisen kenttäluonnostapahtuman ja tarjoaa JSON-viennin. **Tämä ei vielä kytke kenttää pelin aktiiviseksi pelimaailmaksi**, eikä JSON-vienti sisällä renderöitäviä mesh-puskureita. Pelin runtime-käyttöönotto, kentän pelitesti, laajemmat apuikkunan korjausehdotukset, oikeat valokuvatestit, selain/WebGL sekä fyysinen Android-testi ovat avoinna.

Käyttöliittymämoduuli on lisätty Astral Chase -rakennuksen kopioitaviin runtime-tiedostoihin. CI-ajo 48530167664 pysähtyi ennen julkaisuvaihetta, koska lähde-HTML:n eheystarkiste oli vanhentunut. `board-source/asset-manifest.json` päivitettiin vastaamaan uutta HTML:ää. Uusi CI-ajo 48530366341 on käynnissä; sen tulosta ei ole vielä vahvistettu. Ei tuotantojulkaisua, main-yhdistämistä, etusivumuutoksia eikä deployta.


## Seikan valokuvakentän runtime-kytkentä — 10.12.2026

Tarkistetun kenttäluonnoksen käynnistäminen on erotettu kentän rakentamisesta: editori ei siirry pelimaailmaan automaattisesti, vaan käyttäjä painaa erillistä **Käynnistä kenttätesti** -painiketta. Pelin game.js vastaanottaa testitapahtuman ja muuntaa seinä- ja lattiageometrian pelin mesh-muotoon, ottaa käyttöön vesi- ja laava-alueiden ympäristömeshit, kentän korkeuskartan, käveltävyyden sekä kentän omat liikkumisrajat. Pelaaja sijoitetaan määriteltyyn aloituspisteeseen; olemassa oleva uloskäyntitavoite toimii myös valokuvakentässä.

Korkeuskartan runtime-näytteistys käyttää erillistä seikkaRuntimeHeight-funktiota, jotta alkuperäisen Pupupeli-terrainHeight-sopimuksen regressiotesti säilyy. Vesi- ja laava-alueet välitetään navigoinnin estäviksi alueiksi ja seinäruudut törmäysesteiksi.

**Hyväksyntätila:** lähdekytkentä on toteutettu kehityshaaraan. Koko CI-ajo 48531580838 päättyi onnistuneesti: alkuperäiset testit, runtime-tarkistus, build sekä julkaisureittien tarkistus läpäistiin. Aiemmat testin odotukset alkuperäisestä terrainHeight-lähdekoodirajapinnasta säilytettiin erillisellä seikkaRuntimeHeight-näytteistyksellä. Selain/WebGL-pelitesti ja fyysinen Android-testi ovat edelleen avoinna. Ei tuotantojulkaisua, main-yhdistämistä eikä deployta.


## Apuikkunan reittikorjaus ja erillinen pelitesti — 10.12.2026

Apuikkuna voi nyt etsiä alku- ja maalipisteen välille lyhimmän ruutureitin myös seinäruutujen läpi ja ehdottaa vain reitin avaamiseen tarvittavien seinäruutujen muuttamista kuljettaviksi. Vesi- ja laavaruudut pysyvät korjausehdotuksessa esteinä. Ehdotus näytetään ennen muutosta; hyväksyminen tekee koko korjauksen yhtenä peruttavana muutoksena. Ruutukohtainen avausehdotus on edelleen erillinen.

Kentän rakentaminen ja kentän pelitesti ovat nyt erilliset toiminnot: ensin validoidaan XYZ-kenttäluonnos, vasta sen jälkeen käyttäjä käynnistää sen pelimaailmassa erillisellä painikkeella. Muokkaukset mitätöivät aiemman pelitestin hyväksyntätilan, jolloin kenttä on rakennettava uudelleen.


## UFO, lohikäärme ja hai mukana kenttäsuunnittelussa — 10.12.2026

Lisätty `seikka-actor-profiles01.mjs`: UFO (3D-ajoneuvolento, leijunta, laskeutuminen ja matkustajat), lohikäärme (lento/liito/maassa liikkuminen) ja hai (uinti, kääntyminen ja pintahyppy) ovat kentän pakolliset toimijaprofiilit. Valokuvakentän rakentaja lisää kaikki kolme profiilia ja palauttaa toimijakohtaisen valmiusarvion. Editorin tarkistusviesti kertoo, mitä kentästä puuttuu kunkin toimijan käyttöön.

Tärkeä rajaus: tämä tekee kenttärakenteesta kolmen liikkumistavan huomioivan, mutta ei väitä lento- tai uintinavigointia valmiiksi. Lohikäärmeen ja UFOn korkeustietoinen törmäystarkistus sekä lentotila/laskeutumisalueet, hain yhtenäinen syvä vesireitti ja rantasiirtymä ovat vielä toteutettavia ja testattavia vaatimuksia. Olemassa olevia Astral-malleja ja animaatiotyötä käytetään lähteinä; ei luoda rinnakkaisia korvaavia malleja.

## Kolmen hahmon yhteinen XYZ-kenttägeometria — 10.12.2026

Lisätty `seikka-actor-field01.mjs` ja liitetty se valokuvakentän rakentajaan. Kenttäluonnos sisältää nyt:
- UFOlle ja lohikäärmeelle yhteiset ilmatilan solut sekä seinien minimi-/maksimikorkeuden sisältävät lentoesteet.
- Lohikäärmeen lentokäytäväalueet kuljettavien ruutujen yhtenäisistä komponenteista.
- Haiden yhtenäiset vesistöt, niihin liittyvät rantaan siirtymisen ehdokassolut ja erillisen syvyystiedon tilan.
- Alku- ja maalipisteisiin sidotut laskeutumispaikkojen ehdokkaat, joita ei merkitä hyväksytyiksi ilman tasaisuuden ja vapaan tilan tarkistusta.

Editorin tarkistusviesti näyttää ilmatilan solujen, lentoesteiden, käytäväalueiden, laskeutumisehdokkaiden ja yhtenäisten vesistöjen määrät. Build-kopioiden luetteloon lisättiin uusi moduuli. Testit kattavat yhtenäisten vesistöjen erottelun, lentokäytävä- ja estegeometrian, laskeutumisehdokkaiden tilan sekä virheelliset korkeuskartat.

**Avoinna:** tämä on kentän yhteinen XYZ-rakenne, ei vielä valmis lentävä/uiva peliruntime. Nykyinen törmäysruntime ei vielä käsittele lentokorkeutta; hain vesistön syvyyttä ja rantasiirtymää ei ole vielä määritelty pohjakuvasta; laskeutumispaikkoja ei ole validoitu. Uuden muutossarjan CI ja selaimen/WebGL-/Android-pelitestit ovat vahvistamatta. Ei tuotantojulkaisua, main-yhdistämistä eikä deployta.


## Hahmolaajennus 10.12.2026 — kahdeksan Astral-hahmoa

Seikan yhteinen kenttäprofiili sisältää nyt kahdeksan hahmoa: UFO, lohikäärme, hai, avustaja, taikuri, pupu, kettu ja käärme. Uusia rinnakkaisia hahmomalleja ei luoda; profiilien lähteet osoittavat olemassa oleviin Astral-/Liitutaulu-malleihin ja animaatiosiltoihin.

Hahmokohtaiset kenttävaatimukset:
- UFO: jatkuva ilmatila, laskeutumisalueet ja korkeustietoinen törmäystarkistus.
- Lohikäärme: lentokäytävät, pystysuuntainen vapaa tila ja korkeustietoinen törmäystarkistus.
- Hai: yhtenäinen vesistö, syvyys ja rantasiirtymä.
- Avustaja: kuljettava maastoreitti ja vuorovaikutuspisteet.
- Taikuri: kuljettava maastoreitti, vuorovaikutuspisteet ja esiintymisalueet.
- Pupu: kuljettava reitti, kolojen sisäänkäynnit ja kerättävien kohteiden alueet.
- Kettu: kuljettava reitti ja eläinhahmon vaatima kulkuvara.
- Käärme: kuljettava matala reitti ja matalan tilan törmäystarkistus.

Toteutus: seikka-actor-profiles01.mjs määrittää kaikki kahdeksan profiilia; seikka-photo-field-editor01.mjs liittää ne kenttäluonnokseen; kenttäeditori ilmoittaa hahmojen määrän ja keskeneräiset vaatimukset. publish.mjs ajaa profiilien ja valokuvakenttäeditorin regressiotestit.

Rajaus: maastohahmojen profiilit käyttävät olemassa olevaa kuljettavan kentän reittimallia, mutta avustajan seuraaminen, taikurin esiintymistoiminnot, pupun kolot/keräily, ketun kulkuvara ja käärmeen matala törmäysmalli eivät tämän profiilipäivityksen perusteella ole vielä runtime-hyväksyttyjä. UFO:n, lohikäärmeen ja hain aiemmat avoimet puutteet säilyvät. Automaattitestit, selaintesti ja fyysisen Android-laitteen testi ovat erilliset hyväksyntäportit.

Ei tuotantoa, ei main-haaraa, ei PR-yhdistämistä.


## Hahmokohtaisen liikkeen turvarajat 10.12.2026

Lisätty `seikka-character-movement01.mjs`: yhteinen tarkistusrajapinta, joka hyväksyy liikkeen vain, jos kenttädata todistaa sen sallituksi. Se käyttää kentän XYZ-ruudukkoa, korkeuksia ja lentotilan törmäystarkistusta.

- UFO ja lohikäärme: liike tarkistetaan ilmatilan rajojen ja seinien korkeuden suhteen.
- Hai: liike sallitaan vain vesiruuduissa, ja syvyys on annettava erikseen; valokuvasta tunnistettu vesialue ei yksin todista uintisyvyyttä.
- Avustaja, taikuri, pupu, kettu ja käärme: maaliike edellyttää kuljettavaa ruutua.
- Käärme: matalan tilan vapaa korkeus on annettava, muuten liike estetään.
- Kettu: liiallinen kulkuvaran säde estetään.
- Hahmokohtaiset toiminnot tarkistetaan profiilin sallittujen toimintojen listasta; esimerkiksi pupun koloon meno ja porkkanoiden kerääminen eivät periydy ketulle tai käärmeelle.

Tämä moduuli on nyt testattu itsenäisenä liikkeen hyväksyntärajana, mutta sitä ei vielä ole kytketty kaikkiin pelin liike-inputteihin ja renderöintisilmukkaan. Siksi tämä ei vielä ole kahdeksan hahmon runtime-pelattavuuden hyväksyntä. Buildiin lisättiin moduulin kopiointi ja regressiotestit. CI:n tulos odottaa uutta ajoa.


## Hahmokohtaisen liikkeen portti peliruntimessa — 10.12.2026

Valokuvasta rakennetun aktiivisen kentän liikesilmukka käyttää nyt `seikka-character-movement01.mjs`-tarkistusta ennen jokaisen liikeaskeleen hyväksymistä. Maastohahmojen liike vaatii kuljettavan XYZ-ruudun; lohikäärmeen liike tarkistetaan kentän ilmatilan ja korkeuden mukaan. Jos tarkistusmoduuli puuttuu tai kenttädata ei todista liikettä turvalliseksi, liike estetään. Sivuttaisliikkeen yritykset tarkistetaan erikseen, joten seinän läpi ei voi liukua.

Pupun koloon meno ja porkkanoiden kerääminen tarkistetaan nyt myös hahmoprofiilin sallittujen toimintojen kautta. Kettu ei saa pupun toimintoja. Käärmeen matalan tilan vapaa korkeus puuttuu valokuvakentän datasta, joten käärmeen liike estetään tässä kenttätyypissä tarkoituksella, kunnes korkeus/kattoaineisto on määritelty. Hain uintisyvyyttä ei arvata eikä hain runtimea aktivoida. UFO:n ja lohikäärmeen täysi lento-/laskeutumisjärjestelmä ei ole tämän muutoksen perusteella valmis.

`board-source/asset-manifest.json` päivitettiin `game.js`-tiedoston SHA-1-tarkisteen ja koon osalta. Tämä on lähdekoodikytkentä; selaimen WebGL- ja fyysisen Android-laitteen testit ovat vielä erilliset hyväksyntäportit. Ei tuotantojulkaisua, main-yhdistämistä, etusivumuutoksia eikä deployta.


## Hain vesialueen syvyysdata — 10.12.2026

Kenttäeditoriin lisättiin vesiruudun manuaalinen uintisyvyyden määritys metreinä. Jokainen siniseksi tunnistettu vesiruutu saa aluksi arvon `null`; sininen väri ei siis tarkoita uintikelpoisuutta. Valittu vesiruutu voidaan määrittää erikseen (0,1–20 m), arvo kuuluu luonnoksen XYZ-kenttädataan ja vientiin, ja muutos on peruttavissa. Kun vesiruutu muutetaan toiseksi maastotyypiksi, sen syvyysarvo tyhjennetään.

Hain liikeportti lukee syvyyden kyseisen vesiruudun kenttädatasta ja estää liikkeen, jos arvo puuttuu. Yhtenäinen vesialue ilmoitetaan syvyydeltään määritellyksi vasta, kun jokaisella sen ruudulla on positiivinen syvyys. Rantaan siirtyminen, veden pinnan ja pohjan geometria sekä fyysisen hain liike/uintianimaatio ovat edelleen erillisiä jatkotöitä. Ei tuotantojulkaisua eikä laitetestausta.


## Ympäristön visuaalinen ja fysikaalinen määrittely — 10.12.2026

- Vesi on läpinäkyvä 3D-pinta: vedenalaisen pohjan ja syvyyden pitää näkyä pinnan läpi. Materiaalin läpinäkyvyys ei saa vaikuttaa törmäyksiin, uintialueeseen tai ruutukohtaiseen syvyysdataan.
- Laava on oma 3D-ympäristöelementtinsä, ei pelkkä punainen/oranssi väri. Sen tulee sisältää pinta ja syvyys/tilavuus, lämpöä säteilevä/hehkuva materiaali sekä kenttädataan sidottu vaaravaikutus ja kulun esto.
- Kuvan väri ei todista veden syvyyttä eikä laavan vaaran fysikaalista ulottuvuutta. Tuntemattomat arvot pysyvät tuntemattomina, kunnes käyttäjä määrittää tai hyväksyy ne editorissa.
- Renderöinti, törmäykset, navigointi ja hahmojen reaktiot käyttävät samaa ympäristömallia.

**Tila:** vaatimukset on kirjattu. Läpinäkyvä vesimateriaali, vedenalaisen pohjan näkyvyys sekä laavan tilavuus-/lämpömalli ja vaaravaikutus ovat toteutus- ja testausjonossa; niitä ei merkitä valmiiksi nykyisen CI:n perusteella.


## Vesitoteutuksen uudelleenkäyttö ja laava-/tulivuorijärjestelmän lähtökohta — 10.12.2026

Käyttäjän täsmennys: haialtaassa on jo veden toteutus. Seikan tulee hyödyntää tätä olemassa olevaa toteutusta; vettä ei rakenneta uudelleen. Ennen kytkentää tarkistetaan altaan läpinäkyvä pinta, vedenalaisen pohjan näkyvyys, syvyys, uinti-/törmäysrajat ja renderöintijärjestys. Valokuvakentän manuaaliset syvyysarvot liitetään tähän malliin, eikä kuvan väriä käytetä syvyystodisteena.

Laava ja tulivuorenpurkaukset rakennetaan alusta:
- Tulivuoren kartiomainen XYZ-runko, kraatterin reuna ja sisäosa sekä kraatteriin sidottu laavan lähde.
- Laavan oma kolmiulotteinen pinta/tilavuus, hehkuva materiaali, virtaava epätasainen pinta ja reunakuori; ei pelkkä väri.
- Laavavirran lämpö-, törmäys- ja navigointialueet ovat renderöinnistä erillistä kenttädataa mutta käyttävät samaa koordinaatistoa.
- Purkauksen deterministinen tilakone: esivaroitus, paineen nousu, purkaus, heitteet/savu/tuhka, laavavirran eteneminen ja jäähtyminen.
- Purkaus muuttaa kulkukelpoisuutta ja vaaravyöhykkeitä. Hahmojen pitää pystyä reagoimaan varoitukseen ja siirtymään validoiduille turvareiteille.

Tämänhetkinen koodiauditointi: seikka-environment-mesh01.mjs tuottaa laavalle vain yksinkertaisen trianguloidun pintameshin ja estemerkinnän; game.js:ssä ei löytynyt tulivuorta tai purkaustilakonetta. Näitä ei siis merkitä toteutetuiksi. Seuraava tekninen vaihe on vesialtaan toteutuksen rajapinnan auditointi ja sen jälkeen laavan/tulivuoren oma geometria- ja tapahtumarunko. Ei tuotantojulkaisua, main-yhdistämistä eikä deployta.


## Tulivuoren ja laavavirran geometriaydin — 10.12.2026

Lisätty `games/astral-chase/seikka-volcano01.mjs` ja sen testit `games/astral-chase/seikka-volcano01.test.mjs`.

Toteutettu kooditasolla: tulivuoren kartio/kraatteri/aukko; laavavirran pinta ja syvyys sekä sivukuori; segmenttikohtaiset lämpövaarat ja ei-kuljettavat tilavuusesteet; deterministinen purkauksen vaihekone, heitteiden toistettavat lähtöparametrit ja ajan mukaan laskettavat tila-/efektitiedot. Uusi moduuli ja testit kuuluvat nyt Astral Chase -buildin kopiointi- ja testilistaan.

Ei vielä toteutettu: pelin WebGL-renderöintikytkentä ja materiaalit, purkaussavu/tuhka/partikkelit, kenttäeditorin tulivuorityökalut, dynaamisen laavavirran lisääminen aktiiviseen navigointiin/törmäyksiin sekä hahmojen väistö- ja turvareittireaktiot. Haialtaan olemassa oleva vesi säilytettiin ennallaan. Fyysistä Android-laitetestiä ei ole tehty.


## Helvetti-kentän tulivuoren ensimmäinen renderöintikytkentä — 10.12.2026

`board-source/board/pupupeli/game.js` lataa nyt Seikan tulivuorimoduulin ja rakentaa Helvetti-kenttään tulivuoren kartio-/kraatterigeometrian sekä laavavirran geometrian. Kentässä näkyy ajastettu purkausvaiheistus, kraatterin hehku, heitteiden pallogeometria sekä yksinkertaistetut savu- ja tuhkapilvet. Laavavirta tulee näkyviin virtausvaiheen alkaessa ja muuttuu jäähtyessä. Tulivuori sijoitettiin sokkelon varsinaisen pääreitin sivuun, jotta se ei tuki aloitusreittiä.

**Tämän vaiheen rajat:** savun ja tuhkan muodot ovat vielä yksinkertaisia pallomaisia paikkamerkkejä; laavavirta näytetään kokonaisena virtausvaiheen alkaessa eikä sen etenemistä vielä porrasteta solmu kerrallaan. Purkauksen lämpövaaroja ei vielä kytketty pelihahmojen liikkeen estoon tai dynaamiseen reittisuunnitteluun. Haialtaan vesimateriaalia ei muutettu. Selain-/WebGL-ajotestiä ja fyysistä Android-testiä ei ole vahvistettu.


Lähdekoodin eheysmanifesti päivitettiin vastaamaan Seikka-renderöintikytkennän muutettua `board-source/board/pupupeli/game.js`-tiedostoa (SHA-1 ja tavumäärä). Aiemman CI-ajon epäonnistumisen syy oli vanhentunut manifestimerkintä, ei testien epäonnistuminen: lokissa 137 aiempaa testiä meni läpi ennen eheystarkistuksen pysäytystä. Uusi ajo tarvitaan manifestikorjauksen vahvistamiseen.


## Taivas-maailman suunnittelutavoitteet ja ensimmäinen toimitettava tavoite — 10.12.2026

**Prioriteetti 1 on saada ensin testattava maailma.** Taivaan kaikkia avoimen maailman ominaisuuksia ei rakenneta ennen ensimmäistä pelattavaa versiota. Ensimmäinen hyväksyttävä tulos on pieni mutta oikeasti käynnistyvä ja pelattava 3D-maailma, jota voidaan testata selaimessa ja myöhemmin fyysisellä Android-laitteella.

### P0 — testattava maailma
- Yksi käynnistyvä 3D-maailma ja yksi yhtenäinen kelluva saari, jossa on oikea XYZ-maasto, korkeuserot, kuljettavat pinnat, törmäykset ja turvallinen aloitus-/paluualue.
- Yksi ohjattava hahmo, toimiva kamera ja mobiiliohjaus. Hahmon liike käyttää Seikan fail-closed kenttä-/liikeporttia.
- Vähintään yksi vuorovaikutuskohde ja tavoite, jonka suorittaminen muuttaa tallennettavaa maailmantilaa.
- Ensimmäinen rajattu rakentamistyökalu, jolla pelaaja voi lisätä tai muokata 3D-maastoa/rakennelmaa. Muutos esitetään ennen hyväksyntää ja voidaan perua.
- Maailmantilan tallennus ja palautus vähintään rakennemuutokselle ja tehtävän etenemiselle.
- Yksi näkyvä, pelilogiikkaan kytketty maailmanilmiö/tapahtuma.
- Automaattitestit geometrian, törmäysten, reittien, vuorovaikutuksen ja tallennuksen osalta; erillinen selain/WebGL-pelitesti; sen jälkeen fyysinen Android-testi.

Ensimmäisessä testiversiossa käytetään yhtä hahmoa ja rajattua saarialuetta. Tämä ei tarkoita, että kahdeksan hahmon tavoite hylätään: kaikki kahdeksan pysyvät suunnittelussa mukana, mutta keskeneräisiä kykyjä ei esitetä valmiina.

### Taivaan koko tavoitejoukko

Taivas on Seikan sisäinen avoin, elävä seikkailu- ja rakentamismaailma. Mukaan kuuluvat kaikki aiemmin sovitut ominaisuudet:
- elävä taivaankaupunki asukkaineen, keskusteluineen, kauppoineen, työpajoineen, tehtävineen ja päivittäisine rutiineineen;
- lentäminen, UFO, ilmalaivat, lentävät eläimet ja pelaajan rakentamat lentolaitteet;
- uusien kelluvien saarten rakentaminen tyhjästä, saarten kasvattaminen, maaston ja korkeuden muokkaus, sillat, rakennukset, tornit, puutarhat, vesistöt sekä saarten yhdistäminen;
- luonto, kasvit, eläimet, lentävät olennot, pesät, ravintoketjut, viljely, kalastus ja reagoiva ekosysteemi;
- temppelit, salaiset huoneet, mekanismit, aarteet, pulmat ja tutkimusmatkat;
- dynaamiset tuulet, nostevirtaukset, pilvet, myrskyt, salamat, sade, revontulet, tähtisateet ja painovoiman vaihtelut;
- materiaalien kerääminen, kaupankäynti, käsityö, koneet, energiajärjestelmät ja yhteisön kehittäminen;
- portit, salaiset alueet, luolastot ja yhteydet muihin Seikan maailmoihin;
- pelaajan omien haasteiden ja rakennelmien luominen ja jakaminen;
- pysyvä maailmantila: pelaajan muutokset säilyvät, ja asukkaat, eläimet sekä luonto jatkavat toimintaansa myös pelaajan poissa ollessa ajastetun/tallennetun simulaation kautta.

### Kahdeksan hahmoa ja yhteistyö

Hahmot ovat UFO, lohikäärme, hai, avustaja, taikuri, pupu, kettu ja käärme. Jokaisella on omat liikkumis- ja vuorovaikutuskykynsä. Yhteistyötehtävät yhdistävät kykyjä: esimerkiksi lohikäärme sulattaa jäätyneen mekanismin, taikuri aktivoi sen ja avustaja rakentaa avatun reitin. Hahmomallien lähteinä käytetään Astralin olemassa olevia malleja; ei luoda rinnakkaisia korvaavia hahmoja.

### Yhteisen maailman tekninen sääntö

Renderöinti, XYZ-geometria, fysiikka, törmäykset, navigointi, hahmojen toiminnot, tehtävät ja tallennus käyttävät samaa maailmantilaa. Rakennettu silta on samalla näkyvä rakenne, kuljettava reitti ja asukkaiden käyttämä yhteys. Pelaajan muutokset ovat hyväksyttäviä, peruttavia ja tallennettavia. Astralin nykyistä 3D-liitutaulua ja kenttäeditoria hyödynnetään; Taivaasta ei tehdä erillistä projektia.

### Vaiheistus
- **P0:** testattava saari ja pelattava maailma — tärkein prioriteetti.
- **P1:** rakentamisen laajennus, resurssit, käsityö, ensimmäiset asukkaat/eläimet, tehtävät ja sää.
- **P2:** kahdeksan hahmon kyvyt ja yhteistyö, taivaankaupunki, lentävä satama, temppelit, kristalli-/myrskyalueet ja portit.
- **P3:** syvä ekosysteemi, itsenäinen ajastettu simulaatio, jaettava pelaajasisältö, laajat tapahtumat ja maailmojen yhteydet.

**Hyväksyntäraportointi:** suunniteltu, toteutettu, automaattitestattu, selain/WebGL-testattu, fyysisellä Android-laitteella testattu ja julkaistu ilmoitetaan erikseen. Buildin onnistuminen ei yksin tarkoita pelattavan maailman hyväksyntää.

Tämä merkintä on suunnitelma, ei toteutusraportti. Ei tuotantojulkaisua, main-yhdistämistä, etusivumuutoksia eikä deployta.

## Seikan ydinpäätös 10.12.2026 — kolme maailmaa ja yhteinen tehtäväketju

Käyttäjä vahvisti, että Seikan ydin muodostuu kolmesta toisiinsa liittyvästä maailmasta: maanpäällisestä maailmasta, Taivaasta ja Helvetistä. Tämä päätös korvaa aiemman Taivas-yksin-P0:n ensisijaisena ensimmäisen testiversion rajauksena.

### Ensimmäinen testattava kokonaisuus (P0)

- **Maanpinta:** pieni pelattava aloitus-/paluualue, jossa on omaa tutkittavaa sisältöä ja tehtäviä.
- **Taivas:** pieni pelattava kelluva saari, jossa on vähintään yksi todellinen kehityskohde.
- **Helvetti:** pieni pelattava vaarallinen alue, jossa on vähintään yksi tehtävä ja ansaittava erityispalkinto.
- **Maailmojen väliset siirtymät:** portit tai vastaavat reitit toimivat saman pelin sisällä; pelaajan eteneminen säilyy.
- **Yksi yhteinen tehtäväketju:** vähintään yksi tavoite vie maailmasta toiseen. Helvetistä ansaittu palkinto avaa konkreettisen Taivaan kehitysmahdollisuuden (esimerkiksi saaren kasvatus, uusi rakennus/energiaominaisuus tai lentolaitteen osa).
- **Pysyvä pelitila:** tehtävä, palkinto, avattu kohde ja Taivaassa tehty muutos säilyvät tallennuksessa ja palautuksessa.
- **Rajattu rakentaminen:** ensimmäinen rakennus-/maastomuutos hyväksytään erikseen, voidaan perua ja vaikuttaa todelliseen XYZ-maailmaan.
- **Testausportit:** automaattitestit, selain/WebGL-testi ja fyysinen Android-testi raportoidaan erikseen.

P0:ssa riittää yksi pelattava hahmo ja pienet alueet. Kaikki kahdeksan aiemmin sovittua hahmoa pysyvät tavoitteessa, mutta niiden kaikkia kykyjä ei vaadita ensimmäiseen pystyleikkaukseen.

### Maailmojen roolit ja palkintotalous

- Maanpäällinen maailma on aloituskeskus ja oma itsenäinen etenemisalue, ei pelkkä valikko.
- Taivas on rakentamisen, saarten kasvattamisen, lentämisen, asutuksen ja teknologian kehittämisen maailma.
- Helvetti on vaarallinen tutkimusmaailma, jonka harvinaiset materiaalit, energia ja piirustukset mahdollistavat uusia kehitysaskelia muissa maailmoissa.
- Helvetin palkintojen on muutettava Taivaan pelitilaa konkreettisesti. Ne eivät saa jäädä pelkiksi pisteiksi tai koristeiksi.
- Jokaisella maailmalla on myös omia tehtäviä ja palkintoja; eteneminen ei ole yksisuuntaista.

### Toteutuksen reunaehdot

Käytetään nykyisen Astral-projektin Seikka-moduuleja, Liitutaulun olemassa olevia Taivas-/Helvetti-3D-maisemia, nykyistä kartta-apuikkunaa ja kenttä-/geometriatyötä. Vesi toteutetaan haialtaan olemassa olevan veden kautta; sitä ei rakenneta uudelleen. Helvetin tulivuori/laava jatkaa omaa erillistä geometria-, tapahtuma- ja fysiikkatyötään. Kolmen maailman yhteinen tehtävä-/tallennustila liitetään näihin lähteisiin, ei erilliseksi peliprojektiksi.

### Seuraava toteutusjärjestys

1. Auditoi nykyiset maanpinnan, Taivas- ja Helvetti-alueiden lähteet ja määritä pienin yhtenäinen pelattava rajaus.
2. Määritä yksi yhteinen tehtävä-, palkinto-, resurssi- ja tallennusmalli.
3. Kytke kolme pientä aluetta saman pelin maailmansiirtymiin.
4. Toteuta yksi päästä päähän pelattava tehtäväketju, jossa Helvetin palkinto avaa Taivaan kehityksen.
5. Lisää rajattu, hyväksyttävä ja peruttava Taivaan kehitystoimi.
6. Testaa automaattisesti ja sen jälkeen selaimessa/WebGL:ssä; fyysinen Android-testi erikseen.

**Tärkeä nykytilan rajaus:** aiemmat Taivas-/Helvetti-kenttien geometria-, reitti- ja tulivuorimerkinnät kuvaavat vain niissä erikseen mainittua toteutusta. Ne eivät todista yhteistä kolmen maailman tehtäväketjua, maailmansiirtymiä, palkintotaloutta tai tallennusta valmiiksi. Näitä ei ole tässä dokumenttipäivityksessä toteutettu eikä testattu.

Ei koodimuutoksia, ei tuotantoa, ei main-yhdistämistä, ei etusivumuutoksia eikä deployta.

## Kolmen maailman lähdekoodiauditointi — 10.12.2026

Auditointi tehtiin kehityshaaran nykyisistä lähteistä. Tämä erottaa jo olemassa olevat uudelleenkäytettävät osat niistä P0-ominaisuuksista, joita ei vielä ole.

### 1. Maanpäällinen maailma

- `board-source/board/pupupeli/game.js` sisältää nykyisen pelin avoimen 3D-maaston, pelaajan, kameran, ohjaimet ja navigoinnin. Avoin maasto on nykyisen pelin oletustila.
- `board-source/board/liitutaulu/terrain-d14b.js` sisältää erillisen Liitutaulun XYZ-korkeusverkon, jossa on maasto, joki, järvi ja saari. Sen omassa lähdekommentissa todetaan, ettei maaston törmäyksiä, hydrodynamiikkaa tai geotekniikkaa simuloida.
- `observatorio/pupu-engine.mjs` sisältää `surface`-ruudukon, mutta kyseinen moottori on 2D-referenssi eikä nykyisen Seikan 3D-maanpintamaailman auktoriteetti.
- **Johtopäätös:** käyttökelpoinen 3D-aloitusmaasto ja Liitutaulun muokattava XYZ-maasto ovat olemassa, mutta niistä ei vielä muodostu tallennettavaa, tehtävillä kehittyvää Seikan maanpäällistä maailmaa. P0:ssa on valittava yksi niistä pelimaailman auktoriteetiksi ja tuotava siihen rajattu pelialue, tehtäväpiste sekä tallennettava muutos.

### 2. Taivas

- `terrain-d14b.js` sisältää `fantasyPreset('heaven')` -korkeusmallin sekä Taivaan kelluvien saarten paletin ja maaston. `terrain-d14c.js` tuo Taivas 3D -valinnan samaan Liitutaulun XYZ-renderöijään.
- `seikka-art-field01.mjs` tuottaa lisäksi Taivas-nimisen, karttakuvasta jäljitetyn kuljettavan 3D-sokkeloalueen, seinät, lattiat ja navigointiprojektion.
- Pelin `game.js` valitsee tällä hetkellä `open`-, `heaven`- tai `hell`-kentän. Taivas-valinta aktivoi sokkelokentän; se ei vielä lataa Liitutaulun `fantasyPreset('heaven')` -maastoa pelimaailmaksi.
- **Johtopäätös:** Taivaalla on kaksi erillistä uudelleenkäytettävää lähdettä (Liitutaulun kelluva XYZ-maasto ja Seikan sokkelokenttä), mutta niiden pelikäyttöä ei ole yhdistetty yhdeksi saaren rakentamis- ja etenemismaailmaksi.

### 3. Helvetti

- `seikka-art-field01.mjs` tuottaa Helvetin karttakuvasta jäljitetyn 3D-sokkeloalueen ja navigoinnin.
- `seikka-volcano01.mjs` tuottaa tulivuoren, kraatterin, laavavirran tilavuus-/estemallin ja deterministisen purkaustapahtuman.
- `game.js` rakentaa Helvetti-kentän tulivuori- ja laavameshit sekä ajastetun visuaalisen purkauksen. Aiemmin kirjattu rajaus säilyy: purkauksen lämpövaaroja ei ole vielä kytketty hahmojen liikkeen estoon tai dynaamiseen reittisuunnitteluun; laavavirran eteneminen ei vielä näy asteittain.
- Liitutaulun `fantasyPreset('hell')` on oma XYZ-korkeusmallinsa, mutta nykyinen pelin Helvetti-valinta käyttää art-field-sokkeloa ja sen tulivuorikytkentää, ei tätä Liitutaulun preset-maastoa.
- **Johtopäätös:** Helvetissä on jo peliruntimeen kytkettyä 3D-kenttä- ja tulivuorityötä, mutta ei vielä palkintoa, joka muuttaisi Taivaan tai maanpinnan pelitilaa.

### 4. Yhteinen eteneminen — P0:n suurin puuttuva osa

- Nykyisessä pelissä on rajattu keräilytavoite (porkkanat), kentän uloskäyntitavoite sekä hahmon ja maailman paikallisia tilamuuttujia.
- `observatorio/pupu-engine.mjs` serialisoi vanhan 2D-pelin kentän, pisteet ja keräilytilan. Se ei ole kolmen 3D-maailman yhteinen tallennusmalli.
- Nykyisestä Seikan `game.js`-runtime-lähteestä ei löytynyt yhteistä kolmen maailman tehtävä-/palkintomallia, maailmojen välisiä siirtymäportteja eikä Helvetin palkinnon vaikutusta Taivaan rakennelmiin tai maailmantilaan.
- Nykyinen Taivas/Helvetti-kenttävalinta vaihtaa aktiivista kenttää ohjelmallisesti; se ei vielä toteuta pelaajan maailmassa käyttämää, etenemisen säilyttävää porttia.
- **Johtopäätös:** P0:n tärkein uusi tekninen osa ei ole kolmas maisemamesh, vaan yhteinen etenemisydin: maailmatunnisteet, porttisiirtymä, tehtävätila, palkinnon myöntäminen, Taivaan kehityksen lukituksen avaus sekä validoitu tallennus/palautus.

### 5. P0:n toteutusjärjestys auditoinnin perusteella

1. Määritä yksi versionoitu ja validoitu `seikka-world-state`, joka sisältää aktiivisen maailman, avatun porttiverkon, tehtävien tilat, palkinnot/resurssit ja maailmakohtaiset kehityslukitukset.
2. Tee puhdas progression-moduuli ja automaattitestit ennen renderöintikytkentää: tehtävän ehdot, palkinnon myöntäminen vain kerran, Helvetin palkinnon kulutus/avaus Taivaassa, virheellisen tallennusdatan hylkäys sekä tallennuksen round-trip.
3. Kytke kolme pientä aluetta nykyiseen peliruntimeen: avoin 3D-maanpinta, Taivaan kelluvan saaren XYZ-presetin rajattu peliversio ja nykyinen Helvetin 3D-sokkelo/tulivuori.
4. Lisää näkyvät maailmassa käytettävät siirtymäkohteet; vaihto ei saa nollata tehtävätilaa eikä antaa pelaajan ohittaa lukittua porttia.
5. Lisää yksi päästä päähän tehtäväketju: maanpinnan vihje/piirustus → Taivaan laite/portti → Helvetin energiakomponentti → Taivaan rakennelman tai saaren kehitys.
6. Vasta tämän jälkeen laajenna rakentamista, NPC-toimintaa ja kahdeksan hahmon kykyjä.

**Arkkitehtuuripäätös:** `terrain-d14b.js`-tiedoston Liitutaulu-preset ei yksinään ole pelin tallennus- tai törmäysauktoriteetti. Sen XYZ-data pitää tuoda Seikan kenttä-/geometriakerrokseen niin, että sama hyväksytty maailmantila ohjaa renderöintiä, törmäyksiä, navigointia ja tallennusta. Vanhaa 2D-moottoria käytetään vain vertailu-/referenssidatana.

**Auditoinnin tila:** lähdetiedostot luettu ja rajapintojen nykytila tarkistettu. Tämä ei ole selain-, WebGL- eikä Android-pelitesti. Auditointi ei muuttanut pelin lähdekoodia. Ei tuotantojulkaisua, main-yhdistämistä, etusivumuutoksia eikä deployta.

## P0 progression-moduuli 01 — yhteinen maailmantila (10.12.2026)

Toteutettu erillinen renderöijästä riippumaton moduuli `games/astral-chase/seikka-world-state01.mjs` ja testit `games/astral-chase/seikka-world-state01.test.mjs`.

### Moduulin tämänhetkinen toiminta

- Versionoitu `astral.seikka.world-state.v1` -tila: aktiivinen maailma, avatut maailmat, inventaario, tehtävätilat, suoritetut toiminnot ja maailmakohtainen eteneminen.
- Uusi peli alkaa maanpinnalta. Taivas ja Helvetti ovat aluksi lukittuja.
- Maanpinnan piirustus avaa Taivaan ja antaa Taivaan portin aktivointiin tarvittavan piirustuksen.
- Maanpinnan oma siemenpalkinto säilyy erillisenä resurssina.
- Taivaan portin aktivointi avaa Helvetin.
- Helvetin ydinkomponentti voidaan ansaita vain Helvetissä.
- Ytimen asentaminen Taivaaseen kuluttaa komponentin, käynnistää Taivaan energiakoneiston ja avaa saaren kasvattamisen. Näin Helvetin palkinto muuttaa Taivaan tallennettavaa pelitilaa konkreettisesti.
- Saaren kasvatus kuluttaa maanpinnalta saadun siemenen ja kasvattaa tallennettavaa kasvutasoa.
- Maailmansiirtymät estävät lukittuun maailmaan siirtymisen.
- Toiminnot ovat maailmakohtaisia, vaativat resurssit, ne voidaan suorittaa vain kerran ja epäonnistunut toiminto ei muuta alkuperäistä tilaa.
- Tallennus/palautus käyttää versionoitua JSON-kirjekuorta; virheellinen, liian suuri tai ristiriitainen data hylätään. Tila palautetaan jäädytettynä/immutable-tyyppisenä.
- Moduuli lisättiin Astral Chasen testikomentoon ja integraation julkaisu-/kopiointilistaan.

### Automaattitestit ja rehellinen tila

Uusi testisarja sisältää kahdeksan tapausta: aloitustila, lukitut siirtymät, maanpinnan palkinnot, kolmen maailman päästä päähän -ketju, väärä maailma/puuttuva resurssi/toistotoiminto, tallennuksen round-trip, virheellisen tallennuksen hylkäys sekä epäonnistuneen toiminnon muuttumaton alkutila.

Ensimmäinen CI-ajokerta paljasti kaksi epäonnistunutta päästä päähän -testiä. Syy korjattiin erottamalla Helvetin ytimen asentamisen avaama energiakoneisto saaren varsinaisesta kasvatusvaiheesta ja tarkentamalla kasvatus-/kulutusvalidointia. Korjausten jälkeinen CI-ajo on tarkistettava erikseen; sitä ei merkitä hyväksytyksi ennen kuin GitHub Actions vahvistaa onnistumisen.

**Rajaus:** moduuli on toteutettu ja kytketty testaus-/paketointilistaan, mutta sitä ei ole vielä liitetty `game.js`-peliruntimeen, käyttöliittymään, oikeisiin porttiobjekteihin tai renderöityihin saari-/energiakoneistogeometrioihin. Ei selain/WebGL- tai fyysistä Android-testiä. Ei tuotantojulkaisua, main-yhdistämistä, etusivumuutoksia eikä deployta.

## P0-arkkitehtuuri: kolme itsenäistä maailmamoduulia (10.12.2026)

Lisätty yhteinen rajapintasopimus ja laiskasti ladattava moduulirajapinta:

- `games/astral-chase/seikka-world-contract01.mjs` — yhteinen minimisopimus ja moduulin validointi.
- `games/astral-chase/seikka-world-loader01.mjs` — lataa vain pyydetyn maailman dynaamisella importilla.
- `games/astral-chase/seikka-world-surface01.mjs` — Maanpinnan oma tila ja paikkojen/kylän kehitystoiminnot.
- `games/astral-chase/seikka-world-sky01.mjs` — Taivaan oma tila, energiakoneisto, saaren kasvu ja rakenteet.
- `games/astral-chase/seikka-world-hell01.mjs` — Helvetin oma tila, purkaukset, luolat ja ydinkomponentti.

Jokainen maailmamoduuli riippuu vain yhteisestä sopimuksesta. Maailmat eivät tuo toistensa toteutuksia staattisina riippuvuuksina. Loader tuo ajonaikaisesti vain valitun maailman. Yhteinen etenemistila (`seikka-world-state01.mjs`) säilyy erillisenä koordinaattorina, eikä maailmakohtaisia ominaisuuksia pidä lisätä siihen, jos ne kuuluvat yksittäisen maailman sisäiseen tilaan.

### Erillinen kehitys ja testaus

Lisätty omat testit:
- `seikka-world-surface01.test.mjs`
- `seikka-world-sky01.test.mjs`
- `seikka-world-hell01.test.mjs`
- `seikka-world-contract01.test.mjs`

Pakettikomentojen rajaus:
- `npm run test:seikka:surface`
- `npm run test:seikka:sky`
- `npm run test:seikka:hell`
- `npm run test:seikka:contract`
- `npm run test:seikka:all`

Näin yhden maailman ominaisuusmuutoksen ensitestaus voidaan ajaa vain kyseisen maailman omalla testikomennolla. Yhteinen sopimus ja koko Seikan integraatio ajetaan erikseen ennen yhdistämistä. Julkaisupaketin kopiointilistaan lisättiin moduulit, mutta tuotantoon ei julkaistu.

**Nykyinen raja:** nämä ovat toimivia itsenäisiä domain-/etenemismoduuleja ja testirajoja, eivät vielä kolmen maailman täydellisiä renderöinti-, maasto-, fysiikka- tai käyttöliittymäpaketteja. Seuraava vaihe on erottaa myös kunkin maailman kentän luonti ja runtime-adapteri omiin moduuleihinsa ja kytkeä ne yhteisen maailman elinkaarirajapinnan kautta. Nykyisiä Liitutaulun XYZ-maisemia, Helvetin tulivuorimoduulia ja vesijärjestelmää käytetään lähteinä; niitä ei korvata.

Ei tuotantojulkaisua, main-yhdistämistä, aloitussivumuutoksia eikä deployta.

## P0-runtime-eriytys: maailmojen omat runtime-adapterit (10.12.2026)

Lisätty maailmojen elinkaari- ja runtime-sopimus:

- `games/astral-chase/seikka-world-runtime-contract01.mjs`
- `games/astral-chase/seikka-world-runtime-loader01.mjs`
- `games/astral-chase/seikka-world-runtime-surface01.mjs`
- `games/astral-chase/seikka-world-runtime-sky01.mjs`
- `games/astral-chase/seikka-world-runtime-hell01.mjs`

Jokaisella runtime-adapterilla on erilliset `build`, `mount`, `unmount`, `dispose`, `getState` ja `setState` -rajapinnat. Yhteinen host tarjoaa vain maailman liittämisen/irrottamisen; se ei omista maailmakohtaista geometriaa tai sääntöjä. Runtime-loader lataa valitun adapterin dynaamisella importilla.

- **Maanpinta:** vastaanottaa olemassa olevan Astral XYZ-maaston provider-adapterina. Tämä säilyttää nykyisen Liitutaulun maastolähteen; selaimen globaalia maastokoodia ei kopioida tai korvata.
- **Taivas:** rakentaa oman 3D-kentän olemassa olevasta Seikan art-field-geometriasta ja annetuista XYZ-korkeustiedoista.
- **Helvetti:** rakentaa oman kentän sekä käyttää nykyistä tulivuori-/laavamoduulia. Muiden maailmojen runtimeja ei tuoda sen mukana.

Lisätty runtime-testisarja `seikka-world-runtime01.test.mjs` ja komento `npm run test:seikka:runtime`; se liitettiin `test:seikka:all`-kokonaisuuteen. Testit kattavat erillisen rakentamisen, host mount/unmount -elinkaaren, maailmakohtaisen tilan validoinnin ja tuntemattoman maailman hylkäyksen. Paketointilistaan lisättiin runtime-moduulit.

**Rajat:** tämä erottaa kentän rakennus-/runtime-adapterit ja elinkaaren, mutta ei vielä kytke niitä aktiiviseen `game.js`-pelisilmukkaan, kameran ohjaukseen, pelaajan siirtoon, UI-portteihin tai tallennuksen käyttöliittymään. Maanpinnan adapteri tarvitsee vielä peliruntimen tarjoaman yhteensopivan XYZ-terrain providerin. Taivaan ja Helvetin kenttärakennus käyttää olemassa olevia Seikka-geometrioita, mutta browser/WebGL- ja Galaxy A16 -testit ovat tekemättä.

CI-ajo käynnistyi uusille committeille; hyväksyntää ei kirjata ennen kuin testit ja koko työnkulku valmistuvat. Ei tuotantojulkaisua, main-yhdistämistä, aloitussivumuutoksia eikä deployta.


## Seikan maailmasession koordinointi — 2026-12-10

Lisätty `games/astral-chase/seikka-world-session01.mjs`, joka yhdistää valitun maailman runtime-adapterin ja yhteisen kolmen maailman etenemistilan. Session vastuulla ovat:
- vain valitun maailman lataaminen ja liittäminen hostiin;
- lukittujen maailmojen siirtymien estäminen ennen nykyisen maailman irrottamista;
- nykyisen maailman irrotus ja uuden liittäminen sekä palautusyritys, jos uuden maailman liittäminen epäonnistuu;
- maailmakohtaisten paikallisten tilojen säilyttäminen erillään yhteisestä quest-/palkintotilasta;
- yhteisten tehtävien palkintojen synkronointi vastaavan maailman paikalliseen tilaan (Helvetin energiasydän -> Taivaan energiavoimala; saaren kasvatus);
- session tallennus ja palautus skeema- ja maailmakohtaisella validoinnilla.

Testitiedosto `seikka-world-session01.test.mjs` kattaa valitun maailman lataamisen, lukitun siirtymän, Surface -> Sky -> Hell -> Sky -tehtäväketjun, palkinnon vaikutuksen Taivaaseen sekä session tallennuksen/palautuksen ja virheellisen tallenteen hylkäyksen. Komento `npm run test:seikka:session` sisältyy `test:seikka:all)-kokonaisuuteen.

**Rajaus:** Session koordinaattori ja runtime-adapterit ovat vielä erillään nykyisen `pupupeli/game.js)-käynnistyksen maailmavalitsimesta. Nykyinen pelikäynnistys rakentaa Taivas- ja Helvetti-kenttiä edelleen ennakkoon; siksi laiska runtime-lataus ei ole vielä todistettu varsinaisessa pelissä. Seuraava integraatiovaihe korvaa tämän ennakkorakennuksen valitun maailman asynkronisella latauksella ja kytkee hostin nykyiseen renderöinti-/törmäys-/navigaatiorajapintaan. Selain/WebGL- ja fyysinen Android-testaus ovat edelleen tekemättä.

Tuotantoa, päähaaraa tai aloitussivua ei muutettu.


## Moninpelin tiekarttapäätös — 10.12.2026

Moninpeli lisättiin Astralin ROADMAP.md-tiekarttaan vaiheina MP0–MP3. Periaate on yksi auktoritatiivinen, palvelimella validoitu huonetila, mutta maailmojen renderöinti ja käyttöliittymä säilyvät erillisinä asiakaspuolen moduuleina. Vain aktiivisen maailman runtime ladataan.

- MP0: versionoidut huone-, pelaaja-, rooli-, revisio- ja komentorajapinnat sekä virheellisten, toistettujen ja vanhentuneiden pyyntöjen testit.
- MP1: yksityinen kutsuhuone kahdelle pelaajalle, yhteinen tehtäväketju, synkronoidut liikkeet ja vuorovaikutukset, yhteyden katkeaminen ja takaisin liittyminen.
- MP2: yhteisrakentaminen, omistajan oikeudet, muutoshistoria ja kahdeksan hahmon yhteistyö.
- MP3: suuremmat yhteisöt ja pysyvät jaetut maailmat vasta kuormitus- ja turvallisuustestien jälkeen.

Ensimmäiseen verkkopeliversioon ei kuulu julkinen matchmaking, avoin keskustelu, äänen tallennus, puheentunnistus eikä ääniohjaus. Ei evästepohjaista seurantaa. Yksinpeli säilyy käynnistettävänä ja tallennettavana ilman verkkoyhteyttä.

Moninpeli on tässä vaiheessa suunniteltu ja tiekarttaan kirjattu, ei toteutettu verkkotoiminnoksi. MP1:n aloitusportti on nykyisen yksinpelin runtime-integraatio ja tallennuksen/maailmansiirtymien hyväksyntä. Tuotantoa, päähaaraa, aloitussivua tai julkaisuja ei muutettu.


## Moninpelin MP0-sopimus — 10.12.2026

Lisätty versionoitu moninpelin tietosopimus tiedostoon games/astral-chase/seikka-multiplayer-contract01.mjs. Se määrittelee yksityisen huoneen, omistajan ja osallistujien roolit, enintään kahdeksan osallistujaa sekä versionoidut komentoviestit. Mukana on komentojen järjestysnumeron, maailman revision, huoneen, pelaajan, roolin ja duplikaattitunnisteen validointi.

Erillinen testisarja games/astral-chase/seikka-multiplayer-contract01.test.mjs tarkistaa huoneen rakenteen, virheelliset osallistujat, viestikoon, vanhentuneen revision, toistetun komennon, katkenneen yhteyden ja roolien oikeudet. Komento npm run test:seikka:multiplayer lisättiin erilliseksi ja liitettiin test:seikka:all-kokonaisuuteen. Sopimus lisättiin myös Astral Chase -paketointilistaan.

**Tärkeä rajaus:** tämä on MP0:n versionoitu protokolla- ja validointiperusta, ei verkkopalvelin eikä toimiva moninpeli. Tunnistautuminen, kutsulinkit, verkkoyhteys, palvelinpuolen auktoritatiivinen fysiikka, viestien lähetys, reaaliaikainen synkronointi ja yhteyden palautus ovat vielä toteuttamatta. Asiakkaan validointi ei korvaa palvelimen tarkistuksia.

Moninpelin MP1-portti pysyy: ensin nykyisen yksinpelin runtime liitetään pelin käynnistykseen, ja maailmansiirtymät sekä tallennus hyväksytään automaatti-, selain- ja laitetesteissä. Ei tuotantojulkaisua, main-yhdistämistä, aloitussivumuutoksia eikä deployta.

## Varsinaisen pelikäynnistyksen laiska kenttälataus — 10.12.2026

Aktiivisen pelin kenttärakennus siirrettiin lähdetiedoston sijasta Astral Chase -paketoinnin build-patchiin. Tämä säilyttää board-source/board/pupupeli/game.js-lähteen ja sen asset-manifest.json-SHA-tarkistuksen muuttumattomana. Build-patch poistaa Taivas- ja Helvetti-kenttien ennakkorakennuksen ja kytkee kaikki kolme runtime-adapteria pelin maailmavalitsimeen.

- Maanpinta valitsee surface-runtime-adapterin ja antaa sille nykyisen Liitutaulun XYZ-korkeusfunktion, maastoverkon ja rajat provider-adapterina.
- Taivas valitsee sky-runtime-adapterin ja rakentaa kentän vasta Taivas-valinnan yhteydessä.
- Helvetti valitsee hell-runtime-adapterin ja rakentaa kentän, tulivuoren sekä laavavirran vasta Helvetti-valinnan yhteydessä.
- Valittu runtime liitetään pelin hostiin mount/unmount-elinkaaren kautta. Rakennetut runtime-instanssit pidetään pelisession muistissa, joten saman maailman uudelleenvalinta ei rakenna niitä uudelleen.
- Valokuvakentän aktivointi irrottaa aktiivisen maailman runtime-instanssin vasta kenttäluonnoksen perusvalidoinnin jälkeen.
- Tulivuoren purkaus käyttää moduulin muodostamaa omaa venttiä ja determinististä tapahtumaa.
- Build-patch tarkistaa muokatun pelitiedoston JavaScript-syntaksin ja hylkää muutoksen, jos lähdekoodin ankkurit eivät vastaa odotettua rakennetta.

**Todennettu:** CI-ajo 48560193548 läpäisi koko build- ja reittitarkistuksen. Seikka-testiryhmät: Surface 2/2, Sky 2/2, Hell 2/2, sopimus 1/1, moduulit/tila 13/13, runtime 5/5, session 4/4 ja moninpeli 5/5. Astral Chase -alkuperäistestit 137/137 ja erillinen lisätestiryhmä 126/126. Paketointitesti raportoi ASTRAL-CHASE-INTEGRATION01 PASS. CI:n reitti- ja offline-build-vaihe valmistui onnistuneesti. Tämä on automaattinen build-/testitulos, ei selain- tai laitehyväksyntä.

**Avoinna:** runtime-adapterit ja niiden mount/unmount-elinkaari on nyt kytketty nykyiseen maailmavalitsimeen, mutta seikka-world-session01.mjs-koordinaattoria ei vielä käytetä pelin tehtävissä, etenemisen tallennuksessa tai lukittujen porttien hallinnassa. Tehtäväpalkintojen näkyvät vuorovaikutukset ja session tallennus käyttöliittymään ovat seuraava vaihe. Renderöinnin ja törmäysten selain/WebGL-tarkistus sekä fyysinen Samsung Galaxy A16 -testi ovat tekemättä.

Ei tuotantojulkaisua, main-yhdistämistä, aloitussivumuutoksia eikä deployta.

## Session tallennuksen paikallinen adapteri — 10.12.2026

Session-koordinaattoriin lisättiin eksplisiittinen selainvaraston adapteri:
- `saveToStorage(storage)` tallentaa validoidun session JSONin annettuun Storage-yhteensopivaan kohteeseen.
- `restoreFromStorage(storage)` palauttaa session tai antaa `null), jos tallennetta ei ole.
- Oletusavain on `astral.seikka.session.v1`; avaimen voi vaihtaa koordinaattoria luotaessa.
- Adapteri ei käytä evästeitä, analytiikkaa eikä verkkopyyntöjä.
- Palautuksen virhetilanteessa aiempi session etenemistila ja maailmakohtaiset tilat palautetaan, jos runtime-liittäminen epäonnistuu.

Lisätestit kattavat tallennuksen/palautuksen, tyhjän tallennuspaikan, virheellisen JSONin sekä puuttuvan Storage-rajapinnan. Muutos on session API:n ja sen testien tasolla: **pelikäynnistyksen automaattista tallennus-/palautuskytkentää ei vielä merkitä tehdyksi**. Seuraava vaihe on kytkeä tämä adapteri todelliseen käynnistykseen ja tehtävien vuorovaikutuksiin niin, että lukitut portit avautuvat vain pelissä ansaituilla palkinnoilla.


## Pelikäyttöön tarkoitettu session-sovitin — 10.12.2026

Lisättiin `seikka-world-game-session01.mjs`, joka tarjoaa pelille rajatun käyttöliittymän session koordinaattoriin:
- `start()` palauttaa tallennetun session tai käynnistää uuden Maanpinnalta.
- `enterWorld(id)` käyttää koordinaattorin lukitus- ja runtime-tarkistuksia.
- `completeAction(id)` välittää tehtävätoiminnon koordinaattorille ja tallentaa vasta onnistuneen tilasiirtymän jälkeen.
- `onChange` välittää tilannekuvan käyttöliittymälle; `onError` vastaanottaa epäonnistumiset.
- Tallennusrajapinta annetaan sovittimelle eksplisiittisesti. Evästeitä, analytiikkaa tai verkkopyyntöjä ei lisätä.

Sovitin kopioidaan Astral Chase -rakennukseen ja sen testit ovat mukana `test:seikka:all`-ketjussa. **Tämä on pelisession sovitin, ei vielä näkyvä tehtäväkäyttöliittymä eikä aktiivisen kenttävalitsimen korvaus.** Seuraava toteutusaskel on kytkeä sovitin pelin käynnistykseen, kenttävalitsimeen ja pelaajan saavutettaviin tehtävätoimintoihin; lukittuja maailmoja ei pidä näyttää avattuina ennen palkintoa.

## Pelisession kytkentä aktiiviseen peliin — 10.12.2026

Edellisen kohdan avoin tehtävä on nyt toteutettu kehityshaaran build-patchissa:

- Pelin käynnistys luo seikka-world-game-session01.mjs-sovittimen ja palauttaa tallennetun session tai aloittaa Maanpinnalta.
- Nykyinen Taivas/Helvetti/Maanpinta-valitsin kulkee nyt session enterWorld-rajapinnan kautta. Lukitut maailmat näkyvät pois käytöstä olevina; valinta ei voi ohittaa etenemistilan lukituksia.
- Session runtime välittää rakennetut maailman assetit nykyiselle pelirenderöijälle hostin mountWorld-kutsun kautta. Sama aktiivinen kenttä asetetaan pelaajan törmäys-, navigointi- ja karttakytkentöjen käyttöön.
- Pelinäkymään lisättiin kokoontaitettava suomenkielinen **Seikkailun tehtävät** -paneeli. Se näyttää aktiivisen maailman tehtävät ja resurssit sekä antaa etenemistilan validoimat tehtävätoiminnot.
- Tehtävän tai maailmanvaihdon tila tallennetaan vasta hyväksytyn tilasiirtymän jälkeen eksplisiittisesti annettuun localStorage-adapteriin. Sivun pagehide tallentaa tilan sulkematta runtimea, jotta selaimen takaisin-/eteenpäin-välimuisti ei jätä palautettua sivua käytöstä.
- Tallennus ei käytä evästeitä, analytiikkaa eikä verkkopyyntöjä. Yksinpelin tallennus toimii paikallisesti.

**Tärkeä pelillinen rajaus:** tehtäväpaneelin toiminnot päivittävät nyt oikeaa, validoitua ja tallennettavaa etenemistilaa. Piirustuksen, siemenen ja energiaytimen fyysiset 3D-kohteet, niiden lähestymiseen perustuvat vuorovaikutukset sekä porttien näkyvät maailmakohteet eivät vielä ole valmiita. Paneelin tehtäväpainikkeet ovat tämän vaiheen eksplisiittisiä etenemistoimintoja, eivät väite siitä, että esineiden poiminta olisi jo toteutettu maailmassa.

**Automaattinen hyväksyntä:** Astral CI run 48571727961 — kaikki vaiheet PASS, mukaan lukien runtime/build-tarkistukset, koko alkuperäinen testi- ja build-ketju, Astral Chase -integraation tarkistukset, julkaisureittien staattiset tarkistukset ja offline-HTML:n mittaus.

- Commit: 463478ec5536b21d035bd5ecbf74ca7beaa217f7
- CI: https://github.com/randuxnet-coder/astral-fusion2./actions/runs/48571727961
- Muutokset ovat vain haarassa feature/seikka-first-field-preservation01.
- Alkuperäistä board-source/board/pupupeli/game.js-lähdettä ei muokattu; integraatio tehdään build-patchissa.
- Selain-/WebGL-visuaalista testiä, kahden selaimen testiä tai fyysistä Samsung Galaxy A16 -testiä ei ole tehty.
- Ei tuotantojulkaisua, päähaaraan yhdistämistä, etusivumuutoksia eikä Vercel-deployta.

**Seuraava toteutus:** korvataan tehtäväpaneelin suorat etenemistoiminnot maailmassa sijaitsevilla 3D-kohteilla ja vuorovaikutuksilla. Sen jälkeen testataan todelliset porttisiirtymät, tallennuksen palautus ja liikkeen/törmäysten toiminta selaimessa sekä fyysisellä Android-laitteella.

## Maailman 3D-kohteet ja lähivuorovaikutus — 10.12.2026

Seuraava pelillinen askel on nyt toteutettu kehityshaaran build-patchissa:

- Uusi `seikka-world-interaction01.mjs` sijoittaa aktiivisen maailman tehtäväkohteet navigointikentän saavutettaville soluille. Kohteiden sijainti ei ole satunnainen eikä kohteita sijoiteta seinien tai esteiden sisään.
- Kohteiden sijainnit säilyvät saman maailman sisällä tehtävän etenemisen jälkeen. Uuden maailman lataus luo sen omat kohteet.
- Piirustus, taivaansiemen, portin ohjain, energiavoimalan ydinpaikka, saaren kasvualusta ja Helvetin energiaydin näkyvät nyt maailmassa 3D-hohtopalloina.
- Tehtäväpaneelin toiminto on käytettävissä vasta, kun pelaaja on fyysisesti kohteen 1,25 yksikön lähietäisyydellä. Pelkkä paneelin avaaminen tai kaukaa painaminen ei hyväksy tehtävää.
- Vuorovaikutuksen hyväksyntä tarkistaa aktiivisen maailman, kohteen olemassaolon, tehtävän keskeneräisyyden ja etäisyyden ennen kuin se kutsuu etenemistilan toimintoa.
- Kohteiden sijoitus ja vuorovaikutuksen etäisyyslogiikka ovat erillisessä testattavassa moduulissa; sen testit lisättiin Seikan täyteen testiketjuun. Build-patchiin lisättiin tarkistukset, jotka estävät objektien renderöinnin tai lähivuorovaikutuksen puuttumisen huomaamatta jäämisen.

**Rajoitukset:** kohteet ovat tässä vaiheessa yksinkertaisia 3D-palloja, eivät vielä lopullisia mallinnettuja esineitä tai animaatioita. Vuorovaikutus tehdään tehtäväpaneelin kohdepainikkeella, kun pelaaja on lähellä; erillistä yleistä toimintanäppäintä tai kosketusnäytön poimintapainiketta ei ole vielä lisätty. Kohteiden sijoittelu käyttää nykyisen kentän saavutettavia soluja, ei käsin suunniteltuja tarinallisia kiintopisteitä.

- Uusi moduuli: `games/astral-chase/seikka-world-interaction01.mjs`
- Testi: `games/astral-chase/seikka-world-interaction01.test.mjs`
- Testikomento: `npm run test:seikka:interaction`
- Muutokset vain haarassa `feature/seikka-first-field-preservation01`.
- CI-ajot tälle kokonaisuudelle ovat käynnissä; PASS-tilaa ei vielä kirjata.
- Selain-/WebGL-visuaalista testiä tai fyysistä Samsung Galaxy A16 -testiä ei ole tehty.
- Ei tuotantojulkaisua, päähaaraan yhdistämistä eikä aloitussivumuutoksia.

**Seuraava vaihe:** tarkistetaan ensin CI:n tulos ja korjataan mahdolliset regressiot. Sen jälkeen lisätään kohteille selkeät 3D-mallit, kosketusnäytön lähivuorovaikutus sekä kohteiden sijoittelun ja törmäysten visuaalinen tarkistus.


## Kevyt moninpelipalvelu MP0 — paikallinen huonetesti — 10.12.2026

Toteutettu erilliseen kehityshaaraan `feature/seikka-first-field-preservation01`:

- `seikka-multiplayer-contract01.mjs` säilyy versionoidun huone- ja komentoprotokollan validointikerroksena.
- Uusi `seikka-multiplayer-local-room01.mjs` tarjoaa muistissa toimivan testipalvelimen: yksityisen huoneen luonti, pelaajan liittyminen, roolit, komennon järjestys/revisio, duplikaattien hylkäys, tapahtumakuuntelijat sekä poistuminen.
- Uusi `seikka-multiplayer-local-room01.test.mjs` testaa kahden pelaajan komentovuoron, vanhentuneen ja toistetun komennon hylkäyksen, katsojan oikeusrajan, rakentajaroolin, poistumisen ja huoneen sulkemisen.
- `test:seikka:multiplayer` ajaa nyt sekä protokollasopimuksen että paikallisen huonetestin; testi sisältyy jo `test:seikka:all`- ja `test:astral-chase`-ketjuun.

**Tarkka rajaus:** tämä on paikallinen, deterministinen MP0-testipalvelin, ei vielä verkkopalvelu. Ei WebSocket-/HTTP-yhteyttä, käyttäjätilejä, autentikointia, palvelinpersistenssiä, Vercel-funktioita eikä pelin UI-/runtime-kytkentää. Fysiikan ja pelimaailman tilan auktoriteetti pysyy pelimoottorissa; tässä testataan vain huoneen ja komentoviestien sopimusta.

Muutokset:
- `games/astral-chase/seikka-multiplayer-local-room01.mjs`
- `games/astral-chase/seikka-multiplayer-local-room01.test.mjs`
- `package.json`

Commitit:
- `ee52b29dd322d9766fc74dacaac04d63f1d9be38` — paikallinen huonehosti
- `fd41698a5f431167fa5f22860f77c1489e5b72e6` — testit
- `d7b9e06df72b01283f0cbbefaecd4f4737cc702c` — testikomentoketjun päivitys

GitHub Actions -ajot näille kolmelle commitille käynnistyivät; viimeisimmän commitin ajo on vielä kesken: https://github.com/randuxnet-coder/astral-fusion2./actions/runs/48615899620. PASS-tulosta ei kirjata ennen valmistumista.

Ei tuotantojulkaisua, main-yhdistämistä, aloitussivumuutoksia eikä deployta. Selain-/kahden laitteen moninpelitesti ja Samsung Galaxy A16 -testi ovat tekemättä.

**Seuraava portti:** hyväksy ensin MP0:n automaattitestit. Vasta sen jälkeen suunnitellaan MP1:n oikea verkkotransportti ja kahden erillisen selaimen huonetesti; tähän paikalliseen testipalvelimeen ei lisätä verkkoyhteyttä huomaamatta.

## Astralverse-esikatselujulkaisu — 10.12.2026

Seikan ensimmäisen kentän 3D-kohteet ja lähivuorovaikutus on paketoitu samaan Astral-projektiin ja julkaistu erillisenä Vercel Preview -versiona.

- Kehityshaara: `feature/seikka-first-field-preservation01`
- Commit: `8974b40706f6d8f43aeb55e14c8be3501ae2c851`
- GitHub Actions CI run #459: `48627587478` — build/test-työ onnistui; kaikki kahdeksan työvaihetta PASS.
- Vercel deployment: `dpl_5gtjz2e2GhiqzzBJdXgdS9iYmE2Y` — READY, preview.
- Esikatselun URL: https://astral-fusion2-alfa-1luj2do5x-randuxnet-4977.vercel.app/
- Etusivun HTTP-tulos 200; Astral Chase -pelireitin HTTP-tulos 200; /aloita/ palauttaa saman etusivun HTTP 200.
- Etusivun Astral Chase -kortti on näkyvä. Pelisivun HTML sisältää kenttävalinnat Taivas, Helvetti ja Avoin maasto. Pelin game.js sekä Seikan runtime-loader ja 3D-kohteiden visuaalimoduuli palautuvat HTTP 200.
- Tavallisessa preview-osoitteessa Vercel Insights -seuranta ei käynnisty; preview-testiseuranta vaatisi erillisen `analyticsTest=1`-parametrin, jota ei käytetty. Evästeitä ei lisätty.
- Vercel asetti previewn noindex-tilaan. Tuotantoalias ja tuotantojulkaisu pysyivät ennallaan.

**Avoinna:** HTTP-reittien tarkistus ei ole selaimen visuaalinen/WebGL-testi eikä kosketustesti. Fyysistä Android-/Samsung Galaxy A16 -testiä ei ole tehty. Pelin maailmanvalitsimen toiminta ja 3D-renderöinti on vielä käyttäjän testattava previewssä.

**Julkaisuraja:** `main` ja tämä kehityshaara ovat erkaantuneet (mainista 570 commitia edellä ja 36 commitia jäljessä). Niitä ei yhdistetty eikä tuotantoa vaihdettu. Tuotantojulkaisu vaatii erillisen, tarkistetun integraation nykyiseen main-haaraan.


## Seikan yksinpelin pupu ja kahden ketun paikallinen AI — 10.12.2026

Toteutus lisätty vain kehityshaaraan `feature/seikka-first-field-preservation01`:

- Pelaajan oletushahmo vaihdetaan Pupuksi.
- Pelimaailmaan luodaan kaksi erillistä kettua: ensimmäinen seuraa pupun sijaintia, toinen ennakoi liikesuuntaa ja hakeutuu sivustalle.
- Molemmat ketut liikkuvat samalla paikallisella, deterministisellä X/Z-simulaatiolla; verkkopyyntöjä tai Python-palvelinta ei käytetä.
- Ketut käyttävät olemassa olevaa ketun 3D-mallia. Renderöintisilmukka piirtää molemmat AI-hahmot.
- Lisätty neljä automaattitestiä: roolit/oletushahmo, kahden ketun takaa-ajo, sivustalta ennakointi ja deterministisyys/pelialueen rajat.
- Testit liitetty `test:seikka:all`- ja `test:astral-chase`-ketjuihin.

Muutetut tiedostot:
- `games/astral-chase/actor-simulation.mjs`
- `games/astral-chase/actor-simulation.test.mjs` (uusi)
- `package.json`
- `experiments/ASTRAL-CHASE-INTEGRATION01/publish.mjs`

Commitit: `ae13fd41346beeb2635a9a051646e628a0f67527`, `e7ca08437ff1e6c4038e109adfc649b050d6bdb2`, `dfd1e590514f691d722ce0bbc4d9d30a4debefac`, `4bbd9e0868edb9f8afa9732b3d5303ec95a2e092`.

GitHub Actions run `48643078203` on commit `4bbd9e0868edb9f8afa9732b3d5303ec95a2e092` käynnistyi; hyväksyntää ei kirjata ennen kuin build ja testiketju valmistuvat.

**Avoinna:** kahden ketun AI:n selain-/WebGL-visuaalinen tarkistus, pupun kosketusohjaus, Taivas- ja Helvetti-siirtymien pelaajatestaus sekä fyysinen Android-testi ovat tekemättä. Tämä muutos ei ole tuotantojulkaisu eikä muuta päähaaraa, aloitussivua tai palautuspisteitä.


### QA-täsmennys — kahden ketun toteutus

Astral CI run `48643078203` ajoi `test:astral-chase`-ketjun läpi, ja uusi `test:seikka:fox-chase` raportoi 4/4 PASS. Myös alkuperäinen PUPU-testiryhmä raportoi 137/137 PASS. Koko build-työ epäonnistui myöhemmässä, Seikan muutoksista erillisessä lähde-eheyden tarkistuksessa: `board-source/verify.cjs` ilmoitti `SHA mismatch pupupeli/game.css`. Build pysähtyi ennen Astral Chase -build-patchin suorittamista, joten generoitu pelipaketti ei ole vielä varmennettu.

Lisätty lisäksi `experiments/ASTRAL-CHASE-INTEGRATION01/two-fox-runtime-integration.test.mjs`, joka tarkistaa build-patchin lähdeankkurit sekä pupun oletusohjauksen ja molempien kettujen renderöintikytkennän. Testi ja build-patchin `node --check` lisättiin `test:seikka:fox-chase`-komentoon; tälle myöhemmälle päivitykselle ei ole vielä saatu erillistä Actions-ajoa.

Ei korjattu `game.css`-tiedostoa eikä sen manifestia, koska ne eivät kuulu tähän muutokseen ja niiden muuttaminen voisi rikkoa aiemman lähdesuojauksen. Selain-, kosketus- ja laitetestaus ovat edelleen avoinna.
