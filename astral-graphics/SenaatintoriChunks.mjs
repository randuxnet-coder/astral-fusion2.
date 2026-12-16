/**
 * Senaatintorin lohkoitus, näkymärajaus ja LOD-kevennys (Chase v1).
 *
 * Puhdas logiikkamoduuli: ei Babylon-riippuvuutta, joten se on testattavissa
 * Nodessa. Lohkot on määritelty SenaatintoriPreset.mjs:ssä; jokainen osa
 * kantaa chunk-tunnisteen. Maasto, maapohja ja kristallit ovat lohkossa
 * "always" eivätkä koskaan piiloudu.
 *
 * Etäisyys mitataan lähempänä olevasta pisteestä: kameran
 * paikasta tai katsomispisteestä (focus) lohkon rajauslaatikon
 * lähimpään pisteeseen (0, kun piste on laatikon sisällä).
 * Lohko piiloutuu vain, jos se on kaukana molemmista.
 * - alle nearDistance: "full" (kaikki osat)
 * - nearDistance...farDistance: "reduced" (yksityiskohdat piilossa)
 * - yli farDistance: "hidden" (koko lohko piilossa)
 * Yksityiskohdat ovat pieniä osia, joiden puuttuminen kaukaa ei muuta
 * kentän hahmotettavuutta (ikkunat, valopallot, apostolit, kyltit...).
 */
export const DETAIL_KINDS = Object.freeze(new Set([
  "window", "light-sphere", "tree-glow", "apostle", "sign", "flag", "clock", "clock-hand", "cross",
  "person", "light-string", "garland", "chair",
]));

export const CHUNK_VISIBILITY = Object.freeze({
  FULL: "full",
  REDUCED: "reduced",
  HIDDEN: "hidden",
});

function distanceToBounds(position, bounds) {
  const [x, y, z] = position;
  const dx = Math.max(bounds.min[0] - x, 0, x - bounds.max[0]);
  const dy = Math.max(bounds.min[1] - y, 0, y - bounds.max[1]);
  const dz = Math.max(bounds.min[2] - z, 0, z - bounds.max[2]);
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

export function lodForDistance(distance, { nearDistance = 120, farDistance = 220 } = {}) {
  if (distance <= nearDistance) return CHUNK_VISIBILITY.FULL;
  if (distance <= farDistance) return CHUNK_VISIBILITY.REDUCED;
  return CHUNK_VISIBILITY.HIDDEN;
}

/**
 * Lohkon LOD-etäisyys: lähempi kameran paikasta ja
 * katsomispisteestä mitatuista etäisyyksistä. Lohko piiloutuu
 * vain, jos se on kaukana MOLEMMISTA: pelkkä focus-etäisyys
 * piilotti kameran takana olevan lohkon (kamera pohjoisrakennuksen
 * vieressä, katse etelään -> pohjoinen 220 m focusista -> hidden,
 * vaikka rakennus on kameran vieressä), ja pelkkä kameraetäisyys
 * piilotti korkealta katsottavat lohkot (korjauskierros 2026-12-15:
 * oletusnäkymästä kirkko 225 m -> hidden). Minimi korjaa molemmat.
 */
export function chunkLodDistance(cameraPosition, focusPosition, bounds) {
  const focus = focusPosition ?? cameraPosition;
  return Math.min(
    distanceToBounds(cameraPosition, bounds),
    distanceToBounds(focus, bounds),
  );
}

/** Lohko -> näkyvyystila kameran paikasta. "always" on aina full.
 * @param {object} [options.focusPosition] katsomispiste [x, y, z]
 *   (kameran target): etäisyys on lähempi kameran paikasta ja
 *   katsomispisteestä mitatuista (chunkLodDistance) — lohko
 *   piiloutuu vain, jos se on kaukana molemmista, joten korkea
 *   yleiskatsaus ei piilota katsottavia lohkoja eikä kameran
 *   vieressä oleva lohko katoa, kun katse on muualla.
 *   Ilman focusPositionia käytös on ennallaan (etäisyys
 *   kameran paikasta).
 */
export function selectChunkVisibility(preset, cameraPosition, options = {}) {
  if (!preset?.chunks || !Array.isArray(cameraPosition) || cameraPosition.length !== 3 ||
      !cameraPosition.every(Number.isFinite)) {
    throw new TypeError("Chunk visibility needs a preset and a finite [x, y, z] camera position.");
  }
  const focus = options.focusPosition ?? cameraPosition;
  if (!Array.isArray(focus) || focus.length !== 3 || !focus.every(Number.isFinite)) {
    throw new TypeError("Chunk visibility needs a finite [x, y, z] focus position.");
  }
  const states = new Map([["always", CHUNK_VISIBILITY.FULL]]);
  for (const chunk of preset.chunks) {
    states.set(chunk.id, lodForDistance(chunkLodDistance(cameraPosition, focus, chunk.bounds), options));
  }
  return states;
}

/** Osien näkyvyys kameran paikasta: { visible, hidden, states, counts }. */
export function visiblePartIds(preset, cameraPosition, options = {}) {
  const states = selectChunkVisibility(preset, cameraPosition, options);
  const visible = new Set();
  const hidden = new Set();
  for (const part of preset.parts || []) {
    const state = states.get(part.chunk || "always") || CHUNK_VISIBILITY.FULL;
    const isDetail = DETAIL_KINDS.has(part.kind);
    if (state === CHUNK_VISIBILITY.HIDDEN || (state === CHUNK_VISIBILITY.REDUCED && isDetail)) {
      hidden.add(part.sourceId);
    } else {
      visible.add(part.sourceId);
    }
  }
  return {
    visible,
    hidden,
    states,
    counts: Object.freeze({ visible: visible.size, hidden: hidden.size }),
  };
}

/**
 * Soveltaa näkyvyyden Babylon-mesheihin. cityHandle on
 * createBabylonAstralParts-palautusarvo (.get(sourceId) -> {mesh, lineMesh}).
 * Palauttaa { visible, hidden, reduced } -laskurit.
 */
export function applyChunkVisibility(cityHandle, preset, cameraPosition, options = {}) {
  if (!cityHandle?.get) throw new TypeError("Chunk visibility needs a mounted city parts handle.");
  const { visible, hidden, states } = visiblePartIds(preset, cameraPosition, options);
  let reduced = 0;
  for (const part of preset.parts || []) {
    const item = cityHandle.get(part.sourceId);
    if (!item) continue;
    const show = visible.has(part.sourceId);
    if (item.mesh) item.mesh.isVisible = show;
    if (item.lineMesh) item.lineMesh.isVisible = show;
    if (!show && states.get(part.chunk) === CHUNK_VISIBILITY.REDUCED) reduced += 1;
  }
  return Object.freeze({
    visible: visible.size,
    hidden: hidden.size,
    reduced,
    states: Object.fromEntries(states),
  });
}
