# GIT02 – 25.11.2026

## Uudet varmennukset
- Kiinnitetty lähde edelleen GIT01:n READY-esikatselu `dpl_CMLSH2qknwPbdvxN967CJFn1LXec` (476 luetteloitua tiedostoa, myös rakennustuotteita). Ei vaihdettu automaattisesti uusimpaan jonossa olevaan versioon.
- Neljä uutta reaktorin tiedostoa tuotu kokonaisina (`migration/GIT02-batch.json`), yhteensä 9/476. Neljä muuta reaktorin tiedostoa palautui katkaistuna; niitä ei tallennettu. Laajempi erä ylitti työkalukutsurajan eikä tuottanut haaraan committia.
- `experiments/cam01d8` sisältää alkuperäisen CAM01d8-prototyypin ja testin (ZIP ChatGPT-kirjastosta). Git-blobien tunnisteet vastaavat alkuperäisiä tiedostoja: `046d2728310bf4524a7c50ac45976a2ed4773ef5` ja `29e5defcfa047c52fb30ccb6721ec316c080b226`. Paikallinen `node --test test-human-walk01d8.mjs`: 12/12 tarkistusta läpäisty. Ei kytketty tuotantoon eikä yhteiseen moottoriin.
- Google Driven Astral_Fusion2_Backup-kansion juuresta löytyi vanhempia varmistuksia ja 16.11. päivätty F2W-paketti. ChatGPT-kirjaston uudemmat QA01- ja E6-ZIPit ovat tarkistus- ja korjauspaketteja, eivät koko sovelluksen lähdepaketteja. Uusinta täydellistä lähdepakettia ei näissä tarkistuksissa löydetty.

## Siirtoperiaate
Tarvitaan häviötön tiedostojen siirtokanava, esimerkiksi täydellinen lähdekansio/ZIP Workin käytettäväksi tai Vercelin tiedosto-API:n koko vastauksen lukeminen valtuutetussa ympäristössä. Rajapinnan katkaisemia tiedostoja ei rekonstruoida arvauksin. Päähaara ja nykyinen tuotanto säilytetään ennallaan, kunnes kokonaisuus on rakennettu ja testattu.

## Google Driven siivouksen hyväksymisehdot
1. Täydellinen lähdekoodi, tarvittavat kuvat, mallit, testit ja ohjeet GitHubissa; riippuvuudet ja tiivisteet tarkistettu.
2. GitHubista tehtävä puhdas rakennus toimii ilman aiempia Vercel-julkaisuja. Offline-reaktori säilyy toimivana.
3. Uusi verkkoesikatselu ja Galaxy A16:n hyväksytyt käyttötestit. Palautuspisteet ja riippumaton palautustesti.
4. Listataan vanhentuneet paketit ja kaksoiskappaleet koon ja sisällön perusteella. Pelkkä tiedoston ikä tai nimi ei riitä tarpeettomuuden osoittamiseen. Omistajan avaimia, salasanoja, tunnuksia tai yksityisiä tietoja ei siirretä GitHubiin eikä poisteta osana siivousta.
5. Siirretään vasta todistetusti tarpeettomat, yksilöidyt Astral-tiedostot roskakoriin; pysyvä poisto ja tilan vapautus vasta varmennetun palautuksen ja erillisen hyväksynnän jälkeen. Google Driven tiedostoja ei muutettu tässä tarkistuspisteessä.

## Tila
Ei uutta Vercel-julkaisua, ei Galaxy A16 -testiä eikä GitHub-kokonaisrakennusta. Mainin alkuperäinen palautuspiste `de2c0e00671a31c5b938303c6ee1ae7e44c5b72c` ja tämän erän siirtocommit `45b6ce7456d2bd99be119f41c8f0087a5814aa9b`.
