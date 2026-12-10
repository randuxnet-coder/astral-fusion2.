# Astral Python API -selainadapteri

Tämä on kevyt, riippuvuudeton Fetch-adapteri Python-testipalvelimen HTTP-rajapintaan. Se tukee kahta yhteystapaa samalla rajapinnalla:

- **Paikallinen kehitys:** oletusosoite `http://127.0.0.1:8765`.
- **Etäpalvelin:** erikseen annettu HTTPS-osoite.

## Käyttö

```js
import { createAstralApiClient } from "./client.mjs";

// Paikallinen Python-palvelin
const localApi = createAstralApiClient({ mode: "local" });

// Etäpalvelimen testiosoite (HTTPS)
const remoteApi = createAstralApiClient({
  mode: "remote",
  remoteBaseUrl: "https://YOUR-TEST-SERVER.example",
});

const health = await localApi.health();
const worlds = await localApi.listWorlds();
```

Asiakas voi vaihtaa paikallisen ja etäyhteyden välillä muuttamalla konfiguraatiota. Pelikoodin ei tarvitse tietää palvelimen osoitetta.

## Turvarajaus

Tämä adapteri ei tee etäpalvelimesta tuotantoturvallista. Nykyinen Python-palvelin on dokumentoidusti ilman autentikointia ja sallii CORS-originin `*`. Sitä ei saa avata julkiseen verkkoon tällä kokoonpanolla. Ennen etäpalvelimen oikeaa käyttöönottoa tarvitaan vähintään autentikointi, origin-rajattu CORS, liikenteen rajoitukset ja erillinen palvelinympäristö. HTTPS on adapterissa pakollinen remote-tilassa, mutta se ei yksin suojaa API:a luvattomalta käytöltä.

## Integraation rajaus

- Adapteri toteuttaa HTTP-kutsut palvelimen nykyisiin päätepisteisiin.
- Se ei muuta Astralin olemassa olevia maailmoja eikä aloitussivua.
- Se ei käynnistä palvelinta eikä tee automaattista verkkoliikennettä ennen kuin sovellus kutsuu sen metodeja.
- Se ei muunna Chase-koordinaatteja D14B-koordinaateiksi. Tämä muunnos on yhä avoin ja pitää validoida ennen pelitilan lähettämistä.
- Tämä ei vielä tarkoita, että Astralin selainpeli käyttää adapteria. Pelimaailman runtime-kytkentä, selain- ja puhelintestaus sekä etäpalvelimen turvallinen käyttöönotto ovat seuraavia vaiheita.

## Testit

```bash
node --test client/astral-python-adapter/client.test.mjs
```

Testit käyttävät mockattua Fetch-rajapintaa; ne eivät väitä testaavansa oikeaa selainta, mobiililaitetta tai etäpalvelinta.


## Maailmasilta (D14B)

`world-bridge.mjs` tarjoaa ensimmäisen maailman tason sovittimen:
- tarkistaa, että palvelimen maailma ilmoittaa koordinaattimalliksi D14B;
- hakee korkeuden ja pintaluokan rinnakkain annetuissa D14B-koordinaateissa;
- hylkää koordinaatit laudan [-5, 5] rajojen ulkopuolella ennen verkkokutsua;
- lukee huoneen version ja palauttaa huoneen sisällön vain version muuttuessa;
- välittää huoneen luonnin sekä tallennuksen/latauksen.

Tämä vähentää turhaa liikennettä version tarkistuksen jälkeen, mutta nykyinen palvelin palauttaa huoneen JSONin GET-kutsussa; täysin otsakepohjainen kevyt version kysely vaatisi myöhemmin palvelinmuutoksen.

**Tärkeä:** tämä silta käyttää vain D14B-koordinaatteja. Se ei vielä kytkeydy Chase-runtimeen eikä muunna Chasen ±10 m koordinaatteja. Niitty/Laavaranta-visualisoinnin ja Chase-pelin yhdistäminen odottaa koordinaattivertailua alkuperäiseen JS-maastoon.
