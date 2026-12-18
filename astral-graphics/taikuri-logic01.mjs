/**
 * Taikurin pelattava 3D-esikatselu — puhdas logiikka (ei DOMia, ei Babylonia).
 *
 * Tätä käyttää astral-graphics/main-taikuri-demo.mjs (Babylon-renderöinti)
 * ja astral-graphics/main-taikuri-demo.test.mjs (node-testit).
 * Kaikki koordinaatit ovat taikurin paikallisessa kehyksessä, ellei
 * toisin sanota: +X oikea, +Y ylös, +Z eteen (kasvot +Z), yksikkö = metri,
 * origo jalkojen alla maassa.
 */

const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, k) => a.map((v) => v * k);
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const len = (a) => Math.hypot(...a);
const norm = (a) => {
  const l = Math.hypot(...a) || 1;
  return a.map((v) => v / l);
};
const mean = (pts) => {
  const s = [0, 0, 0];
  for (const p of pts) for (let i = 0; i < 3; i++) s[i] += p[i];
  return s.map((v) => v / pts.length);
};
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => {
  x = clamp01(x);
  return x * x * (3 - 2 * x);
};

/** Kiertomatriisi (sarakkeet U,V,W) -> kvaternio [x,y,z,w]. */
export function quaternionFromBasis(U, V, W) {
  const m00 = U[0], m01 = V[0], m02 = W[0];
  const m10 = U[1], m11 = V[1], m12 = W[1];
  const m20 = U[2], m21 = V[2], m22 = W[2];
  const tr = m00 + m11 + m22;
  let x, y, z, w;
  if (tr > 0) {
    const s = Math.sqrt(tr + 1) * 2;
    w = s / 4; x = (m21 - m12) / s; y = (m02 - m20) / s; z = (m10 - m01) / s;
  } else if (m00 > m11 && m00 > m22) {
    const s = Math.sqrt(1 + m00 - m11 - m22) * 2;
    w = (m21 - m12) / s; x = s / 4; y = (m01 + m10) / s; z = (m02 + m20) / s;
  } else if (m11 > m22) {
    const s = Math.sqrt(1 + m11 - m00 - m22) * 2;
    w = (m02 - m20) / s; x = (m01 + m10) / s; y = s / 4; z = (m12 + m21) / s;
  } else {
    const s = Math.sqrt(1 + m22 - m00 - m11) * 2;
    w = (m10 - m01) / s; x = (m02 + m20) / s; y = (m12 + m21) / s; z = s / 4;
  }
  return [x, y, z, w];
}

/** Kvaternio, joka kiertää +Y-akselin suuntaan dir. */
export function quaternionFromYTo(dir) {
  const d = norm(dir);
  const y = [0, 1, 0];
  const axis = cross(y, d);
  const s = len(axis);
  if (s < 1e-9) return d[1] >= 0 ? [0, 0, 0, 1] : [1, 0, 0, 0];
  const a = norm(axis);
  const ang = Math.acos(Math.max(-1, Math.min(1, dot(y, d))));
  const h = Math.sin(ang / 2);
  return [a[0] * h, a[1] * h, a[2] * h, Math.cos(ang / 2)];
}

/**
 * Pallo-osan kehys pisteistä: keskipiste, säteet ja orientaatio.
 * 36 pisteen ovaali (taikuri): akselit indekseissä 0, 3, 15.
 * 48 pisteen ovaali (pupu): akselit indekseissä 0, 4, 20.
 * Muille pistemäärille palataan laatikkoon (akselit = koordinaattiakselit).
 */
export function sphereFrame(points) {
  const c = mean(points);
  let idx;
  if (points.length === 48) idx = [0, 4, 20];
  else if (points.length === 36) idx = [0, 3, 15];
  else {
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (const p of points) for (let i = 0; i < 3; i++) { mn[i] = Math.min(mn[i], p[i]); mx[i] = Math.max(mx[i], p[i]); }
    const radii = mx.map((v, i) => (v - mn[i]) / 2);
    return { center: c, radii, quat: [0, 0, 0, 1] };
  }
  const U = norm(sub(points[idx[0]], c));
  const Vv = norm(sub(points[idx[1]], c));
  const W = norm(sub(points[idx[2]], c));
  const radii = idx.map((i) => len(sub(points[i], c)));
  return { center: c, radii, quat: quaternionFromBasis(U, Vv, W) };
}

/** 2 pisteen viivan kehys: keskipiste, suunta, pituus. */
export function lineFrame(points) {
  const mid = mean(points);
  const dir = norm(sub(points[1], points[0]));
  return { mid, dir, length: len(sub(points[1], points[0])) };
}

/** Osien syvä kopio (pisteet kopioidaan, jotta pose voi muokata niitä). */
export function cloneParts(parts) {
  return parts.map((p) => ({ ...p, points: p.points.map((q) => q.slice()) }));
}

/**
 * Rakenna pelattava taikuri mallimoduuleista.
 * model = { A08a, D16ZB, D16W, City } (window-globaalit).
 * Palauttaa { wizard (104 osaa), hat, rabbit }.
 */
export function buildWizard(model) {
  const base = model.A08a.magician();
  const full = model.D16ZB.makeParts(base);
  const fingers = model.D16W.fingers(full);
  const wizard = [...full, ...fingers];
  const hat = model.A08a.hat();
  const rabbit = model.City.rabbit(false);
  return { wizard, hat, rabbit };
}

/** Hatun paikka taikurin paikallisessa kehyksessä, kun se on päässä. */
export function hatOnHeadOffset(wizard, hat) {
  const head = wizard.find((p) => p.name === 'Taikurin pää');
  const headTop = Math.max(...head.points.map((p) => p[1]));
  const brim = hat.find((p) => p.name === 'Hatun lieri');
  const brimY = brim.points.reduce((s, p) => s + p[1], 0) / brim.points.length;
  return [0, headTop - brimY, 0];
}

/**
 * Hatun kiinteät osat: mallin hattu on viivapiirros (renkaat + kyljet),
 * joten pelattavassa esikatselussa se rakennetaan renkaiden säteistä
 * kiinteäksi: lieri (litteä kiekko), kruunu (sylinteri) ja nauha.
 * Palauttaa [{ kind, center, radius, height, color }].
 */
export function hatSolids(hat) {
  const ring = (name) => hat.find((p) => p.name === name);
  const ringRadius = (part) => {
    const c = mean(part.points);
    return Math.max(...part.points.map((p) => Math.hypot(p[0] - c[0], p[2] - c[2])));
  };
  const ringY = (part) => part.points.reduce((s, p) => s + p[1], 0) / part.points.length;
  const brim = ring('Hatun lieri'), crown = ring('Hatun kruunu'), top = ring('Hatun reuna'), band = ring('Hatun nauha');
  const brimY = ringY(brim), topY = ringY(top);
  return [
    { kind: 'disc', center: [0, brimY, 0], radius: ringRadius(brim), height: 0.012, color: brim.color },
    { kind: 'cylinder', center: [0, (brimY + topY) / 2, 0], radius: ringRadius(crown), height: topY - brimY, color: crown.color },
    { kind: 'cylinder', center: [0, ringY(band), 0], radius: ringRadius(band), height: 0.03, color: band.color },
  ];
}

/** Hattutempun vaiheet: t sekunteina, kesto 3.5 s. */
export function trickMix(t) {
  return {
    armUp: smooth(t / 0.8),
    hatToHand: smooth((t - 0.2) / 0.6),
    rabbitOut: smooth((t - 1.0) / 0.6),
    rabbitHop: smooth((t - 1.6) / 1.0),
    hatBack: smooth((t - 2.6) / 0.9),
    done: t >= 3.5,
  };
}

/**
 * Taikurin liike: input on maailman koordinaateissa (x = oikea, z = eteen),
 * -1..1. Palauttaa uuden tilan { x, z, yaw, moving }.
 */
export function moveWizard(state, input, dt) {
  const speed = 2.2;
  const mag = Math.hypot(input.x, input.z);
  if (mag < 0.05) return { ...state, moving: false };
  const nx = input.x / Math.max(1, mag);
  const nz = input.z / Math.max(1, mag);
  const step = Math.min(mag, 1) * speed * dt;
  const x = state.x + nx * step;
  const z = state.z + nz * step;
  const targetYaw = Math.atan2(nx, nz);
  let dy = targetYaw - state.yaw;
  while (dy > Math.PI) dy -= 2 * Math.PI;
  while (dy < -Math.PI) dy += 2 * Math.PI;
  const yaw = state.yaw + Math.max(-6 * dt, Math.min(6 * dt, dy));
  return { x, z, yaw, moving: true };
}

export const _vec = { add, sub, mul, dot, cross, len, norm, mean, clamp01, smooth };
