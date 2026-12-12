# Astral Graphics Engine — G0/G1 työmuistio

Päiväys: 2026-12-12 (EET)
Työhaara: `experiments/astral-graphics-engine-g0-g1`
Lähtöhaara: `main`
Lähtöcommit: `4b5662723de6e9d5510de2ee97673cc12d75d5fe`

## Päätös ja rajaus

- Yhteinen 3D-moottori: Babylon.js.
- WebGPU ensisijainen, Babylon WebGL2 -moottori varareittinä.
- Koko Astralin 3D-moduulit käyttävät myöhemmin yhteistä Astral Graphics APIa.
- Chase on ensimmäinen kokeiluympäristö.
- Vanha renderöinti säilytetään siirtymäajan.
- Tarot ja tavalliset 2D-näkymät eivät siirry 3D:hen.
- Ei tuotantomuutoksia, PR:n yhdistämistä, deployta eikä vanhojen renderöijien poistoa.

## G0 — lähtötilan lukitus

Kehityshaara luotiin suoraan mainin commitista:

`4b5662723de6e9d5510de2ee97673cc12d75d5fe`

Palautuspiste on tämän haaran alkuperäinen commit. Mainiin ei tehty muutoksia.

### Chase-prototyypin kartoitus

Vanha prototyyppi on haarassa `experiments/astral-chase-3d01`. Sieltä tarkistettiin:

- `games/astral-chase/scene3d.mjs`: riippuvuudeton WebGL-renderöijä; kuutio-, pallo- ja kartiogeometria; yksinkertainen väritetty piirto; kameran kierto ja zoomaus.
- `games/astral-chase/prototype3d.html`: prototyypin käyttöliittymä ja renderöijän käynnistys.
- `games/astral-chase/core.mjs`: pelin tilalogiikka erillään renderöijästä.

Nämä tiedostot eivät olleet main-haaran vastaavissa poluissa. Niitä ei kopioida sellaisinaan tuotantopuuhun eikä vanhaa renderöijää nimetä Babyloniksi. Chase-pelin logiikka ja 3D-renderöijä pidetään erillisinä.

### Tarkistussummat ja rajoitteet

GitHubin tiedostorajapinnasta saatiin lähdetiedostojen Git blob SHA-1 -tunnisteet, mutta tässä työvaiheessa ei saatu tiedostobittejä paikalliseen työpuuhun SHA-256-laskentaa varten. Siksi SHA-256-tiivisteitä ei väitetä lasketuiksi. Tämä kirjataan avoimeksi G0:n täydentäväksi tarkistukseksi ennen laajempaa siirtoa.

## G1 — ensimmäinen rajattu tekninen askel

Tässä haarassa aloitetaan Babylonin moottorinvalinnan eristäminen Astralin omaksi rajapinnaksi. WebGPU-alustus on asynkroninen; jos tuki puuttuu tai alustus epäonnistuu, luodaan uusi WebGL2-moottori. Jo luotua engineä ei vaihdeta kesken scenen.

Babylonin varsinaisen paketin paikallinen/offline-paketointi, lukittu riippuvuus ja selaimessa ajettava tekninen pystyleikkaus ovat vielä avoinna. Niitä ei korvata CDN-importilla, koska Astralin offline-vaatimus kieltää verkkoriippuvuuden.

## Testien tila

- Lähdehaaran ja Chase-prototyypin tiedostojen lukeminen: tehty.
- Kehityshaara G0-lähtöcommitista: tehty.
- Babylonin todellinen WebGPU-käynnistys selaimessa: ei vielä testattu.
- Babylonin todellinen WebGL2-varareitti selaimessa: ei vielä testattu.
- Puhelintesti: ei tehty.
- Tuotanto: ei muutettu.

## Seuraavat G1-ehdot

1. Lukitaan Babylon.js:n täsmällinen versio ja riippuvuuden toimitustapa.
2. Lisätään paketti paikallisesti/offline-käyttöön ilman CDN-riippuvuutta.
3. Rakennetaan yksi testiscene, jossa on valaistu mesh, teksturoitu pinta ja vapaa kamera.
4. Ajetaan WebGPU- ja WebGL2-testit erillisinä.
5. Kirjataan selaimen todellinen backend ja virhetilanteiden diagnostiikka.

## Turvarajat

Tämä haara ei muuta `main`-haaraa. Ei PR-mergeä, Vercel-julkaisua, tuotantoaliaksen muutosta, vanhan renderöijän poistoa eikä Seikan kameratyötä.
