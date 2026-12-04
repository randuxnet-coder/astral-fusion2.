# E4 – maksuturvan pysyvän tallennuksen sopimus

Tila: SUUNNITTELUSOPIMUS, EI TUOTANTOTOTEUTUS  
Päivä: 03.12.2026  
Työhaara: `experiments/ai-bridge01e-menu-diagnostics02`

Tämä asiakirja määrittää seuraavan toteutusportin. Se ei lisää tietokantaa, palvelua, salaisuutta, maksunvälittäjää eikä ulkoista yhteyttä. Nykyinen API-reitti pysyy suljettuna.

## Luotetut tietolähteet

Kaikki seuraavat tiedot haetaan palvelimelta tunnistetun käyttäjän perusteella; selain ei saa toimittaa niitä auktoritatiivisina arvoina:

- kustannusarvio: yksilöllinen quote ID, käyttäjä, toiminnon SHA-256-tiiviste, EUR-määrä mikro-euroina, luonti- ja vanhenemisaika
- käyttäjän euromääräinen kulukatto: palvelimelle tallennettu käyttäjäkohtainen arvo
- kaksi erillistä vahvistustapahtumaa: eri approval ID:t ja event ID:t, sama käyttäjä/toiminto/quote/kustannus/katto, kustannuksen ja katon näyttö kuitattuna, allekirjoitukset
- vahvistusten kulutus: palvelimen atominen kertakirjaus, joka estää rinnakkaiset pyynnöt ja uudelleentoiston

## Atomisen kulutuksen tietokantasopimus

Tuotantosovittimen `consumeApprovals`-operaation on tehtävä yhdessä tietokantatransaktiossa:

1. Lukittava molemmat vahvistusrivit vakaassa järjestyksessä tai käytettävä vastaavaa serialisoitavaa transaktiota.
2. Varmistettava, että molemmat ovat olemassa, käyttämättömiä ja kuuluvat samaan käyttäjään, quoteen ja toiminnon tiivisteeseen.
3. Merkittävä molemmat käytetyiksi vain, jos molemmat voidaan kuluttaa.
4. Palautettava `true` vain yhdelle kilpailevalle pyynnölle; kaikki rinnakkaiset tai myöhemmät yritykset palauttavat `false`.
5. Peruutettava koko transaktio, jos jompikumpi päivitys epäonnistuu.

Tietokannan on lisäksi pakotettava uniikkius vähintään seuraaville tunnisteille: approval ID, event ID ja quote ID. Pelkkä sovellusmuistin lukko tai kaksi erillistä päivitystä ei täytä vaatimusta.

## Rajapintamuoto

- `loadQuote(quoteId)`: palauttaa vain palvelimen luoman, voimassa olevan quote-tietueen.
- `loadUserBudgetCap(userId)`: palauttaa palvelimelle tallennetun positiivisen kokonaislukukaton mikro-euroina.
- `loadApproval(approvalId)`: palauttaa palvelimella allekirjoitetun vahvistustietueen.
- `verifyApproval(record)`: tarkistaa allekirjoituksen avainversioon sidotulla avainhallinnalla.
- `consumeApprovals({userId, quoteId, actionDigest, approvalIds})`: atominen kertakulutus yllä olevan transaktiosopimuksen mukaisesti.

Allekirjoitusavainten kierto, avainversion tunnistus, käyttöoikeuksien erottelu, tietojen säilytysajat, auditointi ja palautuminen tietokantakatkosta on määriteltävä ennen tuotantokäyttöä.

## Käyttöliittymän vahvistusjärjestys

1. Näytä käyttäjälle toiminto, arvioitu EUR-kustannus ja hänen tallennettu euromääräinen kattonsa.
2. Pyydä ensimmäinen erillinen, nimenomainen maksuvahvistus.
3. Pyydä myöhemmin toinen erillinen nimenomainen maksuvahvistus. Sama klikkaus, sama tapahtuma tai tavallinen AI:n käyttöhyväksyntä ei kelpaa kahdeksi vahvistukseksi.
4. Vasta palvelimen allekirjoitus- ja kertakulutustarkistuksen jälkeen voidaan edes harkita maksullisen palvelun kutsua.
5. Jos maksuton suoritus ei ole käytettävissä, arvio puuttuu, kustannus ylittää katon tai jokin vahvistus puuttuu, toiminto pysähtyy. Kattoa ei saa nostaa automaattisesti.

Projektin omistajaan sovelletaan samaa kahden erillisen vahvistuksen sääntöä. Omistajan asema ei ohita sääntöä.

## Hyväksymistestit ennen tuotantoadapteria

- kaksi samanaikaista kulutuspyyntöä: täsmälleen yksi onnistuu
- saman vahvistusparin uudelleentoisto: hylätään
- osittainen päivitysvirhe: transaktio rollback, kumpaakaan ei kuluteta
- väärä käyttäjä, quote, toiminnon tiiviste, valuutta, kustannus tai katto: hylätään
- vanhentunut quote tai vahvistus: hylätään
- allekirjoituksen virhe, puuttuva avainversio tai avainkierron virhe: hylätään
- tietokantakatko tai timeout: fail-closed
- kustannusarvio tai katto ei ole selainpyynnöstä ylikirjoitettavissa

## Nykyinen raja

Nykyinen `paid-action-authorization.mjs` on riippuvuuksilla injektoitu, dormantti politiikkaportti. Sen testit käyttävät mock-palveluita. Tässä repossa tarkistetussa `package.json`-tiedostossa on `@vercel/blob`, mutta ei näkyvää transaktionaalista tietokanta-ajuria tai valmista maksuturvan pysyvää tallennuspalvelua. Blob-tallennusta ei pidä käyttää atomisen vahvistuskulutuksen korvikkeena.

Siksi tuotantotallennuksen toteutus odottaa erikseen hyväksyttyä tietokantaratkaisua ja sen käyttöoikeus-/kustannusrajoja. Tähän asti:
- API-reitti pysyy suljettuna
- ei provideria, SDK:ta, API-avaimia tai live-kutsuja
- ei maksuja eikä kulujen syntymistä
- ei mergeä eikä tuotantopromootiota


## Tallennusvaihtoehtojen esiselvitys (03.12.2026)

Tarkistettu nykyinen repo ja Vercel Marketplace -dokumentaatio:

- Repon `package.json` sisältää `@vercel/blob`-paketin, mutta ei Postgres-ajuria, SQL-kirjastoa, ORM:ää eikä tietokannan yhteysasetusta. Koodihakutarkistuksessa ei löytynyt Neon-, Supabase-, Prisma-, Drizzle- tai `DATABASE_URL`-kytkentää.
- Vercel Postgres ei ole uusien projektien tuote; Vercel ohjaa uusiin Postgres-kantoihin Marketplacen integraatioiden kautta. Marketplace tarjoaa muun muassa Neonin ja Supabasen.
- Vercelin oma dokumentaatio suosittelee Postgresia ACID-transaktioihin ja vierasavaimiin. KV/Redis sopii eri käyttötarkoituksiin eikä sitä valita tämän kaksiosaisen hyväksynnän ainoaksi atomiseksi tietolähteeksi.
- Neon on Vercelin natiivi Postgres-integraatio ja listaa aloitustason hinnaksi $0. Sen serverless-ajurin HTTP `neon()`-kyselypolku ei yksin tue istuntoja eikä transaktioita; dokumentoitu `transaction()` tekee ei-interaktiivisen transaktion. Tuotantosovittimen on siksi käytettävä ajurimallia, joka todella tukee vaadittua atomista kulutusta ja kilpailutilannetta, tai toteutettava kulutus yhtenä tietokannan atomisena lauseena. Pelkkä paketin nimi ei riitä hyväksyntään.
- Supabase tarjoaa Vercel Marketplace -Postgres-integraation; laskutus kulkee Vercelin kautta ja kustannus on sama kuin Supabasen omassa hinnoittelussa. Tämän vuoksi sitä ei asenneta tai luoda ilman erillistä kustannushyväksyntää.

Lähteet:
- Vercel Marketplace storage: https://vercel.com/docs/marketplace-storage
- Vercel Postgres -tuotteen tila: https://vercel.com/docs/postgres
- Neon Vercel Marketplace: https://vercel.com/marketplace/neon
- Neon serverless-ajurin transaktiot: https://github.com/neondatabase/serverless
- Supabase Vercel Marketplace -laskutus ja ympäristömuuttujat: https://supabase.com/docs/guides/integrations/vercel-marketplace

### Esiselvityksen johtopäätös

Postgres on teknisesti sopiva tietomalli tälle vaatimukselle, mutta tietokantatoimittajaa ei vielä valita. Neon on alustavasti luonteva ehdokas Vercel-ympäristöön, ei hyväksytty hankinta. Ennen valintaa on verrattava todellista ilmaisen tason käyttörajaa, mahdollisia automaattisia ylityskuluja, varmuuskopiointia, säilytystä, aluevalintaa, yhteysrajoja ja transaktioajurin todellista toimintaa Vercel Node -funktiossa. Ei luoda resurssia, lisätä riippuvuutta, asettaa ympäristömuuttujia tai käynnistetä laskutusta tämän esiselvityksen perusteella.

Seuraava toteutusta edeltävä askel on tehdä toimittajariippumaton PostgreSQL-skeema ja SQL-tason transaktiotesti (samanaikainen kulutus, kertakäyttöisyys ja rollback) paikallisesti, ilman yhteyttä ulkoiseen tietokantaan. Vasta tämän jälkeen voidaan pyytää erillinen lupa valitun tietokannan käyttöönottoon ja sen kustannuskattoon.


## Ehdotettu PostgreSQL-tietomalli (luonnos, ei migraatio)

Tämä on toimittajariippumaton skeemaluonnos. Sitä ei ole ajettu mihinkään tietokantaan eikä se luo resurssia.

### Taulut ja rajoitteet

- `ai_user_budget_caps`: yksi rivi käyttäjää kohden; `user_id` PRIMARY KEY, `currency='EUR'`, `cap_micros > 0`, päivitysaika.
- `ai_cost_quotes`: `quote_id` PRIMARY KEY; käyttäjä, action digest, EUR, kustannus mikro-euroina, luonti- ja vanhenemisaika. Kustannuksen pitää olla positiivinen ja vanhenemisen luontiajan jälkeen. Yhdistelmäavain (quote_id, user_id, action_digest, currency, estimated_cost_micros) mahdollistaa vahvistusrivien koostetun viiteavaimen.
- `ai_paid_approvals`: `approval_id` PRIMARY KEY, `event_id` UNIQUE, käyttäjä, quote- ja action digest -sidonta, EUR-kustannus, vahvistushetken katto, confirmed/cost_disclosed/cap_disclosed, luonti- ja vanhenemisaika, allekirjoitus, key_version sekä nullable `consumed_at`. Vahvistusrivi viittaa koostetulla FK:lla täsmälleen samaan quoteen, käyttäjään, digest-arvoon, valuuttaan ja kustannukseen.

Allekirjoitetut kentät ovat muuttumattomia INSERTin jälkeen. Sovelluksen DB-roolilla ei ole yleistä UPDATE/DELETE-oikeutta hyväksyntäriveihin; kulutus tapahtuu vain rajatun tietokantafunktion kautta. Avaimen versio ja allekirjoitus säilytetään auditointia varten. Käyttäjän katto luetaan aina palvelimelta, ei selaimesta.

### Atomisen kulutusfunktion algoritmi

Yksi tietokantafunktio suorittaa yhden transaktion sisällä seuraavan järjestyksen:

1. Hylkää, ellei hyväksyntä-ID-listassa ole täsmälleen kahta erillistä tunnistetta.
2. Lukitse quote- ja käyttäjän katto-rivi ja tarkista käyttäjä, digest, EUR, kustannus, voimassaolo sekä kustannus <= palvelimelle tallennettu katto.
3. Lukitse molemmat hyväksyntärivit järjestyksessä `ORDER BY approval_id FOR UPDATE`.
4. Varmista, että rivejä on täsmälleen kaksi ja molemmat ovat käyttämättömiä, voimassa olevia, samaan käyttäjään/quoteen/digestiin/kustannukseen/kattoon sidottuja sekä sisältävät molemmat näyttökuittaukset. Varmista ensimmäisen vahvistuksen aikaleima ennen toista.
5. Päivitä molemmat `consumed_at`-kentät samassa transaktiossa. Jos päivittyneiden rivien määrä ei ole kaksi, nosta virhe niin, että koko transaktio peruuntuu.
6. Palauta onnistuminen vain, jos molemmat kulutettiin. Kilpaileva tai uudelleen toistettu pyyntö näkee käytetyt rivit tai lukituksen jälkeen nolla/alle kaksi kelvollista riviä ja epäonnistuu.

Funktio ei tee allekirjoituksen kryptografista tarkistusta; palvelin tarkistaa allekirjoituksen ja avainversion ennen kulutusfunktiota. Tietokannan käyttöoikeudet ja muuttumattomuusrajoitteet estävät allekirjoitettujen kenttien muuttamisen tarkistuksen ja kulutuksen välissä. Tuotantototeutus tarvitsee lisäksi aikarajat, yhteyden katkaisun käsittelyn ja tietokannan omat samanaikaisuustestit.

### Testit ennen hyväksyntää

- Kahden erillisen DB-yhteyden yhtäaikainen kutsu samoilla kahdella approval ID:llä: yksi true, toinen false.
- Yhden rivin puuttuminen tai jo kulutettu rivi: false, eikä toisen rivin tilaa muuteta.
- Pakotettu virhe toisen päivityksen jälkeen: koko transaktio rollback, molemmat yhä käyttämättömiä.
- Quote/katto/approval -tietueen muuttuminen tai vanheneminen: fail-closed.
- Väärä DB-rooli ei voi muuttaa tai poistaa allekirjoitettuja kenttiä.

Tämä luonnos ei vielä ole toteutus eikä todista transaktion toimintaa. Se on tarkistettava valitun Postgres-ajurin ja palveluntarjoajan oikeilla integraatiotesteillä ennen kuin sitä voi hyväksyä.


## PostgreSQL CI -toteutus (03.12.2026, eristetty testiympäristö)

Lisätty:
- `experiments/AI-BRIDGE01A/sql/paid-approval-storage.sql`: testiskeema kolmelle taululle (käyttäjän kulukatto, kustannusarvio ja allekirjoitetut hyväksynnät), uniikit approval/event-tunnisteet, quote-sidonnan vierasavain sekä atominen `ai_consume_paid_approvals`-funktio.
- Funktio lukitsee quote- ja kulukattorivit sekä hyväksynnät, tarkistaa käyttäjän, toiminnon digestin, EUR-valuutan, kustannuskaton, kahden vahvistuksen erillisyyden/järjestyksen ja voimassaolon. Molemmat hyväksynnät merkitään käytetyiksi samassa UPDATE-operaatiossa; odottamaton rivimäärä aiheuttaa poikkeuksen ja transaktion rollbackin.
- Funktio käyttää SECURITY DEFINER -rajausta, kiinteää search_path-asetusta ja PUBLIC-suoritusoikeus on poistettu. Tuotantoroolin eksplisiittistä GRANT-oikeutta ei ole lisätty.
- `experiments/AI-BRIDGE01A/paid-approval-postgres-test.mjs`: oikea psql-integraatiotesti, joka käyttää kahta erillistä PostgreSQL-yhteyttä kilpailutilanteessa. Testi pakottaa myös toisen rivin päivityksen virheen ja tarkistaa, ettei ensimmäinen rivi jää kulutetuksi.
- GitHub Actions käyttää vain ajon ajaksi käynnistettyä PostgreSQL 16 -palvelukonttia. Se on tyhjä, eristetty CI-tietokanta, ei pysyvä palvelu eikä tuotantoresurssi. Testin tunnukset ovat vain CI-testikäyttöön.

Hyväksyntä vaatii koko uuden Actions-ajon onnistumisen. Tämä CI-testi ei vielä kata valitun toimittajan tuotantoyhteyttä, avainhallintaa, roolien lopullista GRANT-mallia, varmuuskopiointia eikä oikean palvelinresolverin/providerin integraatiota. API-reitti pysyy suljettuna eikä maksullisia kutsuja tehdä.


### PostgreSQL CI -tulokset ja korjaukset (03.12.2026)

- Actions [#141](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47208152759) valmistui SUCCESS-tilaan. PostgreSQL 16 -integraatiotesti, aiemmat regressiot, build ja selainregressiot PASS. Tämä ajo varmisti perusmallin ennen PUBLIC-oikeuden poistoa.
- Actions #142 ja #143 epäonnistuivat SQL-funktion dollar-merkinnän typistymiseen. Korjaus käyttää yksilöllistä `$astral_e4$`-delimiteriä.
- Actions #146 ja #147 epäonnistuivat rollback-testin apufunktion dollar-merkintään. Korjaus käyttää yksilöllistä `$trigger_body$`-delimiteriä ja sekvenssiä, joka pakottaa poikkeuksen vasta ensimmäisen rivipäivityksen jälkeen.
- Actions [#148](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47208693694), commit `3bad4c8593956e1ee00a9bf95c709bb4aa457598`: syntaksi, paikalliset sopimustestit, E2/E4-turvallisuustestit, PostgreSQL 16 -integraatiotesti sekä admission-, parameter- ja session-regressiot PASS. PostgreSQL-testin PASS sisältää kahden erillisen yhteyden kilpailutilanteen, kertakulutuksen, digest-sidonnan ja pakotetun kesken päivityksen tapahtuvan virheen rollbackin.
- Actions #148:n koko workflow on tämän dokumentointipäivityksen hetkellä vielä käynnissä selaintestiriippuvuuksien asennuksessa. Koko CI:tä ei siksi merkitä vielä valmiiksi.

Kaksi aiempaa epäonnistumista olivat testitiedostojen delimiter-virheitä, eivät hyväksyttyjä toiminnallisuustuloksia. Vasta #148 on ajanut uusimman rollback-testin onnistuneesti PostgreSQL:llä. Tuotantotietokantaa ei ole luotu.


### Actions #148 – koko workflow PASS (03.12.2026)

- Actions [#148](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47208693694), HEAD `3bad4c8593956e1ee00a9bf95c709bb4aa457598`, valmistui kokonaan SUCCESS-tilaan.
- Kaikki 16 varsinaista vaihetta onnistuivat, mukaan lukien PostgreSQL 16 -transaktiointegraatio, editorin koonti, generoitu editorin selainregressio ja katalogin selainregressio.
- PostgreSQL-testissä kahden erillisen yhteyden kilpailusta vain yksi kulutus onnistui; replay ja väärä digest hylättiin; pakotettu virhe toisen rivin päivityksen jälkeen palautti koko transaktion.
- Aiempi maininta koko workflow'n keskeneräisyydestä on vanhentunut. Testiympäristö oli ajonaikainen CI-kontti, ei pysyvä tietokanta.
- Tämä ei vielä hyväksy tuotantotietokantaa tai sen käyttöoikeuksia. Tuotantoroolien GRANT-malli, avainhallinta/rotaatio, pysyvä tallennus ja provider-integraatio ovat edelleen avoinna. API-reitti pysyy suljettuna; ei live-kutsuja eikä maksuja.


## E4 allekirjoitusavainten rotaatio ja tietokannan käyttöoikeudet (03.12.2026)

### Allekirjoitusavainten rajattu toteutus

Lisätty dormantti palvelinpuolen apumoduuli:
- `experiments/AI-BRIDGE01A/paid-approval-signatures.mjs`
- `experiments/AI-BRIDGE01A/paid-approval-signatures-test.mjs`

Moduuli käyttää Node-ympäristön HMAC-SHA-256 -allekirjoitusta ja kiinteää kenttäjärjestystä. Allekirjoitus kattaa hyväksynnän tunnisteet, käyttäjän, toiminnon digestin, quote-tunnisteen, EUR-kustannuksen, käyttäjän kulukaton, molemmat näyttökuittaukset, vahvistus- ja vanhenemisajat sekä avainversion. Allekirjoitusta ei hyväksytä, jos jokin allekirjoitettu kenttä puuttuu tai muuttuu.

Avaimen tilat:
- `active`: ainoa avain, jolla uusia hyväksyntöjä voidaan allekirjoittaa.
- `verify-only`: vanha avain, jolla voidaan tarkistaa aiemmin allekirjoitettuja hyväksyntöjä vain määräaikaiseen `verifyUntil`-hetkeen asti.
- `revoked`: avain hylätään välittömästi.
- tuntematon avainversio, liian lyhyt avainmateriaali, virheellinen allekirjoitus tai vanhentunut tarkistusikkuna: fail-closed.

Rotaation suunniteltu järjestys:
1. Lisää uusi avainversio salaisuuksien hallintaan ja merkitse se aktiiviseksi.
2. Vanha avain muuttuu vain tarkistukseen kelpaavaksi rajatun päällekkäisajan ajaksi.
3. Päällekkäisajan päätyttyä vanha avain poistetaan tarkistuskelpoisista avaimista tai merkitään revoked.
4. Jos avain epäillään vuotaneeksi, se merkitään revoked heti; vanhoja allekirjoituksia ei hyväksytä sen perusteella, että niiden aikaleima olisi vanhempi.

Moduuli ei luo avaimia, tallenna niitä, lue ympäristömuuttujia, ota yhteyttä salaisuuksien hallintaan eikä ole kytketty E4-porttiin, API-reittiin tai provider-kutsuun. Avaimen vähintään 32 tavun vaatimus on tekninen vähimmäisraja, ei avaimen luonti- tai säilytysohje. Tuotannossa avainrengas on injektoitava vain palvelinprosessiin salaisuuksien hallinnasta.

### Tietokannan käyttöoikeusmalli

PostgreSQL CI -integraatiotesti tarkistaa nyt myös:
- kulutusfunktion `SECURITY DEFINER` -ominaisuuden;
- kiinteän `search_path`-asetuksen;
- ettei `PUBLIC`-roolilla ole kulutusfunktion EXECUTE-oikeutta;
- ettei `PUBLIC`-roolilla ole suoria oikeuksia kolmeen maksuturvatauluun.

Tuotantoon ehdotettava roolijako (ei vielä luotu):
- omistajarooli omistaa skeeman, taulut ja funktiot; ei sovelluksen runtime-käyttöön;
- migraatio-/ylläpitorooli saa vain erikseen hyväksytyt DDL-oikeudet;
- sovelluksen runtime-roolilla ei ole suoraa INSERT/UPDATE/DELETE-oikeutta hyväksyntätauluihin eikä kulukatto-/quote-taulujen vapaata kirjoitusoikeutta;
- runtime saa vain tarkasti rajatut SELECT-oikeudet ja EXECUTE-oikeuden yhteen hyväksyttyyn kulutusfunktioon;
- hyväksyntöjen luonti ja allekirjoitus tehdään erillisellä palvelinpolulla, jonka oikeudet eivät anna hyväksyntöjen muokkaamista jälkikäteen;
- avainten hallinta pidetään tietokannan ulkopuolisessa salaisuuksien hallinnassa.

Tärkeä tuotantotarkistus: nykyinen testiskeema luodaan CI:n yhdellä testikäyttäjällä. Se todistaa PUBLIC-oikeuksien puuttumisen, mutta ei todista erillisten tuotantoroolien todellista eristystä, omistajaroolin turvallista hallintaa tai runtime-roolin vähimmän oikeuden mallia. Ne vaativat erillisen roolitestin valitussa tuotantoympäristössä ennen käyttöönottoa.

### Uudet testit

- HMAC-testit: kenttien eheys, aktiivisella avaimella allekirjoitus, vanhan avaimen määräaikainen tarkistus, rotaation päällekkäisikkunan päättyminen, välitön revokointi, tuntematon avainversio ja puutteellinen avainmateriaali.
- PostgreSQL-testi: SECURITY DEFINER, kiinteä search_path, PUBLIC EXECUTE -eston ja PUBLIC-tauluoikeuksien puuttumisen tarkistus.
- Nämä testit ovat paikallisia/CI-tason varmennuksia. HMAC-apumoduuli on edelleen dormantti eikä ole osa maksullisen toiminnon käynnistysketjua.


### E4 avainrotaatio ja käyttöoikeusregressio – Actions #151/#152 (03.12.2026)

- Lisätty HMAC-SHA-256 -apumoduuli `paid-approval-signatures.mjs`: allekirjoitus kattaa kiinteän kenttäjoukon; uusi aktiivinen avain allekirjoittaa, vanha `verify-only`-avain kelpaa vain määräaikaan asti ja revoked/unknown/expired avaimet hylätään.
- Avainrotaatiotesti PASS Actions #151:ssä. Syntaksi, aiemmat E2/E4-politiikkatestit ja HMAC-rotaatiotesti PASS.
- #151 epäonnistui PostgreSQL-testin uudessa ACL-testikyselyssä: SQL:n `NOT EXISTS`-lausekkeen tekstimuunnos oli sulutettu väärin. Tämä oli testikyselyn syntaks-/tyyppivirhe, ei tietokantafunktion transaktiovirhe. Korjattu commitissa `4d229c9c9c0f57e622a5f3a00b2b19695238e9fb`.
- Actions [#152](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47209861333), HEAD `4d229c9c9c0f57e622a5f3a00b2b19695238e9fb`: syntaksi, paikalliset sopimustestit, E2/E4-politiikkatestit, HMAC-rotaatiotesti, PostgreSQL 16 -transaktiotesti sekä admission-, parameter- ja session-regressiot PASS. Selainriippuvuuksien asennus on vielä käynnissä; koko workflow'ta ei merkitä valmiiksi ennen lopputulosta.
- PostgreSQL ACL -testi varmistaa nyt SECURITY DEFINER -asetuksen, kiinteän search_pathin, PUBLIC EXECUTE -eston sekä PUBLIC-tauluoikeuksien puuttumisen.
- Ei pysyvää tietokantaa, tuotantorooleja, avainsalaisuuksia, provideria, live-kutsuja, maksuja, mergeä eikä tuotantopromootiota.


### E4 erilliset PostgreSQL-omistaja- ja runtime-roolit (03.12.2026)

Lisätty CI-testiskeemaan erillinen roolimalli:
- `astral_e4_owner`: NOLOGIN, ei superuser-/tietokannanluonti-/roolinhallintaoikeuksia; omistaa kolme maksuturvataulua ja SECURITY DEFINER -kulutusfunktion.
- `astral_e4_runtime`: LOGIN-rooli ilman superuser-, tietokannanluonti-, roolinhallinta- tai BYPASSRLS-oikeuksia. Sillä on vain skeeman USAGE ja EXECUTE-oikeus hyväksyttyyn kulutusfunktioon.
- Runtime-roolilta puuttuvat suorat SELECT/INSERT/UPDATE/DELETE-oikeudet maksuturvatauluihin sekä CREATE-oikeus public-skeemaan. Runtime ei ole omistajaroolin jäsen.
- Testi yrittää käytännössä kiellettyjä suoria kirjoituksia, skeemaobjektin luontia, funktion omistajan vaihtoa ja omistajarooliin siirtymistä. Lisäksi se todentaa, että runtime voi suorittaa rajatun atomisen kulutusfunktion, joka kuluttaa molemmat hyväksynnät.

**Rajaus:** tämä on vain Actionsin kertakäyttöisessä PostgreSQL 16 -testikannassa tehtävä roolitesti. Se ei luo tuotantorooleja eikä pysyvää tietokantaa. Sovelluspalvelimen on edelleen sidottava tietokantafunktion käyttäjätunniste todennettuun istuntoon; jaettu runtime-tietokantatunnus ei yksin todista loppukäyttäjän henkilöllisyyttä. Tuotantoon tarvitaan lisäksi toimittajakohtainen roolien provisioning, salaisuuksien hallinta, yhteysasetukset ja tarkistettu migraatiopolku.

Actions #152:n aiempi dokumentointimerkintä on korjattu: koko workflow valmistui SUCCESS-tilaan, kaikki 17 vaihetta mukaan lukien editorin build ja selainregressiot onnistuivat. Katso [Actions #152](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47209861333).

Tämän uuden roolitoteutuksen hyväksyntä odottaa omaa Actions-ajoaan.

### Roolitestien CI-korjaus ja tulos (03.12.2026)

- Actions #155 epäonnistui testin viimeisessä eskalaatiotarkistuksessa, koska testiyhteys käytti edelleen superuser-istuntoa. PostgreSQL-superuser voi vaihtaa roolia, joten tämä ei todistanut runtime-roolin rajoja. Kyse oli testiasetelmasta, ei tuotantokäyttöoikeuden ohituksesta.
- Testi korjattiin kirjautumaan sisään erillisenä `astral_e4_runtime`-roolina satunnaisella, testin aikana asetettavalla salasanalla. Salasana ei ole tallennettu repositorioon eikä sitä käytetä tuotannossa.
- Actions #156:n PostgreSQL-vaihe PASS: erillinen runtime-kirjautuminen, suorat UPDATE/DELETE-yritykset, skeeman CREATE, funktion omistajan muuttaminen ja owner-rooliin siirtyminen estyivät. Runtime pystyi kutsumaan ainoastaan sille myönnettyä atomista kulutusfunktiota.
- #156:n koko workflow on tämän dokumentointipäivityksen hetkellä vielä editorin build -vaiheessa. Koko CI:tä ei merkitä valmiiksi ennen lopputulosta.
- Actions [#155](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47211126066) ja [#156](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47211393972).


### Erillinen migraatioidentiteetti (03.12.2026)

Roolimallia täsmennettiin erottamaan kolme vastuuta:
- `astral_e4_owner`: NOLOGIN-objektien omistaja.
- `astral_e4_migrator`: erillinen rajattu kirjautumisidentiteetti. Se ei peri omistajan oikeuksia automaattisesti (`INHERIT FALSE)), mutta voi migraatioajossa eksplisiittisesti vaihtaa omistajarooliin (`SET TRUE`).
- `astral_e4_runtime`: sovelluksen rajattu runtime-identiteetti. Ei jäsenyyttä omistaja- tai migraattoriroolissa; vain hyväksyntäfunktion EXECUTE.

CI-testit varmistavat, että migraattori ei voi tehdä DDL:ää suoraan ilman `SET ROLE`, mutta voi tehdä sen eksplisiittisesti omistajana; runtime ei voi vaihtaa kumpaankaan rooliin. Testi käyttää satunnaisia ajonaikaisia salasanoja erillisille yhteyksille. Tämä on yhä vain CI:n PostgreSQL 16 -malli, ei tuotantoon asennettava migraatio.

Uuden mallin CI-ajot ovat käynnissä: [#157](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47212526676), [#158](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47212534636), [#159](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47212556350).

### Kolmen PostgreSQL-roolin CI-varmennus – Actions #157 (04.12.2026)

- Actions [#157](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47212526676) valmistui kokonaan SUCCESS-tilaan. Kaikki 17 päävaihetta onnistuivat, mukaan lukien PostgreSQL 16 -roolitesti, editorin build sekä molemmat selainregressiot.
- Testattu roolijako: `astral_e4_owner` on NOLOGIN-omistaja; `astral_e4_migrator` on erillinen kirjautumisidentiteetti, joka ei peri omistajan oikeuksia vaan käyttää eksplisiittistä `SET ROLE` -vaihtoa; `astral_e4_runtime` on rajattu sovellusrooli.
- Erillinen runtime-kirjautuminen ei voi lukea tai muuttaa maksuturvatauluja suoraan, luoda public-skeeman objekteja, muuttaa funktion omistajaa eikä siirtyä owner- tai migrator-rooliin. Se voi kutsua vain sille myönnettyä atomista hyväksyntäfunktiota.
- Migraattori ei voi tehdä DDL:ää suoraan, mutta voi tehdä sen eksplisiittisesti owner-rooliin vaihtamisen jälkeen. Testi käyttää vain väliaikaista CI-PostgreSQL-palvelua ja satunnaisia testiaikaisia salasanoja.
- Tämä vahvistaa testimallin oikeusrajat, ei tuotantotietokannan provisioningia, salaisuuksien hallintaa, sovelluspalvelimen käyttäjäsidontaa tai tuotantoympäristön asetuksia. API-reitti pysyy suljettuna.
- Ei pysyvää tietokantaa, provideria, live-kutsuja, maksuja, mergeä eikä tuotantopromootiota.


## Erillinen hyväksyntöjen kirjoittajarooli ja sarakekohtainen INSERT (04.12.2026)

CI-testiskeemaan lisättiin `astral_e4_issuer`-rooli erottamaan hyväksyntöjen luonti sovelluksen runtime- ja kulutusrooleista. Issuer saa skeeman USAGE-oikeuden sekä sarakekohtaisen INSERT-oikeuden hyväksyntärivin sisältökenttiin. Sille ei anneta oikeutta asettaa `consumed_at`-kenttää, lukea tai muuttaa hyväksyntärivejä, kirjoittaa quote-/kulukattotauluihin tai suorittaa atomista kulutusfunktiota.

Testi käyttää erillistä issuer-kirjautumista ja todentaa sallitun INSERTin sekä SELECT/UPDATE/DELETE-, kulutusfunktion ja valmiiksi kulutetun rivin lisäämisen estot. Ensimmäinen sarakeoikeuksien tarkistus epäonnistui (#163); skeeman USAGE ja tarkemmat ACL-tarkistukset lisättiin ennen hyväksyttyä ajoa.

Actions [#165](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47214052449) valmistui SUCCESS-tilaan: kaikki 17 päävaihetta onnistuivat, mukaan lukien PostgreSQL-integraatio ja roolirajat, editorin build sekä molemmat selainregressiot.

**Allekirjoituksen luottamusraja:** tietokanta tallentaa allekirjoituksen mutta ei validoi HMACia. Luotetun palvelinpuolisen issuer-palvelun täytyy tarkistaa allekirjoitus ja avainversio ennen tietokantaan kirjoittamista. Issuerin tunnistetietoja ei saa paljastaa selaimelle. Tätä issuer-palvelua ei ole vielä toteutettu tai kytketty suljettuun API-reittiin.

Tämä on vain kertakäyttöisen GitHub Actions PostgreSQL 16 -testikannan varmennus. Tuotantotietokantaa tai pysyvää issuer-palvelua ei ole luotu. Ei provideria, API-avaimia, live-kutsuja, maksuja, mergeä eikä tuotantopromootiota.


## Palvelinpuolinen hyväksynnän myöntäjä (04.12.2026)

Toteutettiin eristetty helper `experiments/AI-BRIDGE01A/paid-approval-issuer.mjs`, joka muodostaa yhden hyväksyntätietueen. Se hakee hinnan ja käyttäjän kulukaton palvelinpuolisilla loader-funktioilla, tarkistaa tarjouksen käyttäjä-/toimintokytkennän ja voimassaolon, vaatii erilliset hyväksyntä-, kustannuksen näyttö- ja kulukaton näyttöehdot, allekirjoittaa tietueen HMACilla ja tarkistaa allekirjoituksen ennen injektoitua INSERT-sovittinta. Hyväksynnällä on lyhyt, rajattu voimassaoloaika. Testit kattavat hylkäävät tapaukset sekä onnistuneen allekirjoitetun tietueen.

Actions [#168](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47214856799) hyväksyi issuer-regression, PostgreSQL-kertakulutus-/roolitestit, editorin buildin ja selainregressiot.

Tämä helper ei yksin toteuta kahden hyväksynnän koko ketjua: se myöntää yhden hyväksynnän kutsua kohti. Kaksi eri hyväksyntää on kerättävä erillisinä tapahtumina, ja olemassa oleva kulutusfunktio kuluttaa ne atomisesti vain kerran. Helperiä ei ole kytketty API-reittiin, käyttöliittymään tai maksupalveluun. Tuotannon avainvarasto, tunnistettu issuer-palvelu ja tietokannan käyttöoikeuksien tuotantokonfiguraatio puuttuvat edelleen. Ei live-kutsuja eikä maksuja.


## Kahden hyväksynnän palvelinvaltuutuskerros (04.12.2026)

- `paid-authorization-service.mjs` kokoaa yhteen tunnistetun käyttäjän mukaiset hyväksyntä-/tarjouslataajat, palvelimelta haettavan kulukaton, HMAC-allekirjoitusten tarkistuksen ja tietokannan atomisen kertakulutusadapterin.
- Palvelu ei hyväksy selaimen antamaa käyttäjätunnistetta todennuksen lähteeksi; kutsujan sopimus on toimittaa vain palvelimen vahvistamasta istunnosta saatu `authenticatedUserId`. Tämä identiteettisidonta on vielä toteutettava varsinaisessa API-/istuntokerroksessa ennen tuotantokäyttöä.
- Yhdistelmätesti varmisti onnistuvan kahden eri allekirjoitetun hyväksynnän ketjun, saman hyväksynnän tunnisteen hylkäyksen, allekirjoitetun kentän muuttamisen hylkäyksen ja puuttuvien palveluiden sulkevan oletuksen.
- Actions [#169](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47261462520) SUCCESS, 19 päävaihetta.
- Tämä ei vielä ole tuotantoadapteri: palvelut ovat injektoitavia, API-reitti on suljettu, eikä pysyvää tuotantotietokantaa, istuntotodennusta, avainvarastoa, provideria tai maksutoimintoa ole kytketty. PostgreSQL-ajo käyttää vain väliaikaista CI-palvelua.


## Luotetun palvelinistunnon identiteettiraja (04.12.2026)

`paid-session-boundary.mjs` ympäröi sekä hyväksynnän myöntämisen että kahden hyväksynnän valtuutuksen. Se hyväksyy käyttäjätunnisteen vain injektoidulta palvelinpuoliselta istuntoresolverilta ja ylikirjoittaa kaikki asiakkaan syöttämät käyttäjätunnisteet. Puuttuva, tunnistamaton, vanhentunut tai virheellinen istunto sulkee toiminnon.

Actions [#170](https://github.com/randuxnet-coder/astral-fusion2./actions/runs/47262197166) valmistui SUCCESS-tilaan: kaikki 20 varsinaista vaihetta onnistuivat, mukaan lukien istuntoraja, PostgreSQL-transaktiointegraatio, editorin build ja selainregressiot.

Tämä on helperin ja testisopimuksen CI-varmennus. Oikeaa tuotantoistuntoresolveria ei ole vielä toteutettu eikä kytketty API-reittiin; testin luotettu istunto on testifixture. API-reitti pysyy suljettuna. Ei tuotantotietokantaa, provideria, avaimia, live-kutsuja eikä maksuja.
