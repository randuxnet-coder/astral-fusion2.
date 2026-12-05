# Astral / Fusion 2 — kehityshaara

Tässä haarassa on GIT04-palautuksen 466 alkuperäistä tiedostoa varsinaisessa projektijuuressa (lähdepuu 12affd82ad1a7ec9d2cdf2c4166b9252f9441b69). Muutoksia sovelluslogiikkaan ei tehty siirrossa. Alkuperäinen palautushaara säilyy.

## Rakennus
- GitHub Actions: asenna riippuvuudet, suorita npm run vercel-build ilman verkkoyhteyttä, tarkista tulokset. Rakennus muokkaa väliaikaisia tiedostoja; käytä puhdasta checkoutia.
- GIT05: onnistunut, run 45611843168, Node v24.22.3. Offline-HTML 6 002 028 tavua, ylittää alkuperäisen 2 Mt tavoitteen; puhelinkäyttö lentotilassa ei tässä versiossa varmennettu.
- GIT06: esikatselu dpl_32B7sdVpLXCyjZQVycYGnRUMDFui, https://astral-fusion2-alfa-bb2tk5zjq-randuxnet-4977.vercel.app/ . Julkaistu palautetun lähdekoodin SHA-1-tiedostoviitteillä, ei natiivilla Git-kytkennällä. Tuotanto dpl_5tf3VfQz3YJL8z6vFiJYD8D1AqWv säilytetään.

## Pupupeli ja Liitutaulu — yhteinen hahmomallipolku (tilanne 2026-12-05)

### Pupu: kaksisuuntainen yhteys on toteutettu lähdekoodissa
- Yhteinen pupumalli ja luuranko: `games/astral-chase/rabbit-character.mjs`; pelin animaatio käyttää samaa hahmorakennetta.
- Liitutaulu tuo pupun 3D-työpöydälle erillisinä XYZ-osina. Osia voi valita, siirtää, skaalata ja vaihtaa niiden materiaalia; muutokset ovat kumottavissa.
- Liitutaulun tallennus käyttää omaa selaimen paikallista avainta `astral.character.library.rabbit.v1`. Pupupeli lukee saman avaimen ja sovittaa muokatun geometrian animoituun pupurunkoon.
- Projektin vienti-/palautuskirjasto ottaa pupun tallennuksen mukaan. Tallennus on paikallinen samaan selaimen alkuperään; tämä ei ole vielä palvelinpohjainen tai laitteiden välinen synkronointi.

### Kettu: oma hahmo ja erillinen kirjasto
- Ketulla on oma luuranko, kävely-/juoksurytmi ja Liitutaulu-vienti: `games/astral-chase/fox-rig.mjs` ja `fox-character.mjs`.
- Liitutaulun kettu-editori käyttää omaa avainta `astral.character.library.fox.v1`; pupun tallennus ei korvaudu ketun tallennuksella eikä päinvastoin.
- Ketun osien valinta, XYZ-siirto, XYZ-kierto (asteina), koon muutos ja materiaalin vaihto käyttävät yhteistä 3D-osamuokkausrajapintaa. Kierto tehdään oikeille 3D-pisteille osan keskipisteen ympäri. Uusin anatomiatarkennus: erillinen vaalea rintaturkki, tummat tassut ja varpaat, omat mustat silmämateriaalit sekä kaksiosainen valkoisen hännänkärjen tuuheus. Kaikki lisäykset ovat erikseen valittavia ja muokattavia 3D-osia. Ketun pelihahmoksi kytkentää ei ole vielä toteutettu: tällä hetkellä kettu on Liitutaulun hahmokirjastossa, ei pupupelin pelattava hahmo.

### Varmennus ja avoimet kohdat
- GitHub Actions -ajo `47557659843` läpäisi 17 tarkistusta (sekä saman commitin push-ajo `47557652782`) (mm. pupun ja ketun hahmomoduulit, Liitutaulun sillat, geometriamuunnos ja staattinen pupupelin julkaisu). Tämä on lähdekoodi-/CI-varmennus, ei käyttöliittymän visuaalinen hyväksyntä.
- Avoinna: selaimessa tehtävä todellinen lisäys–muokkaus–kumoa–tallenna–avaa-pupupeli uudelleen -testi; erillinen ketun vastaava tallennus- ja eristystesti; Android-/Galaxy-puhelimen kosketus- ja suorituskykytesti.
- Ei vielä väitetä, että puhelin- tai selainkäyttö olisi varmennettu. PR #19 pysyy luonnoksena; tuotantoa ei ole muutettu eikä tätä kehityshaaraa ole yhdistetty.

## Jatko
- GitHub on ensisijainen kehityslähde. Vercel vain erikseen valituille käyttötestiversioille ja hyväksytyille julkaisuille. Ei automaattisia Vercel-julkaisuja jokaisesta commitista.
- Nykyinen lähtötaso CAM01d5. Uudempien checkpointien ja CAM01d8-prototyypin yhdistäminen erillisenä muutoksena; ei ominaisuuksien regressioita.
- Galaxy A16: kammio, kamera, laskin, huolto–liitutaulu–paluu, Tarot, observatorio, animaatiot ja offline-reaktori erikseen.
- Google Drivea ei siivota ennen palautus- ja käyttötestien hyväksyntää. Omistajan avainta ei siirretä GitHubiin.
