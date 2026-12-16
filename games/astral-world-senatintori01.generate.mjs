// games/astral-world-senatintori01.generate.mjs
// ASTRAL-WORLD-SENATINTORI01 — generaattori.
// Generoi games/astral-world-senatintori01.data.mjs korjatusta
// Chase-presetistä (astral-graphics/SenaatintoriPreset.mjs).
//
// Käyttö repositorion juuresta:
//   node games/astral-world-senatintori01.generate.mjs
//
// Valinnat:
//   --preset <polku>   lähdepreset (oletus: <repo>/astral-graphics/SenaatintoriPreset.mjs)
//   --out <polku>      kohdedata (oletus: <repo>/games/astral-world-senatintori01.data.mjs)
//   --check            generoi muistiin ja vertaa olemassa olevaan dataan
//                      (generointiaikaa lukuun ottamatta); poistuu koodilla 1,
//                      jos data eroaa — todistaa regeneroinnin toistettavuuden.
//
// HUOM: lähdepreset oli aiemmin vain Chase-haaralla
// (feature/seikka-senatintori-chase01, PR #83), ei mainissa.
// Korjauskierroksella 3 (2026-12-15) preset tuotiin tälle
// branchille (astral-graphics/SenaatintoriPreset.mjs) kirkon
// tarkennuksen yhteydessä, jotta regenerointi on toistettavissa
// tästä checkoutista; Chase-haaralla on yhä vanha preset, ja
// uusi preset on vietävä sinne erikseen, jos Chase-työ jatkuu.
// Korjauskierroksella 5 (2026-12-16) SOURCE_COMMIT muutettiin
// Chase-commitista tämän branchin nimeksi: preset elää ja
// muuttuu nyt tällä branchilla, joten commit-viite olisi
// vanhentunut joka kierroksella; blob-tiiviste on se
// koneellisesti tarkistettu tunniste (ks. alla).
// Jos preset-tiedostoa ei löydy tästä checkoutista, anna
// --preset-polku checkoutiin, jossa se on.
//
// Kun lähdepreset muuttuu (esim. ovi- tai ikkuna-aukot lisätään presetissä):
// päivitä SOURCE_COMMIT ja SOURCE_BLOB_SHA1 alla vastaamaan uutta preset-
// committia, aja generaattori uudelleen ja commitoi sekä generaattori
// että generoitu data samassa chunkissa. Generaattori keskeyttää, jos
// preset-blob ei täsmää — älä ohita tarkistusta.
//
// Mitä tehdään:
// - ajetaan buildSenaatintoriPreset({variant:'day'})
// - dedup: sama geometria eri siirrolla tallennetaan kerran; osa
//   viittaa geometriaan indeksillä + siirtovektorilla (min-kulma)
// - maasto-grid (77x63 pistettä, kaikki y=0) tallennetaan parametreina
// - koordinaatit pyöristetään 2 desimaaliin
// - sourceId-etuliite "senatintori:" jätetään pois (moduuli lisää sen)
// - colliders + crystals + chunks tallennetaan (chunks ilman partIds-listoja)
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const REPO_ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

const SOURCE_COMMIT = 'feature/senatintori-karttapohja-v1';
const SOURCE_BLOB_SHA1 = '716d5a63ed453644ad6174faa4f76645aa4768f0';
const SOURCE_BRANCH = 'feature/senatintori-karttapohja-v1';
const GENERATOR_REPO_PATH = 'games/astral-world-senatintori01.generate.mjs';

function parseArgs(argv) {
  const opts = { check: false, preset: null, out: null };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--check') opts.check = true;
    else if (argv[i] === '--preset') opts.preset = argv[++i];
    else if (argv[i] === '--out') opts.out = argv[++i];
    else throw new Error(`Tuntematon argumentti: ${argv[i]}`);
  }
  return opts;
}

const opts = parseArgs(process.argv.slice(2));
const PRESET_PATH = resolve(opts.preset ?? join(REPO_ROOT, 'astral-graphics/SenaatintoriPreset.mjs'));
const OUT_PATH = resolve(opts.out ?? join(REPO_ROOT, 'games/astral-world-senatintori01.data.mjs'));

if (!existsSync(PRESET_PATH)) {
  throw new Error(
    `Lähdepresetiä ei löydy: ${PRESET_PATH}\n` +
    `Preset on Chase-haaralla (${SOURCE_BRANCH}, PR #83), ei mainissa. ` +
    `Aja generaattori checkoutissa, jossa Chase-haara on mukana, tai anna --preset-polku.`,
  );
}

// Varmista että lähdetiedosto on se, josta dokumentti puhuu.
const src = readFileSync(PRESET_PATH, 'utf8');
const blobHash = createHash('sha1').update(`blob ${Buffer.byteLength(src)}\0${src}`).digest('hex');
if (blobHash !== SOURCE_BLOB_SHA1) {
  throw new Error(
    `Lähdepreset muuttunut: blob ${blobHash} != ${SOURCE_BLOB_SHA1} (commit ${SOURCE_COMMIT}). ` +
    `Päivitä SOURCE_COMMIT/SOURCE_BLOB_SHA1 generaattorissa, kun preset on tarkoituksella muuttunut.`,
  );
}

const { buildSenaatintoriPreset } = await import(PRESET_PATH);

const r2 = (v) => Math.round(v * 100) / 100;
const r2arr = (a) => a.map(r2);

const preset = buildSenaatintoriPreset({ variant: 'day' });

// --- geometrioiden dedup (siirto-normalisointi) ------------------------------
const geometries = [];
const geomIndex = new Map();
function geomKey(normPoints, faces) {
  return JSON.stringify({ p: normPoints, f: faces });
}
function dedupGeometry(points, faces) {
  const min = [0, 1, 2].map((k) => Math.min(...points.map((q) => q[k])));
  const t = r2arr(min);
  const norm = points.map((q) => [r2(q[0] - t[0]), r2(q[1] - t[1]), r2(q[2] - t[2])]);
  const key = geomKey(norm, faces);
  let idx = geomIndex.get(key);
  if (idx === undefined) {
    idx = geometries.length;
    geomIndex.set(key, idx);
    geometries.push({ points: norm, faces });
  }
  return { geom: idx, t };
}

// --- maasto-grid parametreina ------------------------------------------------
const GRID = { x0: -38, z0: -30, nx: 77, nz: 63, step: 1, y: 0 };

const parts = [];
let terrainCount = 0;
// Värinkorjaus (karttapohja korjauskierros 2026-12-15, kohta 2):
// presetin päiväpaletin maa #828486 on Space-mallin mukaan
// "vaaleanharmaa mukulakivi", mutta se näkyy sekä Babylonissa että
// 2D-kartassa keskiharmaana kahden korjauskierroksen jälkeenkin —
// emissiivinen pohja (0,30 × harmaa) jää harmaaksi, ja kirkon
// portaat (#e8e4da) ovat vaaleat samassa valossa, joten syy on
// värin tummuus, ei valo. Korjataan generaattorissa, jotta
// --check pysyy toistettavana eikä dataa muokata käsin: vain
// nämä neljä maa-osaa vaalenevat vaaleaksi kiveykseksi
// (#c9c4b8 lämmin vaaleanharmaa graniitti, tasanne #d6cfc0
// aavistuksen vaaleampi); jalkakäytävät #aeaa9f, asfaltti ja
// kaikki muu säilyvät presetin väreinä. Yöpaletti ennallaan
// (generaattori ajaa vain päivävariantin).
const COLOR_CORRECTIONS = new Map([
  ['terrain', '#c9c4b8'],
  ['ground', '#c9c4b8'],
  ['square:slab', '#c9c4b8'],
  ['square:apron', '#d6cfc0'],
]);
// Presetin osilla (parts) ei ole collidable-kenttää — se on
// mapFeatures-kohteessa; colliders-lista on totuus.
const collidableIds = new Set(preset.colliders.map((c) => c.id));
for (const part of preset.parts) {
  const id = part.sourceId.replace(/^senatintori:/, '');
  const kind = part.kind ?? (id === 'terrain' ? 'terrain' : 'unknown');
  if (id === 'terrain') {
    terrainCount++;
    parts.push({
      sourceId: id, kind, chunk: part.chunk, color: COLOR_CORRECTIONS.get(id) ?? part.color,
      collidable: true, geom: 'grid', t: [0, 0, 0],
    });
    continue;
  }
  const { geom, t } = dedupGeometry(part.points, part.skin.faces);
  parts.push({
    sourceId: id, kind, chunk: part.chunk, color: COLOR_CORRECTIONS.get(id) ?? part.color,
    collidable: collidableIds.has(id), geom, t,
  });
}
if (terrainCount !== 1) throw new Error(`Odotettiin 1 terrain-osaa, saatiin ${terrainCount}`);

const colliders = preset.colliders.map((c) => ({
  id: c.id.replace(/^senatintori:/, ''),
  min: r2arr(c.min), max: r2arr(c.max), kind: c.kind,
}));

const chunks = preset.chunks.map((c) => ({
  id: c.id, label: c.label,
  bounds: { min: r2arr(c.bounds.min), max: r2arr(c.bounds.max) },
  partCount: c.partCount,
}));

const crystals = preset.crystals.map((c) => ({
  id: c.id, label: c.label, color: c.color,
  position: r2arr(c.position), collectRadius: c.collectRadius,
  sourceId: c.sourceId,
}));

// Kolmiomäärä tarkistetaan generaattorissa: jokaisen kasvon
// (n-kulmio) fan-triangulointi tuottaa n-2 kolmiota.
let triangles = 0;
for (const part of preset.parts) {
  for (const f of part.skin.faces) triangles += Math.max(0, f.length - 2);
}
if (triangles !== preset.counts.triangles) throw new Error('Kolmiolaskenta eri mieltä preset-countsin kanssa');
if (parts.length !== preset.counts.parts) throw new Error('Osamäärä eri mieltä preset-countsin kanssa');

const data = {
  schema: 'astral.world.senatintori.v1',
  source: {
    preset: 'astral-graphics/SenaatintoriPreset.mjs',
    commit: SOURCE_COMMIT,
    blobSha1: SOURCE_BLOB_SHA1,
    variant: 'day',
    spaceModel: 'ts-spaces/senaatintori-3d/index.html v6',
    fieldReport: 'senaatintori-seikka-kenttatiedot-2026-12-12.md',
    generator: GENERATOR_REPO_PATH,
    generatedAt: new Date().toISOString(),
  },
  bounds: { min: preset.bounds.min.slice(), max: preset.bounds.max.slice() },
  terrainGrid: GRID,
  geometries,
  parts,
  crystals,
  colliders,
  chunks,
  counts: {
    parts: preset.counts.parts,
    triangles,
    colliders: preset.colliders.length,
    crystals: preset.crystals.length,
    chunks: preset.chunks.length,
    geometries: geometries.length,
  },
};

const header = `// games/astral-world-senatintori01.data.mjs
// ASTRAL-WORLD-SENATINTORI01 — Senaatintorin täysi korjattu kartta,
// generoitu data SenaatintoriPreset.mjs:stä (commit ${SOURCE_COMMIT}).
// ÄLÄ MUOKKAA KÄSIN — aja generaattori uudelleen:
//   node ${GENERATOR_REPO_PATH}
// Generaattori on repositoriossa (ei enää paikallinen tiedosto).
// Geometria on dedupattu siirrolla (${geometries.length} uniikkia geometriaa,
// ${parts.length} osaa); maasto-grid on parametreina (terrainGrid).
// Koordinaatit on pyöristetty 2 desimaaliin; sourceId-etuliite
// "senatintori:" on jätetty pois (moduuli lisää sen takaisin).
`;
const output = `${header}\nexport const SENATINTORI_DATA = ${JSON.stringify(data)};\n`;

if (opts.check) {
  // Vertaa olemassa olevaan dataan; generointiaika vaihtuu joka ajolla,
  // joten se normalisoidaan pois ennen vertailua.
  const existing = readFileSync(OUT_PATH, 'utf8');
  const stripGeneratedAt = (text) =>
    text.replace(/"generatedAt":"[^"]*"/, '"generatedAt":""');
  if (stripGeneratedAt(existing) === stripGeneratedAt(output)) {
    console.log(`--check OK: ${OUT_PATH} vastaa generaattorin tuottamaa dataa (generointiaikaa lukuun ottamatta).`);
    console.log(`osat: ${parts.length}, uniikit geometriat: ${geometries.length}, kolmiot: ${triangles}, colliders: ${colliders.length}`);
  } else {
    console.error(`--check FAIL: ${OUT_PATH} eroaa generaattorin tuottamasta datasta.`);
    process.exit(1);
  }
} else {
  writeFileSync(OUT_PATH, output);
  console.log(`kirjoitettu ${OUT_PATH}`);
  console.log(`osat: ${parts.length}, uniikit geometriat: ${geometries.length}, kolmiot: ${triangles}, colliders: ${colliders.length}`);
}
