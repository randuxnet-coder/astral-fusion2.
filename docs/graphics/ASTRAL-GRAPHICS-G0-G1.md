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

Alkuperäinen G0-haara luotiin mainin commitista `4b5662723de6e9d5510de2ee97673cc12d75d5fe`. Main eteni sen jälkeen Kitin Seikka-korjauksilla commitin `e15443f5b2ad57ea09b2f8b24d3f105f42885daa` tasolle. Grafiikkatyö jatkuu uudessa haarassa `experiments/astral-graphics-engine-g0-g1b`, joka perustuu tähän ajantasaiseen mainiin. Alkuperäinen G0-haara säilyy muuttumattomana palautus- ja auditointipisteenä. Grafiikkamuutoksia ei ole tehty mainiin.

### Chase-prototyypin kartoitus

Vanha prototyyppi on haarassa `experiments/astral-chase-3d01`. Sieltä tarkistettiin:

- `games/astral-chase/scene3d.mjs`: riippuvuudeton WebGL-renderöijä; kuutio-, pallo- ja kartiogeometria; yksinkertainen väritetty piirto; kameran kierto ja zoomaus.
- `games/astral-chase/prototype3d.html`: prototyypin käyttöliittymä ja renderöijän käynnistys.
- `games/astral-chase/core.mjs`: pelin tilalogiikka erillään renderöijästä.

Nämä tiedostot eivät olleet main-haaran vastaavissa poluissa. Niitä ei kopioida sellaisinaan tuotantopuuhun eikä vanhaa renderöijää nimetä Babyloniksi. Chase-pelin logiikka ja 3D-renderöijä pidetään erillisinä.

### Tarkistussummat ja rajoitteet

Tämä huomio koskee vanhan Chase-prototyypin lähdetiedostoja: niiden SHA-256-tiivisteitä ei ole vielä laskettu. Alkuperäisen G1a-haaran tiedostojen SHA-256-tiivisteet laskettiin sen omassa CI-ajossa; nykyisen jatkohaaran tiivisteet odottavat PR #80:n SHA-256-vaihetta. Vanhan prototyypin tarkistussummat ovat avoin lisätarkistus ennen sen osien siirtoa.

## G1 — ensimmäinen rajattu tekninen askel

Tässä haarassa on nyt:
- `astral-graphics/EngineFactory.mjs`: WebGPU-ensin-alustus, WebGL2-varareitti, WebGL-version tarkistus (WebGL1:tä ei hyväksytä), virheen syyn raportointi sekä epäonnistuneen WebGPU-enginen vapautus.
- `astral-graphics/BabylonRuntime.mjs`: keskitetyt Babylon-luokkien importit.
- `astral-graphics/EngineFactory.test.mjs`: moottorinvalinnan ja virhetilanteiden testit.
- `package.json`: täsmälliset versiot `@babylonjs/core 9.39.0` ja `esbuild 0.28.2`.
- `astral-graphics/ChaseGraphicsScene.mjs`: valaistu mesh, paikallisesti generoitu tekstuuri, ympäristö- ja suuntavalo sekä kameran testikohtaus.
- `astral-graphics/main-chase-demo.mjs`: moottorin alustus, backend-diagnostiikka, FPS ja näkyvyystilan renderöintielinkaari.
- `astral-graphics/build-chase-demo.mjs`: selaimelle bundlattu paikallinen demo; build epäonnistuu, jos bundleen jää ulkoisia runtime-importteja.
- `experiments/astral-graphics-chase01/index.html`: erillinen Chase-koesivu, ei vielä linkitetty tuotantoon tai pelinäkymään. WebGL2-varareitin voi pakottaa testiin queryllä `?backend=webgl2`.
- `.github/workflows/astral-ci.yml`: PR-CI:hin lisätty grafiikan syntaksi-, yksikkötesti-, bundle- ja SHA-256-vaiheet.

Babylonin WebGPU-alustus on asynkroninen. WebGL-moottori yrittää oletuksena ensin WebGL2:ta, mutta voi pudota WebGL1:een; siksi Astralin adapteri tarkistaa toteutuneen `webGLVersion`-arvon eikä raportoi WebGL1:tä virheellisesti WebGL2:na. Babylonin dokumentaatio vahvistaa tämän moottorin käyttäytymisen.

**Tekninen bundle on nyt rakennettu paikallisesti, mutta offline-hyväksyntä on vielä kesken.** Esbuildin metafile-tarkistus hylkää ulkoiset runtime-importit. Todellinen WebGPU-resurssien, shaderien ja mahdollisten WASM-latausten offline-toiminta pitää silti todentaa selaimessa verkkoyhteys katkaistuna. Demoa ei ole vielä kytketty varsinaiseen Chase-peliin.

## Testien tila

- Lähdehaaran ja Chase-prototyypin tiedostojen lukeminen: tehty.
- Alkuperäinen G0-haara ja jatkohaara ajantasaisesta mainista: tehty.
- Historiallinen G1a-tarkistus (Babylon 9.38.1): EngineFactoryn 6 testiä PASS, CI run `48952192900`; Babylon-importit ja paketin asennus PASS, CI run `48952341840`. Nämä ajot koskevat alkuperäistä G1a-haaraa, eivät nykyistä 9.39.0-jatkohaaraa.
- Nykyisen jatkohaaran PR #80 CI run `48953003698` (#499) ja `48953055156` (#500): grafiikan syntaksi-, EngineFactory-yksikkötesti- ja offline-bundle-vaihe PASS; koko Astral-build oli tarkistuksen hetkellä käynnissä.
- EngineFactory-testipakettiin lisättiin erillinen WebGL2-only-diagnostiikkatesti; demo tukee nyt `?backend=webgl2`-parametria. Tämä viimeisin muutos odottaa omaa CI-ajoaan.
- Nykyisen jatkohaaran lopullinen Astral-build-tulos ja SHA-256 odottavat CI-ajon valmistumista.
- Babylonin todellinen WebGPU-käynnistys selaimessa: ei vielä testattu.
- Babylonin todellinen WebGL2-varareitti selaimessa: ei vielä testattu.
- Puhelintesti: ei tehty.
- Tuotanto: ei muutettu.

## Seuraavat G1-ehdot

1. Varmistetaan PR #80:n koko Astral-build ja SHA-256-tiivisteet.
2. Todennetaan WebGPU ja pakotettu WebGL2 oikeassa selaimessa erikseen.
3. Testataan offline-ajo verkkoyhteys katkaistuna ja tarkistetaan shader-/WASM-resurssit.
4. Mitataan FPS, muistinkäyttö, resize, taustalta palaaminen ja pitkä käyttö.
5. Tehdään fyysinen puhelintesti nimetylle laitteelle ja selaimelle.
6. Vasta hyväksytyn pystyleikkauksen jälkeen laajennetaan Astral Graphics APIa ja kytketään Chase-pelin näkymään.

## Turvarajat

Tämä haara ei muuta `main`-haaraa. Ei PR-mergeä, Vercel-julkaisua, tuotantoaliaksen muutosta, vanhan renderöijän poistoa eikä Seikan kameratyötä.


## Nykyisen jatkohaaran SHA-256

Lasketaan uudelleen CI:ssä PR #80:n lopullisesta commitista. Alkuperäisen G1a-haaran SHA-256-arvot on säilytetty alkuperäisen haaran commitissa `d4a7beba1a986ee56fff7df5a74384d6e2868bf0`; ne eivät ole nykyisen jatkohaaran tiedostojen tarkistussummia.
