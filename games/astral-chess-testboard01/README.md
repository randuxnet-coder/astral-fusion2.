# Astral — Shakin testilauta

Erillinen shakin testilauta ja paikallinen shakkivastustaja.
Tehtäväviite: **ASTRAL-CHESS-TESTBOARD-20261210-01**.
Haara: `feature/astral-chess-testboard01` (perustettu mainista
`1bf3dc7115f36c8c1a84777dba7ee2f2202e9bc7`).

## Toteutettu

- **`chess-engine.mjs`** — pieni, riippuvuudeton shakin sääntömoottori
  (ES-moduuli, ei ulkoisia kirjastoja, ei verkkoyhteyttä):
  - laillisten siirtojen generointi kaikille nappuloille
  - vuorojärjestys, shakki, matti, patti
  - linnoitus (lyhyt + pitkä, molemmat värit), ohestalyönti, korotus (Q/R/B/N)
  - 50 siirron sääntö ja riittämätön materiaali tasapelinä
  - FEN-luku/kirjoitus, SAN-merkintä (+/#), siirron kumoaminen
  - `perft`-laskenta siirtogeneroinnin tarkistamiseen
- **`chess-opponent.mjs`** — kevyt paikallinen vastustaja mustille:
  yhden puoli­siirron ahne arvio (materiaali + pieni sijaintibonus),
  matti valitaan aina, patti vältetään, tasapisteissä satunnainen valinta.
  Ei ulkoista AI-API:a eikä palvelinriippuvuutta. Vaikeustasot jätetty
  myöhempään (spec).
- **`chess-testboard.html`** — erillinen, responsiivinen testilaudan UI
  suomeksi, ensisijaisesti puhelimen kosketusnäytölle:
  - napauta nappulaa → lailliset kohderuudut näkyvät pisteinä/renkaina
  - korotusvalikko (Q/R/B/N), shakki/matti/patti-tila suomeksi
  - siirtohistoria SAN-muodossa, "Uusi peli", "Kumoa siirto" (kierros)
  - Unicode-nappulat, ei kuvia, ei kirjautumista, evästeitä, analytiikkaa
    eikä verkkoyhteyttä; ei koske Astralin maailmoja tai aloitussivua

## Toteutustavan valinta

Repossa ei ole ennestään shakkilautaa, shakkimoottoria eikä sopivaa
nappula-/ruudukko-UI:ta (koodihaut `chess`, `shakki`, `nappula`,
`chess.js`, `board` mainissa 2026-12-10: 0 osumaa). Kevyin luotettava
tapa oli pieni oma sääntömoottori ilman riippuvuuksia: ulkoinen
kirjasto (esim. chess.js) olisi vaatinut vendorauksen/npm-riippuvuuden
eikä toisi testattua etua tässä rajauksessa. Sääntöjen oikeellisuutta
ei oletettu, vaan se varmistettiin perft-testeillä (alla).

## Testattu

Ajo paikallisesti Node.js:llä (katso "Testausympäristö"):

```sh
node --test games/astral-chess-testboard01/chess-engine.test.mjs
node --test games/astral-chess-testboard01/chess-opponent.test.mjs
```

- `chess-engine.test.mjs`: **29/29 PASS**
  - aloitusasetelma (20 siirtoa, FEN täsmää), lailliset/virheelliset
    siirrot, kiinnitetty nappula, kuningas shakkiin, vuorojärjestys, undo
  - narrin matti, oppineen matti, shakki, patti, riittämätön materiaali
  - linnoitus molemmin puolin ja molemmilla väreillä (26 siirtoa tyhjällä
    laudalla), linnoitus uhatun ruudun kautta / shakissa kielletty,
    tornin siirtyminen, oikeuden katoaminen
  - ohestalyönti (laillinen + sotilaan poisto, kaksoisaskeleen ruutu,
    kuninkaan paljastava ohestalyönti kielletty)
  - korotus (4 vaihtoehtoa, Q/R/B/N, lyömällä)
  - SAN (e4, Nf3, O-O, Qd7+, a8=Q+)
  - perft: aloitusasema syvyydet 1–4 (20/400/8902/197281), Kiwipete
    1–3 (48/2039/97862), asema 3 1–4 (14/191/2812/43238), asema 4 1–3
    (6/264/9467), asema 5 1–3 (44/1486/62379) — kaikki täsmäävät
    vakiintuneisiin vertailuarvoihin
- `chess-opponent.test.mjs`: **8/8 PASS**
  - laillinen siirto aloitusaseman jälkeen, kuningattaren lyönti voittaa
    sotilaan lyönnin, matti valitaan kun tarjolla, ei siirtoa matissa,
    arvioinnin tasapaino, kokonainen 100 puoli­siirron peli satunnaista
    valkoista vastaan ilman kaatumista (FEN pysyy jäsennyskelpoisena)
- UI: syntaksi tarkistettu (`node --check` moottorille, vastustajalle ja
  HTML:n inline-moduulille), HTML:ssä ei ulkoisia viitteitä, kaikki
  `getElementById`-tunnisteet löytyvät dokumentista.

## Ei testattu / vielä puuttuva

- **Selain- ja puhelintestausta ei ole tehty.** HTML-UI:ta ei ole avattu
  selaimessa eikä kosketusnäytöllä (tässä ympäristössä ei ole
  selainajoa). Ennen käyttöönottoa on ajettava vähintään: avaa
  `chess-testboard.html` puhelimen selaimessa, pelaa e2-e4, tarkista
  pisteet, korotusvalikko, historia, "Uusi peli" ja "Kumoa siirto",
  sekä mattitilanne.
- Vaikeustasot (spec: jätetään myöhempään).
- Moninpeli (rajattu pois tässä vaiheessa).
- Toisto (kolminkertainen aseman toisto) ja 50 siirron säännön
  täydellinen kirjanpito historiassa: puoli­siirtolaskuri on moottorissa,
  mutta toistotunnistusta ei ole.
- Nappuloiden raahaaminen (drag): vain napautus, specin mukainen minimi.

## Testausympäristö

- Node.js v24.22.1, Linux, `node --test` (ei riippuvuuksia, ei build-vaihetta)
- Testit ajettu 2026-12-10; selain/puhelin: ei ajettu (ks. yllä)
- Uudet tiedostot eivät kuulu `build.mjs`:n ketjuun (se ajaa vain
  `qa02-*`-vaiheet repon juuressa), eivätkä muuta D14B:tä, `vercel.json`:ia,
  reittejä tai tuotantoa. Ei Vercel-deployta, ei yhdistämistä.

## Ajo paikallisesti

Avaa `games/astral-chess-testboard01/chess-testboard.html` selaimessa
(tiedostona tai mistä tahansa staattisesta palvelimesta; moduulit
ladataan suhteellisilla poluilla samasta kansiosta).
