// games/astral-world-senatintori01.mjs
// ASTRAL-WORLD-SENATINTORI01 — Senaatintorin täysi korjattu kartta
// Astralin yhteisessä maastokirjastossa.
// Puhdas XYZ-datakerros: ei DOM/WebGL/localStorage/verkko-riippuvuutta.
// Deterministinen: samat optiot tuottavat aina saman geometrian.
//
// Lähde: SenaatintoriPreset.mjs, commit 83fd2d06 (variantti day),
// runtime rakennetaan suoraan mukana toimitetusta SenaatintoriPreset.mjs-lähteestä.
// Geometria on Space-mallin (v6) Astral-uudelleenrakennus: Astral XYZ,
// Y-up, 1 yksikkö = 1 m, pohjoinen = -z (Astral z = -Space z).
// Tori 76 x 62 m, koko rakennettu kaupunki x -165..165, z -151..139,
// korkein piste kirkon risti y = 54 (skaalattu Space-mallin 48,10 m:stä).
//
// Kasvojen muoto on D14B polygons()-sopimus (02cz-3d.js buildGeometry/draw):
//   { v: [[x,y,z],[x,y,z],[x,y,z]], c: [r,g,b] }  (värit 0..1)
//   faces() lisää metadatan (kind, sourceId, chunk, collidable, material).
//
// Metatieto (ei geometriaa) on tiedostossa
// astral-world-senatintori01.details.mjs: textures() (tekstuuriluettelo;
// täysi geometrinen kuvaus dokumentissa
// astral-world-senatintori01.textures.md), lights() (valomääritys
// renderöijälle), groups() (nimetyt rakennusryhmät, mm. Sederholmin
// talo) ja loading() (LOD-latausohje adapterille).
//
// Korkeusfunktio on johdettu OIKEASTA geometriasta, ei analyyttisestä
// arvauksesta: heightAt etsii maaluokan osien +y-yläpinnoista korkeimman,
// joka peittää pisteen (point-in-polygon XZ-tasossa). Maaluokkaan kuuluvat
// lajit terrain, ground, plaza-slab, street, park, step sekä erikseen
// nimetyt käveltävät pinnat cathedral:terrace (7,25), cathedral:
// portico-platform (8,11 — preset skaalaa terassin yläpuoliset
// korkeudet kertoimella KY, joten 8,0 -> 8,11) ja square:cafe:deck (0,8),
// on "building". Yläpintaindeksi rakennetaan laiskasti kerran ja
// jaetaan 5 m ruudukkoon, joten yksi kysely ei skannaa 75k kolmiota.
//
// Estefunktio: piste on estetty, kun sen kohdalla on törmäysosan
// (colliders-aineisto, pois lukien maaluokan osat) AABB, jonka
// y-väli leikkaa kävelijän vartalon [h, h+1,8], missä h on maan
// korkeus pisteessä. 1,8 m on taikurin oletuspituus (ei Space-koodissa).
// Siksi esimerkiksi kirkon podium (y 0..7) ei estä terassilla
// (h = 7,25), mutta kirkon runko (y 7,25..22,7) estää, ja penkin
// istuin (y 0,47..0,59) estää torilla vaikka sen alareuna on maan
// yläpuolella. Raitiovaunukiskot eivät ole colliders-aineistossa
// (presetissä collidable: false); ne luokitellaan erikseen crossable.
//
// stepBlocked: helsinki-moduulin logiikka, raja 0,6 m. Portaissa nousu
// askelmaa kohti on 0,55 m (9 alaporrasta) ja 0,7 m (2 jatkoaskelmaa),
// joten 0,6 m raja yksinään estäisi jatkoaskelmat ja terassille
// nousun (6,6 -> 7,25 on 0,65 m). Siksi liike sallitaan 0,7 m asti,
// kun lähtö- tai kohdepiste on porrasosalla (kind step). Terassin
// reunamuuri (0,9 m) ja kahvilaterassin etumuuri (0,9 m) eivät ole
// geometriassa porrasosia, joten suora nousu niiden yli on estetty
// (korkeusero 0,9 > 0,7); kahvilaterassille ei ole koodissa porrasta.

import { buildSenaatintoriPreset } from '../astral-graphics/SenaatintoriPreset.mjs';
import {
  SENATINTORI_TEXTURES,
  SENATINTORI_LIGHTS,
  SENATINTORI_GROUPS,
  SENATINTORI_CHUNK_LOADING,
} from './astral-world-senatintori01.details.mjs';

const SCHEMA = 'astral.world.senatintori.v1';
const PREFIX = 'senatintori:';

// The checked-in preset is the sole source of truth. Build the runtime view
// directly from it; no external generator, workspace path, network service,
// or generated-data snapshot is required.
const PRESET = buildSenaatintoriPreset({ variant: 'day' });
const COLLIDABLE_IDS = new Set(PRESET.colliders.map((item) => item.id));
const roundCoordinate = (value) => {
  const rounded = Math.round(value * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
};
const boundsFromPoints = (points) => ({
  min: [0, 1, 2].map((axis) => Math.min(...points.map((point) => point[axis]))),
  max: [0, 1, 2].map((axis) => Math.max(...points.map((point) => point[axis]))),
});
const PRESET_PARTS = PRESET.parts.map((part) => {
  const id = part.sourceId.startsWith(PREFIX) ? part.sourceId.slice(PREFIX.length) : part.sourceId;
  // This preset instance is created only for this runtime module, so round
  // its arrays in place and avoid keeping a second full copy of all vertices.
  const points = part.points;
  for (const point of points) {
    for (let axis = 0; axis < 3; axis++) point[axis] = roundCoordinate(point[axis]);
  }
  return {
    id,
    sourceId: part.sourceId,
    kind: part.kind || (id === 'terrain' ? 'terrain' : 'unknown'),
    chunk: part.chunk,
    color: part.color,
    collidable: COLLIDABLE_IDS.has(id),
    points,
    faces: part.skin.faces,
    bounds: boundsFromPoints(points),
  };
});
const geometrySignature = (part) => {
  const min = part.bounds.min;
  return JSON.stringify({
    points: part.points.map((point) => point.map((value, axis) => +((value - min[axis]).toFixed(2)))),
    faces: part.faces,
  });
};
const GEOMETRY_COUNT = new Set(PRESET_PARTS.map(geometrySignature)).size;
const SENATINTORI_DATA = Object.freeze({
  schema: SCHEMA,
  source: Object.freeze({
    preset: 'astral-graphics/SenaatintoriPreset.mjs',
    commit: '83fd2d06de6bafaf41bdc216df55e50eef3d08ce',
    blobSha1: 'aa773f230e71b6b7a2d4838fdd03bd90d48ec206',
    variant: 'day',
    spaceModel: 'ts-spaces/senaatintori-3d/index.html v6',
    fieldReport: 'senaatintori-seikka-kenttatiedot-2026-12-12.md',
    generation: 'in-process from checked-in preset; no external generator',
  }),
  bounds: PRESET.bounds,
  parts: PRESET_PARTS,
  colliders: PRESET.colliders,
  chunks: PRESET.chunks,
  crystals: PRESET.crystals,
  counts: { ...PRESET.counts, geometries: GEOMETRY_COUNT },
});
const WALKER_HEIGHT = 1.8;
const MAX_STEP = 0.6;
const MAX_STAIR_STEP = 0.7;
const CELL = 5;

const isFiniteNumber = (v) => typeof v === 'number' && Number.isFinite(v);

function fail(message) { throw new TypeError(`astral-world-senatintori01: ${message}`); }

function hexToRgb(hex) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) fail(`bad hex colour ${hex}`);
  const n = parseInt(m[1], 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

// Maaluokka: näiden osien +y-yläpinnat muodostavat käveltävän maan.
const GROUND_KINDS = new Set(['terrain', 'ground', 'plaza-slab', 'street', 'park', 'step']);
// Käveltävät pinnat, joiden preset-laji on "building".
// Avain on osan id ilman "senatintori:"-etuliitettä.
const GROUND_PART_IDS = new Map([
  ['cathedral:terrace', 'terrace'],
  ['cathedral:portico-platform', 'terrace'],
  ['square:cafe:deck', 'cafe-terrace'],
]);
// Maaluokan osat, joiden yläpinta EI ole käveltävä (puiston pensasaita
// ja kukkapesät ovat lajia "park" mutta 0,5–0,9 m korkeita rakenteita).
const GROUND_EXCLUDE_PREFIXES = ['square:park:hedge:', 'square:park:flower:'];
function isExcludedGroundPart(part) {
  return GROUND_EXCLUDE_PREFIXES.some((p) => part.id.startsWith(p));
}
// Raitiotie: ylitettävä, ei käveltävä eikä estetty.
const TRACK_KINDS = new Set(['tram-bed', 'tram-track', 'tram-curve-bed', 'tram-curve-rail']);

function isGroundPart(part) {
  if (isExcludedGroundPart(part)) return false;
  return GROUND_KINDS.has(part.kind) || GROUND_PART_IDS.has(part.id);
}

function groundZoneOf(part) {
  if (GROUND_PART_IDS.has(part.id)) return GROUND_PART_IDS.get(part.id);
  switch (part.kind) {
    case 'step': return 'stairs';
    case 'plaza-slab': return 'plaza';
    case 'terrain': return 'plaza';
    case 'street': return 'street';
    case 'park': return 'park';
    case 'ground': return 'ground';
    default: return part.kind;
  }
}

function gridPoints(grid) {
  const points = [];
  for (let iz = 0; iz < grid.nz; iz++) {
    const z = grid.z0 + iz * grid.step;
    for (let ix = 0; ix < grid.nx; ix++) points.push([grid.x0 + ix * grid.step, grid.y, z]);
  }
  return points;
}

function gridFaces(grid) {
  const faces = [];
  for (let iz = 0; iz < grid.nz - 1; iz++) {
    for (let ix = 0; ix < grid.nx - 1; ix++) {
      const a = iz * grid.nx + ix, c = a + 1;
      const d = (iz + 1) * grid.nx + ix, e = d + 1;
      faces.push([a, d, e], [a, e, c]);
    }
  }
  return faces;
}

// Piste monikulmiossa (XZ-taso), reuna lasketaan sisään.
function pointInPolygon(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    // Piste janalla (reunalla) -> sisällä.
    const dx = xj - xi, dz = zj - zi;
    const len2 = dx * dx + dz * dz;
    if (len2 > 0) {
      const t = ((x - xi) * dx + (z - zi) * dz) / len2;
      if (t >= 0 && t <= 1) {
        const px = xi + t * dx, pz = zi + t * dz;
        if (Math.hypot(x - px, z - pz) < 1e-9) return true;
      }
    }
    if ((zi > z) !== (zj > z)) {
      const xAtZ = xi + ((z - zi) * dx) / dz;
      if (x < xAtZ) inside = !inside;
    }
  }
  return inside;
}

function checkVariant(v) {
  if (v !== 'day') fail("variant must be 'day' (data on generoitu vain päivävariantista)");
  return v;
}
function checkScale(v) {
  if (!isFiniteNumber(v) || v <= 0) fail('scale must be a finite number > 0');
  return v;
}

function normalizeOptions(options) {
  if (options === undefined) options = {};
  if (options === null || typeof options !== 'object' || Array.isArray(options)) {
    fail('options must be an object or omitted');
  }
  return {
    variant: options.variant === undefined ? 'day' : checkVariant(options.variant),
    scale: options.scale === undefined ? 1 : checkScale(options.scale),
  };
}

// Käveltävät alueet kenttätiedoista (§3, Astral-koordinaatit; z = -Space z).
// Suunnittelutason yhteenveto, ei tyhjentävä jalkakäytäväluettelo:
// ulkokadut on jaettu segmentteihin geometriassa (laji street, väri #aeaa9f).
const WALKABLE_AREAS = [
  { id: 'plaza', label: 'Tori · kivilaatta', bounds: { min: [-38, 0.06, -30], max: [38, 0.06, 32] }, height: 0.06 },
  { id: 'apron', label: 'Tori · vaalea tasanne portaiden edessä', bounds: { min: [-52, 0.07, -33.5], max: [44, 0.07, -20.5] }, height: 0.07 },
  { id: 'sidewalk-west', label: 'Sivukävely · länsi', bounds: { min: [-50, 0, -30], max: [-40, 0, 32] }, height: 0 },
  { id: 'sidewalk-east', label: 'Sivukävely · itä', bounds: { min: [40, 0, -30], max: [50, 0, 32] }, height: 0 },
  { id: 'terrace', label: 'Kirkon terassi', bounds: { min: [-43.5, 7.25, -86.5], max: [11.5, 7.25, -55.1] }, height: 7.25 },
  { id: 'cafe-terrace', label: 'Kahvilaterassi', bounds: { min: [10, 0.8, -46.5], max: [44, 0.8, -31.5] }, height: 0.8 },
  { id: 'street-aleksanterinkatu', label: 'Aleksanterinkatu · ajorata', bounds: { min: [-110, 0.06, 35], max: [110, 0.06, 49] }, height: 0.06 },
  { id: 'street-unioninkatu', label: 'Unioninkatu · ajorata', bounds: { min: [51.5, 0.06, -36], max: [65.5, 0.06, 121] }, height: 0.06 },
  { id: 'street-west', label: 'Länsikatu · ajorata', bounds: { min: [-65.5, 0.06, -36], max: [-51.5, 0.06, 121] }, height: 0.06 },
  { id: 'street-mariankatu', label: 'Mariankatu · ajorata', bounds: { min: [104, 0.06, -129], max: [116, 0.06, 121] }, height: 0.06 },
  { id: 'street-snellmaninkatu', label: 'Snellmaninkatu · ajorata', bounds: { min: [-116, 0.06, -129], max: [-104, 0.06, 121] }, height: 0.06 },
  { id: 'street-esplanadi', label: 'Pohjoisesplanadi · ajorata', bounds: { min: [-165, 0.06, 89], max: [165, 0.06, 98] }, height: 0.06 },
  { id: 'street-kirkkokatu', label: 'Kirkkokatu · ajorata', bounds: { min: [-165, 0.06, -95], max: [165, 0.06, -88] }, height: 0.06 },
  { id: 'street-hallituskatu', label: 'Hallituskatu · ajorata', bounds: { min: [-165, 0.06, -134], max: [165, 0.06, -124] }, height: 0.06 },
  { id: 'sidewalk-aleksanterinkatu-north', label: 'Aleksanterinkatu · pohjoinen jalkakäytävä', bounds: { min: [-110, 0.05, 32], max: [110, 0.05, 35] }, height: 0.05 },
  { id: 'sidewalk-aleksanterinkatu-south', label: 'Aleksanterinkatu · eteläinen jalkakäytävä', bounds: { min: [-110, 0.05, 49], max: [110, 0.05, 52] }, height: 0.05 },
];

export function createSenatintori(options) {
  const o = normalizeOptions(options);
  const s = o.scale;
  const data = SENATINTORI_DATA;

  // Preset geometry is already expressed in world XYZ coordinates. Reuse
  // its immutable point/face arrays directly instead of rebuilding them from
  // an externally generated compact geometry table.
  const parts = data.parts.map((part) => ({
    ...part,
    rgb: hexToRgb(part.color),
  }));
  const partById = new Map(parts.map((p) => [p.id, p]));

  // --- kolmiot (peruskoordinaatit; skaalaus tehdään palautuksessa) ---------
  // Fan-triangulointi: n-kulmio -> n-2 kolmiota.
  // Kolmiot muodostetaan vasta polygons()/faces()-kutsussa. Pelkkä 3D-renderöinti
  // tarvitsee osien deduplikoidun geometrian; 75 112 erillisen kolmio-olion
  // ennakkoluonti kasvattaisi turhaan puhelimen käynnistysmuistia.
  let baseTriangles = null;
  const triangleCount = parts.reduce((sum, part) =>
    sum + part.faces.reduce((n, face) => n + Math.max(0, face.length - 2), 0), 0);
  function getBaseTriangles() {
    if (baseTriangles) return baseTriangles;
    const triangles = [];
    for (const part of parts) {
      for (const face of part.faces) {
        for (let k = 1; k < face.length - 1; k++) {
          triangles.push({
            v: [part.points[face[0]], part.points[face[k]], part.points[face[k + 1]]],
            c: part.rgb,
            kind: part.kind,
            sourceId: part.sourceId,
            chunk: part.chunk,
            collidable: part.collidable,
            material: part.kind,
          });
        }
      }
    }
    baseTriangles = triangles;
    return baseTriangles;
  }
  const scalePoint = ([x, y, z]) => [x * s, y * s, z * s];

  // --- yläpintaindeksi (laiska) --------------------------------------------
  // Yläpinta = kasvo, jonka kaikki kärjet ovat osan maksimikorkeudella
  // (maaluokan osat ovat laatikoita / tasainen grid, joten tämä riittää).
  let surfaceIndex = null;
  function buildSurfaceIndex() {
    const ground = [];
    const tracks = [];
    for (const part of parts) {
      const isGround = isGroundPart(part);
      const isTrack = TRACK_KINDS.has(part.kind);
      if (!isGround && !isTrack) continue;
      const topY = part.bounds.max[1];
      for (const face of part.faces) {
        let allTop = true;
        for (const i of face) {
          if (part.points[i][1] !== topY) { allTop = false; break; }
        }
        if (!allTop) continue;
        const poly = face.map((i) => [part.points[i][0], part.points[i][2]]);
        const xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]);
        const entry = {
          y: topY,
          poly,
          minX: Math.min(...xs), maxX: Math.max(...xs),
          minZ: Math.min(...zs), maxZ: Math.max(...zs),
          part,
        };
        (isGround ? ground : tracks).push(entry);
      }
    }
    const indexFaces = (list) => {
      const cells = new Map();
      const key = (cx, cz) => `${cx},${cz}`;
      for (const e of list) {
        const x0 = Math.floor(e.minX / CELL), x1 = Math.floor(e.maxX / CELL);
        const z0 = Math.floor(e.minZ / CELL), z1 = Math.floor(e.maxZ / CELL);
        for (let cx = x0; cx <= x1; cx++) {
          for (let cz = z0; cz <= z1; cz++) {
            const k = key(cx, cz);
            if (!cells.has(k)) cells.set(k, []);
            cells.get(k).push(e);
          }
        }
      }
      return cells;
    };
    surfaceIndex = { ground: indexFaces(ground), tracks: indexFaces(tracks) };
  }
  function topCovering(which, x, z) {
    if (!surfaceIndex) buildSurfaceIndex();
    const cells = surfaceIndex[which];
    const list = cells.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`);
    if (!list) return null;
    let best = null;
    for (const e of list) {
      if (x < e.minX || x > e.maxX || z < e.minZ || z > e.maxZ) continue;
      if (!pointInPolygon(x, z, e.poly)) continue;
      if (!best || e.y > best.y) best = e;
    }
    return best;
  }
  // Korkein maapinta pisteessä (peruskoordinaatit), ilman este­tarkistusta.
  function groundTopAt(x, z) {
    const e = topCovering('ground', x, z);
    return e ? { y: e.y, part: e.part } : null;
  }
  function trackTopAt(x, z) {
    const e = topCovering('tracks', x, z);
    return e ? { y: e.y, part: e.part } : null;
  }

  // --- törmäysaineisto (peruskoordinaatit) ----------------------------------
  // Estäjät = colliders-aineiston osat, jotka eivät ole maaluokkaa.
  const blockers = data.colliders
    .filter((c) => {
      const part = partById.get(c.id);
      return part && !isGroundPart(part);
    })
    .map((c) => ({
      id: c.id, sourceId: PREFIX + c.id, kind: c.kind,
      min: c.min.slice(), max: c.max.slice(),
    }));

  const boundsBase = data.bounds;
  function inBounds(x, z) {
    return x >= boundsBase.min[0] && x <= boundsBase.max[0]
      && z >= boundsBase.min[2] && z <= boundsBase.max[2];
  }

  // --- kyselyt (maailmakoordinaatit, skaalattu) ------------------------------
  function obstacleAt(x, z) {
    if (!isFiniteNumber(x) || !isFiniteNumber(z)) return null;
    const bx = x / s, bz = z / s;
    if (!inBounds(bx, bz)) return null;
    const top = groundTopAt(bx, bz);
    if (!top) return null;
    const h = top.y;
    for (const b of blockers) {
      if (bx < b.min[0] || bx > b.max[0] || bz < b.min[2] || bz > b.max[2]) continue;
      // Estää, kun törmäyslaatikon y-väli leikkaa kävelijän vartalon [h, h+1,8].
      if (b.min[1] <= h + WALKER_HEIGHT && b.max[1] >= h) {
        return {
          id: b.id, sourceId: b.sourceId, kind: b.kind,
          min: b.min.map((v, i) => v * s), max: b.max.map((v, i) => v * s),
        };
      }
    }
    return null;
  }

  function heightAt(x, z) {
    if (!isFiniteNumber(x) || !isFiniteNumber(z)) return null;
    const bx = x / s, bz = z / s;
    if (!inBounds(bx, bz)) return null;
    const top = groundTopAt(bx, bz);
    if (!top) return null;
    if (obstacleAt(x, z)) return null;
    return +(top.y * s).toFixed(5);
  }

  function surfaceAt(x, z) {
    if (!isFiniteNumber(x) || !isFiniteNumber(z)) return null;
    const bx = x / s, bz = z / s;
    if (!inBounds(bx, bz)) return null;
    const top = groundTopAt(bx, bz);
    if (!top) return null;
    const h = top.y;
    const hit = obstacleAt(x, z);
    if (hit) {
      return {
        type: 'obstacle', kind: hit.kind, height: +(h * s).toFixed(5),
        normal: [0, 1, 0], walk: 'blocked', touch: 'none', obstacle: hit.sourceId,
      };
    }
    const track = trackTopAt(bx, bz);
    if (track) {
      return {
        type: 'track', kind: track.part.kind, height: +(track.y * s).toFixed(5),
        normal: [0, 1, 0], walk: 'crossable', touch: 'none',
      };
    }
    return {
      type: 'ground', kind: groundZoneOf(top.part), height: +(h * s).toFixed(5),
      normal: [0, 1, 0], walk: 'walkable', touch: 'none',
    };
  }

  function normalAt(x, z) {
    const h = heightAt(x, z);
    return h === null ? null : [0, 1, 0];
  }

  function classify(x, z) {
    const surf = surfaceAt(x, z);
    if (!surf) return null;
    return { type: surf.type, kind: surf.kind, walk: surf.walk, touch: surf.touch };
  }

  function zoneAt(x, z) {
    if (!isFiniteNumber(x) || !isFiniteNumber(z)) return null;
    const bx = x / s, bz = z / s;
    if (!inBounds(bx, bz)) return null;
    const top = groundTopAt(bx, bz);
    if (!top) return null;
    const hit = obstacleAt(x, z);
    return {
      zone: groundZoneOf(top.part),
      height: +(top.y * s).toFixed(5),
      walk: hit ? 'blocked' : (trackTopAt(bx, bz) ? 'crossable' : 'walkable'),
      obstacle: hit ? hit.sourceId : null,
    };
  }

  function stepBlocked(x0, z0, x1, z1) {
    const h0 = heightAt(x0, z0), h1 = heightAt(x1, z1);
    if (h0 === null || h1 === null) return true;
    if (obstacleAt(x1, z1)) return true;
    const dh = Math.abs(h1 - h0);
    if (dh <= MAX_STEP * s) return false;
    // Porrasalue: nousu askelmaa kohti 0,55–0,7 m, joten 0,7 m asti sallittu,
    // kun lähtö- tai kohdepiste on porrasosalla.
    if (dh <= MAX_STAIR_STEP * s) {
      const g0 = groundTopAt(x0 / s, z0 / s), g1 = groundTopAt(x1 / s, z1 / s);
      if ((g0 && g0.part.kind === 'step') || (g1 && g1.part.kind === 'step')) return false;
    }
    return true;
  }

  function polygons() {
    return getBaseTriangles().map((t) => ({
      v: t.v.map(scalePoint),
      c: t.c.slice(),
    }));
  }

  function faces() {
    return getBaseTriangles().map((t) => ({
      v: t.v.map(scalePoint),
      c: t.c.slice(),
      kind: t.kind,
      sourceId: t.sourceId,
      chunk: t.chunk,
      collidable: t.collidable,
      material: t.material,
    }));
  }

  // Renderöijälle tarkoitettu natiivi XYZ-osamuoto. Geometria pysyy
  // lähdekirjastossa deduplikoituna; osat annetaan adapterille vasta
  // katseluversiossa. Pisteet skaalataan ja lähde-ID:t säilyvät.
  function geometryParts({ chunks: requestedChunks = null } = {}) {
    const allowedChunks = Array.isArray(requestedChunks) ? new Set(requestedChunks) : null;
    const selectedParts = allowedChunks ? parts.filter(p => allowedChunks.has(p.chunk)) : parts;
    const planarKinds = new Set(['building', 'fill-block', 'sign', 'flag', 'bar-sign', 'crosswalk', 'stall-roof', 'stall', 'stall-counter', 'bench', 'deck-plank', 'door', 'mansard-roof', 'pediment', 'cornice', 'step', 'statue-plinth', 'medallion']);
    const planarIds = new Set([
      'ground', 'square:apron', 'cathedral:landing', 'square:slab',
      'cathedral:flag:0:cloth', 'cathedral:flag:1:cloth',
      'street:tram-stop:sign', 'square:carousel:roof',
      'square:bar-sign:0:panel', 'square:bar-sign:0:letters', 'square:bar-sign:0:frame',
      'square:bar-sign:1:panel', 'square:bar-sign:1:letters', 'square:bar-sign:1:frame',
    ]);
    return selectedParts.map((p) => ({
      sourceId: p.sourceId,
      libraryModel: SCHEMA,
      name: p.id,
      shape: 'mesh',
      kind: p.kind,
      chunk: p.chunk,
      color: p.color,
      emissive: ['window', 'light-sphere', 'tree-glow', 'crystal', 'light-string', 'stall-counter'].includes(p.kind),
      collidable: p.collidable,
      ...(planarKinds.has(p.kind) || planarIds.has(p.id) ? { uvMode: 'planar' } : {}),
      // Scale 1 shares immutable source arrays instead of duplicating every point.
      points: s === 1 ? p.points : p.points.map(scalePoint),
      edges: [],
      skin: { kind: 'solid', layout: 'faces', faces: p.faces },
      bounds: {
        min: p.bounds.min.map((v) => v * s),
        max: p.bounds.max.map((v) => v * s),
      },
    }));
  }

  function objects() {
    return parts.map((p) => ({
      sourceId: p.sourceId,
      kind: p.kind,
      chunk: p.chunk,
      bounds: {
        min: p.bounds.min.map((v) => v * s),
        max: p.bounds.max.map((v) => v * s),
      },
      collidable: p.collidable,
      color: p.color,
    }));
  }

  function walkableAreas() {
    return WALKABLE_AREAS.map((a) => ({
      id: a.id,
      label: a.label,
      bounds: {
        min: a.bounds.min.map((v) => v * s),
        max: a.bounds.max.map((v) => v * s),
      },
      height: a.height * s,
    }));
  }

  function obstacles() {
    return data.colliders.map((c) => ({
      id: c.id,
      sourceId: PREFIX + c.id,
      kind: c.kind,
      min: c.min.map((v) => v * s),
      max: c.max.map((v) => v * s),
    }));
  }

  function crystals() {
    return data.crystals.map((c) => ({
      id: c.id,
      sourceId: c.sourceId,
      label: c.label,
      color: c.color,
      position: c.position.map((v) => v * s),
      collectRadius: c.collectRadius * s,
    }));
  }

  // --- metatieto (details.mjs, käsin kirjoitettu, ei geometriaa) --------
  // Tekstuuriluettelo: geometrinen kuvaus on dokumentissa
  // astral-world-senatintori01.textures.md; tämä palauttaa luettelon.
  function textures() {
    return SENATINTORI_TEXTURES.map((t) => ({
      ...t,
      targets: { ...t.targets },
      colors: t.colors && typeof t.colors === 'object' && !Array.isArray(t.colors)
        ? { ...t.colors } : t.colors,
    }));
  }

  // Valomääritys renderöijälle: paikat skaalautuvat, värit ja
  // voimakkuudet eivät. Hehkupisteiden paikat tulevat geometriasta
  // johdetusta luettelosta (presetistä laskettu, 2 desimaalia).
  function lights() {
    const scalePos = (p) => p.map((v) => v * s);
    return {
      scene: SENATINTORI_LIGHTS.scene,
      pointLights: SENATINTORI_LIGHTS.pointLights.map((l) => ({
        ...l,
        position: scalePos(l.position),
      })),
      emissive: SENATINTORI_LIGHTS.emissive.map((e) => ({ ...e })),
      glowPoints: {
        lampGlobes: SENATINTORI_LIGHTS.glowPoints.lampGlobes.map(scalePos),
        treeLights: SENATINTORI_LIGHTS.glowPoints.treeLights.map(scalePos),
        stringBulbs: SENATINTORI_LIGHTS.glowPoints.stringBulbs.map((b) => ({
          id: b.id,
          bulbs: b.bulbs.map(scalePos),
        })),
        carouselRim: {
          ...SENATINTORI_LIGHTS.glowPoints.carouselRim,
          center: SENATINTORI_LIGHTS.glowPoints.carouselRim.center.map((v) => v * s),
        },
      },
      groundBrightening: SENATINTORI_LIGHTS.groundBrightening,
    };
  }

  // Nimetyt rakennusryhmät: osat yhtenä siirrettävänä kokonaisuutena.
  // Rajaus lasketaan osien todellisista rajauksista (skaalattuna).
  function groups() {
    return SENATINTORI_GROUPS.map((g) => {
      const groupParts = g.partIds.map((id) => partById.get(id)).filter(Boolean);
      let min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
      for (const p of groupParts) {
        for (let k = 0; k < 3; k++) {
          if (p.bounds.min[k] < min[k]) min[k] = p.bounds.min[k];
          if (p.bounds.max[k] > max[k]) max[k] = p.bounds.max[k];
        }
      }
      return {
        ...g,
        partIds: g.partIds.slice(),
        partCount: groupParts.length,
        bounds: {
          min: min.map((v) => v * s),
          max: max.map((v) => v * s),
        },
      };
    });
  }

  // LOD-latausohje adapterille (ei latauslogiikkaa tässä moduulissa):
  // etäisyysrajat + yksityiskohtalajit + lohkojen elävät rajat.
  function loading() {
    return {
      implementation: SENATINTORI_CHUNK_LOADING.implementation,
      nearDistance: SENATINTORI_CHUNK_LOADING.nearDistance,
      farDistance: SENATINTORI_CHUNK_LOADING.farDistance,
      alwaysChunk: SENATINTORI_CHUNK_LOADING.alwaysChunk,
      detailKinds: SENATINTORI_CHUNK_LOADING.detailKinds.slice(),
      rules: SENATINTORI_CHUNK_LOADING.rules.slice(),
      chunks: chunks(),
    };
  }

  function chunks() {
    const alwaysCount = parts.filter((p) => p.chunk === 'always').length;
    const out = data.chunks.map((c) => ({
      id: c.id,
      label: c.label,
      bounds: {
        min: c.bounds.min.map((v) => v * s),
        max: c.bounds.max.map((v) => v * s),
      },
      partCount: c.partCount,
    }));
    out.push({
      id: 'always',
      label: 'Aina ladattu',
      bounds: {
        min: boundsBase.min.map((v) => v * s),
        max: boundsBase.max.map((v) => v * s),
      },
      partCount: alwaysCount,
    });
    return out;
  }

  function describe() {
    return {
      schema: SCHEMA,
      source: { ...data.source, variant: o.variant },
      variant: o.variant,
      scale: o.scale,
      counts: {
        parts: parts.length,
        triangles: triangleCount,
        faces: triangleCount,
        colliders: data.colliders.length,
        crystals: data.crystals.length,
        chunks: data.chunks.length + 1,
        geometries: data.counts.geometries,
      },
      bounds: {
        min: boundsBase.min.map((v) => v * s),
        max: boundsBase.max.map((v) => v * s),
      },
      crystals: crystals().map((c) => ({ id: c.id, position: c.position })),
    };
  }

  return Object.freeze({
    schema: SCHEMA,
    variant: o.variant,
    scale: o.scale,
    options: Object.freeze({ ...o }),
    describe,
    polygons,
    faces,
    surfaceAt,
    heightAt,
    normalAt,
    classify,
    zoneAt,
    obstacleAt,
    stepBlocked,
    objects,
    geometryParts,
    walkableAreas,
    obstacles,
    crystals,
    chunks,
    textures,
    lights,
    groups,
    loading,
  });
}

export const ASTRAL_WORLD_SENATINTORI_SCHEMA = SCHEMA;
export const SENATINTORI_SOURCE = SENATINTORI_DATA.source;
