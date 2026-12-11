// Astral Kit Magician — the magician avatar, built with Astral's own tools.
//
// The magician already exists in Astral. This module does NOT invent a new
// character: it reproduces, in a pure testable form, the exact magician that
// the board builds in the browser, and extends it with the pieces that make
// it Kit (beard, glasses, gold hat, table with chalice / wand / sword /
// pentacle disc, conjured star).
//
// Sources in main (HEAD 8f8fd4bac45a), all verified byte-identical:
// - board-source/board/liitutaulu/attachment-d08a.js — `magician()` (15 parts)
//   and `hat()` (9 parts), built from the local `oval()` / `line()` / `ring()`
//   XYZ constructors. Exported in the browser as
//   `window.AstralAttachmentD08a.magician()` / `.hat()`.
// - board-source/board/liitutaulu/d16v-magician.js — `window.AstralMagicianD16V`
//   (`pose`, `polygons`, `setup`, `show`, `gesture`, `prop`): the magician is
//   created in the browser by `AstralAnimator.magicCreate()`, posed by
//   `pose()` (clips: wave, point, talk, bow, juggle, idle), rendered by
//   `polygons()` (36-point ellipsoid triangulation, face disks/ribbons,
//   five-finger gloves), with palettes royal / noir / festival.
// - board-source/board/liitutaulu/k04o-puppet.js — the puppet (nukke) system:
//   11 joints (torso, pelvis, head, lua, lfa, rua, rfa, lth, lca, rth, rca),
//   pose state, `exportXYZ()` returning {version, strokes, pose}. Every body
//   part below is mapped to one of these joints so the puppet system can
//   pose it; props are mapped to 'prop'.
// - board-source/board/liitutaulu/animator-d05a.js:969 — the hat attaches to
//   the head socket with offset [0,.35,0] (`hatHead`); the rabbit is a
//   separate actor (`rabbitOut`).
//
// What this module is NOT: it does not generate an image, it does not import
// an external model, and it does not touch the board's live state. It returns
// plain Astral XYZ parts ({name, points, edges, shape, color, width,
// sourceId, libraryModel, joint, pivot}) that the board, the puppet system
// and AstralSkin already understand. Rendering to a square PNG happens in
// experiments/astral-avatar-kit01/render-magician-png.mjs, which triangulates
// these parts with the same math d16v-magician.js uses; Liitutaulu itself has
// no headless PNG export (its renderer is browser WebGL; 02cz-3d.js contains
// no toDataURL for the scene).
//
// Horizon verdict (see astral-kit-magician01.md): a personal Meta Horizon
// avatar can only be built in Meta's own avatar editor — Meta accepts no
// imported model or image as a personal avatar. The closest possible is:
// this Astral-built magician rendered as a square image for the Facebook
// profile picture (the Horizon profile picture can sync from Facebook),
// and the Horizon avatar edited in Meta's editor to look magician-like
// (hat, robe, beard) if the editor allows it.

export const LIBRARY_MODEL = 'astral-kit-magician01';
export const SOURCE_BRANCH = 'feature/astral-avatar-kit01';

// The 11 puppet joints (k04o-puppet.js), Finnish / English.
export const PUPPET_JOINTS = [
  ['torso', 'Vartalo', 'Torso'],
  ['pelvis', 'Lantio', 'Pelvis'],
  ['head', 'Pää', 'Head'],
  ['lua', 'Vasen olkavarsi', 'Left upper arm'],
  ['lfa', 'Vasen kyynärvarsi', 'Left forearm'],
  ['rua', 'Oikea olkavarsi', 'Right upper arm'],
  ['rfa', 'Oikea kyynärvarsi', 'Right forearm'],
  ['lth', 'Vasen reisi', 'Left thigh'],
  ['lca', 'Vasen sääri', 'Left calf'],
  ['rth', 'Oikea reisi', 'Right thigh'],
  ['rca', 'Oikea sääri', 'Right calf'],
];
export const PUPPET_JOINT_IDS = PUPPET_JOINTS.map(([id]) => id);

// D16V palettes (d16v-magician.js): royal is Kit's purple + gold.
export const PALETTES = {
  royal: { robe: '#59378b', trim: '#e4bc67', skin: '#f5ceac', glove: '#f6dac2', hair: '#29233e', boot: '#25283c' },
  noir: { robe: '#192d46', trim: '#c5d0e1', skin: '#f5ceac', glove: '#c9cfde', hair: '#252034', boot: '#1b2430' },
  festival: { robe: '#7d345e', trim: '#f8cb8a', skin: '#f5ceac', glove: '#fff1cd', hair: '#4a2936', boot: '#3d2d45' },
};

// D08a magician colours (attachment-d08a.js `magician()`).
export const D08A_COLORS = {
  robe: '#633ca0', light: '#f7d6bc', dark: '#271938', glove: '#ffe5cb',
  boots: '#3e343b', staff: '#f7cf77',
};

// Kit's own colours: gold hat, grey beard, dark glasses, bright star.
export const KIT_COLORS = {
  gold: '#d9a441', beard: '#d8d8d8', glasses: '#2a2a2a', star: '#b45cff',
  table: '#5a3a22', tableDark: '#3d2716', sword: '#c8ccd4', wand: '#6b4226',
};

const finitePoint = (p) => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite);
const copyPoints = (pts) => pts.map((p) => p.slice());

// --- Astral XYZ constructors (same math as attachment-d08a.js) -------------
// `oval`: 3 rings x 12 points = 36 points. Ring k=0 lies in the XY plane at
// z=c[2], k=1 in the XZ plane at y=c[1], k=2 in the YZ plane at x=c[0].
// d16v-magician.js `ellipsoid()` reads exactly this layout (points[0],
// points[3], points[15] are the +X / +Y / +Z axis endpoints).
export function oval(name, c, r, color = '#efdfcf', joint = null, id = null) {
  const pts = [], edges = [], N = 12;
  for (let k = 0; k < 3; k++) {
    const start = pts.length;
    for (let i = 0; i < N; i++) {
      const a = (i * Math.PI * 2) / N, cs = Math.cos(a), sn = Math.sin(a);
      const p = k === 0 ? [c[0] + r[0] * cs, c[1] + r[1] * sn, c[2]]
        : k === 1 ? [c[0] + r[0] * cs, c[1], c[2] + r[2] * sn]
        : [c[0], c[1] + r[1] * cs, c[2] + r[2] * sn];
      pts.push(p);
    }
    for (let i = 0; i < N; i++) edges.push([start + i, start + ((i + 1) % N)]);
  }
  return {
    name, points: pts, edges, shape: 'sphere', color, width: 0.008,
    sourceId: `kit-magician01-${id || name}`, libraryModel: LIBRARY_MODEL,
    joint, pivot: c.slice(),
  };
}

// `line`: a polyline through the given points. `closed` adds the closing
// edge [n-1, 0] (used for rings; D08a's own `line()` leaves rings open).
export function line(name, pts, color = '#f1e7d1', width = 0.012, joint = null, id = null, closed = false) {
  const edges = pts.slice(1).map((_, i) => [i, i + 1]);
  if (closed && pts.length > 2) edges.push([pts.length - 1, 0]);
  return {
    name, points: copyPoints(pts),
    edges,
    shape: 'line', width, color,
    sourceId: `kit-magician01-${id || name}`, libraryModel: LIBRARY_MODEL,
    joint, pivot: pts[0]?.slice() || null,
  };
}

// `ring`: 12 points on a circle in the given plane ('xz' | 'xy' | 'yz').
export function ring(center, radius, axes = 'xz', n = 12) {
  const p = [];
  for (let i = 0; i < n; i++) {
    const t = (i * 2 * Math.PI) / n, c = Math.cos(t) * radius, s = Math.sin(t) * radius;
    p.push(axes === 'xz' ? [center[0] + c, center[1], center[2] + s]
      : axes === 'xy' ? [center[0] + c, center[1] + s, center[2]]
      : [center[0], center[1] + c, center[2] + s]);
  }
  return p;
}

// Custom solid part with explicit faces (same pattern as the dragon's wing
// membrane in dragon-d01.js: explicit points + skin {kind:'solid',
// layout:'faces', faces}).
export function solidPart(name, points, edges, faces, color, joint = null, id = null) {
  return {
    name, points: copyPoints(points), edges,
    shape: 'polyline', color, width: 0.003,
    skin: { kind: 'solid', layout: 'faces', faces },
    sourceId: `kit-magician01-${id || name}`, libraryModel: LIBRARY_MODEL,
    joint, pivot: points[0]?.slice() || null,
  };
}

// Axis-aligned box as 8 corners + 12 triangles (6 quad faces).
export function boxPart(name, min, max, color, joint = null, id = null) {
  const [x0, y0, z0] = min, [x1, y1, z1] = max;
  const P = [
    [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0],
    [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1],
  ];
  const quads = [[0, 1, 2, 3], [4, 6, 7, 5], [0, 4, 5, 1], [2, 6, 7, 3], [0, 3, 7, 4], [1, 5, 6, 2]];
  const faces = quads.flatMap(([a, b, c, d]) => [[a, b, c], [a, c, d]]);
  const edges = [];
  for (const [a, b, c, d] of quads) for (const [u, v] of [[a, b], [b, c], [c, d], [d, a]]) {
    if (!edges.some(([p, q]) => (p === u && q === v) || (p === v && q === u))) edges.push([u, v]);
  }
  return solidPart(name, P, edges, faces, color, joint, id);
}

// Flat disc (fan) in the XZ plane at height y, radius r.
export function discPart(name, center, r, y, color, joint = null, id = null, n = 16) {
  const pts = [center.slice()];
  for (let i = 0; i < n; i++) {
    const t = (i * 2 * Math.PI) / n;
    pts.push([center[0] + r * Math.cos(t), y, center[2] + r * Math.sin(t)]);
  }
  const faces = [];
  for (let i = 0; i < n; i++) faces.push([0, 1 + i, 1 + ((i + 1) % n)]);
  const edges = [];
  for (let i = 0; i < n; i++) edges.push([1 + i, 1 + ((i + 1) % n)]);
  return solidPart(name, pts, edges, faces, color, joint, id);
}

// Truncated cone (solid) between a base ring and a top ring — used for the
// gold hat's crown so the hat reads as solid gold, not just wireframe rings.
export function conePart(name, baseCenter, baseR, topCenter, topR, color, joint = null, id = null, n = 12) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const t = (i * 2 * Math.PI) / n;
    pts.push([baseCenter[0] + baseR * Math.cos(t), baseCenter[1], baseCenter[2] + baseR * Math.sin(t)]);
  }
  for (let i = 0; i < n; i++) {
    const t = (i * 2 * Math.PI) / n;
    pts.push([topCenter[0] + topR * Math.cos(t), topCenter[1], topCenter[2] + topR * Math.sin(t)]);
  }
  const topCenterIdx = pts.length;
  pts.push(topCenter.slice());
  const faces = [];
  const edges = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    faces.push([i, j, n + j], [i, n + j, n + i]); // side quad (2 triangles)
    faces.push([topCenterIdx, n + j, n + i]); // top cap
    edges.push([i, j], [n + i, n + j], [i, n + i]);
  }
  return solidPart(name, pts, edges, faces, color, joint, id);
}

// Five-point star, vertical, facing +Z (toward the viewer).
export function starPart(name, center, outer, inner, color, joint = null, id = null) {
  const pts = [center.slice()];
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outer : inner;
    pts.push([center[0] + r * Math.cos(a), center[1] + r * Math.sin(a), center[2]]);
  }
  const faces = [];
  for (let i = 0; i < 10; i++) faces.push([0, 1 + i, 1 + ((i + 1) % 10)]);
  const edges = [];
  for (let i = 0; i < 10; i++) edges.push([1 + i, 1 + ((i + 1) % 10)]);
  return solidPart(name, pts, edges, faces, color, joint, id);
}

// --- The D08a magician, reproduced exactly -------------------------------
// attachment-d08a.js `magician()`: 15 parts, magician ~1.7 world units tall,
// head facing +Z. Colours and coordinates are copied from that function.
export function d08aMagicianParts() {
  const robe = D08A_COLORS.robe, light = D08A_COLORS.light, dark = D08A_COLORS.dark;
  const glove = D08A_COLORS.glove, boots = D08A_COLORS.boots;
  return [
    oval('Taikurin vartalo', [0, 0.83, 0], [0.30, 0.48, 0.21], robe, 'torso', 'body'),
    oval('Taikurin pää', [0, 1.49, 0], [0.19, 0.22, 0.17], light, 'head', 'head'),
    oval('Taikurin nenä', [0, 1.47, 0.17], [0.045, 0.06, 0.045], light, 'head', 'nose'),
    oval('Taikurin kaulus', [0, 1.27, 0], [0.27, 0.07, 0.20], dark, 'torso', 'collar'),
    line('Oikea olkavarsi', [[0.27, 1.18, 0], [0.45, 0.98, 0]], robe, 0.012, 'rua', 'upper-arm-r'),
    line('Oikea kyynärvarsi', [[0.45, 0.98, 0], [0.66, 0.91, 0.10]], robe, 0.012, 'rfa', 'forearm-r'),
    oval('Oikea kämmen', [0.66, 0.91, 0.10], [0.09, 0.10, 0.08], glove, 'rfa', 'palm-r'),
    line('Vasen olkavarsi', [[-0.27, 1.18, 0], [-0.45, 0.98, 0]], robe, 0.012, 'lua', 'upper-arm-l'),
    line('Vasen kyynärvarsi', [[-0.45, 0.98, 0], [-0.65, 0.91, 0.10]], robe, 0.012, 'lfa', 'forearm-l'),
    oval('Vasen kämmen', [-0.65, 0.91, 0.10], [0.09, 0.10, 0.08], glove, 'lfa', 'palm-l'),
    line('Oikea jalka', [[0.16, 0.48, 0], [0.17, 0.05, 0]], boots, 0.012, 'rth', 'leg-r'),
    line('Vasen jalka', [[-0.16, 0.48, 0], [-0.17, 0.05, 0]], boots, 0.012, 'lth', 'leg-l'),
    oval('Oikea kenkä', [0.18, 0.06, 0.10], [0.12, 0.065, 0.20], boots, 'rca', 'shoe-r'),
    oval('Vasen kenkä', [-0.18, 0.06, 0.10], [0.12, 0.065, 0.20], boots, 'lca', 'shoe-l'),
    line('Taikurin sauva', [[0.70, 0.85, 0.12], [0.82, 1.55, 0.12]], D08A_COLORS.staff, 0.012, 'rfa', 'staff'),
  ];
}

// The D08a hat (attachment-d08a.js `hat()`), in its own local frame
// (y 0.06–0.32). It attaches to the head socket with offset [0,.35,0]
// (animator-d05a.js:969, `hatHead`). Use attachHat() to place it.
export function d08aHatParts() {
  const black = '#212e43', band = '#9d3049', inner = '#4a233f', rim = '#273245';
  const parts = [
    line('Hatun lieri', ring([0, 0.06, 0], 0.23), rim, 0.016, 'head', 'hat-brim'),
    line('Hatun reuna', ring([0, 0.32, 0], 0.145), rim, 0.014, 'head', 'hat-rim'),
    line('Hatun sisus', ring([0, 0.27, 0], 0.045), inner, 0.009, 'head', 'hat-inside'),
    line('Hatun kruunu', ring([0, 0.14, 0], 0.145), black, 0.013, 'head', 'hat-crown'),
    line('Hatun nauha', ring([0, 0.12, 0], 0.151), band, 0.017, 'head', 'hat-band'),
  ];
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI * 0.5;
    parts.push(line(`Hatun kylki ${i + 1}`,
      [[0.145 * Math.cos(a), 0.065, 0.145 * Math.sin(a)], [0.145 * Math.cos(a), 0.32, 0.145 * Math.sin(a)]],
      black, 0.012, 'head', `hat-side-${i + 1}`));
  }
  return parts;
}

// Kit's gold hat: the same stacked-ring shape as the D08a hat, in gold,
// in the same local frame (y 0.06–0.32) so attachHat() places it identically.
export function kitGoldHatParts() {
  const gold = KIT_COLORS.gold, dark = '#8a6a1e';
  const parts = [
    line('Taikurin kultahatun lieri', ring([0, 0.06, 0], 0.24), gold, 0.016, 'head', 'gold-hat-brim', true),
    line('Taikurin kultahatun reuna', ring([0, 0.31, 0], 0.05), gold, 0.012, 'head', 'gold-hat-top', true),
    line('Taikurin kultahatun nauha', ring([0, 0.12, 0], 0.205), dark, 0.014, 'head', 'gold-hat-band', true),
  ];
  for (const y of [0.14, 0.20, 0.26]) {
    const r = 0.20 - (y - 0.14) * 0.75;
    parts.push(line(`Taikurin kultahatun kehä ${y}`, ring([0, y, 0], r), gold, 0.012, 'head', `gold-hat-ring-${y}`, true));
  }
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI * 0.5;
    parts.push(line(`Taikurin kultahatun kylki ${i + 1}`,
      [[0.20 * Math.cos(a), 0.065, 0.20 * Math.sin(a)], [0.05 * Math.cos(a), 0.31, 0.05 * Math.sin(a)]],
      gold, 0.012, 'head', `gold-hat-side-${i + 1}`));
  }
  // Solid gold crown between the rings (a Kit extension: the D08a hat is
  // rings/lines only, so its gold version would read as a wireframe cage).
  parts.push(conePart('Taikurin kultahatun kruunu', [0, 0.06, 0], 0.20, [0, 0.31, 0], 0.05, gold, 'head', 'gold-hat-crown'));
  return parts;
}

// Place hat parts on the head: the hat's centre goes to the head socket
// (centre of 'Taikurin pää') plus offset [0,.35,0] — the same rule the
// board's attachment system uses (attachment-d08a.js `apply()` moves an
// actor's centre to target + offset; animator-d05a.js:969 hatHead).
export function attachHat(magicianParts, hatParts, offset = [0, 0.35, 0]) {
  const head = magicianParts.find((p) => p.name === 'Taikurin pää');
  if (!head) throw new Error('attachHat: magician has no head part');
  const headCenter = mean(head.points);
  const allHatPoints = hatParts.flatMap((p) => p.points);
  const hatCenter = mean(allHatPoints);
  const target = headCenter.map((v, i) => v + offset[i]);
  const delta = target.map((v, i) => v - hatCenter[i]);
  return hatParts.map((p) => ({
    ...p,
    points: p.points.map((q) => q.map((v, i) => +(v + delta[i]).toFixed(7))),
    pivot: p.pivot ? p.pivot.map((v, i) => +(v + delta[i]).toFixed(7)) : null,
  }));
}

function mean(pts) {
  const n = pts.length || 1;
  return [0, 1, 2].map((i) => pts.reduce((s, p) => s + p[i], 0) / n);
}

// --- Kit's magician ---------------------------------------------------------
// The D08a magician + the pieces that make it Kit: grey beard, dark glasses,
// gold hat (attached, replacing the black D08a hat), and the table with the
// chalice, wand, sword and pentacle disc, plus the conjured purple star.
export function kitMagicianParts({ visual = 'royal' } = {}) {
  const palette = PALETTES[visual] || PALETTES.royal;
  const parts = d08aMagicianParts();
  // Royal palette is Kit's purple + gold; apply it to the robe (the D08a
  // robe colour #633ca0 is close, but the D16V royal robe is #59378b).
  for (const p of parts) {
    if (p.color === D08A_COLORS.robe) p.color = palette.robe;
    if (p.name === 'Taikurin sauva') p.color = palette.trim;
  }
  // Beard: a flattened grey oval under the nose/chin (head joint).
  parts.push(oval('Taikurin parta', [0, 1.30, 0.09], [0.12, 0.13, 0.07], KIT_COLORS.beard, 'head', 'beard'));
  // Glasses: two dark rings at the eye positions + a bridge line.
  // Eyes sit at (±0.082, 1.525, ~0.16) on the head ellipsoid (see the
  // render script's face math, same as d16v-magician.js).
  for (const s of [-1, 1]) {
    parts.push(line(`Taikurin lasit ${s < 0 ? 'vasen' : 'oikea'}`,
      ring([s * 0.082, 1.525, 0.16], 0.05, 'xy'), KIT_COLORS.glasses, 0.008, 'head', `glasses-${s < 0 ? 'l' : 'r'}`, true));
  }
  parts.push(line('Taikurin lasien silta',
    [[-0.032, 1.525, 0.16], [0.032, 1.525, 0.16]], KIT_COLORS.glasses, 0.008, 'head', 'glasses-bridge'));
  // Gold hat, attached to the head socket (brim lands on the head top).
  parts.push(...attachHat(parts, kitGoldHatParts()));
  // Table in front of the magician (waist height), with the four objects.
  const tableTop = boxPart('Taikurin pöytä', [-0.25, 0.52, 0.30], [0.35, 0.56, 0.55], KIT_COLORS.table, 'prop', 'table');
  parts.push(tableTop);
  for (const [cx, cz] of [[-0.21, 0.33], [0.31, 0.33], [-0.21, 0.52], [0.31, 0.52]]) {
    parts.push(line(`Taikurin pöydän jalka ${cx < 0 ? 'vasen' : 'oikea'}-${cz < 0.45 ? 'etu' : 'taka'}`,
      [[cx, 0.52, cz], [cx, 0.0, cz]], KIT_COLORS.tableDark, 0.012, 'prop', `table-leg-${cx}-${cz}`));
  }
  // Chalice (gold cup + stem) on the table.
  parts.push(oval('Taikurin malja', [0.22, 0.60, 0.40], [0.03, 0.045, 0.03], KIT_COLORS.gold, 'prop', 'chalice'));
  parts.push(line('Taikurin maljan jalka', [[0.22, 0.56, 0.40], [0.22, 0.60, 0.40]], KIT_COLORS.gold, 0.008, 'prop', 'chalice-stem'));
  // Wand lying on the table, gold tip.
  parts.push(line('Taikurin sauva pöydällä', [[-0.14, 0.565, 0.36], [0.06, 0.565, 0.44]], KIT_COLORS.wand, 0.008, 'prop', 'wand-table'));
  parts.push(oval('Taikurin sauvan kärki', [0.06, 0.565, 0.44], [0.012, 0.012, 0.012], KIT_COLORS.gold, 'prop', 'wand-tip'));
  // Sword lying on the table: thin silver blade + gold hilt.
  parts.push(boxPart('Taikurin miekka', [-0.20, 0.565, 0.49], [0.08, 0.585, 0.51], KIT_COLORS.sword, 'prop', 'sword'));
  parts.push(line('Taikurin miekan kahva', [[-0.20, 0.575, 0.50], [-0.24, 0.575, 0.50]], KIT_COLORS.gold, 0.008, 'prop', 'sword-hilt'));
  // Pentacle disc (flat gold disc) on the table.
  parts.push(discPart('Taikurin kiekko', [-0.10, 0.565, 0.45], 0.05, 0.565, KIT_COLORS.gold, 'prop', 'disc'));
  // Conjured purple star above the table.
  parts.push(starPart('Taikurin tähti', [0.05, 1.05, 0.48], 0.09, 0.038, KIT_COLORS.star, 'prop', 'star'));
  return parts;
}

// Default pose: neutral (the raised right arm is baked into the D08a
// geometry). The puppet system (k04o) reposes by joint; pose angles follow
// its {angle, depth} format.
export function defaultPose() {
  return {
    version: 1,
    joints: Object.fromEntries(PUPPET_JOINT_IDS.map((id) => [id, { angle: 0, depth: 0 }])),
    selected: 'rfa',
  };
}

export function describe(parts) {
  const points = parts.reduce((n, p) => n + (p.points?.length || 0), 0);
  const edges = parts.reduce((n, p) => n + (p.edges?.length || 0), 0);
  const all = parts.flatMap((p) => p.points || []);
  const bounds = [0, 1, 2].map((i) => [
    Math.min(...all.map((p) => p[i])), Math.max(...all.map((p) => p[i])),
  ]);
  const joints = [...new Set(parts.map((p) => p.joint).filter(Boolean))];
  const byId = {};
  for (const p of parts) byId[p.sourceId] = p.name;
  return {
    parts: parts.length, points, edges, bounds,
    joints, jointCount: joints.length,
    puppetJointsCovered: PUPPET_JOINT_IDS.filter((id) => joints.includes(id)).length,
    names: parts.map((p) => p.name),
  };
}

export function validate(parts) {
  const problems = [];
  if (!Array.isArray(parts) || parts.length === 0) problems.push('no parts');
  const ids = new Set();
  for (const p of parts) {
    if (!p.name) problems.push('part without name');
    if (!Array.isArray(p.points) || p.points.length === 0) problems.push(`${p.name}: no points`);
    if (p.points?.some((q) => !finitePoint(q))) problems.push(`${p.name}: non-finite point`);
    if (p.points?.length > 512) problems.push(`${p.name}: ${p.points.length} points, over the AstralSkin faces limit (512)`);
    if (!/^#[0-9a-f]{6}$/i.test(p.color || '')) problems.push(`${p.name}: bad color ${p.color}`);
    if (ids.has(p.sourceId)) problems.push(`duplicate sourceId ${p.sourceId}`);
    ids.add(p.sourceId);
  }
  if (!parts.some((p) => p.name === 'Taikurin pää')) problems.push('missing head (Taikurin pää)');
  if (!parts.some((p) => p.name === 'Taikurin vartalo')) problems.push('missing body (Taikurin vartalo)');
  return problems;
}
