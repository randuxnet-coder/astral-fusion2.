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
  // Säilytä kaikki tilan kentät (mode/tramKey/seat): ilman levitystä
  // kartan wiz menetti mode-kenttänsä ensimmäisellä askeleella ja
  // `wiz.mode === "walk"` ei enää koskaan toteutunut — joystick ja
  // näppäimet liikuttivat taikuria vain yhden ruudun (selaintarkistus
  // 2026-12-18: 30+ painallusta ja 11 joystick-vetoa, 0 m).
  return { ...state, x, z, yaw, moving: true };
}

/** Kierto X-akselin ympäri (mallin kehys: +X oikea, +Z eteen). */
const rotX = (p, pivot, deg) => {
  const r = (deg * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
  const x = p[0] - pivot[0], y = p[1] - pivot[1], z = p[2] - pivot[2];
  return [pivot[0] + x, pivot[1] + y * c - z * s, pivot[2] + y * s + z * c];
};

/** Kierto Z-akselin ympäri (sivusuunnan kierto: käsi sivulta ylös). */
const rotZ = (p, pivot, deg) => {
  const r = (deg * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
  const x = p[0] - pivot[0], y = p[1] - pivot[1], z = p[2] - pivot[2];
  return [pivot[0] + x * c - y * s, pivot[1] + x * s + y * c, pivot[2] + z];
};

/**
 * Kengän osat (kenkä + mahdollinen saappaan kultareuna, Taikuri 3.0):
 * reuna seuraa kenkää joka asennossa (kävely/istuminen/kiipeäminen),
 * muuten kultarengas jäisi leijumaan kengän vanhalle paikalle.
 * V1:llä reunaa ei ole, joten palautuu pelkkä kenkä.
 */
export function shoeMembers(parts, side) {
  if (!Array.isArray(parts)) return [];
  const byName = (n) => parts.find((p) => p.name === n);
  return [byName(side + ' kenkä'), byName(side + ' saappaan reuna')].filter(Boolean);
}

/**
 * Istuma-asento ratikkaan (ja muille penkeille): reidet eteen vaakaan,
 * polvet koukkuun niin että sääret osoittavat alas. Vartalo ei laske —
 * taikurin lonkka on seistessä ~0,48 m, penkin pinta ~0,45 m lattian
 * yläpuolella, joten istuminen on lähinnä jalkojen asento. Jalat jäävät
 * hieman roikkumaan (sääri on lyhyt), viitta peittää ne enimmäkseen.
 * Muokkaa osat paikallaan (mallin kehys) ja palauttaa ne.
 */
export function sitPose(parts) {
  const byName = (n) => parts.find((p) => p.name === n);
  for (const side of ['Oikea', 'Vasen']) {
    const leg = byName(side + ' jalka');
    const thigh = byName(side + ' reisi');
    const shin = byName(side + ' sääri');
    if (!leg?.points?.length || !thigh?.points?.length || !shin?.points?.length) continue;
    const hip = leg.points[0];
    // Polvi: luurangan keskipiste (3 pistettä) tai lonkan ja nilkan
    // keskipiste (2 pistettä) — sama käytäntö kuin human-joints01d6.
    const knee = leg.points.length >= 3
      ? leg.points[1]
      : leg.points[0].map((v, i) => (v + leg.points[leg.points.length - 1][i]) / 2);
    // 1) Reisi + sääri + kenkä eteen lonkan ympäri (-90° X:n ympäri).
    for (const p of [thigh, shin, ...shoeMembers(parts, side), leg]) {
      if (!p?.points?.length) continue;
      p.points = p.points.map((q) => rotX(q, hip, -90));
    }
    // 2) Sääri + kenkä alas uuden polven ympäri (+90° X:n ympäri).
    // Polven uusi paikka on lonkan ympäri kierretyn polven paikka:
    const kneeNow = rotX(knee, hip, -90);
    for (const p of [shin, ...shoeMembers(parts, side)]) {
      if (!p?.points?.length) continue;
      p.points = p.points.map((q) => rotX(q, kneeNow, 90));
    }
    // Luurangan nilkka seuraa polven koukistusta.
    if (leg.points.length >= 3) {
      leg.points[2] = rotX(leg.points[2], kneeNow, 90);
    } else if (leg.points.length === 2) {
      leg.points[1] = rotX(leg.points[1], kneeNow, 90);
    }
  }
  return parts;
}

/**
 * Kävelyanimaatio (2026-12-18, Mika: "tässä versiossa on vähintään se
 * kävelyanimaatio" + nopeus joystickin vedon mukaan).
 *
 * Nopeus tulee jo joystickin vedosta: moveWizard kulkee
 * min(mag, 1) * 2.2 m/s, missä mag on vedon suuruus (0-1) — pieni veto
 * on hidas kävely, täysi veto 2,2 m/s. Tämä funktio tekee askeleet:
 * reidet heiluvat vuorotellen eteen/taakse lonkan ympäri, polvi
 * koukistuu eteenpäin heilahtaessa, kädet heiluvat vastatahtiin.
 * Sama kaksivaiheinen kierto kuin sitPose (reisi lonkasta, sääri
 * uudesta polvesta) — viitta peittää reidet, joten näkyvin osa on
 * säärien ja kenkien askel + pomppu.
 *
 * Vaihe (phase) etenee MATKAN mukaan, ei ajan — muuten jalat
 * liukuvat maata vasten. Yksi askel = π vaihetta, askelpituus 0,6 m.
 * Amplitudi (amp, 0-1) skaalaa askeleen nopeuden mukaan: pieni veto
 * on pieni askel, täysi veto täysi askel. amp 0 = ei liikettä.
 * Muokkaa osat paikallaan ja palauttaa ne.
 */
export function walkPose(parts, phase, amp = 1) {
  if (!Array.isArray(parts) || !Number.isFinite(phase) || !Number.isFinite(amp) || amp <= 0) return parts;
  const a = Math.max(0, Math.min(1, amp));
  const byName = (n) => parts.find((p) => p.name === n);
  const mean = (pts) => pts.reduce((s, p) => s.map((v, i) => v + p[i] / pts.length), [0, 0, 0]);
  for (const [side, offset] of [['Oikea', 0], ['Vasen', Math.PI]]) {
    const ph = phase + offset;
    const leg = byName(side + ' jalka');
    const thigh = byName(side + ' reisi');
    const shin = byName(side + ' sääri');
    const shoe = byName(side + ' kenkä');
    if (!leg?.points?.length || !thigh?.points?.length || !shin?.points?.length) continue;
    const hip = leg.points[0];
    const knee = leg.points.length >= 3
      ? leg.points[1]
      : leg.points[0].map((v, i) => (v + leg.points[leg.points.length - 1][i]) / 2);
    // 1) Reisi + sääri + kenkä eteen/taakse lonkan ympäri.
    // Eteen = negatiivinen (kuten sitPose: -90° vei reiden eteen).
    const thighDeg = -25 * a * Math.sin(ph);
    for (const p of [thigh, shin, ...shoeMembers(parts, side), leg]) {
      if (!p?.points?.length) continue;
      p.points = p.points.map((q) => rotX(q, hip, thighDeg));
    }
    // 2) Sääri + kenkä: polvi koukistuu eteenpäin heilahtaessa
    // (jalka ilmassa), suoristuu kun jalka painuu maahan.
    const kneeDeg = 30 * a * Math.max(0, Math.cos(ph));
    const kneeNow = rotX(knee, hip, thighDeg);
    for (const p of [shin, ...shoeMembers(parts, side)]) {
      if (!p?.points?.length) continue;
      p.points = p.points.map((q) => rotX(q, kneeNow, kneeDeg));
    }
    if (leg.points.length >= 3) {
      leg.points[2] = rotX(leg.points[2], kneeNow, kneeDeg);
    } else if (leg.points.length === 2) {
      leg.points[1] = rotX(leg.points[1], kneeNow, kneeDeg);
    }
    // Kädet vastatahtiin (sama olkapään nivel kuin D16V:ssä:
    // kyynärpään pallo peilataan olkavarren keskipisteen yli).
    const upper = byName(side + ' olkavarsi');
    const elbowBall = byName(side + ' kyynärpää');
    const forearm = byName(side + ' kyynärvarsi');
    const palm = byName(side + ' kämmen');
    if (!upper?.points?.length) continue;
    const elbowJoint = elbowBall?.points?.length ? mean(elbowBall.points) : upper.points[upper.points.length - 1];
    const upperCentre = mean(upper.points);
    const pivot = upperCentre.map((v, i) => 2 * v - elbowJoint[i]);
    const armDeg = -8 * a * Math.sin(ph + Math.PI);
    const members = [upper, elbowBall, forearm, palm,
      ...parts.filter((p) => p.name === side + ' kalvosin · D16ZB')];
    for (const m of members.filter(Boolean)) {
      if (!m.points?.length) continue;
      m.points = m.points.map((q) => rotX(q, pivot, armDeg));
    }
  }
  return parts;
}
/**
 * Nosturin paikka (Mika 2027-01-02: siirto kaivurin viereen
 * torin lounaiskulmaan): maston keskipiste (-45, 30) — sama
 * kuin SenaatintoriPreset.mjs buildCrane (x, z). Kaikki alla
 * olevat nosturimitat johdetaan tästä yhdestä parista, jotta
 * paikka on yhdessä paikassa (aiemmin (152, 69,5), jolloin
 * jokainen mitta oli oma literaalinsa).
 */
export const CRANE_BASE = Object.freeze({ x: -45, z: 30 });

/**
 * Nosturin tikkaat + tasanne (taikurin kiipeäminen, Mika 2026-12-18).
 * Mitat kirjastosta (SenaatintoriPreset.mjs buildCrane):
 * tikkaat maston pohjoissivulla (eteläsivu on kyltin peittämä),
 * tasanne ohjaamon pohjoispuolella, pinta ohjaamon lattian tasolla.
 */
export const CRANE_LADDER = Object.freeze({
  x: CRANE_BASE.x, z: CRANE_BASE.z - 1.22, y0: 0.8, y1: 40.25, rungStep: 0.35,
});
export const CRANE_PLATFORM = Object.freeze({
  x0: CRANE_BASE.x - 1.5, x1: CRANE_BASE.x + 0.5,
  z0: CRANE_BASE.z - 3.5, z1: CRANE_BASE.z - 1, y: 40.25,
});
/**
 * "Kävele nosturille" -napin kohde: tikkaiden luo 3 m mastosta
 * pohjoiseen (1,78 m tikkaista, kiipeämisetäisyys 2,5 m).
 * Yksivaiheinen 2027-01-02 lähtien: nosturi on nyt torin
 * lounaiskulmassa avoimella aukiolla, joten reititin
 * (wizardReitti) kiertää esteet eikä kaksivaiheista
 * kadun-suun kiertotietä enää tarvita (aiemmin (152, 66,5)
 * kadun suun (65, 69) kautta, kun nosturi oli kaakossa
 * korttelien takana).
 */
export const CRANE_WALK_TARGET = Object.freeze({
  x: CRANE_BASE.x, z: CRANE_BASE.z - 3,
});
export const CLIMB_SPEED_M_S = 1.0;
export const CLIMB_START_DISTANCE_M = 2.5;

/**
 * Ohjaamon ovi + istuin (Mika 2026-12-18: sisustus ja sisäänmeno).
 * Ovi on ohjaamon pohjoissivun länsipuolella (tasanteen puolella),
 * istuin ohjaamon keskellä kasvot itään puomille/kuormalle päin
 * (yaw π/2, +X). Ohjaamo on maston päällä keskellä, joten istuin
 * on ristikon sisällä — sisään/ulos napsautuksella oven kautta.
 * Istuimen korkeus: istuinpinta 0,5 m ohjaamon lattian (40,25)
 * yläpuolella, kuten ratikan penkki (1,4 − 0,9); istuva taikurin
 * silmä on ~1,57 m lattian yläpuolella, lasin (25,45–27,55)
 * yläosassa. Poistuminen tasanteelle oven eteen, kasvot
 * pohjoiseen torille päin.
 */
export const CRANE_CAB = Object.freeze({
  doorX: CRANE_BASE.x - 0.75, doorZ: CRANE_BASE.z - 1.47, enterDistanceM: 1.0,
  seatX: CRANE_BASE.x, seatZ: CRANE_BASE.z, seatYaw: Math.PI / 2, floorY: 40.25,
  exitX: CRANE_BASE.x - 0.75, exitZ: CRANE_BASE.z - 2, exitYaw: Math.PI,
});

export function isCabDoorNear(x, z, door = CRANE_CAB) {
  return Math.hypot(door.doorX - x, door.doorZ - z) <= CRANE_CAB.enterDistanceM;
}

/**
 * Nosturin kääntyminen (Mika 2026-12-19: "se nostin pitäisi
 * saada kääntymään"): maston päällä oleva yläosa (ohjaamo,
 * puomi, vastapuomi, huippu + vetotangot, koukku/kuorma)
 * kääntyy maston pystyakselin (CRANE_BASE) ympäri yhtenä
 * kokonaisuutena. Kääntö on hidasta, kuten oikeassa kurjessa
 * (täysi kierros ~25 s). Ohjaamoa ohjataan istuimelta (A/D,
 * joystickin vaakaveto, napit) — taikuri kääntyy mukana ja
 * POV-katse seuraa istuimen suuntaa. Ovi kiertää ohjaamon
 * mukana: sisään pääsee vain, kun ovi on tasanteen äärellä;
 * ulos pääsee vain, kun ohjaamo on käännetty takaisin
 * (ovi tasanteelle päin, ±20°), ettei taikuri astuisi
 * tyhjyyteen oven ollessa toisella puolella.
 */
export const CRANE_PIVOT = Object.freeze({ x: CRANE_BASE.x, z: CRANE_BASE.z });
export const CRANE_SLEW_SPEED_RAD_S = 0.25; // täysi kierros 2π/0,25 ≈ 25 s
export const CRANE_SLEW_ALIGN_RAD = 0.35; // ulosmeno sallittu: |kääntö| ≤ ~20°

export function wrapAngle(a) {
  let w = a % (2 * Math.PI);
  if (w > Math.PI) w -= 2 * Math.PI;
  if (w <= -Math.PI) w += 2 * Math.PI;
  return w;
}

/** Kääntöaskel: input -1..1 (negatiivinen = vastapäivään), dt s. */
export function slewStep(angle, input, dt) {
  const u = Math.max(-1, Math.min(1, input ?? 0));
  return wrapAngle(angle + u * CRANE_SLEW_SPEED_RAD_S * dt);
}

/** Oven maailmanpaikka käännön jälkeen (kierto maston akselin ympäri). */
export function craneDoorAt(slew) {
  const dx = CRANE_CAB.doorX - CRANE_PIVOT.x;
  const dz = CRANE_CAB.doorZ - CRANE_PIVOT.z;
  const c = Math.cos(slew), s = Math.sin(slew);
  return { doorX: CRANE_PIVOT.x + dx * c + dz * s, doorZ: CRANE_PIVOT.z - dx * s + dz * c };
}

/** Onko ohjaamo käännetty takaisin niin, että ovi on tasanteella. */
export function isCraneAligned(slew) {
  return Math.abs(wrapAngle(slew)) <= CRANE_SLEW_ALIGN_RAD;
}

/**
 * Kääntyvän yläosan pisteen maailmanpaikka käännön jälkeen
 * (kierto maston akselin ympäri — sama kaava kuin craneDoorAt,
 * selaimessa varmistettu 2026-12-19). `local` on pisteen paikka
 * käännön 0 asennossa (kirjaston koordinaatit).
 */
export function craneTopPointAt(local, slew) {
  const dx = local[0] - CRANE_PIVOT.x;
  const dz = local[2] - CRANE_PIVOT.z;
  const c = Math.cos(slew), s = Math.sin(slew);
  return [CRANE_PIVOT.x + dx * c + dz * s, local[1], CRANE_PIVOT.z - dx * s + dz * c];
}

/**
 * Koukun nosto/lasku (Mika 2026-12-23: kurki taikurin ohjaamaksi
 * työkaluksi). Mitat kirjastosta (SenaatintoriPreset.mjs buildCrane):
 * vaunu (CRANE_BASE.x + 14,5, 42,9, CRANE_BASE.z), alapinta 42,65; vaijerit y 35,35–42,65
 * (pituus 7,3 m); koukkuplokki keskipiste 34,9 (1,0 m korkea),
 * kaaren alin kohta 33,17; kuorma keskipiste 31,9 (2,0 m korkea,
 * pohja 30,9 — plokin keskeltä kuorman pohjaan 4,0 m).
 * Rajat: alas niin, että kuorman pohja koskettaa maata (plokki 4,0 m);
 * ylös niin, että plokin yläreuna (42,5) jää vaunun alapinnan
 * (42,65) alle — koukku ei nouse vaunun yläpuolelle. Nopeus 1,0 m/s
 * kuten kiipeäminen (hidas, kuten oikea kurki).
 */
export const CRANE_HOOK = Object.freeze({
  trolleyX: CRANE_BASE.x + 14.5, trolleyZ: CRANE_BASE.z,
  cableTopY: 42.65, cableLen: 7.3,
  hookY0: 34.9, loadY0: 31.9, loadDropM: 3.0,
  hookMinY: 4.0, hookMaxY: 42.0,
});
export const CRANE_TROLLEY = Object.freeze({ minOffsetM: -12, maxOffsetM: 31, initialOffsetM: 0 });

/** Puomikelkan liukusäätimen arvo (metriä nykyisestä sijainnista), rajattuna kiskon päihin. */
export function craneTrolleyOffset(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return CRANE_TROLLEY.initialOffsetM;
  return Math.max(CRANE_TROLLEY.minOffsetM, Math.min(CRANE_TROLLEY.maxOffsetM, n));
}

export const CRANE_HOOK_SPEED_M_S = 1.0;

/** Koukkuaskel: input -1..1 (positiivinen = ylös), dt s; rajat pitävät. */
export function hookStep(y, input, dt) {
  const u = Math.max(-1, Math.min(1, input ?? 0));
  const next = y + u * CRANE_HOOK_SPEED_M_S * dt;
  return Math.max(CRANE_HOOK.hookMinY, Math.min(CRANE_HOOK.hookMaxY, next));
}

/** Kuorman keskipisteen korkeus koukun korkeudesta (kuorma roikkuu kiinni). */
export function hookLoadY(hookY) {
  return hookY - CRANE_HOOK.loadDropM;
}

/**
 * Ohjaamon ohjainsauvojen kallistus (rad, kantapisteen ympäri):
 * vasen tikku = kääntö (sivulle: negatiivinen = vasemmalle),
 * oikea tikku = koukku (eteen/taakse: positiivinen = veto taakse
 * = koukku ylös, kuten oikean kurjen ohjaimessa). Maksimi ~20°,
 * jotta tikku näkyy selvästi mutta ei kaadu konsolin läpi.
 */
export const CAB_STICK_MAX_TILT_RAD = 0.35;
export function cabStickTilts(slewInput, hookInput) {
  const clamp = (v) => Math.max(-1, Math.min(1, v ?? 0));
  return {
    left: clamp(slewInput) * CAB_STICK_MAX_TILT_RAD,
    right: clamp(hookInput) * CAB_STICK_MAX_TILT_RAD,
  };
}

export function isOnCranePlatform(x, z) {
  return x >= CRANE_PLATFORM.x0 && x <= CRANE_PLATFORM.x1
    && z >= CRANE_PLATFORM.z0 && z <= CRANE_PLATFORM.z1;
}

/**
 * Kiipeäminen tikkailla: input.up -1..1 (positiivinen = ylös).
 * Tila { x, z, y, climbPhase, moving }; x/z pysyvät tikkailla, y
 * liikkuu maasta (0,06) yläpäähän (y1); alas mentäessä alapää
 * on kiskojen alapää (y0). Vaihe etenee kiivetyn matkan mukaan
 * (yksi askelma = π, kuten walkPose: yksi askel = π).
 * Palauttaa uuden tilan + { atTop, atBottom }.
 */
export function climbStep(state, input, dt) {
  const up = Math.max(-1, Math.min(1, input?.up ?? 0));
  if (Math.abs(up) < 0.05) return { ...state, moving: false, atTop: false, atBottom: false };
  const dy = up * CLIMB_SPEED_M_S * dt;
  // Yläraja vain noustessa, alaraja vain laskiessa. Lähtö on maan
  // tasolla (y 0,06), tikkaiden alapään (y0 0,8) alapuolella, joten
  // alarajan pakotus nousun alussa napsauttaisi y:n 0,8:aan ja
  // atBottom (y <= y0) laukeaisi heti ensimmäisellä askeleella —
  // demo vaihtaisi tilan takaisin walk-tilaan ennen kuin
  // kiipeäminen alkaakaan (selaintarkistus 2026-12-18: yksi
  // W-painallus tikkailla → mode walk, y 0,06).
  const y = up > 0
    ? Math.min(CRANE_LADDER.y1, state.y + dy)
    : Math.max(CRANE_LADDER.y0, state.y + dy);
  const climbPhase = (state.climbPhase || 0) + (Math.PI / CRANE_LADDER.rungStep) * Math.abs(dy);
  return {
    ...state,
    x: CRANE_LADDER.x, z: CRANE_LADDER.z, y, climbPhase, moving: true,
    atTop: y >= CRANE_LADDER.y1,
    atBottom: up < 0 && y <= CRANE_LADDER.y0,
  };
}

/**
 * Kiipeämisasento: kädet kurkottavat vuorotellen ylös (toinen
 * korkeammalla, tarttumassa seuraavaan askelmaan), jalat astuvat
 * vuorotellen askelmalle (reisi eteen, polvi koukkuun). Käsi ei nouse
 * pelkällä X-kierrolla pään yläpuolelle — olkavarsi osoittaa
 * sivulle-alas, joten sen Y-Z-säde on vain ~0,29 m — vaan käsi
 * nostetaan Z-kierrolla sivulta ylös (olkapään nivel on y 1,18 m,
 * käden pituus ~0,48 m, joten suoraan ylös nostettuna kämmen on
 * ~1,65 m) ja kallistetaan sitten X-kierrolla eteen tikkaita kohti.
 * Sama kaksivaiheinen kierto jaloissa kuin walkPose/sitPose.
 * Muokkaa osat paikallaan.
 */
export function climbPose(parts, phase) {
  if (!Array.isArray(parts) || !Number.isFinite(phase)) return parts;
  const byName = (n) => parts.find((p) => p.name === n);
  const mean = (pts) => pts.reduce((s, p) => s.map((v, i) => v + p[i] / pts.length), [0, 0, 0]);
  for (const [side, offset] of [['Oikea', 0], ['Vasen', Math.PI]]) {
    const ph = phase + offset;
    const leg = byName(side + ' jalka');
    const thigh = byName(side + ' reisi');
    const shin = byName(side + ' sääri');
    const shoe = byName(side + ' kenkä');
    if (leg?.points?.length && thigh?.points?.length && shin?.points?.length) {
      const hip = leg.points[0];
      const knee = leg.points.length >= 3
        ? leg.points[1]
        : leg.points[0].map((v, i) => (v + leg.points[leg.points.length - 1][i]) / 2);
      const thighDeg = -30 * Math.sin(ph);
      for (const p of [thigh, shin, ...shoeMembers(parts, side), leg]) {
        if (!p?.points?.length) continue;
        p.points = p.points.map((q) => rotX(q, hip, thighDeg));
      }
      const kneeDeg = 45 * Math.max(0, Math.cos(ph));
      const kneeNow = rotX(knee, hip, thighDeg);
      for (const p of [shin, ...shoeMembers(parts, side)]) {
        if (!p?.points?.length) continue;
        p.points = p.points.map((q) => rotX(q, kneeNow, kneeDeg));
      }
      if (leg.points.length >= 3) {
        leg.points[2] = rotX(leg.points[2], kneeNow, kneeDeg);
      } else if (leg.points.length === 2) {
        leg.points[1] = rotX(leg.points[1], kneeNow, kneeDeg);
      }
    }
    const upper = byName(side + ' olkavarsi');
    const elbowBall = byName(side + ' kyynärpää');
    const forearm = byName(side + ' kyynärvarsi');
    const palm = byName(side + ' kämmen');
    if (!upper?.points?.length) continue;
    const elbowJoint = elbowBall?.points?.length ? mean(elbowBall.points) : upper.points[upper.points.length - 1];
    const upperCentre = mean(upper.points);
    const pivot = upperCentre.map((v, i) => 2 * v - elbowJoint[i]);
    // Z-kierto nostaa käden sivulta ylös (oikea + , vasen -);
    // vaihe vuorottelee: toinen käsi 125° ylhäällä (seuraava
    // askelma), toinen 99° (kiinni alemmassa). Sitten X-kierto
    // +20° kallistaa käden eteen tikkaita kohti.
    const zSign = side === 'Oikea' ? 1 : -1;
    const zDeg = zSign * (112 + 25 * Math.sin(ph));
    const members = [upper, elbowBall, forearm, palm,
      ...parts.filter((p) => p.name === side + ' kalvosin · D16ZB')];
    for (const m of members.filter(Boolean)) {
      if (!m.points?.length) continue;
      m.points = m.points.map((q) => rotZ(q, pivot, zDeg));
    }
    for (const m of members.filter(Boolean)) {
      if (!m.points?.length) continue;
      m.points = m.points.map((q) => rotX(q, pivot, 20));
    }
  }
  return parts;
}

/**
 * Rento normaaliasento (Mika 2026-12-19: "se tyyppi näyttää siltä
 * kun se kantaisi näkymätöntä laatikkoa").
 *
 * Mallin tallennetussa asennossa kyynärvarret osoittavat vaakaan
 * sivulle (kämmenet ±0,66 m, y 0,91) — edestä se lukee laatikon
 * kantamisena. Rento asento laskee kyynärvarret roikkumaan alas
 * kyynärpään ympäri (80° Z:n ympäri: 10° sivuhajonta, jotta kädet
 * eivät osu viittaan) ja kallistaa niitä hieman eteen (10° X:n
 * ympäri). Olkavarret ja kyynärpää pysyvät paikoillaan; sauva jää
 * vyölle. Sormet johdetaan tämän jälkeen posetetuista kämmenistä,
 * joten ne roikkuvat rennosti mukana.
 * Vain seisoma/kävely/istuma-asennon pohja — EI heilautuksen,
 * tempun eikä kiipeämisen päälle (ne poseeraavat kädet itse).
 * Muokkaa osat paikallaan ja palauttaa ne.
 */
export function idlePose(parts) {
  if (!Array.isArray(parts)) return parts;
  const byName = (n) => parts.find((p) => p.name === n);
  for (const side of ['Oikea', 'Vasen']) {
    const elbowBall = byName(side + ' kyynärpää');
    const forearm = byName(side + ' kyynärvarsi');
    const palm = byName(side + ' kämmen');
    if (!forearm?.points?.length || !palm?.points?.length) continue;
    const pivot = elbowBall?.points?.length ? mean(elbowBall.points) : mean(forearm.points);
    const zSign = side === 'Oikea' ? -1 : 1;
    const members = [forearm, palm, ...parts.filter((p) => p.name === side + ' kalvosin · D16ZB')];
    for (const m of members.filter(Boolean)) {
      if (!m.points?.length) continue;
      m.points = m.points.map((q) => rotZ(q, pivot, zSign * 80));
    }
    for (const m of members.filter(Boolean)) {
      if (!m.points?.length) continue;
      m.points = m.points.map((q) => rotX(q, pivot, -10));
    }
  }
  return parts;
}

const FINGER_NAMES = ['peukalo', 'etusormi', 'keskisormi', 'nimetön', 'pikkusormi'];
/** Sorminivelten taivutus (asteet, nivel 1/2/3) — samat kuin D16W pose(). */
const GRIP_BEND_DEG = [16, 13, 9];

/** Kierto Y-Z-tasossa (X-akselin ympäri), kuten D16W:n rotate(). */
const rotFinger = (p, pivot, deg) => {
  const a = (-deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  const d = sub(p, pivot);
  return [p[0], pivot[1] + d[1] * c - d[2] * s, pivot[2] + d[1] * s + d[2] * c];
};

/**
 * Sormiote (Mika 2026-12-19: sormet käyttöön, ei vähemmäksi).
 * Taivuttaa yhden käden sormet D16W:n otteen mukaan: nivel 1 16°,
 * nivel 2 13°, nivel 3 9°, kerrottuna voimakkuudella (0 = auki,
 * 1 = täysi puristus). Kuten laudan pose('grasp') ja applyGrip.
 * strength rajataan 0..1. Muokkaa osat paikallaan ja palauttaa ne.
 */
export function gripFingers(parts, side, strength = 1) {
  if (!Array.isArray(parts)) return parts;
  const s = clamp01(strength);
  if (s <= 0) return parts;
  const byName = (n) => parts.find((p) => p.name === n);
  const fingerName = (f, k) => `Taikurin ${side} ${f} nivel ${k} · D16W`;
  for (const f of FINGER_NAMES) {
    for (let k = 1; k <= 3; k++) {
      const joint = byName(fingerName(f, k));
      if (!joint?.points?.[0]) continue;
      const pivot = joint.points[0];
      const deg = GRIP_BEND_DEG[k - 1] * s;
      for (let j = k; j <= 3; j++) {
        const seg = byName(fingerName(f, j));
        if (!seg?.points?.length) continue;
        seg.points = seg.points.map((q) => rotFinger(q, pivot, deg));
      }
    }
  }
  return parts;
}

export function tramLocalToWorld(pose, local) {
  const c = Math.cos(pose.headingRad), s = Math.sin(pose.headingRad);
  return [
    pose.x + local[0] * c - local[2] * s,
    local[1],
    pose.z + local[0] * s + local[2] * c,
  ];
}

/**
 * Taikurin maailman-yaw, kun hän istuu ratikassa kasvot keulaan päin.
 * Taikurin malli katsoo +Z:ta, ratikan keula on +X, joten yaw on
 * π/2 - heading (tarkista: heading 0 = itä, yaw π/2 -> (sin, cos) =
 * (1, 0) = itä; heading π/2 = etelä, yaw 0 -> (0, 1) = etelä).
 */
export function tramWorldYaw(headingRad) {
  return Math.PI / 2 - headingRad;
}

export const _vec = { add, sub, mul, dot, cross, len, norm, mean, clamp01, smooth };

/** V1-taikurin aloituspaikka (H0405-pysäkin laituri) ja tallennusavain. */
export const TAIKURI_START = Object.freeze({ x: 20, z: 46 });
export const TAIKURI_SAVE_KEY = "taikuri";

/**
 * Tallennus: V1:n edistyminen erillään mallista, avain "taikuri".
 * Peili saveTaikuri30:sta (2026-12-23 korjauskierros, kohta F) —
 * V1:llä ei ollut tallennusta lainkaan, joten uudelleenlataus
 * palautti aina aloituspaikkaan, kun taas 3.0 palautti
 * tallennetun paikan (epäjohdonmukainen lataus).
 */
export function saveTaikuri(storage, progress) {
  if (!storage || typeof storage.setItem !== "function") return false;
  try {
    storage.setItem(TAIKURI_SAVE_KEY, JSON.stringify({
      v: 1,
      character: "taikuri",
      x: progress?.x ?? TAIKURI_START.x,
      z: progress?.z ?? TAIKURI_START.z,
      yaw: progress?.yaw ?? Math.PI,
      savedAt: new Date().toISOString(),
    }));
    return true;
  } catch (_) { return false; }
}

/** Lataus: palauttaa tallennetun edistymisen tai null. */
export function loadTaikuri(storage) {
  if (!storage || typeof storage.getItem !== "function") return null;
  try {
    const raw = storage.getItem(TAIKURI_SAVE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (!p || p.v !== 1 || p.character !== "taikuri") return null;
    if (!Number.isFinite(p.x) || !Number.isFinite(p.z) || !Number.isFinite(p.yaw)) return null;
    return { x: p.x, z: p.z, yaw: p.yaw };
  } catch (_) { return null; }
}
