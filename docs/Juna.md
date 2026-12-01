# Juna — Astralin jatkosuunnittelumuistio

Päiväys 1.12.2026. Tila: SUUNNITTELU, lykätty. Käyttäjä pyysi säilyttämään tämän suunnittelupohjan nimellä Juna. Ei toteutuslupaa, ei prioriteettimuutosta, ei uutta rinnakkaista työjonoa. Palataan tähän nykyisen kehityskokonaisuuden jälkeen erillisellä päätöksellä.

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

## Avoimet yhteiset päätökset
Maastojen tarkka sijoittelu; suljettu tai edestakainen rata; läppä- tai pystynostosilta; realistinen vai satumainen veturi; vaunujen mittasuhteet; maailman mitat, ratojen ja veden korkeudet. Keskustelussa esitetty suositus oli suljettu lenkki, kaksiosainen läppäsilta ja puolirealistinen Astral-tyyli. Nämä ovat ehdotuksia, eivät käyttäjän hyväksymiä yksityiskohtia.
