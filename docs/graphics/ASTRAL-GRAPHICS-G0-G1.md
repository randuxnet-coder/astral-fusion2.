# Astral Graphics Engine — G0/G1 työmuistio

Päiväys: 2026-12-12 (EET)
Alkuperäinen G0-haara: `experiments/astral-graphics-engine-g0-g1`
Jatkohaara: `experiments/astral-graphics-engine-g0-g1b`
Alkuperäinen G0-lähtöcommit: `4b5662723de6e9d5510de2ee97673cc12d75d5fe`
Jatkohaaran lähtöcommit ajantasaisesta mainista: `e15443f5b2ad57ea09b2f8b24d3f105f42885daa`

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

Tämä huomio koskee vanhan Chase-prototyypin lähdetiedostoja: niiden SHA-256-tiivisteitä ei ole vielä laskettu. Uusien Astral Graphics Engine -tiedostojen SHA-256-tiivisteet laskettiin erikseen CI-ajossa ja ne on kirjattu tämän muistion loppuun. Vanhan prototyypin tarkistussummat ovat avoin lisätarkistus ennen sen osien siirtoa.

## G1 — ensimmäinen rajattu tekninen askel

Tässä haarassa on nyt:
- `astral-graphics/EngineFactory.mjs`: WebGPU-ensin-alustus, WebGL2-varareitti, WebGL-version tarkistus (WebGL1:tä ei hyväksytä), virheen syyn raportointi sekä epäonnistuneen WebGPU-enginen vapautus.
- `astral-graphics/BabylonRuntime.mjs`: keskitetyt Babylon-luokkien importit.
- `astral-graphics/EngineFactory.test.mjs`: moottorinvalinnan ja virhetilanteiden testit.
- `package.json`: täsmällinen `@babylonjs/core`-versiokiinnitys `9.38.1`.

Babylonin WebGPU-alustus on asynkroninen. WebGL-moottori yrittää oletuksena ensin WebGL2:ta, mutta voi pudota WebGL1:een; siksi Astralin adapteri tarkistaa toteutuneen `webGLVersion`-arvon eikä raportoi WebGL1:tä virheellisesti WebGL2:na. Babylonin dokumentaatio vahvistaa tämän moottorin käyttäytymisen.

**Offline-paketointi ja renderöity pystyleikkaus ovat vielä kesken.** Babylonin importit on nyt rajattu yhteen tiedostoon, mutta niitä ei ole vielä liitetty Chase-sivuun tai buildiin. CDN-importtia ei käytetä. WebGPU:n shader/WASM-resurssien paikalliset polut on ratkaistava ennen offline-hyväksyntää.

## Testien tila

- Lähdehaaran ja Chase-prototyypin tiedostojen lukeminen: tehty.
- Alkuperäinen G0-haara ja jatkohaara ajantasaisesta mainista: tehty.
- EngineFactoryn 6 testitapausta GitHub Actionsissa: PASS, run `48952192900`, commit `741ff2b50038b5837a9fc9f920695ca02441281b`.
- Babylon-paketin asennus ja keskitetyt importit: PASS, CI run `48952341840`, commit `d4a7beba1a986ee56fff7df5a74384d6e2868bf0`.
- Syntaksitarkistus: PASS samassa CI-ajossa.
- EngineFactory-testit: PASS 6/6 samassa CI-ajossa.
- Lähdekoodien SHA-256 laskettu CI:ssä samassa ajossa; arvot alla.
- Babylonin todellinen WebGPU-käynnistys selaimessa: ei vielä testattu.
- Babylonin todellinen WebGL2-varareitti selaimessa: ei vielä testattu.
- Puhelintesti: ei tehty.
- Tuotanto: ei muutettu.

## Seuraavat G1-ehdot

1. Babylon.js:n versio 9.38.1 on lukittu; seuraavaksi päätetään ja toteutetaan sen paikallinen/offline-toimitus ilman CDN-riippuvuutta.
2. Kytketään keskitetty Babylon-runtime Chase-koesivuun ja projektin erilliseen build-polkuun.
3. Rakennetaan testiscene, jossa on valaistu mesh, teksturoitu pinta ja vapaa kamera.
4. Ajetaan todelliset WebGPU- ja WebGL2-selaintestit erillisinä.
5. Kirjataan selaimen todellinen backend, suorituskyky ja virhetilanteiden diagnostiikka.

## Turvarajat

Tämä haara ei muuta `main`-haaraa. Ei PR-mergeä, Vercel-julkaisua, tuotantoaliaksen muutosta, vanhan renderöijän poistoa eikä Seikan kameratyötä.


## G1-lähdetiedostojen SHA-256

CI run `48952341840`, commit `d4a7beba1a986ee56fff7df5a74384d6e2868bf0`:

| Tiedosto | SHA-256 |
|---|---|
| `astral-graphics/BabylonRuntime.mjs` | `1195ad42b02677300c7e3c7486905b8d6bbff7dc4c743c5b062fe48941d81641` |
| `astral-graphics/EngineFactory.mjs` | `21aedfdb7aa2b7838515679c0b036e0b7a9d5235e1135b789d6d5136802aeae8` |
| `astral-graphics/EngineFactory.test.mjs` | `0ea1b3ea8c2c826bbb0e2372a6c26572f130eb79fe157b014dfb7c827649d24b` |
| `astral-graphics/README.md` | `dab6ec9276f9e24556208587633391db5b8f95c532e45af437bc5bc91af48799` |
