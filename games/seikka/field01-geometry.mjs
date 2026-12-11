/**
 * Seikka Field 01 — native Liitutaulu XYZ geometry.
 *
 * Geometry is authored as editable four-point solid faces. The Liitutaulu
 * editor's existing Astral3MFEditorD12.addParts() API owns insertion,
 * undo/redo, persistence and the existing WebGL renderer.
 */
import { SEIKKA_FIELD01 } from "./field01.mjs";

const installedEditors = new WeakMap();
const finitePoint = point => Array.isArray(point) && point.length === 3 && point.every(Number.isFinite);

function part(name, points, color, index) {
  if (points.length !== 4 || !points.every(finitePoint)) {
    throw new TypeError("Seikka geometry faces must contain four finite XYZ points");
  }
  return {
    name,
    actorName: "Seikka · " + name,
    sourceId: "seikka.field01.xyz." + index,
    color,
    shape: "line",
    width: 0.003,
    points: points.map(point => point.slice()),
    edges: [[0, 1], [1, 2], [2, 3], [3, 0]],
    skin: { kind: "solid", layout: "faces", faces: [[0, 1, 2, 3]] }
  };
}

function addQuad(parts, name, points, color) {
  parts.push(part(name, points, color, parts.length));
}

function addBox(parts, name, center, size, colors) {
  const [x, y, z] = center;
  const [sx, sy, sz] = size;
  const x0 = x - sx / 2, x1 = x + sx / 2;
  const y0 = y, y1 = y + sy;
  const z0 = z - sz / 2, z1 = z + sz / 2;
  const [top, side = top, end = side, bottom = side] = colors;
  addQuad(parts, name + " · yläpinta", [[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]], top);
  addQuad(parts, name + " · alapinta", [[x0,y0,z1],[x1,y0,z1],[x1,y0,z0],[x0,y0,z0]], bottom);
  addQuad(parts, name + " · etu", [[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]], end);
  addQuad(parts, name + " · taka", [[x1,y0,z1],[x0,y0,z1],[x0,y1,z1],[x1,y1,z1]], end);
  addQuad(parts, name + " · vasen", [[x0,y0,z1],[x0,y0,z0],[x0,y1,z0],[x0,y1,z1]], side);
  addQuad(parts, name + " · oikea", [[x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0]], side);
}

function addOrientedBox(parts, name, a, b, width, bottom, height, colors) {
  const dx = b[0] - a[0], dz = b[2] - a[2];
  const length = Math.hypot(dx, dz);
  if (length < 0.05) return;
  const nx = -dz / length * width / 2, nz = dx / length * width / 2;
  const [bottomA, bottomB] = Array.isArray(bottom) ? bottom : [bottom, bottom];
  const topA = bottomA + height, topB = bottomB + height;
  const p = [
    [a[0]+nx,bottomA,a[2]+nz], [a[0]-nx,bottomA,a[2]-nz],
    [b[0]-nx,bottomB,b[2]-nz], [b[0]+nx,bottomB,b[2]+nz],
    [a[0]+nx,topA,a[2]+nz], [a[0]-nx,topA,a[2]-nz],
    [b[0]-nx,topB,b[2]-nz], [b[0]+nx,topB,b[2]+nz]
  ];
  const [top, side = top, end = side, underside = side] = colors;
  addQuad(parts, name + " · kansi", [p[4],p[5],p[6],p[7]], top);
  addQuad(parts, name + " · alapinta", [p[3],p[2],p[1],p[0]], underside);
  addQuad(parts, name + " · vasen sivu", [p[0],p[3],p[7],p[4]], side);
  addQuad(parts, name + " · oikea sivu", [p[2],p[1],p[5],p[6]], side);
  addQuad(parts, name + " · alku", [p[1],p[0],p[4],p[5]], end);
  addQuad(parts, name + " · loppu", [p[3],p[2],p[6],p[7]], end);
}

function addPillar(parts, name, x, y, z, width, height, colors) {
  addBox(parts, name, [x, y, z], [width, height, width], colors);
}

function addGate(parts, name, x, y, z, colorSet, width = 3.2, height = 3.3) {
  const post = 0.42;
  addPillar(parts, name + " · vasen pylväs", x-width/2+post/2, y, z, post, height, colorSet);
  addPillar(parts, name + " · oikea pylväs", x+width/2-post/2, y, z, post, height, colorSet);
  addBox(parts, name + " · yläpalkki", [x, y+height-post, z], [width, post, 0.62], colorSet);
  addBox(parts, name + " · kynnys", [x, y, z], [width, 0.18, 0.72], colorSet);
}

const THEMES = Object.freeze({
  sky: {
    floor: "#c9d8df", side: "#8299a8", wall: "#e5e9e2", wallSide: "#a9bac0",
    trim: "#d8b85b", accent: "#8ad7e7", water: "#4b9fc0", dark: "#5c7889"
  },
  hell: {
    floor: "#48434a", side: "#292a32", wall: "#51434a", wallSide: "#302b34",
    trim: "#d36a36", accent: "#f39a45", water: "#e75b2e", dark: "#171923"
  }
});

function buildHub(terrainSample) {
  const parts = [];
  const sample = typeof terrainSample === "function" ? terrainSample : () => -0.57;
  const gates = [
    { id: "Taivaan portti", x: -3.35, color: ["#e8d68e","#9b8051","#f5e7b5"] },
    { id: "Helvetin portti", x: 3.35, color: ["#b75d3e","#57313a","#e28a4f"] }
  ];
  for (const gate of gates) {
    const sampled = sample(gate.x, 0.35);
    const y = Number.isFinite(sampled) ? sampled + 0.04 : -0.53;
    addGate(parts, gate.id, gate.x, y, 0.35, gate.color, 2.7, 2.9);
    addBox(parts, gate.id + " · nimikivi", [gate.x, y+2.55, -0.12], [1.25, 0.48, 0.22], gate.color);
    addOrientedBox(parts, gate.id + " · lähestymissilta",
      [gate.x, y-0.02, 3.4], [gate.x, y-0.02, 1.35], 1.45, y-0.18, 0.18,
      [gate.color[0], gate.color[1], gate.color[2]]);
  }
  return parts;
}

function buildRealm(realm, theme) {
  const parts = [];
  const nodes = new Map(realm.nodes.map(node => [node.id, node]));
  const floor = [theme.floor, theme.side, theme.side, theme.dark];
  const corridor = [theme.floor, theme.side, theme.side, theme.dark];
  const wall = [theme.wall, theme.wallSide, theme.wallSide, theme.dark];

  for (const node of realm.nodes) {
    const [x, y, z] = node.xyz;
    const size = node.kind === "central-hub" ? 5.2 : node.kind === "entry" || node.kind === "exit" ? 4.2 : 3.5;
    addBox(parts, realm.name + " · " + node.id + " · tasanne",
      [x, y-0.48, z], [size, 0.48, size], floor);

    if (node.kind === "entry" || node.kind === "exit") {
      addGate(parts, realm.name + " · " + node.id + " · portti",
        x, y, z-1.25, [theme.trim, theme.dark, theme.accent], 2.7, 3.0);
    } else if (node.kind === "central-hub") {
      addPillar(parts, realm.name + " · keskuspylväs", x, y, z, 0.9, 3.1,
        [theme.trim, theme.dark, theme.accent]);
      addBox(parts, realm.name + " · keskuksen kehys", [x, y+3.1, z],
        [2.4, 0.24, 2.4], [theme.accent, theme.trim, theme.trim]);
    } else if (/water|fountain/i.test(node.kind)) {
      addBox(parts, realm.name + " · vesiallas " + node.id,
        [x, y-0.12, z], [2.5, 0.12, 2.5],
        [theme.water, theme.side, theme.accent]);
      addPillar(parts, realm.name + " · suihkulähde " + node.id,
        x, y, z, 0.38, 1.35, [theme.accent, theme.trim, theme.trim]);
    } else if (/garden/i.test(node.kind)) {
      addPillar(parts, realm.name + " · puutarhan maamerkki " + node.id,
        x, y, z, 0.5, 1.25, [theme.trim, theme.side, theme.accent]);
    } else if (/secret/i.test(node.kind)) {
      addPillar(parts, realm.name + " · salainen maamerkki " + node.id,
        x, y, z, 0.75, 2.0, [theme.accent, theme.dark, theme.trim]);
    } else if (/bridge/i.test(node.kind)) {
      addBox(parts, realm.name + " · sillan kaide " + node.id,
        [x, y+0.12, z], [3.0, 0.48, 0.18], wall);
    } else if (/landmark|sanctuary|crags|terrace/i.test(node.kind)) {
      addPillar(parts, realm.name + " · maamerkki " + node.id,
        x, y, z, 0.9, node.kind === "landmark" ? 3.8 : 2.1,
        [theme.trim, theme.dark, theme.accent]);
    }
  }

  for (const edge of realm.edges) {
    const from = nodes.get(edge.from), to = nodes.get(edge.to);
    if (!from || !to) continue;
    const [ax, ay, az] = from.xyz, [bx, by, bz] = to.xyz;
    const start = [ax, ay-0.08, az], end = [bx, by-0.08, bz];
    const midY = (ay + by) / 2 - 0.08;
    addOrientedBox(parts, realm.name + " · reitti " + edge.from + "–" + edge.to,
      start, end, 2.45, [ay-0.24, by-0.24], 0.24, corridor);

    const dx = bx-ax, dz = bz-az, length = Math.hypot(dx,dz);
    if (length > 5.2) {
      const ux = dx/length, uz = dz/length;
      const left = [-uz, ux], trim = 1.9;
      const a = [ax+ux*trim, midY, az+uz*trim];
      const b = [bx-ux*trim, midY, bz-uz*trim];
      for (const sign of [-1,1]) {
        const shift = sign*1.1;
        const p = [a[0]+left[0]*shift, midY, a[2]+left[1]*shift];
        const q = [b[0]+left[0]*shift, midY, b[2]+left[1]*shift];
        addOrientedBox(parts, realm.name + " · sokkelon seinä " + edge.from + "–" + edge.to,
          p, q, 0.24, [ay-0.08, by-0.08], edge.kind === "optional-branch" ? 1.05 : 1.45, wall);
      }
    }

    if (edge.kind === "optional-branch" && realm.id.endsWith(".hell")) {
      const lava = [theme.water, theme.accent, theme.trim, theme.dark];
      addOrientedBox(parts, "Helvetti · laavareitti " + edge.from + "–" + edge.to,
        [ax, ay-0.095, az], [bx, by-0.095, bz], 0.48, [ay-0.095, by-0.095], 0.03, lava);
    }
  }

  return parts;
}

export function buildSeikkaField01Geometry({ scope = "sky", terrainSample } = {}) {
  let parts;
  if (scope === "hub") {
    parts = buildHub(terrainSample);
  } else if (scope === "preview") {
    // One atomic editor insertion: the shared-world gates and the first playable realm.
    parts = [
      ...buildHub(terrainSample),
      ...buildRealm(SEIKKA_FIELD01.realms.find(item => item.id === "seikka.field01.sky"), THEMES.sky)
    ];
  } else {
    const realm = SEIKKA_FIELD01.realms.find(item => item.id === "seikka.field01." + scope);
    if (!realm || !THEMES[scope]) throw new RangeError("Unknown Seikka Field 01 geometry scope: " + scope);
    parts = buildRealm(realm, THEMES[scope]);
  }
  return parts.map((item, index) => ({
    ...item,
    sourceId: "seikka.field01." + scope + ".xyz." + index
  }));
}

export function installSeikkaField01Geometry(editor, options = {}) {
  if (!editor || typeof editor.addParts !== "function") {
    return { ok: false, reason: "liitutaulu-editor-unavailable", added: 0 };
  }
  const scope = options.scope || "sky";
  let scopes = installedEditors.get(editor);
  if (!scopes) {
    scopes = new Set();
    installedEditors.set(editor, scopes);
  }
  if (scopes.has(scope)) return { ok: true, alreadyInstalled: true, added: 0, scope };

  const parts = buildSeikkaField01Geometry(options);
  if (!parts.length || parts.length > 2048) {
    return { ok: false, reason: "geometry-budget", added: 0, requested: parts.length, scope };
  }
  const existing = typeof editor.count === "function" ? editor.count() : 0;
  if (Number.isFinite(existing) && existing + parts.length > 2048) {
    return { ok: false, reason: "editor-capacity", added: 0, existing, requested: parts.length, limit: 2048, scope };
  }
  const plane = typeof editor.planeId === "function" ? editor.planeId() : undefined;
  const prepared = plane === undefined ? parts : parts.map(item => ({ ...item, plane }));
  if (editor.addParts(prepared) !== true) {
    return { ok: false, reason: "liitutaulu-rejected-geometry", added: 0, requested: parts.length, scope };
  }
  scopes.add(scope);
  return { ok: true, alreadyInstalled: false, added: prepared.length, scope };
}

export function getSeikkaField01GeometryStatus() {
  return Object.freeze({
    source: "Liitutaulu-XYZ",
    renderer: "existing-Astral-WebGL",
    editableFaces: true,
    scopes: Object.freeze(["hub", "sky", "hell", "preview"]),
    duplicateGuard: "current-runtime-only"
  });
}
