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
// v2 (2026-12-11): the Kit figure itself is rebuilt with human proportions
// (see kitMagicianParts). The D08a reproduction (d08aMagicianParts,
// d08aHatParts, attachHat) stays byte-exact — it is the library record.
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
  hair: '#55555f',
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

// Kit's gold hat, v2: a proper wizard hat — a wide flat brim and a tall,
// slightly tilted cone, in gold. v1's stacked rings read as a beehive /
// pagoda, so they are replaced. Built directly in Kit coordinates (the Kit
// figure is absolute), so attachHat() is not needed here; the D08a hat
// above still uses attachHat() and stays byte-exact.
export function kitWizardHatParts() {
  const gold = KIT_COLORS.gold, dark = '#8a6a1e';
  return [
    // Wide flat brim sitting on the head top (head top y = 1.62 + 0.155).
    discPart('Taikurin kultahatun lieri', [0, 1.775, 0], 0.26, 1.775, gold, 'head', 'gold-hat-brim'),
    // Tall cone, top tilted slightly forward/right (a wizard hat, not a cage).
    conePart('Taikurin kultahatun kartio', [0, 1.775, 0], 0.155, [0.035, 2.10, 0], 0.012, gold, 'head', 'gold-hat-cone'),
    // Dark gold band where the cone meets the brim.
    line('Taikurin kultahatun nauha', ring([0, 1.83, 0], 0.134), dark, 0.012, 'head', 'gold-hat-band', true),
  ];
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

// --- Kit's magician, v2: human proportions --------------------------------
// v2 (2026-12-11): Mika asked for a more human-like magician ("toi taikuri
// pitäis saada hieman enemmän ihmisen kaltaiseksi"). The D08a reproduction
// above stays byte-exact — it is the library record — but the Kit figure is
// rebuilt with human proportions using the same Astral constructors
// (oval / line / ring / conePart / discPart / boxPart / starPart) and the
// same puppet joints:
// - head ~1/7 of total height, with a visible neck and shoulders;
// - torso narrower, with a waist (gold belt) and a flaring robe skirt;
// - arms in two segments (upper arm + forearm) with a bent elbow, palms
//   with D16V five-finger gloves (rendered by render-magician-png.mjs);
// - legs in two segments (thigh + calf) with shoes peeking under the hem;
// - face: eyes behind smaller glasses, nose with a bridge, moustache,
//   pointed chin beard (a cone, not a jaw plate), ears and side hair;
// - hat: a proper wizard hat — wide flat brim + tall slightly tilted cone
//   (v1's stacked rings read as a beehive/pagoda).
// The table with chalice / wand / sword / disc and the conjured star are
// unchanged from v1.
export function kitMagicianParts({ visual = 'royal' } = {}) {
  const palette = PALETTES[visual] || PALETTES.royal;
  const robe = palette.robe, skin = palette.skin, glove = palette.glove;
  const gold = KIT_COLORS.gold, beardGrey = KIT_COLORS.beard;
  const parts = [];
  // Torso: narrower ellipsoid (v1 was a 0.30 x 0.48 egg).
  parts.push(oval('Taikurin vartalo', [0, 1.02, 0], [0.21, 0.32, 0.15], robe, 'torso', 'body'));
  // Robe skirt: flares from the waist to the hem (pelvis joint — v1 left
  // the pelvis unused because the robe covered it; the skirt IS the pelvis).
  parts.push(conePart('Taikurin kaapu', [0, 0.78, 0], 0.13, [0, 0.12, 0], 0.235, robe, 'pelvis', 'skirt'));
  // Gold belt at the waist.
  parts.push(line('Taikurin vyö', ring([0, 0.80, 0], 0.15), palette.trim, 0.012, 'pelvis', 'belt', true));
  // Shoulders: a cone sloping from the chest up to the neck (v2 first
  // draft used a wide flat oval that read as a saucer/tray). The cone
  // meets the torso smoothly at y 1.18 (torso radius ~0.18 there).
  parts.push(conePart('Taikurin hartiat', [0, 1.18, 0], 0.18, [0, 1.40, 0], 0.075, robe, 'torso', 'shoulders'));
  // Dark neckline ring where the shoulders meet the neck.
  parts.push(line('Taikurin kauluksen reuna', ring([0, 1.38, 0], 0.088), D08A_COLORS.dark, 0.01, 'torso', 'collar-ring', true));
  // Neck: visible skin between collar and head (v1 had none).
  parts.push(oval('Taikurin kaula', [0, 1.45, 0], [0.05, 0.055, 0.045], skin, 'torso', 'neck'));
  // Head: smaller (0.13 x 0.155 instead of 0.19 x 0.22) — about 1/7 of the
  // ~2.1 tall figure.
  parts.push(oval('Taikurin pää', [0, 1.62, 0], [0.13, 0.155, 0.115], skin, 'head', 'head'));
  // Nose with a bridge (smaller, on the new head).
  parts.push(oval('Taikurin nenä', [0, 1.60, 0.115], [0.026, 0.038, 0.026], skin, 'head', 'nose'));
  // Ears and grey side hair / back hair.
  for (const s of [-1, 1]) {
    parts.push(oval(`Taikurin korva ${s < 0 ? 'vasen' : 'oikea'}`, [s * 0.128, 1.62, 0], [0.018, 0.032, 0.02], skin, 'head', `ear-${s < 0 ? 'l' : 'r'}`));
    parts.push(oval(`Taikurin hiukset ${s < 0 ? 'vasen' : 'oikea'}`, [s * 0.115, 1.57, -0.02], [0.028, 0.07, 0.032], KIT_COLORS.hair, 'head', `hair-${s < 0 ? 'l' : 'r'}`));
  }
  parts.push(oval('Taikurin hiukset taka', [0, 1.65, -0.07], [0.11, 0.10, 0.07], KIT_COLORS.hair, 'head', 'hair-back'));
  // Pointed chin beard: a grey cone hanging from the chin, below the mouth
  // (v1's flat oval sat on the mouth and read as teeth).
  parts.push(conePart('Taikurin parta', [0, 1.53, 0.06], 0.06, [0, 1.38, 0.07], 0.008, beardGrey, 'head', 'beard'));
  // Moustache bar under the nose, above the mouth.
  parts.push(oval('Taikurin viikset', [0, 1.566, 0.098], [0.048, 0.012, 0.014], beardGrey, 'head', 'moustache'));
  // Glasses: smaller, thinner rings around the eyes (eyes sit at
  // (±0.056, 1.645, ~0.104) on the new head; see the render script's face
  // math, same as d16v-magician.js), with a bridge and temple arms to the ears.
  for (const s of [-1, 1]) {
    parts.push(line(`Taikurin lasit ${s < 0 ? 'vasen' : 'oikea'}`,
      ring([s * 0.056, 1.645, 0.108], 0.034, 'xy'), KIT_COLORS.glasses, 0.006, 'head', `glasses-${s < 0 ? 'l' : 'r'}`, true));
    parts.push(line(`Taikurin lasien sankka ${s < 0 ? 'vasen' : 'oikea'}`,
      [[s * 0.09, 1.645, 0.108], [s * 0.126, 1.64, 0.04]], KIT_COLORS.glasses, 0.006, 'head', `glasses-temple-${s < 0 ? 'l' : 'r'}`));
  }
  parts.push(line('Taikurin lasien silta',
    [[-0.022, 1.645, 0.108], [0.022, 1.645, 0.108]], KIT_COLORS.glasses, 0.006, 'head', 'glasses-bridge'));
  // Wizard hat (brim + cone + band).
  parts.push(...kitWizardHatParts());
  // Arms: two segments with a bent elbow (sleeves are thick tubes now —
  // the render script draws line width as tube radius). Right arm raised,
  // holding the staff; left arm bent toward the table.
  parts.push(line('Oikea olkavarsi', [[0.14, 1.30, 0.02], [0.30, 1.12, 0.08]], robe, 0.05, 'rua', 'upper-arm-r'));
  parts.push(line('Oikea kyynärvarsi', [[0.30, 1.12, 0.08], [0.42, 1.00, 0.18]], robe, 0.05, 'rfa', 'forearm-r'));
  parts.push(oval('Oikea kämmen', [0.42, 1.00, 0.18], [0.055, 0.07, 0.05], glove, 'rfa', 'palm-r'));
  parts.push(line('Vasen olkavarsi', [[-0.14, 1.30, 0.02], [-0.29, 1.13, 0.06]], robe, 0.05, 'lua', 'upper-arm-l'));
  parts.push(line('Vasen kyynärvarsi', [[-0.29, 1.13, 0.06], [-0.38, 1.03, 0.22]], robe, 0.05, 'lfa', 'forearm-l'));
  parts.push(oval('Vasen kämmen', [-0.38, 1.03, 0.22], [0.055, 0.07, 0.05], glove, 'lfa', 'palm-l'));
  // Staff through the right palm, gold ball on top.
  parts.push(line('Taikurin sauva', [[0.40, 0.82, 0.19], [0.48, 1.78, 0.19]], palette.trim, 0.012, 'rfa', 'staff'));
  parts.push(oval('Taikurin sauvan pallo', [0.48, 1.80, 0.19], [0.02, 0.02, 0.02], gold, 'rfa', 'staff-ball'));
  // Legs: thigh + calf (thicker tubes), shoes peeking under the robe hem.
  parts.push(line('Oikea reisi', [[0.10, 0.70, 0], [0.11, 0.40, 0.02]], D08A_COLORS.boots, 0.05, 'rth', 'thigh-r'));
  parts.push(line('Oikea sääri', [[0.11, 0.40, 0.02], [0.11, 0.12, 0.03]], D08A_COLORS.boots, 0.05, 'rca', 'calf-r'));
  parts.push(oval('Oikea kenkä', [0.11, 0.05, 0.09], [0.065, 0.045, 0.12], D08A_COLORS.boots, 'rca', 'shoe-r'));
  parts.push(line('Vasen reisi', [[-0.10, 0.70, 0], [-0.11, 0.40, 0.02]], D08A_COLORS.boots, 0.05, 'lth', 'thigh-l'));
  parts.push(line('Vasen sääri', [[-0.11, 0.40, 0.02], [-0.11, 0.12, 0.03]], D08A_COLORS.boots, 0.05, 'lca', 'calf-l'));
  parts.push(oval('Vasen kenkä', [-0.11, 0.05, 0.09], [0.065, 0.045, 0.12], D08A_COLORS.boots, 'lca', 'shoe-l'));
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
