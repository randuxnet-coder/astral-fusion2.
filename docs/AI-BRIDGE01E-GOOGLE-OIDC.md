# Astral Google -kirjautuminen (E4)

Päivä: 04.12.2026  
Haara: `experiments/ai-bridge01e-menu-diagnostics02`  
Tila: toteutus ja paikalliset regressiotestit lisätty; Google Cloud -tunnukset ja käyttöönotto puuttuvat.

## Mitä toteutettiin

- `api/astral-auth-google.js`: Vercel Node API -reitti kirjautumisen aloitukseen, istunnon kyselyyn ja uloskirjautumiseen.
- `api/astral-auth-google-callback.js`: erillinen, kyselyparametritön OAuth-paluuosoite.
- `experiments/AI-BRIDGE01A/google-auth.mjs`: OAuth 2.0 Authorization Code + PKCE (S256), allekirjoitettu state-eväste, OIDC nonce, Google ID-tokenin RS256-allekirjoituksen tarkistus Googlen JWKS-avaimella sekä issuer-, audience-, aikaleima- ja vahvistetun sähköpostin tarkistukset.
- Astral luo Google `sub`-tunnisteesta sisäisen tunnisteen muodossa `google:<sub>`. Sähköposti on näyttötieto, ei pysyvä käyttäjäavain.
- Istunto on Astralin oma HMAC-SHA-256-allekirjoitettu, HttpOnly-, Secure- ja SameSite=Lax-eväste. Istunnon enimmäiskesto on 8 tuntia.
- `experiments/AI-BRIDGE01A/google-session-resolver.mjs`: sovitin, jonka voi injektoida aiemmin rakennettuun `paid-session-boundary`-rajapintaan.
- `home/index.html`: hillitty, suljettu `Google-tili (valinnainen)` -valikko. Kirjautumistilaa ei kysellä sivun latautuessa; istunto tarkistetaan vasta, kun käyttäjä avaa valikon. Kirjautumislinkki ja uloskirjautuminen näkyvät vain valikon sisällä.
- `experiments/AI-BRIDGE01A/google-auth-test.mjs`: mockatut OIDC-, PKCE-, nonce-, allekirjoitus-, istunto-, vanhenemis-, CSRF-uloskirjautumis- ja fail-closed-testit.
- AI-BRIDGE CI:hin lisättiin Google-kirjautumisen syntaksi- ja regressiotestit.

## Etusivun kirjautumiskokemus

Google-kirjautuminen on vapaaehtoinen lisämahdollisuus. Etusivulla näkyy vain suljettu `Google-tili (valinnainen)` -valikko. Sivun lataus ei käynnistä istuntotarkistusta eikä näytä kirjautumattomuusviestiä. Käyttäjä avaa valikon itse; vasta silloin Astral tarkistaa istunnon ja näyttää kirjautumis- tai uloskirjautumisvaihtoehdon. Kirjautumispyyntöä ei näytetä automaattisesti eikä se estä Astralin normaalia käyttöä.

## Vercel-ympäristömuuttujat

Nämä pitää asettaa Vercelin Preview-ympäristöön ennen kirjautumisen todellista kokeilua:

- `GOOGLE_CLIENT_ID`: Google Cloud -projektin OAuth Web application -asiakastunnus.
- `GOOGLE_CLIENT_SECRET`: vastaava salaisuus; vain palvelinpuolen ympäristömuuttuja.
- `ASTRAL_AUTH_SESSION_SECRET`: satunnainen, vähintään 32 tavun salaisuus, erillinen Google Client Secretistä.
- `ASTRAL_AUTH_BASE_URL`: täsmällinen HTTPS-alkuperä, esimerkiksi kyseisen Preview-ympäristön pysyvä osoite ilman polkua tai loppukauttaviivaa.

Google Cloudin OAuth-asiakkaan sallittu uudelleenohjausosoite on täsmälleen:

`https://<ASTRAL_AUTH_BASE_URL>/api/astral-auth-google-callback`

Preview- ja tuotanto-osoitteille pitää käyttää erikseen rekisteröityjä redirect URI -arvoja. Älä tallenna tunnuksia GitHubiin, lähdekoodiin tai selaimeen. Älä käytä tuotannon tunnuksia testiharaan.

## Reitit

- `GET /api/astral-auth-google?action=start`: aloittaa Google-kirjautumisen.
- `GET /api/astral-auth-google-callback`: tarkistaa state/nonce/PKCE ja Google ID-tokenin, luo Astral-istunnon.
- `GET /api/astral-auth-google?action=session`: palauttaa vain kirjautumistilan ja julkiset käyttäjätiedot.
- `POST /api/astral-auth-google?action=logout`: poistaa istuntoevästeen ja tarkistaa Origin-otsakkeen.

Kirjautumisen eväste on välttämätön istunnon ylläpitoon; sitä ei käytetä analytiikkaan, mainontaan tai seurantaan.

## Tärkeät rajaukset

1. Google-kirjautumiskoodi ei tee Google- tai AI-kutsuja ennen käyttäjän kirjautumisyritystä. Testit käyttävät paikallista mockattua Google-vastausta.
2. Google-tunnuksia tai Vercel-ympäristömuuttujia ei ole luotu tai asetettu tässä työssä.
3. Istunto on tällä hetkellä allekirjoitettu ja tilaton. Yksittäisen istunnon palvelinpuolinen peruutus ei ole vielä käytössä; kaikki istunnot voidaan mitätöidä vaihtamalla `ASTRAL_AUTH_SESSION_SECRET`. Ennen laajaa tai maksullista käyttöä pitää arvioida pysyvä istuntovarasto/peruutus.
4. Google-istuntoresolver on injektoitavissa E4:n maksuhyväksynnän tunnisterajaan, mutta sitä ei ole kytketty maksureittiin eikä AI-gatewayhin. AI-gateway pysyy suljettuna ilman provideria ja projektikontekstin resolveria.
5. Kaksi erillistä maksuhyväksyntää, ennen hyväksyntöjä näytettävä EUR-hinta-arvio, palvelimelta luettu käyttäjän kulukatto ja atominen kertakulutus pysyvät erillisinä kirjautumisesta.
6. Ei Facebook-kirjautumista, tuotantoon yhdistämistä, mergeä eikä käyttöönottoa tässä vaiheessa.

## Seuraavat tarkistukset

- Google Cloud OAuth -sovelluksen asetukset ja redirect URI.
- Vercel Preview -ympäristömuuttujat.
- CI-testien tulos.
- Preview-selaimella Android/desktop kirjautuminen, uloskirjautuminen ja evästeiden toiminta.
- Vasta tämän jälkeen päätös tuotantoon viennistä erillisellä hyväksynnällä.


## Google-istunnon jatkaminen ja tilin vaihtaminen

Etusivun vapaaehtoisessa Google-tili-valikossa on kaksi erillistä käyttäjän valitsemaa tapaa:

- **Jatka nykyisellä Google-tilillä**: Astral käynnistää tavallisen OAuth-kirjautumisen ilman pakotettua tilinvalintaa. Jos selaimessa on voimassa oleva Google-istunto, Google voi käyttää sitä ilman salasanan uudelleenkyselyä.
- **Valitse toinen Google-tili**: Astral lisää OAuth-pyyntöön `prompt=select_account`, jolloin Google näyttää tilinvalinnan.

Google voi silti pyytää lisävahvistusta esimerkiksi istunnon vanhenemisen tai Googlen omien suojausasetusten vuoksi. Astral ei voi luvata täysin salasanatonta kirjautumista. Google käsittelee salasanat ja vahvistukset; Astral ei koskaan pyydä Google-salasanaa. Peruuttaminen palauttaa käyttäjän Astraliin. Tilin valinta ei anna Drive-oikeuksia eikä ole AI-käyttö- tai maksulupa.
