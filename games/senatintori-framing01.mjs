/**
 * Senaatintorin aloituskehystys ray-tracingilla (karttapohja vaihe 1).
 *
 * Kuten PR #81 (sokkelon pystynäkymä): aloituskamera johdetaan
 * geometriasta, ei arvata. Sokkelon yaw -0.45 / pitch 0.09 on
 * sokkelon seinien takia — torilla ei ole samoja seiniä, joten
 * kulma määritetään uudelleen Senaatintorin mitoista.
 *
 * Menetelmä: ehdokaskamerat ampuvat säteen jokaiseen maamerkkiin
 * (patsas, kirkko, karuselli, puisto, torin keskusta);
 * säde on estynyt, jos se leikkaa jonkin törmäysosan (obstacles(),
 * 631 AABB-laatikkoa) ennen maamerkkiä. AABB-testi on konservatiivinen
 * (laatikko peittää enemmän kuin geometria), joten tulos on alaraja
 * näkyvyydelle — avoin tori saa silti täyden näkyvyyden, koska
 * esteet ovat matalia ja maamerkit korkealla tai aukealla.
 * Valitaan ehdokas, josta näkyy eniten maamerkkejä; tasatilanteessa
 * ensimmäinen (yleiskatsaus etelästä, korkealta).
 */
import { createSenatintori } from "./astral-world-senatintori01.mjs";

export const KARTTAPOHJA_LANDMARKS = Object.freeze([
  // Huom: kristallipaikat EIVÄT ole enää maamerkkejä — kristallit on
  // poistettu karttapohjan näkymästä (korjauskierros 2026-12-15, kohta 6);
  // niiden fyysiset paikat (patsas, karuselli, kupoli) ovat yhä tässä
  // omina maamerkkeinään. Data (world.crystals()) jää kirjastoon.
  { id: "statue", label: "Patsas", position: [3, 7.5, 5] },
  { id: "cathedral", label: "Tuomiokirkko", position: [-16, 30, -72] },
  { id: "carousel", label: "Karuselli", position: [15, 4, 11] },
  { id: "park", label: "Esplanadin puisto", position: [0, 3, 110] },
  { id: "square", label: "Torin keskusta", position: [0, 1, 0] },
]);

export const KARTTAPOHJA_CAMERA_CANDIDATES = Object.freeze([
  // Oletusnäkymä: Space-mallin "Kuvan näkymä" (photo), Astral-
  // koordinaatteihin muunnettuna (Astral z = -Space z):
  // Space pos (80, 94, -52) tgt (-2, 14, 20) -> Astral (80, 94, 52)
  // / (-2, 14, -20). Kohonnut kaakosta, kirkko mahtuu portaiden
  // ylle marginaalilla — aiempi suoraan etelästä (0, 120, 185)
  // jätti kirkon kuvan ulkopuolelle/taakse selaintarkistuksessa.
  { id: "overview-south", label: "Yleiskatsaus etelästä", position: [80, 94, 52], target: [-2, 14, -20] },
  // Space-mallin "Torin keskeltä" (center), Astral-koordinaatteina:
  // Space pos (13, 2.2, 12) tgt (-14, 7, -6) -> Astral (13, 2.2, -12)
  // / (-14, 7, 6). Aiempi (0, 10, 62) oli rakennuksen
  // city:south:middle:body SISÄLLÄ (x -14..14, y 0..13.5, z 55.4..69.4),
  // joten näkymä oli pelkkää tasaista väriä — seinät piilossa
  // sisältä katsottuna (backface-culling) ja puisto vihreänä takana.
  { id: "square-center", label: "Torin keskeltä", position: [13, 2.2, -12], target: [-14, 7, 6] },
  { id: "church-view", label: "Kirkolta", position: [45, 28, 35], target: [-16, 18, -72] },
  { id: "top-down", label: "Ylhäältä", position: [0, 265, 5], target: [0, 0, -5] },
  { id: "east-view", label: "Idästä", position: [185, 65, 0], target: [0, 10, 0] },
]);

// Säde (janana) vs AABB, slab-menetelmä. Palauttaa etäisyyden
// parametrina t (0..1) tai null, jos ei leikkausta janalla.
export function raySegmentHitsBox(origin, target, min, max) {
  const dir = [target[0] - origin[0], target[1] - origin[1], target[2] - origin[2]];
  let tMin = 0, tMax = 1;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(dir[i]) < 1e-12) {
      if (origin[i] < min[i] || origin[i] > max[i]) return null;
      continue;
    }
    let t1 = (min[i] - origin[i]) / dir[i];
    let t2 = (max[i] - origin[i]) / dir[i];
    if (t1 > t2) { const t = t1; t1 = t2; t2 = t; }
    if (t1 > tMin) tMin = t1;
    if (t2 < tMax) tMax = t2;
    if (tMin > tMax) return null;
  }
  return tMin;
}

function pointInBox(p, min, max) {
  return p.every((v, i) => v >= min[i] - 1e-9 && v <= max[i] + 1e-9);
}

/** Onko maamerkki näkyvissä kamerasta (ei estävää AABB:ta välissä)? */
export function landmarkVisible(origin, landmark, obstacles) {
  for (const box of obstacles) {
    // Maamerkin oma laatikko tai kameran sisältävä laatikko ei estä.
    if (pointInBox(landmark, box.min, box.max)) continue;
    if (pointInBox(origin, box.min, box.max)) continue;
    if (raySegmentHitsBox(origin, landmark, box.min, box.max) !== null) return false;
  }
  return true;
}

/**
 * Laske aloituskehystys: kokeile ehdokkaat, valitse paras.
 * @param {object} world createSenatintori() (valinnainen; oletus uusi)
 * @returns { camera: {position, target}, visible, total, perLandmark, candidates }
 */
export function frameKarttapohjaStart(world = createSenatintori()) {
  const obstacles = world.obstacles();
  const candidates = KARTTAPOHJA_CAMERA_CANDIDATES.map((candidate) => {
    const perLandmark = KARTTAPOHJA_LANDMARKS.map((mark) => ({
      id: mark.id,
      visible: landmarkVisible(candidate.position, mark.position, obstacles),
    }));
    const visible = perLandmark.filter((m) => m.visible).length;
    return { ...candidate, visible, total: KARTTAPOHJA_LANDMARKS.length, perLandmark };
  });
  let best = candidates[0];
  for (const candidate of candidates) {
    if (candidate.visible > best.visible) best = candidate;
  }
  return Object.freeze({
    camera: Object.freeze({
      position: best.position.slice(),
      target: best.target.slice(),
    }),
    candidateId: best.id,
    candidateLabel: best.label,
    visible: best.visible,
    total: best.total,
    perLandmark: Object.freeze(best.perLandmark),
    candidates: Object.freeze(candidates.map((c) => Object.freeze({
      id: c.id, label: c.label, visible: c.visible, total: c.total,
    }))),
  });
}
