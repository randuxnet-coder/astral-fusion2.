# ASTRAL / FUSION 2 – elävä tiekartta

Versio 1.0 · 28.11.2026
Tämä on yhteinen, jatkuvasti täydennettävä tavoitteiden ja prioriteettien lähde. Ei julkaisu- tai toteutuslupa sellaisenaan.

## 1. Toimintamalli

- GitHub on pysyvä projektimuisti. Work on valinnainen; sen kiintiö ei pysäytä kehitystä.
- Ennen työtä tarkista tämä tiekartta, [kehitysprotokolla](DEVELOPMENT-PROTOCOL.md), [työjono #2](https://github.com/randuxnet-coder/astral-fusion2./issues/2) ja [P0–P2 seuranta #1](https://github.com/randuxnet-coder/astral-fusion2./issues/1).
- Pidä yksi ensisijainen työpaketti kerrallaan; riippumattomat auditoinnit mahdollisia. Varaa tiedostovastuu ja lähtö-SHA työjonossa. Pienet tekniset välitallennukset, suuret toiminnalliset kokonaisuudet.
- Suunnitelma ja sen hyväksyntä ennen merkittäviä käyttöliittymä-/arkkitehtuurimuutoksia. Käyttäjän hyväksyntä tarkalle tuotanto-SHA:lle ennen promootiota. Testijulkaisut erikseen; kunnioita sovittua julkaisurajaa.
- Yksi yhteinen XYZ-maailma, yksi renderöintijärjestelmä, yksi animaatiokello. 2D on XYZ-geometrian projektio. Älä rakenna rinnakkaista moottoria tarpeettomasti.
- Käyttöliittymä mobiili edellä; ei sekakielisiä valikkoja, käytä nykyistä kielijärjestelmää. Säilytä toimivat ominaisuudet ja offline-reaktorin riippumattomuus.

Tilat: IDEA = ei hyväksyttyä suunnitelmaa; SUUNNITTELU = määrittely auki; JONOSSA = sovittu tavoite; TYÖSSÄ = toteutus tai testaus käynnissä; ESTYNYT = nimetty este; OSITTAIN = toteutus tai testaus vajaa; HYVÄKSYTTY = sovitut hyväksyntäehdot täyttyneet. Julkaisu on erillinen tila. Älä käytä prosentteja ilman mittaria.

## 2. Nykyinen tilanne

| Tarkistuspiste | Tila 28.11.2026 |
|---|---|
| Yhteinen kehityshaara fix/bug-cam01 | 05bad943; PR #4 yhdistetty |
| Eristetty ACTOR05d–f | d9c910f4, PR #5 avoin; 53/53 rakennusvaihetta, preview READY |
| Käyttäjän pupukoe | Maastokontakti ja valikko hyväksytty pääosin; 100 eri animaatioissa toimii mutta raskas; tunneli puuttuu valikosta; tarkka FPS ja laitemalli avoinna |
| PERF-BASE01 | 27d46e74; CI 46128645315: lähde ja rakennus hyväksytty, Chromium asennus onnistui, mittaus epäonnistui: mittausolio undefined. Ei lähtötason numeroita vielä. |
| Tuotanto | Viimeksi varmennettu 864d7fb5, Tarot-julkaisu; ei muutosta tässä tiekartassa |

Palautuspiste ennen mittaustyötä d9c910f4. [Testiversio ACTOR05f](https://astral-fusion2-alfa-a8vdyg0ri-randuxnet-4977.vercel.app/liitutaulu/?uiTest=1&sharkTest=1&placeTest=1&actorCapacity=100&rabbitLoad=1).
[CI-seuranta](https://github.com/randuxnet-coder/astral-fusion2./actions).

## 3. Pääpolku – järjestystä voidaan muuttaa yhdessä

Ensimmäiset viisi vaihetta noudattavat viimeisintä käyttäjän kanssa sovittua järjestystä. Vaiheet 06–11 ovat aiempien tavoitteiden pohjalta koottu ehdotettu jatkojärjestys; niiden sijainti ei ole vielä erikseen hyväksytty.

| Järjestys / pysyvä ID | Tavoite | Tila | Hyväksynnän ydin |
|---|---|---|---|
| 01 PERF-BASE01 | Suorituskyvyn lähtötaso | ESTYNYT | Toistettava 1/10/25/50/100 sama/eri liike, CPU/ruutukesto ja muistikuorma mahdollisuuksien mukaan, puhelinmittaus erikseen |
| 02 MULTI-PLACE01 | Vapaa, satunnainen ja ryhmitetty sijoittelu | SUUNNITTELU | Yksittäinen tähtäinsijoitus, piirretty alue, esikatselu, hyväksyntä, itsenäiset kopiot ja ryhmät |
| 03 SCENE-CLOCK-JATKO | Yhteinen animaatiokello | OSITTAIN | Yhteinen, ryhmä- ja yksilötahti, omat aloitusajat, vaiheet, nopeudet; deterministinen kelaus ja tauko |
| 04 ACTOR-PERF01 | Yhteinen optimointi | JONOSSA | Vertailu lähtötasoon; geometrian jakaminen, turvallinen muokkaus, maastokontakti, kameran sujuvuus, kapasiteettimittaus |
| 05 XYZ-JOINT | Yhteinen XYZ-nivelmoottori | OSITTAIN | Hyödynnä nykyinen D07f/CAM01d6–d7, yhtenäinen nivelhierarkia, liikkeet ja avainruudut; ei uutta rinnakkaista moottoria |
| 06 SCENE-LINK | Esitysten yhdistäminen ja liikkuvat kiinnityspisteet | SUUNNITTELU | Yhteiset hahmot, reitit ja tapahtumat; esitysten vapaa sijoittelu, paikallisen ja maailman XYZ:n muunnokset |
| 07 WORLD-SAVE | Maailmojen tallennus ja julkaisu | SUUNNITTELU | Geometria, maasto, hahmot, ryhmät, reitit, kiinnitykset ja aikajana yhdessä; palautus ja versiot |
| 08 LIGHT | Valaistus, varjot ja heijastukset | JONOSSA | Yhteinen valaistus, säädettävä laatu ja suorituskyky |
| 09 LOD | Automaattinen pintatarkkuus | JONOSSA | Etäisyys- ja kuormaperusteinen tarkkuus, alkuperäinen muokattava geometria säilyy |
| 10 MATERIAL | Materiaalit ja tekstuurit | JONOSSA | Iho, turkki, vaatteet, pinnat, värit, materiaalien muokkaus |
| 11 OBS | Observatorion jatkokehitys | SUUNNITTELU | Yhteinen ympäristö, ideataulu, olemassa olevat paluureitit ja vesileimat säilyvät |

Uusia tavoitteita lisätään pysyvällä ID:llä; järjestysnumero voidaan muuttaa ilman ID:n vaihtamista.

## 4. MULTI-PLACE01 – seuraava toiminnallinen kokonaisuus

Käyttäjän määrittelemät vaatimukset 28.11.: yksi pupu/hahmo/objekti sijoitetaan tähtäinristikolla ja vähintään pinta-, skaala- ja suuntavalinnoilla. Ryhmä sijoitetaan käyttäjän piirtämän alueen sisälle satunnaisesti tai muodostelmassa. Käydään läpi ennen toteutusta.

- A: valitse kirjastomalli tai olemassa oleva objekti/ryhmä. XYZ-ristikko, läpikuultava esikatselu, maasto/objektipinta/vapaa tila, koko, suunta, korkeus, XYZ-kierto, valinnainen magneetti, pinoaminen, peruuta/hyväksy.
- B: suljettu XYZ-rajaus pinnalla tai työtasossa; satunnainen hajonta tai muodostelma (ruudukko/kehä). Reitti ja vapaa 3D-tilavuus kuuluvat laajennukseen. Rajaus säilyy kameran vaihtuessa. Määrä, minimiväli, siemen, valinnainen koko/kierto/värivaihtelu.
- C: jokaisella kopiolla pysyvä yksilöllinen tunniste, kokoelmalla ryhmätunniste; alkuperäinen muuttumaton, per-kopio muokkaus ja koko ryhmän muokkaus. Erä yhtenä kumoamistoimintona, esikatselu ei muuta tallennettua geometriaa.
- D: ei päällekkäisyyksiä oletuksena; toteutunut/hylätty määrä ja syyt näkyviin. Kameraele ei vahvista sijoitusta. Kaikki geometria aidosti XYZ.
- E: ensimmäinen tekninen rajaus tavallisiin linkittämättömiin muotoihin ja ryhmiin, ja olemassa olevan pupulisäyksen yhteensopivuus. Nivel-, 3MF-, kiinnitys- ja animaatioviitteiden turvallinen monistus myöhemmin. Uusien kopioiden määrä enintään 100 eristetyssä testissä ja aina nykyisten tallennus-/geometriarajojen mukaan. Ei uutta julkista kapasiteettirajaa.
- F: esitysten kokonaismuunnokset myöhemmässä SCENE-LINK-vaiheessa. Staattinen kopio oletuksena, animaatio/reitti valinnaisesti. Jaettu muuttumaton geometria ja copy-on-write ACTOR-PERF01-vaiheessa, ei oleteta vielä toteutetuiksi.

Testaa lähteen säilyvyys, XYZ-pinnat, raja, deterministisyys, minimiväli, tunnisteet, ryhmät, undo/redo, save/reload, kamera ja valinta. Suunnitelman avoimet yksityiskohdat hyväksytään ennen sovelluskoodia.

## 5. Rinnakkainen avoimien korjausten ja aiempien tavoitteiden jono

Nämä eivät automaattisesti syrjäytä pääpolkua. Kriittinen tietojen menetys, kaatuminen tai tuotannon virhe arvioidaan ensin.

| ID | Avoin asia | Tila |
|---|---|---|
| ACTOR-TUNNEL | Valitun pupun itsenäinen kaivaminen; maastomuutoksen hallinta, vanha sirkustunneli säilyy | JONOSSA |
| ACTOR-UI | Index-valinnan ja keltaisten viivojen syyn tutkinta; kamera-asetusten säilyvyys; PR #5 regressiot ja hallittu integraatio | OSITTAIN |
| UFO-ENTRY | Etusivun UFO-käynnistysvirhe; Facebookin sisäinen selain; testaa esityksen 120 s kokonaisuus | OSITTAIN |
| ROUTE-ATTACH | Reittien yhdistely, itsenäinen kamera, liikkuvat kiinnityspisteet, lohikäärmeen lento/laskeutuminen/kävely | OSITTAIN |
| BOARD-MAGNET | Jatkuva viiva, kolme ankkuria, A/B-lukitus, viimeiset viisi kohdetta, 2D/3D-projektiot, undo/redo | OSITTAIN |
| MAINT-3D | Huolto → puhdas liitutaulu → palautus, alkuperäinen ja muokattu osa erikseen, regressiot | OSITTAIN |
| PRINT-3MF | 3MF-osat, mittakaava, värien ja osien valinta, osien levitys, kammion palapeli ja tulostettavuus | SUUNNITTELU |
| TAROT-Q78 | 78 yksilöllistä pohdintakysymystä, suuren/pienen arkanan erot; tarkista tuotanto ja PR #3 ennen muutoksia | OSITTAIN |
| REACTOR | IFE-malli, yksi laskin, rullakammio/blanket/FLiBe-reitit, lämpöketju, magneettikäämit, online/offline yhteinen lähde; tutkimusmerkinnät erikseen | JATKUVAT TAVOITTEET |
| OBS-VOICE | Online-observatorion puhedemo, käyttäjän rajattu tunnistus, FI/EN-transkriptio; offline ei riipu puheesta | SUUNNITTELU |
| P0-P2 | Yhteinen muisti, 53 rakennusvaiheen eheys, nopea testaus ja palautuspisteet | JATKUVAT TAVOITTEET |

## 6. Hyväksyntä- ja etenemismerkintä

Jokaisen tarkistuspisteen yhteydessä lisää työjonoon ja päivitä tämän tiedoston tilarivi:

- Päivämäärä, ID, tarkoitus, toteuttaja, haara, lähtö-SHA ja palautus-SHA.
- Suunniteltu / toteutettu / automaattisesti testattu / fyysisellä laitteella testattu (laitemalli ja todellinen havainto) / julkaistu (preview tai tuotanto, SHA ja URL).
- Hyväksytyt, epäonnistuneet ja avoimet testit. Todellinen mittaustulos ja mittausympäristö. Ei arvauksia.
- Seuraava tehtävä, riippuvuudet ja tiedostovastuu. Linkki commitille, CI-ajoon ja käyttötestiin.

## 7. Uusien tavoitteiden lisäys

Lisää idea ensin alla olevaan ideajonoon. Älä muuta käynnissä olevaa työtä tai prioriteetteja pelkän idean perusteella. Käyttäjän hyväksynnän jälkeen päivitä pääpolku tai korjausjono; säilytä alkuperäinen ID ja kirjaa muutoksen syy.

| ID | Päivä | Tavoite | Miksi / riippuvuus | Tila | Sijoitus / hyväksyntä |
|---|---|---|---|---|---|
| (uusi) | | | | IDEA | |

## 8. Muutoshistoria

- 28.11.2026 · v1.0: koottu aiemmista Astralin suunnitelmista, GitHubin työjonosta ja viimeisimmistä käyttötesteistä. Sijoittelu ennen kellon viimeistelyä, optimointia ja nivelmoottoria. Avoimet tavoitteet erilliseen jonoon. Käyttäjän pyyntö elävästä tiekartasta. Vain dokumentaatio; ei tuotannon eikä sovelluskoodin muutosta.
