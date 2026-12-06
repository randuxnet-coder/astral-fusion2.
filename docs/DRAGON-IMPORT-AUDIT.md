# Lohikäärmeen tuontiauditointi – Liitutaulu → Pupupeli

Päivitetty: 2026-12-06
Haara: `integration/liitutaulu-pupupeli-bridge01`
Tila: lähdekoodiauditointi; ei toteutus- tai laitetestausväitettä.

## Yhteenveto

Liitutaulussa on jo alkuperäinen moniosainen lohikäärmemalli ja siihen liittyviä nivel-, lento-, kävely- ja laskeutumismoduuleja. Pupupelin nykyinen hahmosilta ja pelin renderöinti eivät kuitenkaan vielä tue lohikäärmeen täydellistä mallipakettia. Lohikäärmettä ei pidä lisätä pelkkänä valintanappina tai muuntaa pallomaisiksi osiksi: se hävittäisi mallin geometriaa ja sidoksia.

## Vahvistetut lähdekoodihavainnot

1. **Alkuperäinen malli on Liitutaulussa.**
   - `board-source/board/liitutaulu/dragon-d01.js` muodostaa mallin `AstralDragonParts`-funktiolla.
   - Osissa on natiivi geometria (`shape`, `points`, `edges`), värit, osatunnisteet, mallin tunniste `astral-dragon-d01` sekä osakohtaisia `skin`-pintakuvauksia ja siipi-/häntäliitoksia.
   - Osa geometrioista on kasattuja pintaverkkoja (esimerkiksi siipikalvot, häntäsegmenttien pinnat sekä rinta-/lantioverkot), ei yksinkertaisia ellipsoideja.

2. **Luuranko ja nivelet ovat erillisenä moduulina.**
   - `board-source/board/liitutaulu/dragon-joints.js` muodostaa nivelmäärittelyn `AstralDragonParts(false)`-mallin perusteella.
   - Määrittely sisältää selkärangan, kaulan, kallon/leuan, siipien, jalkojen ja hännän nivelketjuja sekä osien omistaja-/sidostietoja.
   - Tämä on säilytettävä osana mallipakettia; pelkkä nivelten nimilista ei riitä, jos geometria- ja sidostiedot katoavat.

3. **Liitutaulun lento- ja maaliikemoduulit ovat olemassa.**
   - `dragon-flight.js`, `live-dragon01d1.js`, `dragon-walk01b2.js`, `dragon-fold01b1.js` ja `dragon-landing01c1.js` sisältävät lentoradan, hahmon liike-/asentotilan, kävelyyn liittyvän nivelratkaisun ja laskeutumisen apulogiikkaa.
   - Niiden olemassaolo ei vielä todista, että ne olisivat kytketty Pupupelin näyttöön tai sen liikejärjestelmään.

4. **Nykyinen hahmosilta ei tunne lohikäärmettä.**
   - `games/astral-chase/shared-character-bridge.mjs` rekisteröi vain `rabbit`, `fox` ja `snake`.
   - Nykyinen pakettivalidointi edellyttää lähdetunnisteen etuliitettä, `jointName`-, `material`-, `points`- ja `edges`-tietoja.
   - Liitutaulun lohikäärmeen luontifunktio käyttää tällä hetkellä satunnaista `dragon-UUID-...`-osatunnistetta ja `libraryModel: astral-dragon-d01`; sen osarakenteessa ei aseteta jokaiseen osaan suoraan sillan vaatimia `jointName`- ja `material`-kenttiä. Tarvitaan eksplisiittinen, häviötön muunnos-/paketointikerros.

5. **Nykyinen pelimuunnos hävittäisi lohikäärmeen alkuperäistä geometriaa.**
   - `toGameCharacterParts()` sovittaa jokaisen lähdeosan pisteistä ellipsoidin.
   - `game.js` piirtää hahmo-osat ellipsoidipohjaisina kappaleina (`center`, `radii`, `basis`).
   - Tämä ei säilytä kaikkia natiiveja pintaverkkoja, kasvoja, reunarakenteita eikä niiden täsmällistä muotoa. Lohikäärmeen täydelliseen tuontiin tarvitaan Pupupeliin natiivin mesh-/pintageometrian renderöintituki tai vastaava häviötön polku.

6. **Käyttöliittymä ja muokkaussiirto rajaavat hahmot kolmeen.**
   - Pupupelin `index.html` tarjoaa valinnat vain Pupulle, Ketulle ja Käärmeelle.
   - `game.js` rajaa hahmon kyvyt, valinnan, näyttämisen ja päivitysviestit samoihin kolmeen nimeen.
   - `d17tc-character-handoff.js` hyväksyy vain `rabbit`, `fox` ja `snake`; sen tallennusrajapinta kutsuu kolmen nykyisen hahmomoduulin `saveSelected()`-toimintoa.
   - `d17tb-character-textures.js` tunnistaa vain nykyiset kolme hahmomallia. Lohikäärmeen pintatietojen tuki on laajennettava ilman, että muiden hahmojen pintatyöpaja rikkoutuu.

## Ennen toteutusta ratkaistavat tekniset kohdat

- Määritellään versionoitu lohikäärmeen pakettiskeema, joka säilyttää alkuperäiset geometriset pisteet, reunat, pintakasvot, värit, tekstuurit/pintakerrokset, osien pysyvät tunnisteet, nivelhierarkian, pivotit, rajat ja liitokset.
- Luodaan vakaa hahmotunniste ja osatunnisteiden muunnos; satunnaista mallinstanssin UUID:tä ei saa käyttää pysyvänä kirjastotunnisteena.
- Määritellään Liitutaulun vienti ja tallennus samaan versionoituun hahmokirjastoon, jota Pupupeli lukee. Ei rinnakkaista vanhenevaa kopiota.
- Laajennetaan pakettivalidointi tarkistamaan myös pintaverkon indeksit, kasvot, nivelten viittaukset, puuttuvat vanhemmat, päällekkäiset tunnisteet ja tekstuuriviitteiden eheys.
- Lisätään Pupupeliin natiivin lohikäärmegeometrian piirto. Ellipsoidimuunnosta voidaan käyttää vain sellaisille osille, joiden alkuperäinen geometria todella on ellipsoidi; sitä ei saa käyttää koko lohikäärmemallin korvikkeena.
- Lisätään lohikäärme rekisteriin, valintaan, päivitysviesteihin ja Liitutaulu-handoffiin vasta, kun täydellinen pakettipolku on olemassa.
- Lento-/kävely-/laskeutumissovittimen integrointi tehdään vasta sen jälkeen, kun malli latautuu ehjänä Pupupelissä.

## Seuraavat työvaiheet

1. Määritä pakettiskeema ja lähde-/kohdekenttien vastaavuus.
2. Toteuta Liitutaulun lohikäärmeen häviötön vienti sekä sillan validointi ja yksikkötestit.
3. Toteuta Pupupelin mesh-renderöintipolku ja täydellisen mallin lataus.
4. Kytke tallennus, muokkaussiirto ja yhteinen hahmorekisteri.
5. Tee erillinen mallin eheys- ja visuaalinen tarkistus ennen ohjausjärjestelmän kehitystä.

## Rajaus

Tämä auditointi ei muuta tuotantoa, tuotantolinkkiä, julkaisuhaaraa eikä käyttäjän tallennettuja hahmoja. Se ei väitä lohikäärmettä tuoduksi, Pupupelissä näkyväksi tai testatuksi. Nykyiset tuotantoversiot ja aiemmat checkpointit säilytetään.
