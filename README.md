# Astral / Fusion 2 — kehityshaara

Tässä haarassa on GIT04-palautuksen 466 alkuperäistä tiedostoa varsinaisessa projektijuuressa (lähdepuu 12affd82ad1a7ec9d2cdf2c4166b9252f9441b69). Muutoksia sovelluslogiikkaan ei tehty siirrossa. Alkuperäinen palautushaara säilyy.

## Rakennus
- GitHub Actions: asenna riippuvuudet, suorita npm run vercel-build ilman verkkoyhteyttä, tarkista tulokset. Rakennus muokkaa väliaikaisia tiedostoja; käytä puhdasta checkoutia.
- GIT05: onnistunut, run 45611843168, Node v24.22.3. Offline-HTML 6 002 028 tavua, ylittää alkuperäisen 2 Mt tavoitteen; puhelinkäyttö lentotilassa ei tässä versiossa varmennettu.
- GIT06: esikatselu dpl_32B7sdVpLXCyjZQVycYGnRUMDFui, https://astral-fusion2-alfa-bb2tk5zjq-randuxnet-4977.vercel.app/ . Julkaistu palautetun lähdekoodin SHA-1-tiedostoviitteillä, ei natiivilla Git-kytkennällä. Tuotanto dpl_5tf3VfQz3YJL8z6vFiJYD8D1AqWv säilytetään.

## Jatko
- GitHub on ensisijainen kehityslähde. Vercel vain erikseen valituille käyttötestiversioille ja hyväksytyille julkaisuille. Ei automaattisia Vercel-julkaisuja jokaisesta commitista.
- Nykyinen lähtötaso CAM01d5. Uudempien checkpointien ja CAM01d8-prototyypin yhdistäminen erillisenä muutoksena; ei ominaisuuksien regressioita.
- Galaxy A16: kammio, kamera, laskin, huolto–liitutaulu–paluu, Tarot, observatorio, animaatiot ja offline-reaktori erikseen.
- Google Drivea ei siivota ennen palautus- ja käyttötestien hyväksyntää. Omistajan avainta ei siirretä GitHubiin.

## Taikuri — Astralin ensimmäinen toiminnallinen hahmo

Taikuri on ensimmäinen hahmo, jolla kokeillaan Astralin puheen, ympäristön ymmärtämisen ja todellisen 3D-toiminnan yhdistämistä. Tavoitteena ei ole ennalta määrätty animaatiosarja, vaan käyttäjän kanssa toimiva hahmo, joka havainnoi käytettävissä olevaa 3D-ympäristön tietoa, ymmärtää käyttäjän ohjeita ja liikkuu maailmassa niiden perusteella.

### Ohjaus ja käyttäjän päätösvalta
- Puheohjaus on ensisijainen vuorovaikutustapa: käyttäjä voi antaa luonnollisia ohjeita, kysyä ympäristön kohteista ja pyytää taikuria tutkimaan niitä.
- Puhe yhdistetään 3D-kohteen tunnistamiseen. Esimerkiksi kysymys ”Mikä tuo on?” viittaa käyttäjän katsomaan tai osoittamaan kohteeseen. Pelkkä kysymys ei vielä käynnistä liikkumista; liikkeelle lähdetään, kun käyttäjä pyytää sitä.
- Kosketusnäytön ohjaimet täydentävät puhetta: vasen joystick ohjaa hahmon liikettä ja suuntaa, oikea joystick vapaata kameraa. Erilliset toimintopainikkeet voivat ohjata esimerkiksi lentoonlähtöä ja laskeutumista.
- Käyttäjä säilyttää päätösvallan. Taikuri voi ehdottaa tehtäviä ja tehdä suunnitelmia, mutta käyttäjän uusi ohje, suunnanmuutos tai pysäytyskäsky syrjäyttää aiemman suunnitelman.
- Tehtävät ovat vaihtoehtoja, eivät pakotettuja tapahtumaketjuja. Taikuri voi esimerkiksi valita oletustehtäväksi torninosturin työn, mutta käyttäjä voi suunnata hänet kylälle tai joulukuusen lampunvaihtoon. Taikuri ei lähde automaattisesti UFOlla, jos käyttäjä päättää jäädä tai mennä muualle.

### Liikkuminen ja maailma
- Liikkuminen tapahtuu jatkuvana 3D-liikkeenä: ei teleporttaamista, pikasiirtymiä eikä seinien tai muiden esteiden läpi kulkemista.
- Kävely, lentoonlähtö, lento, laskeutuminen ja ajoneuvoon siirtyminen toteutetaan oikeina tilanmuutoksina, joiden liike näkyy ja joita voidaan ohjata tai keskeyttää.
- UFO on valinnainen kulkuväline ja voi tulla noutamaan taikurin. Käyttäjä päättää, lähteekö taikuri kyytiin ja minne hän matkustaa.
- Ympäristön kohteisiin liittyvät tehtävät suoritetaan paikan päällä. Esimerkiksi nosturille meneminen tai joulukuusen lampun vaihtaminen ei ole vain valmiin animaation toistoa.

### Oma-aloitteisuus ja turvalliset rajat
- Taikurille voidaan rakentaa ajantajua, tavoitteita ja kykyä ehdottaa tai valita tehtäviä. Oma-aloitteisuus ei kuitenkaan saa ohittaa käyttäjän tahtoa.
- Puheentunnistus ja mikrofoni toimivat vain käyttäjän luvalla ja näkyvästi aktivoituna; jatkuvaa salaista kuuntelua ei tehdä.
- Jos ympäristön kohdetta, puheohjetta tai kulkureittiä ei pystytä tunnistamaan riittävän varmasti, taikuri kysyy tarkennuksen tai pysähtyy sen sijaan, että arvaa.

### Toteutustilan kirjaaminen
Tämä osio kuvaa tavoiteltua toimintaa ja suunnitteluperiaatteita. Se ei yksinään todista, että puheentunnistus, kohteiden tunnistus, autonominen päätöksenteko, UFO-kuljetus tai törmäysfysiikka olisi jo toteutettu tai testattu. Jokainen ominaisuus merkitään erikseen suunnitelluksi, toteutetuksi, testatuksi ja julkaistuksi vasta sitä koskevan tarkistuksen jälkeen.

## Ajantasainen tiekartta

Projektien yhdistämisen, GitHub-PR:ien, Vercel-tilanteen ja julkaisun hyväksymiskriteerien ajantasainen seuranta on tiedostossa [docs/ROADMAP.md](docs/ROADMAP.md). Päivitetty 7.12.2026. GitHub on ensisijainen lähde; Vercelin preview ei tarkoita tuotantojulkaisua.
