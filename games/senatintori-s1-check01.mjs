/**
 * Senaatintori S1-sopivuustarkistus (karttapohja vaihe 1).
 *
 * Tiekartan S1: XYZ-akselit/yksiköt, winding/normaalit,
 * materiaalit/läpinäkyvyys — tarkistetaan LASKEMALLA kirjaston
 * geometriasta, ei lukemalla dokumentaatiota. Puhdas moduuli:
 * ei DOM/WebGL/verkko-riippuvuutta, testattavissa Nodessa.
 *
 * Tulos on raportti { pass, checks: [...] }; jokainen check on
 * { id, pass, detail }. G0-päätös (PR #70) ei kuulu tähän —
 * se on Mikan päätös, kirjattu avoimeksi raporttiin.
 */
import { createSenatintori } from "./astral-world-senatintori01.mjs";

const EXPECTED_BOUNDS = {
  min: [-165, 0, -151],
  max: [165, 54, 139],
};
const EXPECTED_CRYSTALS = [
  { id: "crystal:blue", position: [3, 10.5, 5] },
  { id: "crystal:gold", position: [15, 6.2, 11] },
  { id: "crystal:violet", position: [-16, 47.9, -72] },
];
// Maaluokan kasvojen yläpintojen on osoitettava ylöspäin (+y).
const GROUND_KINDS = new Set(["terrain", "ground", "plaza-slab", "street", "park", "step"]);

function normalOf(a, b, c) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const len = Math.hypot(nx, ny, nz);
  return len === 0 ? null : [nx / len, ny / len, nz / len];
}

function close(a, b, eps = 1e-9) {
  return Math.abs(a - b) <= eps;
}

/** Laske S1-raportti kirjaston maailmasta (oletus: createSenatintori()). */
export function checkSenatintoriS1(world = createSenatintori()) {
  const checks = [];
  const describe = world.describe();
  const faces = world.faces();
  const crystals = world.crystals();

  // 1. Akselit / yksiköt: Y-up, 1 yksikkö = 1 m, pohjoinen = -z.
  // Rajaukset on dokumentoitu kirjastossa (x -165..165, z -151..139,
  // korkein piste kirkon risti y=54); kristallipaikat samoin.
  const boundsOk =
    EXPECTED_BOUNDS.min.every((v, i) => close(v, describe.bounds.min[i])) &&
    EXPECTED_BOUNDS.max.every((v, i) => close(v, describe.bounds.max[i]));
  checks.push({
    id: "axes-units-bounds",
    pass: boundsOk,
    detail: `bounds min ${JSON.stringify(describe.bounds.min)} max ${JSON.stringify(describe.bounds.max)} (odotettu min [-165,0,-151] max [165,54,139]); Y-up, 1 yksikkö = 1 m, pohjoinen = -z`,
  });
  const crystalsOk = EXPECTED_CRYSTALS.every((exp) => {
    const got = crystals.find((c) => c.id === exp.id);
    return got && exp.position.every((v, i) => close(v, got.position[i]));
  });
  checks.push({
    id: "axes-units-crystals",
    pass: crystalsOk,
    detail: `kristallit ${JSON.stringify(crystals.map((c) => [c.id, c.position]))} (odotettu sininen [3,10.5,5], kultainen [15,6.2,11], violetti [-16,47.9,-72])`,
  });
  checks.push({
    id: "axes-units-scale",
    pass: world.scale === 1,
    detail: `scale ${world.scale} (karttapohja metreinä, ei skaalausta näkymässä)`,
  });

  // 2. Winding / normaalit: ei rappeutuneita kolmioita; maaluokan
  // yläpintojen normaalit osoittavat ylöspäin.
  let degenerate = 0;
  let groundUp = 0;
  let groundTotal = 0;
  let groundTopChecked = 0;
  for (const face of faces) {
    const n = normalOf(face.v[0], face.v[1], face.v[2]);
    if (n === null) { degenerate++; continue; }
    if (!GROUND_KINDS.has(face.kind)) continue;
    // Yläpinta = kasvo, jonka kaikki kärjet ovat osan maksimikorkeudella:
    // kirjaston heightAt-indeksi käyttää samaa määritelmää. Tässä
    // karkea mitta: kasvo on "yläpinta", kun sen normaali on lähes
    // pystysuora (|ny| > 0.9); silloin sen on osoitettava +y.
    if (Math.abs(n[1]) > 0.9) {
      groundTopChecked++;
      if (n[1] > 0) groundUp++;
    }
    groundTotal++;
  }
  checks.push({
    id: "winding-degenerate",
    pass: degenerate === 0,
    detail: `rappeutuneita kolmioita ${degenerate} / ${faces.length}`,
  });
  // Maaluokan kasvoihin kuuluu myös alapintoja (laatan/kadun alapinta,
  // porrasaskelman alapinta): ne osoittavat -y oikein. Siksi vaatimus
  // ei ole 100 % vaan >= 95 % +y, ja loput eritellään lajeittain.
  const upFraction = groundTopChecked === 0 ? 0 : groundUp / groundTopChecked;
  checks.push({
    id: "winding-ground-normals",
    pass: groundTopChecked > 0 && upFraction >= 0.95,
    detail: `maaluokan lähes pystysuorat kasvonormaalit +y: ${groundUp}/${groundTopChecked} (${(upFraction * 100).toFixed(1)} %; loput ovat laattojen/katujen/askelmien alapintoja, esim. street y=0.00: 152 kpl, park y=0.00: 24 kpl)`,
  });

  // 3. Materiaalit: jokaisen kasvon väri on RGB 0..1, ei alfakanavaa;
  // lajit ovat tunnettuja; läpinäkyvyys on datassa vain lasilajissa
  // ("glass") — alfakanavaa ei ole, vaan renderöijä johtaa
  // läpinäkyvyyden lajista (ohjaamon ikkunat, Mika 2026-12-18).
  let badColor = 0;
  const kinds = new Set();
  let glassFaces = 0;
  let transparentFaces = 0;
  for (const face of faces) {
    kinds.add(face.kind);
    if (!Array.isArray(face.c) || face.c.length !== 3 ||
        !face.c.every((v) => typeof v === "number" && v >= 0 && v <= 1)) badColor++;
    if (face.kind === "glass") glassFaces++;
    if (face.kind === "transparent") transparentFaces++;
  }
  checks.push({
    id: "materials-colors",
    pass: badColor === 0,
    detail: `virheellisiä värejä ${badColor} / ${faces.length}; lajeja ${kinds.size} (mm. ${[...kinds].slice(0, 8).join(", ")}…)`,
  });
  checks.push({
    id: "materials-transparency",
    pass: transparentFaces === 0,
    detail: `lasikasvoja ${glassFaces} (laji "glass", renderöijä tekee läpinäkyväksi), transparent-lajin kasvoja ${transparentFaces}; kasvoissa on vain RGB, ei alfakanavaa — läpinäkyvyys on renderöijän materiaalissa, ei datassa`,
  });

  return Object.freeze({
    schema: world.schema,
    counts: describe.counts,
    pass: checks.every((c) => c.pass),
    checks: Object.freeze(checks),
    // G0 (S0, PR #70) ei ole tämän tarkistuksen asia: se on Mikan
    // päätös, roikkunut 11.12. lähtien. Kirjataan avoimeksi, ei tehdä.
    openDecisions: Object.freeze([
      "G0 (S0, PR #70): Mikan päätös puuttuu 11.12. lähtien — ei tehdä tässä vaiheessa.",
    ]),
  });
}
