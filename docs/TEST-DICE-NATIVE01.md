# TEST-DICE-NATIVE01 — Astralin omilla työkaluilla tehtävä hyväksyntätesti

Käyttäjän hyväksymä vaatimus 30.11.2026. Koskee noppatestiä ja jatkossa vastaavia Astralin toiminnallisia käyttötestejä.

## Kaksi erillistä mallia
- Nykyinen TEST-DICE01 / diceFixture säilytetään muuttamattomana vertailu- ja regressiomallina. Sen ohjelmallisesti tuotettu geometria ja valmiiksi kootut animaatiotiedot eivät todista työkalujen luontiketjun toimivuutta.
- Varsinainen animaatio- ja hyväksyntätestin noppa rakennetaan tyhjästä nimetyssä, erillisessä Astral-projektissa Astralin omilla käyttäjälle näkyvillä työkaluilla. Automaattinen selaintesti saa käyttää samoja painikkeita, kosketuksia ja eleitä kuin käyttäjä. Ei suoraa valmiin geometrian, projektipaketin, localStorage-tietojen, reittien tai avainruutujen injektointia testin läpäisemiseksi.
- Jos tarvittava työkalu puuttuu tai ei toimi, kirjaa havainto, korjaa kyseinen työkalu ja testaa uudelleen. Älä korvaa sitä testikohtaisella oikotiellä.

## Hyväksyntäketju
1. Luo tyhjä nimetty projekti. Rakenna kuutio ja 21 silmäpistettä Astralin omilla geometriatyökaluilla. Merkitse yksi kulma kolmelta viereiseltä sivulta. Käytä pintatyökaluja ja ryhmittelyä.
2. Tarkista sama XYZ-geometria kuudesta kohtisuorasta suunnasta sekä 3D:ssä. Käytä pää- ja apuikkunaa, valitse A ja B ristiin, vaihda näkymiä ja varmista että muokkaus näkyy molemmissa. Säilytä yksi geometria ja renderöintimoottori.
3. Rakenna liikerata, kierrot X/Y/Z, yhdistetty kierto ja skaalaus Astralin omilla reitti- ja animaatiotyökaluilla; yhteinen 30 s aikajana, toisto/tauko/pysäytys ja haku. Ei valmiin animaatiodatan injektiota.
4. Tallenna, sulje, avaa uudelleen ja varmista geometria, ryhmä, reitti ja animaatio. Vertaa vertailunoppaan tuloksiin. Testaa pysty- ja vaakasuunnassa sekä lopuksi fyysisellä Samsung Galaxy A16:lla.
5. Valot, varjot ja heijastukset eivät kuulu tähän julkaisuun. Säilytä nykyinen shakkimaasto. Tuotantoa ei muuteta ilman erillistä lupaa.

## Jatkuvuuspiste
- Lähtöcommit cc5ed5c58cf5ab62eadade064537dc09126c57f6, haara fix/actor05c-camera-frame.
- Testiajo 472: https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46321924212
- MINI-VIEW01 F/G PASS: yhteinen native canvas, kuusi näkymää, näkymien vaihto, A apuikkunasta, B pääikkunasta, suljettu ikkuna ei renderöi.
- Koko ajon hyväksyntä vielä FAIL: seuraava vapaan kameran testi, tests/actor-ui-camera01.py:1346, eye=None aiheutti TypeErrorin. Ei fyysistä puhelinhyväksyntää eikä tuotantojulkaisua.
- Jatka olemassa olevaa apuikkuna-/kamerakorjausta loppuun, sen jälkeen yllä kuvattu aito luonti- ja animaatiotesti. Pidä vertailumalli erillään; älä merkitse sen läpäisyä aidon luontiketjun hyväksynnäksi.

## Projektimuisti 30.11.2026 — SURFACE-CLOSED01 / TEST-DICE-NATIVE01d
- Hyväksytty lähtötaso: vapaa kamera ja apuikkuna, ajo 476; 12 oikeilla käyttöliittymän kosketuksilla piirrettyä kuution särmää, ajo 480; 21 silmäpisteen ääriviivaa kuudella XYZ-tasolla ja tallennus, ajo 482. Vertailunoppa ennallaan.
- Toteutettu kehityshaarassa, commit ef92f074c36fe44dfb9301a236a0eda3eab40425: yleiskäyttöinen "Täytä suljetut kuperat ääriviivat" / "Fill closed convex outlines" nykyisessä 3D-työkaluvalikossa. Käyttää olemassa olevaa AstralSkin.fit-pintamoottoria, ei toista geometria- tai renderöintimoottoria. Säilyttää alkuperäiset XYZ-pisteet ja värit; tekee yhden kumottavan muutoksen ja tallentaa sen normaalisti. Ei noppakohtaista luontioikotietä.
- Nykyinen rajaus: suljettu, kupera ja samassa tasossa oleva vapaapiirtoääriviiva. Avoin, kovera, kelvoton tai jo täytetty ääriviiva jätetään ennalleen; ei keinotekoista täyttöä kuperalla peitteellä. Tällä hetkellä komento käsittelee kaikki kelvolliset ääriviivat samassa työssä, ei vielä yksittäisen kohteen tai ryhmän valintaa. Käyttöliittymä on testipilotissa.
- Ajo 483: https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46326499858 — tämän kirjauksen hetkellä lähdetarkistukset läpäisty, integraatiotesti kesken. Uusi testi: kuusi täytettyä kuution sivua, 21 täytettyä silmäpistettä, kolme saman kulman merkintää, värit, kumoa/toista ja tallennus. Ei merkitä hyväksytyksi ennen lokivahvistusta.
- Jatkokehitysehdotukset (ei vielä toteutettu eikä erikseen hyväksytty): täyttö valitulle kohteelle/ryhmälle; erillisistä särmistä muodostuvien suljettujen rajojen tunnistus ja yhdistäminen; koverat tasopinnat sekä reiät; selkeä esikatselu ja hylkäyksen syy; pintojen säilyminen siirrossa, kierrossa, skaalauksessa ja animaatiossa; 2D/3D- ja apuikkunamuokkauksen, tallennuksen ja uudelleenavaamisen sekä puhelimen regressiotestit. Älä tee uutta rinnakkaista pintatyökalua, vaan laajenna samaa toimintoa ja pintamoottoria.
- Noppatestin ensisijainen seuraava vaihe: viimeistele nykyinen pintatesti, sitten ryhmittely, magneettipisteet ja animaation luonti Astralin omilla työkaluilla. Laajempi pintatyökalun kehitys pidetään omana työjonon kokonaisuutena, ei esteenä hyväksytylle rajatulle noppatestille. Valot, varjot ja heijastukset eivät kuulu tähän julkaisuun. Ei tuotantopäivitystä eikä fyysistä puhelinhyväksyntää.

## Hyväksytty pintatestin tarkistuspiste — 30.11.2026
- Ajo 486: https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46326715404 — source-checks ja integration-build SUCCESS. Historiallinen T3-regressio ohitettu ajon tason mukaisesti.
- Lokissa TEST-DICE-NATIVE01d PASS: kuusi sivupintaa, 21 täytettyä silmäpistettä, kolme kulmamerkintää, värit, kumoa/toista ja tallennus. MINI-VIEW01 F/G PASS ja STAB-TEST01 PASS skin.
- Kehityslähtökohta 8bca318ff53bcd06d892f24b895fd9b3183a84a1. Seuraava testi e: sama 42-osainen noppa ryhmitellään N3-käyttöliittymässä; geometrinen kiertokeskus, Z 90°, skaala 150 %, esikatselu/peruuta, kumoa/toista ja pinnat sekä tallennus. Testin tulos vielä avoin.
- Tarkista myöhemmin, että animaatiomoottorin kiertokeskus noudattaa käyttäjän valitsemaa/geometrista keskusta. Nykyisessä vertailumallissa on erikoiskäsittely, eikä se osoita yleisen ryhmän toimivuutta. Älä lisää noppakohtaista oikotietä.

## Ryhmätestin hyväksyntä ja animaation keskipiste — 30.11.2026
- Ajo 490 https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46327905764: TEST-DICE-NATIVE01e PASS 42 osaa, geometrinen keskipiste, 90° Z-kierto, 150 % skaalaus, pinnat, esikatselu/peruuta, kumoa/toista, tallennus. T2 onnistui, historiallinen T3 ei ajettu.
- Hyväksytty lähtöcommit e74a2d48cd638cb63c2b20c3f3e2d39180f752e1. N3-GROUP01 säilyttää ryhmävalikon kohderyhmän seuraavaa osaa valittaessa.
- N3-PIVOT01: uusien käyttäjän luomien N3-ryhmien tunniste n3-xyz- merkitsee geometrista äärirajakeskusta myös animaatiossa; vanhat ryhmät ja hahmot säilyttävät aiemman animaatiokeskuksen. Muutos koskee oletuskeskipistettä, ei vielä käyttäjän omia animaatiopivotteja. Testi käyttää olemassa olevia hahmo- ja sijoittelupainikkeita, ei injektoi animaatioraitaa. Tulos avoin. Seuraavaksi reitit ja avainruudut käyttäjän työkalujen kautta. Ei tuotantopäivitystä.

## N3-PIVOT01 hyväksyntä ja noppatestin jälkeinen kehityskatselmus — 30.11.2026
- Ajo 492: https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46328622860 — N3-PIVOT01 PASS; TEST-DICE-NATIVE01a/c/d/e PASS, MINI-VIEW01 F/G PASS ja STAB-TEST01 PASS. T2 onnistui. Vanhojen hahmojen keskipistesemantiikka säilytetty.
- Käyttäjän vaatimus: noppatesti on myös liitutaulun aidon yleiskäyttöisyyden kehityskartoitus. Kun yhtenäinen noppaprojekti on avattavissa fyysisellä puhelimella, esitä käyttäjälle koottu, priorisoitu kehitysehdotus koko luonti- ja animaatioketjun havainnoista ennen laajempien muutosten toteutusta. Erota varmennetut virheet, korjatut puutteet, avoimet rajoitukset ja uudet ehdotukset. Arvioi käyttäjän työvaiheiden sujuvuus, täsmällisyys, valinta ja ryhmittely, 2D/3D-apuikkuna ja magneetit, pinnat, siirto/kierto/skaalaus, reitti, avainruudut, tallennus/palautus sekä puhelimen käytettävyys. Säilytä prioriteettina valmis yhtenäinen noppatesti ja fyysinen puhelinhyväksyntä; ei laajenneta kesken testin muihin ominaisuuksiin ilman tarvetta. Ei noppakohtaisia oikoteitä.
- Seuraava vaihe f: aito kolmen pisteen XYZ-reitin luonti kosketuksilla ja Z-syvyystoiminnolla, ryhmän reitille kytkeminen, suunnan säilytys, aikajanan haku ja tallennus. Tämä on rajattu reittitesti, ei koko 30 sekunnin animaatiotestin hyväksyntä. Tulos vielä avoin.

## Reittitestin hyväksyntä ja avainruudut — 30.11.2026
- Ajot 495 ja 496 onnistuneet. Ajo 496 https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46330071201: TEST-DICE-NATIVE01f PASS kolme XYZ-reittipistettä kosketuksilla, eri syvyydet, reitin seuranta, suunnan säilytys, aikajanan haku ja tallennus; aiemmat vaiheet ja apuikkuna PASS. T3 ei ajettu.
- POSEKEY-UI01: nykyinen animaation aikajanapaneeli saa uusille käyttäjän luomille ryhmille näkyvät kierto- ja mittakaava-avainruudut, kun reitti on kytketty ja suunta säilytetään. Ensimmäinen avainruutu 0 s, enintään 32, X/Y/Z ±180°, koko 25–300 %, sama olemassa oleva interpolaatio; avainruutuja voi valita, korvata ja poistaa. Ei vielä itsenäistä reititöntä poseerausta, erillistä animaation kumoa-toimintoa tai omia kiertokeskuksia. Vertailumallia ei muuteta.
- Vaihe g: 30 s yhteinen aikajana ja 13 avainruutua käyttöliittymän kautta, kierrot ja skaalaus, väliarvot, toisto/tauko/pysäytys ja tallennus. Tulos avoin. Seuraava portti on uudelleenavaus, puhelimen esikatselujulkaisu ja kehityskatselmus. Ei tuotantopäivitystä.

## Kahden nopan hyväksyntäketju — 30.11.2026
- Ajo 498 https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46331109905: TEST-DICE-NATIVE01g PASS 30 s, 13 käyttöliittymällä luotua avainruutua, XYZ-/yhdistelmäkierrot, skaalaus, haku/toisto/tauko/pysäytys ja tallennus. T2 onnistui, T3 ei ajettu.
- Käyttäjä hyväksyi molempien noppien yhteisen kolmannen testiprojektin. Testinoppa (42 osaa) ja alkuperäinen vertailunoppa (25 osaa) säilyvät erillisinä. Yhteinen 67-osainen QA-projekti muodostetaan näiden todellisista tallennetuista projektipaketeista, ei generoida testinoppaa uudestaan. Kopioiden ryhmät ja reitit säilyvät eri tunnisteilla, vertailunopan reittikopio siirretään Z-suunnassa ja sen kesto on 9 s, testinopalla 12 s. Molemmat käyttävät yhteistä 30 s kelloa. Projektien koostaminen on tässä vaiheessa testivalmistelua, ei vielä yleinen yhdistämistyökalu. Yhteisen projektin shakkimaasto/kamerakehystys sekä valinta- ja magneettitestit jäävät erikseen varmistettaviksi.
- TEST-DICE-NATIVE01h: oikean tallennetun projektin avaus näkyvästä kirjastosta, JSON-vienti ja pysty/vaaka-animaatio. DICE-DUAL01: erillinen yhdistetty projekti, tuonti ja avaus käyttöliittymän kautta, molemmat ryhmät ja riippumattomat radat. CI julkaisee JSON-tiedostot artefaktina vasta onnistuneen ajon jälkeen. Tulos avoin. Ei tuotantopäivitystä eikä fyysistä puhelinhyväksyntää.
- Vapaapiirtoreitin kehitystehtävä #7 https://github.com/randuxnet-coder/astral-fusion2./issues/7. Katselmus vasta yhtenäisen puhelintestin yhteydessä.

## PROJECT-LIST01 — tallennuksen testaus 30.11.2026
- Ajot 499 ja 502 epäonnistuivat tallennetun 30 s projektin hakemisessa. Aiemmat geometria- ja animaatiovaiheet läpäisivät. Aiempi async wait_for_function ei varmistanut ratkaistua kirjastokyselyä, ja erilliset välitallenteet täyttävät kahdeksan projektin testikirjaston rajan. Korjaus: odota oikeasti ratkaistua listaa, tarkista tallennettu paketti ja poista käyttöliittymällä vain eristetyn testiselaimen omat tilapäiset välitallenteet. Varsinaiset projektit, työluonnos, palautuspisteet ja projektikirjaston kapasiteettiraja ennallaan. Uudelleenavaus ja kahden nopan hyväksyntä vielä avoinna.
- CI-PREBUILT01 kirjattu GitHub-tehtäväksi #8 https://github.com/randuxnet-coder/astral-fusion2./issues/8; ei toteuteta ennen noppatestin valmistumista.

## DICE-DUAL02 — yhteisen puhelintestin maasto ja apuikkuna
- Ajo 505 https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46335154988 hyväksytty: PROJECT-LIST01, TEST-DICE-NATIVE01h ja DICE-DUAL01. Kaksi todellisista tallennuksista koottua ryhmää 67 osaa; yhteinen 30 s aikajana; erilliset radat 9 ja 12 s. Testit pysty- ja vaakasuunnassa. JSON-artefakti 15339618030 sisältää erillisen 42-osaisen ja yhteisen 67-osaisen projektin. Ei T3- eikä puhelinhyväksyntää.
- DICE-DUAL02: vain eristetyssä pilotissa URL-parametri diceBoard=1 avaa laajemman mattapintaisen 8×8 XYZ-shakkimaaston (0,9 yksikköä/ruutu, Z-keskipiste -1,8). Vanha 0,6 ruudun vertailunopan maasto ennallaan. Uusi koko kattaa molempien reittien pisteet. A/B-apuikkunassa poimitaan kummastakin ryhmästä todellinen piste; projektioiden vaihto, sama kangas ja muuttumaton geometria. Testi avoin. Ei valoja, heijastuksia tai törmäysfysiikkaa. Puhelinjulkaisu edellyttää vielä tämän ajon tulosta ja preview-tarkistusta.

## RABBIT-MINI02 — puhelintestin havainto 30.11.2026
- Ajo 509 hyväksyi DICE-DUAL02:n, mutta puhelimella pupun keskiosan kosketus avasi Omistajan avain -ikkunan. Edellinen testaus salli virheellisesti vanhan nenäpainikkeen päällekkäisyyden ja valitsi vain vapaan reuna-alueen. Hyväksytty suunnitelma: omistajan avain observatoriossa; pupu avaa/sulkee apuikkunan. Korjaus rajattu uuden yhtenäisen editorin pilottiin: vanha nenän hit-alue piilotetaan ensimmäisestä piirrosta ja poistetaan käytöstä, koko pupun kosketusalue kuuluu apuikkunalle. Observatorion avain, vanhat reitit ja tuotanto ennallaan. Uusi testi vaatii myös entisen nenän keskeltä todellisen kosketuksen ja ettei avainikkuna avaudu, kolmessa mobiilikoossa. Uusi CI ja fyysinen varmennus avoinna.

## CAMERA-SET01 — puhelintestin jatko 30.11.2026
- Käyttäjä vahvisti ulkoisella selaimella apuikkunan siirron ja koon muuttamisen. Sisäisessä esikatselussa ongelma jäi avoimeksi. Kameran tahmeus animaation aikana on eri suorituskykytehtävä; sitä ei väitetä korjatuksi herkkyyksillä.
- Käyttäjän hyväksyntä: oletus vapaa kamera, horisontti lukittu; vaihtoehtona kohteen ympärillä kierto ja erilliset toiminnot. Kameravalikossa herkkyysasetukset, lukituksen poisto ja vapaan yhdistelmäeleen valinta. Kahden sormen ele lukitaan päätoimintoon, tahaton kallistus estetään; sama luokittelu apuikkunassa, itsenäiset kameran asennot. Asetukset säilyvät pilotin selaintallennuksessa sen elinkaaren mukaisesti. Ei uusia renderöijiä. Ensimmäinen CI-korjaus, puhelinvarmennus ja suorituskykymittaus vielä avoinna.
- Noppien syy: Noppa · XYZ avaa 25-osaisen vertailutestin, yhteisprojekti on 67-osainen hyväksytty JSON. Tarvitaan erillinen käynnistys alkuperäisestä oikealla käyttöliittymällä luodusta tallenteesta; vertailupresetti säilytetään.

## DICE-DUAL-PRESET01 — 30.11.2026
- CAMERA-SET01 ajo 514 hyväksytty (https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46387886624), myös DICE-DUAL02 PASS. Puhelinvarmennus ja suorituskykymittaus avoinna.
- Hyväksytty 67-osainen JSON ajo 509, artefakti 15339854860 (puhelimeen toimitettu tiedosto), tallennettu sellaisenaan dice-dual-approved.json. Uusi eristetty dice-dual-esiasetus palauttaa tämän natiivin paketin, ei generoi geometriaa. Vanha dice-esiasetus säilytetään. Käynnistyspainike säilyy erillisenä, alatunniste pysyy näkyvillä. Testataan todellinen käynnistys ja paluu muuttumattomaan pääprojektiin. CI ja puhelintesti avoinna.

## DICE-DUAL-PRESET01c
- Ajo 518 https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46392790358: DICE-DUAL01 ja DICE-DUAL02 PASS; uusi esiasetuksen käynnistystesti aikakatkaisu. Lähdekoodivirhe: AstralAnimator.scene() ei palauta routes-kenttää; D07a omistaa reitit. Korjattu valmiustarkistus käyttämään AstralRoutesD07a.list/get ja varmistamaan kahden reitin omistajat, kytkentä ja pisteet. Testiin lisätty virheen tiladiagnostiikka. Käynnistys vielä varmennettava. UI04 jatkosuunnitelma docs/BUG-CAM01-UI04-handoff.md.

## CAMERA-PERF01 — 30.11.2026
- Ajo 520 https://github.com/randuxnet-coder/astral-fusion2./actions/runs/46397009101: DICE-DUAL-PRESET01 PASS, CAMERA-SET01 PASS, STAB-TEST01 PASS. T3 ohitettu. Kahden nopan esiasetus hyväksytty automaattitestissä.
- Mittaa hyväksytyssä 67-osaisessa esiasetuksessa todelliset kosketukset neljällä toisto/apuikkuna-yhdistelmällä. Rajattu opt-in CPU-profilointi: geometrian rakentamisen kesto, draw-komentojen CPU-kesto, piirtojen välit, kameran päivityksestä piirron CPU-loppuun kuluva aika. Mittaus ei väitä GPU:n valmistumista, todellista FPS:ää tai fyysisen laitteen touch-to-photon-viivettä. Vertailu vain saman ajon olosuhteissa. Pienennetty apuikkunan tarpeettomia DOM-kirjoituksia säilyttäen kuvakulma, magneetit, yhteinen geometria. Muut optimoinnit vasta tulosten pohjalta. Puhelimen tahmeus ei ole vielä todettu korjatuksi.
