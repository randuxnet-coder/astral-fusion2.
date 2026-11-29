# Astral / Fusion 2

Julkinen Astralin lähdekoodi- ja projektimuistivarasto. Astral yhdistää 3D-reaktorin konseptiseulonnan, XYZ-liitutaulun, Tarotin ja observatorion. Mallisimulaatio ei ole laitosohjausta eikä tekninen validointi.

## Aloita tästä

- **[Vertaisarvioijan ajantasainen katselmointisivu](docs/PEER-REVIEW.md)** – lähdekoodin tarkka SHA, viimeisimmät varmennetut testit, avoimet kysymykset ja suorat koodilinkit. Tarkoitettu riippumattomaan lukukatselmointiin.
- [Yhteinen tiekartta](docs/ROADMAP.md) – ainoa priorisoitu työjono.
- [Kehitysprotokolla](docs/DEVELOPMENT-PROTOCOL.md) – lue jatkuvuusportti ennen toteutusta.
- [Liitutaulun hyväksytty käyttöliittymäsuunnitelma](docs/MENU-CORE02.md) – mukaan lukien E–G: 2D/3D, pienoisikkuna, magneetit; tarkista uusin jatkuvuusmerkintä.
- [Rakennusketjun kartoitus](docs/BUILD-DEPENDENCIES.md)
- [Tarkistuspisteloki](https://github.com/randuxnet-coder/astral-fusion2./issues/2)
- [Kehityskoodi](https://github.com/randuxnet-coder/astral-fusion2./tree/fix/actor05c-camera-frame)
- [Yhteinen kehityshaara](https://github.com/randuxnet-coder/astral-fusion2./tree/fix/bug-cam01)
- [Tuotanto](https://astral-fusion2-alfa.vercel.app/)

## Haarojen tarkoitus

Main sisältää projektimuistin ja dokumentaation, ei rakennettavaa sovellusta. Kehityskoodi, package.json, build.mjs, vercel.json ja testit löytyvät kehityshaaroista. Tuotanto on erikseen valittu lähdeversio; katso katselmointisivulta viimeisin varmennettu SHA. Repo on julkinen, ja nimen loppupiste kuuluu osoitteeseen.

## Periaatteet

- Yksi Astral, yhteinen lähdepohja ja erillinen offline-reaktorin rakennustulos.
- Tuotanto vain käyttäjän erikseen hyväksymästä lähdeversiosta. Kehitys- ja testijulkaisut erikseen.
- Varmennetaan lähdekoodi, riippuvuudet, reititys, rakennus ja palautuspiste.
- Automaattiset testit, fyysisen laitteen käyttötestit ja julkaisu raportoidaan erikseen.
- Riippumaton vertaisarvioija lukee; toteuttava agentti tallentaa hyväksytyt muutokset. Ei tunnusten tai kirjoitusoikeuksien jakamista arvioijalle.
- Avaimia, tunnuksia tai yksityisiä tallennustietoja ei julkaista.

Aiempi 25.11.2026 alustustilanne säilyy Git-historiassa. Se ei enää kuvaa kehityshaarojen sisältöä.
