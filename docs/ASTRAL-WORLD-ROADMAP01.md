# Astral World — toteutus- ja moninpelitiekartta

Päivitetty: 2026-12-10  
Lähtö-SHA: `f5f08363c4618b2138e1e280b6bb91d99af6f57e`  
Haara: `docs/astral-world-roadmap01`

Tämä dokumentti täsmentää Astralin yhteisen 3D-maailman etenemistä. Se ei muuta tuotantoa, reittejä, build-ketjua eikä nykyisiä moduuleja. Astral pysyy yhtenä projektina ja yhteisen aloitussivun alla; maailmat ja työkalut ovat itsenäisesti rakennettavia moduuleja.

## 1. Ympäristögeometria — Kitin yöraportin jatko

### Raportin tila
Kit raportoi erillisen `games/astral-world-surfaces01.mjs`-moduulin, dokumentin ja testit (11/11 PASS). Raportin mukaan tiedostot ovat kuitenkin vain Kitin työtilassa/patchissa: niitä ei ole vielä GitHub-haarassa, eikä draft PR:ää ole avattu. Siksi moduulia ei merkitä Astralin lähdekoodiin integroiduksi.

### Portti S0 — lähdekoodin luovutus
- [ ] Tuo täsmälliset kolme tiedostoa (moduuli, testit, dokumentti) GitHubiin uutena erillisenä haarana.
- [ ] Kirjaa lähde-SHA, tiedostojen SHA-256:t ja alkuperäiset testikomennot.
- [ ] Aja testit GitHubin haaran todellisesta sisällöstä, ei vain Kitin työtilasta tai käsin rekonstruoidusta patchista.
- [ ] Avaa draft PR; ei mergeä.

### Portti S1 — geometrian sopivuus
- [ ] Tarkista XYZ-akselit ja yksiköt: D14B käyttää Y-up-koordinaatistoa.
- [ ] Varmista veden, laavan, rantojen ja putouksen sijoittelu `terrain-d14b.js`-maaston `sample()`-rajapintaa vasten.
- [ ] Varmista, ettei uusi pinta peitä tai korvaa nykyistä D14B-jokea tai järveä.
- [ ] Varmista kolmioiden winding, normaalit, materiaalit ja läpinäkyvyyden piirtojärjestys.
- [ ] Laavan hehku on materiaalin/shaderin ominaisuus; älä väitä emissiivisyyttä näkyväksi ennen renderöijän tukea.

### Portti S2 — yhteinen renderöinti
- [ ] Tee ohut adapteri, joka yhdistää uuden moduulin `polygons()`-kasvot renderöijän pintalistaan.
- [ ] Älä muuta D14B:n nykyisiä joki-/järvigeometrioita.
- [ ] Pidä pinta-API puhtaana DOM-, WebGL-, tallennus- ja verkkoriippuvuuksista.
- [ ] Tarkista renderöinnin suorituskyky ja piirtojärjestys sekä desktop- että mobiilikokoluokissa.

### Portti S3 — maailma, kartta ja kulkeminen
- [ ] Sama `surfaceAt(x,z)`-kysely palvelee 3D-näkymää, karttaa, reitinvalintaa ja törmäystarkistuksia.
- [ ] Erota visuaalinen pinta, kulkukelpoisuus ja kosketusvaikutus. Vesi ei automaattisesti tarkoita käveltävää; laava ei ole turvallinen kohde.
- [ ] Kytke sääntöluokat peliin vasta erillisillä testeillä. Älä lisää vahinkoa tai elämänmenetystä geometriamoduuliin.
- [ ] Lisää reittihakujen ja sokkelon saavutettavuustestit: vaaralliset/estetyt solut eivät saa olla normaaleja kävelykohteita.

## 2. Maailmojen rakenne

- Jokaisella maailmalla on oma sisältömoduuli ja runtime-adapteri.
- Yhteinen maailmasopimus sisältää vähintään: koordinaatisto, mittakaava, maastokysely, pinnat, kulkukelpoisuus, törmäysrajat, valaistus/materialit, tallennusversio ja resurssien elinkaari.
- Maailman sisältö ei saa omistaa globaalia kameraa, input-kuuntelijoita tai toista renderöijää ilman selkeää omistajuusrajaa.
- Yksi renderöijä ja yksi aktiivinen ohjausomistaja kerrallaan; kartta/apuikkunat lukevat samaa maailmantilaa.
- Maailmanvaihto on hallittu siirtymä: irrota vanha runtime, siirrä tai säilytä pelaajan tila eksplisiittisesti, lataa uusi runtime ja palauta ohjaus.

## 3. Moninpeli — MP0–MP3

Moninpeli rakennetaan vasta, kun yksinpelin liike, maastokysely ja maailmatilan tallennus ovat deterministisiä. Ensimmäinen toteutus ei tarvitse ääni-/videokeskustelua eikä globaalia avointa maailmaa.

### MP0 — protokolla ja paikallinen simulointi
- [ ] Määrittele pelaajan tunniste, huone/maailma, tick-numero, aikaleima, sijainti XYZ, suunta, liike-/animaatiotila ja protokollaversio.
- [ ] Erota syötekomennot ja renderöidyt tilapäivitykset; älä lähetä jokaista renderöintiframea.
- [ ] Lisää viestien validointi, kokorajat, vanhentuneen tickin hylkäys ja deterministinen serialisointi.
- [ ] Mockattu paikallinen kaksipelaajatesti: kaksi pelaajaa, liittyminen/poistuminen, viive ja järjestyksestä poikkeavat viestit.
- [ ] Ei vielä palvelinta, tunnistautumista eikä tuotantoverkkoyhteyttä.

### MP1 — yksityinen huone ja palvelinauktoriteetti
- [ ] Valitse erillinen palvelin-/reaaliaikakerros ja dokumentoi kustannus, tietosuoja, EU-sijainti, käyttöehdot ja poistumispolku ennen käyttöönottoa.
- [ ] Huonekohtainen istunto, kutsukoodi ja palvelimen myöntämä pelaajatunniste.
- [ ] Palvelin validoi liittymisen, liikerajat, maailmaversiot ja viestitaajuuden.
- [ ] Asiakas ennustaa vain oman liikkeensä; palvelin on lopullinen auktoriteetti yhteiselle tilalle.
- [ ] Ei julkista matchmakingia.

### MP2 — synkronointi ja yhteistoiminta
- [ ] Tilasnapshotit, delta-päivitykset, interpolointi ja rajattu ennustuksen korjaus.
- [ ] Synkronoi pelaajien sijainti, suunta, animaation tila ja rajatut yhteiset tapahtumat.
- [ ] Yhteiset kerättävät kohteet ja tehtävät käsitellään palvelimella idempotentisti.
- [ ] Reconnect, aikakatkaisu, huoneen sulkeminen ja ristiriitatilanteiden testit.
- [ ] Kuormitustestit pienelle rajatulle huoneelle ennen käyttäjämäärän kasvattamista.

### MP3 — julkaisuvalmis moninpeli
- [ ] Tunnistautuminen, käyttöoikeudet, väärinkäytön rajoitukset ja tietojen minimointi.
- [ ] Huoneiden elinkaari, tallennus/palautus ja versioyhteensopivuus.
- [ ] Saavutettavuus- ja mobiilitestit heikolla verkolla, katkeamisilla ja vaihtelevalla viiveellä.
- [ ] Valvonta ilman evästeitä tai käyttäjän seurantaa; analytiikka vain erillisellä suostumuksella.
- [ ] Julkaisu vasta käyttäjän erillisellä hyväksynnällä.

## 4. Laatuportit ja palautus

Jokainen vaihe tuottaa oman checkpointin:
1. lähde-SHA ja tiedostolista;
2. testikomennot ja täydet tulokset;
3. tunnetut riskit ja testaamattomat ympäristöt;
4. preview-URL ja deployment-ID, jos preview on rakennettu;
5. palautusohje ja SHA-256-tarkistukset.

**Ei automaattista yhdistämistä tai tuotantojulkaisua.** Draft PR ja READY-preview eivät korvaa selaimen tai fyysisen laitteen QA:ta. Galaxy A16 -testi merkitään tehdyksi vain, jos testi on oikeasti suoritettu kyseisellä laitteella.
