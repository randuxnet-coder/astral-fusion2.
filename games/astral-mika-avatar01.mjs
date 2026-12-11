// Astral Mika avatar — Mika's own Meta avatar, built with Astral's own
// tools.
//
// Mika sent a screenshot of his Meta avatar ("Avataren hallinnointi",
// 2026-12-11, workspace/user/files/1000052712_3_kok5.jpg) and asked
// 2026-12-11 ~07:41 EET: "Tee tosta minkä sulle annoin versio sinne" —
// build an Astral version of THIS character for Facebook.
//
// The character (from the screenshot, a small round avatar thumbnail):
// a 3D cartoon man, light/medium skin, dark curly shoulder-length hair,
// a white/light-grey cap, dark sunglasses, a dark violet sleeveless tank
// top, bare arms, a small neutral smile.
//
// v2 changes (2026-12-11): the head is TRANSLUCENT (you can see through
// it, HEAD_OPACITY 0.5); the hair is SHORT like Mika's real hair from
// his selfie (workspace/user/files/1000051830_4_r88a.jpg) — the v1
// shoulder-length curl-balls read as dreadlocks ("Onko mulla rastat?");
// and the avatar now has Mika's real FULL brown-grey beard ("Ehdottomasti"),
// which the clean-shaven Meta avatar does not have.
//
// Method: the same as the Kit magician (feature/astral-avatar-kit01,
// games/astral-kit-magician01.mjs, v2 human proportions) — Liitutaulu's
// own XYZ constructors (oval / line / ring / cone / disc), the k04o
// puppet joints (11), AstralSkin-compatible parts. No external model, no
// generated image. Rendering to a square PNG happens in
// experiments/astral-avatar-mika01/render-mika-png.mjs (node, stdlib only);
// Liitutaulu itself has no headless PNG export (its renderer is browser
// WebGL; 02cz-3d.js contains no toDataURL for the scene).
//
// Sources in main (HEAD 8f8fd4bac45a), all verified:
// - board-source/board/liitutaulu/attachment-d08a.js — `oval()` / `line()`
//   / `ring()` XYZ constructors (reproduced here with the same math).
// - board-source/board/liitutaulu/d16v-magician.js — `ellipsoid()`
//   triangulation (36-point ovals), face disks/ribbons, five-finger
//   gloves; palettes royal / noir / festival.
// - board-source/board/liitutaulu/k04o-puppet.js — the puppet (nukke)
//   system: 11 joints (torso, pelvis, head, lua, lfa, rua, rfa, lth,
//   lca, rth, rca), pose state, `exportXYZ()`.
// - board-source/board/liitutaulu/xyz-skin.js — AstralSkin: faces
//   (<=512 points) or tube (<=3200), flat shading, fixed light
//   [.38,.77,.5].
//
// Horizon verdict (see astral-mika-avatar01.md): a personal Meta Horizon
// avatar can only be built in Meta's own avatar editor — Meta accepts no
// imported model or image as a personal avatar. The closest possible is:
// this Astral-built Mika rendered as a square image for the Facebook
// profile picture (the Horizon profile picture can sync from Facebook),
// and the Horizon avatar edited in Meta's editor to match (it already
// looks like this character).

export const LIBRARY_MODEL = 'astral-mika-avatar01';
export const SOURCE_BRANCH = 'feature/astral-avatar-mika01';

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

// Mika's colours, from the screenshot: dark violet tank, white cap,
// dark curly hair, dark sunglasses, light/medium skin, dark jeans.
// Beard colours from Mika's real selfie
// (workspace/user/files/1000051830_4_r88a.jpg): a FULL brown-grey beard
// — brown mustache and cheeks, grey chin. Mika answered the beard
// question 2026-12-11 ~07:51 EET: "Ehdottomasti" — the beard is ON.
export const MIKA_COLORS = {
  skin: '#f0c9a4',
  hair: '#241a12',
  cap: '#e9e9e9',
  capShade: '#c9c9c9',
  capButton: '#d8d8d8',
  glasses: '#191919',
  tank: '#452a63',
  tankDark: '#33204a',
  jeans: '#2e3d5c',
  shoes: '#232323',
  smile: '#8e4a50',
  beard: '#6f5f52',
  beardGrey: '#8a8078',
};

// Head translucency (Mika 2026-12-11 ~07:48 EET: "Sen lisäksi sen pään
// läpi pitäisi nähdä, eli läpikuultavuus" — you should see through the
// head). Astral mechanism, verified in main HEAD 8f8fd4bac45a:
// - The board's WebGL vertex colour is a vec4 (7 floats/vertex: xyz +
//   rgba); 02cz-3d.js reads `face.a` (per-triangle alpha, default 1)
//   into the 4th component and blends with
//   gl.BLEND + SRC_ALPHA / ONE_MINUS_SRC_ALPHA.
// - D16V's makeTri(out, a, b, c, co, alpha = 1) already carries that
//   `a` field on its triangles.
// - AstralSkin.polygons() itself parses only #rrggbb colours (no alpha
//   in the colour string), so opacity lives as a separate part field
//   (`part.opacity`, 0..1, default 1) and is carried as the triangle `a`
//   by the renderer — the same contract the live board reads.
// - The node renderer composites translucent triangles with source-over
//   ("over") blending; its PNG encoder is already RGBA (colour type 6).
export const HEAD_OPACITY = 0.5;
export function partOpacity(part) {
  return Number.isFinite(part?.opacity) ? Math.max(0, Math.min(1, part.opacity)) : 1;
}

const finitePoint = (p) => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite);
const copyPoints = (pts) => pts.map((p) => p.slice());

// --- Astral XYZ constructors (same math as attachment-d08a.js) -------------
// `oval`: 3 rings x 12 points = 36 points. Ring k=0 lies in the XY plane at
// z=c[2], k=1 in the XZ plane at y=c[1], k=2 in the YZ plane at x=c[0].
// d16v-magician.js `ellipsoid()` reads exactly this layout (points[0],
// points[3], points[15] are the +X / +Y / +Z axis endpoints).
export function oval(name, c, r, color = '#efdfcf', joint = null, id = null, opacity = 1) {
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
    sourceId: `mika-avatar01-${id || name}`, libraryModel: LIBRARY_MODEL,
    joint, pivot: c.slice(),
    opacity,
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
    sourceId: `mika-avatar01-${id || name}`, libraryModel: LIBRARY_MODEL,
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
    sourceId: `mika-avatar01-${id || name}`, libraryModel: LIBRARY_MODEL,
    joint, pivot: points[0]?.slice() || null,
  };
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

// Flat disc (fan) in the XY plane at depth z — faces +Z (toward the
// viewer). Used for the sunglasses lenses: dark filled discs on the face.
export function discXYPart(name, center, r, z, color, joint = null, id = null, n = 16) {
  const pts = [center.slice()];
  for (let i = 0; i < n; i++) {
    const t = (i * 2 * Math.PI) / n;
    pts.push([center[0] + r * Math.cos(t), center[1] + r * Math.sin(t), z]);
  }
  const faces = [];
  for (let i = 0; i < n; i++) faces.push([0, 1 + i, 1 + ((i + 1) % n)]);
  const edges = [];
  for (let i = 0; i < n; i++) edges.push([1 + i, 1 + ((i + 1) % n)]);
  return solidPart(name, pts, edges, faces, color, joint, id);
}

// Truncated cone (solid) between a base ring and a top ring — used for the
// shoulders (bare skin, sloping from chest to neck) and the tank hem.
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

function mean(pts) {
  const n = pts.length || 1;
  return [0, 1, 2].map((i) => pts.reduce((s, p) => s + p[i], 0) / n);
}

// --- Mika's avatar: human proportions (magician v2 lessons) ----------------
// Total height ~2.03 (shoes at y 0, cap top ~1.93). Head ~0.31 tall, about
// 1/7 of the figure, with a visible neck and shoulders; arms and legs in
// two segments with bent elbow / knee; palms with D16V five-finger gloves
// (rendered by render-mika-png.mjs). Signature features from the
// screenshot: SHORT dark hair (from Mika's selfie, not the v1 curls), a
// white cap (dome + brim + button + band), dark sunglasses (filled lens
// discs), a dark violet sleeveless tank top (bare skin arms and
// shoulders, thin straps), dark jeans and dark shoes. The head is
// translucent (HEAD_OPACITY) and the face has Mika's real full beard
// (mustache + cheek beard + grey chin beard); the smile stays visible
// between the mustache and the chin beard.
export function mikaAvatarParts() {
  const skin = MIKA_COLORS.skin, hair = MIKA_COLORS.hair;
  const cap = MIKA_COLORS.cap, tank = MIKA_COLORS.tank;
  const parts = [];

  // --- Body: tank top, bare shoulders, jeans ------------------------------
  // Tank top: dark violet ellipsoid (chest). Sleeveless — the shoulders
  // and arms below are bare skin. Narrower than the first draft (0.20
  // wide read as a balloon); the shoulders cone is narrower than the
  // torso so the neckline reads as a tank, not a strapless dress.
  parts.push(oval('Mikan vartalo', [0, 1.12, 0], [0.185, 0.25, 0.14], tank, 'torso', 'body'));
  // Tank hem: darker ring at the waist.
  parts.push(line('Mikan paidan helma', ring([0, 0.86, 0], 0.155), MIKA_COLORS.tankDark, 0.012, 'pelvis', 'tank-hem', true));
  // Hips in jeans (pelvis joint — the tank hem covers the top of it).
  parts.push(oval('Mikan lantio', [0, 0.82, 0], [0.17, 0.10, 0.13], MIKA_COLORS.jeans, 'pelvis', 'hips'));
  // Bare shoulders: skin cone sloping from the chest up to the neck
  // (the magician v2 lesson: a flat oval reads as a tray).
  parts.push(conePart('Mikan hartiat', [0, 1.30, 0], 0.15, [0, 1.47, 0], 0.065, skin, 'torso', 'shoulders'));
  // Tank straps over the shoulders (front to back, thin purple bands).
  for (const s of [-1, 1]) {
    parts.push(line(`Mikan olkain ${s < 0 ? 'vasen' : 'oikea'}`,
      [[s * 0.10, 1.32, 0.12], [s * 0.11, 1.44, 0], [s * 0.10, 1.32, -0.12]],
      tank, 0.035, 'torso', `strap-${s < 0 ? 'l' : 'r'}`));
  }
  // Neck: visible skin between shoulders and head.
  parts.push(oval('Mikan kaula', [0, 1.51, 0], [0.05, 0.055, 0.045], skin, 'torso', 'neck'));

  // --- Head ----------------------------------------------------------------
  // Head: 0.13 x 0.155 — about 1/7 of the ~2.03 tall figure. Translucent
  // (HEAD_OPACITY 0.5): you can see through the head to the hair behind
  // it and the background — the live board blends it via face.a, the node
  // renderer composites it source-over.
  parts.push(oval('Mikan pää', [0, 1.68, 0], [0.13, 0.155, 0.115], skin, 'head', 'head', HEAD_OPACITY));
  // Nose: small, low, below the sunglasses (the first draft's nose
  // stuck out in front of the left lens and bit a chunk out of it).
  parts.push(oval('Mikan nenä', [0, 1.645, 0.11], [0.022, 0.032, 0.022], skin, 'head', 'nose'));
  // Ears (the sunglasses temples reach them).
  for (const s of [-1, 1]) {
    parts.push(oval(`Mikan korva ${s < 0 ? 'vasen' : 'oikea'}`, [s * 0.128, 1.68, 0], [0.018, 0.032, 0.02], skin, 'head', `ear-${s < 0 ? 'l' : 'r'}`));
  }

  // --- Short hair (Mika's real hair, from his selfie -------------------------
  // workspace/user/files/1000051830_4_r88a.jpg): SHORT, dark, slightly
  // longer / standing up on top, shorter on the sides, temples slightly
  // receded. The first version had 18 shoulder-length curl-balls down the
  // sides — Mika looked at the render and asked, laughing, "Onko mulla
  // rastat?" (Do I have dreadlocks?). He does not. So: no ball rows on
  // the sides, no long braids, no dreadlock look. Short hair close to the
  // head, mostly under the cap: a crown/back mass (visible at the back
  // and below the cap edge), short side hair above the ears, short back
  // hair down to the neck. The forehead and temples stay bare skin
  // (receded hairline) — no hair on the front of the head.
  parts.push(oval('Mikan hiukset päälaella', [0, 1.72, -0.06], [0.13, 0.10, 0.11], hair, 'head', 'hair-crown'));
  for (const s of [-1, 1]) {
    parts.push(oval(`Mikan hiukset sivut ${s < 0 ? 'vasen' : 'oikea'}`, [s * 0.13, 1.66, 0], [0.024, 0.06, 0.038], hair, 'head', `hair-side-${s < 0 ? 'l' : 'r'}`));
  }
  parts.push(oval('Mikan hiukset takana', [0, 1.58, -0.10], [0.10, 0.08, 0.045], hair, 'head', 'hair-back'));

  // --- White cap: dome + brim + button + band ------------------------------
  // Dome sits on the head top (head top y = 1.68 + 0.155 = 1.835).
  parts.push(oval('Mikan lippiksen kupu', [0, 1.84, -0.01], [0.145, 0.08, 0.135], cap, 'head', 'cap-dome'));
  // Brim: thin flat oval sticking forward over the forehead — thicker
  // than the first draft (0.012 read as a hairline from above).
  parts.push(oval('Mikan lippiksen lippa', [0, 1.80, 0.14], [0.10, 0.02, 0.075], cap, 'head', 'cap-brim'));
  // Button on top of the dome.
  parts.push(oval('Mikan lippiksen nappi', [0, 1.925, -0.01], [0.015, 0.012, 0.015], MIKA_COLORS.capButton, 'head', 'cap-button'));
  // Band where the dome meets the head.
  parts.push(line('Mikan lippiksen nauha', ring([0, 1.79, -0.01], 0.118), MIKA_COLORS.capShade, 0.008, 'head', 'cap-band', true));

  // --- Sunglasses: filled dark lens discs ----------------------------------
  // Lenses sit just proud of the face. The lens plane is z 0.118, not
  // 0.108: the head ellipsoid bulges to z ~0.113 near the nose bridge,
  // so a flat disc at 0.108 sinks into the face and the head covers the
  // inner quarter of each lens (first draft looked like a bitten lens).
  for (const s of [-1, 1]) {
    parts.push(discXYPart(`Mikan aurinkolasit ${s < 0 ? 'vasen' : 'oikea'}`,
      [s * 0.058, 1.70, 0.118], 0.040, 0.118, MIKA_COLORS.glasses, 'head', `glasses-${s < 0 ? 'l' : 'r'}`));
    parts.push(line(`Mikan aurinkolasien sankka ${s < 0 ? 'vasen' : 'oikea'}`,
      [[s * 0.098, 1.70, 0.118], [s * 0.126, 1.695, 0.04]], MIKA_COLORS.glasses, 0.006, 'head', `glasses-temple-${s < 0 ? 'l' : 'r'}`));
  }
  parts.push(line('Mikan aurinkolasien silta',
    [[-0.018, 1.70, 0.118], [0.018, 1.70, 0.118]], MIKA_COLORS.glasses, 0.006, 'head', 'glasses-bridge'));

  // --- Full beard (Mika's real beard, from his selfie ------------------------
  // workspace/user/files/1000051830_4_r88a.jpg): THICK, brown-grey —
  // mustache + cheeks + chin beard, grey on the chin. The Meta avatar is
  // clean-shaven, so the beard was NOT in v1; Mika answered the beard
  // question 2026-12-11 ~07:51 EET: "Ehdottomasti" — definitely a beard.
  // Magician v2 lesson: a pointed cone below the mouth reads as a beard,
  // a flat ellipsoid on the mouth reads as teeth. Here a FULL beard:
  // mustache (two small ovals under the nose, brown), cheek beard (two
  // ovals along the jaw from the ears to the chin, brown), chin beard (a
  // pointed cone below the mouth, grey). The smile stays visible: the
  // mustache sits ABOVE it (min y 1.618, smile top ~1.613) and the chin
  // cone starts BELOW it (base y 1.59, smile bottom ~1.596).
  for (const s of [-1, 1]) {
    parts.push(oval(`Mikan viikset ${s < 0 ? 'vasen' : 'oikea'}`, [s * 0.030, 1.628, 0.108], [0.026, 0.010, 0.012], MIKA_COLORS.beard, 'head', `mustache-${s < 0 ? 'l' : 'r'}`));
  }
  for (const s of [-1, 1]) {
    parts.push(oval(`Mikan poskiparta ${s < 0 ? 'vasen' : 'oikea'}`, [s * 0.112, 1.60, 0.055], [0.020, 0.058, 0.022], MIKA_COLORS.beard, 'head', `cheek-beard-${s < 0 ? 'l' : 'r'}`));
  }
  parts.push(conePart('Mikan leukaparta', [0, 1.59, 0.075], 0.052, [0, 1.52, 0.06], 0.018, MIKA_COLORS.beardGrey, 'head', 'chin-beard'));

  // --- Bare arms: two segments, bent elbow, skin ----------------------------
  // Right arm hangs relaxed, slightly out; left arm slightly bent forward.
  parts.push(line('Oikea olkavarsi', [[0.155, 1.36, 0.02], [0.28, 1.18, 0.08]], skin, 0.045, 'rua', 'upper-arm-r'));
  parts.push(line('Oikea kyynärvarsi', [[0.28, 1.18, 0.08], [0.34, 1.00, 0.16]], skin, 0.042, 'rfa', 'forearm-r'));
  parts.push(oval('Oikea kämmen', [0.34, 1.00, 0.16], [0.05, 0.065, 0.045], skin, 'rfa', 'palm-r'));
  parts.push(line('Vasen olkavarsi', [[-0.155, 1.36, 0.02], [-0.27, 1.19, 0.06]], skin, 0.045, 'lua', 'upper-arm-l'));
  parts.push(line('Vasen kyynärvarsi', [[-0.27, 1.19, 0.06], [-0.31, 1.02, 0.18]], skin, 0.042, 'lfa', 'forearm-l'));
  parts.push(oval('Vasen kämmen', [-0.31, 1.02, 0.18], [0.05, 0.065, 0.045], skin, 'lfa', 'palm-l'));

  // --- Jeans: thigh + calf, dark shoes --------------------------------------
  parts.push(line('Oikea reisi', [[0.10, 0.82, 0], [0.11, 0.46, 0.02]], MIKA_COLORS.jeans, 0.055, 'rth', 'thigh-r'));
  parts.push(line('Oikea sääri', [[0.11, 0.46, 0.02], [0.11, 0.12, 0.03]], MIKA_COLORS.jeans, 0.05, 'rca', 'calf-r'));
  parts.push(oval('Oikea kenkä', [0.11, 0.05, 0.09], [0.065, 0.045, 0.12], MIKA_COLORS.shoes, 'rca', 'shoe-r'));
  parts.push(line('Vasen reisi', [[-0.10, 0.82, 0], [-0.11, 0.46, 0.02]], MIKA_COLORS.jeans, 0.055, 'lth', 'thigh-l'));
  parts.push(line('Vasen sääri', [[-0.11, 0.46, 0.02], [-0.11, 0.12, 0.03]], MIKA_COLORS.jeans, 0.05, 'lca', 'calf-l'));
  parts.push(oval('Vasen kenkä', [-0.11, 0.05, 0.09], [0.065, 0.045, 0.12], MIKA_COLORS.shoes, 'lca', 'shoe-l'));

  return parts;
}

// Default pose: neutral standing (arms hang relaxed at the sides). The
// puppet system (k04o) reposes by joint; pose angles follow its
// {angle, depth} format.
export function defaultPose() {
  return {
    version: 1,
    joints: Object.fromEntries(PUPPET_JOINT_IDS.map((id) => [id, { angle: 0, depth: 0 }])),
    selected: 'head',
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
    translucentParts: parts.filter((p) => partOpacity(p) < 1).map((p) => ({ name: p.name, opacity: partOpacity(p) })),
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
    if (p.opacity !== undefined && !(Number.isFinite(p.opacity) && p.opacity >= 0 && p.opacity <= 1)) problems.push(`${p.name}: bad opacity ${p.opacity}`);
    if (ids.has(p.sourceId)) problems.push(`duplicate sourceId ${p.sourceId}`);
    ids.add(p.sourceId);
  }
  if (!parts.some((p) => p.name === 'Mikan pää')) problems.push('missing head (Mikan pää)');
  if (!parts.some((p) => p.name === 'Mikan vartalo')) problems.push('missing body (Mikan vartalo)');
  return problems;
}
