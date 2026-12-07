# Astral / Fusion 2 — kehityshaara

Tässä haarassa on GIT04-palautuksen 466 alkuperäistä tiedostoa varsinaisessa projektijuuressa (lähdepuu 12affd82ad1a7ec9d2cdf2c4166b9252f9441b69). Muutoksia sovelluslogiikkaan ei tehty siirrossa. Alkuperäinen palautushaara säilyy.

## Rakennus
- GitHub Actions: asenna riippuvuudet, suorita npm run vercel-build ilman verkkoyhteyttä, tarkista tulokset. Rakennus muokkaa väliaikaisia tiedostoja; käytä puhdasta checkoutia.
- GIT05: onnistunut, run 45611843168, Node v24.22.3. Offline-HTML 6 002 028 tavua, ylittää alkuperäisen 2 Mt tavoitteen; puhelinkäyttö lentotilassa ei tässä versiossa varmennettu.
- GIT06: esikatselu dpl_32B7sdVpLXCyjZQVycYGnRUMDFui, https://astral-fusion2-alfa-bb2tk5zjq-randuxnet-4977.vercel.app/ . Julkaistu palautetun lähdekoodin SHA-1-tiedostoviitteillä, ei natiivilla Git-kytkennällä. Tuotanto dpl_5tf3VfQz3YJL8z6vFiJYD8D1AqWv säilytetään.

## Jatko
- GitHub on ensisijainen kehityslähde. Vercel vain erikseen valituille käyttötestiversioille ja hyväksytyille julkaisuille. Ei automaattisia Vercel-julkaisuja jokaisesta commitista.
- Nykyinen lähtötaso CAM01d5. Uudempien checkpointien ja CAM01d8-prototyypin yhdistäminen erillisenä muutoksena; ei ominaisuuksien regressioita.
- Galaxy A16: kammio, kamera, laskin, huolto–liitutaulu–paluu, Tarot, observatorio, animaatiot ja offline-reaktori erikseen.
- Google Drivea ei siivota ennen palautus- ja käyttötestien hyväksyntää. Omistajan avainta ei siirretä GitHubiin.

## Ajantasainen tiekartta

Projektien yhdistämisen, GitHub-PR:ien, Vercel-tilanteen ja julkaisun hyväksymiskriteerien ajantasainen seuranta on tiedostossa [docs/ROADMAP.md](docs/ROADMAP.md). Päivitetty 7.12.2026. GitHub on ensisijainen lähde; Vercelin preview ei tarkoita tuotantojulkaisua.
