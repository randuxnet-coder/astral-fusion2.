/**
 * Senaatintorin maan valon kirkastus (korjauskierros 2, F1).
 *
 * Puhdas logiikkamoduuli ilman Babylon-riippuvuutta, jotta se on
 * testattavissa Nodessa. Syy: pilviselaimessa torin maa näytti yhä
 * tummanharmaalta, vaikka paletti (#828486), normaalit (+y),
 * materiaalit ja valot (hemi 1,25 + aurinko 1,35) ovat koodissa
 * oikein. Jäljelle jäävät syyt (varjo-acne, vanha bundle,
 * ohjelmisto-WebGL) eivät selviä lukemalla, joten maa saa
 * emissiivisen pohjan, joka ei riipu normaaleista, valoista
 * eikä varjoista: maaluokan materiaalit näyttävät oikeanvärisiltä
 * kaikissa näistä tapauksissa.
 */

export const GROUND_EMISSIVE_FACTOR = 0.30;

// Maan osat, joiden materiaali saa emissiivisen pohjan. Asfaltti
// EI ole listalla (se jää tarkoituksella tummaksi); jalkakäytävät
// tunnistetaan ":walk"-tunnisteesta.
const GROUND_PART_IDS = Object.freeze(new Set([
  "senatintori:ground",
  "senatintori:terrain",
  "senatintori:square:slab",
  "senatintori:square:apron",
  "senatintori:square:park:lawn",
]));

export function isGroundBrightenedPart(part) {
  const id = part?.sourceId;
  if (typeof id !== "string" || !id) return false;
  if (GROUND_PART_IDS.has(id)) return true;
  if (id.startsWith("senatintori:square:park:path-")) return true;
  if (id.includes(":walk")) return true;
  return false;
}

/** Diffuse-väri kerrottuna emissiivisellä pohjakertoimella, [r, g, b] 0..1. */
export function groundEmissiveColor(hex) {
  const value = /^#[0-9a-f]{6}$/i.test(hex || "") ? hex.slice(1) : "c8d2dc";
  return [
    (parseInt(value.slice(0, 2), 16) / 255) * GROUND_EMISSIVE_FACTOR,
    (parseInt(value.slice(2, 4), 16) / 255) * GROUND_EMISSIVE_FACTOR,
    (parseInt(value.slice(4, 6), 16) / 255) * GROUND_EMISSIVE_FACTOR,
  ];
}
