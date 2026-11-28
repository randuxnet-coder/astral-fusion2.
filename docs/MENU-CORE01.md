# MENU-CORE01 – valikkoinventaario ja toteutussuunnitelma
28.11.2026 · luonnos käyttäjän hyväksyttäväksi · sovelluskoodi ennallaan

Lähde: fix/actor05c-camera-frame @ a9ee1bdff17fa26b1bdc1116436afedebbe3068e. Tämä inventaario on lähdekoodin staattinen katselmus, ei täydellinen generoitu DOM- tai käyttötestikartoitus. Ei rinnakkaista työjonoa: ROADMAP.md / ACTOR-UI, prioriteetti 03.

## 1. Kartoitettu nykyinen rakenne

| Nykyinen omistaja / tiedosto (board-source/board/liitutaulu ellei toisin) | Nykyiset ohjaimet | Siirtosuunnitelma |
|---|---|---|
| 02cz-3d.js, camera-navigation-d08e.js | board-3d-choice, board-3d-toggle, camera-nav-toggle/bar, vapaa kamera, sormi/gyro, silmät, kohdistus | 2D/3D erillinen katselutapavalinta; Kamera sisältää katselusuunnat, vapaan kameran, seurannan, silmät, gyro ja asetukset. |
| 02cz-3d.js | cz-dock, cz-panel, b5-dock-content, 2D/3D työkalut, värit, viivat, muodot, leikkaus, pintaan sovitus, undo/redo | Muokkaa; yksi paneeli, samat native-käsittelijät, kontekstikohtaiset pikakomennot. Leikkaus ja tasot muokkaus-/katselutilan mukaan, ei rinnakkaisia XYZ-maailmoja. |
| 02cz-3d.js, magnet-xyz-b13c7.js, anchor-drag-b13c10.js, recent-five-b13c9.js | Magneettitila, ankkurit ja pisteet | Muokkaa / Magneetti; reittien magneettikytkentä käyttää samaa moottoria. |
| k055g-tools.js | AstralToolMode, k055j-bar, k055g-panel, N3-ryhmät, XYZ-muunnos, räjäytys, nivelpaneeli, kohteen valinta | Muokkaa; ryhmä, valinta, muunnos, nivelet, räjäytys. Työkalun valinta erillään paneelin avaamisesta. |
| k04w-workdesk.js | Muokkaa 3D, Esikatsele, puhdas työpöytä ja preview-canvas | Muokkaus/katselu yhteiseen navigaatioon. Ei peittävää rinnakkaista työpöydän käyttövalikkoa. Tarkista native-canvasin elinkaari; ei renderöintimuutosta vielä. |
| k04h-template.js | Mallit, aloitusmalli, lisää lohikäärme, nahkadiologi, tyhjennys, palautus | Mallit yksittäisille malleille; nahka Muokkaa / Materiaalit; tyhjennys ja palautus Projektitoiminnot. |
| models-d16b.js | Huoneet ja kalusteet, astral-d16b-dialog | Mallit / Huoneet ja kalusteet; kokonainen Taikurin talo erikseen Esiasetukset / Rakentaminen. |
| d16s-outfits.js | Apulaisen asusteet | Mallit / Asusteet, kontekstissa valittu hahmo. |
| d16r-animation-browser.js | Hahmot ja temput, lisää taikuri/apulainen, animaatiohaku | Lisää hahmo → Mallit; liikkeet ja temput → Animoi. Yksittäistä liikkeen mallia ei sekoiteta esiasetettuun monitoimikohtaukseen. |
| animator-d05a.js | Animoi, kohteet, mallin lisäys, toisto, aikajana, raidat, reitit, kiinnitykset, räjäytys, sijoittelu, testit | Animoi: liikkeet/aikajana/kerrokset/kohtausketjut/reitit; Mallit: mallin lisäys; Muokkaa: sijoittelu/räjäytys; Esiasetukset: kuormitustestit. Älä hävitä aktiivista kohtausta paneelin vaihdossa. |
| routes-d07a.js, gesture-d07e.js, joint-d07g.js, attachment-d08a.js, gravity-d08c0.js | Reittipisteet, reittitallennus, nivelavainruudut, kantava objekti/kiinnitys, painovoima | Animoi / Reitit, liikkeet, avainruudut ja vuorovaikutus. Muokkaa / Nivelet ja ankkurit, kun muokataan pysyvää rakennetta. Yhteiset komento-ID:t, ei kopioituja moottoreita. |
| terrain-d14b.js, terrain-d14c.js | Maasto, joet, järvet, saaret, maaston muokkaustila | Muokkaa / Maasto; Esiasetukset / Ympäristöt: haiallas ja maastokokeilu. Näkymätön pohjataso GROUND-BASE säilyy erillisenä sijoittelun vaatimuksena. |
| daynight-d14i.js | Auringon/kuun valo, kellonaika, varjot | Muokkaa / Maailma ja valaistus, ajan kytkentä yhteiseen animaatiokelloon. |
| presentation-d16d.js, d16e-controls.js | Esitys, toisto/tauko, pienet ohjaimet, kohtausvalinta, vapaa kamera | Animoi / Esitystila; esiasetusten valinta yhteiseen Esiasetukset-valikkoon; esitystilassa vain välttämättömät ohjaimet. |
| d17s-circus.js, ufo-d17a.js, d16k-starter.js; generoitu shark-ui-sh01e.js; editor-patch.mjs | Sirkus, UFO:n tekninen ohjaus ja noutoesitys, talon rakennus, haiallas, pupukoe | Esiasetusten yhteinen rekisteri: Esitykset, Ympäristöt, Rakentaminen, Kehitystestit. Ajoneuvon tekniset ohjaimet vain aktiivisessa ajoneuvotestissä. Ei uutta kelluvaa painiketta per esiasetus. |
| d16zk-project-library.js, k04h-template.js, index.html, 02cz-3d.js | Omat projektit, JSON-tuonti, tallennus, palautus, tyhjennys, julkaisu, 3MF/3D-vienti | Ehdotus: erillinen pieni Projektitoiminnot-painike yläpalkissa; säilytetään paikallisen projektin ja yhteiselle taululle julkaisemisen ero. Käyttäjä vahvistaa sijainnin. |
| index.html, app.js, ALFA01/signature.mjs | Sulje, pupu, omistajan avain, merkinnät, observatorion nimikirjoitus | Sovelluksen navigointi ja omistajan avain säilyvät erillisinä. Merkinnät projektitoimintoihin; omistajan avainta ei avata vahingossa. Vesileima ei saa peittää mitään muuta kosketuskohdetta. |

## 2. Nykyiset valikkojen omistajat ja yhteinen rakenne

- ui01c.js (kahdeksan vanhaa ryhmää: models, tools, outfits, tricks, ufo, edit, dock, notes): yhden paneelin valinta, rajoitettu haitestin reitille. UI03a/b/c-patchit laajentavat sitä ja käsittelevät modaalit sekä popoverit. Käytä tätä olemassa olevaa omistajuusperiaatetta lähtökohtana; ei kolmatta rinnakkaista koordinaattoria.
- ui02a-quick.js: kontekstikohtaiset pikatyökalut; säilytä rekisteröity tarjoajamalli ja rajaa pikakomennot samaan komento-ID:hen kuin päävalikon vastaava toiminto.
- d16h-menus.js: siirtää lisätyökaluja omaan tarjottimeen; d16y-top-nav.js siirtää asusteet ja temput yläpalkkiin. Näiden vanha näkyvyys-/siirtologiikka korvataan vaiheittain yhteisen paneelin omistajuudella, ei lisätä uusia CSS-kerroksia niiden päälle.
- k055g-tools.js / AstralToolMode: varsinainen työkalun valinta; säilytä toimintojen omat hyväksyntä-/peruutuskäsittelijät. Esiasetuspaneeli ei ole työkalumoodi.
- animator-d05a.js: oma dock ja panelMode; animaatiokohtauksen elinkaari erotetaan paneelin näkyvyydestä. Toisto voi jatkua valikkojen selaamisen aikana, mutta geometrian muokkaus vaatii turvallisen pysäytyksen.
- PRESET01:n natiivi modal ja olemassa oleva modal-omistajuus hyödynnettävä vain, jos yksi paneeli -sääntö täyttyy. Älä lisää toinen yhtäaikainen sisältöpaneeli.

## 3. Pysyvä navigointi – luonnos

Yläpalkki: 2D/3D, projektitoiminnot (ehdotus), tarvittava sovelluksesta poistuminen. Pieni valittu kohde-/työtilatieto, ei vesileiman päälle.
Alapalkki: Kamera | Mallit | Muokkaa | Animoi | Esiasetukset. Samat paikat aina; napautus avaa yhteisen paneelin, sama uudelleen sulkee. Paneeli avautuu palkin yläpuolelle varattuun tilaan, sisältö rullaa, sulje ja takaisin pysyvät näkyvissä. Pienennettynä mahdollisimman suuri XYZ-kangas. Leveässä näytössä voidaan hyödyntää sivupaneelia saman omistajan kautta. Ei päällekkäisiä päävalikkoja.
Pikatyökalut: enintään muutama tilanteeseen kuuluva komento samassa varatussa alueessa; ei työkalun automaattista aktivointia. Tarkka määrä ja paikka käyttäjän kanssa. Undo/redo sekä aktiivisen muokkauksen hyväksy/peruuta näkyvät tarvittaessa ilman etsimistä.

Ehdotettu rekisterirakenne: id, päävalikko, alaryhmä, fi/en-nimi, native-handler, näkyvyys- ja kelpoisuusehdot, tarvittava kohde, edit/preview/command/setting-luokka, mahdollinen commit/cancel ja paluukohde. Yksi varsinainen toteutus per komento; mahdolliset pikakuvakkeet vain viittauksia.

Tilat (erilliset, ei samaa muuttujaa): näkyvä paneeli/alipolku; kosketuksen omistava työkalu; aktiivinen projekti/esiasetus; kamera; toistotila; keskeneräinen transaktio. Oletus kamera, paneeli suljettu. Valikkoa avatessa ei luoda geometriaa. Aktiivisen muokkauksen vaihto: viimeistele/peruuta ensin, älä hävitä luonnosta hiljaa. Kahden sormen kameraele ei vahvista muokkausta. Paluu testiin säilyttää saman testitilan ja hyväksytyt muutokset. Esiasetuksen avaus ei saa korvata aiempaa tallennettua työtä.

## 4. Toteutusvaiheet (ehdotus, ei uusi prioriteettijono)

1. Täydennä staattinen kartoitus generoidun DOM:n todellisilla omistajilla, näkyvyydellä ja kosketusalueilla. Varmista 36743eed palautuspiste ja a9ee1bdf keskeneräinen työ. Nykyinen CI 46134608770: build 53/53 ja reititys 29/29 PASS; k04w-edit muuttui näkymättömäksi ennen click; ei selvitettyä syytä.
2. Yhteinen rekisteri ja paneeliomistaja nykyisen UI01c/UI02a-perustan päälle; mobiili pysty/vaaka, pieni näyttö ja suuret kosketuskohteet. Ensin ainoastaan navigointi ja vanhat käsittelijät; ei uusia geometrian toimintoja.
3. Siirrä Kamera + Muokkaa, sitten Mallit + Animoi, sitten Esiasetukset ja projektitoiminnot. Testaa ja tallenna vaiheittain. Älä poista vanhoja toimintoja ennen vastaavan uuden käyttöpolun todentamista.
4. Testaa esiasetusten luokittelu, valinta vs käynnistys, yksittäiset käynnistykset, peruutus ja paluu. Paluu pupujen testaukseen myös piirtämisen jälkeen. Käytä todellisia click/touch-tapahtumia, ei force click -ohituksia.
5. Automaattiset regressiot + käyttäjän laitetesti ennen uutta suurta sijoittelutyökalua. Tuotanto ei muutu ilman lupaa.

Avoimet asiat: inventaario ei vielä kata jokaista alatoimintoa tai generaattoripatchien lopullista DOM:ia; projektipainikkeen tarkka sijainti, pikatyökalujen määrä ja ryhmittely, valikkopaneelin korkeus sekä aktiivisen muokkaustransaktion vaihdon yksityiskohdat vielä käyttäjän kanssa. Taikurin talon hahmoreagointi on tuleva tavoite, ei tämän vaiheen toteutus.

## 5. MENU-CORE01A – ensimmäinen tekninen välitallennus

- 9830c07a: generoidun DOM:n havaintotesti neljälle käyttötilalle kolmessa näyttökoossa (12 tapausta, neljä näytettä/tapaus); raportoi näkyvyyden, mitat, peittävät kosketuskohteet ja työtilan. Ei muuta geometriaa eikä ohita klikkauksia.
- 4708bc32: diagnostinen testi ennen varsinaista kosketusregressiota.
- 8739a4de / 384686bf: käyttäjän korjaama neliluokkainen esiasetusrekisteri ja luokittelutestit. Taikurin talo Rakentaminen, ajoneuvo Kehitystestit, vain hai ja maasto Ympäristöt.
- Varsinainen uusi viiden päävalikon yhteinen omistaja ei vielä toteutettu. CI:n mittaustulokset avoinna. Palautuspiste a9ee1bdf; viimeinen hyväksytty automaattinen kokonaisuus 36743eed. Ei Vercel- tai tuotantomuutoksia.

## 6. MENU-CORE01B – yhteisen valikkopolitiikan perusta

- 3acc76d3: laajennettu nykyistä UI03a/UI02a-politiikkaa (ei rinnakkaista DOM-omistajaa). Viisi pysyvää päävalikkoa, erillinen projektitoimintojen ryhmä, ensimmäiset 31 komentomääritystä fi/en ja native-kohde. Kaikki kohteet vielä live-varmentamatta; rekisteri ei suorita komentoja eikä muuta käyttöliittymää.
- 8114afde: 84 paneelin avaus/vaihto/toggle-tapausta sekä ryhmä-, paluu-, tuntemattoman kohteen, modaalin, keskeneräisen transaktion ja komentolupien testit. CI vielä avoinna.
- MENU-CORE01A 46136309476: lähdetarkistukset ja rakennus hyväksytty, DOM-auditointi kesken viimeisimmässä tarkistuksessa. Ei oleteta auditoinnin tuloksia.
- Seuraava: analysoi DOM-auditointi, varmista rekisterin live-kohteet ja kytke olemassa oleva paneeliomistaja vaiheittain Kamera + Muokkaa -käyttöpolkuun. Pysäytä/peruuta/hyväksy aina natiivin transaktio-omistajan kautta. Toimintojen valikoissa näkyminen tai rekisteröinti ei tarkoita toteutettua käyttöpolkua.
- Palautuspiste 384686bf, viimeinen täysin hyväksytty CI 36743eed. Ei Vercel- tai tuotantomuutosta.

## 7. MENU-CORE01C – ensimmäinen näkyvä pilotointi

Auditointi 46136309476: build 53/53 ja esiasetusten rekisteri/reititys 33/33 PASS; 9/12 DOM-tapauksen havaintoaineisto, 3 haialtaan alustuksen aikakatkaisua. Pupujen vaaka-asennossa viimeisessä näytteessä 12 täysin peittynyttä näkyvää ohjainta; 4 kummassakin pystykoossa. Tavallisessa työtilassa ja maastossa K04W:n mode other -siirtymä voi piilottaa Muokkaa 3D -painikkeen kesken käynnistyksen; aiempi klikkaustesti epäonnistui. Vesileiman keskikohta osui board-3d-choice-elementtiin vaakakoossa. Ei käyttöliittymän hyväksyntää; auditointi vain diagnostiikka.

- 7d5fb0b0: yhteisessä rekisterissä nyt 38 komentomääritystä.
- 7d2ced12: ensimmäinen Kamera/Muokkaa-pilotti nykyisessä UI01c-koodissa. Vain erillinen preview-reitti menuCore=1, oma tab-tallennusnimiavaruus ja paikallisen API:n suojaus; ei tuotantoa. Viiden päävalikon palkki varaa 86 px status- ja navigointialueen; yksi dialogi, Kamera ja Muokkaa toimivat ensimmäisessä vaiheessa; kolme muuta päävalikkoa pois käytöstä pilotissa, alkuperäiset työkalut säilytetty. Kamera/zoom/reset, vapaa piirto/suora viiva/pyyhi, kumoa/toista natiiveihin käsittelijöihin. Keskeneräisen transaktion tarkistus; aktiivisen piirron erillinen Valmis · Kamera -painike. Ei geometrian uutta moottoria.
- 617f6fc5 / ec7a0314: rekisterin testimäärä päivitetty, pilotin pysty- ja vaakaselaintestit, valikon avaus/sulkeminen ilman geometriamuutosta, todellinen kosketuspiirto ja paluu kameraan, dynaamisesti katoavan K04W-painikkeen käsittely ilman force-clickiä. CI vielä avoinna. Rajattu pilotti ei ole kaikkien valikkojen valmis integraatio, native-kohteet ja todellinen kosketettavuus varmennettava.
- Palautuspiste 8114afde; viimeinen täysin hyväksytty CI 36743eed. Ei Vercel- tai tuotantomuutosta.

## 8. MENU-CORE01D – pilotin käynnistysjärjestys

CI 46136871567 (ec7a0314): lähdekoodi PASS, 53/53 rakennusvaihetta, 38 komentomääritystä / 84 valikkosiirtymää PASS, esiasetukset 33/33 PASS, diagnostiikka 9/12. Pilotin selaintesti epäonnistui 20 s käynnistysodotuksessa ennen ensimmäistä painallusta. Suorituskykytesti ohitettiin epäonnistuneen portin vuoksi. Ei käyttöliittymän hyväksyntää.

- 831bdd96: mahdollisen defer-käynnistysjärjestysvirheen korjaus: odota window load ja tarkista rekisteri sekä eristetty tallennus ennen pilotin käynnistystä. Rakennukseen lisätty neljä testiä aidosta generoidusta scope- ja storage-ehdosta (preview, tuotanto, normaali ja sekoitettu reitti), ei vielä CI-varmennettu.
- 37a2f1fb: käynnistysvirheen diagnostiikka erottaa reitin, storage-eristyksen, politiikan, paneelin, 3D-tilan ja scriptit; sivun JS-virheet tulostetaan epäonnistumisessa.
- Käynnistysjärjestys on perusteltu epäily, ei vielä todettu yksinomainen juurisyy. Uusi CI avoinna. Älä siirrä Mallit/Animoi/Esiasetukset ennen Camera/Edit-pilotin varmennusta. Palautuspiste ec7a0314; viimeinen täysin hyväksytty CI 36743eed. Ei Vercel- tai tuotantomuutoksia.

## 9. MENU-CORE01E – tyhjän työtilan automaattinen alustus

CI 46137605048 (37a2f1fb): scope/storage 4/4 PASS, yhteinen paneeli käynnistyi ja Camera avattiin/suljettiin, ei sivun JS-virheitä. Geometrian säilyvyystesti FAIL (0→100 strokes, undo 0→2). Aiempi käynnistysesto poistui, käyttöliittymää ei hyväksytty. Lähteestä d16c-anchors.js löytyi viivästetty (350ms) boot → AstralAnimator.openCity() tyhjälle työpöydälle, mikä selittää havaitun automaattisen kohtauslisäyksen. Varmennetaan uusi regressio; ei väitetä uuden korjauksen testitulosta etukäteen.

- 4429d328: generoitu D16C boot ohittaa vanhan automaattisen kaupunkialustuksen vain menuCore=1 -pilotissa ja erillisissä astralPreset-konteksteissa. Ei tyhjennä olemassa olevaa työtä eikä muuta tavallista tuotantoreittiä. Esiasetuksen valinta/käynnistys säilyy erillisenä.
- aca205a9: selaintesti odottaa D16C:n todellista lastBoot-palautetta, vaatii explicit-preset-required sekä 0 strokes, 0 undo ja 0 animation entries ennen valikkotestiä. Ei peitä ongelmaa vain siirtämällä vertailuhetkeä.
- Uusi CI avoinna. Palautuspiste 37a2f1fb; viimeinen täysin hyväksytty CI 36743eed. Ei Vercel- tai tuotantomuutoksia.

## 10. MENU-CORE01F – rakennusvaiheiden yhteensopivuus

CI 46138248074 (aca205a9): lähdetarkistukset PASS; aiemmat valikko-, scope- ja rekisteritestit PASS. Rakennus epäonnistui D16C-patchin vanhentuneeseen merkkijonoankkuriin (0 osumaa generoidussa tiedostossa), koska aiempi rakennusvaihe on muuttanut ehtoa. Selaintestiä ei suoritettu. Ei väitetä tyhjän työtilan korjausta varmennetuksi.

- a0aa0018: korjaus kohdistuu natiivin async boot -funktion alkuun, ei aikaisempien patchien muokkaamaan ehtoon. Alkuperäiset ehdot jäävät ennalleen. Rakennukseen lisätty viisi suoraan generoidusta funktiosta suoritettavaa scope-testiä; pilotin ja neljän eristetyn esiasetuksen tulee poistua ennen tallennuksen lukemista tai kaupungin rakentamista.
- Uusi CI avoinna. Palautuspiste aca205a9 (viimeinen rakennuksen läpäissyt 37a2f1fb, viimeinen koko CI:n läpäissyt 36743eed). Ei Vercel- tai tuotantomuutoksia.


## Ajantasainen valikkoinventaario – 28.11.2026

Varmennettu lähde `383d06a6`, CI #228. Rekisterissä 38 komento-ID:tä, pilotin supported-listassa 17, joista 12 on suoraan testattu yhteisen valikon kautta pysty/vaaka (#230, browser 7/7; erillinen PERF-BASE01 FAIL). Ei jokaisen alitoiminnon hyväksyntä. L1 suorituskykytestin uusinta avoin.

| Päävalikko | Kytketty / rekisteri | Suoraan testattu #230 | L: avoin | Muut kytketyt, ei erillistä testiä | Ei kytketty |
|---|---:|---|---|---|---|
| Kamera | 4/8 | zoomIn, zoomOut | — | free, reset | views, eyes, find, gyro |
| Mallit | 2/4 | library, rooms | — | — | outfits, import3mf |
| Muokkaa | 6/14 | free, undo, redo | — | draw, line, erase | select, native, magnet, group, joints, transform, explode, light |
| Animoi | 4/6 | workspace, tracks, route, sequence | — | — | browser, presentation |
| Esiasetukset | 1/1 | library (valinta, rajattu ajoneuvopaluu) | — | — | — |
| Projekti | 0/5 | — | — | — | library, save, import, recover, clear |
| Yhteensä | 17/38 | 12 | 0 | 5 | 21 |

Tämä on rekisteri-/testikattavuuslaskenta, ei koko sovelluksen valmistumisprosentti. Vanhoja toimintoja ei poisteta ennen korvaavan käyttöpolun todentamista. Projektitoimintojen sijoittelu sovittava erikseen. Fyysinen käyttötesti, kaikki esiasetusten käynnistykset ja haialtaan auditointi avoinna. Seuraava: varmista L:n CI; jatka rajattuja olemassa olevien natiivikomentojen kytkentöjä. Taustakuva vasta valikkokokonaisuuden jälkeen.


MENU-CORE01L ef4ea8c7, CI [#230](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46157685274) kokonaisuutena FAIL: source/build 53/53 ja browser 7/7 PASS, zoom +/- ja undo/redo molemmissa asennoissa PASS. PERF-BASE01 2/10 mittausta valmistui, count=10 uuden kontekstin page.goto wait_until load aikakatkaisu 120 s. Ei mitattua suorituskykyrajan ylitystä. Juurisyy avoin; mahdollinen Chromium/software WebGL -prosessin elinkaari. MENU-CORE01L1 4fbf9f9c509f05411af913901d397f2ec025fe38: oma Chromium-prosessi ja konteksti jokaiselle hahmomäärälle, timeout-loki count/phase/pending/failed/page_errors. Säilytetty load/READY, 120 s, kaikki mittaukset ja assertiot, ei retryä. Vain tests/actor-perf-baseline.py muuttunut. Uusi CI vahvistamatta. Viimeinen kokonaan vihreä palautus 383d06a6 (#228); L:n 12/38 suoraan testattua komentoa, 5 kytkettyä erillistesti puuttuu, 21 kytkemättä. Fyysinen testi avoin. Ei sovellus-, taustakuva-, merge- tai tuotantomuutoksia.


## MENU-CORE01M – kattavuuden tilanne

CI #232 täysin vihreä, 12/38 komentoa suoraan varmennettu, 17/38 kytketty pilottiin. M lisää viiden aiemmin kytketyn komennon testit, CI vielä avoin. 21 rekisteröityä komentoa kytkemättä. Aiempi inventaario on historiallinen; tämä on uusin tilanne. Taustakuva vasta valikkokokonaisuuden jälkeen.

MENU-CORE01L1 4fbf9f9c509f05411af913901d397f2ec025fe38, CI [#232](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46158430660) SUCCESS: source/build 53/53, browser 7/7, PERF 10/10; count 1/10/25/50/100 readiness PASS omissa Chromium-prosesseissaan. Aiempi timeout ei toistunut, yksinomainen juurisyy ei varmistettu. Käyttäjän OK. MENU-CORE01M 0ac6d7ffd572a0f2c2bcabf169a3c4c78c5a2057: vain tests/actor-ui-camera01.py; viimeiset viisi jo kytkettyä komentoa testataan pysty/vaaka (edit.draw, edit.line, edit.erase, camera.free, camera.reset), todellinen viiva/pyyhintä tyhjällä taululla ja turvallinen paluu kameraan. Uusi CI vahvistamatta. 17/38 kytketty, 12 suoraan testattu, 5 uuden testin piirissä. Palautus 4fbf9f9c. Haialtaan diagnostiikka 9/12, fyysinen puhelintesti, 21 muuta komentoa, runtime R/W -graafi ja koko historian salaisuustarkastus avoinna. Ei sovellus-, taustakuva-, merge- tai tuotantomuutoksia.


## MENU-CORE01M1

MENU-CORE01M 0ac6d7ff, CI [#234](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46158927798) kokonaisuutena FAIL: source/build 53/53 PASS, browser 6/7 PASS, PERF 10/10 PASS. Pysty M PASS (kaikki 17 kytkettyä komentoa testattu); vaaka rivi 469 ennen suoran viivan ensimmäistä kosketusta, points() ei löytänyt viiden kiinteän offsetin elealuetta. Canvas 773.5 x176.48, hit-testissä sekä canvas että vanhat ohjaimet. Ei näyttöä viivamoottorin virheestä; layoutin käyttökelpoisuus avoin. MENU-CORE01M1 4f214f2ef6f98ace72a1ab67edcf49e2fb124015: vain tests/actor-ui-camera01.py; 70 px vaakasuora viiva, aidot canvas-hit-testit 9 pisteessä, keskikohdan pyyhintä; enintään 3 s layoutin asettumisodotus. Säilytetty viivan kaksi XYZ-pistettä, pyyhintä, kamerainvariantit ja vanha vapaapiirron elevaatimus; ei force-clickiä. Uusi CI vahvistamatta. 17/38 kytketty, 12/38 molemmissa asennoissa suoraan varmennettu, viisi lisää pystyssä PASS mutta vaakaportti kesken. Palautus 4fbf9f9c (#232). Ei sovellus-, taustakuva-, merge- tai tuotantomuutoksia. Fyysinen testi ja muut portit avoinna.


## MENU-CORE01M2

MENU-CORE01M1 4f214f2e, CI [#236](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46159626700) FAIL 6/7 browser, source/build 53/53 ja PERF 10/10 PASS. Pysty M PASS; vaaka suora viiva ja pyyhintä PASS, vapaan piirron alku rivi 519 FAIL: canvas 773.5×176.48 ja vanhojen ohjainten hit-testit, ei aiemman viivan virhettä. MENU-CORE01M2 c869a9ce + d54f01bdc6326efd6100685cbd787bd9e62b1c11: matalan vaakaruudun (orientation:landscape, max-height:600px) pilotissa aktiivisen piirron ajaksi piilotetaan legacy-overlayt cz-top, board-3d-choice, cz-dock, K055J, K04W edit overlay sekä kolme launcher-kohdetta. Natiivi piirto-omistajuus määrää luokan, uusi pääpalkki ja Valmis/Kamera säilyvät. Ohjaimet palautuvat idle-tilassa. Testit vaativat peittävien elementtien piilotuksen, canvasin näkyvyyden ja ohjainten palautuksen; vapaan piirron kosketusvaatimuksia ei muutettu. Vain editor-patch.mjs ja actor-ui-camera01.py muuttuneet. Uusi CI vahvistamatta. 17/38 kytketty, 12 molemmissa asennoissa aiemmin varmennettu, M:n vaaka kokonaisuus kesken. Viimeinen vihreä palautus 4fbf9f9c. Fyysinen puhelintesti, 21 muuta komentoa, haialtaan auditointi, runtime R/W -graafi ja historian salaisuustarkastus avoinna. Ei mergeä, taustakuva- tai tuotantomuutoksia.


## MENU-CORE01M3

MENU-CORE01M2 d54f01bd, CI [#238](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46160132454) FAIL 6/7 browser, source/build 53/53 ja PERF 10/10 PASS. Pysty M PASS; vaaka suora viiva, pyyhintä ja vapaa piirto etenivät; legacy overlay clearance PASS. FAIL rivi 543 nimenomaan Valmis/Kamera jälkeen, jolloin legacy-palkit palautuivat canvasin päälle. MENU-CORE01M3 e2989e1e + 2caaaec56b004841326b0fb2c6558f6396009496: yhteinen canvas-tila säilyy matalassa vaakaruudussa piirrosta kameraan, legacy-ohjaimet saa näkyviin tilarivin Vanhat työkalut -kytkimellä, aktiivinen piirto/transaktio/modal/valikko estää kytkimen; natiivi animaatiotyötila säilyttää omat ohjaimet. Testit: sama vapaa piirto ja orbit, legacy auki/kiinni, geometrian säilyvyys. Vain editor-patch.mjs ja actor-ui-camera01.py muuttuneet; uusi CI avoin. 17/38 kytketty, 12 molemmissa asennoissa aiemmin varmennettu, M:n vaaka kokonaisuus kesken. Viimeinen vihreä palautus 4fbf9f9c. Vertaisarvio #202 historiallinen; D16C city/reload/saved/empty ja vehicle/rabbit nykyisessä #238 PASS. Täysi runtime R/W -graafi, historian salaisuustarkastus, shark 9/12 ja fyysinen testi avoinna. Ei uutta työjonoa, mergeä, taustakuva- tai tuotantomuutoksia.


## MENU-CORE01-OWN01 – omistajuussopimus (vertaisarvio, suunnitelma)

28.11.2026 · lähtöehdokas 2caaaec5, CI #240 kesken tarkistushetkellä. Ei sovelluskoodimuutosta, ei uutta rinnakkaista työjonoa. Käyttäjän hyväksyntä ennen merkittävää arkkitehtuurimuutosta.

**Todettu M3-lähdekoodista:** editor-patch.mjs:n installMenuCorePilot käyttää canvasFocus-muistia, drawArmed-tilaa, transaction()-tarkistusta, animaatiotilaa, yhteisen paneelin tilaa ja CSS-luokkaa. Vanhat työkalut -kytkin vaihtaa canvasFocus-arvon ja refreshState soveltaa näkyvyyttä. Se ei kuitenkaan yksin määrittele canvasin syötön kelpoisuutta vanhojen ohjainten ollessa auki. Stage.inert koskee yhteisen paneelin avaamista, ei legacy-kytkintä. Nykyinen testi tarkistaa näkyvyyden ja geometrian säilymisen kytkennässä, ei todellista kosketusta legacy-tilassa. Tästä ei voi päätellä, että kaikki vanhat tapahtumankäsittelijät ovat ristiriidassa; se on avoin runtime-auditointi.

**Tavoite:** yksi olemassa olevan koordinaattorin päätös näyttöalueen ja kosketuksen käyttöoikeudesta, ei kolmatta rinnakkaista moottoria. Erottele käyttöliittymän omistaja (canvas, yhteinen paneeli, natiivi paneeli, legacy-valitsin, natiivi modaalinen ikkuna) ja kosketustyökalu (kamera, piirto, pyyhintä, reitti, sijoitus, ryhmä, nivel jne.). Natiivi moottori säilyy työkalun ja keskeneräisen transaktion totuuden lähteenä. Legacy-työkalun tarkoituksellinen aktivointi voi luovuttaa canvasin samalle natiiville työkalulle; pelkkä valikon avaus ei saa aktivoida muokkausta. Kamera ei saa kilpailla aktiivisen yhden sormen muokkaustyökalun kanssa; erikseen sovitut kahden sormen kameraeleet säilyvät.

**Ennen toteutusta:** jäljitä #240:n tulos ja mahdollinen tarkka virhekohta. Rajaa runtime R/W -kartta ensin stage.inert, body-luokat, hidden/display, aria-expanded, drawArmed, drawMode, routeMode, animator enabled/mode sekä canvasin pointer-käsittelijät. Kirjaa kirjoittaja, lukija, laukaisin, palautus ja näkyvyyden todellinen vaikutus; erityisesti ui01c, 02cz, K04W, K055J, D16Z, D16H, D16Y ja natiivit animaatiopaneelit. Älä tee kattavan riippuvuusgraafin valmistumisväitettä tästä rajatusta kartasta.

**Hyväksyntäehdot:** pysty/vaaka ja suunnanvaihto; tyhjä ja tallennettu työ; kamera -> valikko -> piirto -> kamera, legacy-valitsin -> natiivi työkalu -> hyväksy/peruuta -> kamera, ESC/sulje, modaaliset paneelit ja aktiivinen reitti. Todelliset hit-testit ja kosketukset; sekä sallittu ele että estetty ele (ei piilossa olevaa muokkausta), XYZ/geometria/reitit/undo/redo invariantit, ei force-clickiä. Palautuksessa ei kahta kilpailevaa paneelia tai syöteomistajaa. Säilytä kaikki aiemmat regressiot. Vasta tämän jälkeen jäljellä olevat komennot. Fyysinen puhelinportti erillinen. Taustakuva vasta valikkokokonaisuuden jälkeen; ei tuotantopäivitystä.



## OWN01a – rajattu R/W-lähtökartta

Lähde 2caaaec56b004841326b0fb2c6558f6396009496, katsottu suoraan tiedostoista. Tämä on staattinen kirjoittaja/lukija-kartta, jota OWN01a:n havaintoloki täydentää. Ei täysi runtime-graafi.

| Omistaja | Kirjoitukset ja laukaisin | Lukija / palautus / vaikutus |
|---|---|---|
| editor-patch.mjs / installMenuCorePilot | navigate/render: panel, aria-expanded, dialog.show/close, stage.inert; refreshState: canvasFocus-luokka ja drawArmed-luokka | blockStage palauttaa aiemman inert-arvon, legacy-kytkin vaihtaa canvasFocus, CSS piilottaa overlayt; native scene/busy vaikuttaa päätökseen |
| editor-patch.mjs / 02cz actorUi-patch | actorUiEnterDraw/Idle: actorUiDrawArmed, drawMode, eraseMode, route/group/joint tilat; kamera ja explicit setTool | actorUiDrawAllowed / actorUiToolOwnsPointer; canvas- ja window-pointerkäsittelijät; Idle palauttaa kameraan |
| 02cz-3d.js | canvas, body-3d-tila, valikkojen CSS; useita pointerdown-käsittelijöitä (piirto, kamera, ankkuri, ryhmä, pick) | native getStatus; cameraEnable/reset, pointerup/cancel; pääasiallinen XYZ canvas |
| app.js | 2D setMode, cursor/selection/crop näkyvyys, more/sheet.hidden, publish/note display | 2D ohjaimet; sheet-close sulkee; ei vielä näyttöä että app.js yksin aiheuttaa #238:n |
| k04w-workdesk.js | y(): K04W display, edit-luokka, preview-canvas display, clean body-luokka | native draft/työpöytätila; edit-painike; vaihtoehtoinen preview-canvas, ei uusi XYZ-moottori |
| k055g-tools.js | AstralToolMode P/T/B: select/draw/explode/joints, painikkeiden aria-pressed, K055J hidden | native turn-painike ja pikatyökalut; v() synkronoi näkyvyyttä |
| k04h-template.js / D16Z | panel.hidden ja aria-expanded; D16Z details.open -> data-expanded; CSS piilottaa vanhat kortit | natiivi Sulje ja toggle, K1 hyväksytty; ei reparentointia |
| D16H / D16Y | d16c-expanded, aria-hidden/expanded; siirtävät olemassa olevia ohjaimia tray/nav:iin; D16Y sulkee vastakkaiset paneelit | refresh/close ja natiivi toggle; CSS ja DOM-sijainti vaikuttavat hit-testiin |
| UI03c generoitu patch | nativeModal, closeOthers, mark; legacy ui01c -koordinaatio; scoped CSS | modaalin ollessa auki finish ei sulje sitä; pilotin yhteinen koordinaattori korvaa scoped ui01c-polun |
| animator-d05a.js | begin/finish: enabled/panelMode, dock.hidden, astral-animate-mode; placement stage capture | scene(), native tabit; finish vapauttaa reitin/eleet ja piilottaa dockin |
| routes-d07a.js | setMode/setVisible: mode/gesture; stage capture pointerdown/move/up | mode camera vapauttaa reittityökalun; route.serialize säilyy; end/cancel poistaa eleen |

OWN01a:n havaintotunnisteet startup, shared-camera-panel, freehand-owner, camera-after-freehand, legacy-selector-open/after-probe/closed, animation-workspace-exited, route-owner-released. Erottelu: attribuuttien havainto ei todista kirjoittajan identiteettiä; myöhempi rajattu call-site-jäljitys tarpeen. Varsinainen legacy-kosketuksen estäminen ei vielä toteutettu. Testi ei muuta sovellusta.


MENU-CORE01M3 2caaaec56b004841326b0fb2c6558f6396009496, CI [#240](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46160644125) SUCCESS: source/build 53/53, browser 7/7, PERF 10/10. M3 draw/idle orbit ja reversible legacy PASS vaaka; M pysty/vaaka PASS. 17/38 kytkettyä komentoa testattu molemmissa asennoissa. Käyttäjän OK OWN01-suunnitelmalle. OWN01a 3443040cb4ba5e1398386d29e7db2cdee0c936bd: vain tests/actor-ui-camera01.py, rajatut ajonaikaiset DOM-attribuuttimuutoshavainnot, pointerdown/up/cancel, canvas/paneelien rect/display/inert/pointer-events, draw/route/animator state, käyttäjän oikea legacy-tilan canvas-ele jos vapaa 40px kaista löytyy; kameran muutos/ei kaistaa kirjataan, geometria ja reitit eivät muutu. Ei DOM-ohitusta tai tuotanto-hookeja. Uusi CI avoin. Lähtö/palautus 2caaaec5. Staattinen R/W-lähtökartta alla, ajonaikainen kirjoittajan identiteetti ei selviä MutationObserverista. Täysi OWN01 hyväksyntä, suunnanvaihto, kaikki legacy-siirtymät, fyysinen puhelin, shark 9/12, runtime-graafi ja historia-auditointi avoinna. Ei sovellus-, taustakuva-, merge- tai tuotantomuutoksia.


## OWN01b – legacy-valitsimen syöteomistajuus

OWN01a 3443040cb4ba5e1398386d29e7db2cdee0c936bd, CI [#242](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46161151394) SUCCESS: source/build 53/53, browser 7/7, PERF 10/10. Runtime legacy-selector: stage.inert=false, drawArmed=false, canvas pointerEvents auto, aito 40px kosketus x78.75 y110.515625 -> camera_changed=true; geometry/route invariantit PASS. Canvas 263->176px, stage --dock-height 0->87px. Yhteinen paneeli stage.inert=true, sulussa false; piirto ja paluu kameraan PASS. Käyttäjän OK. OWN01b 12bd590b + ed946c0d1060607f461351d86c6dbfa61433a92b: nykyisessä installMenuCorePilot-koordinaattorissa layoutPreference (initial/canvas/legacy) ja johdettu uiOwner; explicit legacy-valitsimessa vain natiivi/preview-canvas inert, aiempi inert-arvo palautetaan. Natiivin actorUiToolOwnsPointer-tieto luetaan status.explicitOwner, aktiivinen natiivi työkalu/scene/transaktio vapauttaa canvasin; suunta vaihtuu ilman pysyvää inert-porttia. Testit vaativat estettyä oikeaa kosketusta legacy-tilassa, sallittua orbitia sulussa ja orientation release; aikaisemmat regressiot säilyvät. Vain editor-patch.mjs ja actor-ui-camera01.py muuttuneet. Uusi CI avoin. Viimeisin vihreä palautus 3443040c. 17/38 kytketty ja testattu molemmissa asennoissa. Rajattu legacy-omistajuuden korjaus, ei koko OWN01:n hyväksyntä; natiivien legacy-työkalujen erilliset luovutukset, muut paneelit, fyysinen puhelin, shark 9/12, täydellinen runtime-graafi ja historia-auditointi avoinna. Ei mergeä, taustakuva- tai tuotantomuutoksia.


## OWN01b1 – kohdistuksen ja natiivihandoffin varmennus

OWN01b ed946c0d1060607f461351d86c6dbfa61433a92b, CI [#244](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46162375412) SUCCESS: source/build 53/53, browser 7/7, PERF 10/10. Kamera/geometria/reitit invariantit, sulun orbit ja orientaation vapautus PASS. Käyttäjän pyytämässä lisätarkistuksessa OWN01B:n pre-hit targets board-wrap, mutta todelliset pointerdown/up target astral-d16d-open; testin estetty kosketus ei siis todista luotettavasti taustaan kohdistunutta estoa. Mahdollinen dock ResizeObserver -asettumisviive, ei varmistettu juurisyy. OWN01b1 ec9ea18d9c746c8dac5e5ababba32456239c4b00: vain tests/actor-ui-camera01.py. Varmista --dock-height ja toteutuneen dockin korkeuden vastaavuus, kaksi RAF, 40px board-wrap-kaista, todellinen pointerdown/up target board-wrap, kameran/scene/world-invariantit. Lisäksi aito legacy-drawer ja b5-3d-erase valinta: drawer ei vapauta, natiivi työkalu vapauttaa, Valmis/Kamera palauttaa. Uusi CI avoin. Viimeisin vihreä palautus ed946c0d; #244:n blokkauskokeen evidenssi rajallinen, 17/38 kytkettyä komentoa testattu. Täysi OWN01, muut natiivipaneelit, fyysinen puhelin, shark 9/12, täydellinen runtime-graafi ja historia-auditointi avoinna. Ei sovellus-, taustakuva-, merge- tai tuotantomuutoksia.


## OWN01b2 – neutraali kosketussuoja ja vanhan palkin rajaus

OWN01b1 ec9ea18d9c746c8dac5e5ababba32456239c4b00, CI [#246](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46163040647) FAIL kokonaisuutena: source/build 53/53 PASS, browser 6/7 PASS, PERF 10/10 PASS. Vaaka rivi 638: asettuneesta inert-canvasin alueesta ei löytynyt vaadittua yhtenäistä 40px board-wrap-kaistaa; elettä ja legacy-handoffia ei suoritettu. Lokissa vanha cz-dock rect y313–400, uusi tilarivi y326–356 ja pääpalkki y356–412. Tämä osoittaa sijaintiristiriidan; ei vielä vahvista kameran lukitusvikaa. OWN01b2 2f8c4d8c + 902aba82b872705d55576db89f6caaece97a5fc3: nykyisen uiOwner-päätöksen johdannaisena läpinäkyvä, ei-renderöivä menu-core01-input-guard natiivin board-wrapin sisään; näkyvillä vain legacy-selector-tilassa. Canvas inert ennallaan, ei uutta moottoria/valikkoa. Vanhat kontrollit säilyvät kosketettavina suojan yläpuolella; rajattu cz-dockin sijainti matalan vaakaruudun legacy-selector-tilassa uuden tilarivin yläpuolelle. Testi vaatii todellisen guard-osuman, kameran/scene/world-invariantit, dockin sijainnin, suojan poistumisen, oikean legacy-drawer/eraser-handoffin ja paluun. Vain editor-patch.mjs ja actor-ui-camera01.py muuttuneet. Uusi CI avoin. Viimeinen vihreä palautus ed946c0d (#244, blokkitestin kohdistusvaraus). 17/38 yhdistettyä komentoa testattu molemmissa asennoissa aiemmin; täydellinen OWN01, fyysinen puhelin, shark 9/12, täydellinen runtime-graafi ja historia-auditointi edelleen avoinna. Ei mergeä, taustakuva- tai tuotantomuutoksia.


## OWN01b3 – yksi sijainnin kirjoittaja

OWN01b2 902aba82 CI [#248](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46163889859) FAIL 6/7; lähde/build 53/53 ja PERF 10/10 PASS. Vaaka rivi 629 legacy dock overlaps shared status/menu area. Lokki dock y313–400, status y326–356. Lähdekoodista varmennettu juurisyy: K055L layout r() k055g-tools.js:ssä siirtää cz-dockin bodyyn ja kirjoittaa inline bottom:Math.round(l)px!important visualViewportin mukaan (12px), joka syrjäyttää pilotin CSS bottom:86px!important. OWN01b3 beee9a4f + 47ff35caf64516530ffc2c53b67aa5dfc36d5bdd: K055L säilyy ainoana bottom-kirjoittajana, lukee nykyisen koordinaattorin dockBottomReserve()-varauksen (tilarivin todellinen yläreuna) vain explicit legacy-selector-tilassa. Omistajan vaihdossa kutsutaan olemassa olevaa layoutia; poistettu kilpaileva CSS bottom. Testi vaatii todellisen inline-arvon, priorityn ja rectin ennen/jälkeen drawer-avauksen; guard-osuman, kamera/scene/world-invariantit ja native handoff säilytetty. Uusi CI avoin. Viimeinen vihreä ed946c0d (#244, kohdistusvaraus). 17/38 aiemmin testattu. Täysi OWN01, fyysinen puhelin, shark 9/12, täydellinen runtime-graafi ja historia-auditointi avoinna. Ei mergeä, taustakuva- tai tuotantomuutoksia.


## OWN01b4a – geometria, näkyvyys ja syöteomistajuus

Vertaisarvio #246:n korjaukset: oikea [testitiedosto ja rivit](https://github.com/randuxnet-coder/astral-fusion2./blob/47ff35caf64516530ffc2c53b67aa5dfc36d5bdd/tests/actor-ui-camera01.py#L629-L690). Vaatimus 40px VAAKAsuuntainen kosketusreitti, ei 40px korkea kaista. #250:n native dock reservation PASS (dockBottom=statusTop=326, 86px important); r.649 neutral guard segment FAIL. Rakennus 53/53 PASS, browser 6/7 PASS, PERF 10/10 PASS. #astral-3d-active on olemassa olevan katselutilan tunniste; sitä ei poisteta. Yhteinen omistajuus määrittää erikseen näkyvyyden, varatun tilan ja syötön, ja natiivit omistajat toteuttavat päätöksen; ei uutta rinnakkaista moottoria tai blanket-hideä. Modalit ovat erillinen omistaja, pääpalkki säilyy kamerassa. OWN01b4a 9aac65342f4ee7153d36a5eba2d611f277e4a236: VAIN tests/actor-ui-camera01.py; mittaa olemassa olevan guardin ja canvasin rect/ancestry/computed CSS/inert/stacking, guardin CSS-säännöt, 8px ruudukon top-hit-jakauma ja hit-stackit, myös body-portaaleja. 40px hyväksyntäehto säilyy; jos ei löydy, kirjataan FAIL ja suoritetaan riippumattomat natiivi-handoffin ja muiden toimintojen testit samasta muuttumattomasta lähtötilasta; kokonaisuus jää pakollisesti FAIL. Ei arvattua layout- tai suojakerrosmuutosta. Uusi CI vielä avoin. Lähtö 47ff35ca, viimeinen vihreä ed946c0d (#244, kohdistusvaraus). Täysi omistajuussopimus, fyysinen puhelintesti, shark 9/12, täydellinen runtime-graafi ja historia-auditointi avoinna. Ei mergeä, taustakuva- tai tuotantomuutoksia.


## OWN01b4b – mitattu K04W-este

OWN01b4a [CI #252](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46165814483) FAIL 6/7; lähde/build 53/53 ja PERF 10/10 PASS. Landscape runtime: guard näkyvä, rect x70.75 y58.515625 w773.5 h176.484375, z=1, 357 top-hit ruudukko-osumaa. K04W:n lähes täysleveä header (DIV, parent k04w-desk) x80.75 y115.515625 w753.5 h52, 408 DIV + 136 title + 59 edit + 53 projects top-hit; lisäksi D16H y66.5–109.5 ja K055J y179–228. Guardin yhtenäistä 40px kaistaa ei löytynyt. K055L reservation 86px, dockBottom=statusTop=326 ja drawer PASS. Native eraser handoff, kamera, orientation ja M/L/G/H/I/K/J PASS, ainoa jäljellä oleva hyväksyntävirhe guard. Vertaisarvioijan #246 geometria päivitetty #252:n tiedoilla. OWN01b4b bc22c9f203e4dbd1097d4ec0b87a7d7f0d908db5: vain editor-patch.mjs, K04W edit-tilan header oikeaan reunaan, leveys min(48%,390px), title joustava, edit/projects säilyvät. Rajaus vain lyhyessä landscape legacy-selector-tilassa. Ei testimuutosta, ei uutta kerrosta tai z-index-kilpaa. Testin 40px hyväksyntävaatimus ja kaikki riippumattomat tarkastukset ennallaan. Uusi CI avoin · [CI #254](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46167267646). Kyseessä rajattu mitatun esteen korjaus; koko board-wrapin pysyvä aluejako, muiden paneelien omistajuus, fyysinen puhelin, shark 9/12, täydellinen runtime-graafi ja historia-auditointi kesken. Palautus ed946c0d (#244 kohdistusvaraus). Ei mergeä, taustakuva- tai tuotantomuutoksia.


## MENU-CORE01N – natiivit asusteet ja liikkeet

OWN01b4b bc22c9f203e4dbd1097d4ec0b87a7d7f0d908db5 [CI #254](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46167267646) SUCCESS 53/53 build, 7/7 browser, PERF 10/10. Todellinen 40px guard-ele: x82.75 y114.515625 -> x122.75; pointerdown/up target menu-core01-input-guard, kamera/scene/world invariantit PASS. Guard top-hit 357->692 (8px ruudukko); K055L reservation 86px ja drawer, legacy eraser handoff, orientation ja restored orbit PASS. Testi muuttumaton. Käyttäjä OK. MENU-CORE01N e6aaa95b + 6f7652bf49721fad300ccc15d78c316823f85f4b: kaksi uutta sovitinta models.outfits ja animate.browser nykyisiin D16S/D16R toggle/close-toimintoihin; omistajuus native-panel, canvas inert paneelin ollessa auki, tunnetun ei-transaktionaalisen kirjaston sulku ennen yhteiseen valikkoon siirtymistä; nykyisten paneelien rajaus stageen, ei uutta animaatiota tai kirjastoa. Testit avaaminen/sulkeminen, asusteet->liikkeet, ei automaattista asu- tai animaatiomuutosta, scene/world invariantit pysty/vaaka. 17/38 varmennettu, 2 uutta kytketty (19/38 ehdokas), CI avoin · [CI #256](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46167879093). Vain editor-patch.mjs ja actor-ui-camera01.py muuttuneet. Viimeinen vihreä palautus bc22c9f2. Koko OWN01, fyysinen puhelin, shark 9/12, täydellinen runtime-graafi ja historia-auditointi avoinna. Ei mergeä, taustakuva- tai tuotantomuutoksia.


## MENU-CORE01O – katselusuunnat ja hahmoon kohdistaminen

MENU-CORE01N 6f7652bf49721fad300ccc15d78c316823f85f4b [CI #256](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46167879093) SUCCESS 53/53 build, 7/7 browser, PERF 10/10. N outfits/motions native-panel ownership PASS pysty/vaaka, todellinen 40px guard-ele ja legacy-handoff PASS. Käyttäjä OK. MENU-CORE01O 615650e1 + 85d19343d74ae0c3d9af2fd011ba29729eb1665e: kaksi uutta sovitinta camera.views ja camera.find nykyisiin D14n/D14f paneeleihin. D14f:n oikea natiivi toggle astral-viewer-quick-d14f, ei rekisterin wrapper. Pilotissa alkuperäiset paneelit siirretään stageen pois board-wrapin leikkauksesta ja D16H:n piilotetusta traysta, käsittelijät säilyvät. D14f: tunniste ja Sulje samaan native toggle-polkuun. Nykyinen native-panel owner, canvas-portti ja sulku ennen päävalikkoa, ei uutta kameraa. Testit pysty/vaaka: avaus ei muuta kameraa, vaihto sulkee edellisen, finder close, oikea Etu-katselusuunta, Poistu tarkastelusta ja kameraan paluu, scene/world invariantit. Varsinaisen hahmon seuranta ei vielä testattu tässä. 19/38 varmennettu, 21/38 kytketty ehdokas. CI avoin · [CI #258](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46189696484). Vain editor-patch.mjs ja actor-ui-camera01.py muuttuneet. Viimeinen vihreä palautus 6f7652bf. Koko OWN01, fyysinen puhelin, shark 9/12, täydellinen runtime-graafi ja historia-auditointi avoinna. Ei mergeä, taustakuva- tai tuotantomuutoksia.


## MENU-CORE01P – muokkaustyökalut ja valo

MENU-CORE01O 85d19343d74ae0c3d9af2fd011ba29729eb1665e [CI #258](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46189696484) SUCCESS 53/53 build, 7/7 browser, PERF 10/10. O native views/finder ownership PASS pysty/vaaka, todellinen guard-ele edelleen PASS. Käyttäjä OK. MENU-CORE01P 8ac22b09 + b73a74343aad2214b3381fbf922bbc81bcf70c48: kaksi uutta sovitinta edit.native (cz-tools/cz-panel) ja edit.light (D14i). Yhteinen native-panel owner, nykyiset toggle/sulku-käsittelijät, canvas-portti ja sulku ennen päävalikkoa. Vain alkuperäinen D14i paneeli pilotissa stageen pois board-wrapin leikkauksesta; ei uutta työkalu- tai valaistusmoottoria. Testit pysty/vaaka: avaus ei armaa piirtoa eikä muuta valaistusta, paneelin vaihto, natiivi sulku, todellinen range-näppäinsäätö 0.25h ja palautus, scene/world invariantit. Kaikki cz-panelin yksittäiset toiminnot ja fyysinen valaistus eivät vielä varmennettuja. 21/38 varmennettu, 23/38 kytketty ehdokas. CI avoin · [CI #260](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46190343517). Vain editor-patch.mjs ja actor-ui-camera01.py muuttuneet. Viimeinen vihreä palautus 85d19343. Koko OWN01, fyysinen puhelin, shark 9/12, täydellinen runtime-graafi ja historia-auditointi avoinna. Ei mergeä, taustakuva- tai tuotantomuutoksia.
