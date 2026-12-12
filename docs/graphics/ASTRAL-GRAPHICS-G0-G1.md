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
- Nykyisen jatkohaaran PR #80 CI run `48953253216` (#505): **SUCCESS**, kaikki jobin vaiheet valmiit.
- EngineFactory: **7/7 PASS**, mukaan lukien pakotettu WebGL2-diagnostiikkapolku (`?backend=webgl2`) ja WebGPU-alustusvirheen fallback.
- Chase-demo bundlattiin paikallisesti; ulkoisia runtime-importteja **0**.
- Astralin alkuperäinen verkkoyhteydetön build: **BUILD01 PASS 53/53 stages**; Seikan testit **186/186 PASS**.
- SHA-256-vaihe valmistui; tämän ajon tarkistussummat on kirjattu tiekartan §15:een. Ne koskevat täsmälleen headia `7d2d36a59ba48ad6178a625e5e7741d972413c96`.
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

PR #80:n headin `7d2d36a59ba48ad6178a625e5e7741d972413c96` tarkistussummat on laskettu CI-ajossa #505 (`48953253216`) ja kirjattu `docs/ROADMAP.md`-tiedoston §15:een. Alkuperäisen G1a-haaran SHA-256-arvot on säilytetty alkuperäisen haaran commitissa `d4a7beba1a986ee56fff7df5a74384d6e2868bf0`; ne eivät ole nykyisen jatkohaaran tiedostojen tarkistussummia.

## 12.12.2026 — CI #505 valmistui

- PR #80 head `7d2d36a59ba48ad6178a625e5e7741d972413c96`, workflow run `48953253216`, job `150565207036`: **SUCCESS**.
- Kaikki vaiheet valmistuivat: riippuvuuksien asennus, grafiikan syntaksi/yksikkötestit/offline-bundle, alkuperäinen build ilman verkkoyhteyttä, kohdepolkujen tarkistus ja SHA-256.
- EngineFactory **7/7 PASS**; Chase-demo bundle rakennettu; ulkoisia runtime-importteja **0**.
- Astralin build: **BUILD01 PASS 53/53 stages**. Seikan testit: **186/186 PASS**.
- Offline-HTML: **6 003 128 tavua**; 2 Mt:n tavoite ylittyy edelleen ja CI ilmoitti siitä varoituksen.
- SHA-256-arvot kirjattu `docs/ROADMAP.md` §15:een.
- Tämä ei todista selaimen WebGPU-/WebGL2-toimintaa eikä shader-/WASM-resurssien offline-käyttöä. Fyysistä puhelintestiä ei ole tehty.
- PR #80 pysyy draftina; ei mergeä, preview-julkaisua, tuotantoreittiä tai tuotantoaliaksen muutosta.
## 12.12.2026 — CI #508: ulkoinen eheysportti esti kokonaisbuildin

- Run `48953940370`, job `150567406467`: grafiikan syntaksi/yksikkötestit/offline-bundle PASS; alkuperäinen build FAIL; myöhemmät verify- ja SHA-vaiheet ohitettiin.
- Virhe: `board-source/verify.cjs` ilmoitti `SHA mismatch liitutaulu/02cz-3d.js`.
- Nykyisen mainin `board-source/asset-manifest.json` odottaa 02cz-tiedostolle 462 818 tavua ja SHA-1 `dccc91f0aba73949af30f84982c785f6b15fcaa0`; nykyinen mainin lähdetiedosto on 462 517 tavua.
- Mainiin yhdistetty CAMERA07-muutos muokkasi `02cz-3d.js`-tiedostoa, mutta sama muutos ei päivittänyt asset-manifestia. Main on kaksi commitia PR-haaran lähtöpisteen edellä.
- Grafiikkatyö ei omista näitä Liitutaulun tiedostoja. Niitä ei muuteta tässä haarassa eikä eheystarkistusta ohiteta. Kitiltä pyydetään lähteen ja manifestin yhtenäinen korjaus ja checkpoint.
- PR #80 pysyy draftina; ei mergeä, deployta tai tuotantomuutoksia.

## 12.12.2026 — Liitutaulun manifest-este ratkaistu mainissa

- Kitin omistamassa Seikka/Liitutaulu-työssä manifestin korjaus yhdistettiin mainiin commitissa `72571c70f6cbdebf5a3db1d4fff060d7331fc39c` (PR #81). Manifestin `liitutaulu/02cz-3d.js`-arvot ovat nyt SHA-1 `951f323a3d97ad5a94a4d771f50740edb40b229d`, koko 463 589 tavua.
- Mainin CI run `48955277740`: **SUCCESS**; alkuperäinen build ja kohdepolkujen eheystarkistus valmistuivat. Tämä on main-haaran tulos, ei vielä PR #80:n uuden merge-pohjan CI-tulos.
- PR #80:n nykyinen head ennen tätä dokumenttipäivitystä: `ee32e32fe8099218e9602d72706a6cd54a4906d4`. Vertailu mainiin: 31 commitia edellä, 4 jäljessä. Aiemmat #508/#509 epäonnistuivat koko buildissä vanhan manifestin vuoksi; grafiikan oma vaihe läpäisi.
- Liitutaulun lähdetiedostoja, manifestia tai `verify.cjs`:ää ei muutettu grafiikkahaarassa. Seuraavaksi päivitetään PR-haara hallitusti mainin korjauksen päälle ja ajetaan koko CI uudelleen.
- Oikean selaimen WebGPU/WebGL2, shader/WASM offline, pitkä käyttö, FPS/muisti ja fyysinen Android-laite ovat yhä avoimia. G1 ei ole hyväksytty; lohikäärmettä ei vielä päivitetä.
- Ei mergeä, previewta, tuotantojulkaisua tai tuotantoaliasmuutosta.


## 12.12.2026 — PR #80 CI #512: koko merge-ref läpäisi

- GitHub Actions run `48955509995`, job `150572439892`: **SUCCESS**.
- CI checkout testasi PR #80 merge-refin `c428be7cd720f3d4a381568955417bf43ef9af63`, yhdistäen PR-headin `27d97fa31073619190593fe22f6d2fe566514ba4` main-pohjaan `72571c70f6cbdebf5a3db1d4fff060d7331fc39c`. PR-headia ei muutettu.
- EngineFactory 7/7 PASS; Chase local bundle PASS, external runtime imports 0; BUILD01 53/53; Seikka tests 191/191 PASS; target verification and SHA-256 complete.
- Offline HTML 6,003,128 bytes, above 2 MB goal (warning only).
- SHA-256 values for the tested merge-ref are recorded in `docs/ROADMAP.md` §18.
- Browser WebGPU/WebGL2, actual offline shader/WASM loading, long-run/FPS/memory and physical Android testing remain open. No G1 acceptance yet; dragon update waits.
- PR #80 remains draft; no merge, preview or production changes.


## 12.12.2026 — CI #513 valmistui

- PR #80 head `6b7c493220b19e7b5704c82b68c00fbe442b56fa`, GitHub Actions run `48955941582` (#513), job `150573831059`: **SUCCESS**.
- Kaikki seitsemän varsinaista workflow-vaihetta valmistuivat onnistuneesti: riippuvuuksien asennus; grafiikan syntaksi, yksikkötestit ja offline-bundle; alkuperäinen build ja testit ilman verkkoa; kohdepolkujen tarkistus ja offline-HTML:n mittaus; lähdetiedostojen SHA-256.
- CI on automaattinen tarkistus. Oikean selaimen WebGPU/WebGL2, shader/WASM-resurssien offline-lataus, pitkä käyttö, FPS/muisti ja fyysinen Android-laite ovat edelleen avoinna.
- Offline-HTML:n aiempi mitattu koko 6 003 128 tavua ylittää 2 Mt tavoitteen.
- PR #80 pysyy draftina. Ei mergeä, previewta eikä tuotantomuutoksia.


## 12.12.2026 — Chase-koesivu lisätty Vercelin esikatseluun

- Havaittu julkaisuputken puute: `vercel-build` ei kutsunut grafiikkademon bundle-vaihetta eikä kopioinut `experiments/astral-graphics-chase01/index.html`-sivua Vercelin `dist`-hakemistoon. Aiempi CI-bundle ei siis yksin varmistanut sivun julkaistavuutta.
- Korjaus PR #80:n omassa haarassa: uusi `astral-graphics/publish-chase-demo.mjs` paketoi demon ja kopioi sivun sekä bundle-tiedoston `dist/astral-graphics-chase01/`-hakemistoon. `package.json` kytkee vaiheen Vercelin buildiin; CI tarkistaa julkaistut tiedostot.
- PR #80 head `731050da3be572a8b3beeb0f56197aaf42bcb15e`; GitHub Actions #515 / `48957846581`: **SUCCESS**.
- Vercel deployment `dpl_Eh7Xfn9NrqqemdpdTUCeCLkHo7NC`: **READY**. Build-logi vahvistaa `ASTRAL-CHASE-PREVIEW-PUBLISH PASS /astral-graphics-chase01/ (HTML + paikallinen bundle)`; ulkoisia runtime-importteja 0.
- Esikatselun URL: https://astral-fusion2-alfa-aoxmzqveo-randuxnet-4977.vercel.app/astral-graphics-chase01/
- Verkkotyökalun URL-avaus ei onnistunut; oikeaa selainta tai HTTP-sisältöä ei ole siten vahvistettu. WebGPU, pakotettu WebGL2, shader/WASM offline, resize/taustalta paluu, pitkäkestoinen vakaus, FPS/muisti ja fyysinen Android-laite ovat edelleen avoinna.
- Ei mergeä, tuotantoreittiä, tuotantoaliasmuutosta eikä lohikäärmeen geometria-/grafiikkapäivitystä. G1 hyväksytään vasta selain- ja laitetestien jälkeen.


## 12.12.2026 — käyttäjän selaintarkistus: WebGPU ja WebGL2 näkyvät

- Käyttäjä vahvisti Chase-koesivun toimivan sekä oletusreitillä että erillisellä `?backend=webgl2`-reitillä. Tämä kirjataan käyttäjän tekemäksi visuaaliseksi toimintatarkistukseksi molemmille reiteille.
- Käyttäjän selaimen, käyttöjärjestelmän ja fyysisen laitteen mallia ei ole tässä testiraportissa yksilöity; siksi tulosta ei nimetä Samsung Galaxy A16 -testiksi eikä fyysisen Android-laitteen hyväksynnäksi.
- WebGPU:n ja pakotetun WebGL2:n peruskäynnistys ja kohtauksen näkyminen: **käyttäjän ilmoituksen mukaan PASS**.
- Offline-ajo verkkoyhteys katkaistuna, shader-/WASM-resurssien offline-lataus, resize, taustalta paluu, pitkäkestoinen vakaus sekä FPS-/muistiseuranta: edelleen avoinna.
- CI #516 (`48958491673`) dokumentaatiopäivityksen jälkeiselle headille `b2bbabaa8005ca467b93322b2e255bdac7f284f7`: **SUCCESS**, kaikki jobin vaiheet mukaan lukien grafiikan syntaksi/yksikkötestit/offline-bundle, alkuperäinen build, kohdetiedostojen tarkistus ja SHA-256 valmistuivat.


## 12.12.2026 — selaimen välimuistista palautumisen korjaus ja uusi preview

- Käyttäjä vahvisti sekä WebGPU-ensisijaisen että pakotetun WebGL2-reitin toimivan Chase-kohtauksessa.
- Tarkistuksessa löytyi BFCache-reunatapaus: `pagehide` saattoi vapauttaa GPU-moottorin, vaikka selain säilytti sivun takaisin-/eteenpäin-välimuistissa. Korjaus commitissa `4213fa7698527fcdd97b5c4963ac7334af57bea1`: säilytetään moottori, jos `pagehide.persisted` on true, ja käynnistetään render loop uudelleen `pageshow.persisted`-tapahtumassa. Tavallisessa poistumisessa scene ja engine vapautetaan.
- CI #519, run `48959335397`, commit `4213fa7698527fcdd97b5c4963ac7334af57bea1`: **SUCCESS**.
- Vercel-preview deployment `dpl_9ei35NJR1rdkzS5WcqPpaftzr97B`: **READY**, sama commit; Chase HTML ja paikallinen JS-bundle palauttavat HTTP 200. Bundle-build raportoi ulkoisia runtime-importteja 0.
- Preview: https://astral-fusion2-alfa-nulawntan-randuxnet-4977.vercel.app/astral-graphics-chase01/
- BFCache-korjaus on koodissa ja previewssa, mutta selaimen todellinen edestakainen navigointi ja puhelintesti ovat vielä testaamatta. Offline-kylmäkäynnistys, resize, pitkäkestoinen vakaus, FPS ja muisti ovat edelleen avoinna.
