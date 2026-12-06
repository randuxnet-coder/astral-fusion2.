# Astralin yhteinen ikkuna-alusta – S1

Päiväys: 2026-12-06  
Haara: `feature/astral-shared-window-s1`  
Tila: yhteisen ikkunan tilaydin ja yksikkötestit lisätty kehityshaaraan. Ei käyttöliittymäkytkentää, selain-/laite-QA:ta tai tuotantomuutoksia.

## Tavoite

Reaktorin huoltoikkuna avataan ja suljetaan yhdellä selkeällä painalluksella, samalla periaatteella kuin Liitutaulun Pupun näkymänvaihto. Ikkunan sulkeminen piilottaa käyttöliittymän mutta ei nollaa huollon sisältöä, valittua osaa tai keskeneräistä työtä.

## S1-toteutus

- `games/astral-chase/astral-window-core.mjs`: käyttöliittymästä riippumaton tilaydin.
- `games/astral-chase/astral-window-core.test.mjs`: tilakoneen ja tallennuksen testit.
- Tila tukee avointa/suljettua, kelluvaa/telakoitua/suurennettua tilaa, telakointireunaa, sijaintia, kokoa ja läpinäkyvyyttä.
- Asettelu voidaan tallentaa ja palauttaa. Palautettu ikkuna on oletusarvoisesti suljettu, jotta se ei peitä kammion avautuessa.
- Sisältötila, reaktorin laskenta, geometria, huolto-osan tallennus ja kamera eivät kuulu ikkunaytimeen.

## Tietoiset rajaukset

Tämä vaihe ei vielä lisää painiketta reaktorin näkymään eikä muuta Liitutaulun olemassa olevaa ikkunaa. Ennen kytkentää tarkistetaan Liitutaulun nykyinen 2D/3D-vaihtomekanismi ja reaktorin huoltonäkymän todellinen käynnistys-/palautuspolku. S1:n tarkoitus on lukita turvallinen, testattava yhteinen tilasopimus ennen DOM- ja kosketustoteutusta.

## Hyväksymiskriteerit seuraavalle vaiheelle

1. Avaus/sulkeminen yhdellä painalluksella.
2. Sulkeminen ei poista sisältötilaa.
3. Puhelimella ikkuna mahtuu näkyvälle alueelle ja sen otsikkopalkki toimii siirtokahvana.
4. Ikkunan sisäiset kosketukset eivät vuoda reaktorikameralle; kameran eleet toimivat ikkunan ulkopuolella.
5. Asettelu muistetaan, mutta ikkuna ei avaudu automaattisesti käyttäjän päälle.
6. Reaktorin WebGL-konteksti ja renderöintikello eivät käynnisty uudelleen ikkunan sulkemisen/avaamisen vuoksi.

Lähdekoodin yksikkötestit eivät korvaa selain- tai laite-QA:ta.


## S2 – CP209-huoltoikkunan kytkentä (kehitysvaihe)

- `reactor-source/recovered/astral-window-controller.mjs` kytkee yhteisen tilaytimen olemassa olevaan CP209-huoltoikkunaan.
- Otsikkopalkista voi siirtää ikkunaa Pointer Events -tapahtumilla; alakulman kahvasta voi muuttaa kokoa.
- Otsikkopalkkiin lisättiin sijoittelun valinta (kelluva / vasen / oikea / alareuna) ja suurenna-/palauta-koko-painike. Telakointi ja suurennus säilyttävät kelluvan asettelun palautusta varten.
- Kosketus- ja osoitintapahtumat pysäytetään otsikkopalkin alueella, jotta ne eivät päädy reaktorikameralle. Painikkeet ja valitsimet säilyttävät omat toimintonsa.
- Sulkeminen käyttää nykyistä CP209-sulkemistoimintoa; CP210:n olemassa olevaa huoltopaikan uudelleenavauspainiketta ei korvata.
- Asettelu tallennetaan yhteisen S1-tilaytimen kautta. Huollon sisältöä, osan geometriaa, laskentatilaa tai WebGL-resursseja ei tallenneta eikä muuteta ikkunakontrollerissa.
- `reactor-source/qa-final.cjs` kopioi yhteisen tilaytimen ja kontrollerin reaktorin QA-julkaisuhakemistoon sekä lisää moduuliskriptin rakennettuun reaktoridokumenttiin.
- Testit: `reactor-source/astral-window-controller.test.mjs`; työnkulku tarkistaa syntaksin, yksikkötestit ja reaktorin QA-rakennusketjun.


- **CI-vahvistus S2-kytkennälle:** GitHub Actions run 3 (`47661234399`), commit `1972fc77f3b25fcfa2cc3ed892d667cae1915b32`: yhteisen ytimen testit, CP209-kontrollerin testit, moduulien syntaksitarkistukset sekä `reactor-source/qa-final.cjs` -rakennusketju läpäisivät.


- **Toistettu CI-vahvistus:** GitHub Actions run 4 (`47661315285`), commit `ab6356699606f80a0c0ffd0ee4a168401e850bd6`: kaikki vaiheet onnistuivat, mukaan lukien täysi `qa-final.cjs`-rakennusketju.

### S2:n tämänhetkiset rajat

- Ei vielä selain- tai puhelintestausta. Erityisesti kosketusalueiden erottelu on vahvistettava oikeassa selaimessa.
- Telakointi ja suurennus ovat tilaytimessä, mutta niiden näkyvää käyttöliittymää ei ole vielä kytketty.
- Otsikkopalkin siirto ja kulmakahvan koonmuutos ovat alustava toteutus; eri näyttökokojen käyttäytyminen vaatii QA:n.
- Ei tuotantojulkaisua, mergeä eikä alias-muutoksia.
