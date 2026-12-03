# AI-BRIDGE01A1 – tunnisteet ja yhteinen kumoaminen

Tila 02.12.2026: rajattu lähdeauditointi ja sopimusluonnos, ei toteutettu suoritusrajapinta. Tiekartta 3.12. Lähtöjulkaisu e9fa325ad0a29cf31dde52435cd7604e762e2354; aiempi parametriauditointi f6196cacc8956f8bddbb21302467b301bf511d39. Lähdeviitteet koskevat lähtöversion lähteitä, eivät kokonaan varmennettua generoitua runtimea.

## Havaitut natiiviedellytykset

| Alue | Nykyinen lähde | Rajoitus omien työkalujen kannalta |
|---|---|---|
| XYZ-magneetin tunniste | board-source/board/liitutaulu/02cz-3d.js:114–155, 288–345: _b13cUID, ankkurin role ja vertex/segment | Tunniste luodaan tarvittaessa; b13c7Attach kirjoittaa metadataa. Lukuauditointi ei saa kutsua sitä muuttumattomaksi getteriksi olettaen. Tunnisteiden yksilöllisyys, tuonti ja reload varmistettava. |
| Animaation kohde | sama tiedosto:3407–3446: dragon:, group:, stroke:, index: | index: on muuttuva listapaikka eikä kelpaa pysyväksi työkalun kohdeviitteeksi. sourceId voi palauttaa monta osumaa, ryhmä on erillinen identiteettityyppi. |
| Geometrian historia | sama tiedosto:2583–2590: snapshot, remember, restoreEdit, undoEdit, redoEdit | Snapshot sisältää tasot, vedot, planeId ja ankkurit; ei koko projektin kaikkia alijärjestelmiä. Tyhjän undo-pinon fallback voi poistaa vedon. changed kutsuu localSave. |
| Ryhmämuunnos | sama tiedosto:2674–2739: K055N preview/commit/cancel | Esikatselu muuttaa pisteitä muistissa; commit tallentaa, cancel palauttaa alkuperäiset pisteet. Ei yksin takaa monivaiheisen työkalun atomisuutta. |
| Reittihistoria | routes-d07a.js:31–54 | Oma history/future, restore tyhjentää historiat, reitin tunniste luodaan laskurilla. Pysyvyys ja uudelleenkäytettyjen tunnisteiden erottelu varmistettava. |
| Nivelhistoria | joint-d07g.js:4–24 | Omistajakohtainen historia, tarkistaa nykyiset raidat ennen kumoamista. Ei koko projektin yhteinen historia. |
| Paikallinen projektipaketti | d16zk-project-library.js:4–46,99–116,258 | Usean paikallisen avaimen snapshot/validate/atomicRestore; palautuskopio ennen kirjoituksia, rollback parhaansa mukaan. Ei osoitettu automaattisesti turvalliseksi live-työkaluketjun transaktioksi. |
| Generoitu projektikirjasto | experiments/SCENE-CLOCK01/editor-patch.mjs:744–854,2566–2568 | Async restore, paikallinen pakettivarasto ja huoltojournali. Nämä säilytetään; ei suoraa avainten kirjoittamista AI:lta eikä huoltosuojien ohitusta. |

## Sopimusluonnos (ei hyväksytty ulkoinen API)

Työkalun määrittely, sen versio, työvaiheen tunniste, kohdeviite ja projektin tunniste ovat erillisiä. Uusi ID ei saa tarkoittaa listan järjestysnumeroa, näyttönimeä tai verkkosivun osoitetta. Työkalun sisäisen vaiheen tuottamaan kohteeseen viitataan vaihetuloksen kautta; natiivimoottori antaa todellisen tunnisteen. Käyttäjän valitsemaan olemassa olevaan kohteeseen viitataan tyypitetyllä ja projektikohtaisella pysyvällä natiiviviitteellä. Ei hiljaista fallbackia lähimpään kohteeseen, indeksiin tai samannimiseen objektiin. Puuttuva, moniselitteinen tai vanhentunut viite estää toiminnon ennen muutosta.

Työkalun määrittely kuvaa sallittuja natiivitoimintoja, parametreja ja riippuvuuksia, ei suoritettavaa JavaScriptiä. Versioitu määrittely ja natiivin käsittelijän sopimus tarkistetaan ennen käyttöä. Numerot ovat äärellisiä ja tyypiltään numeroita, ei merkkijonojen automaattista muunnosta. Yksiköt ovat eksplisiittisiä: XYZ:n nykyistä yksikköä ei oleteta millimetriksi. Riippuvuudet ratkaistaan etukäteen, tuntematon/puuttuva/kiertävä riippuvuus hylätään. Täsmälliset rajat, parametrit ja versiointikäytännöt hyväksytään ennen suoritusrajapintaa.

### Yhteinen työkalutapahtuma

1. Varmista aktiivisen projektin identiteetti ja revision vastaavuus sekä natiivitoimintojen käytettävyys, kohdeviitteet, luvat, rajat ja valikon/toimintatilan omistajuus.
2. Näytä esikatselu, joka ei muuta tallennettua projektia; käytä olemassa olevia natiivin esikatselun mahdollisuuksia vain niiden todistetussa vaikutusalueessa.
3. Käyttäjän vahvistus koskee juuri esikatseltua versiota, parametreja ja kohteita. Vanhentunut esikatselu hylätään.
4. Suorita samaa natiivia geometria-, nivel-, reitti- ja projektimoottoria käyttäen. Koordinoitu transaktio koko työkalun vaikutusalueella, ei erillistä rakennusmoottoria tai kilpailevaa historiaa.
5. Onnistuneesta työkalun käyttökerrasta yksi looginen kumottava kokonaisuus, jonka sisäiset työvaiheet näkyvät. Virhe, peruutus tai tallennuksen epäonnistuminen: alkuperäinen sisältö ja historia säilytetään; myös keskeytyneen palautuksen tila tunnistetaan. Ei osittaisen tuloksen merkitsemistä onnistuneeksi.

## Hyväksyntä ennen kytkentää

- Sama kohde säilyy uudelleenavauksessa ja 2D/3D-projektion vaihdossa; järjestyksen muutos ei vaihda kohdetta.
- Puuttuva, väärän projektin, duplikaatti tai index:-viite hylätään.
- Katalogin lukeminen ja esikatselu eivät muuta tallenteita; tarkista myös metadata ja mahdolliset viivästetyt tallennuskirjoitukset.
- Hyväksytty monivaiheinen työkalu kumoutuu ja palautuu kokonaisuutena, myös reitti/nivel/geometria; alkuperäisen sisäisen historian kanssa yhteensopivasti.
- Tahallinen vika keskivaiheessa, käyttäjän peruutus, vanhentunut versio, tallennusvirhe ja uudelleenlataus: eheys tarkistetaan ennen ja jälkeen.
- Kaikki pysyy paikallisena; ei tuotanto- tai käyttäjäprojektimuutoksia tässä lukuauditoinnissa.

Avoin: koko generoidun koodin identiteetti- ja historiakattavuus, projektirevision ja transaktion yhteensovitus, tarkat skeemat sekä todelliset selaintestit. Nykyiset 111/111 mallitarkistusta ja kolme selaintilaa SHA b4d6334a eivät testaa tätä sopimusta. Tuotantoreittien varmennusportti säilyy. Seuraava rajattu valmistelu: katalogin sisäisen parametrimallin tiukka, ei-suorittava validointi.
