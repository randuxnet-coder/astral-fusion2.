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
