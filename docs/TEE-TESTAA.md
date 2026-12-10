# tee&testaa — yhteinen Astral-projekti

Tila: perustettu kehityshaara ja yhdistämisen vaatimusmäärittely. Tämä dokumentti ei väitä, että kaikki moduulit olisi jo teknisesti yhdistetty tai julkaistu.

## Tavoite

Koota Astralin kaikki olemassa olevat ominaisuudet, lähdekoodit, kirjastot, moduulit, käyttöliittymät, testit ja aineistot yhden GitHub-projektin sekä yhden yhteisen aloitussivun alle. Vercelissä käytetään yhtä ensisijaista Astral-projektia. Jokainen suuri moduuli säilyy omana, itsenäisesti rakennettavana ja testattavana kokonaisuutenaan.

## Sisältöinventaario

### 1. Yhteinen aloitussivu ja sovellusrunko
- Yhteinen Astral-etusivu ja loppukäyttäjän navigaatio.
- Suorat, vakaat reitit jokaiseen moduuliin.
- Yhteinen ulkoasun, saavutettavuuden, mobiilikäytön, virheilmoitusten ja valikoiden käytäntö.
- Moduulien välinen linkitys ja sovitut tiedonsiirtorajapinnat.
- Kehittäjä-/testitoiminnot erotetaan loppukäyttäjän käyttöliittymästä.

### 2. Reaktori
- Alkuperäinen WebGL-kammio, kamera, leikkaus-/tarkastelunäkymät ja ohjaimet.
- Fissio-, fuusio- ja IFE-laskenta; deterministinen laskentapolku ja herkkyystarkastelut.
- Energia- ja tehotaseet, neutroni-/jalostusvaipan kirjanpito, Golden Chain -energiaketju.
- Lämpösiirto, lämmöntalteenotto ja jäähdytysvaihtoehdot.
- Magneettikelojen ja käyttäjän säädettävien osien mallinnus.
- Optimointi, automaattikorjaus, mittarit, kuvaajat, Monte Carlo- ja regressiotestit.
- Huoltotila ja hallittu siirto Liitutauluun sekä paluu takaisin.
- Offline- ja lentotilakäyttö testataan erillisenä hyväksyntäporttina.

### 3. Liitutaulu / 3D-työpaja
- 2D-projektion ja aidon XYZ-geometrian työkalut; viivat, polut, pisteet, pinnat ja muodot ovat 3D-maailman geometriaa.
- Kamera, vapaa kohdistus, syvyys-/XYZ-magneetit, lukitut pisteet, ryhmät ja kuusiakselinen muokkaus.
- Piirto, pyyhintä, kumoa, puhdas aloitus, kerrokset, muistiinpanot ja viimeisimmät työkalut.
- Nahka-/pintamateriaalit, tekstuurit, nivelet, painovoima, animaatiot, liikeradat ja toisto.
- Malli-, hahmo-, esine-, ympäristö-, maisema- ja projektikirjastot.
- 3D-tulostus-/vientipolut ja XYZ-vienti.
- Huollosta tuodun osan muokkaus ja palautus reaktoriin.
- Hahmot ja kohtaukset: lohikäärme, pupu, kettu, kissa, hai, velho, avustaja, talo, sirkus, UFO ja muut repossa olevat mallit/kohtaukset.

### 4. Pelit
#### Astral Chase (3D)
- Oma 3D-pelimoduuli, hahmot, ohjaimet, kamera, animaatiot ja pelitila.
- Pupu ja kettu oikeina geometrisina hahmomalleina, ei pallokorvikkeina.
- Taivas- ja Helvetti-kentät muokattavina 3D-geometrioina sekä pelattavina kenttinä.
- 2D-pikkuikkuna on saman Chase-pelin rinnakkainen näkymä vain silloin, kun toteutus käyttää samaa pelitilaa ja samaa kenttädataa. Erillistä rinnakkaista pelisessiota ei hyväksytä yhteiseksi toteutukseksi.

#### Pupu ja Pako / Testi33 (alkuperäinen 2D)
- Alkuperäinen Testi33 ja sen tarkka maasto/reitit säilytetään erillisenä, koskemattomana 2D-pelinä.
- Oma reitti, käynnistys ja testaus; sitä ei korvata Astral Chasen 2D-pikkuikkunalla.
- AI-opastuksen jatkuvuus porkkanoiden jälkeen.
- Maanalainen ja taivaskenttä sekä ison porkkanan nouto- ja paluutavoite.
- Pelin omat ohjaimet ja eteneminen pidetään erillään Chase-pelistä.
- Yhteiset korjaukset voidaan toteuttaa molempiin vain erikseen rajattuina ja kummassakin itsenäisesti testattuina muutoksina.

### 5. Tarot
- Kaikki 78 korttia, niiden kuvat, valinta- ja näyttöliittymät.
- Jokaiselle kortille oma perinteinen pohdintakysymys; ei samaa kysymystä kaikille.
- Korttiyhdistelmät, tulkintalogiikka, rituaali-/vaihenäkymät ja tarvittavat API-moduulit.
- Tarot pysyy erillään reaktorin fysiikkalaskennasta.

### 6. Observatorio
- Observatorion oma käyttöliittymä, näkymät, taustat, reitit ja pelilliset ominaisuudet.
- Vesileima-/sisäänkäyntilinkitys sovitulla tavalla.
- Observatorion Pupu-moottori ja testit pidetään omana moduulinaan.

### 7. Yhteiset kirjastot ja palvelut
- Geometria-, kamera-, animaatio-, hahmo-/nivel-, reitti-, kenttä- ja renderöintikirjastot.
- Tarot-tulkinta-, yhdistelmä- ja kysymyskirjastot.
- Reaktorin laskenta-, siirto-, huolto- ja testikirjastot.
- Maisema-, malli-, hahmo-, tekstuuri-, kuva-, ääni- ja muu media-aineisto, joka on jo projektissa.
- API-reitit ja palvelinpuolen moduulit.
- Yhteiset käyttöliittymäkomponentit, valikot, mobiiliasettelu ja saavutettavuus.
- Kaikki olemassa olevat testit, QA-skriptit, fixturet, dokumentaatio ja palautusaineistot.

## Yhdistämisen säännöt

1. Yksi tuote, yksi yhteinen aloitussivu ja yksi ensisijainen Vercel-projekti.
2. Kaikki moduulit ovat samassa repositoriossa, mutta niiden lähdekoodit, reitit, buildit ja testit pysyvät selkeästi rajattuina.
3. Alkuperäinen Testi33 ei muutu Astral Chaseksi eikä päinvastoin.
4. Yhteiset kirjastot jaetaan rajapintojen kautta; moduulikohtaisia toteutuksia ei poisteta ennen vastaavuustestejä.
5. Olemassa olevia toimivia ominaisuuksia, kirjastoja, moduuleja, käyttöliittymiä tai aineistoja ei jätetä pois vain siksi, ettei niitä vielä ole kytketty etusivulta.
6. Ennen yhdistämistä inventoidaan tiedostot, riippuvuudet, resurssit, reitit, API:t ja testit. Päällekkäisyydet ratkaistaan vasta vertailun jälkeen.
7. Jokaisella moduulilla on oma build- ja testiraportti. Yhden moduulin PASS ei hyväksy muita moduuleja.
8. Vercelin READY ei yksin tarkoita selaimessa tai puhelimessa hyväksyttyä toimintaa.
9. Tuotantoaliasia, tuotantoreittejä tai tuotannon nykyistä toimivaa deploymentia ei muuteta ilman erillistä julkaisuhyväksyntää.
10. Säilytetään aiemmat checkpointit, palautuspaketit ja tarkistussummat. Omistajan avainta tai salaisuuksia ei siirretä GitHubiin.
11. Ei mikrofonin käyttöä, taustakuuntelua, evästeisiin perustuvaa seurantaa tai analytiikkaa ilman nimenomaista lupaa.
12. Käyttöliittymän kieli on suomi tai englanti kerrallaan; ei ruotsinkielisiä tai sekakielisiä nimikkeitä.

## Toteutusjärjestys

- P0: täydellinen lähdeinventaario ja nykyisten moduulien/reittien/testien kartoitus; Testi33:n ja Astral Chasen erillisyys varmistetaan.
- P1: yhteisen aloitussivun ja moduulirekisterin reititys; mitään moduulia ei vielä poisteta.
- P2: kirjastojen ja jaettujen rajapintojen kartoitus; riippuvuudet, resurssipolut ja buildit dokumentoidaan.
- P3: moduulikohtaiset buildit ja testit sekä yhteinen CI; regressiotestit alkuperäisiin checkpointteihin verrataan.
- P4: selaintestaus ja fyysiset Android-testit moduuli kerrallaan.
- P5: hyväksytty preview; tuotantoon siirto vasta erillisellä hyväksynnällä.

## Nykyinen lähtötilanne

- Perustana on olemassa oleva repositorio `randuxnet-coder/astral-fusion2.`, oletushaara `main`.
- Tämä dokumentti ja projektihaara eivät vielä tarkoita, että ominaisuuksien yhdistäminen olisi valmis.
- Aiemmat PR:t ja kokeiluhaarat säilytetään vertailu- ja palautuslähteinä; niitä ei yhdistetä sokkona.
- Erityisesti Astral Chase -integraation, Taivas/Helvetti-kenttien, Testi33:n, Liitutaulun ja Reaktorin nykyiset toteutukset on auditoitava lähde-SHA:n ja testitulosten tasolla ennen yhdistämistä.

## Hyväksymiskriteeri

tee&testaa on valmis vasta, kun jokainen yllä oleva moduuli, kirjasto, käyttöliittymä, resurssi ja suora reitti on inventoitu; säilytetty tai tarkoituksellisesti korvattu dokumentoidulla vastaavuudella; moduulikohtaisesti rakennettu ja testattu; sekä yhteiseltä aloitussivulta saavutettavissa ilman regressioita.
