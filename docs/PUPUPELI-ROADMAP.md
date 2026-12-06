# Pupupeli ja Astralin yhteinen 3D-hahmo- ja oliogalleria – tiekartta

Päivitetty: 2026-12-06 (Liitutaulu–Pupupeli-yhteistavoite)  
Kehityshaara: `integration/liitutaulu-pupupeli-bridge01`  
Tila: **CP05j Pupun muokattu yhteinen mesh on kytketty kehitysversion Pupupeli-renderöintiin. CP06d-F: yhteinen animaation näytteistys- ja CPU-deformaatioruntime on liitetty Pupupelin pääajoon. Ketun WebGL-kolmioverkon piirtäjä, hyväksytty galleriarekisteröinti, saumaton anatominen pinta ja visuaalinen selain-/laite-QA ovat avoinna.**

Tämä tiekartta määrittää Pupupelin yhteisen hahmo-ohjauksen seuraavat kehitysvaiheet. Tuotantoa, tuotantolinkkiä tai julkaisuhaaraa ei muuteta tämän suunnitelmapäivityksen perusteella.

## 1. Yhteinen tavoite: itsenäiset projektit, yksi ajantasainen hahmolähde

Liitutaulun erillinen kehityslinja on tässä vaiheessa tauolla. Hahmojen luuranko-, nivel-, geometria-, iho- ja tekstuurityötä jatketaan tässä tiekartassa yhteisenä Liitutaulu–Pupupeli-integraatiokokonaisuutena. Tämä ei yhdistä projekteja yhdeksi sovellukseksi eikä poista niiden itsenäisyyttä.

### Projektien vastuunjako

- **Liitutaulu on hahmojen luonti- ja muokkausympäristö.** Se omistaa hahmon lähdegeometrian, anatomian, luurangon, nivelet, pintaverkon, UV-kartat, materiaalit, tekstuurit sekä mallin muokkauksen ja viennin.
- **Pupupeli on itsenäinen peliprojekti.** Se omistaa pelimaailman, fysiikan, ohjauksen, reitityksen, pelitilan, hahmojen käyttäytymisen ja pelikohtaisen animaatioiden käytön. Se ei saa ylläpitää omia käsin päivitettyjä kopioita hahmojen lähdemalleista.
- **Yhteinen, versioitu hahmosopimus ja kirjasto** määrittävät, miten projektit vaihtavat hahmomalleja, rig-tietoja, materiaaleja, tekstuureja, animaatiosidontoja ja kykykuvauksia. Integraatio on rajapinta projektien välillä, ei niiden välinen kova lähdekoodiriippuvuus.

Kummankin projektin pitää voida rakentua, testautua ja kehittyä itsenäisesti. Liitutaulun muutos ei saa rikkoa Pupupelin rakennusta, eikä Pupupelin pelilogiikan muutos saa muuttaa Liitutaulun lähdemallia. Yhteensopivuus tarkistetaan rajapinnan ja sopimustestien kautta.

### Ajantasaisuus, versiot ja hyväksyntä

- Hahmomallilla on pysyvä tunniste, lähdeversio, sopimusversio ja sisältötarkiste. Geometria, rig, materiaalit ja tekstuuriviitteet kuuluvat samaan versioituun julkaistavaan kokonaisuuteen.
- Projektit käyttävät uusinta **yhteensopivuustarkistuksen läpäissyttä** hahmoversiota. Pelkkä uusin tallennus tai keskeneräinen muokkaus ei automaattisesti korvaa käytössä olevaa hyväksyttyä versiota.
- Uusi versio validoidaan ennen käyttöönottoa: skeema, osatunnisteet, verkkoindeksit, pintojen eheys, luuranko/nivelet, painotukset, materiaalit, tekstuuriviitteet, kykykuvaus ja resurssien saatavuus.
- Käyttöönotto on atominen: peli vaihtaa koko hahmopaketin yhteen versioon, ei sekoita uuden geometrian ja vanhan rig-/materiaalitiedon osia.
- Säilytetään viimeisin hyväksytty versio sekä palautuspiste. Jos uusi versio ei läpäise tarkistuksia tai aiheuttaa regressioita, palataan viimeiseen hyväksyttyyn versioon.
- Kehityshaara, esikatselu ja tuotanto ovat erillisiä hyväksyntäympäristöjä. Tuotantoa ei päivitetä automaattisesti uuden hahmomallin tallennuksesta tai CI:n läpäisystä.

### Yhteisen hahmomallin tekninen sisältö

Yhteisen sopimuksen tulee tukea vähintään anatomista 3D-geometriaa ja kolmioverkkoja, pintojen normaalitietoja, UV-koordinaatteja, materiaaleja ja tekstuureja, luurankoa ja nivelhierarkiaa, kärkipainotuksia, animaatiosidontoja sekä hahmon kykykuvausta. LOD-/tarkkuustasot voivat olla johdettuja esityksiä; yksityiskohtainen lähdemalli säilyy Liitutaulun omistamana.

Lohikäärmeen nykyinen kolmioverkko toimii vertailu- ja säilytettävänä lähdemallina. Pupu, Kettu ja Käärme uudistetaan samaan pintaverkkostandardiin omien anatomisten muotojensa mukaisesti. Pallomaisiin ellipsoideihin perustuva peliesitys ei ole uuden hahmojärjestelmän hyväksyttävä lopputulos.

### Yhdistetty työjärjestys

1. Auditoi kaikkien nykyisten hahmojen luurangot, nivelet, nivelketjut, liikerajat ja nykyiset animaatiosidonnat. Älä oleta, että hahmon rig on valmis ilman tarkistusta.
2. Korjaa lohikäärmeen julkaisupolku ja turvallinen muokkaussiirto, jotta sama tallennettu malli kulkee Liitutaulun ja Pupupelin välillä ilman oletusmallilla ylikirjoitusta.
3. Määrittele ja testaa yhteinen, versioitu hahmosopimus sekä luurangon ja pintaverkon painotus-/deformaatiorajapinta.
4. Viimeistele tarvittavat luurangot ja nivelet ennen kuin niiden päälle rakennetaan uudet pintaverkot.
5. Tee Pupusta ensimmäinen kokonainen uuden standardin mukainen vertailuhahmo; siirrä sen jälkeen Kettu ja Käärme samaan järjestelmään.
6. Sovita Lohikäärme yhteiseen sopimukseen säilyttäen sen alkuperäinen geometria, siivet, häntä ja osarakenteet. Älä rakenna sitä uudelleen.
7. Testaa kummankin projektin itsenäiset rakennukset ja niiden välinen mallin vienti, tuonti, muokkaus, versionvaihto ja palautus.
8. Vasta hyväksytyn mallinsiirron ja visuaalisen tarkistuksen jälkeen jatka lohikäärmeen lento-/laskeutumisohjausta ja muiden hahmojen animaatioiden yhteiskäyttöä.

Tämä yhteinen työjärjestys ohittaa tämän dokumentin myöhemmissä kohdissa olevat aiemmat vaihejärjestykset siltä osin kuin ne ovat ristiriidassa sen kanssa. Vanhoja toteutusmerkintöjä ei poisteta: ne ovat kehityshistoriaa, eivät todiste siitä, että uudet integraatiovaiheet olisivat valmiit.

## 1.1 Foundation Checkpoint 01 – lähdekoodiauditoinnin tulos (2026-12-06)

Auditoinnin yksityiskohtainen raportti: [ASTRAL-CHARACTER-FOUNDATION-CP01.md](./ASTRAL-CHARACTER-FOUNDATION-CP01.md).

- **Pupu:** anatominen XYZ-luuranko ja nivelposeeraus löytyvät (PUPU-01/02). PUPU-03:n vartalo koostuu kuitenkin erillisistä pallomaisista/ellipsoidimaisista pintakappaleista. PUPU-05 tarjoaa jäykän osasidonnan esikatselun ja PUPU-06 pehmeän nivelalueen pistepainotuksen esikatselun; kumpikaan ei vielä ole yleinen reaaliaikainen GPU-skinning-putki.
- **Kettu:** hierarkkinen nelijalkainen rig, liike, korvat, raajat ja häntä ovat olemassa. Liitutaulun geometria muodostetaan ellipsoidien rengasviivoista; jatkuva anatominen kolmioverkko ja yleinen painotettu deformaatio puuttuvat.
- **Käärme:** kymmenen selkärankasegmentin rig ja luikertelun liike ovat olemassa. Geometria on edelleen erillisten segmenttien sarja, ei jatkuva taipuva pintaverkko.
- **Lohikäärme:** moniosainen kolmioverkkolähdemalli, nivelhierarkia, osien sidokset, vientipaketti ja WebGL-piirtäjä löytyvät kehityshaarasta. Sen sidonta ei vielä ole kaikkien hahmojen yhteinen kärkipainotettu deformaatiorajapinta.
- **Tekstuurit:** pupun UV-koordinaattien metatietoa tuotetaan, mutta nykyinen piirturi on dokumentoitu kärkipisteväripohjaiseksi ilman UV-kuvatekstuurien näytteenottoa. Turkkisäikeet ovat erillistä geometriaa.
- **Handoff:** `d17tc-character-handoff.js` sallii vain pupun, ketun ja käärmeen; lohikäärme puuttuu.
- **Julkaisupolku:** `experiments/PUPU-INTEGRATION01/publish.mjs` ei kopioi lohikäärmeen paketti- ja mesh-renderöintimoduuleja eikä Liitutaulun vienti-/nivelmoduuleja. Build-polku on korjattava ja tarkistettava rakennetuista tiedostoista.
- **Versiointi:** hahmoilla on erillisiä skeemoja ja paikallisia tallennusavaimia. Yhteinen hyväksytyn version manifesti, joka sitoo geometrian, rigin, materiaalit ja tekstuurit atomiseksi paketiksi, puuttuu.

Auditointi perustuu kehityshaaran lähdekoodiin. Se ei ole selain- tai laitetesti eikä vahvista näkyvää lopputulosta.

### Seuraava toteutusjärjestys auditoinnin perusteella

1. **CP02:** korjaa lohikäärmeen julkaisuassetit ja Liitutaulun resurssipolku; lisää rakennettujen moduulien polku- ja latauskelpoisuustarkistukset.
2. **CP03:** lisää lohikäärmeen turvallinen muokkaussiirto; tuo olemassa oleva tallennettu malli ja estä oletusmallilla ylikirjoitus.
3. **CP04:** määrittele yhteinen rig-/mesh-sopimus, bind pose, vertex weights, deformaatio, UV-/materiaalitiedot ja animaatiosidonnat.
4. **CP05:** viimeistele pupun luuranko ja tee ensimmäinen jatkuva anatominen kolmioverkkopinta.
5. **CP06:** siirrä kettu ja käärme samaan pintaverkko- ja deformaatiorajapintaan.
6. **CP07:** sovita lohikäärmeen nykyinen lähdemalli yhteiseen sopimukseen ilman geometrian uudelleenrakennusta.
7. **CP08:** testaa itsenäiset buildit, edestakainen mallinsiirto, versiointi, palautus, materiaalit, tekstuurit ja animaatiot selaimessa sekä käyttäjän laitteella.

## 2. Pupupelin ohjausjärjestelmän tavoite ja rajaus

Rakennetaan yksi hahmoista riippumaton ohjausjärjestelmä, jota nykyiset ja tulevat hahmot käyttävät. Ohjausjärjestelmä käsittelee käyttäjän aikomuksen; hahmon kykykuvaus ja liikkumissovitin ratkaisevat, miten komento toteutetaan.

Tässä vaiheessa keskitytään ohjausvalintoihin, ohjaustilojen yhteensovittamiseen, reititykseen ja ohjausprofiileihin. Hahmojen nykyinen liukumiseen perustuva liike jätetään ennalleen. Kävelyanimaatioita, lentoliikkeitä, siipien liikettä tai muuta liikkeen visuaalista viimeistelyä ei toteuteta tässä vaiheessa.

## 2. Yhteinen ohjausarkkitehtuuri

Erota kolme kerrosta:

1. **Käyttäjän ohjauskomento** – mitä käyttäjä pyytää: liiku, valitse kohde, peruuta, lennä, laskeudu.
2. **Hahmon kyvyt ja liikkumissovitin** – mitä hahmo osaa ja miten se suorittaa komennon: kävely, lento, pystysuuntainen liike, peruuttaminen, laskeutuminen, esteiden väistö ja sallitut vuorovaikutukset.
3. **Hahmon oma tekoäly** – hahmon itsenäinen toiminta, joka säilyy erillään käyttäjän ohjauksesta.

Yhteinen ohjausydin ei saa sisältää hahmon nimeen perustuvia erikoistapauksia. Uusi hahmo liitetään järjestelmään kykykuvauksella ja omalla sovittimellaan; ohjaus- tai kamerakoodia ei rakenneta uudelleen hahmokohtaisesti.

Kykykuvauksen tulee sisältää vähintään liikkumistavat, nopeusrajat, kääntyminen, maasto- ja esteominaisuudet, reitityksen vaatimukset, sallitut toiminnot sekä animaatioiden sidonnat myöhempää vaihetta varten. Vanhoille hahmotiedoille määritellään yhteensopivat oletusarvot ja versionhallinta.

Nykyiset hahmot: Pupu, Kettu ja Käärme. Lohikäärme tuodaan seuraavaksi kokonaisena Liitutaulun yhteisestä hahmomallista. Taikuri ja Avustaja ovat myöhempiä yhteisen rajapinnan käyttäjiä.

## 2.1 Liike- ja animaatiomoduulien uudelleenkäyttö myöhemmin

Liitutaulussa jo olevat lohikäärmeen lento-, kävely-, nivel-, taitto- ja laskeutumismoduulit kannattaa auditoida myöhemmin myös yhteisen hahmoanimaation näkökulmasta. Niistä voidaan mahdollisuuksien mukaan erottaa uudelleenkäytettäviä, hahmosta riippumattomia osia (esimerkiksi liikeratojen näytteistys, nivelketjujen käsittely, liikkeen tilakoneet ja laskeutumisen tarkistukset) muidenkin hahmojen käyttöön.

Tämä ei kuitenkaan laajenna ensimmäisen vaiheen tehtävää eikä saa viivästyttää lohikäärmeen tuontia. Työjärjestys on ehdoton:

1. Tuo lohikäärme ensin kokonaisena Pupupeliin ja yhteiseen hahmokirjastoon.
2. Varmista mallin geometrian, materiaalien, tekstuurien, luurangon, nivelten ja tunnisteiden eheys.
3. Vasta tämän jälkeen arvioi, mitkä olemassa olevista liike- ja animaatiomoduuleista voidaan irrottaa yleiskäyttöisiksi ja jakaa muiden hahmojen kanssa.

Yhteisiä moduuleja ei saa ottaa käyttöön muilla hahmoilla ennen kuin niiden rajapinnat, riippuvuudet ja vaikutukset nykyisiin hahmoihin on testattu. Hahmokohtaiset kyvyt ja liikkeen luonne säilyvät kykykuvauksissa ja sovittimissa. Liikkeen visuaalinen viimeistely pysyy tämänhetkisen toteutusvaiheen ulkopuolella.

## 3. Käyttäjän valittavat ohjaustavat

### 3.1 Kohdepisteohjaus

- Kohde valitaan pitkällä painalluksella pelialueen maastosta.
- Lyhyt napautus ei aseta liikkumiskohdetta.
- Uusi pitkä painallus korvaa aktiivisen kohteen ja päivittää reitin liikkeen aikana.
- Hahmo laskee reitin kykyjensä ja ympäristön perusteella.
- Jos kohde ei ole saavutettavissa, hahmo pysähtyy turvallisesti ja käyttäjälle näytetään ymmärrettävä ilmoitus.
- Käyttöliittymä, valikot, joystick ja kameran ohjausalue eivät saa välittää kosketusta maaston kohdevalintaan.
- Pitkän painalluksen aikaraja ja liikkeen sallittu poikkeama jätetään säädettäviksi testauksen jälkeen; alustava 550 ms / 12 px on vain testattava lähtöarvo, ei lopullinen lukittu vaatimus.

### 3.2 Eleohjaus

- Eleohjaus käyttää kosketusta hahmon liikesuunnan ohjaamiseen.
- Eleohjaus ei voi olla samanaikaisesti vapaan kameran eleohjauksen kanssa, koska syöte olisi monitulkintainen.
- Eleohjauksen aikana kamera seuraa hahmoa tai käyttää käyttäjän valitsemaa kiinteää kohdistettua näkymää.
- Kameran seurannan voimakkuus, viive, etäisyys, katselukulma ja käännöksen pehmennys ovat säädettäviä.

### 3.3 Joystick-ohjaus

- Joystick ohjaa vain hahmoa ja toimii kaikkien kameratilojen kanssa.
- Kameran eleet ohjaavat vain kameraa.
- Joystickin pitkä painallus ei koskaan aseta maastoon kohdepistettä.
- Joystickin ja kameran syötteet käsitellään erillisinä kosketusalueina.

## 4. Kameran ja hahmon ohjauksen erottaminen

- Kamera ja hahmon liike ovat erillisiä järjestelmiä ja niillä on erillinen tila.
- Vapaassa kameratilassa kameran liikuttaminen ei muuta hahmon reittiä, suuntaa, nopeutta tai kohdetta.
- Hahmon liike ei siirrä kameraa, ellei seuranta ole erikseen valittu.
- Seurannan kameraliike ei saa vahingossa muuttaa hahmon ohjausvektoria.
- Ohjaustavan vaihto kesken liikkeen ei pysäytä hahmoa eikä hävitä aktiivista kohdetta tai reittiä. Syötteen vaihdossa nollataan vanhan ohjaustavan keskeneräiset kosketus-/eletilat, jotta siirtymä ei aiheuta tahatonta liikettä.

## 5. Lohikäärmeen lento ja kohteeseen laskeutuminen

Lohikäärme liitetään samaan hahmorekisteriin ja yhteiseen ohjausjärjestelmään. Sen kykykuvaus sisältää vähintään maassa liikkumisen, lentämisen, kolmiulotteisen ohjauksen, peruuttamisen ja laskeutumisen.

### 5.1 Vapaa lento

- Lento-ohjauksen ollessa aktiivinen kamera seuraa lohikäärmettä.
- Kameran tarkoituksellinen osoitussuunta muodostaa lentosuunnan kaikissa kolmessa ulottuvuudessa: syvyys, korkeus, oikea ja vasen.
- Lohikäärme voi lentää myös taaksepäin/peruuttaa.
- Kameran seuranta-aseman laskenta pidetään erillään lentosuunnan laskennasta, jotta liikkeestä ei synny palautesilmukkaa.
- Tavallinen vapaa kameratila ei ohjaa lohikäärmettä; lentoa ohjaava kameran suunta on nimenomainen lento-ohjaustila.

### 5.2 Kohdepistelento ja automaattinen liikkumistavan valinta

- Käyttäjä valitsee laskeutumispaikan kartalta pitkällä painalluksella.
- Lohikäärme lentää pitkät matkat kolmiulotteista reittiä kohti kohdetta.
- Oletuksena lähestyminen tapahtuu kävellen: lennon jälkeen lohikäärme laskeutuu turvalliseen lähestymiskohtaan ja kävelee loppumatkan valittuun pisteeseen.
- Käyttäjä voi ohittaa oletuksen ja valita koko matkan lentämisen tai muun lohikäärmeen kykyjen salliman liikkumistavan.
- Lohikäärme tarkistaa lentoreitin esteet, lähestymiskorkeuden sekä laskeutumisalueen riittävän tilan ja turvallisuuden.
- Laskeutuminen tapahtuu hallitusti. Jos laskeutumispaikka on esteen alla, liian ahdas tai muuten saavuttamaton, lohikäärme ei yritä väkisin laskeutua siihen vaan jää turvalliseen lentotilaan ja ilmoittaa ongelmasta.
- Uusi pitkä painallus lennon tai lähestymisen aikana korvaa aiemman kohteen ja reitti lasketaan nykyisestä sijainnista.
- Jos kohde ei kelpaa, aiempi kelvollinen kohde voidaan säilyttää; käyttäjälle kerrotaan, miksi uusi kohde hylättiin.

### 5.3 Tilakone

Suunniteltu lohikäärmeen liikkumisen tilaketju:

`maassa → lentoonlähtö → lento → lähestyminen → laskeutuminen → maassa`

Lähestyminen voi sisältää oletuksena siirtymisen lentämisestä kävelyyn. Käyttäjän valitsema liikkumistapa ohittaa automatiikan vain silloin, kun hahmon kyvyt ja ympäristö sallivat sen. Ohjaustavan vaihto ei itsessään nollaa tilakonetta tai aktiivista kohdetta.

## 6. Ohjausprofiilit

Tarjotaan valmiit profiilit sekä käyttäjän omat yhdistelmät:

- **Nopea**
- **Varovainen**
- **Tarkka**
- **Vapaa**
- **Omat profiilit**

Liikkumisen ja kameran asetukset ovat toisistaan riippumattomia. Käyttäjä voi esimerkiksi valita nopean liikkumisen ja varovaisen kameraseurannan.

Laajennettavat asetukset:

- kohteen valinta ja pitkän painalluksen tunnistus
- reittipreferenssi: lyhin, turvallisin tai vapaa
- nopeus sekä kiihdytys ja hidastus
- kääntymisen nopeus ja pehmennys
- esteiden väistö
- kohteeseen saapumisen ja pysähtymisen toiminta
- automaattinen tai käyttäjän valitsema liikkumistapa
- kameran vapaa tila, seuranta tai lukittu näkymä
- kameran herkkyys, zoomaus ja seurannan voimakkuus

Käyttöliittymä pidetään yksinkertaisena: perusvalinnat näkyvät heti ja edistyneet asetukset avautuvat erikseen. Valikot eivät saa peittää toisiaan tai pelialueen keskeisiä ohjaimia.

## 7. Kosketussyötteen erottelu ja monikosketus

Syötealueet erotellaan: maasto, joystick, kamera ja käyttöliittymä. UI ei koskaan välitä kosketusta maastoon. Jos kosketus muuttuu eleeksi ennen pitkän painalluksen vahvistumista, kohdevalinta perutaan. Monikosketuksen käytös määritellään ja testataan erikseen ennen toteutusta. Joystickin kosketukset eivät voi muuttua maaston kohdevalinnoiksi.

## 8. Toteutusjärjestys ja hyväksymistestit

### Vaihe A – nykytilan auditointi
- Selvitä nykyisen hahmorekisterin, kykykuvausten, kameran, kosketussyötteen ja reitityskoodin todellinen käyttö.
- Paikanna ja tarkista olemassa oleva lohikäärmeen kameraohjattu lento-ohjaus; säilytä se uudelleenkäytettävänä lähtökohtana.
- Tarkista vanhojen hahmotietojen ja kolmen nykyisen hahmokirjaston yhteensopivuus.
- Dokumentoi riippuvuudet ennen refaktorointia.

### Vaihe B – lohikäärmeen täydellinen tuonti ja rekisteröinti
- Tunnista Liitutaulun lohikäärmeen ensisijainen, ajantasainen hahmomalli ja sen vientirakenne.
- Tuo Pupupeliin koko malli yhteisestä lähteestä: kaikki geometriset osat, materiaalit, tekstuurit, luuranko, nivelet, sidokset ja pysyvät tunnisteet.
- Älä korvaa mallia pallolla, yksinkertaistetulla korvikkeella tai irrallisella esikatselulla.
- Rekisteröi lohikäärme samalla yleisellä hahmorekisterillä kuin Pupu, Kettu ja Käärme; älä lisää hahmon nimeen perustuvia ohjaushaaroja.
- Varmista, että Liitutaulun ja Pupupelin käyttämä hahmotietue on sama versioitu lähde eikä erillinen vanheneva kopio.
- Lisää tuontipaketin eheystarkistukset: osamäärät, geometriat, materiaalit, tekstuuriviitteet, luuranko/nivelet, tunnisteiden yksikäsitteisyys ja puuttuvat resurssit.
- Hyväksy tuonti vasta, kun koko lohikäärme latautuu Pupupelissä ja kaikki osat ovat mukana. Tee tästä oma palautuspiste.

### Vaiheen B toinen toteutuspiste – 2026-12-06

- Liitutaulun nivelmoduuli tarjoaa nyt `AstralDragonJoints.exportScene()`-rajapinnan, joka vie **aktiivisen, muokatun lohikäärme-instanssin**. Vienti ei enää rakenna uutta oletusmallia muokatun mallin tilalle.
- Jos taululla ei ole lohikäärmettä, vientipainike lisää ensin Liitutaulun täydellisen alkuperäisen lohikäärmemallin `astralInsertDragon()`-toiminnolla. Jos taululla on useita lohikäärmeitä, valinta ratkaistaan aktiivisen valinnan perusteella; epäselvää kohdetta ei viedä.
- Pinnan muodostus säilyttää alkuperäiset XYZ-pisteet, reunat ja ihon pintatiedot sekä muodostaa erillisen `renderMesh`-kolmioverkon. Putkimaiset pinnat muodostetaan Liitutaulun omalla `AstralSkin.polygons()`-toiminnolla.
- Pupupeli lukee saman alkuperästä riippumattoman, versionoidun paikallisen hahmokirjastotietueen. Lohikäärmeen mesh-osat piirretään WebGL-kolmioverkoilla; niitä ei soviteta ellipsoideiksi.
- Hahmovalikossa on Lohikäärme. Valinta avautuu vasta tallennetun ja kelvollisen mallin latauduttua. Lohikäärmeen liikkuminen on tarkoituksella lukittu tässä vaiheessa: lento- ja laskeutumisohjaus toteutetaan vasta mallin tuonnin hyväksynnän jälkeen.
- Automaattitestaus: **27/27 testiä läpäissyt** (pakettieheys, tallennus/lukeminen, pintaverkon kolmiointi, virheelliset indeksit, nykyisten hahmojen regressiot ja autonominen toiminta).
- JavaScriptin syntaksitarkistus läpäissyt Liitutaulun vientiskriptissä, nivelmoduulissa ja Pupupelin peliskriptissä. CI:n kokonaisuus: 27/27 yksikkötestiä sekä staattinen resurssitarkistus läpäisty commitissa `449eaa77d11fc2a333cc804825edcbeb409b002b`.
- Asset-manifestin ja kaikkien paikallisten Liitutaulu-resurssien CI-tarkistus läpäisi: 144/144 resurssia, 0 puuttuvaa resurssia, 0 ulkoista HTML-resurssia ja 3 aiempaa syntaksitarkistusta läpäisty. Rakennus ei tehnyt verkkohakuja.
- **Avoinna:** selainajon visuaalinen tarkistus, kaikkien osien näkyvyys, todellisen tallennuksen tekeminen Liitutaulussa, mallin lataus Pupupelissä sekä käyttäjän laitetestaus. Näitä ei merkitä valmiiksi automaattitestien perusteella.
- Vercel-tarkistus: haaran viimeisin löytynyt esikatselujulkaisu on edelleen vanha commit `7075224`; uudelle koodicommitille `449eaa7` ei vielä löytynyt esikatselujulkaisua. Siksi selainpohjaista visuaalista tarkistusta ei ole tehty eikä vanhaa esikatselulinkkiä pidä käyttää tämän lohikäärmetoteutuksen hyväksymiseen.
- Tuotantoa, tuotantolinkkiä tai julkaisuhaaraa ei ole muutettu.

### Vaiheen B toteutuksen välitarkistus – 2026-12-06

- Lisätty `games/astral-chase/dragon-character-package.mjs`: Liitutaulun satunnaiset instanssitunnisteet muunnetaan pysyviksi `astral-dragon-01:<osa>`-tunnisteiksi.
- Paketti säilyttää alkuperäiset pisteet, reunat, pintapinnat (`skin.faces`), siipikalvon sidokset, hännän saumakytkennät, materiaalit sekä nivel- ja omistussidokset.
- Mukana on paketin eheystarkistus ja pelikoordinaatistoon skaalaava muunnos, joka ei sovita osia ellipsoideiksi.
- Lisätty jaettu tallennusavain `astral.character.library.dragon.v1`, palautuspiste ennen tallennusta sekä tallennuksen jälkeinen lukutarkistus.
- Lisätty testit pysyville tunnisteille, pintojen säilymiselle, virheellisten pintaviitteiden hylkäämiselle ja tallennuksen lukutarkistukselle.
- **Ei vielä kytketty Liitutaulun vientipainikkeeseen eikä Pupupelin hahmorekisteriin.** Pupupelin nykyinen piirtopolku piirtää ellipsoideja; lohikäärmeelle tarvitaan erillinen kolmioverkkojen WebGL-piirtopolku.
- Testitiedostot on lisätty, mutta niitä ei ole vielä suoritettu tässä ympäristössä. Ei väitetä läpäistyä testitulosta.
- Tuotantoon, tuotantolinkkiin tai julkaisuhaaraan ei ole tehty muutoksia.

### Vaihe C – yhteinen kykyrajapinta ja liikkumissovitin
- Määrittele versioitu hahmon kykyrajapinta ja liikkumissovittimen sopimus.
- Vahvista lohikäärmeen maassa liikkumisen, lennon, pystysuuntaisen liikkeen, peruuttamisen ja laskeutumisen kyvyt vasta täydellisen tuonnin jälkeen.
- Irrota hahmokohtaiset haarat yhteisestä syöte- ja ohjausytimestä.
- Säilytä Pupu-, Kettu- ja Käärme-toiminnot sekä niiden itsenäinen tekoäly.

### Vaihe D – ohjaustavat ja kosketusvälitys
- Toteuta kohdepiste-, ele- ja joystick-tilojen yksiselitteinen syöte-erottelu.
- Erota kameran ja hahmon tila.
- Varmista ohjaustavan vaihto liikkeen aikana ilman kohteen/reitin menetystä.

### Vaihe E – lohikäärmeen lento ja kohdepisteohjaus
- Kytke olemassa oleva kameran osoitussuuntaan perustuva lento-ohjaus lohikäärmeen liikkumissovittimeen.
- Toteuta kohdepisteen 3D-reititys, pitkä lentomatka, kävellen lähestyminen ja turvallinen laskeutuminen.
- Lisää käyttäjän liikkumistavan ohitus ja kohteen vaihtaminen kesken lennon.

### Vaihe F – ohjausprofiilit
- Lisää valmiit profiilit ja omien profiilien tallennus.
- Varmista, että kameran ja hahmon asetukset voidaan yhdistää itsenäisesti.

### Vaihe G – testaus ja hyväksyntä
- Yksikkötestit reititykselle, kosketusvälitykselle, tilakoneelle ja kykyrajapinnalle.
- Regressiotestit Pupu/Kettu/Käärme-toiminnoille ja itsenäiselle tekoälylle.
- Lohikäärmeen täydellisen hahmomallin lataus ja eheys ennen liikkumistestejä.
- Lohikäärmeen lento kaikkiin suuntiin, peruuttaminen, kohteen vaihto, kävelylähestyminen ja laskeutumisen este-/turvallisuustarkistukset.
- Testaa ohjaustavan vaihto kesken liikkeen ja kameran riippumattomuus.
- Testaa puhelimen pysty- ja vaakasuunta sekä monikosketus.
- Laitetestaus merkitään hyväksytyksi vasta, kun käyttäjä on vahvistanut sen oikealla laitteella.

## 9. Rajaukset, julkaisupolku ja palautus

- Tämä tiedosto päivittää tiekartan; se ei väitä ominaisuuksia toteutetuiksi tai testatuiksi.
- Hahmojen nykyinen liukuminen säilytetään tämän ohjausvaiheen ajan.
- Liikkeen visuaalinen viimeistely ja animaatiot ovat myöhempi erillinen vaihe.
- Älä tee tuotantoon julkaisuja, mergeä tai alias-/osoitemuutoksia ilman käyttäjän nimenomaista hyväksyntää.
- Säilytä aiemmat checkpointit ja palautuspaketit muuttumattomina. Jokaisesta toteutus- ja testausvaiheesta tehdään erillinen checkpoint sekä raportti: suunniteltu, toteutettu, automaattisesti testattu, laitteella vahvistettu, julkaistu ja avoimet asiat.

### Vaihe B – CP02: lohikäärmeen itsenäinen koontipolku – 2026-12-06

- Päivitetty `experiments/PUPU-INTEGRATION01/publish.mjs`: Liitutaulun koontiin kopioidaan nyt lohikäärmeen nivel- ja vientiskriptit (`dragon-joints.js`, `dragon-character-export.js`).
- Pupupelin itsenäiseen koontiin kopioidaan nyt myös `dragon-character-package.mjs` ja `dragon-mesh-renderer.mjs`. Ne sijoitetaan `dist/games/astral-chase/`-polkuun, jota Pupupelin dynaamiset tuonnit käyttävät.
- Koontiskriptiin lisättiin puuttuvien ja tyhjien tiedostojen tarkistus, kopioitujen JavaScript-moduulien syntaksitarkistus sekä HTML:n ja Pupupelin dynaamisten tuontien polkutarkistukset. Skripti ei julkaise eikä deployaa.
- Lisätty `experiments/PUPU-INTEGRATION01/dragon-publish-contract.test.mjs`, joka tarkistaa koontilistat, Liitutaulun script-viittaukset sekä Pupupelin lohikäärmeen mesh-latauspolun.
- CI päivitettiin suorittamaan uudet sopimustestit ja tarkistamaan myös handoff-skriptin sekä lohikäärmeen moduulien syntaksit.
- **Vahvistettu:** GitHub Actions run **176**, commit `2dac9f7b9548c4f547b2f64138667e99ce4a3a9e`, onnistui. Kaikki työn vaiheet onnistuivat: yksikkö- ja sopimustestit, syntaksitarkistukset sekä Liitutaulun resurssimanifestin tarkistus.
- **Rajaus:** koontiskriptin varsinaista `dist/`-rakennusta ei ajettu tässä vaiheessa, koska käytettävissä ei ollut valmista paikallista `dist/index.html`-lähtöartefaktia. Koontiskriptin kopiointi- ja syntaksitarkistukset ovat koodissa, mutta niiden ajonaikainen toteutuminen varmistetaan seuraavassa koontiajossa.
- **Seuraava CP03:** toteuta lohikäärmeen turvallinen edestakainen muokkaussiirto. Ensin pitää tuoda olemassa oleva tallennettu paketti Liitutaulun aktiiviseen 3D-kohtaukseen säilyttäen alkuperäinen geometria, osatunnisteet, materiaalit ja nivelkytkennät. Jos tuonti ei onnistu, vanhaa tallennusta ei saa korvata eikä uutta oletuslohikäärmettä saa lisätä automaattisesti.
- Selain-/puhelintestausta ei ole tehty. Tuotantoa, tuotantolinkkiä, julkaisuhaaraa tai Vercel-julkaisua ei muutettu.

### Vaihe B – CP03: lohikäärmeen turvallinen edestakainen muokkaussiirto – 2026-12-06

- Lisätty `toLiitutauluDragonParts()`: validoitu Pupupelin paketti muunnetaan takaisin Liitutaulun natiiviksi osalistaksi. Alkuperäiset XYZ-pisteet, reunat, pintatiedot, renderöintiverkot, materiaalit ja pysyvät `astral-dragon-01:<osa>`-tunnisteet säilyvät. Vain kohtausinstanssin `sourceId` ja ryhmätunnisteet yksilöidään uutta instanssia varten.
- Lisätty `AstralDragonJoints.importPacket()`: paketti validoidaan ennen tuontia, nivel- ja omistussidokset palautetaan paketin tiedoista ja olemassa oleva lohikäärme Liitutaulun kohtauksessa estää automaattisen kaksoislisäyksen.
- 3D-editoriin lisättiin rajattu `insertDragonParts()`-kohtausrajapinta. Se tarkistaa osamäärän, tunnisteet, geometrian, pintaverkon ja kapasiteetin. Osat lisätään yhtenä kokonaisuutena; poikkeustilanteessa lisätyt osat poistetaan ja valinta palautetaan.
- Päivitetty D17TC-muokkauspolku tunnistaa nyt myös lohikäärmeen. Jos hahmokirjastossa on kelvollinen tallennus, se tuodaan muokattavaksi. Jos tallennusta ei ole, alkuperäinen mallipohja lisätään vain käyttäjän käynnistämässä muokkauspolussa. Jos tallennus on virheellinen tai kohtauksessa on jo lohikäärme, toiminto pysähtyy eikä luo oletuskorviketta.
- Tallenna ja palaa -toiminto käyttää lohikäärmeen vientiä, paketin eheystarkistusta, palautustietuetta ja tallennuksen jälkeistä lukutarkistusta. Peliin palataan vasta onnistuneen tallennuksen jälkeen; virheessä aiempi tallennus säilyy.
- Lisätty testit palautetun mallin pysyville tunnisteille, XYZ-/pintaverkkotietojen säilymiselle ja virheellisen instanssitunnisteen hylkäämiselle. Koontisopimustesteihin lisättiin tarkistukset turvalliselle tuontipolulle ja virhetilanteen sulkeutumiselle.
- Asset-manifesti päivitettiin muuttuneille Liitutaulun tiedostoille. Raaka-SHA1 ja tiedostokoko laskettiin uudelleen.
- **Vahvistettu:** GitHub Actions run **197**, commit `db3da4859c1ae98c6fff1b82f5813c237e1b5c9d`, onnistui. Yksikkö- ja sopimustestit, Liitutaulun/Pupupelin/lohikäärmeen moduulien syntaksitarkistukset sekä asset-manifestin ja paikallisten resurssien tarkistus läpäistiin.
- **Avoinna ennen hyväksyntää:** selaimessa ei ole vielä suoritettu todellista tallennetun lohikäärmeen tuontia, osien muokkausta, vientiä ja Pupupelin uudelleenlatausta. Myöskään siipien, hännän, nivelten, materiaalien ja tekstuurien visuaalista vastaavuutta ei ole vahvistettu puhelimella. CI ei korvaa näitä testejä.
- **Seuraava CP04:** määrittele yhteinen luuranko-/mesh-sopimus (bind pose, vertex weights, deformaatiopolku, UV-/materiaalitiedot ja animaatiosidokset). Pupu-, Kettu-, Käärme- ja Lohikäärme-mallien siirto samaan deformaatiorakenteeseen aloitetaan vasta sopimuksen testattua perustaa vasten.
- Tuotantoa, tuotantolinkkiä, julkaisuhaaraa tai Vercel-julkaisua ei muutettu.

### Vaihe C – CP04, yhteisen hahmosopimuksen perustaso – 2026-12-06

- Lisätty `games/astral-chase/shared-character-contract.mjs`: neutraali ja versionoitu `astral.character.shared.v1`-sopimus Liitutaulun ja Pupupelin välille. Tämä on validointiraja, ei vielä vanhojen hahmojen automaattinen muunnin.
- Sopimus määrittelee pysyvän hahmo-/mallitunnisteen, version ja koordinaatiston; luurangon bind position/rotation/scale- sekä inverse bind matrix -tiedot; kolmioidun XYZ-meshin; vertex-kohtaiset enintään neljän nivelen painot; materiaalien perusvärit, karheus/metallisuus ja UV-tekstuuriviitteet; animaatiokanavien nivelsidokset sekä lähdemallin version ja tarkistussumman.
- Validaattori tarkistaa tunnisteiden yksikäsitteisyyden, nivelhierarkian vanhemmat ja syklit, matriisi-/vektoritiedot, kolmioiden indeksit, UV-/normaalimäärät, materiaaliviitteet, painojen summan (1 ± 0,0001), animaatiosidokset ja paketin enimmäiskoon.
- Lisätty neljä sopimustestiä: kelvollinen bind pose + mesh + skin + materiaalit, virheelliset painosummat, puuttuvat/sykliset nivelviitteet sekä virheelliset kolmio- ja tekstuuriviitteet.
- CI sisältää uuden sopimusmoduulin ja testit. **Vahvistettu:** GitHub Actions run **204**, commit `5fce7cbf30fca8b1cf9ebdeb92bb71372b9e7683`, onnistui. Yksikkö-/sopimustestit, syntaksitarkistukset ja asset-manifestin tarkistus läpäistiin.
- **Rajaus:** Pupu-, Kettu-, Käärme- ja Lohikäärme-mallit eivät vielä tuota tätä uutta yhteistä pakettimuotoa. Nykyiset tallennukset ja renderöintipolut pysyvät ennallaan. Seuraava vaihe on tehdä ensin yksi häviötön adapteri ja vertailutestit, ennen kuin yhtäkään hahmoa vaihdetaan uuteen runtimeen.
- **Seuraava CP05:** kartoita Pupun nykyiset verteksi-/luurankotiedot ja rakenna sen ensimmäinen yhteiseen sopimukseen perustuva kolmioverkko- ja painotusadapteri. Nykyistä Pupupelin Pupua ei vaihdeta ennen kuin alkuperäisen mallin geometria, osat, nivelhierarkia, materiaalit ja animaatiot on vertailtu.
- Tuotantoa, tuotantolinkkiä, julkaisuhaaraa tai Vercel-julkaisua ei muutettu.

### Vaihe C – CP05, Pupun yhteisen mesh-siirron lähdeauditointi – 2026-12-06

- Lisätty `docs/ASTRAL-CHARACTER-FOUNDATION-CP05-PUPU.md`, joka dokumentoi PUPU-01…PUPU-07-lähteiden todellisen geometrian, luurangon, nivelpainotuksen, UV-tiedot, materiaalit ja animaatiokanavat.
- Auditoinnin perusteella nykyinen PUPU-03 rakentaa 61 näkyvää osatietuetta: 55 erillistä ellipsoidimaista pintaa ja kuusi viiksien viivapolkua. Pintapala sisältää kolme 16 pisteen rengasta, XYZ-pisteet, reunat, luukiinnityksen, materiaalin ja UV-kehyksen.
- PUPU-02:n `poseBodyWeighted()` on smoothstep-pohjainen nivelasennon esikatselu. Se ei vielä tuota pysyviä, normalisoituja GPU-vertex-painoja. PUPU-07 tuottaa UV- ja pintamateriaalimetatietoa, mutta nykyinen WebGL-piirtäjä ei vielä näytteistä UV-kuvatekstuureja.
- **Tärkeä rajaus:** pelkkä nykyisten ellipsoidiosien vienti erillisinä kolmioverkkoina säilyttäisi niiden päällekkäiset saumat eikä täyttäisi yhteisen anatomisen pintamallin tavoitetta. CP05:n lopullista mallia ei siksi hyväksytä ennen jatkuvan rungon remesh-vaihetta ja viiksien putkigeometriaa.
- **Valmis:** lähdeauditointi ja hyväksymisporttien määrittely. **Ei vielä toteutettu:** jatkuva pintaverkko, bind-matriisit, pysyvät vertex-painot, yhteinen UV-/tekstuuripiirtäjä tai Pupun runtime-vaihto.
- Seuraava toteutus: erillinen testattava kandidaatigeneraattori, joka muodostaa rungon jatkuvan pinnan nykyisistä XYZ-ellipsoidilähteistä, säilyttää materiaalialueet aliverkkoina ja muuntaa viikset kolmioiduiksi putkiksi. Vanha Pupupeli-malli pysyy käytössä siihen asti, kunnes kaikki hyväksymistestit ja visuaalinen vertailu läpäisevät.

### CP04:n koontiin kytkentä – 2026-12-06

- Lisätty `shared-character-contract.mjs` myös Pupupelin itsenäisen koonnin jaettujen moduulien kopiointilistaan. Koontisopimustesti varmistaa, että tiedosto sisältyy koontiin.
- **Vahvistettu:** GitHub Actions run **213**, commit `f402623b1f60415587596579d2fa974a1d3e28d2`, onnistui. Yksikkö-/sopimustestit, syntaksitarkistukset ja Liitutaulun resurssitarkistus läpäistiin.
- Ensimmäinen CP04-koontitestiajo epäonnistui uuden testin rivinvaihtojen virheellisen muotoilun vuoksi; testitiedosto korjattiin ja seuraava ajo läpäisi kaikki vaiheet. Tuotantoon tai esikatselujulkaisuun ei tehty muutoksia.

### Työjatko – CP05:n toteutus käynnistetty – 2026-12-06

- CP05:n lähdeauditointi ja hyväksymisportit on tallennettu erilliseen raporttiin.
- Toteutus jatkuu erillisenä kandidaattigeneraattorina. Nykyinen Pupupelin hahmo ja sen tallennus pysyvät koskemattomina; yhteiseen runtimeen ei tehdä vaihtoa tämän vaiheen aikana.
- Tekninen toteutusrajaus: nykyiset PUPU-03:n päällekkäiset ellipsoidipalat yhdistetään jatkuvaksi pintakandidaatiksi (ei vain nimetä erillisiä ellipsoideja uudelleen). Viikset muunnetaan putkikolmioiksi. Kandidaatti saa bind-pose-, nivelpaino-, UV-, materiaali- ja animaatiosidokset CP04:n sopimuksen mukaisesti.
- Hyväksyntä vaatii automaattiset geometrian, topologian, painojen, materiaalien ja determinismin testit. Selaimen visuaalinen vertailu ja puhelintestaus jäävät erillisiksi hyväksyntäporteiksi.

### CP05 – Pupun jatkuvan mesh-kandidaatin toteutus – 2026-12-06

- Toteutettu `games/astral-chase/pupu-shared-mesh-candidate.mjs`. Se muodostaa PUPU-03:n alkuperäisistä XYZ-ellipsoideista jatkuvan turkkirungon implisiittisen union-kentän ja marching-tetrahedra-polygonisoinnin avulla.
- Pienet anatomiset yksityiskohdat eivät huku rungon union-pintaan: silmät, tassut, nenä, kynnet, korvan sisäpinnat ja muut erilliset materiaalialueet muodostetaan omiksi kolmioiduiksi yksityiskohtaverkoiksi. Viiksien kuusi XYZ-polkugeometriaa muutetaan putkiverkoiksi.
- Vertex-painotus käyttää enintään kahta vaikutusta: lähintä luuta sekä sen anatomisesti viereistä vanhempi-/lapsiluuta. Painot normalisoidaan. Bind pose muodostaa luun suunnan mukaisen quaternionin, vanhemman paikalliset sijainnit/rotaatiot ja inverse-bind-matriisit.
- PUPU-07:n UV-koordinaatit, materiaalien perusvärit, karheus ja pintakuviometatiedot kulkevat kandidaattiin. PUPU-ANIM-01:n ja PUPU-ANIM-22:n todelliset nivelkanavat on sidottu lähderigin nivelpisteisiin CP05e-tarkistuksessa.
- Kandidaatti validoidaan CP04:n yhteisellä hahmosopimuksella ennen palautusta. Liitutaulun HTML lataa adapterimoduulin, ja itsenäinen koonti kopioi sen `dist/games/astral-chase/`-polkuun.
- Liitutaulun QA-verifioijaa päivitettiin: se tunnistaa nyt HTML:n `/games/`-juuripolun, tarkistaa lähdemoduulin ja kopioi yhteisen moduulin QA-koontiin. Näin erillinen Liitutaulun QA-koonti ei enää hylkää yhteistä juuritason moduulia.
- **Vahvistettu:** GitHub Actions run **267**, commit `4ccec931f111a063f948a50e56962b5259363b1a`, onnistui: **41/41 testiä**, syntaksitarkistukset sekä Liitutaulun resurssiverifiointi. QA01b: 144/144 manifestiresurssia, 0 puuttuvaa, 0 ulkoista resurssia, 0 koonnin verkkohakua. QA-koonti vahvisti myös yhteisen Pupu-moduulin kopioinnin.
- Testi ajaa eristetyssä Node-ympäristössä oikeat PUPU-01-, PUPU-03- ja PUPU-07-lähdetiedostot, rakentaa niiden todellisista tuloksista kandidaatin ja validoi paketin. Lisäksi testataan determinismi, lähdetietojen muuttumattomuus, rungon suljettu pintaverkko, viiksiputket, materiaalialueet, bind-asennot ja animaatiosidokset.
- **Avoinna:** PUPU-04:n turkkisäikeiden liittäminen, selaimessa tehtävä visuaalinen vertailu, UV-kuvatekstuurien oikea näytteistys, mobiilisuorituskyky, animaation toisto, Liitutaulu–Pupupeli-kierros sekä puhelintestaus.
- **Ei tehty:** kandidaattia ei tallennettu hyväksytyksi hahmoversioksi eikä Pupupelin aktiivista Pupua vaihdettu. Nykyinen hahmo ja ohjaimet säilyvät ennallaan. Tuotantoa tai Vercel-julkaisua ei muutettu.
- **Seuraava CP05b:** liitä PUPU-04:n turkkidetaljit kandidaattiin ja lisää geometrinen poikkeama-/topologiaraportti. Sen jälkeen rakennetaan erillinen vertailunäkymä, jossa vanha Pupu ja kandidaatti voidaan tarkistaa rinnakkain ennen mitään hyväksyntä- tai käyttöönottopäätöstä.

### CP05b – PUPU-04-turkkidetaljit ja paketin kokoraja – 2026-12-06

- Liitetty myös PUPU-04:n oikea, deterministinen turkkisäieaineisto yhteiseen Pupun kandidaattiin. 456 lähdesäiettä muunnetaan ohuiksi kaksipuolisiksi XYZ-ribbon-kolmioverkoiksi. Viikset säilyvät putkiverkkoina.
- Vertex-painot, bind pose -tiedot, UV:t ja materiaalitiedot säilyvät yhteisessä sopimuksessa. Geometrian numeeriset arvot tiivistetään viiden desimaalin tarkkuuteen, jotta paketti pysyy 1,5 MB:n sopimusrajan sisällä.
- Oikeista PUPU-01/03/04/07-lähdetiedostoista muodostettu kandidaatti: **6 961 verteksiä, 11 mesh-osaa, 43 nivel-/luutietuetta, 456 turkkisäiettä, 17 yksityiskohtaverkkoryhmää ja 1 066 624 tavun paketti**. Grid resolution 0,07.
- **Vahvistettu:** GitHub Actions run **277**, commit `38795a71f12c7a23c4b64004c610cfbfab19cb60`, onnistui: **41/41 testiä**, syntaksitarkistukset sekä QA01b:n 144/144 resurssin tarkistus, 0 puuttuvaa, 0 ulkoista resurssia ja 0 koonnin verkkohakua.
- Testi suorittaa oikeat PUPU-01-, PUPU-03-, PUPU-04- ja PUPU-07-lähteet eristetyssä Node-ympäristössä ja rakentaa kandidaatin niiden todellisista tuloksista. Lähdemallia ei muuteta.
- **Avoinna ennen hyväksyntää:** selaimen visuaalinen vertailu vanhaan Pupuun, UV-kuvatekstuurien näytteistys, pelin runtime-deformaatio, animaatioiden todellinen toisto, puhelimen suorituskyky ja Liitutaulun–Pupupelin käytännön tallennus-/palautuskierros.
- **Käyttöönottoraja:** kandidaatti ei ole vielä hyväksytty hahmoversio. Pupupelin aktiivista Pupua, vanhoja tallennuksia tai käyttäjän ohjaimia ei ole vaihdettu. Tuotantoa tai Vercel-julkaisua ei muutettu.
- **Seuraava CP05c:** lisää kandidaatin rinnakkaisvertailun renderöintituki (vanha Pupu vs. uusi yhteinen mesh) ilman tuotantomallin korvaamista. Tarkista erityisesti siluetti, silmien ja tassujen sijainti, saumattomuus, turkin ulkonäkö ja mobiilisuorituskyky.

### CP05c – vanhan ja uuden Pupun rinnakkaisvertailun esikatselusivu – 2026-12-06

- Lisätty erillinen kehityksen esikatselusivu `board-source/board/pupupeli/pupu-candidate-preview.html`. Se näyttää nykyisen PUPU-03-lähdemallin ja yhteisen mesh-kandidaatin rinnakkain WebGL-näkymässä.
- Vasemmalla piirretään nykyiset PUPU-03:n ellipsoidiosat ja PUPU-04:n alkuperäiset säiepolut. Oikealla piirretään CP05b:n sopimuksen validoimat kolmioverkot, anatomiset yksityiskohdat, viikset ja turkkisäie-ribbonit.
- Molemmilla näkymillä on yhteinen kiertävä kuvakulma ja etäisyyssäätö. Esikatselu on staattinen bind pose: se ei tallenna mallia, muuta aktiivista Pupupeli-hahmoa eikä vielä testaa animaatiodeformaatiota.
- Esikatselusivu lisätty Pupupelin itsenäisen koonnin tiedostolistaan. Koontiskripti tarkistaa myös sivun sisäisen moduulikoodin syntaksin. CI testaa sivun riippuvuudet ja mukanaolon koontilistassa.
- **Vahvistettu:** GitHub Actions run **293**, commit `961866e35c0e32f2efea92cba8c00f478d0fdfb3`, onnistui: **42/42 testiä**, lähdemoduulien ja koontiskriptin syntaksitarkistukset sekä QA01b:n 144/144 resurssin tarkistus.
- **Avoinna:** esikatselusivua ei ole vielä avattu selaimessa eikä puhelimessa. Siksi siluettia, pintojen suuntaa, värejä, kameran käytettävyyttä tai mobiilisuorituskykyä ei vielä hyväksytä.
- Sivua ei ole julkaistu tuotantoon eikä aktiiviseen Pupupeliin ole lisätty linkkiä. Se kuuluu vain kehityksen erilliseen vertailupolkuun.
- **Seuraava CP05d:** tarkista esikatselusivun todellinen selaintoiminta ja korjaa mahdolliset renderöinti-/geometriapoikkeamat. Sen jälkeen voidaan kytkeä yhteinen deformaatio- ja animaatiotesti kandidaattiin, edelleen ilman aktiivisen pelihahmon vaihtoa.

### CP05d – yhteisen vertex-skinningin CPU-vertailuraja – 2026-12-06

- Lisätty `deformSharedMeshParts()` yhteiseen Pupu-kandidaattimoduuliin. Se vastaanottaa luukohtaiset yhdistetyt skin-matriisit, soveltaa enintään neljän vaikutuksen painot verteksiin ja normaaliin sekä palauttaa uuden mesh-kopion muuttamatta bind-pose-lähdettä.
- Liitutaulun selainkäyttöön paljastettu rajapinta sisältää nyt `build`- ja `deform`-toiminnot. Tämä on yleinen deformaatioapu, ei vielä pelin GPU-skinning eikä animaatiosamplerin automaattinen kytkentä.
- Lisätty testit painotetulle siirrolle, normaalien säilymiselle, lähdemeshin muuttumattomuudelle sekä puuttuvan luumatriisin turvalliselle hylkäykselle.
- **Vahvistettu:** GitHub Actions run **300**, commit `ebb5609d14118fa944161ec6b71b0d490917e0a5`, onnistui: **44/44 testiä**, syntaksitarkistukset sekä QA01b:n 144/144 resurssin tarkistus.
- CP05e: bind pose -hierarkian pose-matriisit sekä lähteistä luetut PUPU-ANIM-01/22-kanavat on nyt kytketty CPU-deformaatiotesteihin. Molempien samplerien todelliset näytteet deformoivat kandidaattiverkkoa testissä.
- **Avoinna:** animoitu selaimen vertailuesikatselu, GPU-skinning Pupupelin renderöijässä, aktiivisen peliruntime-kytkentä ja visuaalinen selain-/puhelintestaus.
- Seuraava vaihe CP05f: lisää kävely- ja kaivautumisasennon CPU-esikatselu erilliselle vanha vs. uusi Pupu -vertailusivulle. Älä vaihda aktiivista pelihahmoa.


### CP05e – PUPU-ANIM-01/22:n lähdekanavat ja CPU-nivelmatriisit – 2026-12-06

- Lisätty yhteiseen kandidaattimoduuliin buildSharedSkinMatrices(): bind-hierarkian maailmanasennot, nivelkierto nivelpisteen ympäri sekä currentWorld × inverseBind -skin-matriisit lasketaan deterministisesti.
- Lisätty buildSharedAnimationPoseChannels(), joka muuntaa valitun klipin oikeat kulmakanavat nivelkohtaisiksi akseli-, nivelpiste- ja kulmatiedoiksi.
- Tarkistettu PUPU-02:n 12 nivelsäädintä, PUPU-ANIM-01/22:n samplereiden todelliset kanavat sekä Pupupelin animatedFrame()-nivelketjut. Molempien klippien 12 yhteistä nivelkanavaa sidotaan 24 sopimussidokseksi. Olkapään kierto ankkuroidaan lapaluuhun, niskan kierto kaularankaan ja hännän tyven kierto hännän tyveen.
- body-bounce, body-lean, spine-pitch ja burrow-samplerin rootDrop pysyvät hahmon juuritason muunnoksina eivätkä virheellisesti luuston yksittäisinä skin-kanavina.
- Lähdetesti suorittaa oikeat PUPU-01/02/03/04/07- ja animaatiomoduulit eristetyssä Node-ympäristössä. Se rakentaa todellisista PUPU-ANIM-01- ja PUPU-ANIM-22-näytteistä pose-matriisit ja deformoi kandidaatin mesh-geometrian.
- **Vahvistettu:** GitHub Actions run **314**, commit e26b844cb4925d4f40256c1bad80aef189720d08: **49/49 testiä**, syntaksitarkistukset sekä QA01b:n **144/144** resurssia, 0 puuttuvaa, 0 ulkoista resurssia ja 0 koonnin verkkohakua.
- Kandidaatin tulos: **6 961 verteksiä, 11 mesh-osaa, 43 luuta/niveltä, 456 turkkisäiettä, 17 yksityiskohtaverkkoryhmää, 24 animaatiosidosta ja 1 067 666 tavua**. 1,5 MB:n sopimusraja ei ylity.
- **Ei vielä hyväksytty:** esikatselusivua ei ole tarkistettu selaimessa/puhelimessa; GPU-skinning ja Pupupelin aktiivisen hahmon runtime-kytkentä puuttuvat. Nykyistä Pupupelin Pupua, tallennuksia tai tuotantoa ei muutettu.
- **Seuraava CP05f:** lisää erilliseen vertailusivuun CPU-pohjainen kävely- ja kaivautumisasennon animaatioesikatselu. Sen jälkeen tarkista oikea selain- ja puhelintoiminta ennen GPU-/runtime-integraatiota.


### CP05f – animoitu CPU-esikatselu yhteiselle Pupun meshille – 2026-12-06

- Vertailusivulle lisätty kolme asentovalintaa: bind-asento, kävely ja kaivautuminen. Vasen vanha PUPU-03-lähdemalli pysyy muuttumattomana; vain oikeanpuoleinen yhteinen mesh-kandidaatti deformoidaan.
- Esikatselu käyttää PUPU-02:n oikeita nivelakseleita ja nivelpisteitä sekä PUPU-ANIM-01/22:n todellisia sampler-näytteitä. CPU muodostaa pose-matriisit, deformoi mesh-verteksit ja päivittää kandidaatin WebGL-puskurit.
- Root-tason liikkeet body-bounce, body-lean, spine-pitch ja rootDrop on rajattu erilleen luuston skinningistä. Ne eivät ole yksittäisten luun nivelkulmia.
- Esikatselusivu lisätty asset-manifestiin tarkisteineen. Pupupelin itsenäinen koonti sisältää jo kaikki PUPU-02- ja animaatiomoduulit sekä esikatselusivun.
- Koontisopimustesti tarkistaa lähdeskriptit, animaatiopainikkeet, pose-/deformaatiokutsut ja moduulikoodin syntaksin.
- **Vahvistettu:** GitHub Actions run **322**, commit 81d399428240ffb6e5cf029f00b0a3fd3431d66c: **49/49 testiä**, syntaksitarkistukset sekä QA01b **145/145** resurssia, 0 puuttuvaa, 0 ulkoista resurssia ja 0 koonnin verkkohakua.
- **Avoinna:** esikatselua ei ole avattu oikeassa selaimessa tai puhelimessa. Animaation visuaalinen laatu, saumattomuus ja mobiilisuorituskyky ovat hyväksymättä. Aktiivinen Pupupeli-hahmo, vanhat tallennukset ja tuotanto pysyvät muuttumattomina.
- CP05g: esikatselun riippuvuuksista on nyt tehty puhtaaseen väliaikaiseen kansioon kopioiva alikoontitesti. Se tarkistaa kaikki HTML:n skripti- ja moduulipolut rakennetussa hakemistossa.
- **Seuraava CP05h:** selvitä ja suorita koko projektin oikea itsenäinen koontipolku niin, että jaettu aloitussivu säilyy mukana; tämän jälkeen tarvitaan esikatselun selain-/puhelintarkistus ennen GPU-skinningin tai aktiivisen peliruntime-kytkennän hyväksymistä.


### CP05g – animoidun esikatselun riippuvuuksien alikoonti – 2026-12-06

- Lisätty CI-testin puhdas väliaikainen koontihakemisto. Testi kopioi animoidun Pupun esikatselusivun, seitsemän PUPU-lähdemoduulia sekä yhteisen mesh- ja sopimusmoduulin erilliseen output-hakemistoon.
- Rakennetusta HTML:stä tarkistetaan kaikki /liitutaulu/-skriptipolut ja /games/-moduulipolut. Lisäksi tarkistetaan kandidaatin suhteellinen riippuvuus yhteiseen hahmosopimukseen ja kopioitujen tiedostojen todellinen olemassaolo.
- **Vahvistettu:** GitHub Actions run **326**, commit 6768f0d5142d7cf62689b088fc5408f4e901533c: **50/50 testiä**, syntaksitarkistukset sekä QA01b **145/145** resurssia, 0 puuttuvaa, 0 ulkoista resurssia ja 0 koonnin verkkohakua.
- Tämä ei vielä ole koko Astral-julkaisukoonti. publish.mjs-koko skriptiä ei ajettu, koska se odottaa ensin tuotettua dist/index.html-aloitussivua. Jaetun aloitussivun oikea build-lähtö pitää selvittää ennen koko koonnin ajamista.
- **Avoinna:** selain-/puhelinvisuaalinen tarkistus, koko projektin koonti, GPU-skinning ja Pupupelin aktiivisen hahmon runtime-kytkentä. Tuotantoa ei muutettu.
- CP05h: integroitu Liitutaulu–Pupupeli QA-koonti läpäisi CI:n QA01b-aloitussivulla.
- CP05i: yhteinen mesh-runtime on liitetty varsinaiseen Pupupelin renderöintiin CPU-skinningillä; Liitutaulussa on mesh-paketin julkaisu, vertailu ja palautus.
- CP05j: D16ZR:n tallennettu muokattu geometria muunnetaan nyt suoraan yhteisen mesh-generaattorin lähdepinnaksi. Tallennus päivittää mesh-paketin automaattisesti; virheessä aiempi mesh säilyy. Pupupeli käyttää myös olemassa olevaa muokattua hahmokirjastoa ensikäynnistyksessä, jos mesh-pakettia ei vielä ole.
- **Seuraava CP05k:** testaa muokattu pupumalli oikeassa selaimessa ja puhelimessa; tarkista korvat, kuono, silmät, tassut, häntä, materiaalirajat, bind-/kävely-/kaivautumisasennot ja mobiilisuorituskyky. Sen jälkeen voidaan siirtyä ketun ja käärmeen migraatioon.


### CP05h – integroitu Liitutaulu–Pupupeli QA-koonti – 2026-12-06

- Lisätty build-qa.mjs, joka rakentaa puhtaan QA-kokonaisuuden: se suorittaa Liitutaulun asset-verifioinnin, kopioi QA-tuloksen uuteen dist-hakemistoon ja ajaa PUPU-INTEGRATION01-koontiskriptin ASTRAL_QA_BUILD-tilassa.
- QA-koonti sisältää Liitutaulun, Pupupelin, yhteiset hahmomoduulit ja animoidun Pupu-esikatselun. Tuloksessa tarkistetaan 17 Liitutaulun integraatiomoduulia, 4 Pupupelin tiedostoa, 13 yhteistä hahmomoduulia sekä esikatselun 7 lähdeskriptiä.
- QA-tila säilyttää QA01b-aloitussivun eikä muuta tuotannon jaettua aloitussivua. Koonti ei julkaise eikä tee Vercel-muutoksia.
- **Vahvistettu:** GitHub Actions run **339**, commit e79a9602664955de4d10ffac6d325e1f52cb22ed: **50/50 testiä**, syntaksitarkistukset, QA01b **145/145** resurssia, 0 puuttuvaa, 0 ulkoista resurssia ja 0 koonnin verkkohakua. Integroitu koonti tulosti PUPU-INTEGRATION01 PASS ja PUPU_INTEGRATED_QA_BUILD_PASS.
- **Avoinna:** selain-/puhelinvisuaalinen hyväksyntä, tekstuurikuvien näytteistys, GPU-skinning Pupupelin pelirenderöijässä ja aktiivisen Pupun runtime-vaihto. Nykyistä aktiivista hahmoa, tallennuksia, tuotannon aloitussivua tai tuotantoa ei muutettu.
- **Seuraava CP05i:** visuaalinen selain-/puhelintarkistus ennen GPU-skinningin ja aktiivisen peliruntime-kytkennän toteutusta.


### CP05i – yhteinen mesh varsinaisissa Liitutaulun ja Pupupelin versioissa – 2026-12-06

- Liitutaulun pupun hahmokirjastoon lisätty toiminto rakentaa ja tallentaa yhteinen mesh-paketti PUPU-01/02/03/04/07-lähteistä. Tallennus tarkistetaan sopimusta vasten ja lukemalla takaisin; edellinen paketti jää palautusavaimeen.
- Liitutaulun paneelissa on nyt myös mesh-vertailun avaus sekä edellisen paketin palautus.
- Pupupelin varsinaiseen game.js-renderöintiin lisätty yhteisen mesh-paketin lataus ja WebGL-piirto. Peli käyttää validoitua Liitutaulun tallennusta tai rakentaa PUPU-01–07-varapaketin. Virhetilanteessa vanha ellipsoidimalli jää käyttöön.
- PUPU-ANIM-01/22:n animaatiokanavat muuntuvat yhteisiksi nivelmatriiseiksi; CPU-skinning päivittää mesh-puskureita noin 30 Hz:n enimmäistaajuudella. Pelin ohjaus ja kamerakäyttäytyminen jätettiin ennalleen.
- Liitutaulun tallennus- ja Pupupelin storage-kuuntelupolku mahdollistaa saman alkuperän välilehtien välisen mesh-version päivityksen. Paketti on localStorage-pohjainen, joten synkronointi ei ulotu eri selaimiin tai laitteisiin.
- **Vahvistettu:** GitHub Actions run **374** (push) ja **375** (pull request), commit `d2edd429667bed6405ab2c542554bfc61455c359`: **57/57 testiä**, syntaksitarkistukset, QA01b **145/145** resurssia, 0 puuttuvaa, 0 ulkoista resurssia ja 0 koonnin verkkohakua. Integroitu QA-koonti läpäisi.
- **Avoinna:** selain-/puhelinvisuaalinen QA, mobiilin ruudunpäivitys, pinnan saumattomuus sekä D16ZR:n erikseen käsin muokattujen osien siirto uuteen mesh-pakettiin. UV-kuvatekstuurien näytteistys ei ole vielä käytössä.
- Tuotantoa, aktiivisia tallennuksia tai jaettua aloitussivua ei muutettu; Vercel-julkaisua ei tehty.
- **Seuraava CP05j:** selain-/puhelintestaus, D16ZR-osamuutosten turvallinen mesh-siirto ja hyväksynnän jälkeen ketun ja käärmeen jatkuvan mesh-verkon migraatio.


### CP05j – D16ZR:n muokattu geometria yhteiseen mesh-pakettiin – 2026-12-06

- Liitutaulun D16ZR-kirjaston tallennetut osat muunnetaan pelikoordinaatistoon ja rekonstruoidaan yhteisen mesh-generaattorin XYZ-pintalähteeksi. Muutettu osa ei jää pelkäksi vanhan ellipsoidiesityksen tallennukseksi.
- Materiaalit rabbit-fur, rabbit-cream, rabbit-pink, rabbit-dark ja rabbit-white säilyvät yhteisen mesh-paketin turkki-, vaalea turkki-, sisäkorva-/nenä-, silmä- ja valokorostusmateriaaleina.
- D16ZR:n tallennus rakentaa ja tallentaa yhteisen mesh-paketin automaattisesti. Jos mesh-rakennus epäonnistuu, edellinen mesh-paketti säilyy eikä Pupupeliä vaihdeta osittaisella mallilla.
- Pupupeli käyttää olemassa olevaa D16ZR-kirjastoa myös ensikäynnistyksessä, jos yhteistä mesh-pakettia ei ole vielä luotu.
- Lähdetesti muuttaa yhden oikean Liitutaulun Pupun osan XYZ-pisteitä, muuntaa kirjaston pelikoordinaatistoon, rakentaa mesh-paketin ja tarkistaa animaatiodeformaation.
- **Vahvistettu:** GitHub Actions run **396** (push) ja **397** (pull request), commit `658516ac0166ec6cf60b52028eddf1504e73f058`: **59/59 testiä**, syntaksitarkistukset, QA01b **145/145** resurssia, 0 puuttuvaa, 0 ulkoista resurssia ja 0 koonnin verkkohakua. Integroitu QA-koonti läpäisi.
- **Avoinna:** selain-/puhelinvisuaalinen hyväksyntä, materiaalirajojen ja nivelten visuaalinen tarkistus sekä mobiilisuorituskyky. Tuotantoa ei muutettu.
- **Seuraava CP05k:** visuaalinen QA muokatulla pupumallilla ennen GPU-skinningin viimeistelyä ja ketun/käärmeen yhteiseen mesh-migraatioon siirtymistä.

### CP06a – yhteisen 3D-oliogallerian luokkamalli – 2026-12-06

- Käyttäjän hyväksymä laajennus: hahmogalleriasta tehdään yhteinen 3D-olio- ja sisältögalleria. Luokat erotetaan toisistaan: elävät ohjattavat hahmot, kulkuneuvot, kiinteät esineet, itsenäiset ympäristöhahmot ja kootut ympäristöt.
- Luokkien ensimmäiset esimerkit: Pupu/Kettu/Käärme/Lohikäärme/Taikuri/Avustaja (elävät hahmot), UFO (kulkuneuvo), Hai (ympäristöhahmo), Haiallas (ympäristö).
- Lisätty games/astral-chase/shared-object-catalog.mjs. Versioitu astral.object.v1-deskriptori määrittää pysyvän tunnisteen, mallin version, luokan, kyvyt, liikkumistavan, ohjaustavat, fysiikan, geometriareferenssin sekä tarvittaessa rigin, materiaalipaketin ja ympäristön sisältöviitteet.
- Geometriaa, luurankoa, materiaaleja tai tekstuureja ei kopioida uuteen luokkamalliin: deskriptori viittaa olemassa olevaan yhteiseen mallipakettiin. Näin ajoneuvoa ei pakoteta biologiseksi hahmoksi eikä haiallasta yksittäiseksi hahmoksi.
- Validaattori sulkee pois mm. ajoneuvon lentotilan väärästä luokasta, ohjattavaksi merkityn staattisen esineen, puuttuvat mallireferenssit, virheelliset ohjaustavat ja virheelliset ympäristön sisältöviitteet.
- Lisätty shared-object-catalog.test.mjs. Testit kattavat elävän hahmon, vapaasti lennettävän UFO-tyyppisen ajoneuvon, kiinteän esineen, kootun ympäristön sekä virheelliset luokka-/kyky-yhdistelmät.
- Yhteinen oliokatalogimoduuli lisätty myös itsenäisen koonnin jaettujen tiedostojen listaan; koontisopimustesti varmistaa sen mukanaolon ja lähdemoduulin sisällön.
- GitHub Actions push run **408** ja pull request run **409** läpäisivät: **66/66 testiä**, syntaksitarkistukset, QA01b **145/145** resurssia, 0 puuttuvaa, 0 ulkoista resurssia, 0 koonnin verkkohakua. Integroitu QA-koonti tulosti PUPU_INTEGRATED_QA_BUILD_PASS.
- **Rajaus:** tämä vaihe ei vielä rekisteröi olemassa olevia hahmoja, muuta Pupupelin runtimea, toteuta UFO:n lentoa eikä lisää Taikuria, Avustajaa, Haita tai Haiallasta aktiivisiin peliversioihin. Ei selain-/laite-QA:ta eikä tuotantojulkaisua.
- **Seuraava rajattu vaihe CP06b:** versionhallittu gallerian rekisteri, jossa on yksilöllinen ID, malliversio, hyväksytyn version valinta ja palautus. Ensin rekisteröidään vain Pupu testitietueena; muita kohteita ei vielä siirretä.
- Työ pysyy kehityshaarassa. Tuotantoa, tuotantolinkkiä, julkaisuhaaraa, mergeä tai Vercel-julkaisua ei muutettu.


## 8. Yhteinen 3D-oliogalleria — CP06

CP06 laajentaa hahmokirjaston yhteiseksi 3D-olio- ja sisältögalleriaksi. Luokat pidetään erillään: elävät hahmot, kulkuneuvot, kiinteät esineet, itsenäiset ympäristöhahmot ja kootut ympäristöt. UFO on ajoneuvo, Hai ympäristöhahmo ja Haiallas ympäristöpaketti. Taikuri ja Avustaja ovat eläviä hahmoja.

- **CP06a valmis:** `shared-object-catalog.mjs` määrittää viisi olioluokkaa ja validoi kykyjen, liikkeen, ohjaustapojen, fysiikan sekä malliviitteiden yhteensopivuuden. GitHub Actions 408/409 läpäisi 66/66 testiä ja integroidun QA-koonnin.
- **CP06b valmis:** `shared-object-registry.mjs` lisää pysyvät oliotunnisteet, versioidut ehdokas-/hyväksytty-/vanhentunut-tilat, sisältötarkisteet, yhteensopivuusehdon, hyväksytyn version haun ja palautuksen. GitHub Actions run 420 passed 78/78 tests, syntax checks and the integrated QA build (145/145 local resources; zero missing/external resources or build network fetches). Pupu on ensimmäinen rekisteröity ehdokas (`astral-pupu`), ei vielä hyväksytty aktiivinen versio. Rekisteri ei muuta Pupupelin renderöijää.
- **CP06c valmis:** rekisteriin kytketään oikea `astral.character.shared-mesh.pupu.v1`-paketti vain erillisellä Liitutaulun ehdokastoiminnolla. Koko mesh/rig/material/skin-sopimus validoidaan, rekisteri tallentaa asset-viitteen ja tarkisteen, ja myöhempi muuttuminen havaitaan. Sama sisältö ei rekisteröidy kahdesti; muuttunut sisältö saa seuraavan galleriaversion. Ehdokas ei hyväksy eikä aktivoi mallia eikä muuta pelin renderöijää. GitHub Actions run 437: 84/84 testiä, 145/145 resurssia, ei puuttuvia/ulkoisia resursseja tai build-verkkohakuja; integroitu QA-koonti läpäisi.
- **CP06d käynnissä:** Kettu on ensimmäinen siirrettävä hahmo. CP06d-A kartoitti XYZ-rengaslähteen. CP06d-B lisää kolmioidun pintaverkon rakentajan ja testit; lähdekoordinaatit, reunat, nivel- ja materiaalitiedot säilyvät erillään uudesta pintaverkosta. Kettu ei vielä ole aktiivinen pelihahmo eikä hyväksytty galleriamalli. CP06d-B CI run 463: 92/92 testiä, 145/145 resurssia, ei puuttuvia/ulkoisia resursseja eikä koonnin verkkohakuja. Pintageneraattori tuottaa tässä vaiheessa erilliset ellipsoidipohjaiset kolmio-osat, ei vielä yhtä anatomisesti jatkuvaa koko hahmon pintaa tai yhteisen sopimuksen rig-painotettua pakettia. Käärme ja Lohikäärme odottavat Ketun erillisen vaiheen valmistumista.
- **CP06e:** Taikuri ja Avustaja kartoitetaan ja rekisteröidään, kun niiden geometria-, rig- ja materiaaliviitteet ovat kelvolliset.
- **CP06f:** ajoneuvojen yleinen ohjauskykysopimus ja UFO:n vapaa XYZ-lento Pupupelissä.
- **CP06g:** Hai itsenäisenä ympäristöhahmona ja Haiallas koottuna ympäristönä.
- **CP06h:** kaikkien luokkien riippumattomat buildit, palautus-, selain- ja laitetestit.

Jokainen tarkastuspiste pidetään pienenä. Ehdokas ei korvaa hyväksyttyä mallia, automaattinen testi ei ole visuaalinen hyväksyntä, eikä CI tai rekisteröinti julkaise tuotantoon. Tuotanto, merge, alias ja Vercel-julkaisu pysyvät erillisen käyttäjän hyväksynnän takana.


## Kaikkia hahmoja ja objekteja koskeva yhteinen hyväksymisehto (2026-12-06)

Kaikkien hahmojen ja objektien kohdalla säilytetään muokattava lähdegeometria ja sen tunnisteet, mutta yhteiseen galleriaan ei hyväksytä pelkkää piste-/rengas-/ellipsoidiesitystä: tarvitaan validoitu kolmioitu pintaverkko, normaalit, UV:t ja materiaaliviitteet. Hahmoilta tarkistetaan lisäksi rig, nivelhierarkia, painotukset ja animaatiosidokset. Ajoneuvoilta, kiinteiltä objekteilta ja ympäristöiltä tarkistetaan niiden omat liike-, fysiikka- ja rakennemäärittelyt ilman tarpeetonta biologista rig-vaatimusta. Jokainen malli käsitellään erillisenä tarkastuspisteenä; automaattitestit, visuaalinen laite-QA ja hyväksyntä ovat erillisiä. Muunnos ei saa hävittää Liitutaulussa tehtyjä muutoksia eikä ehdokas korvata hyväksyttyä versiota automaattisesti.


### CP06d-C – Kettu yhteisen hahmosopimuksen sovitin – 2026-12-06

- Lisätty `games/astral-chase/fox-shared-character-adapter.mjs`. Sovitin ottaa syötteeksi Liitutaulun tallennetun Kettu-kirjaston, muodostaa pintaverkot uudelleen tallennetuista XYZ-pisteistä ja tuottaa yhteisen hahmosopimuksen mukaisen paketin.
- Muokattava lähdegeometria säilyy paketissa osatunnisteineen, pisteineen, reunoineen, nivel-/vanhempisidoksineen ja materiaaleineen. Runtime-meshissä on kolmioindeksit, normaalit, UV:t ja normalisoidut 1–2 nivelpainotusta verteksiä kohti.
- Mukana on yli 40 nivelen hierarkia ja lähdeversion tarkiste. Testi varmistaa, että Liitutaulun XYZ-muutos siirtyy uuden mesh-paketin koordinaatteihin.
- **Ei vielä hyväksytty:** adapterin bind-asennot ovat osakeskipisteisiin perustuva ensimmäinen siirtomalli, eivät lopullinen nivelkiertojen bind-ratkaisu. Ketun nykyiset liikkeet ovat proseduraalisia eikä yhteisiä animaatiokanavia ole vielä sidottu (`animationReady:false`). Osapinnat eivät muodosta yhtä saumattoman jatkuvaa anatomista pintaa.
- Uusi sovitin ja testit lisätty itsenäiseen QA-koontiin sekä CI:n testaus- ja syntaksitarkistuksiin. Ehdokasta ei rekisteröidä eikä aktivoida vielä. Tuotantoa ei muuteta.
- Seuraava vaihe CP06d-D: ratkaise todellisten bind-asentojen, nivelkiertojen ja animaatiokanavien muunnos; arvioi jatkuvan anatomisen pinnan rakentaminen ennen rekisteröintiporttia.

- **CI-vahvistus CP06d-C:** GitHub Actions run **474**, commit `266f962abece89ffff57a88669773a2fcf0ece51`: **97/97 testiä**, syntaksitarkistukset ja integroitu QA-koonti läpäisivät. QA01b: 145/145 resurssia, 0 puuttuvaa, 0 ulkoista, 0 build-verkkohakua. Ei tuotantojulkaisua.


### CP06d-D – Kettu: bind-asennon ja nivelkehysten tarkennus – 2026-12-06

- Pintageneraattori tuottaa jokaiselle Kettu-osalle keskipisteen, ortonormaalit akselit ja mitat sisältävän pintakehyksen.
- Yhteinen sovitin johtaa nivelten maailmakehykset näistä tallennetusta XYZ-geometriasta uudelleen muodostetuista pintakehyksistä. Lapsinivelten paikalliset bind-asennot lasketaan vanhemman kehyksen suhteen.
- Käänteiset bind-matriisit lasketaan todellisista nivelkehyksistä. Testit tarkistavat matriisin ja käänteisen tulon identiteetiksi sekä nivelkiertojen kvaternionien normalisoinnin.
- Tämä korvaa CP06d-C:n alustavan siirtomatriisimallin. Se ei vielä ole valmis yhteinen GPU-skinning tai animaatioiden runtime-sidonta.
- Animaatiokanavat ovat edelleen tyhjät; Ketun nykyiset liikkeet ovat proseduraalisia. Seuraava vaihe on näytteistää olemassa olevat liikkeet yhteiseksi nivelkanavamuodoksi.
- Kettu muodostuu yhä erillisistä ellipsoidipinnoista, ei yhdestä saumattomasta anatomisesta pinnasta. Ei rekisteröintiä, hyväksyntää, runtime-vaihtoa tai tuotantojulkaisua.

- **CI-vahvistus CP06d-D:** GitHub Actions run **483**, commit `bdbafd664480f37247cc9a87b6d203b6a86a3e8a`: **97/97 testiä**, syntaksitarkistukset ja integroitu QA-koonti läpäisivät. QA01b: 145/145 resurssia, 0 puuttuvaa, 0 ulkoista, 0 build-verkkohakua. Ei tuotantojulkaisua.


### CP06d-E – Kettu: proseduraalinen animaatiodata yhteiseen sopimukseen – 2026-12-06

- Lisätty Foxin olemassa olevasta proseduraalisesta rigistä näytteistävä moduuli. Se muodostaa idle-, walk-, trot-, run-, jump- ja eat-klipit sekä viisi ilmetilaa.
- Klippien jokainen näyte sisältää kaikkien nivelten sijainti- ja kiertokanavat. Näytteet retargetoidaan bind-local-matriisien kautta, joten neutraalin animaation aloitusnäytteen on vastattava muokatun lähdemallin bind-asentoa.
- Animaatiodata pakataan niveljärjestykseen sidotuiksi taulukoiksi; sopimusrajan 1,5 MB ylitys estetään testillä.
- **Ei vielä runtime-animaatio:** Pupupelin klippitoistoa tai GPU-skinningiä ei ole kytketty. `runtimePlaybackReady:false`. Kettua ei rekisteröidä eikä aktivoida. Pintaverkko koostuu yhä erillisistä osapinnoista.
- CI run **512**, commit `2ba34c4238a925743dec51653ed944427d5efcc1`: **98/98 testiä**, syntaksitarkistukset ja integroitu QA-koonti läpäisivät. QA01b 145/145 resurssia, 0 puuttuvaa, 0 ulkoista, 0 build-verkkohakua. Ei tuotantojulkaisua.
- Seuraavaksi toteutetaan vain runtime-deformaation ja animaatiotoiston esikatselu/testaus; käyttöönotto odottaa visuaalista ja laitetestausta.

- **Uusimman kooditilan CI-vahvistus:** GitHub Actions run **514**, commit `2f0a6b97b01ac96d53f26a83743281dad1a09d3a`: **98/98 testiä**, syntaksitarkistukset ja integroitu QA-koonti läpäisivät. QA01b 145/145 resurssia, 0 puuttuvaa, 0 ulkoista, 0 build-verkkohakua. Ei tuotantojulkaisua.


### CP06d-F – yhteinen animaation näytteistys ja CPU-deformaatio Pupupelin pääajossa – 2026-12-06

- Lisätty yleiskäyttöinen `games/astral-chase/shared-character-animation-runtime.mjs`. Se näytteistää yhteisen sopimuksen kompaktit animaatioklipit, interpoloi sijainnit ja kiertotiedot (kvaternionien SLERP), laskee nivelhierarkian maailmamatriisit ja käänteisiin bind-matriiseihin perustuvat skin-matriisit.
- Sama moduuli deformoi kolmioverkon kärjet ja normaalit nivelpainotusten perusteella. Lähdepakettia ei muuteta; virheelliset klipit, puuttuvat nivelmatriisit ja virheelliset painotukset pysäyttävät käsittelyn virheeseen.
- Pupupelin pääajon `game.js` lataa yhteisen runtime-moduulin ja tarjoaa rajatun `evaluateSharedCharacterAnimation`-rajapinnan. Nykyisten aktiivisten hahmojen ohjausta tai renderöintiä ei vaihdettu, eikä hyväksymätöntä Kettua aktivoida automaattisesti.
- Testit tarkistavat bind-pose-matriisien identiteetin, muuttumattoman lähdegeometrian, kävelyklipin todellisen verteksideformaation, interpoloinnin, silmukoinnin ja virhetilanteet.
- **CI-vahvistus CP06d-F:** GitHub Actions run **525**, commit `850b16881b145471a1248a54aada1bdd6618bd1b`: **103/103 testiä**, syntaksitarkistukset ja integroitu QA-koonti läpäisivät. QA01b: 145/145 resurssia, 0 puuttuvaa, 0 ulkoista, 0 build-verkkohakua. Integroitu QA-koonti sisältää nyt 21 jaettua hahmo-/runtime-moduulia. Ei tuotantojulkaisua.
- **Avoinna:** selain-/puhelinvisuaalinen QA, WebGL-kolmioverkon piirtäjä, hyväksytyn version rekisteröinti ja Ketun liittäminen varsinaiseen hahmovalintaan. Nykyinen CPU-deformaatio on testattu automaattisesti, ei visuaalisesti.
- Seuraava CP06d-G: toteuta yhteisen kolmioverkon WebGL-renderöintipolku ja kytke se Pupupelin pääajoon hyväksytyn galleria-version kautta. Ehdokasta ei saa käyttää pelissä ennen hyväksyntäporttia.


## CP06d-G – nykyisen reaktorikammion WebGL-moottorin yhteiskäyttö (2026-12-06)

Käyttäjän päätös: Pupupeliin ei rakenneta uutta WebGL-moottoria eikä erillistä kamerajärjestelmää. Käytetään nykyistä reaktorikammion WebGL-renderöijää ja sen 3D-tilan kameran ohjauslogiikkaa mahdollisimman tehokkaasti.

Lähdekooditarkastuksessa moottori löytyi palautetun reaktorin tiedostoista reactor-source/recovered/reaktori/index.html.part001 ja .part002. Se sisältää nykyisen shader-/GL-putken, kolmioiden piirron, matriisilaskennan, yhden alkuperäisen canvasin, 1–2 sormen kameran eleet, dynaamisen kohdistuksen, 3D-poiminnan ja gyro-tuen. AstralF2WNative osoittaa jo käytännössä lisäpiirtopassin mallin samalla GL-kontekstilla ja shaderilla ilman uutta canvasia.

**Arkkitehtuurikorjaus:** renderer ja kamera ovat vielä inline-skriptin sisäisiä. Koska Pupupeli ja reaktori ovat eri sivuja, niiden WebGL-kontekstia ei voi jakaa suoraan. Nykyinen moottori modularisoidaan hallitusti yhdeksi yhteiseksi koodipoluksi, jota molemmat sivut käyttävät. Kummallakin sivulla on oma selaimen vaatima GL-konteksti, mutta moottori, shader-perusta, kameraohjaus ja renderöintisopimus ovat samat. Tämä ei ole uuden moottorin rakentamista.

Vaiheet: G1 moottorin ja kameran rajapinnan kartoitus ja reaktorin regressiobaseline; G2 nykyisen renderer-/camera-ytimen modulaaristaminen ilman toiminnallista uudelleenkirjoitusta; G3 eristetty objektien piirto-pass; G4 Pupupelin kytkentä samaan renderöijään ja kameraytimeen; G5 yhteisten meshien ja jo testatun CPU-skinnaus-runtime-toiston kytkentä; G6 selain-, mobiili-, konteksti- ja reaktoriregressiotestit.

Nykyinen CP06d-F animaation runtime jää käyttöön. Sen CPU-deformaatio syöttää ensimmäisen version dynaamisia vertex-/normal-puskureita. GPU-skinning on mahdollinen myöhempi optimointi vain nykyisen shaderin laajennuksena, jos suorituskykymittaus sitä edellyttää. Hahmopassi ei saa muuttaa reaktorin laskentaa, fysiikkaa, poimintaa, BVH:tä, leikkaustasoja eikä alkuperäistä mesh-listaa.

Kameran nykyinen yhden sormen orbit, kahden sormen zoomaus/pan, kohdepisteen säilytys zoomissa, valinta, dynaaminen kohdistus, gyro ja palautus säilytetään ja testataan. Pupupelin kamera ja hahmon liike pysyvät erillisinä ohjauskerroksina; lohikäärmeen lentosuunta käyttää kamera-aimia vain erillisessä lentotilassa.

Tila: lähdekoodin kartoitus valmis; modulaaristamista, yhteistä renderöintipassia tai Pupupelin siirtoa ei ole vielä toteutettu. Ei visuaalista selain-/puhelin-QA:ta eikä tuotantojulkaisua. Seuraava konkreettinen työ on G1:n rajapinta- ja regressiobaseline, ei uuden rendererin kirjoittaminen.


## CP06d-G1 – nykyisen kammion WebGL-moottorin rajapintakartoitus (2026-12-06)

G1 lähdekartoitus on dokumentoitu tiedostoon `docs/ASTRAL-REACTOR-WEBGL-ENGINE-MAP-G1.md`. Reaktorin nykyinen renderer sijaitsee `reactor-source/recovered/reaktori/index.html.part001/.part002`: WebGL 1, alkuperäinen `reactor-3d-canvas-v0130`, `initGL()` shader-ohjelmineen, `gpuMesh()` position-/normal-buffereineen, nykyinen perspektiivi/lookAt/multiply-matriisipolku, kamera `azimuth/elevation/distance`, pointer-eleet, `pickPart()` raycast/BVH ja `AstralCP198DynamicCamera`. Renderöintikierros käyttää `requestRender()`-RAF-yhdistelyä ja `resize()` DPR-/pikselibudjettia.

Nykyinen `AstralF2WNative` on konkreettinen lisäpiirtopassi: käyttää samaa canvasia, GL-kontekstia, shaderia, MVP:tä ja renderöintikierrosta; lisäpuskurit pidetään erillään reaktorin scene-listasta ja fysiikasta. Tätä käytetään hahmo-/objektipassin mallina.

Pupupelissä on edelleen oma WebGL 1 -konteksti, shader, bufferit ja render loop. Moottoria ei ole vielä yhteiskäytössä. Reaktorin shaderissa on tällä hetkellä position/normal-attribuutit mutta ei yleistä UV-/tekstuurinäytteistystä. GL-konteksti ja kameran sulkeuman sisäinen tila eivät ole sivujen välillä suoraan jaettavissa.

Toteutusvaatimus: nykyinen renderer-/camera-ydin modularisoidaan yhdeksi lähdekoodiksi, jota sekä reaktori että Pupupeli käyttävät omissa sivukohtaisissa GL-konteksteissaan. Ei kopioitua toista moottoria. Seuraava vaihe G2 eriyttää nykyisen moottorin ytimen reaktorin toiminnallisuutta muuttamatta; sen jälkeen G3 lisää yleisen mesh/material-passin ja G4 siirtää Pupupelin samaan runtimeen. UV-tekstuurit, alpha/culling, GL-tilan turvallinen palautus, kontekstin menetys/palautus ja täysi mesh-/materiaalirajapinta ovat tunnistetut laajennukset. CP06d-F CPU-skinnaus-runtime pysyy ensimmäisenä deformaatioratkaisuna.

Tila: G1 kartoitus valmis, ei vielä rendererin siirtoa, Pupupelin moottorinvaihtoa, visuaalista selain-/puhelin-QA:ta tai tuotantojulkaisua. Reaktorin nykyinen toiminta ja tuotanto säilytetään.


## 9. CP06d-G2 – reaktorin nykyisen WebGL-moottorin yhteiskäyttö (2026-12-06)

G1:n jälkeen tehty rakennuspolun ja iframe-/lisäpiirtorajapinnan tarkempi tarkistus on kirjattu dokumenttiin [ASTRAL-REACTOR-WEBGL-ENGINE-G2A.md](./ASTRAL-REACTOR-WEBGL-ENGINE-G2A.md).

- **G2A valmis:** reaktorin todellinen build-ketju on jäljitetty `build.mjs` → `qa02-repeatable.mjs` → `qa02.mjs` → `reactor-source/qa-final.cjs` → `dist/reaktori/index.html`. Muutokset on tehtävä palautetun lähteen/patch-ketjun kautta, ei vain `dist`-tiedostoon.
- **Tärkeä korjaus aiempaan oletukseen:** `AstralF2WNative` on nykyisellään viivapohjainen X-ray-lisäpassi, ei yleinen kolmioverkko-/hahmopiirturi. Se odottaa `AstralF2WGeometry.prepare`-toimintoa, jonka tarjoajaa ei löytynyt aktiivisesta tiedostopuusta tai reaktorin manifestista. Sitä ei saa pitää valmiina hahmojen tuontirajapintana.
- **Kamera:** alkuperäinen orbit/pinch/pan-elepolku on reaktorin canvasissa. `AstralCP198DynamicCamera` tarjoaa tilanluvun ja resetin, mutta ei yleistä julkista kameran asetusrajapintaa.
- **Iframe-havainto:** Liitutaulun K04X käyttää sama-origin iframe-mallia, mutta sen nykyinen URL osoittaa juureen `/?astralEmbedded=K04X`, jonka rakennettu dokumentti on aloitussivu. Reaktoricanvasta ei löydy siitä. K04X:n ajonaikaista toimivuutta ei ole vahvistettu; reaktorireitti `/reaktori/` on testattava erikseen.
- **Päivitetty tavoite:** Pupupeli käyttää mahdollisuuksien mukaan reaktoridokumentin iframe-hostia, jolloin alkuperäinen GL-konteksti, shader, kamera ja renderöintikello ovat aidosti käytössä. Pelilogiikka/fysiikka jää Pupupeliin. Reaktorin sulkeumaan tehdään rajattu yleinen kolmioverkko-/materiaalipassi, joka ei muuta reaktorin scene-listaa, fysiikkaa eikä BVH-poimintaa.
- **G2B seuraavaksi:** toteuta ensin alkuperäiseen renderer-sulkeumaan erillinen testikolmion piirtävä rajapinta ja sen turvallinen resurssienhallinta. Älä vielä kytke Pupupelin koko peliä tai poista vanhaa rendereröijää.
- Selain-/puhelin-QA: tekemättä. Tuotanto: muuttamaton.

Tämä tarkennus korvaa G1-dokumentin aiemman oletuksen siitä, että renderer pitäisi ensisijaisesti eriyttää sivujen yhteiseksi moduuliksi. Käytetään ensin alkuperäistä moottori-instanssia iframe-hostin kautta, koska se säilyttää myös nykyisen kameran todellisen toteutuksen eikä vaadi rinnakkaista renderer-koodia.


## 1.2 Susi – neljäs hahmo, ensimmäinen toteutuscheckpoint (2026-12-06)

Susi lisätään yhteiseen hahmogalleriaan neljäntenä nelijalkaisena hahmona. Hyväksytty ulkoasun suunta käyttää käyttäjän toimittamaa muotokuvaa vain tyylillisenä viitteenä: harmaasävyinen susi, vahvempi kulmakarvojen muoto ja selkeä harmaa partamainen leukaturkki. Hahmo ei käytä valokuvaa tekstuurina.

- Nykyiset lähdetiedostot: `games/astral-chase/wolf-rig.mjs` ja `games/astral-chase/wolf-character.mjs`.
- CP-WOLF-01 lisäsi erillisen kolmioverkon muodostajan `wolf-gallery-mesh.mjs`, joka säilyttää muokattavan XYZ-ohjegeometrian ja tuottaa osakohtaiset verteksit, normaalit, UV:t ja kolmiot.
- Suden rigissä on nelijalkainen nivelhierarkia, korvat, raajat, häntä ja kasvojen osat. Muotokuvasta johdettu partamainen leukaturkki on lisätty omana materiaalinaan.
- `wolf-character.test.mjs` sisältää rig-, materiaalikytkentä-, UV-/kolmioverkko- ja virheellisen lähdegeometrian testit.
- **Avoinna:** testejä ei ole vielä ajettu tässä työvaiheessa; WebGL-piirtäjän kytkentä, yhteisen hahmorekisterin hyväksytty rekisteröinti, jatkuva anatominen pintaverkko sekä selain- ja laite-QA puuttuvat. Nykyinen osakohtainen ellipsoidipintojen muodostus on välivaihe, ei hyväksytty lopullinen anatominen pinta.
- Tuotantoa ei muuteta. Susi pysyy kehityshaaran kokeellisena hahmona, kunnes kaikki sopimus-, renderöinti- ja visuaaliset tarkistukset on hyväksytty.


## 1.3 Ihmissusi – CP-WOLF-02 (2026-12-06)

Käyttäjän hyväksymä suunta: sudesta tehdään pystyasennossa liikkuva ihmissusi, jonka kasvojen tyyli ottaa viitteitä käyttäjän toimittamasta muotokuvasta. Kuvaa ei käytetä suoraan tekstuurina eikä siitä kopioida valokuvapintaa.

- `wolf-rig.mjs`: lisätty valittava `form: "werewolf"` -rig. Se sisältää pystyn lantio–selkäranka–rintakehä–kaula–pää-ketjun, olkavarret, kyynärpäät, kyynärvarret, kädet, sormikynnet, reidet, polvet, kintereet, nilkat, jalat, varvaskynnet ja hännän.
- Ihmissuden jalat käyttävät digitigrade-/kintere-rakennetta; hahmon kädet ja kynnet ovat erillisiä nivelhierarkian osia.
- `wolf-character.mjs`: `buildWolfCharacter({form:"werewolf"})` palauttaa nimen `Astralin ihmissusi` ja humanoidisen rig-tyypin metatiedon. Nelijalkainen susimuoto säilyy erillisenä oletusmuotona.
- `wolf-character.test.mjs`: lisätty testi pystyrungolle, nivelten vanhemmille, kintereille, kynsille ja muodon materiaalille.
- **Testaus ei ole vielä ajettu.** WebGL-renderöinti, saumaton anatominen pintaverkko, galleriaan rekisteröinti sekä selain-/laite-QA ovat edelleen avoimia. Nykyinen ohjegeometriaan perustuva osakohtainen pintamuodostus ei vielä ole valmis ihmissuden lopullinen malli.
- Tuotanto pysyy koskemattomana; CP-WOLF-02 on kehityshaaran toteutus.


## 1.4 Taikuri-ihmissusi Pupupelin hahmoksi – CP-WM-01 (2026-12-06)

Yhdistetty hahmo lisättiin Pupupelin kehityshaaraan uutena valittavana hahmona. Taikurin lähtökohtana käytetään Liitutaulun olemassa olevaa D16V/D16ZB-hahmodesignia; ihmissuden pohjana käytetään CP-WOLF-02:n pystyrunkoista digitigrade-rigiä.

- Uusi lähde: `games/astral-chase/werewolf-magician-character.mjs`.
- Yhdistää ihmissuden pään, leukaturkin, kädet, kynnet, digitigrade-jalat ja hännän taikurin kaapuun, viittaan, hattuun, kultakoristeisiin sekä oikeaan käteen sidottuun taikasauvaan ja valopalloon.
- Lisää oman hahmotunnisteen `astral-werewolf-magician`, oman materiaalijoukon ja Pupupelin living-character-descriptorin.
- Hahmogallerian rekisteröinti luo vain `candidate)-version. Se ei hyväksy tai aktivoi mallia automaattisesti.
- Pupupelin `index.html) sisältää uuden Taikuri-ihmissusi-valinnan. `game.js) lataa hahmon omasta moduulista, muuntaa sen nykyiseen pelin osapohjaiseen piirtoformaattiin ja lisää liikkumis-/hyppykyvyt. `actor-simulation.mjs) sisältää sille oman pelaajatilan.
- Testit: `werewolf-magician-character.test.mjs` tarkistaa rungon, lisäosien nivelvanhemmat, materiaalit, pelihahmodescriptorin ja ehdokasrekisteröinnin.
- **Avoinna:** testejä ei ole ajettu tässä työvaiheessa eikä selain-/puhelin-QA:ta ole tehty. Nykyinen Pupupelin piirtopolku muuntaa ohjegeometrian ellipsoidiosiksi; tämä ei vielä ole yhtenäinen anatominen ihmissusi-/kaapukolmioverkko eikä vahvista lopullista ulkonäköä. Liitutaulun suora muokkaushandoff tälle uudelle yhdistelmälle ei ole vielä kytketty.
- Tuotantoa ei muuteta. Hahmo on kehityshaaran valintapolussa, mutta sitä ei merkitä tuotannossa julkaistuksi tai hyväksytyksi.
