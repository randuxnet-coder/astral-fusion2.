# E4 – Astralin nykyisen kirjautumis- ja istuntoratkaisun auditointi

Päivä: 04.12.2026
Haara: `experiments/ai-bridge01e-menu-diagnostics02`
Rajaus: vain lähdekoodin luku; ei sovellusmuutoksia, asetuksia tai käyttöönottoa.

## Tulos

Tarkastetusta haarasta ei löytynyt olemassa olevaa käyttäjätili-, kirjautumis-, OAuth-, istuntoeväste- tai palvelinpuolista käyttäjäidentiteettiratkaisua, johon E4:n maksuhyväksynnän identiteettiraja voitaisiin nyt kytkeä.

Tämä ei todista, ettei projektin ulkopuolella voisi olla Vercel-/DNS-/hosting-tasolla määritettyä tunnistusta. Se tarkoittaa, ettei sovelluslähteissä ole osoitettua istuntolähdettä, jota API voisi turvallisesti käyttää.

## Tarkastetut kohteet

- Koko työhaaran Git-puutiedostoindeksi: ei auth-, login-, OAuth-, cookie-, middleware- tai käyttäjätilimoduulia eikä auth-palveluntarjoajan riippuvuutta.
- Juuren `package.json`: riippuvuuksina `@vercel/blob` ja `fflate`; ei istunto-/identiteettikirjastoa.
- `vercel.json`: staattisen sivuston build/reititys ja API-reitit; ei sovelluksen kirjautumisen tai istunnon vahvistuksen toteutusta.
- `api/astral-ai-gateway.js`: gateway luodaan ilman provideria ja ilman projektikontekstin resolveria; reitti pysyy tarkoituksella suljettuna.
- `api/rabbit-board-impl.mjs`: julkisen liitutaulun kirjoituspolku on anonyymi ja suojattu origin-/julkaisuaikomus-, WAF- ja nopeusrajoitustarkistuksilla; se ei anna käyttäjäidentiteettiä.
- `api/rabbit-guard.js`: lähdeosoite HMAC-hajautetaan päivittäistä rajoitusta varten. Tämä on väärinkäytön esto, ei kirjautuminen tai käyttäjän tunnistus.
- `api/rabbit-moderate-impl.mjs`: moderointireitti käyttää jaettua Bearer-salaisuutta. Se on rajattu palvelimen ylläpitotunniste, ei loppukäyttäjän istunto eikä hyväksyttävä lähde maksutoiminnon `authenticatedUserId`-arvolle.
- `experiments/AI-BRIDGE01A/paid-session-boundary.mjs`: uusi raja on oikein injektoitava, mutta se tarvitsee luotetun `resolveSession`-toteutuksen. Nykyinen testin `request.trustedSession` on vain testifixture.

## Johtopäätös ja turvallinen jatko

1. Älä rakenna käyttäjäidentiteettiä IP-osoitteesta, selaimen lähettämästä käyttäjätunnisteesta, julkisesta liitutaulusta tai moderoinnin jaetusta Bearer-salaisuudesta.
2. Älä lisää uutta kirjautumispalvelua tai ulkoista identiteettipalveluntarjoajaa hiljaisesti. Ensin pitää valita ja hyväksyä projektin todellinen identiteetin lähde sekä sen käyttöehdot.
3. Kun identiteetin lähde on päätetty, toteuta sen palvelinpuolinen istunnon tarkistus erillisenä `resolveSession(request)`-sovittimena. Sen on validoitava allekirjoitus/istuntotunniste, myöntäjä, kohdeyleisö, voimassaolo ja istunnon mitätöinti; selaimen antama käyttäjä-ID ei saa olla auktoriteetti.
4. Kytke sovitin ensin suljettuun testireittiin ja testaa puuttuva, virheellinen, vanhentunut, toiseen käyttäjään kuuluva ja mitätöity istunto. Älä avaa AI-provideria tai maksupolkua tässä vaiheessa.
5. E4:n maksuturva pysyy ennallaan: erilliset kaksi nimenomaista vahvistusta, ennen niitä näytetty EUR-hinta-arvio, palvelimelta luettu käyttäjän euromääräinen kulukatto sekä atominen kertakulutus. Tavallinen AI-ehdotuksen hyväksyntä ei ole maksuhyväksyntä.

## Rajaus

Tämä auditointi ei muuta tuotantoa, API-reittiä, Vercel-asetuksia, tietokantaa tai käyttöliittymää. Ei luotu käyttäjätilejä, evästeitä, seurantaa, avaimia, ulkoisia yhteyksiä, live-AI-kutsuja eikä maksuja. Tuotantoon kytkeminen ja julkaisu vaativat erillisen hyväksynnän.


## Jatkopäivitys: Google valittu ensimmäiseksi kirjautumistavaksi (04.12.2026)

Käyttäjä valitsi Google-kirjautumisen toteutettavaksi nyt; Facebook jätetään myöhemmäksi mahdolliseksi lisäykseksi. Eristettyyn AI-kehityshaaraan lisättiin Google OIDC -toteutus, API-reitti, Astralin istuntoresolver ja suomenkielisen aloitussivun kirjautumisnäkymä. Toteutuksen yksityiskohdat ovat tiedostossa `AI-BRIDGE01E-GOOGLE-OIDC.md`.

Tämä ei muuta alkuperäisen auditoinnin havaintoa: ennen tätä muutosta Astralissa ei ollut omaa käyttäjäistuntoa. Uusi Google-toteutus on nyt koodissa, mutta Google Cloud OAuth -asiakasta ja Vercelin Preview-ympäristömuuttujia ei ole asetettu. Kirjautumista ei voi vielä kokeilla oikealla Google-tilillä. AI-gateway ja maksupolku pysyvät suljettuina; resolveria ei ole kytketty niihin. Ei tuotantoon vientiä.
