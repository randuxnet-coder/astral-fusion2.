# Astral – yhteinen kehitysprotokolla

Hyväksytty 2026-11-27. Pienet tekniset tarkistuspisteet, suuret toiminnalliset kehityskokonaisuudet.

- GitHub on yhteinen projektimuisti. Work on valinnainen toteuttaja, ei edellytys. ChatGPT voi tehdä itsenäisiä rajattuja muutoksia käytettävissä olevilla työkaluilla.
- Tarkista aina mainin [yhteinen priorisoitu tiekartta](ROADMAP.md), tämä ohje, uusimmat commitit ja olemassa olevat haarat. Tiekartta on ainoa prioriteettijono; Issue #2 on toteutus- ja tarkistuspisteloki. Älä keskeytä toisen toteuttajan aktiivista tehtävää.
- Varaa tehtävä GitHub-issuessa: toteuttaja, haara, lähtö-SHA, tiedostovastuu, hyväksymiskriteerit, riippuvuudet. Eri tehtävät eri haaroihin. Jos vastuu epäselvä, tee vain erillinen auditointi tai riippumaton tehtävä.
- Workin poissa ollessa jatka tiekartan korkeimman prioriteetin toteutuskelpoista tehtävää. Yksi aktiivinen toteutuskokonaisuus; ei erillistä Work-jonoa. Keskeneräinen työ siirtyy vain kirjattuna: commit, testit, avoimet kohdat ja palautuspiste. Älä aloita alusta.
- Päivitä lähdekoodin eheysmanifesti samassa commitissa. Käytä GitHub CI:tä; älä muuta tuotannon Vercel-asetuksia rinnakkaisesta tehtävästä. Julkaisu vain sovitusta hyväksytystä SHA:sta.
- Raportoi suunniteltu, toteutettu, automaattisesti testattu, Galaxy A16:lla vahvistettu ja verkkoon julkaistu erikseen. Älä arvaa puuttuvia tuloksia.
- Tarkista olemassa olevat ACTOR05b–f-haarat ja PR #5 ennen muutoksia. Älä käynnistä päällekkäistä korjausta. Säilytä vanhat haarat ja tarkistuspisteet.
- Seuranta: https://github.com/randuxnet-coder/astral-fusion2./actions ja https://vercel.com/randuxnet-4977/astral-fusion2-alfa/deployments . Tuotanto https://astral-fusion2-alfa.vercel.app/ .

## Riippumaton vertaisarviointi (hyväksytty 28.11.2026)

- Julkinen [PEER-REVIEW.md](PEER-REVIEW.md) on vertaisarvioijan vakaa aloitusosoite. Main on projektimuisti; lähdekoodin tarkka SHA ja elävä kehityshaara eritellään. Arvioija saa julkisen lukuoikeuden kautta tiedot, ei kirjoitus-, CI- tai julkaisuoikeuksia. Ei tunnusten tai avainten jakamista.
- Toteuttava agentti päivittää katselmointisivun merkittävällä tarkistuspisteellä ja uusien olennaisten varmennettujen testitulosten jälkeen. Merkitse SHA, testit, avoimet kohdat, palautuspiste ja lähdelinkit. Käynnissä olevaa tai suorittamatta jäänyttä testiä ei merkitä hyväksytyksi. Sivun tiedot ovat viimeksi varmennettu tilanne, eivät automaattinen live-syöte.
- Riippumaton arvioija antaa perustellut havainnot, vaihtoehdot ja testattavat hypoteesit. Arvio ei ole toteutuskomento. Toteuttaja vertaa havaintoja koodiin ja todellisiin testituloksiin; käyttäjä hyväksyy merkittävät suunnanmuutokset. Tallenna hyväksytyt päätökset olemassa olevaan tiekarttaan ja Issue #2:n tapahtumalokiin, ei uusia rinnakkaisia työjonoja.
- Katselmointi ennen merkittäviä arkkitehtuurimuutoksia, uusia yhteisiä moottoreita ja rakennusketjun purkamista; tarvittaessa toistuvissa virheissä ja suurissa tarkistuspisteissä. Ei pakollista katselmointia jokaiselle pienelle commitille. Ei automaattista AI-katselmointia/API-avainta ennen erillistä suunnitelmaa ja hyväksyntää.
- Älä julkista salaisuuksia, yksityisiä tallennustietoja tai käyttäjän tunnuksia. Jos arvioija ei pääse koodiin, kirjaa lähderajoitus eikä keksittyä analyysia. Tarvittaessa käytä erikseen rajattua lähdevientiä.

## Siirtyminen uuteen toimintamalliin
Work viimeistelee vain parhaillaan kesken olevan teknisen osan turvalliseen tarkistuspisteeseen, ei koko kehityskokonaisuutta. Testaa ja tallenna osa, kirjaa keskeneräiset tehtävät, tiedostovastuut ja palautuspiste yhteiseen työjonoon (#2). Ota uusi protokolla käyttöön vasta tämän jälkeen. Älä peruuta, hävitä tai aloita uudelleen jo tehtyä työtä. Sama sääntö koskee tulevia ohjemuutoksia.

## MENU-CORE02 – sitova käyttöliittymäperiaate (29.11.2026)

Noudata [hyväksyttyä suunnitelmaa](MENU-CORE02.md). Kaikki uudet komennot samaan rekisteriin, yksi käsittelijä ja yhteinen valikko-/kosketuskoordinaattori. Ei rinnakkaisia tai päällekkäisiä valikoita; useat oikopolut sallitaan samaan toimintaan. Vanha näkyvä kontrolli poistetaan vasta varmennetun korvaajan jälkeen. Päällekkäisyyden regressiotesti pakollinen. Yksi XYZ-maailma ja muutoshistoria, yksi päätyötila; pienoisikkuna vain avustaviin valintoihin ja katseluun. Poikkeukset hyväksytettävä erikseen.


## CI-OPT01 – porrastettu testaus (hyväksytty 29.11.2026)

Valikkojen viimeistely säilyy ensisijaisena. CI-OPT01 on sen tukitoimi, ei uusi rinnakkainen työjono. Pienet välitallennukset eivät yksin edellytä täyttä hyväksyntää; erottele suoritetut, ohitetut, epäonnistuneet ja avoimet testit.

- T1: nopea syntaksi-, invariantti-, geometria- ja asset-tarkistus.
- T2: rajattu toiminnallinen integraatiotesti ja riippuvuudet; ensimmäinen kohde MENU-CORE02:n kuuden näyttökoon skin-testi, rakennus ja Chromium tarvitaan edelleen.
- T3: koko nykyinen hyväksyntäsarja tarkalle SHA:lle ennen yhdistämistä tai julkaisemista, myös suorituskyky ja tietojen eheys. Fyysinen käyttötesti ja tuotantolupa erillisinä. Tuntematon tai laaja muutos → T3.
- Ensimmäinen toteutus eristetyssä haarassa: 55633755 irrottaa olemassa olevan skin-testin myös omaksi CLI-tapauksekseen; 6cd8c982 lisää workflow_dispatch-valinnan T1/T2/T3 (oletus T3, T1/T2 vain pilotissa), uudet nopeat lähdetestit sekä automaattisten vanhentuneiden ajojen peruutuksen saman pilotin tapahtuma/ref-ryhmän sisällä. Automaattinen push/PR pysyy toistaiseksi T3-tasolla; manuaalinen T1/T2 ei ole merge- tai julkaisulupa. Eri tapahtumatyyppejä tai nimenomaisesti pyydettyjä ajoja ei peruuteta keskenään. Ei tuotannon asetusten muutosta. CI ja manuaalisten valintojen toiminta vielä varmennettava.
- Automaattinen riippuvuusvalinta ja rakennus-/Chromium-välimuisti vasta mitatun, turvallisen suunnitelman jälkeen; ei arvattua säästöprosenttia. Älä pienennä regressiokattavuutta vain testien nopeuttamiseksi. Merkitse jokaisen tarkistuspisteen käytetty taso ja viimeisin T3-vihreä palautuspiste.


## Jatkuvuusportti – hyväksytyn suunnitelman lukeminen (30.11.2026)

Tämä täsmentää olemassa olevaa projektimuisti- ja hyväksyntäkäytäntöä, ei muodosta uutta työjonoa. Jokaisessa uudessa keskustelussa ja Work-istunnossa ennen sovelluskoodin muuttamista: lue ROADMAP.md, tehtävän varsinainen hyväksytty suunnitelma (esim. MENU-CORE02.md E–G), Issue #2:n viimeisimmät asiaankuuluvat tarkistuspisteet ja fyysinen palaute sekä tarkista kehityshaaran elävä SHA. Tunnista nimenomainen suunnitelmakohta, viimeinen vihreä palautuspiste ja uusin käyttäjän hyväksymä muutos. Pelkkä keskustelun tiivistelmä ei korvaa lähdedokumenttia. Jos suunnitelmaa ei löydy, etsi se ensin GitHubista ja aiemmista keskusteluista; ilmoita puuttuva tieto, älä keksi korvaavaa toteutusta. Ristiriidassa uusin nimenomainen käyttäjän päätös ohittaa vanhan kohdan; muuta hyväksyttyä suunnitelmaa vain käyttäjän luvalla. Kirjaa hyväksyntä ja rajaus samaan kanoniseen suunnitelmatiedostoon heti, ennen toteutusta; ehdotukset ja varmennetut tulokset erikseen. Käyttäjän taukopäätös säilyy myös istunnon vaihtuessa. Ei tarpeetonta uudelleensuunnittelua, rinnakkaista suunnitelmatiedostoa tai tuotantojulkaisua.


## Tiekartan päivitysportti ROADMAP-SYNC01

- Kanoninen tiekartta on aina `main:docs/ROADMAP.md`. Kehityshaaran puuttuva tai vanha dokumentti ei ole syy luoda toista tiekarttaa tai yhdistää sovelluskoodia mainiin. Lue mainin nykyinen versio ja HEAD ennen dokumentaatiomuutosta.
- Toiminnallisen tarkistuspisteen jälkeen ja ennen seuraavaa vaihetta tarkista aktiivisen kehityshaaran HEAD, samaan SHA:han sidotut CI-ajot ja tarvittaessa testilokit. Erota käynnissä, onnistunut, epäonnistunut ja ohitettu; fyysinen testaus, T3 ja julkaisu erikseen. Kirjaa viimeksi varmennettu SHA, palautuspiste, avoimet asiat ja seuraava vaihe tiekartan nykyiseen tilannekuvaan, tehtäväriviin ja Issue #2:n lokiin. Päivitä PEER-REVIEW.md:n aloituslinkit merkittävillä tarkistuspisteillä; historialliset havainnot säilyvät päivättyinä.
- Tee dokumentaatiomuutos mahdollisuuksien mukaan yhtenä mainin dokumentaatiocommitina ilman sovelluskoodin yhdistämistä. Käytä tuoretta lähtö-SHA:ta ja ehdollista ref-päivitystä tai tiedoston blob-SHA:ta; ristiriidassa lue uusin versio ja sovita vain muuttuneet kohdat. Älä ylikirjoita toisen toteuttajan päätöksiä.
- Lue mainin muuttuneet tiedostot takaisin ja varmista sisältö, commit-SHA sekä suorat lähde- ja testilinkit. Kirjaa onnistunut dokumentaatiopäivitys Issue #2:een. Jos kirjoitus tai lukuvahvistus epäonnistuu, merkitse tiekarttapäivitys avoimeksi Issue #2:een; älä väitä sitä tehdyksi. Seuraavan istunnon jatkuvuusportti tarkistaa ja korjaa mahdollisen viiveen ennen uutta toiminnallista toteutusta. Keskeneräinen tekninen työ säilytetään.
- Tämä on olemassa olevan työjonon dokumentaatiokäytäntö, ei uusi prioriteettijono, julkaisuautomaatio tai uusi CI-ajo jokaisesta kirjauksesta. Tiekartan tilannekuva on viimeksi varmennettu eikä automaattinen live-syöte; ajantasaisen HEADin ja CI:n linkit säilyvät aina näkyvissä.
