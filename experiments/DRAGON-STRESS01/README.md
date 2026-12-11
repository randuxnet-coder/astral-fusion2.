# DRAGON-STRESS01 — Fotorealistisen lohikäärmeen rasitustesti, VAIHE 2

Eristetty testikohde. Alkuperäiset lohikäärmemallit (`dragon-d01.js` ym.)
ovat koskemattomia vertailumalleina. Ei mergeä, ei tuotantojulkaisua.
Haara: `test/dragon-photoreal-stress01`. Pohja: main `8f8fd4bac45a`.

## Mitä täällä on

| Tiedosto | Käyttö |
|---|---|
| `stress-harness.mjs` | Pääajo: lataa Astralin oikean koodin Node-vm:ään ja mittaa rajat (M0–M13). |
| `dragon-stress.test.mjs` | `node:test`-kääre harnessille. |
| `dragon-stress-static.test.mjs` | Staattiset väitteet (vain tiedostojen luku, ei koodin ajoa). |
| `measure-buffer.mjs` | Puhdas JS-mittaus: yhden Float32Array-puskurin skaala (ei repo-koodia). |
| `perf-harness.mjs` / `perf-harness.html` | Selaimen mittaus: FPS, muisti, 3MF-parse (vaihe 3). |
| `fixtures/generate-3mf-fixtures.py` | Generoi proseduraaliset 3MF-fixturet (ruudukkoverkot). |
| `fixtures/*.3mf` | Generoidut fixturet (ZIP_STORED, ei ulkoisia malleja). |
| `REPORT.md` | Vaiheen 2 raportti tuloksineen. |

## Ajo

```sh
# Staattiset väitteet — ei lupaa tarvita (vain luku):
node --test experiments/DRAGON-STRESS01/dragon-stress-static.test.mjs

# Puskurimittaus — ei lupaa tarvita (puhdas JS, ei repo-koodia):
node experiments/DRAGON-STRESS01/measure-buffer.mjs

# Fixturet (uudelleenluonti):
python3 experiments/DRAGON-STRESS01/fixtures/generate-3mf-fixtures.py

# Pääajo — VAATII KÄYTTÄJÄN LUVAN (lataa repositorion koodia vm:ään):
node experiments/DRAGON-STRESS01/stress-harness.mjs [--json]
node --test experiments/DRAGON-STRESS01/dragon-stress.test.mjs

# Selainmittaus (vaihe 3, manuaalinen): avaa perf-harness.html
# selaimessa ja paina "Mittaa".
```

## Mittaukset (M0–M13)

- **M0** moduulien lataus vm:ään · **M1** vertailumalli (71 osaa / 3128 pistettä / 5454 kolmiota)
- **M2** `AstralSkin.fit`-rajat (faces ≤512 p., tube 513–3200, null >3200)
- **M3** b13c5-tessellaatio + 2048 objektin katto · **M4** suomut primitiiveistä
- **M5** 3MF-rajat (45 000 kolmiota / 40 osaa / 40 000 per osa / 70 000 pistettä / 5 Mt / 35 Mt)
- **M6** PBR/UV-kenttien puuttuminen (ajo) · **M7** K04M-drape (vaatii WebGL:n → NOT TESTED Nodessa)
- **M8** skinning: jäykkä osakierto, ei painotusta · **M9** kaikki nivelet rajoilleen
- **M10** klipit (nivel-tason vastine; oikea `applyDragonPose` vaatii taulun → PARTIAL)
- **M11** GLB: käsittelijää ei ole · **M12** taulun 2048 katto · **M13** `polygons()`-aika Nodessa

## Huomiot (varmennettu koodista)

- `vendor/fflate-0.8.3.umd.js` ei ole lähdepuussa; build-ketju
  (`editor-patch.mjs`, MENU-CORE01W1) kopioi sen `node_modules/fflate/`-hakemistosta
  rakennettuun sivustoon. Päästä-päähän-3MF-tuonti toimii siis vain rakennetulla
  sivustolla, ei pelkästä lähdepuusta.
- 3MF-tuonnin per-objekti-rajat ovat tiukemmat kuin kokonaisraja:
  ≤40 000 kolmiota ja ≤70 000 pistettä objektia kohden.
- `AstralSkin.fit` palauttaa 513–3200 pisteelle tube-asettelun **ilman pintoja**;
  pinta (`faces`) syntyy vain ≤512 pisteellä.
