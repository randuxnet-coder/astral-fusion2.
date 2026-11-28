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

## Siirtyminen uuteen toimintamalliin
Work viimeistelee vain parhaillaan kesken olevan teknisen osan turvalliseen tarkistuspisteeseen, ei koko kehityskokonaisuutta. Testaa ja tallenna osa, kirjaa keskeneräiset tehtävät, tiedostovastuut ja palautuspiste yhteiseen työjonoon (#2). Ota uusi protokolla käyttöön vasta tämän jälkeen. Älä peruuta, hävitä tai aloita uudelleen jo tehtyä työtä. Sama sääntö koskee tulevia ohjemuutoksia.
