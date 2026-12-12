/**
 * Senaatintori Seikan ensimmäiseksi kentäksi, Chase-testiversio.
 *
 * Lähde: Space-malli ~/workspace/ts-spaces/senaatintori-3d/index.html (v6)
 * ja kenttäraportti ~/workspace/senaatintori-seikka-kenttatiedot-2026-12-12.md.
 * Kaikki mitat on koodattu uudelleen Astralin omin XYZ-primitiivein;
 * Three.js-tekstuurit, valoefektit ja satunnaishajonta eivät siirry.
 *
 * KOORDINAATIT: Space z+ = pohjoinen, Astral z+ = etelä, joten
 * Astral z = -Space z ja Astral rotY = -Space rotY (x ja y ennallaan).
 * 1 yksikkö = 1 m. Torin laatta 76 x 62 m, keskipiste Astral (0, 0, 1).
 *
 * KIRKKO: Space-mallin risti on 48,10 m, mutta kentän sovittu korkeus on
 * n. 54 m torin pinnasta (oikea kirkko 74-77 m). Kirkon terassin
 * yläpuoliset osat on siksi skaalattu pystysuunnassa kertoimella
 * KY = (54 - 7,25) / (48,10 - 7,25) = 1,1444; portaat ja terassi (y<=7,25)
 * ovat skaalaamattomia. Kupolin huippu on skaalattuna 47,04 m.
 *
 * LOHKOT: kenttä on jaettu kuuteen lohkoon (plaza, kirkko, ita, lansi,
 * etela, pohjoinen). Jokainen osa kantaa chunk-tunnisteen; maasto,
 * maapohja ja kristallit ovat aina ladattuna ("always"). Näkymärajaus
 * ja LOD-kevennys ovat SenaatintoriChunks.mjs:ssä.
 *
 * YKSINKERTAISTUKSET v1:ssä (dokumentoitu, ei arvattu tarkaksi):
 * - kojujen, puiden ja ihmisten satunnaishajonta on jätetty pois;
 *   kojut ovat perusruudukossa, puut kiinteissä paikoissa, ihmiset puuttuvat.
 * - täytekorttelit (43 kpl), nosturi, kahvilaterassin tuolit, kojujen
 *   valonauhat ja kiskokaarteet puuttuvat.
 * - kupolit ovat puolipalloja (Space-mallin skaalaY 1,14 on pyöristetty pois).
 * - kristallien kokoa ei ole määritelty koodissa; oktaedri r 0,8 / korkeus 2,8.
 */
const LIBRARY = "astral-senatintori-xyz-v1";
const PLAZA_WIDTH = 76;
const PLAZA_DEPTH = 62;
const PLAZA_CENTER = [0, 0, 1];
const GRID_X = 77;
const GRID_Z = 63;
const GRID_X0 = -38;
const GRID_Z0 = -30;
// Kirkon pystyskaala terassin (y=7,25) yläpuolella: risti 48,10 m -> 54 m.
const TERRACE_Y = 7.25;
const KY = (54 - TERRACE_Y) / (48.10 - TERRACE_Y);
const CRYSTAL_COLORS = Object.freeze({ blue: "#35c8ff", gold: "#ffd23e", violet: "#b45cff" });

const CHUNKS = Object.freeze([
  Object.freeze({ id: "plaza", label: "Tori", bounds: Object.freeze({ min: [-42, 0, -32], max: [44, 22, 34] }) }),
  Object.freeze({ id: "kirkko", label: "Portaat ja Tuomiokirkko", bounds: Object.freeze({ min: [-45, 0, -88], max: [44, 54, -30] }) }),
  Object.freeze({ id: "ita", label: "Itäpuoli ja Unioninkatu", bounds: Object.freeze({ min: [38, 0, -88], max: [90, 21, 130] }) }),
  Object.freeze({ id: "lansi", label: "Länsipuoli", bounds: Object.freeze({ min: [-90, 0, -88], max: [-38, 21, 130] }) }),
  Object.freeze({ id: "etela", label: "Eteläpuoli ja Aleksanterinkatu", bounds: Object.freeze({ min: [-90, 0, 32], max: [90, 22, 85] }) }),
  Object.freeze({ id: "pohjoinen", label: "Pohjoispuoli", bounds: Object.freeze({ min: [-90, 0, -151], max: [90, 22, -88] }) }),
]);

export const SENAATINTORI_CHUNKS = CHUNKS;

const PALETTES = Object.freeze({
  night: {
    ground: "#4a4540", stone: "#e8e4da", shadow: "#777b83",
    roof: "#7a8a6a", gold: "#c9a227", window: "#f5dca0",
    wood: "#76513b", roofWood: "#9b6847", trim: "#d8b15c",
    tree: "#285b43", darkTree: "#183e31", light: "#ffe6a1",
    lamp: "#ffd88b", pedestal: "#827b72",
    building: "#d8b45c", buildingRoof: "#5a6b52", asphalt: "#3a3a3e",
    steel: "#565b62", tramGreen: "#2e6b4f", tramCream: "#e8ddc0",
    car: "#7a3b2e", foliage: "#2f6b46",
  },
  day: {
    ground: "#8a7f72", stone: "#e8e4da", shadow: "#9a9288",
    roof: "#7a8a6a", gold: "#c9a227", window: "#d9c99c",
    wood: "#76513b", roofWood: "#9b6847", trim: "#d8b15c",
    tree: "#39704f", darkTree: "#24563c", light: "#f5e5bb",
    lamp: "#fff0c8", pedestal: "#827b72",
    building: "#d8b45c", buildingRoof: "#5a6b52", asphalt: "#4a4a4e",
    steel: "#6a7078", tramGreen: "#2e6b4f", tramCream: "#e8ddc0",
    car: "#7a3b2e", foliage: "#3a7a4e",
  },
});

function boundsFromPoints(points) {
  const min = [0, 1, 2].map(k => Math.min(...points.map(p => p[k])));
  const max = [0, 1, 2].map(k => Math.max(...points.map(p => p[k])));
  return { min, max };
}

function rotatePointY([x, y, z], [cx, cz], angle) {
  const dx = x - cx, dz = z - cz;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  return [cx + dx * cos + dz * sin, y, cz - dx * sin + dz * cos];
}

/** Kirkon korkeus terassin yläpuolella, skaalattuna ristin 54 metriin. */
function cy(y) {
  return y <= TERRACE_Y ? y : TERRACE_Y + (y - TERRACE_Y) * KY;
}
function cySpan(y0, y1) {
  const a = cy(y0), b = cy(y1);
  return [(a + b) / 2, b - a];
}

/** Lohko pisteen sijainnin mukaan; rakennuskohtaiset lohkot ohittavat tämän. */
export function chunkForPoint(x, z) {
  if (z < -88) return "pohjoinen";
  if (z < -30 && x >= -45 && x <= 44) return "kirkko";
  if (z > 32) return "etela";
  if (x > 38) return "ita";
  if (x < -38) return "lansi";
  return "plaza";
}

function createBuilder() {
  const parts = [];
  const objects = [];
  const colliders = [];

  function addPart(id, label, kind, points, faces, edges, color, opts = {}) {
    const { collidable = true, chunk = "plaza", emissive = false } = opts;
    if (parts.some(p => p.sourceId === `senatintori:${id}`)) {
      throw new Error(`Duplicate Senaatintori part id: ${id}`);
    }
    const bounds = boundsFromPoints(points);
    const center = bounds.min.map((v, i) => (v + bounds.max[i]) / 2);
    const part = {
      sourceId: `senatintori:${id}`,
      libraryModel: LIBRARY,
      name: label,
      kind,
      shape: "polyline",
      color,
      emissive: emissive || kind === "window" || kind === "light-sphere" || kind === "tree-glow" || kind === "crystal",
      width: 0.003,
      points,
      edges,
      skin: { kind: "solid", layout: "faces", faces },
      chunk,
    };
    parts.push(part);
    const object = {
      id,
      label,
      kind,
      position: center,
      bounds,
      color,
      collidable,
      chunkId: chunk,
      sourceId: part.sourceId,
    };
    objects.push(object);
    if (collidable) colliders.push({ id, min: bounds.min.slice(), max: bounds.max.slice(), kind });
    return part;
  }

  function box(id, label, kind, center, size, color, opts = {}) {
    const { rotY = 0 } = opts;
    const [x, y, z] = center, [sx, sy, sz] = size;
    const x0 = x - sx / 2, x1 = x + sx / 2;
    const y0 = y - sy / 2, y1 = y + sy / 2;
    const z0 = z - sz / 2, z1 = z + sz / 2;
    let points = [
      [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1],
      [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1],
    ];
    if (rotY) points = points.map(p => rotatePointY(p, [x, z], rotY));
    const faces = [
      [0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1],
      [3, 2, 6, 7], [0, 3, 7, 4], [1, 5, 6, 2],
    ];
    const edges = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
    return addPart(id, label, kind, points, faces, edges, color, opts);
  }

  function cylinder(id, label, kind, center, radius, height, color, segments = 16, opts = {}) {
    const { phase = 0 } = opts;
    const [x, y, z] = center, bottom = y - height / 2, top = y + height / 2;
    const points = [];
    for (let i = 0; i < segments; i++) {
      const a = 2 * Math.PI * i / segments + phase;
      points.push([x + radius * Math.cos(a), bottom, z + radius * Math.sin(a)]);
    }
    for (let i = 0; i < segments; i++) {
      const a = 2 * Math.PI * i / segments + phase;
      points.push([x + radius * Math.cos(a), top, z + radius * Math.sin(a)]);
    }
    const bottomCenter = points.length; points.push([x, bottom, z]);
    const topCenter = points.length; points.push([x, top, z]);
    const faces = [[bottomCenter, ...Array.from({ length: segments }, (_, i) => i)]];
    faces.push([topCenter, ...Array.from({ length: segments }, (_, i) => segments + (segments - 1 - i))]);
    const edges = [];
    for (let i = 0; i < segments; i++) {
      const n = (i + 1) % segments;
      faces.push([i, segments + i, segments + n, n]);
      edges.push([i, n], [segments + i, segments + n], [i, segments + i]);
    }
    return addPart(id, label, kind, points, faces, edges, color, opts);
  }

  function cone(id, label, kind, center, radius, height, color, segments = 20, opts = {}) {
    const [x, y, z] = center, base = y - height / 2, top = y + height / 2;
    const points = [];
    for (let i = 0; i < segments; i++) {
      const a = 2 * Math.PI * i / segments;
      points.push([x + radius * Math.cos(a), base, z + radius * Math.sin(a)]);
    }
    const apex = points.length; points.push([x, top, z]);
    const bottomCenter = points.length; points.push([x, base, z]);
    const faces = [[bottomCenter, ...Array.from({ length: segments }, (_, i) => i)]];
    const edges = [];
    for (let i = 0; i < segments; i++) {
      const n = (i + 1) % segments;
      faces.push([i, apex, n]);
      edges.push([i, n], [i, apex]);
    }
    return addPart(id, label, kind, points, faces, edges, color, opts);
  }

  function dome(id, label, center, radius, color, segments = 20, levels = 6, opts = {}) {
    const [x, y, z] = center, points = [], rings = [];
    for (let j = 0; j < levels; j++) {
      const theta = (Math.PI / 2) * j / levels;
      const r = radius * Math.cos(theta), h = radius * Math.sin(theta);
      const ring = [];
      for (let i = 0; i < segments; i++) {
        const a = 2 * Math.PI * i / segments;
        ring.push(points.length);
        points.push([x + r * Math.cos(a), y + h, z + r * Math.sin(a)]);
      }
      rings.push(ring);
    }
    const apex = points.length; points.push([x, y + radius, z]);
    const faces = [];
    for (let j = 0; j < rings.length - 1; j++) {
      for (let i = 0; i < segments; i++) {
        const n = (i + 1) % segments;
        faces.push([rings[j][i], rings[j + 1][i], rings[j + 1][n], rings[j][n]]);
      }
    }
    const last = rings[rings.length - 1];
    for (let i = 0; i < segments; i++) faces.push([last[i], apex, last[(i + 1) % segments]]);
    const edges = [];
    for (const ring of rings) for (let i = 0; i < segments; i++) edges.push([ring[i], ring[(i + 1) % segments]]);
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < segments; i++) edges.push([rings[j][i], rings[j + 1][i]]);
    for (let i = 0; i < segments; i++) edges.push([last[i], apex]);
    return addPart(id, label, "dome", points, faces, edges, color, opts);
  }

  function sphere(id, label, kind, center, radius, color, segments = 10, levels = 6, opts = {}) {
    const [x, y, z] = center, points = [[x, y + radius, z]], rings = [];
    for (let j = 1; j < levels; j++) {
      const theta = Math.PI * j / levels, r = radius * Math.sin(theta), h = radius * Math.cos(theta);
      const ring = [];
      for (let i = 0; i < segments; i++) {
        const a = 2 * Math.PI * i / segments;
        ring.push(points.length);
        points.push([x + r * Math.cos(a), y + h, z + r * Math.sin(a)]);
      }
      rings.push(ring);
    }
    const bottom = points.length; points.push([x, y - radius, z]);
    const faces = [], edges = [];
    const first = rings[0];
    for (let i = 0; i < segments; i++) {
      const n = (i + 1) % segments;
      faces.push([0, first[n], first[i]]);
      edges.push([0, first[i]]);
    }
    for (let j = 0; j < rings.length - 1; j++) {
      for (let i = 0; i < segments; i++) {
        const n = (i + 1) % segments;
        faces.push([rings[j][i], rings[j + 1][i], rings[j + 1][n], rings[j][n]]);
        edges.push([rings[j][i], rings[j + 1][i]]);
      }
    }
    const last = rings[rings.length - 1];
    for (let i = 0; i < segments; i++) {
      const n = (i + 1) % segments;
      faces.push([last[i], last[n], bottom]);
      edges.push([last[i], bottom], [last[i], last[n]]);
    }
    return addPart(id, label, kind, points, faces, edges, color, opts);
  }

  function trianglePrism(id, label, center, width, height, depth, color, opts = {}) {
    const { rotY = 0 } = opts;
    const [x, y, z] = center, x0 = x - width / 2, x1 = x + width / 2, z0 = z - depth / 2, z1 = z + depth / 2;
    let points = [
      [x0, y - height / 2, z0], [x1, y - height / 2, z0], [x, y + height / 2, z0],
      [x0, y - height / 2, z1], [x1, y - height / 2, z1], [x, y + height / 2, z1],
    ];
    if (rotY) points = points.map(p => rotatePointY(p, [x, z], rotY));
    const faces = [[0, 2, 1], [3, 4, 5], [0, 1, 4, 3], [0, 3, 5, 2], [1, 2, 5, 4]];
    const edges = [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 3], [0, 3], [1, 4], [2, 5]];
    return addPart(id, label, "pediment", points, faces, edges, color, opts);
  }

  function crystal(id, label, center, color) {
    const [x, y, z] = center, r = 0.8, h = 1.4;
    const points = [
      [x, y + h, z], [x, y - h, z],
      [x + r, y, z], [x, y, z + r], [x - r, y, z], [x, y, z - r],
    ];
    const faces = [
      [0, 2, 3], [0, 3, 4], [0, 4, 5], [0, 5, 2],
      [1, 3, 2], [1, 4, 3], [1, 5, 4], [1, 2, 5],
    ];
    const edges = [[0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [1, 3], [1, 4], [1, 5], [2, 3], [3, 4], [4, 5], [5, 2]];
    return addPart(id, label, "crystal", points, faces, edges, color, { collidable: false, chunk: "always", emissive: true });
  }

  return { parts, objects, colliders, box, cylinder, cone, dome, sphere, trianglePrism, crystal };
}

function buildTerrain(b, p) {
  const points = [];
  for (let iz = 0; iz < GRID_Z; iz++) {
    const z = GRID_Z0 + iz;
    for (let ix = 0; ix < GRID_X; ix++) points.push([GRID_X0 + ix, 0, z]);
  }
  const faces = [];
  for (let iz = 0; iz < GRID_Z - 1; iz++) for (let ix = 0; ix < GRID_X - 1; ix++) {
    const a = iz * GRID_X + ix, c = a + 1, d = (iz + 1) * GRID_X + ix, e = d + 1;
    faces.push([a, d, e], [a, e, c]);
  }
  b.parts.push({
    sourceId: "senatintori:terrain",
    libraryModel: LIBRARY,
    name: "Senaatintori · aukio",
    shape: "polyline",
    color: p.ground,
    width: 0.003,
    points,
    edges: [],
    skin: { kind: "solid", layout: "faces", faces },
    chunk: "always",
  });
  const bounds = { min: [GRID_X0, 0, GRID_Z0], max: [GRID_X0 + GRID_X - 1, 0, GRID_Z0 + GRID_Z - 1] };
  b.objects.push({
    id: "terrain", label: "Senaatintori · aukio", kind: "terrain",
    position: [0, 0, 1], bounds, color: p.ground, collidable: true, chunkId: "always", sourceId: "senatintori:terrain",
  });
  b.colliders.push({ id: "terrain", min: bounds.min.slice(), max: bounds.max.slice(), kind: "terrain" });
  // Kaupungin maapohja torin ulkopuolella (Space 330 x 290, keskipiste (0, 0, -6)).
  b.box("ground", "Helsingin keskusta · maapohja", "ground", [0, -0.12, -6], [330, 0.12, 290], p.ground, { chunk: "always" });
  // Torin kivilaatta 76 x 62, yläpinta y=0,06, keskipiste Astral (0, 0, 1).
  b.box("square:slab", "Tori · kivilaatta 76x62", "plaza-slab", [0, 0, 1], [76, 0.12, 62], p.ground, { chunk: "plaza" });
}

function buildCathedral(b, p) {
  const C = "kirkko";
  b.box("cathedral:podium", "Tuomiokirkko · podium", "building", [-16, 3.5, -70.8], [54, 7, 30.4], p.stone, { chunk: C });
  b.box("cathedral:terrace", "Tuomiokirkko · terassilaatta", "building", [-16, 7.0, -70.8], [55, 0.5, 31.4], p.stone, { chunk: C });
  // Terassin reunamuuri, edestä auki portaiden kohdalla (x -39,6...7,6).
  b.box("cathedral:terrace-wall-left", "Tuomiokirkko · terassimuuri vasen", "building", [-41.55, 7.7, -55.1], [3.9, 0.9, 0.6], p.stone, { chunk: C });
  b.box("cathedral:terrace-wall-right", "Tuomiokirkko · terassimuuri oikea", "building", [9.55, 7.7, -55.1], [3.9, 0.9, 0.6], p.stone, { chunk: C });
  b.box("cathedral:terrace-wall-back", "Tuomiokirkko · terassimuuri taka", "building", [-16, 7.7, -86.5], [55, 0.9, 0.6], p.stone, { chunk: C });
  b.box("cathedral:terrace-wall-west", "Tuomiokirkko · terassimuuri länsi", "building", [-43.5, 7.7, -70.8], [0.6, 0.9, 31.4], p.stone, { chunk: C });
  b.box("cathedral:terrace-wall-east", "Tuomiokirkko · terassimuuri itä", "building", [11.5, 7.7, -70.8], [0.6, 0.9, 31.4], p.stone, { chunk: C });
  const [bodyY, bodyH] = cySpan(7.25, 20.75);
  b.box("cathedral:body", "Tuomiokirkko · runko", "building", [-16, bodyY, -72], [36, bodyH, 19], p.stone, { chunk: C });
  const [plinthY, plinthH] = cySpan(7.25, 8.55);
  b.box("cathedral:plinth", "Tuomiokirkko · sokkeli", "building", [-16, plinthY, -72], [37.4, plinthH, 20.4], p.shadow, { chunk: C });
  const [friezeY, friezeH] = cySpan(20.2, 21.58);
  b.box("cathedral:frieze", "Tuomiokirkko · friisi ja räystäs", "building", [-16, friezeY, -72], [37.4, friezeH, 20.4], p.stone, { chunk: C });
  const [roofY, roofH] = cySpan(21.55, 24.65);
  b.trianglePrism("cathedral:roof-x", "Tuomiokirkko · harjakatto x", [-16, roofY, -72], 20.4, roofH, 37.4, p.roof, { chunk: C, rotY: Math.PI / 2 });
  b.trianglePrism("cathedral:roof-z", "Tuomiokirkko · harjakatto z", [-16, roofY, -72], 20.4, roofH, 17, p.roof, { chunk: C });
  const [rearY, rearH] = cySpan(7.25, 19.25);
  b.box("cathedral:rear", "Tuomiokirkko · takaosa", "building", [-16, rearY, -83.4], [16, rearH, 4.2], p.stone, { chunk: C });
  const [rearRoofY, rearRoofH] = cySpan(19.25, 20.5);
  b.trianglePrism("cathedral:rear-roof", "Tuomiokirkko · takaosan katto", [-16, rearRoofY, -83.4], 16, rearRoofH, 4.2, p.roof, { chunk: C });
  // Pääportiikki.
  const [portY, portH] = cySpan(7.25, 8.0);
  b.box("cathedral:portico-platform", "Tuomiokirkko · pääportiikin taso", "building", [-16, portY, -59.9], [24.5, portH, 5.6], p.stone, { chunk: C });
  const [colY, colH] = cySpan(8.0, 18.3);
  for (let i = 0; i < 6; i++) {
    b.cylinder(`cathedral:column:${i}`, `Tuomiokirkko · pylväs ${i + 1}`, "column", [-26 + i * 4, colY, -58.1], 0.55, colH, p.stone, 16, { chunk: C });
  }
  const [entY, entH] = cySpan(19.2, 20.25);
  b.box("cathedral:portico-entablature", "Tuomiokirkko · pääportiikin palkisto", "building", [-16, entY, -59.9], [25.6, entH, 5.6], p.stone, { chunk: C });
  const [pedY, pedH] = cySpan(20.25, 23.55);
  b.trianglePrism("cathedral:pediment", "Tuomiokirkko · frontoni", [-16, pedY, -59.9], 25.6, pedH, 1.2, p.stone, { chunk: C });
  b.box("cathedral:door", "Tuomiokirkko · pääovi", "door", [-16, cy(10.3), -62.44], [2.9, 5.5, 0.2], p.wood, { chunk: C, collidable: false });
  for (const [i, x] of [-30.8, -20.4, -11.6, -1.2].entries()) {
    b.box(`cathedral:window-front:${i}`, `Tuomiokirkko · etuikkuna ${i + 1}`, "window", [x, cy(13.9), -62.44], [1.7, 5.8, 0.12], p.window, { chunk: C, collidable: false });
  }
  // Sivuportiikit.
  for (const [side, x] of [["west", -35.6], ["east", 3.6]]) {
    b.box(`cathedral:side-portico-${side}`, `Tuomiokirkko · sivuportiikin taso ${side}`, "building", [x, portY, -72], [3.6, portH, 13.5], p.stone, { chunk: C });
    for (let i = 0; i < 4; i++) {
      const z = -72 + [-4.5, -1.5, 1.5, 4.5][i];
      const [sColY, sColH] = cySpan(8.0, 17.3);
      b.cylinder(`cathedral:side-column-${side}:${i}`, `Tuomiokirkko · sivupylväs ${side} ${i + 1}`, "column", [x, sColY, z], 0.5, sColH, p.stone, 16, { chunk: C });
    }
    const [sPedY, sPedH] = cySpan(19.22, 21.92);
    b.trianglePrism(`cathedral:side-pediment-${side}`, `Tuomiokirkko · sivupääty ${side}`, [x, sPedY, -72], 13.5, sPedH, 3.6, p.stone, { chunk: C, rotY: Math.PI / 2 });
    b.box(`cathedral:side-door-${side}`, `Tuomiokirkko · sivuovi ${side}`, "door", [side === "west" ? -34.08 : 2.08, cy(9.75), -72], [0.2, 5.0, 2.6], p.wood, { chunk: C, collidable: false });
  }
  for (const [i, x, y, z] of [[0, -29.5, 13.9, -81.56], [1, -2.5, 13.9, -81.56], [2, -20.5, 13.4, -85.56], [3, -11.5, 13.4, -85.56]]) {
    b.box(`cathedral:window-rear:${i}`, `Tuomiokirkko · takaikkuna ${i + 1}`, "window", [x, cy(y), z], [1.7, 5.8, 0.12], p.window, { chunk: C, collidable: false });
  }
  // 4 kulmatornia.
  for (let i = 0; i < 4; i++) {
    const x = i % 2 === 0 ? -30 : -2, z = i < 2 ? -66 : -78;
    const [tY, tH] = cySpan(18, 27);
    b.box(`cathedral:tower:${i}:body`, `Tuomiokirkko · kulmatorni ${i + 1}`, "building", [x, tY, z], [5.6, tH, 5.6], p.stone, { chunk: C });
    const [dY, dH] = cySpan(27.6, 29.6);
    b.cylinder(`cathedral:tower:${i}:drum`, `Tuomiokirkko · kulmatornin rumpu ${i + 1}`, "drum", [x, dY, z], 2.4, dH, p.stone, 16, { chunk: C });
    b.dome(`cathedral:tower:${i}:dome`, `Tuomiokirkko · kulmatornin kupoli ${i + 1}`, [x, cy(29.6), z], 2.8, p.roof, 16, 5, { chunk: C });
    const [lY, lH] = cySpan(32.4, 33.4);
    b.cylinder(`cathedral:tower:${i}:lantern`, `Tuomiokirkko · kulmatornin lyhty ${i + 1}`, "drum", [x, lY, z], 0.5, lH, p.stone, 10, { chunk: C });
    const [crY, crH] = cySpan(33.4, 35.41);
    b.box(`cathedral:tower:${i}:cross`, `Tuomiokirkko · kulmatornin risti ${i + 1}`, "cross", [x, crY, z], [0.15, crH, 0.6], p.gold, { chunk: C, collidable: false });
  }
  // Keskusrumpu, pylväät ja keskikupoli (huippu skaalattuna 47,04 m).
  const [drumBaseY, drumBaseH] = cySpan(22.1, 24.3);
  b.cylinder("cathedral:drum-base", "Tuomiokirkko · keskus­rummun jalusta", "drum", [-16, drumBaseY, -72], 8.7, drumBaseH, p.stone, 8, { chunk: C });
  const [drumY, drumH] = cySpan(24.3, 33.5);
  b.cylinder("cathedral:drum", "Tuomiokirkko · keskus­rumpu", "drum", [-16, drumY, -72], 6.5, drumH, p.stone, 24, { chunk: C });
  for (let i = 0; i < 12; i++) {
    const a = 2 * Math.PI * i / 12;
    const [cY, cH] = cySpan(24.8, 33.2);
    b.cylinder(`cathedral:drum-column:${i}`, `Tuomiokirkko · rummun pylväs ${i + 1}`, "column", [-16 + 6.85 * Math.cos(a), cY, -72 + 6.85 * Math.sin(a)], 0.32, cH, p.stone, 10, { chunk: C });
  }
  for (const [i, y, r] of [[0, 36.2, 6.68], [1, 38.6, 5.7], [2, 40.6, 3.95]]) {
    b.cylinder(`cathedral:dome-ring:${i}`, `Tuomiokirkko · kupolin rengas ${i + 1}`, "drum", [-16, cy(y), -72], r, 0.25, p.roof, 24, { chunk: C, collidable: false });
  }
  b.dome("cathedral:dome", "Tuomiokirkko · pääkupoli", [-16, 47.04 - 6.95, -72], 6.95, p.roof, 24, 7, { chunk: C });
  const [lantY, lantH] = cySpan(41.7, 43.7);
  b.cylinder("cathedral:lantern", "Tuomiokirkko · kupolin lyhty", "drum", [-16, lantY, -72], 1.15, lantH, p.stone, 12, { chunk: C });
  b.dome("cathedral:lantern-dome", "Tuomiokirkko · lyhdyn pikkukupoli", [-16, cy(43.7), -72], 1.28, p.roof, 12, 5, { chunk: C });
  b.sphere("cathedral:cross-ball", "Tuomiokirkko · ristin pallo", "cross", [-16, cy(45.35), -72], 0.43, p.gold, 10, 6, { chunk: C, collidable: false });
  const [crossY, crossH] = cySpan(45.35, 48.10);
  b.box("cathedral:cross", "Tuomiokirkko · kultainen risti", "cross", [-16, crossY, -72], [0.18, crossH, 0.7], p.gold, { chunk: C, collidable: false });
  b.box("cathedral:clock", "Tuomiokirkko · kello", "clock", [-16, cy(31.9), -65.45], [2.1, 2.1, 0.15], p.window, { chunk: C, collidable: false });
  // 12 apostolia katolla (Space-paikat, z käännetty).
  const apostles = [
    [-27.9, 20.25, -58.1], [-16, 20.25, -58.1], [-4.1, 20.25, -58.1],
    [-33.6, 21.58, -62.8], [-24.8, 21.58, -62.8], [-16, 21.58, -62.8], [-7.2, 21.58, -62.8], [1.6, 21.58, -62.8],
    [-27.9, 21.58, -81.2], [-20, 21.58, -81.2], [-12, 21.58, -81.2], [-4.1, 21.58, -81.2],
  ];
  apostles.forEach(([x, y, z], i) => {
    b.box(`cathedral:apostle:${i}`, `Tuomiokirkko · apostoli ${i + 1}`, "apostle", [x, cy(y) + 0.9, z], [0.5, 1.85, 0.5], p.stone, { chunk: C });
  });
  // Terassilamput ja Suomen liput.
  for (const [i, x] of [[0, -30.5], [1, -1.5]]) {
    b.cylinder(`cathedral:terrace-lamp:${i}:post`, `Tuomiokirkko · terassilamppu ${i + 1}`, "lamp-post", [x, TERRACE_Y + 1.8, -56.4], 0.09, 3.6, p.shadow, 10, { chunk: C });
    b.sphere(`cathedral:terrace-lamp:${i}:globe`, `Tuomiokirkko · terassilampun pallo ${i + 1}`, "light-sphere", [x, TERRACE_Y + 3.85, -56.4], 0.3, p.lamp, 10, 6, { chunk: C, collidable: false });
  }
  for (const [i, x] of [[0, -36], [1, 4]]) {
    b.cylinder(`cathedral:flag:${i}:pole`, `Tuomiokirkko · lipputanko ${i + 1}`, "lamp-post", [x, TERRACE_Y + 4.5, -56.4], 0.06, 9, p.shadow, 8, { chunk: C });
    b.box(`cathedral:flag:${i}:cloth`, `Tuomiokirkko · Suomen lippu ${i + 1}`, "flag", [x, TERRACE_Y + 8.05, -56.4], [2.4, 1.5, 0.08], "#e8eef4", { chunk: C, collidable: false });
  }
}

function buildSteps(b, p) {
  const C = "kirkko";
  for (let i = 0; i < 9; i++) {
    const y = (i + 0.5) * 0.55, z = -(33.5 + i * 1.7);
    b.box(`cathedral:step:${i}`, `Tuomiokirkko · porras ${i + 1}`, "step", [-16, y, z], [46, 0.55, 1.85], p.stone, { chunk: C });
  }
  b.box("cathedral:landing", "Tuomiokirkko · porrastasanne", "step", [-16, 2.6, -49.5], [46, 5.2, 5], p.stone, { chunk: C });
  b.box("cathedral:step-upper:0", "Tuomiokirkko · jatkoaskelma 1", "step", [-16, 2.95, -52.9], [46, 5.9, 1.8], p.stone, { chunk: C });
  b.box("cathedral:step-upper:1", "Tuomiokirkko · jatkoaskelma 2", "step", [-16, 3.3, -54.7], [46, 6.6, 1.8], p.stone, { chunk: C });
  for (const x of [-39.6, 7.6]) {
    b.box(`cathedral:cheek:${x < 0 ? "west" : "east"}-low`, `Tuomiokirkko · poskikivi ala ${x < 0 ? "länsi" : "itä"}`, "step", [x, 1.5, -40.5], [0.9, 3.0, 15], p.stone, { chunk: C });
    b.box(`cathedral:cheek:${x < 0 ? "west" : "east"}-high`, `Tuomiokirkko · poskikivi ylä ${x < 0 ? "länsi" : "itä"}`, "step", [x, 1.8, -52.7], [1.5, 3.6, 3.6], p.stone, { chunk: C });
  }
  // Kaiteiden pylväät (kalteva kaide korvattu pylväillä v1:ssä).
  for (const x of [-30, -16, -2]) {
    for (let i = 0; i < 5; i++) {
      const z = -(34.5 + i * 3.2);
      const baseY = 0.55 + ((-z) - 33.5) * (4.4 / 13.6);
      b.cylinder(`cathedral:railing:${x}:${i}`, `Tuomiokirkko · kaidepylväs x=${x} ${i + 1}`, "lamp-post", [x, baseY + 0.5, z], 0.05, 1.0, p.shadow, 8, { chunk: C, collidable: false });
    }
  }
}

function buildStatue(b, p, mode) {
  if (mode === "none") return;
  const C = "plaza", cx = 3, cz = 5;
  b.cylinder("square:statue-base:0", "Aleksanteri II · jalusta ala", "statue-plinth", [cx, 0.25, cz], 4.8, 0.5, p.pedestal, 24, { chunk: C });
  b.cylinder("square:statue-base:1", "Aleksanteri II · jalusta ylä", "statue-plinth", [cx, 0.75, cz], 3.65, 0.55, p.pedestal, 24, { chunk: C });
  b.cylinder("square:statue-column", "Aleksanteri II · pylväs", "statue-plinth", [cx, 3.3, cz], 1.95, 4.6, p.pedestal, 4, { chunk: C, phase: Math.PI / 4 });
  b.box("square:statue-cap", "Aleksanteri II · kansi", "statue-plinth", [cx, 5.85, cz], [2.7, 0.5, 2.7], p.pedestal, { chunk: C });
  if (mode === "full") {
    b.box("square:statue-figure:legs", "Aleksanteri II · hahmo jalat", "statue-figure", [cx, 6.78, cz], [0.8, 1.37, 0.5], p.shadow, { chunk: C });
    b.box("square:statue-figure:torso", "Aleksanteri II · hahmo torso", "statue-figure", [cx, 8.2, cz], [1.1, 1.4, 0.7], p.shadow, { chunk: C });
    b.sphere("square:statue-figure:head", "Aleksanteri II · hahmo pää", "statue-figure", [cx, 9.25, cz], 0.32, p.stone, 10, 6, { chunk: C });
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + i * Math.PI / 2;
      const x = cx + 2.55 * Math.cos(a), z = cz + 2.55 * Math.sin(a);
      b.cylinder(`square:statue-allegory:${i}`, `Aleksanteri II · allegoria ${i + 1}`, "statue-figure", [x, 1.96, z], 0.35, 1.9, p.stone, 10, { chunk: C });
      b.sphere(`square:statue-allegory:${i}:head`, `Aleksanteri II · allegorian pää ${i + 1}`, "statue-figure", [x, 2.85, z], 0.18, p.stone, 8, 5, { chunk: C, collidable: false });
    }
  }
}

function buildChristmasTree(b, p, lightMode) {
  const C = "plaza", x = -17, z = -3;
  b.cylinder("market:tree:trunk", "Joulukuusi · runko", "tree-trunk", [x, 0.8, z], 0.42, 1.6, p.wood, 12, { chunk: C });
  for (let i = 0; i < 9; i++) {
    const r = 4.85 - i * 0.495, y = 5.2 + i * 2.05;
    b.cone(`market:tree:layer:${i}`, `Joulukuusi · oksakerros ${i + 1}`, "tree-layer", [x, y, z], r, 4.4, i === 0 ? p.darkTree : p.tree, 20, { chunk: C });
  }
  b.sphere("market:tree:star", "Joulukuusi · tähti", "tree-glow", [x, 19.7, z], 0.5, p.gold, 10, 6, { chunk: C, collidable: false });
  if (lightMode === "spheres") {
    for (let i = 0; i < 20; i++) {
      const angle = 2 * Math.PI * i / 20, y = 3.2 + (i % 5) * 1.25, r = 2.6 - (i % 5) * 0.42;
      b.sphere(`market:tree:light:${i}`, `Joulukuusi · valo ${i + 1}`, "light-sphere", [x + r * Math.cos(angle), y, z + r * Math.sin(angle)], 0.12, p.light, 8, 5, { chunk: C, collidable: false });
    }
  } else if (lightMode === "cone") {
    b.cone("market:tree:glow", "Joulukuusi · yhtenäinen valo", "tree-glow", [x, 6.8, z], 2.7, 7.8, p.light, 24, { chunk: C, collidable: false });
  }
}

function buildMarket(b, p) {
  const stalls = [];
  for (let i = 0; i < 6; i++) stalls.push([14 + i * 5.6, -9, 0]);
  for (let i = 0; i < 6; i++) stalls.push([15.4 + i * 5.6, -15.5, 0]);
  for (let i = 0; i < 5; i++) stalls.push([14 + i * 5.6, -22, 0]);
  for (let i = 0; i < 5; i++) stalls.push([16 + i * 5.8, -2.5, -Math.PI]);
  for (let i = 0; i < 5; i++) stalls.push([18.5 + i * 5.8, 4, 0]);
  for (let i = 0; i < 6; i++) stalls.push([-41 + i * 5.7, 13.5, 0]);
  for (let i = 0; i < 4; i++) stalls.push([-38 + i * 5.7, 6.5, -Math.PI]);
  stalls.push([-9.5, -9.5, -0.92 * Math.PI]);
  stalls.push([-24, -12.5, -Math.PI]);
  stalls.forEach(([x, z, rotY], i) => {
    const chunk = chunkForPoint(x, z);
    b.box(`market:stall:${i}:body`, `Joulutori · koju ${i + 1} · runko`, "stall", [x, 1.175, z], [3.1, 2.35, 2.5], p.wood, { chunk, rotY });
    b.box(`market:stall:${i}:roof`, `Joulutori · koju ${i + 1} · katto`, "stall-roof", [x, 2.45, z], [3.6, 0.45, 2.9], p.roofWood, { chunk, rotY });
    const fx = x + 1.25 * Math.sin(rotY), fz = z + 1.25 * Math.cos(rotY);
    b.box(`market:stall:${i}:counter`, `Joulutori · koju ${i + 1} · tiski`, "stall-counter", [fx, 1.0, fz], [2.8, 0.8, 0.28], p.trim, { chunk, rotY });
  });
  return stalls.length;
}

function buildCarousel(b, p) {
  const C = "plaza", x = 15, z = 11;
  b.cylinder("square:carousel:platform", "Karuselli · alusta", "carousel", [x, 0.2, z], 3.5, 0.4, p.trim, 24, { chunk: C });
  b.cylinder("square:carousel:column", "Karuselli · keskipylväs", "carousel", [x, 2.0, z], 0.55, 3.4, p.gold, 12, { chunk: C });
  for (let i = 0; i < 8; i++) {
    const a = 2 * Math.PI * i / 8;
    const px = x + 3.0 * Math.cos(a), pz = z + 3.0 * Math.sin(a);
    b.cylinder(`square:carousel:pole:${i}`, `Karuselli · pylväs ${i + 1}`, "carousel", [px, 1.85, pz], 0.06, 2.9, p.gold, 8, { chunk: C, collidable: false });
    const hx = x + 2.55 * Math.cos(a), hz = z + 2.55 * Math.sin(a);
    b.box(`square:carousel:horse:${i}`, `Karuselli · hevonen ${i + 1}`, "carousel", [hx, i % 2 === 0 ? 1.15 : 1.5, hz], [0.85, 0.5, 0.3], p.roofWood, { chunk: C, rotY: -a, collidable: false });
  }
  b.cylinder("square:carousel:rim", "Karuselli · katon reunalista", "carousel", [x, 3.35, z], 3.55, 0.5, p.trim, 24, { chunk: C });
  b.cone("square:carousel:roof", "Karuselli · katto", "carousel", [x, 4.35, z], 4.1, 1.9, p.roof, 24, { chunk: C });
}

function buildBuilding(b, p, id, label, cx, cz, w, h, d, roofH, rotY, chunk, withPortico = 0) {
  b.box(`${id}:body`, `${label} · runko`, "building", [cx, h / 2, cz], [w, h, d], p.building, { chunk, rotY });
  b.trianglePrism(`${id}:roof`, `${label} · katto`, [cx, h + 0.45 + roofH / 2, cz], w, roofH, d, p.buildingRoof, { chunk, rotY });
  const chimneys = Math.max(2, Math.floor(w / 14));
  for (let i = 0; i < chimneys; i++) {
    const along = -w / 4 + i * (w / 2 / Math.max(1, chimneys - 1));
    const ox = Math.cos(rotY) * along, oz = -Math.sin(rotY) * along;
    b.box(`${id}:chimney:${i}`, `${label} · savupiippu ${i + 1}`, "building", [cx + ox, h + 0.45 + roofH + 0.6, cz + oz], [1.1, 1.8, 1.1], p.shadow, { chunk, collidable: false });
  }
  if (withPortico > 0) {
    // Portiikki julkisivun puolelle (rotY 0 = pohjoinen/-z, -pi/2 = länsi/-x jne.).
    const fx = Math.sin(rotY), fz = Math.cos(rotY);
    const faceX = cx - fx * (d / 2), faceZ = cz - fz * (d / 2);
    b.box(`${id}:portico`, `${label} · portiikki`, "building", [faceX - fx * 1.5, 0.4, faceZ - fz * 1.5], [withPortico, 0.8, 3], p.stone, { chunk, rotY });
    for (let i = 0; i < 4; i++) {
      const along = -withPortico / 2 + 1.5 + i * ((withPortico - 3) / 3);
      const px = faceX - fx * 2.5 + Math.cos(rotY) * along;
      const pz = faceZ - fz * 2.5 - Math.sin(rotY) * along;
      b.cylinder(`${id}:portico-column:${i}`, `${label} · portiikin pylväs ${i + 1}`, "column", [px, 3.4, pz], 0.4, 6, p.stone, 12, { chunk });
    }
  }
}

function buildBuildings(b, p) {
  let count = 0;
  const add = (...args) => { buildBuilding(b, p, ...args); count += 1; };
  add("city:south:west", "Valtioneuvoston linna", -32, 62.9, 32, 17, 15, 3.6, 0, "etela", 15);
  add("city:south:middle", "Etelärivi · keskimmäinen", 0, 62.4, 28, 13.5, 14, 3.0, 0, "etela", 11);
  add("city:south:east", "Etelärivi · itäinen", 32, 59, 28, 13, 14, 3.4, 0, "etela");
  add("city:east:south", "Valtioneuvoston linna · itä", 78.4, 0, 20, 13.5, 13, 3.0, Math.PI / 2, "ita", 12);
  add("city:east:middle", "Itärivi · keskimmäinen", 75, -20.5, 20, 14.5, 13, 3.2, Math.PI / 2, "ita");
  add("city:east:north", "Sederholmin talo", 75, 24, 22, 11, 13, 2.8, Math.PI / 2, "ita");
  add("city:west:south", "Yliopiston päärakennus", -78.4, -0.5, 17, 13.5, 13, 3.0, -Math.PI / 2, "lansi", 12);
  add("city:west:middle", "Kupolirakennus", -75, -17.75, 16.5, 12, 13, 2.4, -Math.PI / 2, "lansi");
  b.cylinder("city:west:middle:dome-drum", "Kupolirakennus · rumpu", "drum", [-75, 15.55, -17.75], 2.95, 1.7, p.stone, 16, { chunk: "lansi" });
  b.dome("city:west:middle:dome", "Kupolirakennus · kupoli", [-75, 16.4, -17.75], 2.95, p.roof, 16, 5, { chunk: "lansi" });
  b.sphere("city:west:middle:dome-ball", "Kupolirakennus · kultapallo", "cross", [-75, 20.5, -17.75], 0.3, p.gold, 8, 5, { chunk: "lansi", collidable: false });
  add("city:west:north", "Yliopistorivi · etelään", -75, 23.5, 23, 13.5, 13, 3.0, -Math.PI / 2, "lansi");
  add("city:north:west", "Pohjoinen keskilohko · länsi", -25, -104, 46, 13, 14, 3.0, -Math.PI, "pohjoinen");
  add("city:north:east", "Pohjoinen keskilohko · itä", 25, -104, 46, 14, 14, 3.0, -Math.PI, "pohjoinen");
  add("city:far-north:west", "Suomen Pankki", -85, -145.4, 32, 15, 10, 3.0, -Math.PI, "pohjoinen", 14);
  add("city:far-north:middle", "Säätytalo", 25, -145.4, 46, 14.5, 10, 3.0, -Math.PI, "pohjoinen", 14);
  add("city:far-north:east", "Ritarihuone", 85, -145.4, 32, 12.5, 10, 3.0, -Math.PI, "pohjoinen", 10);
  // Porttirakennukset portaiden sivuilla.
  for (const [side, x] of [["west", -44.8], ["east", 49.5]]) {
    b.box(`city:gate:${side}:plinth`, `Porttirakennus ${side} · sokkeli`, "building", [x, 0.35, -42], [9, 0.7, 9], p.stone, { chunk: side === "west" ? "kirkko" : "ita" });
    b.box(`city:gate:${side}:body`, `Porttirakennus ${side} · runko`, "building", [x, 3.9, -42], [8.4, 6.4, 8.4], p.building, { chunk: side === "west" ? "kirkko" : "ita" });
    b.cone(`city:gate:${side}:roof`, `Porttirakennus ${side} · pyramidikatto`, "building", [x, 9.3, -42], 6.36, 3.4, p.buildingRoof, 4, { chunk: side === "west" ? "kirkko" : "ita" });
    b.sphere(`city:gate:${side}:ball`, `Porttirakennus ${side} · kultapallo`, "cross", [x, 11.85, -42], 0.3, p.gold, 8, 5, { chunk: side === "west" ? "kirkko" : "ita", collidable: false });
  }
  return count;
}

function buildStreets(b, p) {
  b.box("street:aleksanterinkatu", "Aleksanterinkatu · asfaltti", "street", [0, 0.03, 42], [220, 0.06, 14], p.asphalt, { chunk: "etela", collidable: false });
  b.box("street:aleksanterinkatu:walk-north", "Aleksanterinkatu · pohjoinen jalkakäytävä", "street", [0, 0.025, 33.5], [220, 0.05, 3], p.ground, { chunk: "etela", collidable: false });
  b.box("street:aleksanterinkatu:walk-south", "Aleksanterinkatu · eteläinen jalkakäytävä", "street", [0, 0.025, 50.5], [220, 0.05, 3], p.ground, { chunk: "etela", collidable: false });
  b.box("street:unioninkatu", "Unioninkatu · asfaltti", "street", [58.5, 0.03, 42.5], [14, 0.06, 157], p.asphalt, { chunk: "ita", collidable: false });
  b.box("street:west", "Länsikatu · asfaltti", "street", [-58.5, 0.03, 0], [14, 0.06, 120], p.asphalt, { chunk: "lansi", collidable: false });
  for (const [i, z] of [[0, 40.4], [1, 43.6]]) {
    b.box(`street:tram-track-aleks:${i}`, `Raitiovaunukisko Aleksanterinkatu ${i + 1}`, "tram-track", [0, 0.08, z], [220, 0.04, 0.35], p.steel, { chunk: "etela", collidable: false });
  }
  for (const [i, x] of [[0, 56.9], [1, 60.1]]) {
    b.box(`street:tram-track-union:${i}`, `Raitiovaunukisko Unioninkatu ${i + 1}`, "tram-track", [x, 0.08, 42.5], [0.35, 0.04, 157], p.steel, { chunk: "ita", collidable: false });
  }
  // Raitiovaunu eteläisellä raiteella (Space (-10, -43,6) -> Astral (-10, 43,6)).
  b.box("street:tram:body-low", "Raitiovaunu · runko ala", "tram", [-10, 0.86, 43.6], [13, 1.6, 2.4], p.tramGreen, { chunk: "etela" });
  b.box("street:tram:body-high", "Raitiovaunu · runko ylä", "tram", [-10, 2.45, 43.6], [13, 1.58, 2.4], p.tramCream, { chunk: "etela" });
  b.box("street:tram:roof", "Raitiovaunu · katto", "tram", [-10, 3.25, 43.6], [12, 0.2, 2.2], p.steel, { chunk: "etela", collidable: false });
  b.box("street:tram:pantograph", "Raitiovaunu · virroitin", "tram", [-10, 5.8, 43.6], [1.5, 0.5, 0.3], p.steel, { chunk: "etela", collidable: false });
  // Raitiovaunupysäkki "Senaatintori" (Space (20, -33,6) -> Astral (20, 33,6)).
  b.box("street:tram-stop:canopy", "Raitiovaunupysäkki · katos", "tram-stop", [20, 2.5, 33.6], [6.6, 0.25, 2.3], p.steel, { chunk: "etela" });
  b.cylinder("street:tram-stop:post:0", "Raitiovaunupysäkki · tolppa 1", "tram-stop", [17.2, 1.25, 33.6], 0.08, 2.5, p.steel, 8, { chunk: "etela" });
  b.cylinder("street:tram-stop:post:1", "Raitiovaunupysäkki · tolppa 2", "tram-stop", [22.8, 1.25, 33.6], 0.08, 2.5, p.steel, 8, { chunk: "etela" });
  b.box("street:tram-stop:bench", "Raitiovaunupysäkki · penkki", "tram-stop", [20, 0.55, 33.6], [4.5, 0.45, 0.5], p.wood, { chunk: "etela" });
  b.box("street:tram-stop:sign", "Raitiovaunupysäkki · nimikyltti", "tram-stop", [20, 2.42, 33.6], [3.4, 0.51, 0.1], p.tramGreen, { chunk: "etela", collidable: false });
  // Autot (14) ja pakettiautot (2), yksinkertaiset laatikot.
  const carColors = ["#7a3b2e", "#2e4a6b", "#c8c8c8", "#3a3a3a", "#6b7a2e"];
  const cars = [
    [-42, 47.3], [-33, 47.3], [-20, 47.3], [-11, 47.3], [8, 47.3], [17, 47.3], [28, 47.3], [37, 47.3], [44, 47.3],
    [63.8, 4], [63.8, -8], [63.8, -20], [-63.8, 2], [-63.8, -10],
  ];
  cars.forEach(([x, z], i) => {
    b.box(`street:car:${i}`, `Auto ${i + 1}`, "car", [x, 0.72, z], [4.3, 1.43, 1.82], carColors[i % carColors.length], { chunk: chunkForPoint(x, z) });
  });
  b.box("street:van:0", "Pakettiauto 1", "car", [24, 1.24, -27.5], [6.4, 2.48, 1.95], "#c8c8c8", { chunk: "plaza" });
  b.box("street:van:1", "Pakettiauto 2", "car", [-44, 1.24, -17], [6.4, 2.48, 1.95], "#7a7a7a", { chunk: "lansi" });
}

function buildLamps(b, p) {
  const positions = [];
  for (const x of [-36, -24, -12, 0, 12, 24, 36]) { positions.push([x, -31.5]); positions.push([x, 33.5]); }
  for (const z of [-28, -14, 0, 14, 28]) { positions.push([-40, z]); positions.push([40, z]); }
  positions.forEach(([x, z], i) => {
    const chunk = chunkForPoint(x, z);
    b.cylinder(`square:lamp:${i}:post`, `Lyhty ${i + 1} · pylväs`, "lamp-post", [x, 2.15, z], 0.13, 4.3, p.shadow, 10, { chunk });
    b.sphere(`square:lamp:${i}:globe`, `Lyhty ${i + 1} · valo`, "light-sphere", [x, 4.5, z], 0.32, p.lamp, 10, 6, { chunk, collidable: false });
  });
  return positions.length;
}

function buildBenches(b, p) {
  const benches = [
    [3, 13.5, 0], [3, -3.5, -Math.PI], [-5.5, 5, -Math.PI / 2],
    [11.5, 5, Math.PI / 2], [-28, -30, 0], [7, -30.8, 0],
  ];
  benches.forEach(([x, z, rotY], i) => {
    const chunk = chunkForPoint(x, z);
    b.box(`square:bench:${i}:seat`, `Penkki ${i + 1} · istuin`, "bench", [x, 0.53, z], [1.9, 0.12, 0.5], p.wood, { chunk, rotY });
    const bx = x - 0.25 * Math.sin(rotY), bz = z - 0.25 * Math.cos(rotY);
    b.box(`square:bench:${i}:back`, `Penkki ${i + 1} · selkänoja`, "bench", [bx, 0.8, bz], [1.9, 0.5, 0.1], p.wood, { chunk, rotY });
  });
  return benches.length;
}

function buildTrees(b, p) {
  const positions = [
    [-42, 28], [42, 28], [-42, -26], [42, -26], [-48, -14], [48, 14],
    [-46, -70], [20, -65], [27, -72], [33, -80], [46, -68],
    [-40, -85], [10, -88], [38, -60], [-20, -75], [0, -82],
  ];
  positions.forEach(([x, z], i) => {
    const chunk = chunkForPoint(x, z);
    b.cylinder(`square:tree:${i}:trunk`, `Lehtipuu ${i + 1} · runko`, "tree-trunk", [x, 1.3, z], 0.26, 2.6, p.wood, 10, { chunk });
    b.sphere(`square:tree:${i}:canopy`, `Lehtipuu ${i + 1} · latvus`, "tree-canopy", [x, 4.8, z], 2.2, p.foliage, 10, 6, { chunk, collidable: false });
  });
  return positions.length;
}

function buildCafeTerrace(b, p) {
  const C = "kirkko";
  b.box("square:cafe:deck", "Kahvilaterassi · kansi", "building", [27, 0.55, -39], [34, 0.5, 15], p.wood, { chunk: C });
  b.box("square:cafe:wall", "Kahvilaterassi · reunamuuri", "building", [27, 0.45, -31.8], [34, 0.9, 0.6], p.stone, { chunk: C });
  const tables = [[17, -37], [24.5, -41.5], [31, -36.5], [38, -41], [20.5, -44]];
  tables.forEach(([x, z], i) => {
    b.box(`square:cafe:table:${i}:top`, `Kahvilaterassi · pöytä ${i + 1}`, "stall-counter", [x, 1.55, z], [1.5, 0.08, 1.5], p.trim, { chunk: C });
    b.cylinder(`square:cafe:table:${i}:leg`, `Kahvilaterassi · pöydän jalka ${i + 1}`, "stall-counter", [x, 1.15, z], 0.08, 0.75, p.shadow, 8, { chunk: C, collidable: false });
  });
  b.cylinder("square:cafe:bin", "Kahvilaterassi · roska-astia", "stall-counter", [13.5, 0.5, -35.5], 0.4, 1.05, p.steel, 12, { chunk: C });
  for (const [i, x] of [[0, 11.5], [1, 19], [2, 26.5], [3, 34], [4, 41.5]]) {
    b.box(`square:cafe:pillar:${i}`, `Kahvilaterassi · pilari ${i + 1}`, "building", [x, 1.65, -32.6], [1.05, 1.7, 1.05], p.stone, { chunk: C });
  }
}

function buildStreetSigns(b, p) {
  const signs = [
    [40, 33.8, -Math.PI], [50, -20, Math.PI / 2], [40, 87.5, -Math.PI],
    [-103, -20, Math.PI / 2], [103, -20, -Math.PI / 2], [40, -87, 0], [40, -122.5, 0],
  ];
  signs.forEach(([x, z, rotY], i) => {
    const chunk = chunkForPoint(x, z);
    b.cylinder(`square:sign:${i}:post`, `Katukyltti ${i + 1} · pylväs`, "lamp-post", [x, 1.35, z], 0.06, 2.7, p.steel, 8, { chunk });
    b.box(`square:sign:${i}:plate`, `Katukyltti ${i + 1} · kyltti`, "sign", [x, 2.35, z], [2.3, 0.46, 0.08], p.stone, { chunk, rotY, collidable: false });
  });
  return signs.length;
}

function buildStallLightPoles(b, p) {
  const poles = [
    [11, -12.2], [20, -12.2], [29, -12.2], [38, -12.2], [46, -12.2],
    [15, -5.5], [26, -5.5], [37, -5.5], [46, -5.5],
    [-42, 10], [-32, 10], [-22, 8], [-13, 8],
  ];
  poles.forEach(([x, z], i) => {
    b.cylinder(`market:light-pole:${i}`, `Kojukäytävä · valopylväs ${i + 1}`, "lamp-post", [x, 2.65, z], 0.08, 5.3, p.shadow, 8, { chunk: chunkForPoint(x, z), collidable: false });
  });
  return poles.length;
}

function buildCrystals(b) {
  const crystals = [
    { id: "crystal:blue", label: "Sininen kristalli · patsaan huippu", color: CRYSTAL_COLORS.blue, position: [3, 10.5, 5], collectRadius: 2.5 },
    { id: "crystal:gold", label: "Kultainen kristalli · karusellin katto", color: CRYSTAL_COLORS.gold, position: [15, 6.2, 11], collectRadius: 2.5 },
    { id: "crystal:violet", label: "Violetti kristalli · keskikupoli", color: CRYSTAL_COLORS.violet, position: [-16, 47.9, -72], collectRadius: 2.5 },
  ];
  for (const c of crystals) {
    b.crystal(c.id, c.label, c.position, c.color);
  }
  return crystals.map(c => ({ ...c, sourceId: `senatintori:${c.id}` }));
}

function validateOptions(options) {
  // Oletus on päivänvalo: ChatGPT:n yökuva oli vain grafiikkatesti, demossa
  // käytetään Kitin päivänvaloista 3D-Senaatintoria (Mika 2026-12-12).
  const o = { variant: "day", treeLights: "spheres", statue: "full", camera: "overview", ...options };
  if (!PALETTES[o.variant]) throw new RangeError("Unknown Senaatintori lighting variant.");
  if (!["spheres", "cone", "none"].includes(o.treeLights)) throw new RangeError("Invalid Christmas tree light mode.");
  if (!["full", "pedestal", "none"].includes(o.statue)) throw new RangeError("Invalid statue option.");
  if (!["overview", "follow"].includes(o.camera)) throw new RangeError("Invalid camera option.");
  return o;
}

export function buildSenaatintoriPreset(options = {}) {
  const config = validateOptions(options), p = PALETTES[config.variant], b = createBuilder();
  buildTerrain(b, p);
  buildCathedral(b, p);
  buildSteps(b, p);
  const stallCount = buildMarket(b, p);
  buildChristmasTree(b, p, config.treeLights);
  buildStatue(b, p, config.statue);
  buildCarousel(b, p);
  const buildingCount = buildBuildings(b, p);
  buildStreets(b, p);
  const lampCount = buildLamps(b, p);
  const benchCount = buildBenches(b, p);
  const treeCount = buildTrees(b, p);
  buildCafeTerrace(b, p);
  const signCount = buildStreetSigns(b, p);
  buildStallLightPoles(b, p);
  const crystals = buildCrystals(b);

  const mapFeatures = b.objects.map(o => ({
    id: o.id, label: o.label, kind: o.kind,
    x: o.position[0], z: o.position[2],
    minX: o.bounds.min[0], maxX: o.bounds.max[0],
    minZ: o.bounds.min[2], maxZ: o.bounds.max[2],
    collidable: o.collidable,
    chunkId: o.chunkId,
  }));
  const chunks = CHUNKS.map(c => {
    const partIds = b.parts.filter(part => part.chunk === c.id).map(part => part.sourceId);
    return { ...c, partCount: partIds.length, partIds };
  });
  return Object.freeze({
    schema: "astral.senatintori.xyz.v1",
    libraryModel: LIBRARY,
    units: "Astral XYZ, Y-up; approximate metres",
    coordinateNote: "Astral z = -Space z, Astral rotY = -Space rotY; Space z+ is north, Astral z+ is south.",
    bounds: Object.freeze({ min: [-165, 0, -151], max: [165, 54, 139] }),
    field: Object.freeze({ plazaWidth: PLAZA_WIDTH, plazaDepth: PLAZA_DEPTH, plazaCenter: PLAZA_CENTER.slice() }),
    grid: Object.freeze({ x: GRID_X, z: GRID_Z, step: 1, vertices: GRID_X * GRID_Z }),
    options: Object.freeze(config),
    parts: b.parts,
    mapFeatures,
    colliders: b.colliders,
    chunks,
    crystals: Object.freeze(crystals),
    counts: Object.freeze({
      parts: b.parts.length,
      mapFeatures: mapFeatures.length,
      colliders: b.colliders.length,
      triangles: b.parts.reduce((sum, part) => sum + (part.skin?.faces || []).reduce((n, face) => n + Math.max(0, face.length - 2), 0), 0),
      stairs: 9,
      stalls: stallCount,
      lamps: lampCount,
      benches: benchCount,
      trees: treeCount,
      buildings: buildingCount,
      signs: signCount,
      crystals: crystals.length,
      chunks: chunks.length,
    }),
    mapFromSameGeometry: true,
  });
}
