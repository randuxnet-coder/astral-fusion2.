/**
 * Senaatintorin 9×9×9-solujako (karttapohja vaihe 1).
 *
 * TÄYSI KUUTIO 330×290×300 m: x -165..165 (330 m), z -151..139 (290 m),
 * y -30..270 (300 m). Maanpäällinen kaupunki käyttää nyt vain alimmat
 * ~2 kerrosta (kirkon risti y=54); loput ovat kasvutilaa: maan alle
 * mahtuvat myöhemmin maanalaiset rakenteet (kellarit, tunnelit, metro)
 * ja ilmaan lentävät elementit (lohikäärmeen lento, tornit, ilmalaivat).
 * Tässä vaiheessa vain varaus tilana: solujako on lataus-/
 * näkyvyysyksikkö, 6 nimettyä lohkoa säilyvät ryhmittelynä.
 *
 * Päätökset (vaihe 1, kirjattu):
 * - Solun koko ~37×32×33 m (330/9 × 290/9 × 300/9).
 * - Rakennukset solurajojen yli: osa pidetään kokonaisena
 *   omistajasolussaan (omistaja = osan rajauslaatikon keskipisteen
 *   solu); osaa ei jaeta. Peruste: nimetyt rakennusryhmät
 *   (groups()) ovat siirrettäviä kokonaisuuksia, eikä niitä saa
 *   pilkkoa latausyksikön takia.
 * - 6 nimettyä lohkoa kuvautuvat ruudukkoon solujen leikkauksena
 *   (namedChunkCells): lohko = ne solut, jotka leikkaavat lohkon
 *   rajauslaatikon.
 * - Solujen etäisyysrajat/LOD: samat kuin kirjaston loading()-ohje
 *   (near 120 m / far 220 m, kameran paikasta solun rajauslaatikon
 *   lähimpään pisteeseen); LOD-päätös tehdään vasta vaiheessa 2,
 *   tässä vain solujen geometria + luokittelu.
 */
export const GRID_N = 9;
export const GRID_BOUNDS = Object.freeze({
  min: Object.freeze([-165, -30, -151]),
  max: Object.freeze([165, 270, 139]),
});
export const GRID_CELL_SIZE = Object.freeze([
  (GRID_BOUNDS.max[0] - GRID_BOUNDS.min[0]) / GRID_N,
  (GRID_BOUNDS.max[1] - GRID_BOUNDS.min[1]) / GRID_N,
  (GRID_BOUNDS.max[2] - GRID_BOUNDS.min[2]) / GRID_N,
]);
export const GRID_CELL_COUNT = GRID_N * GRID_N * GRID_N; // 729

const clampIndex = (v) => Math.max(0, Math.min(GRID_N - 1, v));

/** Soluindeksit [ix, iy, iz] pisteelle (rajatulle kuutioon). */
export function cellOf(point) {
  const [x, y, z] = point;
  return Object.freeze([
    clampIndex(Math.floor((x - GRID_BOUNDS.min[0]) / GRID_CELL_SIZE[0])),
    clampIndex(Math.floor((y - GRID_BOUNDS.min[1]) / GRID_CELL_SIZE[1])),
    clampIndex(Math.floor((z - GRID_BOUNDS.min[2]) / GRID_CELL_SIZE[2])),
  ]);
}

/** Yksiulotteinen soluindeksi 0..728. */
export function cellIndex(ix, iy, iz) {
  return (iz * GRID_N + iy) * GRID_N + ix;
}

export function cellIndexOf(point) {
  const [ix, iy, iz] = cellOf(point);
  return cellIndex(ix, iy, iz);
}

/** Solun rajauslaatikko { min, max }. */
export function cellBounds(ix, iy, iz) {
  return Object.freeze({
    min: Object.freeze([
      GRID_BOUNDS.min[0] + ix * GRID_CELL_SIZE[0],
      GRID_BOUNDS.min[1] + iy * GRID_CELL_SIZE[1],
      GRID_BOUNDS.min[2] + iz * GRID_CELL_SIZE[2],
    ]),
    max: Object.freeze([
      GRID_BOUNDS.min[0] + (ix + 1) * GRID_CELL_SIZE[0],
      GRID_BOUNDS.min[1] + (iy + 1) * GRID_CELL_SIZE[1],
      GRID_BOUNDS.min[2] + (iz + 1) * GRID_CELL_SIZE[2],
    ]),
  });
}

/** Kaikki solut, jotka leikkaavat rajauslaatikon { min, max }. */
export function cellsForBounds(bounds) {
  const lo = cellOf(bounds.min);
  const hi = cellOf(bounds.max);
  const out = [];
  for (let iz = lo[2]; iz <= hi[2]; iz++) {
    for (let iy = lo[1]; iy <= hi[1]; iy++) {
      for (let ix = lo[0]; ix <= hi[0]; ix++) out.push(cellIndex(ix, iy, iz));
    }
  }
  return Object.freeze(out);
}

/**
 * Kirjaston osat omistajasoluihinsa (osa kokonaisena, keskipisteen solu).
 * @param {object} world createSenatintori()
 * @returns { cells: Map<index, string[]> (osan id:t), totalParts, emptyCells }
 */
export function assignLibraryPartsToCells(world) {
  const cells = new Map();
  for (const part of world.objects()) {
    const center = [
      (part.bounds.min[0] + part.bounds.max[0]) / 2,
      (part.bounds.min[1] + part.bounds.max[1]) / 2,
      (part.bounds.min[2] + part.bounds.max[2]) / 2,
    ];
    const index = cellIndexOf(center);
    if (!cells.has(index)) cells.set(index, []);
    cells.get(index).push(part.sourceId);
  }
  const totalParts = world.describe().counts.parts;
  return Object.freeze({
    cells,
    totalParts,
    occupiedCells: cells.size,
    emptyCells: GRID_CELL_COUNT - cells.size,
  });
}

/**
 * Nimetyt lohkot -> solut (lohkon rajauslaatikon leikkaamat solut).
 * @param {object} world createSenatintori()
 * @returns { [{ id, label, cells: number[] }] }
 */
export function namedChunkCells(world) {
  return Object.freeze(world.chunks().map((chunk) => Object.freeze({
    id: chunk.id,
    label: chunk.label,
    cells: cellsForBounds(chunk.bounds),
  })));
}

/** Etäisyys pisteestä rajauslaatikon lähimpään pisteeseen (0 sisällä). */
export function distanceToBounds(position, bounds) {
  const [x, y, z] = position;
  const dx = Math.max(bounds.min[0] - x, 0, x - bounds.max[0]);
  const dy = Math.max(bounds.min[1] - y, 0, y - bounds.max[1]);
  const dz = Math.max(bounds.min[2] - z, 0, z - bounds.max[2]);
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}
