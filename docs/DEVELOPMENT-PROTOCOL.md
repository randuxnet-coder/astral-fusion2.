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
