# ASTRAL / FUSION 2 – elävä tiekartta

Versio 1.4 · 28.11.2026
Tämä on yhteinen, jatkuvasti täydennettävä tavoitteiden ja prioriteettien lähde. Ei julkaisu- tai toteutuslupa sellaisenaan.

## 1. Toimintamalli

- GitHub on pysyvä projektimuisti. Work on valinnainen; sen kiintiö ei pysäytä kehitystä.
- Riippumaton vertaisarvioija käyttää julkista [katselmointisivua](PEER-REVIEW.md) vain lukemiseen. Toteuttaja päivittää sivun merkittävillä tarkistuspisteillä ja uusilla varmennetuilla tuloksilla; päätökset säilyvät tässä tiekartassa ja Issue #2:ssa.
- Ennen työtä tarkista tämä tiekartta, [kehitysprotokolla](DEVELOPMENT-PROTOCOL.md), [työjono #2](https://github.com/randuxnet-coder/astral-fusion2./issues/2) ja [P0–P2 seuranta #1](https://github.com/randuxnet-coder/astral-fusion2./issues/1).
- Yksi yhteinen priorisoitu työjono kaikille toteuttajille, yksi aktiivinen toteutuskokonaisuus kerrallaan. GitHub Issue #2 on toteutus- ja tarkistuspisteloki, ei toinen prioriteettijono. Automaattiset testit ja rajattu auditointi voivat edetä tehtävän tukena. Varaa tiedostovastuu ja lähtö-SHA. Pienet tekniset välitallennukset, suuret toiminnalliset kokonaisuudet.
- Suunnitelma ja sen hyväksyntä ennen merkittäviä käyttöliittymä-/arkkitehtuurimuutoksia. Käyttäjän hyväksyntä tarkalle tuotanto-SHA:lle ennen promootiota. Testijulkaisut erikseen; kunnioita sovittua julkaisurajaa.
- Yksi yhteinen XYZ-maailma, yksi renderöintijärjestelmä, yksi animaatiokello. 2D on XYZ-geometrian projektio. Älä rakenna rinnakkaista moottoria tarpeettomasti.
- Kamera on ainoa oletusarvoinen 3D-kosketustila. Piirto, pyyhekumi, reitti, sijoittelu, siirto ja nivelet vain erikseen aktivoituina. Työkalun sulkeminen/hyväksyminen/peruuttaminen palauttaa kameraan; kameraele ei luo geometriaa tai reittipisteitä. Sama vaatimus tulevassa MULTI-PLACE01:ssa.
- Käyttöliittymä mobiili edellä; ei sekakielisiä valikkoja, käytä nykyistä kielijärjestelmää. Säilytä toimivat ominaisuudet ja offline-reaktorin riippumattomuus.

Tilat: IDEA = ei hyväksyttyä suunnitelmaa; SUUNNITTELU = määrittely auki; JONOSSA = sovittu tavoite; TYÖSSÄ = toteutus tai testaus käynnissä; ESTYNYT = nimetty este; OSITTAIN = toteutus tai testaus vajaa; HYVÄKSYTTY = sovitut hyväksyntäehdot täyttyneet; JATKUVA = rajattavina tehtävinä ylläpidettävä tavoite. Julkaisu on erillinen tila. Älä käytä prosentteja ilman mittaria.

## 2. Nykyinen tilanne

| Tarkistuspiste | Tila 28.11.2026 |
|---|---|
| Yhteinen kehityshaara fix/bug-cam01 | 05bad943; PR #4 yhdistetty |
| Eristetty ACTOR05d–f / MENU-CORE01 | a0aa0018, PR #5 avoin; CI 46138554190: 53/53 build, source PASS, integration FAIL (rabbit-paluun ohjain). Viimeisin täysin läpäissyt CI 36743eed. Ei uutta julkaisua. |
| STAB-MAP01 | 1a8f548a (vain dokumentaatio); 77/77 staattisesti indeksoitu, keskeiset kirjoitusketjut tunnistettu, paikalliset olemassa olevat testit PASS. Täysi historia/RW-jäljitys ja uudelleenrakennus AVOIN. |
| STAB-TEST01 | b72570e2, CI 46146075954: source/build PASS; 3/5 browser PASS (pilot pysty/vaaka, rabbit preset +1), normal ja rabbit-top FAIL; perf 10/10 PASS. D16D esitystilan automaattikäynnistys ja dockin piilotus varmennettu lokista. Normal geometria 0→100/undo 0→2 ennen kameraelettä, viivästetty D16C epäily. |
| STAB-RETURN02 / BOOT01 | 649f5752, CI 46147718269: source/build PASS, generated D16D 10/10 PASS, 4/5 browser PASS; rabbit-top ja rabbit-preset molemmat +1 ja Esitys/Muokkaa PASS. Normal FAIL ennen kameraelettä: D16C lastBoot ok, 6 taloa, 2 hahmoa, strokes 0→100, undo 0→2. Perf 10/10 PASS. Normaalia alustusta ei muutettu. Palautus b72570e2. Ei fyysistä tai verkkojulkaisua. |
| STAB-BOOT02 | f310a06b + c6ca535a: 7 erillistä selaintestiä, normaali kaupunki/reload, tallennetun työn suoja ja tyhjä työtila + vehicle erikseen. CI 46149084368 SUCCESS: source/build 53/53, D16D 10/10, browser 7/7, perf 10/10. City/reload, saved startup ja empty/vehicle PASS. Vain testit/CI, ei sovelluskoodi- tai tuotantomuutosta. Fyysinen hyväksyntä avoin. Palautus 649f5752. |
| STAB-INPUT03 | a21d5059, CI #212 FAIL 4/7: pilot pysty/vaaka modal intercept, city väärä zoommittari. Vehicle/saved/rabbit PASS. | 
| STAB-INPUT04 | f2838d59: CI #214 SUCCESS, 7/7 browser, 53/53 build, 10/10 perf; zoom ja paneelivaihto PASS. Fyysinen testi avoinna. |
| MENU-CORE01G | af412933: CI #216 SUCCESS, browser 7/7; yhteinen Esiasetukset ja pilotin paluu PASS. |
| MENU-CORE01H | 39069567: CI #218 FAIL 5/7; huonevalikon sulkeminen molemmissa asennoissa FAIL; Animoi ei saavutettu. |
| MENU-CORE01H1 | 545c3651: CI #220 SUCCESS, 7/7 browser; D16B sulku ja Animoi enter/exit PASS pysty/vaaka. |
| MENU-CORE01I | c1bc5143: CI #222 SUCCESS, 7/7 browser; Aikajana ja Kohtausketju PASS. |
| MENU-CORE01J | e51a0678: Reitit ja natiivin reittityökalun omistajuus; CI vahvistamatta. Palautus c1bc5143. |
| Vertaisarviointi | [Julkinen lukukatselmointisivu](PEER-REVIEW.md), 0702fadd. README ja kehitysprotokolla päivitetty; arvioija lukee, toteuttaja päivittää. Ei uutta työjonoa tai automaatiota. |
| Käyttäjän pupukoe | Maastokontakti ja valikko hyväksytty pääosin; 100 eri animaatioissa toimii mutta raskas; tunneli puuttuu valikosta; tarkka FPS ja laitemalli avoinna |
| PERF-BASE01 | 918cd77d; CI 46130159656 SUCCESS, 53/53 build ja 10/10 kuormituskoetta. 100 pupua mixed redraw p50 262,5 ms / p95 290,3 ms; 1,915 MB/päivitys. Fyysinen puhelinmittaus avoinna. |
| Tuotanto | Viimeksi varmennettu 864d7fb5, Tarot-julkaisu; ei muutosta tässä tiekartassa |

Palautuspiste ennen mittaustyötä d9c910f4. [Testiversio ACTOR05f](https://astral-fusion2-alfa-a8vdyg0ri-randuxnet-4977.vercel.app/liitutaulu/?uiTest=1&sharkTest=1&placeTest=1&actorCapacity=100&rabbitLoad=1).
[CI-seuranta](https://github.com/randuxnet-coder/astral-fusion2./actions).

## 3. Yksi yhteinen priorisoitu työjono

Kaikki 22 tavoitetta samassa järjestyksessä. Ei erillistä Work-jonoa, pääpolkua, korjausjonoa tai ideajonoa. Järjestys perustuu tietojen ja tuotannon eheyteen, todettuihin käyttöesteisiin, teknisiin riippuvuuksiin ja koko Astralille saatavaan hyötyyn. P0-P2 on jatkuva toimintaehto, ei loputon toteutusvaihe. ACTOR-UI:n RETURN-diagnoosi ja STAB-BOOT02:n erilliset regressioportit läpäisty. Seuraava rajaus: omistajuussopimus ja MENU-CORE01:n jäljellä olevat regressiot, erityisesti normaalin kaupungin kameraeleet ja muut tallennettavat objektityypit; PERF-BASE01:n CI-vertailutaso on tallennettu, fyysinen mittaus tehdään ennen optimointia. Sijoittelu → kello → optimointi → nivelmoottori säilyy peräkkäisenä. Kriittinen todettu kaatuminen, tiedon menetys tai tuotannon este voidaan nostaa kärkeen; kirjaa perustelu. Jono ei ole lupa aloittaa hyväksymätöntä suunnitelmaa tai tuotantojulkaisua.

| Prioriteetti / pysyvä ID | Tavoite | Tila | Hyväksynnän ydin / tehtävän sisältö | Perustelu / riippuvuus |
|---|---|---|---|---|
| 01 P0-P2 | Projektin eheys ja palautuspisteet | JATKUVA | Yhteinen muisti, julkisen historian tietoturva, tuotannon palautettavuus, 77 rakennusvaiheen kartoitus ja yksinkertaistaminen, riippuvuuksien lukitus, nopea testaus | Käyttäjän hyväksymä vakautusjärjestys: rajattu STAB-MAP01 ja minimivarmennus ennen ACTOR-UI:n laajempia korjauksia. Jatkuva toimintaehto, ei loputon estävä työpaketti. |
| 02 PERF-BASE01 | Suorituskyvyn lähtömittaus | OSITTAIN | Toistettava 1/10/25/50/100 sama/eri liike, CPU/ruutukesto ja muistikuorma mahdollisuuksien mukaan, puhelinmittaus erikseen | CI-lähtötaso valmis, fyysinen mittaus vielä avoinna; siirry ACTOR-UI:hin, puhelinmittaus ennen suorituskykyoptimointia. |
| 03 ACTOR-UI | Valinta, vapaa kamera ja integraatio | TYÖSSÄ | Käyttäjän kuva: keltaiset viivat syntyivät luvatta piirtäessä kameraa käännettäessä. Kamera oletuksena; eksplisiittiset muokkaustilat, kuvaava kohdenimi indexin sijaan, kamera-asetusten säilyvyys ja PR #5 regressiot. 36743eed: CI 46132326297 SUCCESS; 53/53 rakennusvaihetta, 25/25 policy-testiä, Chromiumin normal board + rabbit preview -kosketustestit PASS, PERF-BASE01 uusinta PASS; fyysinen ja kaikkien työkalujen elinkaaritesti avoinna. Käyttäjätesti 28.11. epäonnistui: piirrosta ei päässyt takaisin pupujen testaukseen; ajoneuvovalikko peittää ohjaimia. RETURN01 ba2cbc16: selaintesti 46133587833 osoitti nimikirjoituksen peittävän Animoi-paluupainikkeen. PRESET01 a9ee1bdf: käyttäjän hyväksymä yhteinen Esiasetukset-valikko, 8 rekisterikohtaa (7 avattavaa testitilaa, seikkailu kehitteillä), korjattu nimikirjoituksen sijainti, erilliset testitilat ja paluupolku. CI 46134608770: 53/53 rakennusvaihetta ja 29/29 rekisteri-/reititystestiä hyväksytty; selaintesti epäonnistui Muokkaa 3D -painikkeen klikkauksessa. MENU-CORE01 käyttäjän hyväksymä yhteinen valikkoarkkitehtuuri ja neljä korjattua esiasetusluokkaa, suunnittelu ennen uutta koodia. Kaikkien esiasetusten varsinaista käynnistystä ei vielä varmennettu. | Uusi sijoittelu riippuu luotettavasta valinnasta ja kamerasta. |
| 04 UFO-ENTRY | UFO-esityksen käynnistysvirhe | OSITTAIN | Etusivun UFO-käynnistysvirhe; Facebookin sisäinen selain; testaa esityksen 120 s kokonaisuus | Julkinen aiemmin havaittu käyttöeste; toista ennen korjaamista. |
| 05 MAINT-3D | Huollon ja liitutaulun tiedon eheys | OSITTAIN | Huolto → puhdas liitutaulu → palautus, alkuperäinen ja muokattu osa erikseen, regressiot | Kohdennettu regressiovarmennus suojaa jo toimivaa reaktoria. |
| 06 MULTI-PLACE01 | Vapaa, satunnainen ja ryhmitetty sijoittelu | SUUNNITTELU | Yksittäinen tähtäinsijoitus, piirretty alue, esikatselu, hyväksyntä, itsenäiset kopiot ja ryhmät | Seuraava suuri ominaisuus; hyväksy suunnitelma ennen koodia, välttämättömät magneettiriippuvuudet mukaan. |
| 07 SCENE-CLOCK-JATKO | Yhteinen animaatiokello ja itsenäiset tahdit | OSITTAIN | Yhteinen, ryhmä- ja yksilötahti, omat aloitusajat, vaiheet, nopeudet; deterministinen kelaus ja tauko | Heti sijoittelun jälkeen käyttäjän päätöksen mukaisesti. |
| 08 ACTOR-PERF01 | Yhteinen suorituskyvyn optimointi | JONOSSA | Vertailu lähtötasoon; geometrian jakaminen, turvallinen muokkaus, maastokontakti, kameran sujuvuus, kapasiteettimittaus | Optimoi uusi todellinen sijoittelu ja eritahtinen liike, ei määrärajan nostoa ilman mittausta. |
| 09 XYZ-JOINT | Yhteinen XYZ-nivelmoottori | OSITTAIN | Hyödynnä nykyinen D07f/CAM01d6–d7, yhtenäinen nivelhierarkia, liikkeet ja avainruudut; ei uutta rinnakkaista moottoria | Perusta liikkeille ja liikkuville kiinnityksille. |
| 10 BOARD-MAGNET | XYZ-piirto ja magneettityökalu | OSITTAIN | Jatkuva viiva, kolme ankkuria, A/B-lukitus, viimeiset viisi kohdetta, 2D/3D-projektiot, undo/redo | Sijoittelulle välttämättömät osat MULTI-PLACE01:ssa, muu viimeistely tässä. |
| 11 ROUTE-ATTACH | Reitit ja liikkuvat kiinnityspisteet | OSITTAIN | Reittien yhdistely, itsenäinen kamera, liikkuvat kiinnityspisteet, lohikäärmeen lento/laskeutuminen/kävely | Riippuu vakaasta kellosta, sijoittelusta ja nivelmoottorista. |
| 12 SCENE-LINK | Esitysten yhdistäminen | SUUNNITTELU | Yhteiset hahmot, reitit ja tapahtumat; esitysten vapaa sijoittelu, paikallisen ja maailman XYZ:n muunnokset | Yhteinen XYZ-maailma ja tapahtumat; ROUTE-ATTACH riippuvuus, ei päällekkäistä toteutusta. |
| 13 WORLD-SAVE | Maailmojen tallennus ja julkaiseminen | SUUNNITTELU | Geometria, maasto, hahmot, ryhmät, reitit, kiinnitykset ja aikajana yhdessä; palautus ja versiot | Tallennuksen perusturvallisuus aina mukana; laaja maailman tallennus kun tietomalli vakiintunut. |
| 14 REACTOR | Fuusioreaktorin jatkokehitys | JATKUVA | IFE-malli, yksi laskin, rullakammio/blanket/FLiBe-reitit, lämpöketju, magneettikäämit, online/offline yhteinen lähde; tutkimusmerkinnät erikseen | Astralin ydinosuus; seuraava rajattu tehtävä määritellään, kriittiset regressiot nostetaan kärkeen. |
| 15 TAROT-Q78 | Tarotin yksilölliset pohdinnat | OSITTAIN | 78 yksilöllistä pohdintakysymystä, suuren/pienen arkanan erot; tarkista tuotanto ja PR #3 ennen muutoksia | Jo pitkällä olevan julkisen ominaisuuden varmennus, ei tarpeetonta uudelleenrakennusta. |
| 16 ACTOR-TUNNEL | Pupun itsenäinen tunnelinkaivuu | JONOSSA | Valitun pupun itsenäinen kaivaminen; maastomuutoksen hallinta, vanha sirkustunneli säilyy | Kello ja maastosidonta valmiina ennen itsenäistä kaivamista. |
| 17 PRINT-3MF | 3MF ja 3D-tulostus | SUUNNITTELU | 3MF-osat, mittakaava, värien ja osien valinta, osien levitys, kammion palapeli ja tulostettavuus | Riippuu eheästä muokattavasta geometriasta ja huoltopalautuksesta. |
| 18 LOD | Automaattinen pintatarkkuus | JONOSSA | Etäisyys- ja kuormaperusteinen tarkkuus, alkuperäinen muokattava geometria säilyy | Suorituskykyperusta ennen raskaampia visuaalisia ominaisuuksia. |
| 19 LIGHT | Valaistus, varjot ja heijastukset | JONOSSA | Yhteinen valaistus, säädettävä laatu ja suorituskyky | LOD ja optimointi rajoittavat kuormaa. |
| 20 MATERIAL | Materiaalit, tekstuurit, iho ja turkki | JONOSSA | Iho, turkki, vaatteet, pinnat, värit, materiaalien muokkaus | Rakentuu valaistus- ja geometriaperustalle. |
| 21 OBS | Observatorion jatkokehitys | SUUNNITTELU | Yhteinen ympäristö, ideataulu, olemassa olevat paluureitit ja vesileimat säilyvät | Hyödyntää valmista yhteistä 3D-ympäristöä. |
| 22 OBS-VOICE | Observatorion puhetoiminnot | SUUNNITTELU | Online-observatorion puhedemo, käyttäjän rajattu tunnistus, FI/EN-transkriptio; offline ei riipu puheesta | Valinnainen online-ominaisuus, ei ydintoimintojen edellytys. |

Uudet tavoitteet lisätään tähän samaan taulukkoon pysyvällä ID:llä ja IDEA-tilalla, perusteluineen. Prioriteetti voidaan muuttaa ilman ID:n vaihtamista. Hyväksytyt tavoitteet merkitään HYVÄKSYTTY-tilaan, ei poisteta historiasta.

### Vertaisarvioitu vakautusjärjestys (P0-P2 ja ACTOR-UI, ei uusi jono)

Käyttäjän hyväksyntä 28.11.2026: vakautetaan ohjausvastuut ennen uusien riippuvaisten ominaisuuksien lisäämistä. Säilytetään kaikki 22 pysyvää tavoitetta, vanhat palautuspisteet ja toimivat moottorit. Ei kokonaan uutta sovellusta.

- Turvallisuus ja palautettavuus: julkinen Git-historia, salaisuuksien mahdollinen mitätöinti/uusiminen, tuotannon puhdas rebuild; ei salaisuusarvoja lokeihin. Rajattu tekstivientihaku ei ole turvallisuushyväksyntä.
- STAB-MAP01: [77-vaiheinen staattinen indeksi ja tarkennetut riippuvuudet](BUILD-DEPENDENCIES.md) (1a8f548a). Täydennä ajonaikainen luku/kirjoitusjäljitys täydestä checkoutista, hyödynnä jo tehty 26.11. rakennusvertailu. Ei muutoksia vanhoihin vaiheisiin kartoituksen aikana.
- STAB-TEST01: rajatut moduulikohtaiset savutestit ja riippumattomat integraatiotulokset, ei täydellistä kattavuutta ennakkoehtona. Diagnostiikka erilleen hyväksyntätesteistä. Koko projektin testit vaiheittain; lock-tiedosto ja rakennusympäristö omassa muutoksessaan.
- RETURN-diagnoosi ennen korjausta: todellinen selaintila ennen paluuta ja sen jälkeen; presentation-d16d:n automaattinen esitystila varmennettu CI 46146075954 rabbit-top-lokissa; kohdennettu korjaus 64763cf3, CI 46147718269 molemmat paluut ja +1 sekä Esitys/Muokkaa PASS. STAB-BOOT02 erottaa D16C-käynnistysskenaariot käyttäjän hyväksynnällä. Korjaa vain todettu syy; säilytä normaalin esityksen toiminta. Varmista +1:n todellinen painallus, hahmot ja geometria, palaaminen myös esiasetuksista.
- Omistajuussopimus ennen laajempaa ele-/paneeliuudistusta: yksi eleen omistaja, työkalukohtaiset tilat, eksplisiittinen elinkaari; erilliset paneeli-, esitys- ja playback-tilat. Päätä olemassa olevien käsittelijöiden perusteella tarvitaanko yhteistä reititintä, ei uutta pysyvää kolmatta kerrosta.
- MENU-CORE01: hyödynnä UI03a-politiikkaa, UI03b:n eristystä ja UI03c:n yhteensopivuutta; yksi omistaja. Testaa ennen vanhojen ohjainten poistamista.
- Rakennusrekisterin yhtenäistäminen ja historiallisten muunnosten asteittainen yhdistäminen vasta erillisinä testattuina muutoksina. Vanha/uusi tuotostiedostovertailu + käyttäytymisinvariantit. Vastaavuuden jälkeen poista tarpeeton vaihe.
- Päättyminen: kukin kokonaisuus rajataan hyväksyntäkriteereillä, checkpointilla ja seuraavalla tehtävällä. Riippuvainen ominaisuuskehitys jatkuu, kun sen tarvitsemat järjestelmät vakaat; kaikkea teknistä velkaa ei tarvitse ensin poistaa. Ei keksittyjä valmistumisprosentteja. Fyysinen käyttötesti ja verkkojulkaisu erillisiä.

### MENU-CORE01 – kasvavan käyttöliittymän yhteinen arkkitehtuuri

[Nykyisten valikkojen inventaario ja toteutussuunnitelma](MENU-CORE01.md), 39196506. Staattinen katselmus valmis ensimmäiselle suunnittelukierrokselle; generoitu DOM, kosketusalueet ja tarkka mobiiliasettelu vielä varmennettava.

Käyttäjän hyväksymä periaate 28.11.2026: selkeä valikkohierarkia on kasvavan Astralin ydin. Toteutussuunnitelma ennen sovelluskoodia, osana nykyistä ACTOR-UI-prioriteettia; ei uutta rinnakkaista jonoa.

| Päävalikko | Sisältö |
|---|---|
| Kamera | Katselukulma, kohdista, seuraa, kamera-asetukset |
| Mallit | Yksittäiset hahmot, objektit, asusteet ja mallikirjasto |
| Muokkaa | Valitse, piirrä, pyyhi, magneetti, sijoita, ryhmä, nivelet, materiaalit |
| Animoi | Hahmon liikkeet, reitit, aikajana, tapahtumaketjut |
| Esiasetukset | Valmiit ympäristöt, esitykset, rakentaminen ja kehitystestit |

2D/3D on erillinen katselutavan vaihto samaan XYZ-maailmaan. Viisi päävalikkoa ja yksi yhteinen suljettava sisältöpaneeli; tarkka sijainti, mitoitus ja kontekstikohtaiset pikatyökalut varmennetaan mobiililuonnoksella ennen toteutusta. Yksi paneeliomistaja, yksi aktiivinen muokkaustila; valikon avaaminen ei aktivoi työkalua eikä muuta geometriaa. Kamera perustila. Hyväksy/peruuta/sulje palauttaa kameraan. Säilytä kaikki toimivat alkuperäiset käsittelijät, tallennus, paluupolut ja kielijärjestelmä. Älä peitä valikkoja vesileimalla tai toisella ohjaimella. Uudet toiminnot lisätään yhteiseen rekisteriin, ei uusia kelluvia painikkeita. Vanha käyttöliittymä säilyy palautuspisteessä; vaiheittainen siirtyminen ja regressiotestit.

Esiasetusten korjattu luokittelu:
- Ympäristöt: Haiallas, maastokokeilu. Fyysiset pinnat ja maasto; hahmot ja animaatiot erillisiä.
- Esitykset: Sirkusesitys, UFO:n noutoesitys, kymmenen pupun seikkailu (kehitteillä).
- Rakentaminen: Taikurin talo. Erillinen rakennus- ja huonetesti, myöhemmin hahmojen ympäristöön reagoimisen kehitysalusta (seinät, ovet, portaat, esteet, esineet, vuorovaikutus ja kulkureitit). Ei yleinen maastoympäristö.
- Kehitystestit: Pupujen testaus, ajoneuvo · 3D. Ajoneuvon tekninen testi erillään UFO:n valmiista noutoesityksestä.

Esiasetuksen valinta ei käynnistä sitä; erillinen käynnistys, testityön eristys ja turvallinen paluu aiempaan tallennettuun työtilaan. Myöhemmin MULTI-PLACE01 mahdollistaa esiasetusten sijoittelun omaan maailmaan. Hahmojen reagointi kirjataan tässä tulevaksi suunnittelutavoitteeksi, ei toteutetuksi ominaisuudeksi; varsinainen toteutus ajoitetaan nivel-, reitti- ja kiinnityspohjan jälkeen.

Toteutusjärjestys: inventoi nykyiset toiminnot ja valikko-omistajat, määrittele yhteinen rekisteri ja tilasiirtymät, tee mobiililuonnos ja käy se läpi käyttäjän kanssa, siirrä nykyiset toiminnot olemassa oleviin moottoreihin kytkettyinä, testaa avaaminen/sulkeminen/paluu ja tietojen säilyvyys, vasta sitten uudet sijoittelutoiminnot. Hyväksyntä: todelliset painallukset (ei pakotettuja klikkeitä), pysty/vaaka, pieni näyttö, valikon sisältö ja kaikki säilytettävät toiminnot, kameraeleet, esiasetusten yksittäiset käynnistykset, tallennus/palautus, A16 tai käyttäjän ilmoittama testilaite.


## 4. MULTI-PLACE01 – seuraava toiminnallinen kokonaisuus

Käyttäjän määrittelemät vaatimukset 28.11.: yksi pupu/hahmo/objekti sijoitetaan tähtäinristikolla ja vähintään pinta-, skaala- ja suuntavalinnoilla. Ryhmä sijoitetaan käyttäjän piirtämän alueen sisälle satunnaisesti tai muodostelmassa. Käydään läpi ennen toteutusta.

- A: valitse kirjastomalli tai olemassa oleva objekti/ryhmä. XYZ-ristikko, läpikuultava esikatselu, maasto/objektipinta/vapaa tila, koko, suunta, korkeus, XYZ-kierto, valinnainen magneetti, pinoaminen, peruuta/hyväksy.
- B: suljettu XYZ-rajaus pinnalla tai työtasossa; satunnainen hajonta tai muodostelma (ruudukko/kehä). Reitti ja vapaa 3D-tilavuus kuuluvat laajennukseen. Rajaus säilyy kameran vaihtuessa. Määrä, minimiväli, siemen, valinnainen koko/kierto/värivaihtelu.
- C: jokaisella kopiolla pysyvä yksilöllinen tunniste, kokoelmalla ryhmätunniste; alkuperäinen muuttumaton, per-kopio muokkaus ja koko ryhmän muokkaus. Erä yhtenä kumoamistoimintona, esikatselu ei muuta tallennettua geometriaa.
- D: ei päällekkäisyyksiä oletuksena; toteutunut/hylätty määrä ja syyt näkyviin. Kameraele ei vahvista sijoitusta. Kaikki geometria aidosti XYZ.
- E: ensimmäinen tekninen rajaus tavallisiin linkittämättömiin muotoihin ja ryhmiin, ja olemassa olevan pupulisäyksen yhteensopivuus. Nivel-, 3MF-, kiinnitys- ja animaatioviitteiden turvallinen monistus myöhemmin. Uusien kopioiden määrä enintään 100 eristetyssä testissä ja aina nykyisten tallennus-/geometriarajojen mukaan. Ei uutta julkista kapasiteettirajaa.
- GROUND-BASE: myös täysin puhtaalla 3D-työpöydällä on aina tasainen XYZ-pohjataso maailman kuution alarajalla. Oletuksena näkymätön, käyttäjä voi näyttää sen. Pinnan näkyvyys ei vaikuta sijoittelun korkeushakuun eikä maastokontaktiin; ei vettä, mäkiä tai ylimääräisiä objekteja tyhjän maailman oletuksena. Hyödynnä nykyistä AstralTerrainD14B:n sample/polygons-erottelua ja samaa renderöintimoottoria, ei toista maastoa/canvasia. Pohjan Y ja XZ-rajat johdetaan yhteisestä maailman koordinaattirajasta (ei oleteta nykyisen maaston -0.57 korkeutta kuution alarajaksi; tarkista koordinaattimuunnos). Sijoitettava hahmo lepää pohjalla jalkojen/geometrian alareunasta; skaalaus ja suunta huomioidaan. Maastovalinta ei tuhoa käyttäjän tallennettua maastoa tai geometriaa. Vapaa XYZ ja objektipinta säilyvät. Pohjataso ei ole tavallinen valittava/monistettava objekti. Testaa tyhjä työpöytä, piilotettu/näkyvä pohja, yksittäinen pupu, ryhmät, maastovaihto, tallennus/palautus ja kameraeleet. Toteutussuunnitelma ennen koodia.
- F: esitysten kokonaismuunnokset myöhemmässä SCENE-LINK-vaiheessa. Staattinen kopio oletuksena, animaatio/reitti valinnaisesti. Jaettu muuttumaton geometria ja copy-on-write ACTOR-PERF01-vaiheessa, ei oleteta vielä toteutetuiksi.

Testaa lähteen säilyvyys, XYZ-pinnat, raja, deterministisyys, minimiväli, tunnisteet, ryhmät, undo/redo, save/reload, kamera ja valinta. Suunnitelman avoimet yksityiskohdat hyväksytään ennen sovelluskoodia.

## 5. Hyväksyntä- ja etenemismerkintä

Jokaisen tarkistuspisteen yhteydessä lisää työjonoon ja päivitä tämän tiedoston tilarivi:

- Päivämäärä, ID, tarkoitus, toteuttaja, haara, lähtö-SHA ja palautus-SHA.
- Suunniteltu / toteutettu / automaattisesti testattu / fyysisellä laitteella testattu (laitemalli ja todellinen havainto) / julkaistu (preview tai tuotanto, SHA ja URL).
- Hyväksytyt, epäonnistuneet ja avoimet testit. Todellinen mittaustulos ja mittausympäristö. Ei arvauksia.
- Seuraava tehtävä, riippuvuudet ja tiedostovastuu. Linkki commitille, CI-ajoon ja käyttötestiin.

## 6. Uusien tavoitteiden lisäys

Lisää uusi tavoite suoraan luvun 3 ainoaan taulukkoon: pysyvä ID, tavoite, tila IDEA, hyväksynnän ydin ja perustelu/riippuvuus. Käyttäjän päätöksen jälkeen määrittele järjestys ja tilamuutos. Älä keskeytä keskeneräistä toteutusta ilman perusteltua tarvetta ja tallennettua palautuspistettä. Säilytä myös hyväksyttyjen tavoitteiden historia. Älä käytä erillisiä prioriteettilistoja; #2:n kommentit ovat tapahtumaloki ja tehtävävarauksia.

## 7. Muutoshistoria

- 28.11.2026 · v1.0: koottu aiemmista Astralin suunnitelmista, GitHubin työjonosta ja viimeisimmistä käyttötesteistä. Sijoittelu ennen kellon viimeistelyä, optimointia ja nivelmoottoria. Avoimet tavoitteet erilliseen jonoon. Käyttäjän pyyntö elävästä tiekartasta. Vain dokumentaatio; ei tuotannon eikä sovelluskoodin muutosta.

- 28.11.2026 · v1.1: käyttäjän päätöksellä yhdistetty pääpolku ja rinnakkainen jono yhdeksi 22 tavoitteen prioriteettijärjestykseksi. P0-P2 yhteinen toimintaehto, lähtömittaus seuraava rajattu tehtävä, kriittiset integraatio- ja julkiset regressiot ennen uuden sijoittelutyökalun toteutusta. Yksi aktiivinen työpaketti; ei erillistä Work-prioriteettijonoa. Kaikki vanhat tunnisteet säilytetty. Vain dokumentaatiomuutos.

- 28.11.2026 · v1.2: valikkoarkkitehtuuri nostettu ACTOR-UI:n ytimeen, esiasetusten neljä luokkaa korjattu käyttäjän ohjauksella; taikurin talo rakentamisen ja tulevan hahmoreagoinnin testinä. Dokumentaatio, ei sovelluskoodimuutosta.

- 28.11.2026 · v1.3: käyttäjän hyväksymä vertaisarvioitu vakautusjärjestys, STAB-MAP01 1a8f548a, 77 vaiheen staattinen indeksi, rajattu tietoturvahaku ja testilähtötaso. Päivitetty a0aa0018/CI 46138554190 tilanne. Kaikki 22 tavoitetta säilytetty. Ei sovellus- eikä tuotantomuutoksia.

- 28.11.2026 · STAB-TEST01: 2f6ba646 + b72570e2. Vain tests/actor-ui-camera01.py ja .github/workflows/bug-cam01.yml muuttuneet lähtöön a0aa0018 verrattuna. Uuden CI-ajon käynnistymistä/tulosta ei vielä varmennettu. Jatka diagnoosista, ei sokkokorjausta.

- 28.11.2026 · STAB-RETURN02/BOOT01: b72570e2 CI 46146075954 3/5, juurisyy varmennettu rabbit-top. 64763cf3 ja 649f5752, vain generated patch ja testikoodi; normaalia D16C-alustusta ei muutettu. Uusi CI 46147718269 käynnissä, palautus b72570e2. Ei julkaisua.

- 28.11.2026 · v1.4: vertaisarvioijan julkinen lukukatselmointisivu 0702fadd, README 3cf2187e, protokolla e34d9917. CI 46147718269 4/5, molemmat rabbit-paluut PASS, normal D16C -alustuksen geometrialisäys varmennettu. Pyydetään riippumaton arvio aloitusskenaarion ja eksplisiittisesti tyhjän työtilan erottamisesta. Ei muutoksia sovelluskoodiin, CI:hin tai tuotantoon tässä dokumentaatiokokonaisuudessa.

- 28.11.2026 · STAB-BOOT02: vertaisarvioinnin hyväksytty testierottelu, f310a06b + c6ca535a, CI 46149084368 käynnissä. PEER-REVIEW e3316a6b. Ei sovelluskoodimuutosta tai julkaisua. Seitsemän tapausta; tulos vahvistettu seuraavassa merkinnässä.

- 28.11.2026 · STAB-BOOT02 CI-varmennus: CI 46149084368: source-checks ja integration-build SUCCESS; BUILD01 53/53, generated D16D 10/10, kaikki 7/7 erillistä selaintapausta PASS, PERF-BASE01 10/10. City/reload: 100 strokes, 6 taloa ja 2 hahmoa säilyivät, previously-loaded. Saved: 1 aidolla kosketuksella piirretty viiva säilyi normaalilla URL:lla, existing-work, ei kaupunkia. Tyhjä: user-override, 0 geometriaa/undo/hahmoa/objektia lähtötilassa; kamera-, piirto- ja vehicle-paluutesti PASS. Molemmat rabbit-paluut ja pilot pysty/vaaka PASS. 100 mixed redraw p50 127,5 ms / p95 143,4 ms; Chromium software WebGL, ei laitteen FPS eikä optimointiväite. Ei fyysistä testiä tai julkaisua. Palautus 649f5752. [Lokit](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46149084368/job/140991463759). ACTOR-UI pysyy TYÖSSÄ (fyysinen testi, kaikki työkalut/esiasetukset ja omistajuussopimus avoinna). Ei uutta korjausta D16C:hen ilman todennettua virhettä. Seuraava rajattu tehtävä: MENU-CORE01 ja ohjausvastuut olemassa olevan PR #5:n sisällä. Ei uutta rinnakkaista jonoa.

- 28.11.2026 · STAB-INPUT03 a21d5059da929378b6a8b76a3dda20a00bbd1fb0 (PR #5, fix/actor05c-camera-frame), palautus c6ca535a. Vain tests/actor-ui-camera01.py muuttui (+50/-5, Git-vertailu). Olemassa olevat seitsemän tapausta säilyvät; city-reload jälkeen todellinen valikon avaus/sulku, yhden sormen orbit, kahden sormen zoom ja touchCancel, geometrian/reittien/6 talon ja 2 hahmon säilyminen. Kamera/Muokkaa-pilotissa toggle, suora paneelivaihto ja todellinen piirtäminen sekä takaisin kameraan myös vaakasuunnassa. Uuden CI:n ajoa/tulosta ei vielä saatu commit-haulla; ei hyväksyntää. Aiempi c6ca535a CI 7/7 PASS säilyy viimeisenä varmennettuna. Haialtaan diagnostiikka 9/12 (kolme timeoutia), muu tallennettujen objektityyppien suoja ja fyysiset testit avoinna. Ei sovellus- eikä tuotantomuutoksia.

- 28.11.2026 · STAB-INPUT03 (a21d5059), CI [#212](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46150368678) FAIL: source/build 53/53 ja perf 10/10 PASS; 4/7 browser PASS (saved, normal/vehicle, rabbit-top ja rabbit-preset). Kaupungin käynnistys/reload ja orbit läpäisty ennen pinch-etäisyysassertiota; native 02cz-3d.js 2438–2492 turn-mode muuttaa zoom-kerrointa, ei välttämättä etäisyyttä. Pilot pysty/vaaka FAIL: dialog#menu-core01-panel intercepts pointer events, showModal() estää pääpalkin uudelleenpainalluksen. STAB-INPUT04 772f3928 + f2838d59579d38fa4e5ccaeea6c115db30ad3809: zoomtesti lukee todellisen natiivin projektiokertoimen (AstralTerrainNativeD14C.camera()), ei poista invariantteja; pilotissa show() ja paneeli alapalkin yläpuolelle, stage.inert paneelin ajan, palautus suljettaessa, Escape, aria-expanded ja suora paneelivaihto testataan. Git-vertailu vain editor-patch.mjs ja actor-ui-camera01.py. Ei uutta CI-tulosta vielä; viimeisin kokonaan PASS c6ca535a (#209:n sijasta käytä run-ID:tä 46149084368). Palautus a21d5059, viimeinen vihreä c6ca535a. Fyysinen testi, kaikki esiasetukset, haialtaan auditointi (9/12), runtime R/W -kartta ja laaja historiaturvallisuus avoinna. Ei julkaisua tai mergeä. Vertaisarvio #202: A/B toteutuneet ja vehicle läpäisty myös #212; C/D ovat edelleen perustellut, 77 staattisesti indeksoitua rakennusvaihetta, ei 77 tiedostoa. 4 min CI sisältää myös selaintestit, eikä epäonnistunut rakennusvaiheeseen.

- 28.11.2026 · STAB-INPUT04 f2838d59, CI [#214](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46151200882) SUCCESS: source/build 53/53, D16D 10/10, browser 7/7, PERF 10/10; city zoom 1→2.4 (distance 3.24 ennallaan); pilot pysty/vaaka, toggle/vaihto/piirto/kamerapaluu PASS. Audit 9/12 (haialtaan kolme timeoutia). Käyttäjän OK; ei fyysistä tai tuotantotestiä. MENU-CORE01G c1355696 + af4129337d462c17ea950bb903a57a6b9d8a333c: yhteiseen pilotin valikkopalkkiin Esiasetukset olemassa olevan preset.library-käsittelijän kautta, yksi paneeli kerrallaan, ei rinnakkaista rekisteriä; vanha launcher piilotetaan vain pilotissa kun natiivikohde on olemassa. Testit: esiasetuksen valinta ei käynnistä, sulkeminen molemmissa asennoissa, ajoneuvon eristetty paluu pilotin tallennettuun piirrokseen pystyssä. Vain editor-patch.mjs ja actor-ui-camera01.py muuttuneet. Uuden CI:n ajo/tulos vielä vahvistamatta. Palautus f2838d59. Mallit/Animoi, haialtaan auditointi, runtime R/W -kartta, fyysinen hyväksyntä avoinna. Ei mergeä tai tuotantopäivitystä.

- 28.11.2026 · MENU-CORE01G af412933, CI [#216](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46151697283) SUCCESS: source/build 53/53, browser 7/7, PERF PASS. Native preset catalog pysty/vaaka ja pilotin tallennetun piirroksen paluu pystyssä PASS. Käyttäjän OK. MENU-CORE01H c94539a4 + 3906956788f7de2a22d859b38ff6577c6f8af9ce: kaikki viisi päävalikkoa kytketty vähintään yhteen nykyiseen toimintoon eristetyssä pilotissa; Mallit/Huoneet ja kalusteet D16B-dialogiin, Animoi/Animaatiotyötila nykyiseen AstralAnimator enter/exit -käsittelijään. Ei uutta animaatiomoottoria, ei automaattista toistoa; testit oikeille painalluksille pysty/vaaka, geometrian ja reittien säilymiselle ja paneelin sulkemiselle. Vain editor-patch.mjs ja actor-ui-camera01.py muuttuneet. Uusi CI vahvistamatta, palautus af412933. Muiden alavalikkojen integraatio, legacy-painikkeiden poistaminen, kaikki esiasetusten käynnistykset, haialtaan auditointi 9/12, runtime R/W -kartta ja fyysinen hyväksyntä avoinna. Ei mergeä tai tuotantopäivitystä.

- 28.11.2026 · MENU-CORE01H 39069567, CI [#218](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46152236208) FAIL: source/build 53/53 ja perf PASS, browser 5/7. Molemmat pilotit G-katalogi/paluu ja D16B-dialogin avaus PASS; rivi 525 Sulje-painalluksen jälkeen näkyvyysassertio FAIL. Animoi-osuus ei saavutettu. Tarkka mekanismi open/CSS/close-kohde ei varmennettu. MENU-CORE01H1 9a8ec751 + 545c3651844e8efaa17f9f368356a84950060c07: pilotin alkuperäiselle D16B Sulje-painikkeelle vakaa ID, natiivi close säilytetty ja stopPropagation pilotissa, suljetun dialogin display:none -sääntö vain pilotissa. Testi kirjaa open/display/rect ennen ja jälkeen, vaatii !open, hidden ja nolla avointa dialogia. Ei testin lieventämistä. Git-vertailu vain editor-patch.mjs ja actor-ui-camera01.py. Uusi CI vahvistamatta. Viimeinen vihreä/palautus af412933 (#216), H1 lähtö 39069567. Ei mergeä, fyysistä testiä tai tuotantopäivitystä.

- 28.11.2026 · MENU-CORE01H1 545c3651, CI [#220](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46152908139) SUCCESS: source/build 53/53, browser 7/7, PERF PASS. D16B close open true→false, display block→none, rect 0, dialogit 0 molemmissa asennoissa; native animation workspace enter/exit PASS. Käyttäjän OK. MENU-CORE01I 5f4d9972 + c1bc51438981b332ef14853f966fadbe4b3b939e: yhteiseen Animoi-valikkoon Aikajana ja Kohtausketju nykyisillä natiivin animaattorin tab-käsittelijöillä, tarvittaessa avataan työtila eksplisiittisestä komennosta, ei automaattista toistoa. Handoff estetään kesken muokkauksen/toiston. Testit molemmissa asennoissa, raidat/aikajana/geometria/reitit säilyvät. Vain editor-patch.mjs ja actor-ui-camera01.py muuttuneet; uusi CI vahvistamatta. Palautus 545c3651. Reitin muokkaus, muut alavalikot, haialtaan auditointi 9/12, runtime R/W -kartta ja fyysinen hyväksyntä avoinna. Ei mergeä tai tuotantopäivitystä.

- 28.11.2026 · MENU-CORE01I c1bc5143, CI [#222](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46154404622) SUCCESS: source/build 53/53, browser 7/7, PERF PASS; Aikajana/Kohtausketju pysty/vaaka PASS. Käyttäjän OK. MENU-CORE01J 3d5fec4d + e51a067867597494c893e83f0c4890e93db4dce8: Animoi/Reitit kytketty nykyiseen D07a-natiivitoimintoon. Valikon avaus ei aktivoi reittipiirtoa eikä toistoa; reittitila näkyy tilarivillä, aktiivinen reittityökalu estää päävalikkosiirtymän, natiivi Kamera palauttaa ohjauksen. Testit pysty/vaaka: natiivi XYZ-hahmofixture, reitin luonti ja omistajuus, pystyssä aito pistekosketus, piirros säilyy, reitti säilyy aikajanaan palattaessa. Muutos vain editor-patch.mjs ja actor-ui-camera01.py; uusi CI vahvistamatta. Palautus c1bc5143. Kaikki reittieleet ja fyysinen puhelintesti edelleen avoinna. Haialtaan diagnostiikka 9/12, muut alavalikot, runtime R/W -kartta avoinna. Ei mergeä tai tuotantopäivitystä.
