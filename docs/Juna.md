# Juna — Astralin jatkosuunnittelumuistio

Päiväys 1.12.2026. Tila: SUUNNITTELU, lykätty. Käyttäjä hyväksyi Juna-suunnittelupohjan ja sen laajennuksen yhteiseen tekniseen rakentamiseen sekä reaktorikammion uudelleenrakennukseen. Julkaisun jälkeinen hyväksytty suunnittelusuunta; ei vielä toteutuslupaa, ei uutta rinnakkaista työjonoa. Nykyisen julkaisun ja AI-BRIDGE01:n etusija säilyy.

## Käyttäjän tavoite
Yhdistä kuivamaasto ja haiallas samaan XYZ-ympäristöön. Rakenna niiden yhdistelmään junarata, animoitu höyryveturi, ensimmäiseksi hiilivaunu ja lisäksi kolme matkustajavaunua. Veturissa kuljettaja ja tulipesään hiiliä lapioiva työmies/lämmittäjä. Savupiipusta kevyt savu lohikäärmeen liekkitehosteen periaatetta hyödyntäen. Raiteet ylittävät joen avattavalla nostosillalla. Ei toteutusta tässä vaiheessa.

## Yhteinen ympäristö ja rata
- CANVAS-WORLD02: kaksi itsenäisesti tunnistettua maastoa, paikallinen XYZ ja sijoitusmuunnos yhteiseen avaruuteen. Säilytä paikalliset objektit, pinnat, vesialueet ja reitit. Yksi kamera, renderöinti, valintajärjestelmä ja SCENE-CLOCK. Veden ja kuivamaan rajat sekä siirtymäalue määritellään yhdessä.
- Ehdotettu joki/kanava kuivamaan ja vesialueen välillä; vaihtoehto haiallas upotettuna kuivamaahan. Kiskot, pölkyt, pengerrys, kaarteet ja sillan raideosuus. Reitti sidotaan XYZ-pisteisiin ja maastoihin.
- Ehdotus suljetusta lenkistä jatkuvaan ajoon; vaihtoehto edestakainen A–B-rata. Vaunujen reittisijainti määräytyy etäisyydestä rataa pitkin, ei veturin suorasta siirtovektorista. Kytkennät ja telien/pyörien suunta säilyvät kaarteissa.

## Junan rakenne ja animaatio
- Höyryveturi → hiilivaunu → matkustajavaunut 1–3. Jokainen valittava osakokonaisuus; myös koko juna yhtenä ryhmänä. Kytkentävälit, nopeus, pysähtyminen ja käynnistyminen yhteiseen reitti- ja aikajärjestelmään.
- Veturin runko, pyörät, akselit, sivutangot, savupiippu, ohjaamo, tulipesä ja hiilialue erillisinä natiiveina XYZ-osina. RIG01:n jatkuva kierto, rajatut nivelet ja liuku käytetään tarpeen mukaan. Ei uutta animaatiomoottoria.
- Kuljettaja ohjaamossa, pienet luonnolliset liikkeet. Lämmittäjän silmukka: kauhoo hiiltä, nostaa lapion, työntää hiilet tulipesään, palaa alkuasentoon. Hahmot ja lapio kiinnitetään veturin paikalliseen koordinaatistoon ja liike sovitetaan ohjaamon tilaan.
- Kevyt harmaa savu nousee savupiipun kiinnityspisteestä ja hajaantuu, mahdollisesti kallistuu liikkeessä ja voimistuu hieman lämmityksen aikana. Hyödynnä olemassa olevan lohikäärmetehosteen periaatetta, säilytä liekki erillisenä; rajaa hiukkasmäärä mobiililaitteille.

## Nostosilta
- Auki/kiinni ja siirtymätilat; ehdotus kaksiosainen läppäsilta, vaihtoehtona pystynostosilta tai muu rakenne. Silta avautuu vain junan ja kaikkien vaunujen ollessa poissa sillalta. Juna pysähtyy ennen sillan osuutta, jos se ei ole kiinni ja raide linjassa. Joen vesiliikenne ja sillan ohjaus tarkennetaan myöhemmin.
- Sillan liikkuvat osat käyttävät yhteistä RIG01-moottoria; radan käyttökelpoisuus yhteiseen reitti-/kohtauslogiikkaan.

## Huolto ja hyväksyntä
MAINT-SUB01: veturi, vaunut, pyörä-/akselikokonaisuus, sillan osa ja muut valittavat kokonaisuudet voidaan eristää huoltoon; pysyvät tunnisteet, paikallinen XYZ, kiinnitykset ja reittiviitteet säilyvät. Alkuperäinen geometria suojataan.
Ehdotettu myöhempi etenemisjärjestys: maastojen yhdistely → rata/siltapaikka → junan natiivi geometria ja kytkennät → reittiliike → kuljettaja/lämmittäjä → savu → sillan mekaaninen liike ja turvalogiikka. Testaa maastojen tallennus/palautus, reittien jatkuvuus, vaunujen seuraaminen kaarteissa, sama kello, sillan tilat, lähdegeometrian säilyminen, huolto ja Android-suorituskyky. Turvalogiikka huomioidaan jo ensimmäisessä reittitestissä, vaikka sillan animaatio valmistuisi myöhemmin.

## Yhteinen tekninen rakentaminen: höyryveturi ja 3D-reaktorikammio

Käyttäjän hyväksyntä 01.12.2026. Julkaisun jälkeinen suunnitelma; ei vielä toteutuslupaa, ei erillistä työjonoa. Juna on yhteinen suunnittelupohja CANVAS-WORLD02:n, XYZ-JOINT/RIG01:n, MATERIALin ja REACTORin jatkokehitykselle. Veturin ja kammion työkalut rakennetaan kerran Liitutaulun yleisiksi natiiveiksi työkaluiksi, ei projektikohtaisia rinnakkaisia moottoreita. Nykyinen reaktori säilyy toimivana vertailukohtana uuden kammion hyväksyntään asti.

### Tarkkuusgeometria ja rakennushistoria

- Aito XYZ kaikkialla; 2D on saman geometrian projektio. Yhteiset yksiköt, paikalliset ja maailman koordinaatit, numeerinen mitoitus, kulmat, toleranssit, seinämäpaksuus ja magneettikohdistus. Esikatselu, hyväksy/peruuta ja yhteinen kumoa/toista.
- Ontot pallot, sylinterit, putket ja kuoret; pyörähdyskappaleet, profiilin pursotus, muodon kuljetus XYZ-reittiä pitkin, yhdistäminen/vähennys/leikkaus, läpiviennit, peilaus, kehämäinen ja lineaarinen monistus. Yksi parametritietomalli; mitoita ja muokkaa alkuperäistä muotoa ilman tarpeetonta uudelleenrakentamista. Monistetuille osille yhteisen lähteen päivitys tai yksilöllinen irrotettu muokkaus.
- Jokainen osa ja kokoonpano saa pysyvän tunnisteen, paikallisen XYZ:n, materiaalin, kiinnityspisteet ja tarvittaessa nivelkanavat. Rakennushistoria säilyttää versioidut natiivikomennot, parametrit, lähdeviitteet ja riippuvuudet; aikaisemman vaiheen muokkaus ennakoitavasti ja atomisesti, ristiriidat näkyviin. Historiaa voi tarkastella, toistaa ja hyödyntää opetuksessa sekä AI-BRIDGE01:n kautta. Ei mielivaltaista koodin suorittamista. Käyttäjän projektit, historia, versiot ja resurssit vain paikallisesti; oma tiedostovienti/tuonti.
- Materiaalin ulkonäkö, UV/kuvat ja fysikaaliset ominaisuudet erillään. Yhteinen materiaalikirjasto sekä uudelleenkäytettävät osamallit. Tilavuusleikkaus, peittävyys, räjäytys, luuranko, nivelakselit, magneetit, riippuvuudet ja liikeradat samasta XYZ-datasta, ilman pysyvää geometriamuutosta. Geometrinen törmäys-/ristiriitatarkistus yleisenä työkaluna, ei väitettä fyysisestä lujuus- tai turvallisuusanalyysistä.

### Yhteinen mekaaninen riippuvuusjärjestelmä

- Laajenna RIG01:n nykyistä hierarkiaa ja kierto-/liukukanavia todellisilla määritellyillä nivel- ja kytkentärajoitteilla. Käyttäjä valitsee vetävän osan ja kytketyt osat, kiertosuunnan, välityssuhteen, liikerajat, lukituksen/vapautuksen ja paikallisen kiinnityksen. Muut osat seuraavat yhteisellä SCENE-CLOCK-kellolla, ei erillisiä käsin tahdistettuja animaatioita tai toista moottoria.
- Ensimmäinen hyväksyntämekanismi: veturin mäntä–kiertokanki–vetopyörä, suljettu nivelketju ja säilyvä kangen pituus koko kierroksella. Erota natiivi hierarkia ja suljetun ketjun ratkaisurajoitteet; ristiriitainen tai ratkaisematon kytkentä hylätään turvallisesti eikä muokkaa projektia. Testaa molemmat suunnat, liikerajat, seek/pause/reset, lukitus, nopeus, tallennus/palautus ja huolto. Myöhemmin pyöräparit, sivutangot, akselit, vaunukytkennät ja sillan mekanismit; reaktorissa rullien käyttö- ja huoltomekanismit.
- Kinematiikka ei ole voima-, värähtely- tai lujuuslaskentaa. Välittyminen ja mahdolliset välityssuhteet näytetään vain, kun ne on määritelty ja ratkaisu varmennettu.

### Kaksi rinnakkaista hyväksyntäkohdetta samoilla työkaluilla

1. Höyryveturin natiivi geometria ja mekanismit: ontto kattila, runko, pyörät, akselit, männät, kiertokanget, höyryputkistot, tulipesä ja ohjaamo. Maastot, raiteet, sillan turvalogiikka, vaunut, hahmot ja savu säilyvät edellä kuvatussa suunnitelmassa.
2. REACTORin ensimmäinen itsenäinen rullamoduuli: käyttäjän rakennettavissa Liitutaulun natiivikomennoilla, kiinnitys ja liike, osien monistus, eristys sisäkkäiseen huoltoon ja turvallinen palautus. Sen jälkeen nykyisten pallokammion ja sylinterimäisen rullakammion kokonainen uudelleenrakennus kerroksineen, blanket, seinämät, lämmönlevitys, jäähdytyskanavat, käyttäjän määrittämät käämit ja tukirakenteet. Aiempi toruksen jäädytyspäätös säilyy. Ei tokamak-oletuksia tai uutta fyysistä mitoitusta tässä suunnitelmassa.
3. Rakennettu kammio liitetään hallitusti nykyiseen reaktorilaskentaan, ei korvaavaa laskinta. Fysikaaliset tiedot ja komponentti-/virtausliitännät sidotaan varmennettuihin tunnisteisiin. Säilytä IFE-malli, yksi laskin, toimiva nykyinen 3D-reaktori vertailuna, online/offline yhteinen lähde ja itsenäinen offline-versio (yksi HTML, aiempi alle 2 Mt tavoite Androidille). Mahdollinen 3DFOC säilyy myöhempänä erillisenä tutkimusnäkymänä; ei keksittyjä kenttä- tai lämpötuloksia.
4. Näkymät-valikon yhteinen myöhempi laajennus: mekaniikka ja voimansiirtoketju, lämpö, virtaus, materiaalit sekä tarkastus. Merkitse selvästi havainnollistava savu/höyry/nesteanimaatio verrattuna varmennetun laskentamallin suureisiin. Ei uutta fysikaalista laskentaa pelkästä kuvasta.

### Hyväksytty julkaisun jälkeinen järjestys

RELEASE-USER01 ja sen fyysinen hyväksyntä säilyvät ensin → AI-BRIDGE01 → MATERIAL/TEXTURE-SLOT, CANVAS-SIZE/CANVAS-WORLD ja WORLD-BACKDROP aiemmassa järjestyksessä → yhteiset tarkkuus-/parametriset rakentamistyökalut ja rakennushistoria → RIG01:n mekaaniset kytkennät ja mäntä–kiertokanki–pyörä-testi → veturin ja reaktorin rullamoduulin osakokeet → Juna-testimaailma ja täydellinen kammion uudelleenrakennus → nykyiseen reaktorilaskentaan kytkentä ja yhteiset toiminnalliset näkymät. Maastojen ja ratapaikan valmistelu voi sisältyä niiden omaan hyväksyttyyn vaiheeseen; ei rinnakkaista toteutusjonoa. Tarkat työkalusopimukset, käyttöliittymät, mittasuhteet ja hyväksyntärajojen arvot määritellään ennen kunkin vaiheen toteutusta.

Jokaisessa vaiheessa yksilöity palautuspiste, yksikkö- ja integraatiotesti, todellinen muokattava natiivi XYZ-rakenne, paikallinen projektin tallennus/vienti/tuonti, rakennushistorian palautettavuus, kohdistus- ja huoltoregressiot, 2D/3D pää-/apuikkuna sekä Androidin resurssirajat. Nykyistä julkaisua ei laajenneta näillä tavoitteilla eikä nykyistä reaktoria korvata ilman erillistä hyväksyntää.

## Avoimet yhteiset päätökset
Maastojen tarkka sijoittelu; suljettu tai edestakainen rata; läppä- tai pystynostosilta; realistinen vai satumainen veturi; vaunujen mittasuhteet; maailman mitat, ratojen ja veden korkeudet. Keskustelussa esitetty suositus oli suljettu lenkki, kaksiosainen läppäsilta ja puolirealistinen Astral-tyyli. Nämä ovat ehdotuksia, eivät käyttäjän hyväksymiä yksityiskohtia.
