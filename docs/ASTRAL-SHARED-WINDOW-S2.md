# Astralin yhteinen huoltoikkuna – S2

Päiväys: 2026-12-06  
Haara: `feature/astral-shared-window-s2`  
Tila: lähdekoodin S2-kytkentä ja QA-rakennus. Ei yhdistetty päähaaraan eikä julkaistu tuotantoon.

## Toteutus

- Yhteinen tilaydin: `games/astral-chase/astral-window-core.mjs`.
- Reaktorin käyttöliittymäsovitin: `reactor-source/shared-window-s2.mjs`.
- Sovitin kytkeytyy olemassa olevaan CP209-huoltoikkunaan ja sen otsikkopalkkiin.
- Erillinen Piilota/Avaa-huoltoikkuna-painike piilottaa vain käyttöliittymäpaneelin. Se ei kutsu CP209:n sulkemista eikä muuta huoltopaikan varausta.
- Jos CP209:n oma Sulje-toiminto sulkee huoltonäkymän, yhteinen painike voi avata saman varatun osan uudelleen CP210:n olemassa olevalla reopen-rajapinnalla.
- Otsikkopalkista voi siirtää ikkunaa; erillisestä kahvasta voi muuttaa kokoa. Asettelu tallennetaan paikallisesti ja palautetaan suljettuna.
- Käyttöliittymä ei luo uutta canvas-elementtiä eikä uutta WebGL-renderöijää. Se ei kirjoita reaktorin laskentaan, fysiikkaan tai geometriaan.

## Tarkistukset

- S1-tilaytimen testit: 6.
- S2-asettelutestit: 3.
- Node-syntaksitarkistukset: core, UI-sovitin ja build-patch.
- QA-rakennus käyttää alkuperäistä 5 039 183 tavun reaktorilähteen SHA-1-tarkistetta ja alkuperäistä patch/build-ketjua.
- CP-R4c1:n iframe-kytkennän tekstihaku muutettiin välilyöntiä sietäväksi; toiminnallinen korvaus pysyy samana.

## Rajaus ja hyväksyntä

CI:n onnistuminen todistaa syntaksin, yksikkötestit ja offline-QA-HTML:n rakentumisen. Se ei todista käyttöliittymän visuaalista toimintaa selaimessa tai puhelimessa.

Avoinna ennen hyväksyntää:
1. Selaimessa varmista, että Piilota/Avaa toimii CP209:n ollessa aktiivinen.
2. Varmista, että piilotus ei muuta CP209:n `active`-, `slot`- tai `count`-tilaa.
3. Varmista kosketussiirto ja koonmuutos puhelimessa.
4. Varmista, että kameran eleet toimivat ikkunan ulkopuolella ja ikkunan painikkeet eivät välitä eleitä kameralle.
5. Varmista uudelleenavaus CP210:n kautta ja huolto-osan säilyminen.

Tuotantoa, päähaaraa, Vercel-aliasta tai julkaisulinkkiä ei muuteta tässä vaiheessa.
