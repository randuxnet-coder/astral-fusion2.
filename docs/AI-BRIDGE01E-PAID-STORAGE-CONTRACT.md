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
