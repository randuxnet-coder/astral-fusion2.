# PUPU-2VIEW-MAZE01 — Pupupelin yhteinen 2D-sokkelo + 3D-seikkailu

**Tila:** suunnittelumääritys kirjattu; toteutusta ei ole vielä aloitettu tämän tehtävän alla.  
**Kohde:** Astral / Astral Chase (Pupupeli), sama Vercel-projekti ja sama yhteinen aloitussivu.  
**Päätavoite:** pieni apuri-ikkuna näyttää kentän ylhäältä sokkelokarttana ja suuri pääikkuna näyttää saman kentän pelattavana 3D-seikkailuna.

## 1. Käyttöliittymän kaksi näkymää

### Apuri-ikkuna — ylhäältä kuvattu sokkelo
- Näyttää koko aktiivisen sokkelon ylhäältä: käytävät, seinät, risteykset, tunnelit, pesän, porkkanat, vaarat ja tavoitteen.
- Näyttää pelaajan sijainnin ja suunnan sekä 3D-pelin kameran näkökentän/katseen suunnan.
- Voi näyttää reittivihjeen tai valitun reitin korostettuna; ei saa siirtää hahmoa itsenäisesti eikä muuttaa pelin fysiikkaa.
- Reitin valinta/osoitus välitetään pääikkunan peliohjaukselle yhteisen pelitilan kautta.
- Apurin voi pienentää tai piilottaa, mutta sen avaaminen ei nollaa peliä.

### Pääikkuna — 3D-seikkailu
- On varsinainen pelinäkymä: hahmo liikkuu aidossa 3D-maailmassa, törmäykset, korkeuserot, tunnelit, kamera, animaatiot ja kerättävät esineet toimivat siellä.
- Kosketusohjaus ja näppäimistöohjaus pysyvät käytettävissä; apurin käyttö ei saa lukita pääikkunan kameraa.
- 3D-kenttä on sama sokkelo, jota apuri näyttää ylhäältä. Kartan seinien, aukkojen, porkkanoiden ja reittien sijainnit vastaavat pelimaailmaa.

## 2. Yhteinen kenttä- ja pelitilamalli
- Molemmat näkymät lukevat samaa kentän tunnistetta, sokkelogeometriaa, koordinaatistoa ja pelitilaa.
- Ylhäältä-näkymä on 3D-kentän ylhäältä-projektio / karttanäkymä, ei erillinen käsin ylläpidettävä 2D-maailma.
- Pelaajan paikka, suunta, kerätyt porkkanat, avatut reitit, vaarat, taso ja tavoitetila päivittyvät molempiin näkymiin.
- Kartan klikkaus tai kosketus voi asettaa reittipisteen tai näyttää vihjeen. Se ei saa teleportata hahmoa eikä ohittaa törmäyksiä, sokkelon sääntöjä tai pelin etenemisehtoja.
- Kartta ja 3D-näkymä eivät saa ylläpitää ristiriitaisia kopioita kentästä. Kenttädata on yksi lähde; molemmat ovat sen näkymiä.

## 3. Apurin toiminta ja rajat
- Apuri voi näyttää nykyisen sijainnin, lähimmän tavoitteen, turvallisen reitin ja umpikujat.
- Apuri voi tarjota vaiheittaisia vihjeitä, mutta pelaaja päättää hyväksyykö reittiehdotuksen.
- Reittiehdotus on ohjaus-/opastusdataa, ei automaattinen liike eikä pelin tuloksen muuttaminen.
- Apurin päivitys ei saa pysäyttää 3D-simulaatiota tai pudottaa mobiililaitteen ruudunpäivitystä kohtuuttomasti.
- Jos apuri suljetaan, 3D-seikkailu jatkuu muuttumattomana.

## 4. Näyttöasettelu
- Leveällä näytöllä: 3D-pääikkuna vie suurimman alueen; apurin kartta on pienempi sivupaneeli.
- Puhelimessa: 3D-pääikkuna säilyy ensisijaisena. Apuri näytetään pienessä kelluvassa/pienennettävässä paneelissa tai erillisellä avauspainikkeella; kartta ei saa peittää liikkumis- ja toimintapainikkeita.
- Paneelien kokoa ja sijaintia voi säätää. Paneelit eivät saa peittää toisiaan, tärkeää pelisisältöä tai kosketusohjaimia.
- Suomenkieliset käyttöliittymätekstit; ei kielten sekoittamista.

## 5. Astralin työkalusääntö ja 2D/3D-yhteistyö
- Kaikki uudet kentän visuaaliset osat ja hahmomallit luodaan Astralin omalla Liitutaululla. Ei ulkoisia piirto-/mallinnuspalveluja, ulkoisesti generoituja kuvia mallien korvikkeina eikä ulkoisia valmiita 3D-malleja.
- Kentän seinät, lattiat, tunnelit, tasot ja objektit ovat aitoa muokattavaa XYZ-geometriaa. Kartta on tästä yhteisestä kentästä tuotettu ylhäältä-projektio.
- Jos Liitutaulusta puuttuu jokin tarvittava geometria-, pisteohjaus-, materiaalien-, tallennuksen tai siirron toiminto, se toteutetaan ja testataan ensin Liitutaulussa. Sisältötyötä ei kierretä ulkoisilla työkaluilla.
- Pelin ja Liitutaulun yhteensopivuus säilyttää geometrian, osatunnisteet, materiaalit, tekstuurit, hierarkian ja version.

## 6. Hyväksymistestit
1. Sama kenttä-ID ja kenttädata käytössä molemmissa näkymissä.
2. Pelaajan sijainti ja suunta päivittyvät kartalla ilman havaittavaa viivettä.
3. Kartan seinät, aukot, tunnelit, porkkanat ja tavoitteet vastaavat 3D-kenttää.
4. Reittipisteen valinta näyttää reitin mutta ei teleporttaa eikä ohita törmäyksiä.
5. Porkkanan keruu, pesään vienti, vaarat ja tason vaihto näkyvät oikein molemmissa näkymissä.
6. Apurin sulkeminen/avaaminen ei nollaa peliä eikä muuta 3D-kameran tilaa.
7. Puhelimen pysty- ja vaakasuunnassa apuri ei peitä peliohjaimia eikä estä 3D-näkymää.
8. Automaattitestit, selain-QA ja fyysinen puhelintesti raportoidaan erikseen. Galaxy A16 -testiä ei merkitä tehdyksi ilman fyysistä laiteajoa.
9. Suorituskykytesti varmistaa, ettei kartan päivitys pysäytä tai olennaisesti hidasta 3D-simulaatiota.

## 7. Toteutusjärjestys
- **Vaihe A — kenttäsopimus:** tunnisteet, yhteinen koordinaatisto, kartan projektio ja pelitilan luku.
- **Vaihe B — apurin kartta:** ylhäältä-näkymä nykyisestä kenttädatasta, pelaajamerkki ja kohteet.
- **Vaihe C — synkronointi:** sijainti, suunta, keräily, reittipisteet ja tasot päivittyvät molempiin suuntiin sovituin oikeuksin.
- **Vaihe D — apurin opastus:** reittiehdotukset ja vihjeet ilman teleporttausta tai pelisääntöjen ohitusta.
- **Vaihe E — mobiili- ja regressio-QA:** paneelien asettelu, kosketusohjaus, suorituskyky ja vanhojen pelitoimintojen säilyminen.

## 8. Rajaukset
- Tämä määritys ei aloita eikä hyväksy tuotantojulkaisua.
- Ei uutta Vercel-projektia, erillistä aloitussivua tai rinnakkaista pelimaailmaa.
- Ei mergeä eikä tuotantoalias-/reititysmuutoksia ilman erillistä hyväksyntää.
- Nykyinen 3D-peli säilyy lähtökohtana; karttanäkymä lisätään sen rinnalle eikä korvaa sitä.
- Toteutus tehdään vaiheittain ja jokaisesta vaiheesta tehdään palautuspiste sekä testiraportti.
