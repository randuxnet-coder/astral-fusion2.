# Astral · purjekatamaraani ja rannikko

**Arkisto / testiaineisto, 2.12.2026.** Tämä haara on vain ladattavia projektitiedostoja varten. Älä yhdistä sitä sovelluksen pää- tai kehityshaaraan äläkä julkaise sitä Verceliin.

| Tiedosto | Sisältö | Tuleva paikka |
|---|---|---|
| [Astral-Purjekatamaraani.json](Astral-Purjekatamaraani.json) | Itsenäinen vene: 83 XYZ-osaa, 7 nivelrataa, 5 mekanismirataa ja 12 nimettyä magneettipisteiden ryhmää. Ei hahmoja. | Mallit → Objektit |
| [Astral-Rannikko-ja-jokisuu.json](Astral-Rannikko-ja-jokisuu.json) | Itsenäinen maasto: rannikko, avomeri, leveä jokisuu, mutka ja laituri. 625 pisteen korkeusverkko, vesi ja laituri erillisinä XYZ-osina. | Maastot |
| [Astral-Rannikko-ja-purjekatamaraani-online-koe.json](Astral-Rannikko-ja-purjekatamaraani-online-koe.json) | Korjattu ja ajettu yhteiskohtaus, 192 osaa, 12 sekunnin reitti. Vesilinja ja pysähdys laituriin nähden korjattu. Tämä vastaa viimeisintä Online Astral -näyttöä. | Omat projektit |

## Käyttö nyt

Lataa JSON alkuperäisenä tiedostona GitHubista. Avaa [Online Astral](https://astral-fusion2-alfa.vercel.app/) ja Liitutaulusta **Projekti → Tuo projekti → Omat projektit → Avaa**. Yhteiskohtauksen voi ajaa **Animoi**-toiminnolla. Nykyinen tuonti tallentaa kaikki kolme Omiin projekteihin. Tiedostot ovat Astralin natiiveja `astral.project.scene.d16zk.v1` -paketteja, eivät vielä AI-katalogimerkintöjä.

## Varmennettu ja avoin

- Veneen vienti ja uudelleentuonti säilyttivät geometrian, liikeradat ja magneettipisteet.
- Korjattu yhteiskohtaus avattiin ja ajettiin julkisessa Online Astralissa (lähde [7d0079f7](https://github.com/randuxnet-coder/astral-fusion2./commit/7d0079f70685d897c2008c89d3cbcb1a8e18966c)). Reitin reunavara testattiin 121 ajanhetkessä. Kyse on animaatiosta, ei vesifysiikasta tai reaaliaikaisesta ajo-ohjauksesta.
- Tulevan tyyppituonnin hyväksymistesti: vene menee objekteihin, maasto maastoihin ja yhteiskohtaus omiin projekteihin. Veneen tai maaston lisääminen ei saa korvata auki olevaa projektia. Säilytä XYZ, osat, nivelakselit, liikeradat ja magneettipisteet sekä testaa saman objektin toistuva tuonti ilman tunnisteristiriitoja.
- Ei fyysistä Galaxy A16 -testiä, AI-katalogiin kytkentää eikä tuotantojulkaisua tässä arkistossa.

## Toteutusohje: yhteinen objekti- ja maastokirjasto

**Vaatimus:** kaikki Astralin objektit ovat käytettävissä jokaisessa Astralin maastossa, ja jokaisen maaston voi ottaa käyttöön kohtauksessa sen nykyisistä objekteista riippumatta. Rakenna yksi yhteinen, paikallinen kirjasto. **Mallit → Objektit** ja **Maastot** ovat saman kirjaston näkymiä. Älä tee maastoille omia objektikopioita tai sidoksia. Kokonainen kohtaus kuuluu edelleen **Omat projektit** -kohtaan.

- Luokittele tuonti varmennetun tiedostotyypin, ei nimen, mukaan. Kirjastoon tuominen ja avoimeen kohtaukseen lisääminen ovat eri toimintoja. Lisää objekti avoimeen kohtaukseen sille valittuun XYZ-sijaintiin ilman, että maasto, muut objektit tai tallenteet korvautuvat.
- Lisää tai vaihda maasto ilman nykyisten objektien, geometrian, nivelten, magneettipisteiden, materiaalien ja liikeratojen häviämistä. Tarkista uuden pinnan korkeus ja reittien osumat esikatselussa; varoita tarvittaessa, mutta älä estä objektin käyttöä maaston tyypin vuoksi. Käyttäjä päättää siirrosta ja reitin muutoksesta. Peruuta jättää kohtauksen ennalleen.
- Käytä kirjastossa pysyvää tunnistetta ja versiota. Kun sama objekti lisätään kahdesti, anna kappaleille omat tunnisteet ja päivitä niiden sisäiset viitteet. Kirjaston alkuperäinen tiedosto ja kohtaukseen jo lisätyt kappaleet eivät muutu kirjastopäivityksen mukana.

**Hyväksymiskoe:** tuo katamaraani, FX7 ja nostosilta samaan objektikirjastoon sekä rannikko ja vuoristojoki maastokirjastoon. Lisää jokainen kolmesta objektista kumpaankin maastoon (3 × 2). Vaihda maasto molempiin suuntiin objektien ollessa paikallaan; tarkista säilyminen myös tallennuksen ja uudelleenavaamisen jälkeen. Lisää sama objekti kahdesti ja varmista, että niiden nivelet, magneettipisteet ja animaatiot viittaavat oikeaan yksilöön. Kokeile myös peruutusta. Yhteiskohtauksen JSON-tuonti säilyy ennallaan.

Tämä on kirjaston toteutusvaatimus, ei väite, että toiminto on jo käytössä Online Astralissa.

Tiedostojen tarkistussummat: [SHA256SUMS](SHA256SUMS).
