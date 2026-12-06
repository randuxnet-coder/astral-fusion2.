# Astral Character Foundation – Checkpoint 01

Päivitetty: 2026-12-06  
Kehityshaara: `integration/liitutaulu-pupupeli-bridge01`  
Tarkastelun kohde: Liitutaulun ja Pupupelin hahmorakenteet, rig-sidonta, pintageometria, tekstuurit ja integraatiopolku.

## 1. Tarkistuksen rajaus

Tämä on lähdekoodiin perustuva auditointi. Se ei ole selain-, visuaalinen eikä laitetesti. Tarkastetut tiedostot luettiin kehityshaarasta. Tuotantoa, julkaisuhaaraa tai Vercel-julkaisuja ei muutettu.

Tavoite on pitää Liitutaulu ja Pupupeli itsenäisinä projekteina:
- Liitutaulu omistaa muokattavan lähdehahmon ja sen anatomian, rig-rakenteen, geometrian ja materiaalit.
- Pupupeli käyttää yhteensopivuustarkistuksen läpäissyttä hahmopakettia ja omistaa pelikohtaisen liikkeen, ohjauksen ja käyttäytymisen.
- Yhteinen versioitu sopimus välittää mallin. Pelin ei pidä muuntaa lähdemallia omaksi vanhenevaksi palloversioksi.

## 2. Hahmokohtainen nykytila

### Pupu

Löydetyt osat:
- `pupu-skeleton01.js` määrittelee anatomisen XYZ-luurangon, luusegmentit, nivelpisteet, selkärangan, kallon, raajojen ketjut, varpaat, korvien tuet ja hännän.
- `pupu-rig02.js` sisältää nivelten asentotestin ja luusegmenttien poseerauksen. Sen `poseBodyWeighted()` tuottaa lapsi- ja vanhempiluualueiden välisen pehmeän painotetun piste-esiintymän.
- `pupu-body03.js` rakentaa 3D-vartalon erillisistä pallomaisista/ellipsoidimaisista pintakappaleista ja segmenteistä. Osat on merkitty `pupuSkinBone`-tunnisteella.
- `pupu-skin05.js` toteuttaa jäykän osakohtaisen luusidonnan esikatseluna.
- `pupu-skin06.js` toteuttaa pehmeän nivelalueen pisteiden painotetun siirtymän esikatseluna.
- `pupu-texture07.js` laskee UV-koordinaatit ja pintojen UV-metatiedot.
- `pupu-material04.js` lisää erillisiä 3D-turkkisäikeitä, ei varsinaista kuvatekstuuria.

Rajoitteet:
- PUPU-02/05/06 ovat asentojen erillisiä 3D-esikatseluja, eivät vielä yhtenäinen, elävän hahmon GPU-skinning-putki.
- PUPU-03:n ulkopinta koostuu erillisistä tilavuusosista. Se ei ole jatkuva anatominen kolmioverkko.
- PUPU-06:n painotus on pisteiden muokkausta nivel-esikatselussa; sitä ei pidä tulkita valmiiksi yleiseksi kärkipainotusstandardiksi kaikille hahmoille.
- PUPU-07 tuottaa UV-tietoa, mutta kommentit ja toteutus kertovat nykyisen piirturin olevan kärkipisteväripohjainen ilman UV-kuvatekstuurien näytteenottoa.

Tila: **luuranko ja nivelten kokeellinen poseeraus ovat olemassa; jatkuva kolmioverkkopinta ja tuotantokelpoinen yhteinen deformaatio ovat avoinna.**

### Kettu

Löydetyt osat:
- `fox-rig.mjs` sisältää hierarkkisen nelijalkaisen rig-rakenteen, selän, kaulan, pään, raajojen, korvien ja kolmiosaisen hännän liikkeitä.
- `fox-character.mjs` rakentaa hahmon ja muuntaa rig-osat Liitutaulun muokattaviksi osiksi.
- `d16zs-fox-character.js` tallentaa ja palauttaa muokattavia osia paikallisesta hahmokirjastosta.

Rajoitteet:
- Liitutaulun osat tuotetaan ellipsoidien rengasviivoista; lähdekoodissa ei tässä polussa rakenneta yhtenäistä kolmioverkkoista turkkipintaa.
- Kettu käyttää omaa hierarkkista pelirigiä, mutta auditoinnissa ei löytynyt pupun PUPU-01/02:n kaltaista vastaavaa erillistä luuranko- ja niveltestisarjaa.
- Tallennus tarkistaa osat, pisteet, reunat, materiaalit ja tunnisteet, mutta ei yleistä luuranko-/pintaverkkopainotusta.

Tila: **hierarkkinen liikerigi ja muokattavat osat ovat olemassa; yhtenäinen anatominen pintaverkko ja yhteinen niveltestaus avoinna.**

### Käärme

Löydetyt osat:
- `snake-rig.mjs` sisältää kymmenen selkärankasegmentin hierarkian sekä pään, silmät ja kielen. Se tukee determinististä luikertelua ja luolasta esiin tulemisen liikettä.
- `snake-character.mjs` tuottaa Liitutaulun osat rigistä.
- `d17sa-snake-character.js` ylläpitää käärmeen omaa muokattavaa kirjastotietuetta.

Rajoitteet:
- Vartalo on tällä hetkellä peräkkäisten segmenttien sarja, ei yksi jatkuva taipuva kolmioverkko.
- Liitutauluun vietävät segmentit muodostetaan ellipsoidien rengasgeometriasta.
- Auditoinnissa ei löytynyt käärmeelle yleistä pintaverkon painotus-/deformaatioratkaisua eikä pupun kaltaista nivelkohtaisen sidonnan testisarjaa.

Tila: **segmentoitu selkäranka ja luikertelun liike ovat olemassa; jatkuva putkimainen pintaverkko ja nivelten deformaatio avoinna.**

### Lohikäärme

Löydetyt osat:
- `dragon-d01.js` sisältää moniosaisen XYZ-geometrian ja ihon pintatietoja.
- `dragon-joints.js` sisältää nivelhierarkian, osien omistussidokset, nivelkierron sekä aktiivisen muokatun instanssin viennin.
- `dragon-character-export.js` muodostaa kolmioverkon ja tallentaa versionoidun hahmopaketin.
- `dragon-character-package.mjs` validoi osat, nivelhierarkian ja sidokset.
- `dragon-mesh-renderer.mjs` muodostaa WebGL-kolmioverkkopuskurit.

Rajoitteet:
- Lohikäärmeen rig on osiin ja omistussidoksiin perustuva järjestelmä. Se ei vielä ole sama yleinen kärkipainotettu deformaatiorajapinta, jota kaikkien hahmojen tulisi käyttää.
- Pupupelin lento- ja laskeutumisohjaus on edelleen erillinen myöhempi vaihe.

Tila: **kolmioverkkopohjainen lähdemalli ja erillinen WebGL-piirtäjä ovat olemassa kehityshaarassa; yhteinen yleinen deformaatiosopimus ja selainvarmennus avoinna.**

## 3. Integraation konkreettiset aukot

### 3.1 Muokkaussiirto

`d17tc-character-handoff.js` sallii tällä hetkellä vain `rabbit`, `fox` ja `snake`. Lohikäärme puuttuu sallitusta listasta ja API-valinnasta. Lohikäärmeen muokkauskierto ei siis vielä käytä samaa suoraa handoff-polku kuin kolme muuta hahmoa.

### 3.2 Julkaisupaketti

`experiments/PUPU-INTEGRATION01/publish.mjs` kopioi 15 Liitutaulun integraatiomoduulia ja yhdeksän pelin jaettua hahmomoduulia, mutta sen listoilta puuttuvat:
- `games/astral-chase/dragon-character-package.mjs`
- `games/astral-chase/dragon-mesh-renderer.mjs`
- `board-source/board/liitutaulu/dragon-character-export.js`
- `board-source/board/liitutaulu/dragon-joints.js`

Nämä on lisättävä oikeisiin lähde-/julkaisulistoihin ja tarkistettava rakennetuista tiedostopoluista. Pelkkä lähdekoodissa olemassaolo ei todista niiden sisältyvän julkaistuun pakettiin.

### 3.3 Versionhallinta ja atominen käyttöönotto

Nykyiset rabbit/fox/snake-kirjastot käyttävät omia localStorage-avaimia ja omia skeemojaan. Lohikäärmeellä on oma versionoitu pakettirakenne. Yhteinen manifesti, joka sitoo malliversion, geometrian, rig-version, materiaalit, tekstuurit ja sisältötarkisteen yhdeksi hyväksytyksi julkaisuyksiköksi, puuttuu vielä.

Lisäksi paikallinen selaintallennus ei itsessään ole projektien välinen palvelinpuolen yhteinen lähde. Se toimii saman selaimen/originin sisällä, mutta itsenäisten projektien laajempi synkronointi tarvitsee myöhemmin erikseen sovitun siirtokanavan. Tätä ei saa peittää väittämällä localStoragea projektien väliseksi pysyväksi palveluksi.

## 4. Foundation Checkpoint 01 – johtopäätökset

| Osa | Todellinen tila | Seuraava vaatimus |
|---|---|---|
| Pupu | Anatominen luuranko, nivelposeeraus, erilliset pintakappaleet ja UV-metatieto | Muunna pintamalli jatkuvaksi verkoksi ja kytke deformaatio samaan rig-rajapintaan |
| Kettu | Hierarkkinen nelijalkainen rig, ellipsoidipohjaiset osat | Lisää tarkistettava nivelrajapinta ja anatominen kolmioverkko |
| Käärme | 10 segmentin selkärankarig, ellipsoidisegmentit | Rakenna jatkuva taipuva verkko ja sen deformaatio |
| Lohikäärme | Moniosainen kolmioverkko, osanivelet ja WebGL-piirtäjä | Yleistä sidontarajapinta; korjaa handoff ja julkaisuassetit |
| Tekstuurit | Materiaalit ja UV-metatietoa; osa turkkidetaljeista geometrisia säikeitä | Yhteinen UV-/materiaalirenderöinti ja oikea tekstuurinäytteenotto |
| Projektien välinen sopimus | Erillisiä hahmoskeemoja ja tallennusavaimia | Yhteinen versioitu manifesti, validointi, hyväksyntä ja palautus |

## 5. Päätetyt seuraavat työvaiheet

1. **CP02 – integraation korjaus:** lisää lohikäärmeen paketointi- ja renderöintimoduulit julkaisupolkuun, lisää puuttuva vientiskripti/nivelmoduuli Liitutaulun resurssilistaan ja tarkista buildin todelliset polut.
2. **CP03 – turvallinen handoff:** lisää lohikäärme tuettuna hahmona, tuo olemassa oleva tallennettu malli muokkausta varten ja estä oletusmallin ylikirjoitus.
3. **CP04 – yhteinen rig-/mesh-sopimus:** määritä luuranko, nivelhierarkia, vertex weights, bind pose, deformaatio, materiaalit, UV:t ja animaatiosidonnat.
4. **CP05 – pupun vertailumalli:** viimeistele pupun rig ja tee jatkuva anatominen pintaverkko. Testaa liike useissa nivelasennoissa.
5. **CP06 – kettu ja käärme:** siirrä molemmat samaan verkko- ja deformaatiorajapintaan omat anatomiset muodot säilyttäen.
6. **CP07 – lohikäärmeen sovitus:** säilytä nykyinen lohikäärmeen lähdegeometria ja sovita sen rig yleiseen sopimukseen ilman mallin uudelleenrakennusta.
7. **CP08 – yhteinen selain- ja laitetestaus:** tarkista molempien projektien itsenäiset buildit, mallinsiirto, versiointi, palautus, tekstuurit ja animaatiot.

## 6. Hyväksyntärajat

- Tämä checkpoint on lähdekoodiauditointi, ei käyttäjätesti.
- Ei merkitä yhtään hahmoa uuden yhtenäisen kolmioverkkostandardin mukaiseksi ennen visuaalista tarkistusta ja rig-deformaatiotestejä.
- Ei merkitä Liitutaulu–Pupupeli-handoffia valmiiksi ennen todellista edestakaista selaintestiä.
- Ei julkaista eikä muuteta tuotantoa ilman käyttäjän erillistä hyväksyntää.
- Aiemmat checkpointit ja palautuspaketit säilytetään muuttumattomina.
