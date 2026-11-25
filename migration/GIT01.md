# GIT01 – lähdekoodin siirto 25.11.2026

## Palautusviitteet
- GitHub mainin alustus: `de2c0e00671a31c5b938303c6ee1ae7e44c5b72c`.
- Vercelin tuotanto (pysyvä osoite): `dpl_5tf3VfQz3YJL8z6vFiJYD8D1AqWv`, READY; lähdeluettelo 6 tiedostoa. Rakennuskoodi viittaa aiempiin julkaisuihin; ei itsenäinen varmuuskopio.
- Valittu uusin löydetty READY-esikatselu: `dpl_CMLSH2qknwPbdvxN967CJFn1LXec`, lähdeluettelo 476 tiedostoa. READY ei tarkoita hyväksyttyä käyttötestiä.

## Toteutettu
- Erillinen `migration/git01`-haara; mainiin ei tuotu sovelluskoodia.
- Molempien julkaisujen täydet tiedostoluettelot ja Vercelin UID:t kansiossa `migration/manifests/`.
- Viisi kokonaisena palautunutta tiedostoa tuotu esikatselusta GitHubiin base64-siirtona: `src/package.json`, `src/terrain-body01d3.js`, `src/terrain-feet01d2.js`, `src/ui02a-policy.js`, `src/vercel.json`. Commit `c856af64c5b12a9093ad2eba98aef37a13150b1f`.
- Kolme kokeiltua tiedostoa jäi siirtämättä, koska Vercel-yhteys katkaisi sisällön: `src/ui01b.js`, `src/ui01c.js`, `src/ui02a-quick.js`.

## Avoinna
- 471/476 luetteloitua tiedostoa ei vielä ole tuotu. Osa voi olla rakennustuotosta eikä varsinaista lähdekoodia.
- Tarvitaan täydellinen lähdepaketti tai muu häviötön siirtotapa; kaikkien tiedostojen sisältöjen ja riippuvuuksien tarkistus, salaisuuksien tarkastus, riippumaton rakennus ja testit.
- Galaxy A16: ei uusia käyttötestejä. Rakennustesti: ei suoritettu GitHub-lähteestä.
- Vercel-projektin Git-kytkentää ei tehdä ennen ehjää lähdekoodia ja sovittua julkaisumenettelyä. Nykyistä tuotantoa tai jonoa ei muutettu.
