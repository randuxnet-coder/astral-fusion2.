/**
 * Tuomiokirkon portaat + terassi (2026-12-23, Mika: "taikurin on
 * voitava kiivetä myös kirkon portaat, eikä hän saa kävellä
 * suoraan kellariin, koska kellaria ei ole edes mallinnettu vielä").
 *
 * Geometria kirjaston datasta
 * (astral-world-senatintori01.data.mjs, osat cathedral:step:0..8,
 * cathedral:landing, cathedral:step-upper:0..1,
 * cathedral:terrace + cathedral:podium):
 * - alaporras (9 askelmaa, 0,55 m/askelma, ~1,7 m syvä):
 *   x -39..7, z -32,58..-48,02, y 0..4,95
 * - välitasanne: x -39..7, z -52..-47, y 5,20
 * - yläporras (2 askelmaa, 0,70 m/askelma):
 *   x -39..7, z -53,8..-55,6, y 5,90 / 6,60
 * - terassi: x -43,5..11,5, z -86,5..-55,1, y 7,25
 * - podium (terassin tukimuuri, kind "building"): x -43..11,
 *   z -86..-55,6, y 0..7 — sen alla oleva tila ("kellari") on
 *   mallintamaton; podium estää sinne pääsyn törmäyksenä
 *   (V1:llekin, kunhan V1 saa saman törmäystarkistuksen).
 * Mallin askelmat ovat karkeita (0,55–0,70 m nousu — yksi
 * laatikko vastaa useaa oikeaa askelmaa), joten profiili
 * seuraa kirjaston laatikoita sellaisenaan, ei ~50 askelman
 * hienojakoa: hieno profiili upottaisi/kelluttaisi taikuria
 * näkyvien askelmien suhteen.
 */

// Portaiden käytävä (x) ja terassin suorakulmio + korkeus.
export const KIRKKO_PORTAAT_X0 = -39;
export const KIRKKO_PORTAAT_X1 = 7;
export const KIRKKO_TERASSI = Object.freeze({ x0: -43.5, x1: 11.5, z0: -86.5, z1: -55.1, y: 7.25 });

// Askelmat etelästä pohjoiseen (z pienenee): [z0 (pohjoinen),
// z1 (eteläinen), yläpinta]. Nokat menevät päällekkäin ~0,14 m —
// päällekkäin korkeampi askelma voittaa (kirkkoGroundY ottaa max).
export const KIRKKO_PORTAAT_ASKELMAT = Object.freeze([
  { z0: -34.42, z1: -32.58, y: 0.55 },
  { z0: -36.12, z1: -34.28, y: 1.1 },
  { z0: -37.82, z1: -35.97, y: 1.65 },
  { z0: -39.52, z1: -37.68, y: 2.2 },
  { z0: -41.22, z1: -39.37, y: 2.75 },
  { z0: -42.92, z1: -41.07, y: 3.3 },
  { z0: -44.62, z1: -42.78, y: 3.85 },
  { z0: -46.32, z1: -44.47, y: 4.4 },
  { z0: -48.02, z1: -46.17, y: 4.95 },
  { z0: -52, z1: -47, y: 5.2 }, // välitasanne
  { z0: -53.8, z1: -52, y: 5.9 }, // yläporras 0
  { z0: -55.6, z1: -53.8, y: 6.6 }, // yläporras 1
]);

/**
 * Maan korkeus portailla/terassilla (m) tai null muualla.
 * Terassi (7,25) voittaa ylimmän askelman päällekkäisellä
 * kaistalla (z -55,6..-55,1).
 */
export function kirkkoGroundY(x, z) {
  if (x >= KIRKKO_TERASSI.x0 && x <= KIRKKO_TERASSI.x1 && z >= KIRKKO_TERASSI.z0 && z <= KIRKKO_TERASSI.z1) return KIRKKO_TERASSI.y;
  if (x < KIRKKO_PORTAAT_X0 || x > KIRKKO_PORTAAT_X1) return null;
  let top = null;
  for (const s of KIRKKO_PORTAAT_ASKELMAT) {
    if (z >= s.z0 && z <= s.z1 && (top === null || s.y > top)) top = s.y;
  }
  return top;
}

/** Onko (x, z) portailla tai terassilla (jyrkempi reuna sallittu). */
export function kirkkoPortaatAlueella(x, z) {
  return kirkkoGroundY(x, z) !== null;
}
