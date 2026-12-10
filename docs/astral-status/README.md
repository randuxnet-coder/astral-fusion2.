# Astral — tilannesivu

Yksi näkymä, josta näkee Astralin haarojen previewit, PR:t ja testitulokset
ilman GitHubin selaamista.

## Tiedostot

- `index.html` — staattinen sivu (ei build-vaihetta, ei riippuvuuksia).
  Taulukot on leivottu sivuun, joten se toimii myös suoraan tiedostona
  avattuna. Palvelimelta avattuna sivu hakee `status.json`in uudelleen ja
  näyttää sen tarkistusajan.
- `status.json` — tilanteen ainoa totuudenlähde. Kaikki sivun tiedot tulevat
  tästä tiedostosta (leivottu kopio + suora haku).
- `README.md` — tämä tiedosto.

## Miten tila päivitetään (käsin, ilman tunnuksia)

1. Tarkista GitHubista (repo `randuxnet-coder/astral-fusion2.`):
   main-head, avoimet PR:t ja tärkeimpien haarojen head-SHA:t.
2. Tarkista Vercelistä (projekti `astral-fusion2-alfa`): kunkin haaran
   uusin deployment, sen tila (READY / BUILDING / ERROR), URL ja SHA.
3. Muokkaa `status.json`ia: päivitä muuttuneet kentät ja `meta.checked_at_eet`
   / `meta.checked_at_utc` -kentät. Merkitse puuttuvat tiedot
   `"PUUTTUU"`-tilalla tai `"Puuttuu"`-tekstillä — älä keksi URL:eja,
   SHA:ita tai testituloksia.
4. Aja generaattori uudelleen, jos taulukkorakennetta muutetaan:
   generaattori on työtilan skripti, ei osa repoa. Pelkkä datan päivitys
   ei vaadi generaattoria — päivitä silloin myös `index.html`:n leivottu
   kopio samalla sisällöllä tai aja generaattori.
5. Commitoi omalle haaralle. Ei mergeä, ei tuotantoa, ei Vercel-deployta
   tämän sivun takia.

## Mitä sivu ei tee

- Ei lue GitHubia tai Verceliä suoraan selaimessa (ei API-tunnuksia,
  ei CORS-ongelmia, ei salaisuuksia sivulla).
- Ei muuta tuotantoreittejä, build-ketjua tai `vercel.json`ia.
- Ei kirjoita INBOXiin.

## Lähteet (ensimmäinen tilannekuva)

- GitHub API (Muse GitHub -liitin): main-head, avoimet PR:t, haarojen
  headit — tarkistettu 2026-12-10 klo 23:28–23:30 EET.
- Vercel API (Muse Vercel -liitin): projekti `astral-fusion2-alfa`,
  `list_deployments` (viimeisimmät 76) — tarkistettu 2026-12-10 klo
  23:30 EET; Chase-deploymentin valmistuminen (READY) varmistettu
  uudelleen klo 23:32 EET.
- Tuotantoportti purettu Chase e29c46e:n osalta 2026-12-10 23:28 EET
  Mikan luvalla (kirjattu MEMORY.md:ssä); alias
  `astral-fusion2-alfa.vercel.app` on sieltä, ei varmistettu tässä
  tehtävässä.
- Testitulokset ovat aiemmin kirjattuja; testejä ei ajettu uudelleen
  tilannesivun teon yhteydessä. Kunkin rivin `tests_source`-kenttä kertoo
  alkuperän.
- CI-tilaa ja mergeable-tilaa ei tarkistettu; selaintestausta ei tehty
  tilannesivun teon yhteydessä (Chase-haaran aiempi selaintesti on
  kirjattu sivulle erikseen).
