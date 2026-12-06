# Reaktorin WebGL-moottorin G2A-tarkistus – rakennuspolku ja turvallinen isäntärajapinta

Päiväys: 2026-12-06  
Haara: `integration/liitutaulu-pupupeli-bridge01`  
Tila: lähdekoodiauditointi valmis; ei moottorikoodin muutoksia, ei selain-/laite-QA:ta, ei tuotantomuutoksia.

## 1. Varmistettu rakennuspolku

- Pääprojektin `package.json` suorittaa `node build.mjs`.
- `build.mjs` suorittaa järjestyksessä `qa02-obs01.mjs`–`qa02-release02.mjs` ja myöhemmät kamera-/maastovaiheet. Järjestystä ei saa muuttaa.
- `qa02-repeatable.mjs` kopioi `reactor-source`-puun väliaikaiseen hakemistoon ja suorittaa siellä `qa02.mjs`.
- `qa02.mjs` suorittaa `reactor-source/qa-final.cjs`-ketjun, joka rakentaa reaktorin palautetuista HTML-osista. Tulos kopioidaan pääprojektin `dist/reaktori/index.html`-polkuun.
- Alkuperäisen reaktorin lähde on `reactor-source/recovered/reaktori/index.html.part000`–`part005`; eheys tarkistetaan `reactor-source/manifest.json`-tiedoston SHA-1- ja tavumäärillä.
- Reaktorin moottorin muutokset on tehtävä lähde-/patch-vaiheeseen, joka säilyy tämän rakennusketjun läpi. Pelkkä `dist`-tiedoston muokkaus ei riitä.

## 2. Nykyinen lisäpiirtorajapinta ei ole yleinen hahmopiirturi

`window.AstralF2WNative` sijaitsee alkuperäisen reaktorin WebGL-sulkeuman sisällä ja käyttää alkuperäistä canvasia, GL-kontekstia, shaderia, kameraa ja renderöintikierrosta. Se on hyvä todiste siitä, että samaan moottoriin voidaan lisätä erillisiä piirtopasseja.

Mutta nykyinen toteutus ei vielä täytä hahmojen tai pelimaailman piirtorajapinnan vaatimuksia:

- `f2wBuild()` lukee `f2wCompiled.batches`-rakenteen `batch.lines`-polylinjoja ja muuntaa ne `tubePathData()`-putkigeometriaksi.
- `f2wDraw()` poistaa syvyystestin käytöstä ja piirtää X-ray-tyyppisen kerroksen. Se ei ole tavallinen syvyyden mukaan peittyvä hahmo-/maastopassi.
- Piirto käyttää vain position- ja normal-puskureita sekä draw-kohtaista väriä. UV-kuvatekstuurit, yleinen materiaalitaulukko, alpha-lajittelu ja objektikohtaiset muunnokset eivät kuulu tähän sopimukseen.
- `f2wLoad()` vaatii `window.AstralF2WGeometry.prepare(raw, sceneGeometry)`-toiminnon. Tätä tarjoavaa tiedostoa tai rekisteröintiä ei löytynyt aktiivisen haaran tiedostopuusta eikä reaktorin manifestin asset-listasta. Siksi importScene-toimintoa ei pidä olettaa toimivaksi ilman erillistä ajonaikaista varmennusta.

Johtopäätös: F2W:n rakennetta voidaan käyttää mallina erilliselle lisäpassille, mutta sen nykyistä viivageometria-/X-ray-toteutusta ei saa nimetä täydelliseksi WebGL-hahmopiirturiksi eikä käyttää sellaisenaan.

## 3. Kamera ja iframe-isäntä

- Reaktorin `camera()` ja pointer-eleet ovat alkuperäisen rendererin sisällä. Canvas käsittelee yhden sormen orbitin ja kahden sormen zoom/pan-eleet.
- `AstralCP198DynamicCamera` tarjoaa tilan luvun, ele-suunnitelman ja resetoinnin. Se ei tällä hetkellä tarjoa yleistä julkista kameran asetus-/kohdistusrajapintaa.
- `AstralCutawayV1.getStatus()` antaa rendererin valmiustilan ja geometriatilastoja, ei yleistä meshien tuontia.
- Liitutaulun `k04x-original-reactor-pohja.js` sisältää iframe-isäntämallin, joka hakee lapsidokumentista alkuperäisen canvasin ja odottaa `AstralCutawayV1.getStatus().glReady)-tilaa. Se ei luo omaa WebGL-kontekstia.
- K04X:n nykyinen iframe-URL on `location.origin + '/?astralEmbedded=K04X'`. Pääprojektin nykyinen `dist/index.html` on kuitenkin aloitussivu, ei reaktoridokumentti. Koodin odottamaa reaktoricanvasta ei löydy aloitussivusta. Tämä reitti on siis lähdekoodin perusteella ristiriitainen, eikä K04X:ää saa pitää toimivana ennen selainkoetta. Todennäköinen reaktorireitti on `/reaktori/?astralEmbedded=K04X`, joka on testattava erikseen.
- K04X:n lähdekoodin olemassaolo ei todista sen ajonaikaista toimintaa. Tähän mennessä ei ole tehty G2A:n selain- tai laitekoetta.

## 4. Korjattu toteutusratkaisu

Pupupelin tulee käyttää alkuperäistä reaktoridokumenttia iframe-isäntänä, jos selainkoe vahvistaa reitin ja elinkaaren. Tällöin itse WebGL-konteksti, shader, kamera ja renderöintikello ovat alkuperäisen reaktorin instanssi; Pupupelin ei tarvitse luoda toista GL-kontekstia.

Pupupelin pelilogiikka, fysiikka, reititys, hahmojen ohjaus ja HUD jäävät Pupupelin dokumenttiin. Ne eivät saa kirjoittaa reaktorin fysiikkaan, laskentatilaan, komponenttirekisteriin tai alkuperäiseen poimintarekisteriin.

Alkuperäisen reaktorin sulkeumaan lisätään erillinen, yleinen ja rajattu pelimaailman piirtopassi. Se käyttää samoja olemassa olevia GL-olioita, kamera-MVP:tä ja renderöintikierrosta; ei uutta renderer-luokkaa, shader-putkea, canvasia tai animaatiokelloa. Passin tulee:
- hyväksyä validoituja kolmioverkkoja (position, normal, indeksit) ja materiaaliryhmiä;
- piirtää normaalilla syvyystestillä, syvyyskirjoituksilla ja hallitulla alpha-käytöllä;
- käyttää aluksi nykyisen shaderin kanssa yhteensopivia materiaalivärejä; UV-/kuvatekstuurit lisätään nykyiseen shaderiin erillisessä vaiheessa;
- pitää peligeometria erillään reaktorin scene-listasta, fysiikasta, laskentatilasta ja BVH-poiminnasta;
- palauttaa GL-tila myös poikkeustilanteessa ja vapauttaa puskurit hallitusti;
- tarjota vain pelin tarvitsemat toiminnot ja kameran tilan luku; ei yleistä pääsyä reaktorin sisäisiin muuttujiin.

Pupupelin host-sovitin luo saman originin iframe-kehyksen reaktorireitille, odottaa eksplisiittistä valmiusrajapintaa ja välittää validoidut mesh-/kamerakomennot suoraan same-origin-rajapinnan kautta. Epäonnistuminen palautuu nykyiseen Pupupelin renderöijään QA-vaiheessa; vanhaa renderöijää ei poisteta ennen visuaalista ja mobiili-QA:ta.

## 5. G2-vaiheistus

1. **G2A – rakennuspolun ja rajapinnan auditointi:** valmis. Tämän dokumentin havainnot.
2. **G2B – alkuperäisen rendererin pelipassirajapinta:** toteuta pieni, sulkeuman sisäinen rajapinta ja yksinkertainen testikolmio. Ei Pupupelin käyttöönottoa vielä.
3. **G2C – iframe-hostin reitti ja elinkaari:** varmista oikea reaktorireitti, WebGL-valmius, kontekstin menetys/palautus ja kameraeleet selaimessa.
4. **G2D – Pupupelin kytkentä:** siirrä pelin 3D-näkymä hostin canvasille; pidä nykyinen renderer palautuspolkuna.
5. **G3 – materiaalit ja tekstuurit:** UV:t, tekstuurit, alpha, materiaalien hallinta ja mobiilisuorituskyvyn mittaus nykyisen shaderin laajennuksina.
6. **G4 – hahmot ja animaatiot:** yhteiset hahmopaketit ja CP06d-F animaatio-runtime, ensin CPU-skinnaus ja dynaamiset puskurit; GPU-skinnaus vain mitatun tarpeen perusteella.

## 6. Turvarajat ja hyväksyntä

- Ei uutta WebGL-moottoria, rinnakkaista kameraa tai toista renderöintikelloa.
- Ei reaktorin fysiikka-/laskentakirjoituksia.
- Ei alkuperäisen reaktorin scene-listan tai BVH-poiminnan muuttamista peligeometrialla.
- Ei vanhan Pupupeli-renderöijän poistamista ennen QA:ta.
- Ei tuotantoon vientiä, mergeä, alias-promootiota tai julkisen osoitteen muutosta ilman erillistä hyväksyntää.
- Lähdekooditesti ei ole visuaalinen selain- tai laitetesti. Kaikki raportit merkitsevät nämä erikseen.
