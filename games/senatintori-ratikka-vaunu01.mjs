/**
 * Senaatintori — Raitiovaunu V2 (ASTRAL-RATIKKA-VAUNU01)
 *
 * Vaunun geometria paikallisissa koordinaateissa, puhtaana datana
 * (ei DOM / WebGL / Babylon-riippuvuutta). Demo rakentaa osista
 * Babylon-meshit ja liikuttaa vaunua silmukan (senatintori-ratikka-
 * silmukka01.mjs) positionAt(s):n mukaan.
 *
 * Paikallinen kehys: +X = eteenpäin (keula), +Y = ylös, +Z = oikea
 * sivu. Origon y = 0 on maan pinta (kiskon selkä ~0,06 m).
 * Vaunu: pituus 13 m, leveys 2,4 m, korkeus 3,6 m (virroitin 6,2 m).
 *
 * Sisältö (suunnitelman V2): ulkokuori + ikkunat, 2 ovea / sivu
 * (kaksilehtiset, 8 lehteä, liukuvat), 20 istuinta, pystytolpat,
 * kattovalot, ohjaamo + kuljettaja, virroitin (y 6,2 m),
 * linjakilpi "2 Senaatintori" edessä ja sivuilla.
 * Kaksi vaunua: eri väri/tunnus (Mikan päätös A6).
 */

export const VAUNU_ID = 'ASTRAL-RATIKKA-VAUNU01';
export const VAUNU_LENGTH_M = 13;
export const VAUNU_WIDTH_M = 2.4;
export const VAUNU_HEIGHT_M = 3.6;
export const WIRE_Y_M = 6.2;

// Helsingin ratikan vihreä + kerma (A), keltainen + vihreä (B).
export const TRAM_COLORS = {
  A: { body: [0.18, 0.49, 0.31], roof: [0.93, 0.89, 0.78], id: '2A' },
  B: { body: [0.91, 0.71, 0.0], roof: [0.18, 0.49, 0.31], id: '2B' },
};
const GLASS = [0.66, 0.85, 0.91]; // vaaleansininen lasi, kuten ohjaamon lasi #a8d8e8
const SEAT = [0.35, 0.30, 0.28];
const STEEL = [0.55, 0.57, 0.60];
const DARK = [0.12, 0.12, 0.13];
const DRIVER_SHIRT = [0.20, 0.25, 0.45];

// Ovien x-paikat (vaunun keskeltä): etuovi +3,5 m, takaovi -3,5 m.
// Kukin ovi on kaksilehtinen; lehdet liukuvat avautuessa ±0,55 m x-suunnassa.
export const DOOR_X = [3.5, -3.5];
export const DOOR_LEAF_SLIDE_M = 0.55;
// Sisälattia: oven alareuna / istuimen ala (istuimen pinta on 1,4 m,
// lattia 0,9 m — istuin on 0,5 m lattian yläpuolella).
export const TRAM_FLOOR_Y = 0.9;

// Istuinten x-paikat / sivu (10 kpl): ovialueet x ±[2,6, 4,4] jäävät vapaiksi.
const SEAT_X = [-5.9, -5.0, -2.0, -1.1, -0.2, 0.7, 1.6, 2.5, 5.0, 5.9];

function box(id, kind, label, center, size, color, extra = {}) {
  return { id, kind, label, center, size, color, ...extra };
}

// Ovien liuku yhdelle lehdelle: pysähdyksessä (phase 'dwell') aukeaa
// vain laituripuoli, toinen puoli pysyy kiinni; ajossa molemmat kiinni
// (Mika 2026-12-31: ovet ovat molemmin puolin, kyse on siitä kummalta
// puolelta ne avataan). Jaettu apuri, jota demo ja Raksa käyttävät
// samalla logiikalla — älä kopioi liukua käyttäjiin erikseen.
// door: { side: 'oikea'|'vasen', slide, offset } (slide = leaf * 0,55 m).
// Päivittää offsetin pehmennyksellä (0,25/askel, kuten 100 ms ajastin)
// ja palauttaa sen; käyttäjä asettaa mesh.position.x = closedX + offset.
// platformSide tulee silmukkamuodulin platformSide(pysäkki)-funktiosta;
// pysähdyksessä run.nextStopIdx osoittaa pysäkkiä, jolla ollaan.
export function stepDoorLeaf(door, phase, platformSide) {
  const target = phase === 'dwell' && door.side === platformSide ? 1 : 0;
  const want = door.slide * target;
  door.offset += (want - door.offset) * 0.25;
  if (Math.abs(door.offset - want) < 0.005) door.offset = want;
  return door.offset;
}

export function createVaunu({ key = 'A', color = null } = {}) {
  const scheme = color || TRAM_COLORS[key] || TRAM_COLORS.A;
  const body = scheme.body;
  const roof = scheme.roof;
  const parts = [];
  // Ulkokuori. Yläosa EI ole umpinainen laatikko: ikkunakaista
  // (y 1,6–2,6) on auki — sivut ja keula ovat lasia, joten
  // sisään näkee ulkoa ja ulos sisältä (Mika 2026-12-19:
  // "ratikan ikkunoista pitäis nähdä myös läpi"). Kaistan
  // alla (y 1,0–1,6) ja päällä (y 2,6–3,3) on umpinainen
  // raita; keulan kulmissa tolpat ja perässä umpinainen seinä.
  parts.push(box('kori-ala', 'body', 'Kori · alaosa', [0, 0.575, 0], [13, 0.85, 2.4], body));
  parts.push(box('kori-alaraita', 'body', 'Kori · alaraita ikkunakaistan alla', [0, 1.3, 0], [13, 0.6, 2.4], body));
  parts.push(box('kori-ylaraita', 'body', 'Kori · yläraita ikkunakaistan päällä', [0, 2.95, 0], [13, 0.7, 2.4], body));
  parts.push(box('kori-etutolppa-oikea', 'body', 'Kori · keulan kulmatolppa oikea', [6.48, 2.1, 1.05], [0.04, 1.0, 0.3], body));
  parts.push(box('kori-etutolppa-vasen', 'body', 'Kori · keulan kulmatolppa vasen', [6.48, 2.1, -1.05], [0.04, 1.0, 0.3], body));
  parts.push(box('kori-takaseina', 'body', 'Kori · peräseinä ikkunakaistalla', [-6.48, 2.1, 0], [0.04, 1.0, 2.4], body));
  parts.push(box('katto', 'body', 'Katto', [0, 3.45, 0], [12.6, 0.3, 2.2], roof));
  // Ikkunat: sivut kolmessa osassa (ovet välissä) + etuikkuna.
  // Lasit ovat korin ulkopinnassa (z ±1,21 / x 6,51), mutta
  // niiden takana ei ole umpikoria — kaista on auki, joten
  // demo piirtää ne läpinäkyvänä lasina (alpha 0,3).
  for (const side of ['oikea', 'vasen']) {
    const z = side === 'oikea' ? 1.21 : -1.21;
    parts.push(box(`ikkuna-${side}-taka`, 'window', `Ikkunat · ${side} sivu taka`, [-5.55, 2.1, z], [1.9, 1.0, 0.04], GLASS));
    parts.push(box(`ikkuna-${side}-keski`, 'window', `Ikkunat · ${side} sivu keski`, [0, 2.1, z], [4.8, 1.0, 0.04], GLASS));
    parts.push(box(`ikkuna-${side}-etu`, 'window', `Ikkunat · ${side} sivu etu`, [5.55, 2.1, z], [1.9, 1.0, 0.04], GLASS));
  }
  parts.push(box('ikkuna-etu', 'window', 'Ikkuna · etu', [6.51, 2.1, 0], [0.04, 1.0, 1.8], GLASS));
  // Ovet: 2 / sivu, kaksilehtiset. Lehden keskikohta on oven keskipiste
  // ±0,55 m; avautuessa lehti liukuu 0,55 m poispäin oven keskeltä.
  // Jokainen lehti on 3 osaa: ala (umpinainen) + lasi y 1,6–2,6 +
  // ylä (umpinainen) — myös ovista näkee läpi. Kaikki 3 osaa
  // kantavat samaa door-tietoa, joten demo liikuttaa niitä yhdessä.
  for (const side of ['oikea', 'vasen']) {
    const z = side === 'oikea' ? 1.21 : -1.21;
    for (const doorX of DOOR_X) {
      const tag = doorX > 0 ? 'etu' : 'taka';
      for (const leaf of [-1, 1]) {
        const cx = doorX + leaf * 0.55;
        const leafTag = leaf > 0 ? 'a' : 'b';
        const door = { side, doorX, leaf, closedX: cx };
        parts.push(box(
          `ovi-${tag}-${side}-${leafTag}-ala`,
          'door',
          `Ovi ${tag} · ${side} · lehti ${leafTag} · ala`,
          [cx, 1.25, z], [1.1, 0.7, 0.06], body,
          { door },
        ));
        parts.push(box(
          `ovi-${tag}-${side}-${leafTag}-lasi`,
          'window',
          `Ovi ${tag} · ${side} · lehti ${leafTag} · lasi`,
          [cx, 2.1, z], [1.1, 1.0, 0.04], GLASS,
          { door },
        ));
        parts.push(box(
          `ovi-${tag}-${side}-${leafTag}-yla`,
          'door',
          `Ovi ${tag} · ${side} · lehti ${leafTag} · ylä`,
          [cx, 2.75, z], [1.1, 0.3, 0.06], body,
          { door },
        ));
      }
    }
  }
  // Sisustus: 20 istuinta, 5 pystytolppaa, 4 kattovaloa.
  for (const side of [1, -1]) {
    for (const sx of SEAT_X) {
      parts.push(box(
        `istuin-${sx}-${side > 0 ? 'oikea' : 'vasen'}`,
        'seat', 'Istuin',
        [sx, 1.15, side * 0.85], [0.55, 0.5, 0.45], SEAT,
      ));
    }
  }
  for (const px of [-5.5, -1.5, 0, 1.5, 5.5]) {
    parts.push(box(`tolppa-${px}`, 'pole', 'Pystytolppa', [px, 1.9, 0], [0.06, 2.0, 0.06], STEEL));
  }
  for (const lx of [-4.5, -1.5, 1.5, 4.5]) {
    parts.push(box(`valo-${lx}`, 'light', 'Kattovalo', [lx, 2.85, 0], [1.2, 0.06, 0.5], [1.0, 0.95, 0.8], { emissive: 0.8 }));
  }
  // Ohjaamo + kuljettaja (edessä, vasemmalla puolella).
  parts.push(box('ohjaamo-poyta', 'cab', 'Ohjaamo · kojelauta', [6.2, 1.4, 0], [0.3, 0.5, 1.6], DARK));
  parts.push(box('kuljettaja-istuin', 'seat', 'Kuljettajan istuin', [5.6, 1.15, -0.6], [0.5, 0.5, 0.45], SEAT));
  parts.push(box('kuljettaja-vartalo', 'driver', 'Kuljettaja · vartalo', [5.7, 1.6, -0.6], [0.4, 0.6, 0.45], DRIVER_SHIRT));
  parts.push(box('kuljettaja-paa', 'driver', 'Kuljettaja · pää', [5.7, 2.05, -0.6], [0.25, 0.25, 0.25], [0.85, 0.70, 0.55]));
  // Virroitin: jalusta + varsi + kosketinkisko johtimen korkeudella.
  parts.push(box('virroitin-jalusta', 'pantograph', 'Virroitin · jalusta', [0, 3.65, 0], [1.4, 0.1, 1.2], STEEL));
  parts.push(box('virroitin-varsi', 'pantograph', 'Virroitin · varsi', [0, 4.9, 0], [0.08, 2.6, 0.08], STEEL));
  parts.push(box('virroitin-kosketin', 'pantograph', 'Virroitin · kosketin', [0, 6.2, 0], [1.0, 0.06, 0.5], DARK));
  // Linjakilvet: etu + sivut, teksti "2 · Senaatintori".
  parts.push(box('kilpi-etu', 'sign', 'Linjakilpi · etu', [6.52, 2.6, 0], [0.04, 0.4, 1.2], [0.95, 0.95, 0.9], { text: '2 · Senaatintori' }));
  parts.push(box('kilpi-oikea', 'sign', 'Linjakilpi · oikea', [4.5, 2.6, 1.21], [1.6, 0.4, 0.04], [0.95, 0.95, 0.9], { text: '2 · Senaatintori' }));
  parts.push(box('kilpi-vasen', 'sign', 'Linjakilpi · vasen', [4.5, 2.6, -1.21], [1.6, 0.4, 0.04], [0.95, 0.95, 0.9], { text: '2 · Senaatintori' }));
  // Telit.
  parts.push(box('teli-etu', 'bogie', 'Teli · etu', [4.2, 0.15, 0], [2.2, 0.3, 1.6], DARK));
  parts.push(box('teli-taka', 'bogie', 'Teli · taka', [-4.2, 0.15, 0], [2.2, 0.3, 1.6], DARK));

  return {
    id: VAUNU_ID,
    key,
    tramId: scheme.id,
    bodyColor: body,
    parts,
    doorLeafIds: [...new Set(
      parts.filter((p) => p.door).map((p) => `${p.door.side}:${p.door.doorX}:${p.door.leaf}`),
    )],
    seatCount: parts.filter((p) => p.kind === 'seat' && p.id.startsWith('istuin-')).length,
  };
}

export function checkVaunu(vaunu = createVaunu({ key: 'A' })) {
  const problems = [];
  const byKind = (k) => vaunu.parts.filter((p) => p.kind === k);
  if (vaunu.parts.length < 40) problems.push(`Osia ${vaunu.parts.length}, odotettiin vähintään 40`);
  // Mitat: pituus 13 m, leveys 2,4 m, korkeus 3,6 m (virroitin 6,2 m).
  // Ikkunat/ovet/kilvet ovat 0,01–0,04 m korin ulkopinnasta, joten
  // leveys/pituus mitataan korin osista, korkeus korin osista
  // (virroitin erikseen).
  const bodyParts = byKind('body');
  const xs = bodyParts.flatMap((p) => [p.center[0] - p.size[0] / 2, p.center[0] + p.size[0] / 2]);
  const zs = bodyParts.flatMap((p) => [p.center[2] - p.size[2] / 2, p.center[2] + p.size[2] / 2]);
  const ys = bodyParts.flatMap((p) => [p.center[1] - p.size[1] / 2, p.center[1] + p.size[1] / 2]);
  if (Math.abs(Math.max(...xs) - Math.min(...xs) - VAUNU_LENGTH_M) > 0.05) problems.push(`Pituus ${Math.max(...xs) - Math.min(...xs)} m, odotettiin ${VAUNU_LENGTH_M} m`);
  if (Math.abs(Math.max(...zs) - Math.min(...zs) - VAUNU_WIDTH_M) > 0.05) problems.push(`Leveys ${Math.max(...zs) - Math.min(...zs)} m, odotettiin ${VAUNU_WIDTH_M} m`);
  if (Math.abs(Math.max(...ys) - VAUNU_HEIGHT_M) > 0.05) problems.push(`Korkeus ${Math.max(...ys)} m, odotettiin ${VAUNU_HEIGHT_M} m`);
  const contact = byKind('pantograph').find((p) => p.id === 'virroitin-kosketin');
  if (!contact || Math.abs(contact.center[1] - WIRE_Y_M) > 0.05) problems.push('Virroittimen kosketin ei ole johtimen korkeudella 6,2 m');
  // Ovet: 8 lehteä (2 ovea / sivu × 2 lehteä), jokainen lehti
  // 3 osaa (ala + lasi + ylä) = 24 door-osaa; x ±3,5 m, z ±1,21 m.
  const leafParts = vaunu.parts.filter((p) => p.door);
  if (leafParts.length !== 24) problems.push(`Oviosia ${leafParts.length}, odotettiin 24 (8 lehteä × 3)`);
  const leaves = new Set(leafParts.map((p) => `${p.door.side}:${p.door.doorX}:${p.door.leaf}`));
  if (leaves.size !== 8) problems.push(`Ovilehtiä ${leaves.size}, odotettiin 8`);
  for (const d of leafParts) {
    if (!DOOR_X.includes(d.door.doorX)) problems.push(`Ovi ${d.id} x ${d.door.doorX} ei ole ovipaikalla`);
    if (Math.abs(Math.abs(d.center[2]) - 1.21) > 0.01) problems.push(`Ovi ${d.id} z ${d.center[2]} ei ole kyljessä`);
  }
  // Ikkunat: 7 lasia (6 sivua + etu) + 8 oven lasia = 15,
  // kaikki kaistalla y 1,6–2,6, vaaleansinistä lasia — ja
  // jokaisen lasin keskipisteen takana on tyhjää, eli korissa
  // on oikea aukko (ei umpikoria lasin takana).
  const windows = byKind('window');
  if (windows.length !== 15) problems.push(`Ikkunalaseja ${windows.length}, odotettiin 15`);
  for (const w of windows) {
    if (Math.abs(w.center[1] - 2.1) > 0.01 || Math.abs(w.size[1] - 1.0) > 0.01) {
      problems.push(`Ikkuna ${w.id} ei ole kaistalla y 1,6–2,6`);
    }
    if (w.color[0] !== 0.66 || w.color[1] !== 0.85 || w.color[2] !== 0.91) {
      problems.push(`Ikkuna ${w.id} väri ei ole vaaleansininen lasi`);
    }
    const insideBody = byKind('body').some((b) => (
      Math.abs(w.center[0] - b.center[0]) <= b.size[0] / 2
      && Math.abs(w.center[1] - b.center[1]) <= b.size[1] / 2
      && Math.abs(w.center[2] - b.center[2]) <= b.size[2] / 2
    ));
    if (insideBody) problems.push(`Ikkunan ${w.id} takana on umpikoria — ei näe läpi`);
  }
  // Istuimet: 20 kpl, ovialueet vapaat.
  if (vaunu.seatCount !== 20) problems.push(`Istuimia ${vaunu.seatCount}, odotettiin 20`);
  for (const s of byKind('seat').filter((p) => p.id.startsWith('istuin-'))) {
    for (const doorX of DOOR_X) {
      if (Math.abs(s.center[0] - doorX) < 0.9) problems.push(`Istuin ${s.id} ovialueella x ${doorX}`);
    }
  }
  // Kuljettaja edessä, linjakilvissä teksti.
  if (byKind('driver').length !== 2) problems.push(`Kuljettajan osia ${byKind('driver').length}, odotettiin 2`);
  const driver = byKind('driver').find((p) => p.id === 'kuljettaja-paa');
  if (!driver || driver.center[0] < 5) problems.push('Kuljettaja ei ole vaunun etuosassa');
  for (const sign of byKind('sign')) {
    if (!sign.text || !sign.text.includes('Senaatintori')) problems.push(`Kilpi ${sign.id} ilman tekstiä`);
  }
  return { ok: problems.length === 0, problems, partCount: vaunu.parts.length };
}
