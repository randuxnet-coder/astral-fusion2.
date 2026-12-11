// Render Mika's Astral-built avatar to a square PNG (profile picture).
//
// Why a node-side renderer exists at all: Liitutaulu has no headless PNG
// export. Its renderer is browser WebGL (02cz-3d.js; no toDataURL for the
// scene), and a character's live render happens there via
// d16v-magician.js `polygons()` + the board's WebGL pipeline. This script
// reproduces that render statically, in node, from the same parts
// (games/astral-mika-avatar01.mjs) with the same math — copied from the
// Kit magician renderer (experiments/astral-avatar-kit01/render-magician-
// png.mjs) and adapted for Mika:
//
// - Ellipsoid triangulation: d16v-magician.js `ellipsoid()` — a UV sphere
//   (N=12 longitude, T=8 latitude) rebuilt from a 36-point oval's axis
//   endpoints (points[0], points[3], points[15]).
// - Tube layout: AstralSkin (xyz-skin.js) builds hexagonal tubes around
//   line edges; lines and rings render that way, radius follows the part's
//   line width.
// - Flat shading: AstralSkin.polygons() shades with fixed light
//   [.38,.77,.5], factor .55+.45*|normal . light|, colour clamped to 1.
// - Explicit faces (cap band is a ring line; lens discs, tank hem) fan-
//   triangulate as fans, the same pattern as the dragon's wing membrane
//   (dragon-d01.js).
// - Translucency: every triangle carries `a` (alpha, 0..1) — the same
//   contract the live board reads (`face.a` in 02cz-3d.js, blended with
//   SRC_ALPHA / ONE_MINUS_SRC_ALPHA). The head's triangles have a = 0.5
//   (HEAD_OPACITY), everything else a = 1. The rasterizer composites
//   translucent triangles with source-over ("over") blending, far to
//   near (painter's algorithm), so the head is genuinely see-through in
//   the PNG: back hair and the background show through the face, while
//   the opaque sunglasses, mustache and beard stay solid on top of it.
// - Face details: eyebrows and a small smile ribbon (d16v-magician.js
//   polygons() style). The eyes are NOT drawn — the dark sunglasses
//   (filled lens discs in the module) cover them.
// - The beard (mustache, cheek beard, chin beard) is module geometry,
//   rendered like the other parts; the smile ribbon stays visible between
//   the mustache above it and the chin beard below it.
// - Five-finger gloves on both palms (d16v-magician.js fingers).
//
// Framing: a profile picture, so the camera frames head + shoulders
// (target y 1.28, half-height 0.85) — the cap, curls, sunglasses, bare
// shoulders and tank top fill the square; the legs are cut off below the
// waist, like the Meta avatar thumbnail Mika sent.
//
// This is a static render of Astral-built geometry — not a generated image
// and not the live WebGL render. The live render still needs the browser
// (board + polygons); this PNG is the closest offline equivalent, for the
// Facebook profile picture (square, Mika framed).
//
// Usage: node render-mika-png.mjs [size] [outfile]
//   Defaults: 1024, ./mika-avatar-profile.png

import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  mikaAvatarParts, MIKA_COLORS, describe, partOpacity,
} from '../../games/astral-mika-avatar01.mjs';

const LIGHT = [0.38, 0.77, 0.5];
const norm = (a) => { const n = Math.hypot(...a) || 1; return a.map((v) => v / n); };
const sub = (a, b) => a.map((v, i) => v - b[i]);
const add = (a, b) => a.map((v, i) => v + b[i]);
const mul = (a, k) => a.map((v) => v * k);
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0],
];
const mean = (pts) => [0, 1, 2].map((i) => pts.reduce((s, p) => s + p[i], 0) / (pts.length || 1));
const hexRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const blend = (a, b, t) => a.map((n, i) => Math.max(0, Math.min(1, n * (1 - t) + b[i] * t)));

function facePoint(c, x, y, z, U, V, W) {
  return add(c, add(add(mul(U, x), mul(V, y)), mul(W, z)));
}

// --- D16V-style triangulation ----------------------------------------------
// Ellipsoid from a 36-point oval part. Returns {tris:[{v:[a,b,c], c:[r,g,b]}],
// frame:{c,rx,ry,rz,U,V,W}} so callers can add face details in the same frame.
export function ellipsoidTris(part, paintHex, trimHex = null, decorate = false, alpha = 1) {
  const pts = part.points;
  if (!pts || pts.length !== 36 || !pts.every((p) => p.length === 3)) return null;
  const c = mean(pts);
  const vx = sub(pts[0], c), vy = sub(pts[3], c), vz = sub(pts[15], c);
  const rx = Math.hypot(...vx), ry = Math.hypot(...vy), rz = Math.hypot(...vz);
  if (Math.min(rx, ry, rz) < 0.003 || Math.max(rx, ry, rz) > 8) return null;
  const U = norm(vx), V = norm(vy), W = norm(vz);
  const N = 12, T = 8;
  const paint = hexRgb(paintHex);
  const trim = trimHex ? hexRgb(trimHex) : paint;
  const sphere = (t, f) => facePoint(c,
    rx * Math.sin(t) * Math.cos(f), ry * Math.cos(t), rz * Math.sin(t) * Math.sin(f), U, V, W);
  const tris = [];
  for (let j = 0; j < T; j++) {
    for (let i = 0; i < N; i++) {
      const t0 = (Math.PI * j) / T, t1 = (Math.PI * (j + 1)) / T;
      const a = (i * 2 * Math.PI) / N, b = ((i + 1) * 2 * Math.PI) / N;
      const trimStripe = decorate && i % 6 === 0 && j > 1 && j < 7;
      const base = trimStripe ? trim : blend(paint, [0.1, 0.1, 0.12], 0.045 * (j % 3));
      const q0 = sphere(t0, a), q1 = sphere(t1, a), q2 = sphere(t1, b), q3 = sphere(t0, b);
      tris.push({ v: [q0, q1, q2], c: base, a: alpha }, { v: [q0, q2, q3], c: base, a: alpha });
    }
  }
  return { tris, frame: { c, rx, ry, rz, U, V, W } };
}

function diskTris(out, ctr, rx, ry, U, V, colorHex, n = 10, alpha = 1) {
  const co = hexRgb(colorHex);
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI * i) / n, b = (2 * Math.PI * (i + 1)) / n;
    const A = add(ctr, add(mul(U, rx * Math.cos(a)), mul(V, ry * Math.sin(a))));
    const B = add(ctr, add(mul(U, rx * Math.cos(b)), mul(V, ry * Math.sin(b))));
    out.push({ v: [ctr, A, B], c: co, a: alpha });
  }
}

function ribbonTris(out, arr, width, colorHex, U, V, alpha = 1) {
  const co = hexRgb(colorHex);
  for (let i = 0; i < arr.length - 1; i++) {
    const a = arr[i], b = arr[i + 1], d = sub(b, a);
    const normal = norm(add(
      mul(U, -d.reduce((s, x, k) => s + x * V[k], 0)),
      mul(V, d.reduce((s, x, k) => s + x * U[k], 0))));
    const k = mul(normal, width);
    out.push({ v: [add(a, k), sub(a, k), add(b, k)], c: co, a: alpha });
    out.push({ v: [sub(a, k), add(b, k), sub(b, k)], c: co, a: alpha });
  }
}

function fingersTris(out, palmPart, paintHex, alpha = 1) {
  const p = palmPart;
  if (p?.points?.length !== 36) return;
  const c = mean(p.points);
  const rx = Math.hypot(...sub(p.points[0], c));
  const ry = Math.hypot(...sub(p.points[3], c));
  const rz = Math.hypot(...sub(p.points[15], c));
  const U = norm(sub(p.points[0], c)), V = norm(sub(p.points[3], c)), W = norm(sub(p.points[15], c));
  const paint = hexRgb(paintHex);
  for (let i = 0; i < 5; i++) {
    const isThumb = i === 0, offset = isThumb ? -1.04 : (i - 2.25) * 0.44;
    const at = facePoint(c, rx * offset, ry * (isThumb ? -0.08 : -0.6), rz * 0.25, U, V, W);
    const end = facePoint(c, rx * (offset + (isThumb ? -0.3 : 0)), ry * (isThumb ? -0.72 : -1.62 - (i % 3) * 0.09), rz * 0.5, U, V, W);
    const a = add(at, mul(U, rx * 0.16)), b = sub(at, mul(U, rx * 0.16));
    const d = add(end, mul(U, rx * 0.13)), e = sub(end, mul(U, rx * 0.13));
    out.push({ v: [a, b, d], c: paint, a: alpha }, { v: [b, d, e], c: paint, a: alpha });
  }
}

// Hexagonal tube around each edge (AstralSkin tube layout). The tube
// radius follows the part's line width.
function tubeTris(part) {
  const radius = part.width ? Math.max(0.004, part.width) : 0.012;
  const alpha = partOpacity(part);
  const out = [];
  const co = hexRgb(part.color);
  const edges = part.edges || [];
  const pts = part.points || [];
  for (const [oi, si] of edges) {
    if (!pts[oi] || !pts[si]) continue;
    const e = norm(sub(pts[si], pts[oi]));
    const ref = Math.abs(e[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const i = norm(cross(e, ref)), cc = cross(e, i);
    const ringAt = (p) => Array.from({ length: 6 }, (_, k) => {
      const a = (k * Math.PI) / 3;
      return p.map((v, n) => v + radius * (i[n] * Math.cos(a) + cc[n] * Math.sin(a)));
    });
    const h = ringAt(pts[oi]), f = ringAt(pts[si]);
    for (let t = 0; t < 6; t++) {
      out.push({ v: [h[t], h[(t + 1) % 6], f[(t + 1) % 6]], c: co, a: alpha });
      out.push({ v: [h[t], f[(t + 1) % 6], f[t]], c: co, a: alpha });
    }
  }
  return out;
}

// Explicit skin faces (fan-triangulate quads).
function facesTris(part) {
  const out = [];
  const co = hexRgb(part.color);
  const alpha = partOpacity(part);
  const faces = part.skin?.faces || [];
  for (const face of faces) {
    if (!Array.isArray(face) || face.length < 3) continue;
    const vs = face.map((idx) => part.points[idx]).filter(Boolean);
    if (vs.length < 3) continue;
    for (let i = 1; i < vs.length - 1; i++) out.push({ v: [vs[0], vs[i], vs[i + 1]], c: co, a: alpha });
  }
  return out;
}

// Full triangle list for Mika's avatar, D16V-style.
export function mikaTriangles(parts) {
  const tris = [];
  const byName = (n) => parts.find((p) => p.name === n);
  let headFrame = null;
  for (const part of parts) {
    if (part.shape === 'sphere' && part.points?.length === 36) {
      const r = ellipsoidTris(part, part.color, null, false, partOpacity(part));
      if (!r) continue;
      tris.push(...r.tris);
      if (part.name === 'Mikan pää') headFrame = r.frame;
    } else if (part.shape === 'line') {
      tris.push(...tubeTris(part));
    } else if (part.skin?.layout === 'faces') {
      tris.push(...facesTris(part));
    }
  }
  // Face details (d16v-magician.js polygons() style): eyebrows above the
  // sunglasses and a small smile below the nose. No eye disks — the dark
  // sunglasses (filled lens discs in the module) cover the eyes.
  if (headFrame) {
    const { c, rx, ry, rz, U, V, W } = headFrame;
    const loc = (x, y, z) => facePoint(c, x * rx, y * ry, z * rz, U, V, W);
    const dark = MIKA_COLORS.hair;
    for (const side of [-1, 1]) {
      ribbonTris(tris,
        [loc(side * 0.22, 0.48, 0.91), loc(side * 0.43, 0.55, 0.91), loc(side * 0.66, 0.49, 0.90)],
        rx * 0.026, dark, U, V);
    }
    ribbonTris(tris,
      [loc(-0.43, -0.43, 0.91), loc(-0.20, -0.52, 0.98), loc(0, -0.54, 0.99), loc(0.20, -0.52, 0.98), loc(0.43, -0.43, 0.91)],
      rx * 0.035, MIKA_COLORS.smile, U, V);
  }
  // Five-finger gloves on both palms.
  for (const n of ['Oikea kämmen', 'Vasen kämmen']) {
    const p = byName(n);
    if (p) fingersTris(tris, p, MIKA_COLORS.skin);
  }
  return tris;
}

// --- Software rasterizer (orthographic, painter's algorithm) --------------
export function renderMika({ size = 1024 } = {}) {
  const parts = mikaAvatarParts();
  const tris = mikaTriangles(parts);
  // Camera: 3/4 view from front-right-above, framed on head + shoulders
  // (a profile picture). Figure spans y[0, ~1.93]; the frame covers
  // roughly y[0.43, 2.13], so the cap, curls, sunglasses, bare shoulders
  // and tank top fill the square and the legs are cut below the waist.
  const eye = [0.55, 1.35, 2.6], target = [0.05, 1.28, 0.15], up = [0, 1, 0];
  const fwd = norm(sub(target, eye));
  const right = norm(cross(fwd, up));
  const upV = cross(right, fwd);
  const halfH = 0.85;
  const project = (p) => {
    const d = sub(p, eye);
    const x = dot(d, right), y = dot(d, upV), z = dot(d, fwd);
    return [
      ((x / halfH) * 0.5 + 0.5) * size,
      ((0.5 - (y / halfH) * 0.5)) * size,
      z,
    ];
  };
  // Shade + project + sort far-to-near.
  const shaded = [];
  for (const t of tris) {
    const [a, b, c] = t.v;
    const n = norm(cross(sub(b, a), sub(c, a)));
    if (Math.hypot(...n) < 1e-9) continue;
    const l = 0.55 + 0.45 * Math.abs(dot(n, LIGHT));
    const col = t.c.map((v) => Math.max(0, Math.min(1, v * l)));
    const pa = project(a), pb = project(b), pc = project(c);
    shaded.push({ p: [pa, pb, pc], c: col, a: Number.isFinite(t.a) ? t.a : 1, depth: (pa[2] + pb[2] + pc[2]) / 3 });
  }
  shaded.sort((a, b) => b.depth - a.depth);
  const buf = new Uint8Array(size * size * 4); // transparent background
  const edge = (a, b, p) => (p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0]);
  let drawn = 0;
  for (const t of shaded) {
    const [a, b, c] = t.p;
    const minX = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0])));
    const maxX = Math.min(size - 1, Math.ceil(Math.max(a[0], b[0], c[0])));
    const minY = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1])));
    const maxY = Math.min(size - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
    const area = edge(a, b, c);
    if (Math.abs(area) < 1e-9) continue;
    const [r, g, bl] = t.c.map((v) => Math.round(v * 255));
    const sa = Number.isFinite(t.a) ? t.a : 1;
    if (sa <= 0) continue;
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const w0 = edge(b, c, [x + 0.5, y + 0.5]);
        const w1 = edge(c, a, [x + 0.5, y + 0.5]);
        const w2 = edge(a, b, [x + 0.5, y + 0.5]);
        if ((w0 >= 0 && w1 >= 0 && w2 >= 0) || (w0 <= 0 && w1 <= 0 && w2 <= 0)) {
          const idx = (y * size + x) * 4;
          // Source-over ("over") compositing: the translucent head blends
          // over whatever is already drawn behind it (back of the head,
          // back hair, background). Same blend as the live board
          // (SRC_ALPHA / ONE_MINUS_SRC_ALPHA).
          const da = buf[idx + 3] / 255;
          const oa = sa + da * (1 - sa);
          if (oa <= 0) continue;
          buf[idx] = Math.round((r * sa + buf[idx] * da * (1 - sa)) / oa);
          buf[idx + 1] = Math.round((g * sa + buf[idx + 1] * da * (1 - sa)) / oa);
          buf[idx + 2] = Math.round((bl * sa + buf[idx + 2] * da * (1 - sa)) / oa);
          buf[idx + 3] = Math.round(oa * 255);
          drawn++;
        }
      }
    }
  }
  let opaque = 0, translucent = 0;
  for (let i = 3; i < buf.length; i += 4) {
    if (buf[i] > 0) opaque++;
    if (buf[i] > 0 && buf[i] < 255) translucent++;
  }
  return { png: encodePng(size, size, buf), size, triangles: shaded.length, drawn, opaque, translucent, parts: describe(parts) };
}

// --- Minimal PNG encoder (node:zlib, colour type 6 RGBA) ------------------
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const out = Buffer.alloc(8 + data.length + 4);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length);
  return out;
}
export function encodePng(width, height, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    raw[y * (1 + width * 4)] = 0;
    Buffer.from(rgba.buffer, rgba.byteOffset + y * width * 4, width * 4)
      .copy(raw, y * (1 + width * 4) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([signature, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

// --- CLI -------------------------------------------------------------------
const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const size = Number(process.argv[2]) || 1024;
  const outPath = process.argv[3] || join(dirname(fileURLToPath(import.meta.url)), 'mika-avatar-profile.png');
  const result = renderMika({ size });
  writeFileSync(outPath, result.png);
  console.log(JSON.stringify({
    out: outPath, bytes: result.png.length, size: result.size,
    triangles: result.triangles, drawnPixels: result.drawn, opaquePixels: result.opaque,
    translucentPixels: result.translucent,
    parts: result.parts.parts, points: result.parts.points,
  }, null, 2));
}
