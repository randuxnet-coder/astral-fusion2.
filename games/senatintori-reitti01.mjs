/**
 * Senaatintorin kävelyreititys (korjauskierros 3, kohta a).
 *
 * Selaintarkistus 2026-12-23 23:07–23:41: taikuri jäi "jumiin
 * törmäystaskuun" (17,22) eikä kristallia saatu kerättyä ~35 min.
 * Kirjastodatassa (17,22):n ympärillä EI ole yhtään
 * "building"/"fill-block"-estettä 12 m säteellä (tarkistettu
 * Node-diagnostiikalla) — tasku ei ole datassa. Ongelma on
 * liikkeessä: 2D-kartan pitkä painallus ohjaa taikuria SUORAAN
 * kohteeseen, ja suora viiva kulkee rakennusten läpi
 * (kristallit 6/8/9: Mariankatu/itä/länsi — suora viiva
 * pysähtyy talon seinään; terassin kristalli vaatii portaat).
 * resolveWizardMove liukuu seinää pitkin, mutta koverassa
 * kulmassa liuku pettää ja 10 kehyksen jumiutumisvahti
 * tyhjentää kohteen — taikuri jää seisomaan seinän eteen
 * eikä koskaan pääse kristallille.
 *
 * Tämä moduuli on puhdas reititin (A* 2 m ruudukolla):
 * reitti kiertää rakennukset, nousee portaat terassille
 * (reunasääntö kuten resolveWizardMovessa: nousu/pudotus
 * 0,35 m, portailla 0,75 m) ja palaa oikoreitin
 * (line-of-sight) yksinkertaistamat waypointsit.
 * Demo käyttää sitä kävelykohteen (walkTarget) ohjaukseen;
 * suora viiva on oikotie, kun se on vapaa (ei A*:ia).
 *
 * Puhdas logiikka, ei DOMia/Babylonia — testattavissa Nodella.
 * groundYAt/stairsAt injektoidaan (demo antaa oman
 * groundYAt:nsa, jossa on myös karusellin lava 0,4 m +
 * patsasjalusta; testi rakentaa saman datasta).
 */
import { collidesAt } from "../astral-graphics/taikuri-3-0-logic01.mjs";
import { KARTTAPOHJA_MAP_BOUNDS } from "./senatintori-karttapohja-map01.mjs";

/** Ruudukon solun koko (m) ja taikurin reitityssäde (m):
 *  0,3 m törmäyssäde + 0,2 m turvamarginaali, ettei reitti
 *  hiero seinän kulmia (oikaisu tarkistetaan samalla säteellä). */
export const SENATINTORI_REITTI_RUUTU_M = 2;
export const SENATINTORI_REITTI_SADE_M = 0.5;
/** Reunasäännön rajat (kuten resolveWizardMove): maassa 0,35 m,
 *  portailla/terassilla 0,75 m — sekä nousu että pudotus. */
export const SENATINTORI_REITTI_MAX_NOUSU_M = 0.35;
export const SENATINTORI_REITTI_MAX_NOUSU_PORTAILLA_M = 0.75;

const CELL = SENATINTORI_REITTI_RUUTU_M;
const SQRT2 = Math.SQRT2;

/** Pieni binäärikeko A*:lle (avoin lista). */
class Heap {
  constructor() { this.a = []; }
  get size() { return this.a.length; }
  push(node) {
    const a = this.a;
    a.push(node);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p].f <= a[i].f) break;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }
  pop() {
    const a = this.a;
    const top = a[0];
    const last = a.pop();
    if (a.length > 0) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1, r = l + 1;
        let m = i;
        if (l < a.length && a[l].f < a[m].f) m = l;
        if (r < a.length && a[r].f < a[m].f) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]];
        i = m;
      }
    }
    return top;
  }
}

export function createSenatintoriReitti({ colliders = [], groundYAt = null, stairsAt = null, collisionRadius = SENATINTORI_REITTI_SADE_M } = {}) {
  const minX = KARTTAPOHJA_MAP_BOUNDS.minX, maxX = KARTTAPOHJA_MAP_BOUNDS.maxX;
  const minZ = KARTTAPOHJA_MAP_BOUNDS.minZ, maxZ = KARTTAPOHJA_MAP_BOUNDS.maxZ;
  const cols = Math.ceil((maxX - minX) / CELL);
  const rows = Math.ceil((maxZ - minZ) / CELL);
  const yAt = typeof groundYAt === "function" ? groundYAt : () => 0.06;
  const onStairs = typeof stairsAt === "function" ? stairsAt : () => false;

  let grid = null; // Uint8Array, 1 = estynyt solu
  let ground = null; // Float32Array, maan korkeus solun keskellä
  let gridBuildMs = 0;

  function cellCenter(ix, iz) {
    return [minX + ix * CELL + CELL / 2, minZ + iz * CELL + CELL / 2];
  }
  function cellOf(x, z) {
    const ix = Math.floor((x - minX) / CELL);
    const iz = Math.floor((z - minZ) / CELL);
    if (ix < 0 || iz < 0 || ix >= cols || iz >= rows) return null;
    return { ix, iz, idx: iz * cols + ix };
  }

  /** Estynyt solu: törmäyslaatikko (0,5 m säteellä) — maan
   *  korkeus solun keskellä + asteltavuus kuten collidesAt. */
  function buildGrid() {
    if (grid) return;
    const t0 = Date.now();
    grid = new Uint8Array(cols * rows);
    ground = new Float32Array(cols * rows);
    for (let iz = 0; iz < rows; iz++) {
      for (let ix = 0; ix < cols; ix++) {
        const [cx, cz] = cellCenter(ix, iz);
        const gy = yAt(cx, cz);
        const idx = iz * cols + ix;
        ground[idx] = Number.isFinite(gy) ? gy : 0.06;
        const stepUp = onStairs(cx, cz) ? SENATINTORI_REITTI_MAX_NOUSU_PORTAILLA_M : SENATINTORI_REITTI_MAX_NOUSU_M;
        if (collidesAt(cx, cz, colliders, collisionRadius, ground[idx], stepUp)) grid[idx] = 1;
      }
    }
    gridBuildMs = Date.now() - t0;
  }

  /** Onko (x, z) estynyt (ruudukosta, 0,5 m säteellä)? */
  function isBlocked(x, z) {
    buildGrid();
    const c = cellOf(x, z);
    if (!c) return true;
    return grid[c.idx] === 1;
  }

  /** Siirtymä solusta toiseen sallittu? Reuna: maan korkeus saa
   *  muuttua vain rajan verran. Näytteistetään 0,5 m välein, koska
   *  portaat ovat ~1,7 m syviä ja ruudukon 2 m solut ohittavat
   *  askelman: solukeskukset voivat olla 0,8 m eri korkeudella
   *  (askelma 4,4 m -> tasanne 5,2 m), vaikka välissä on oikea
   *  askelma (4,95 m) — kirkkoGroundY ottaa päällekkäin
   *  korkeamman, joten yksi keskikohta ei riitä. Demon
   *  pyyhkäisyliike (0,1 m askelin) ei koskaan näe 0,8 m hyppyä,
   *  joten reitittimen on näytteistettävä yhtä tiheästi. */
  function canStep(aIdx, bIdx) {
    if (grid[bIdx] === 1) return false;
    const ax = aIdx % cols, az = Math.floor(aIdx / cols);
    const bx = bIdx % cols, bz = Math.floor(bIdx / cols);
    const [axx, azz] = cellCenter(ax, az);
    const [bxx, bzz] = cellCenter(bx, bz);
    const dist = Math.hypot(bxx - axx, bzz - azz);
    const n = Math.max(1, Math.ceil(dist / 0.5));
    let prevY = ground[aIdx];
    let stairs = onStairs(axx, azz) || onStairs(bxx, bzz);
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const sx = axx + (bxx - axx) * t, sz = azz + (bzz - azz) * t;
      const sy = yAt(sx, sz);
      if (!Number.isFinite(sy)) return false;
      if (onStairs(sx, sz)) stairs = true;
      const lim = stairs ? SENATINTORI_REITTI_MAX_NOUSU_PORTAILLA_M : SENATINTORI_REITTI_MAX_NOUSU_M;
      if (Math.abs(sy - prevY) > lim) return false;
      prevY = sy;
    }
    return true;
  }

  /** Suora viiva vapaa? Näytteistetään 0,5 m välein
   *  (reuna + törmäys samalla säteellä kuin ruudukko). */
  function lineFree(x0, z0, x1, z1) {
    const d = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.max(1, Math.ceil(d / 0.5));
    let px = x0, pz = z0, py = yAt(x0, z0);
    for (let i = 1; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      const z = z0 + ((z1 - z0) * i) / n;
      const y = yAt(x, z);
      const stairs = onStairs(px, pz) || onStairs(x, z);
      const lim = stairs ? SENATINTORI_REITTI_MAX_NOUSU_PORTAILLA_M : SENATINTORI_REITTI_MAX_NOUSU_M;
      if (Math.abs(y - py) > lim) return false;
      const stepUp = onStairs(x, z) ? SENATINTORI_REITTI_MAX_NOUSU_PORTAILLA_M : SENATINTORI_REITTI_MAX_NOUSU_M;
      if (collidesAt(x, z, colliders, collisionRadius, y, stepUp)) return false;
      px = x; pz = z; py = y;
    }
    return true;
  }

  /** A* ruudukolla (8 suuntaa, ei kulman leikkausta). */
  function astar(startIdx, goalIdx) {
    const gScore = new Float64Array(cols * rows).fill(Infinity);
    const came = new Int32Array(cols * rows).fill(-1);
    const closed = new Uint8Array(cols * rows);
    const gx = goalIdx % cols, gz = Math.floor(goalIdx / cols);
    const heuristic = (idx) => {
      const dx = Math.abs((idx % cols) - gx), dz = Math.abs(Math.floor(idx / cols) - gz);
      return Math.max(dx, dz) + (SQRT2 - 1) * Math.min(dx, dz);
    };
    const open = new Heap();
    gScore[startIdx] = 0;
    open.push({ idx: startIdx, f: heuristic(startIdx) });
    const DIRS = [
      [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
      [1, 1, SQRT2], [1, -1, SQRT2], [-1, 1, SQRT2], [-1, -1, SQRT2],
    ];
    while (open.size > 0) {
      const cur = open.pop().idx;
      if (closed[cur] === 1) continue;
      closed[cur] = 1;
      if (cur === goalIdx) {
        const path = [];
        let c = cur;
        while (c !== -1) { path.push(c); c = came[c]; }
        return path.reverse();
      }
      const cx = cur % cols, cz = Math.floor(cur / cols);
      for (const [dx, dz, cost] of DIRS) {
        const nx = cx + dx, nz = cz + dz;
        if (nx < 0 || nz < 0 || nx >= cols || nz >= rows) continue;
        const nIdx = nz * cols + nx;
        if (closed[nIdx] === 1 || grid[nIdx] === 1) continue;
        // Diagonaali ei saa leikata estyneen solun kulmaa.
        if (dx !== 0 && dz !== 0) {
          if (grid[cz * cols + nx] === 1 || grid[nz * cols + cx] === 1) continue;
        }
        if (!canStep(cur, nIdx)) continue;
        const ng = gScore[cur] + cost;
        if (ng < gScore[nIdx]) {
          gScore[nIdx] = ng;
          came[nIdx] = cur;
          open.push({ idx: nIdx, f: ng + heuristic(nIdx) });
        }
      }
    }
    return null;
  }

  /** Reitti (fromX, fromZ) -> (toX, toZ): waypointsit.
   *  Jos painettu kohde on esteessä tai muuten saavuttamaton,
   *  valitaan lähin reitillä saavutettava vapaa piste. */
  function route(fromX, fromZ, toX, toZ) {
    if (![fromX, fromZ, toX, toZ].every(Number.isFinite)) return null;
    if (Math.hypot(toX - fromX, toZ - fromZ) < 0.5 && lineFree(fromX, fromZ, toX, toZ)) {
      return [{ x: toX, z: toZ }];
    }
    if (lineFree(fromX, fromZ, toX, toZ)) return [{ x: toX, z: toZ }];
    buildGrid();
    const start = cellOf(fromX, fromZ);
    const goal = cellOf(toX, toZ);
    if (!start || !goal) return null;

    // Lähtö esteen sisällä (esim. tallennettu vanha sijainti):
    // siirretään reitityksen lähtö lähimpään vapaaseen soluun.
    let startIdx = start.idx;
    if (grid[startIdx] === 1) {
      let best = -1, bestD = Infinity;
      for (let dz = -3; dz <= 3; dz++) {
        for (let dx = -3; dx <= 3; dx++) {
          const ix = start.ix + dx, iz = start.iz + dz;
          if (ix < 0 || iz < 0 || ix >= cols || iz >= rows) continue;
          const idx = iz * cols + ix;
          if (grid[idx] === 1) continue;
          const d = dx * dx + dz * dz;
          if (d < bestD) { bestD = d; best = idx; }
        }
      }
      if (best === -1) return null;
      startIdx = best;
    }

    // Ensisijaisesti reititetään täsmälleen painettuun pisteeseen.
    // Jos piste on rakennuksen katolla/sisällä tai muuten
    // saavuttamaton, etsitään lähimmät vapaat solut ja valitaan
    // niistä ensimmäinen, johon A*-reitti lähtöpaikasta todella löytyy.
    let goalIdx = goal.idx;
    const [goalCenterX, goalCenterZ] = cellCenter(goal.ix, goal.iz);
    const targetY = yAt(toX, toZ);
    const targetStep = onStairs(toX, toZ)
      ? SENATINTORI_REITTI_MAX_NOUSU_PORTAILLA_M : SENATINTORI_REITTI_MAX_NOUSU_M;
    const targetPointFree = Number.isFinite(targetY)
      && !collidesAt(toX, toZ, colliders, collisionRadius, targetY, targetStep);
    const targetApproachFree = targetPointFree
      && lineFree(goalCenterX, goalCenterZ, toX, toZ);
    let cells = grid[goalIdx] === 1 || !targetApproachFree ? null : astar(startIdx, goalIdx);
    let finalPoint = { x: toX, z: toZ };
    if (!cells) {
      const maxRadius = 20; // 40 m: myös suuren rakennuksen reuna löytyy
      // Yksi BFS laskee kaikki lähtöpaikasta saavutettavat solut.
      // Näin lähimmän kohteen valinta ei käynnistä uutta A*:a
      // jokaiselle esteen viereiselle solulle (puhelimella tärkeää).
      const total = cols * rows;
      const visited = new Uint8Array(total);
      const came = new Int32Array(total).fill(-2);
      const queue = new Int32Array(total);
      const dirs = [
        [1, 0], [-1, 0], [0, 1], [0, -1],
        [1, 1], [1, -1], [-1, 1], [-1, -1],
      ];
      let head = 0, tail = 0;
      visited[startIdx] = 1;
      came[startIdx] = -1;
      queue[tail++] = startIdx;
      while (head < tail) {
        const cur = queue[head++];
        const cx = cur % cols, cz = Math.floor(cur / cols);
        for (const [dx, dz] of dirs) {
          const nx = cx + dx, nz = cz + dz;
          if (nx < 0 || nz < 0 || nx >= cols || nz >= rows) continue;
          const next = nz * cols + nx;
          if (visited[next] || grid[next] === 1) continue;
          // Diagonaali ei saa leikata estyneen solun kulmaa.
          if (dx !== 0 && dz !== 0) {
            if (grid[cz * cols + nx] === 1 || grid[nz * cols + cx] === 1) continue;
          }
          if (!canStep(cur, next)) continue;
          visited[next] = 1;
          came[next] = cur;
          queue[tail++] = next;
        }
      }

      // Valitaan saavutetuista soluista maantieteellisesti lähin
      // painettua pistettä. Kävely ja auto käyttävät samaa sääntöä,
      // mutta omilla törmäyssäteillään rakennetulla ruudukolla.
      let bestIdx = -1, bestD2 = Infinity;
      for (let dz = -maxRadius; dz <= maxRadius; dz++) {
        for (let dx = -maxRadius; dx <= maxRadius; dx++) {
          const ix = goal.ix + dx, iz = goal.iz + dz;
          if (ix < 0 || iz < 0 || ix >= cols || iz >= rows) continue;
          const idx = iz * cols + ix;
          if (idx === startIdx || grid[idx] === 1 || !visited[idx]) continue;
          const [x, z] = cellCenter(ix, iz);
          const d2 = (x - toX) ** 2 + (z - toZ) ** 2;
          if (d2 < bestD2) { bestD2 = d2; bestIdx = idx; }
        }
      }
      if (bestIdx !== -1) {
        cells = [];
        for (let idx = bestIdx; idx !== -1; idx = came[idx]) cells.push(idx);
        cells.reverse();
        goalIdx = bestIdx;
        const [x, z] = cellCenter(bestIdx % cols, Math.floor(bestIdx / cols));
        finalPoint = { x, z };
      }
    }
    if (!cells) return null;

    // Solut -> pisteet; vapaa tarkka kohde säilytetään, mutta
    // esteeseen osunut komento päättyy lähimpään hyväksyttyyn soluun.
    const pts = cells.slice(1).map((idx) => {
      const [x, z] = cellCenter(idx % cols, Math.floor(idx / cols));
      return { x, z };
    });
    if (Math.hypot(pts[pts.length - 1]?.x - finalPoint.x, pts[pts.length - 1]?.z - finalPoint.z) > 0.01) {
      pts.push(finalPoint);
    } else if (pts.length === 0) {
      pts.push(finalPoint);
    }
    // Oikaisu: kauimmainen piste, johon suora viiva on vapaa.
    const out = [{ x: fromX, z: fromZ }];
    let i = 0;
    while (i < pts.length) {
      let j = pts.length - 1;
      while (j > i && !lineFree(out[out.length - 1].x, out[out.length - 1].z, pts[j].x, pts[j].z)) j--;
      out.push(pts[j]);
      i = j + 1;
    }
    return out.slice(1);
  }

  return {
    route,
    isBlocked,
    gridStats: () => {
      buildGrid();
      let blocked = 0;
      for (let i = 0; i < grid.length; i++) if (grid[i] === 1) blocked++;
      return { cols, rows, cells: cols * rows, blocked, gridBuildMs };
    },
  };
}
