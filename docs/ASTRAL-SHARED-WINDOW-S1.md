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
