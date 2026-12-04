# ASTRAL / FUSION 2 – elävä tiekartta

Versio 3.69 · 05.12.2026
Tämä on yhteinen, jatkuvasti täydennettävä tavoitteiden ja prioriteettien lähde. Ei julkaisu- tai toteutuslupa sellaisenaan.

## AI-ROADMAP-PRIORITY01 – nykyinen työjärjestys (05.12.2026)

Oppimiskaari / ikäryhmäkohtainen opetuspolku (myös 3-vuotiaasta alkaen) säilyy pitkän aikavälin tavoitteena, mutta sitä EI toteuteta eikä suunnitella yksityiskohtaisesti ennen kuin Astralissa on valmis, toimiva ja opetettava kokonaisuus.

**Yksi aktiivinen kehityskokonaisuus kerrallaan. Nykyistä käynnissä olevaa korjaus-/testikokonaisuutta ei keskeytetä tämän päätöksen vuoksi.**

1. **Nykyisen AI-BRIDGE01 E-vaiheen varmennus:** jatka nykyisestä kokeiluhaarasta ja viimeisimmästä tarkistuspisteestä. Selvitä E4:n todellinen tila ja ratkaise ensin valikon avautumisen selainregressio; vasta sen jälkeen aja B3a/B3b/B3c hyväksytysti. E4:n Undo/Redo- ja paikallisen tallennuksen aiempi CI-näyttö on emuloidun Chromiumin tulos, ei fyysisen laitteen hyväksyntä. Fyysinen mobiili- sekä pysty-/vaakatestaus ovat avoinna.
2. **P0 maksuturva:** ennen ulkoisia/live-kutsuja varmista palvelinpuolen fail-closed-esto. Maksullinen kutsu vaatii kaksi erillistä nimenomaista hyväksyntää: (a) kustannusvaroitus ja hyväksyntä, (b) erillinen maksu- ja kulurajan vahvistus. Tavallinen AI-tehtävän hyväksyntä ei ole maksulupa. Ei automaattiveloituksia, uusimista eikä kulurajan ylitystä. Testaa negatiivisesti, että kutsu estyy ilman kumpaakin hyväksyntää. Tämä koskee kaikkia käyttäjiä, myös projektin omistajaa.
3. **Yhteinen Astral AI -ydin:** vasta E-vaiheen ja turvaporttien jälkeen määritä yhteinen rajapinta, kontekstin hallinta ja tehtävien ketjutus. AI-tilat (ohjattu / puoliautomaattinen / itsenäinen) ovat käyttäjän valittavissa; itsenäinen tila ei koskaan ohita maksuturvaa, käyttöoikeuksia, palautettavuutta tai tuotantojulkaisun hyväksyntää.
4. **Ensimmäinen käytännön AI-integraation peli: Pupu ja pako Observatoriossa (OBS-CHASE02).** Tee Astral Chasesta oikeasti pelattava, itsenäisesti toimiva kokonaisuus ja samalla ensimmäinen käyttäjälle näkyvä AI-integraation testikohde. AI toimii pelaajan erikseen kutsumana oppaana/neuvonantajana: se saa vain kyseisen pelaajan kyseisen pelisession rajatun tilan, antaa tilanteeseen sopivia vihjeitä ja voi ehdottaa vain pelin sallimia, validoituja toimintoja. Pelaaja hyväksyy ehdotukset; AI ei saa ohittaa pelisääntöjä eikä muuttaa tallennetta suoraan. Pelin on toimittava myös ilman AI:ta. Aloita paikallisella mockilla ja synteettisillä pelitiedoilla; oikea ulkoinen AI-yhteys vasta maksuttomuuden, tietosuojan ja erillisen hyväksynnän porttien jälkeen.
5. **Seuraava AI-muokkaus:** kun OBS-CHASE02:n AI-työnkulku ja eristystestit on hyväksytty, aloita Liitutaulusta rajattu 3D-mallin analyysi → muutosesitys → esikatselu → käyttäjän hyväksyntä → natiivin XYZ-komennon suoritus → Undo/Redo- ja paikallisen tallennuksen tarkistus. Alkuperäinen työ säilyy palautettavana; ei suoraa projektin kirjoitusta tai mielivaltaista koodin suoritusta.
6. **Laajennus:** vasta ensimmäisen toimivan ja testatun käyttötapauksen jälkeen laajenna samaa ydintä Reaktoriin ja Tarotiin. Observatorioon ei tehdä rinnakkaista AI-moottoria: OBS-CHASE02 käyttää samaa yhteistä Astral AI -ydintä.
7. **Oppimiskaari myöhemmin:** käynnistä ikäryhmäkohtaisen oppimisen suunnittelu vasta, kun vähintään yksi opetettava Astral-kokonaisuus toimii käytännössä. Kolmevuotiaiden käyttö edellyttää erillistä ikätasoista turvallisuus-, sisältö- ja aikuisen hallinnan suunnittelua.

**Säilyvät rajat:** ei live-kutsuja, API-avaimia, maksuja, tuotantoon vientiä tai tuotantoreittien muutoksia tämän tiekarttamerkinnän perusteella. Työ jatkuu erillisessä kehityshaarassa, pienet tarkistuspisteet kirjataan ja palautettavuus säilytetään. Julkaisu vaatii edelleen tarkan SHA:n erillisen hyväksynnän.




## OBS-CHASE02 – Pupu ja pako: Observatorion pelattava AI-integraation testipeli (05.12.2026)

**Tavoite:** Astral Chase toteutetaan Observatorion sisällä oikeaksi pelattavaksi peliksi, ei pelkäksi esittelyksi tai kuvalliseksi demoksi. Samalla se toimii ensimmäisenä kokonaisena, hallittuna AI-integraation käytännön testinä. Tämä muuttaa aiemman OBS-CHASE01-IDEA-suunnitelman toteutusjonossa priorisoiduksi suunnittelun ja eristetyn toteutuksen kohteeksi; se ei itsessään anna tuotantojulkaisulupaa.

### Pelin pelattava perussilmukka