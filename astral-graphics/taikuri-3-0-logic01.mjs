/**
 * Taikuri 3.0 — pelattava hahmo (Meta AI:n speksi TAIKURI30-META-20261222,
 * Mika 2026-12-22: "Rakenna Taikuri 3.0").
 *
 * Uusi karttariippumaton hahmo nykyisen taikurin (V1) rinnalle:
 * - silinteri ilman sulkaa (nykyisessä hatussa ei ole sulkaa),
 *   parta rinnan etupuolella, sauva selässä oletuksena
 * - liikkuminen, juoksu, hyppy, kamera, törmäykset, maaston korkeus
 * - loitsu: sauva selästä käteen, osoitus kohteeseen (väliaikainen
 *   tähtikipinä), sauva takaisin selkään
 * - emotet: kumarrus, voitontanssi, ripaska
 * - loitsut, asusteet, silinterit ja sauvat vaihdettavina osina
 *   (rakenne: osat ovat taikurin osaluetteloa, vaihto = osien vaihto)
 * - edistyminen/tallennus erillään mallista, avain "taikuri-3-0"
 *
 * Puhdas logiikka (kuten taikuri-logic01.mjs): ei DOMia, ei Babylonia.
 * Demot (pelattava esikatselu + Senaatintorin kartta) ajavat tätä.
 */
import { buildWizard, cloneParts } from "./taikuri-logic01.mjs";

export const TAIKURI30_ID = "taikuri-3-0";
export const TAIKURI30_NAME = "Taikuri 3.0";
export const TAIKURI30_SAVE_KEY = "taikuri-3-0";
/** Aloituspaikka Senaatintorilla (speksi jättää avoimeksi): sama kuin
 *  taikurilla, H0405-pysäkin laiturilla. */
export const TAIKURI30_START = Object.freeze({ x: 20, z: 46 });
export const TAIKURI30_WALK_SPEED_M_S = 2.2; // sama kuin taikurin kävely
export const TAIKURI30_RUN_SPEED_M_S = 4.4; // juoksu = 2x kävely
export const TAIKURI30_JUMP_VELOCITY_M_S = 4.5; // hyppy ~0,84 m, ilma ~0,75 s
export const TAIKURI30_GRAVITY_M_S2 = 12;
/** Toimintojen kestot (s). Tilakone on deterministinen: yksi toiminto
 *  kerrallaan, ei päällekkäisyyttä, paluu idleen/walkiin. */
export const TAIKURI30_ACTIONS = Object.freeze({
  spell: 1.4, // loitsu: veto 0,4 + osoitus 0,6 + palautus 0,4
  bow: 1.2, // kumarrus
  victory: 2.0, // voitontanssi
  ripaska: 2.4, // ripaska
});
export const TAIKURI30_SPELL_PHASES = Object.freeze({
  draw: 0.4, // sauva selästä käteen
  point: 1.0, // osoituksen loppu (kipinä näkyy 0,4-1,0)
  total: 1.4, // palautuksen loppu
});

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, k) => a.map((v) => v * k);
const norm = (a) => mul(a, 1 / (Math.hypot(...a) || 1));
const mean = (pts) => pts.reduce((s, p) => s.map((v, i) => v + p[i] / pts.length), [0, 0, 0]);

/** Kierto X-akselin ympäri (sama kuin taikuri-logic01.mjs:ssä). */
const rotX = (p, pivot, deg) => {
  const r = (deg * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
  const x = p[0] - pivot[0], y = p[1] - pivot[1], z = p[2] - pivot[2];
  return [pivot[0] + x, pivot[1] + y * c - z * s, pivot[2] + y * s + z * c];
};
/** Kierto Z-akselin ympäri (sivusuunnan kierto). */
const rotZ = (p, pivot, deg) => {
  const r = (deg * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
  const x = p[0] - pivot[0], y = p[1] - pivot[1], z = p[2] - pivot[2];
  return [pivot[0] + x * c - y * s, pivot[1] + x * s + y * c, pivot[2] + z];
};

/** Ovaalin pisteet kuten mallin oval(): 3 rengasta (xy, xz, yz). */
function ovalPoints(c, r, n = 12) {
  const pts = [];
  for (const plane of [0, 1, 2]) {
    for (let j = 0; j < n; j++) {
      const t = 2 * Math.PI * j / n, cs = Math.cos(t), sn = Math.sin(t);
      pts.push(plane === 0 ? [c[0] + r[0] * cs, c[1] + r[1] * sn, c[2]]
        : plane === 1 ? [c[0] + r[0] * cs, c[1], c[2] + r[2] * sn]
        : [c[0], c[1] + r[1] * cs, c[2] + r[2] * sn]);
    }
  }
  return pts;
}

/**
 * Rakenna Taikuri 3.0 mallimoduuleista. Pohja on sama taikuri kuin
 * V1:llä (A08a + D16ZB + D16W), mutta:
 * - parta lisätään rinnan etupuolelle (ei vartalon läpi),
 * - sauva siirretään vyöltä selkään (viitan taakse, vinottain
 *   vasemmalta olalta oikealle lantiolle),
 * - hattu on sama (siinä ei ole sulkaa).
 * Palauttaa { wizard (106 osaa), hat, rabbit } kuten buildWizard.
 */
export function buildTaikuri30(model) {
  const { wizard, hat, rabbit } = buildWizard(model);
  const byName = (n) => wizard.find((p) => p.name === n);
  // Parran väri hiuksista (D16V:n paletti: #29233e); varalla sama.
  const hair = wizard.find((p) => /hius/i.test(p.name || ""));
  const beardColor = hair?.color || "#29233e";
  // Parta: ovaali leuasta rinnan puoliväliin, rinnan etupuolella.
  // Vartalo (keskipiste y 0,82, etupinta z +0,21 yläosassa kapeampi):
  // parran takaosa pysyy vartalon etupinnan ulkopuolella joka
  // korkeudella; yläpää nojaa leukaa kohti (kierto leuan ympäri).
  const beardCenter = [0, 1.12, 0.23];
  const beardRadii = [0.085, 0.20, 0.04];
  const chinPivot = [0, 1.32, 0.10];
  const beardPoints = ovalPoints(beardCenter, beardRadii).map((p) => rotX(p, chinPivot, -12));
  wizard.push({
    name: "Taikurin parta",
    color: beardColor,
    points: beardPoints,
  });
  // Sauva selkään: säilytä pituus (0,64 m), suunta vinottain alas.
  const wand = byName("Taikurin sauva");
  if (wand?.points?.length === 2) {
    const len = Math.hypot(...sub(wand.points[1], wand.points[0]));
    const top = [-0.15, 1.25, -0.36]; // vasen lapaluu, viitan takana
    const dir = norm([0.5, -0.85, 0]);
    wand.points = [top, add(top, mul(dir, len))];
  }
  return { wizard, hat, rabbit };
}

/** Loitsun vaiheet: t sekunteina, kesto 1,4 s. */
export function spellMix(t) {
  const { draw, point, total } = TAIKURI30_SPELL_PHASES;
  return {
    // Sauva selästä käteen (0-0,4), osoitus (0,4-1,0), palautus (1,0-1,4).
    draw: smooth(t / draw),
    point: t >= draw && t < point ? 1 : 0,
    back: smooth((t - point) / (total - point)),
    // Kipinä näkyy osoituksen aikana (tähtikipinä sauvan kärjessä).
    spark: t >= draw && t < point ? smooth((t - draw) / 0.1) * (1 - smooth((t - (point - 0.15)) / 0.15)) : 0,
    done: t >= total,
  };
}

/**
 * Sauvan kärjen paikka kädessä (kuten D16V:n wave: kämmen +
 * kyynärvarren suunta × sauvan pituus). Palauttaa [alku, kärki].
 */
export function wandHandPoints(live) {
  const byName = (n) => live.find((p) => p.name === n);
  const wand = byName("Taikurin sauva");
  const palm = byName("Oikea kämmen");
  const forearm = byName("Oikea kyynärvarsi");
  if (!wand?.points?.length || !palm?.points?.length || !forearm?.points?.length) return null;
  const c = mean(palm.points);
  const dir = norm(sub(c, mean(forearm.points)));
  const len = Math.hypot(...sub(wand.points[1], wand.points[0]));
  return [c, add(c, mul(dir, len))];
}

/**
 * Sauva selästä käteen (k = 0 selässä, 1 kädessä) tai takaisin.
 * live on klooni tallennetusta taikurista, joten sauvan nykyiset
 * pisteet ovat selkäasento. Muokkaa osat paikallaan.
 */
export function wandToHand(live, k) {
  if (!Array.isArray(live)) return live;
  const kk = clamp01(k);
  if (kk <= 0) return live;
  const hand = wandHandPoints(live);
  if (!hand) return live;
  const wand = live.find((p) => p.name === "Taikurin sauva");
  if (!wand?.points?.length) return live;
  wand.points = wand.points.map((p, i) => p.map((v, j) => v + (hand[i][j] - v) * kk));
  return live;
}

/** Kumarruksen kulma (asteet, eteen) etenemästä t 0..1. */
export function bowAngle(t) {
  return 28 * Math.sin(Math.PI * clamp01(t));
}

/**
 * Kumarrus: ylävartalo (pää, leuka, vartalo, kädet, viitta, parta,
 * sauva) taipuu eteen lonkan ympäri yhtenä kappaleena, joten mikään
 * ei mene toisen läpi. t 0..1. Muokkaa osat paikallaan.
 */
export function bowPose(parts, t) {
  if (!Array.isArray(parts)) return parts;
  const angle = bowAngle(t);
  if (angle <= 0.01) return parts;
  const hip = [0, 0.5, 0];
  const upper = parts.filter((p) => {
    const n = p.name || "";
    return /^(Taikurin pää|Taikurin leuka|Taikurin vartalo|Taikurin parta|Taikurin sauva|Taikurin nenä)/.test(n)
      || /^(Oikea|Vasen) (olkavarsi|kyynärvarsi|kämmen|kyynärpää)/.test(n)
      || n.startsWith("Taikurin viitta")
      || /kalvosin · D16ZB$/.test(n)
      || /^Taikurin (kasvo|hius) .* · D16ZB$/.test(n);
  });
  // +kulma: pisteet lonkan YLÄpuolella (pää, vartalo) liikkuvat eteen
  // (+Z); -kulma veisi ne taaksepäin (sitPosen -90° toimii vain
  // alaspäin osoittaville reisille).
  for (const p of upper) {
    if (!p.points?.length) continue;
    p.points = p.points.map((q) => rotX(q, hip, angle));
  }
  return parts;
}

/** Olkapään nivel (sama peilaus kuin D16V:ssä / walkPosessa). */
function shoulderPivot(parts, side) {
  const byName = (n) => parts.find((p) => p.name === n);
  const upper = byName(side + " olkavarsi");
  const elbowBall = byName(side + " kyynärpää");
  if (!upper?.points?.length) return null;
  const elbowJoint = elbowBall?.points?.length ? mean(elbowBall.points) : upper.points[upper.points.length - 1];
  const upperCentre = mean(upper.points);
  return upperCentre.map((v, i) => 2 * v - elbowJoint[i]);
}

/** Käden osat (olkavarsi + kyynärpää + kyynärvarsi + kämmen + kalvosin). */
function armMembers(parts, side) {
  const byName = (n) => parts.find((p) => p.name === n);
  return [byName(side + " olkavarsi"), byName(side + " kyynärpää"), byName(side + " kyynärvarsi"), byName(side + " kämmen"),
    ...parts.filter((p) => p.name === side + " kalvosin · D16ZB")].filter(Boolean);
}

/**
 * Voitontanssi: molemmat kädet ylös (kuten kiipeämisen Z-kierto),
 * pää hieman taakse, t 0..1. Kädet nousevat nopeasti, pysyvät
 * ylhäällä ja laskeutuvat lopussa. Muokkaa osat paikallaan.
 */
export function victoryPose(parts, t) {
  if (!Array.isArray(parts)) return parts;
  const tt = clamp01(t);
  const raise = smooth(tt / 0.3) * (1 - smooth((tt - 0.7) / 0.3));
  if (raise <= 0.01) return parts;
  for (const side of ["Oikea", "Vasen"]) {
    const pivot = shoulderPivot(parts, side);
    if (!pivot) continue;
    const zSign = side === "Oikea" ? 1 : -1;
    for (const m of armMembers(parts, side)) {
      if (!m.points?.length) continue;
      m.points = m.points.map((q) => rotZ(q, pivot, zSign * 112 * raise));
    }
  }
  // Pää hieman taakse (kierto X:n ympäri, pään keskipiste).
  const head = parts.find((p) => p.name === "Taikurin pää");
  if (head?.points?.length) {
    const pivot = mean(head.points);
    for (const p of [head, parts.find((q) => q.name === "Taikurin leuka"), parts.find((q) => q.name === "Taikurin nenä")].filter(Boolean)) {
      p.points = p.points.map((q) => rotX(q, pivot, 10 * raise));
    }
  }
  return parts;
}

/**
 * Ripaska: kansantanssin askel — jalat vuorotellen sivulle, kädet
 * vastatahtiin sivuille, pieni eteenpäin kallistus. t 0..1, kaksi
 * sykliä (4π). Muokkaa osat paikallaan.
 */
export function ripaskaPose(parts, t) {
  if (!Array.isArray(parts)) return parts;
  const tt = clamp01(t);
  const env = smooth(tt / 0.15) * (1 - smooth((tt - 0.85) / 0.15));
  if (env <= 0.01) return parts;
  const ph = tt * Math.PI * 4;
  const byName = (n) => parts.find((p) => p.name === n);
  for (const [side, offset] of [["Oikea", 0], ["Vasen", Math.PI]]) {
    const s = Math.sin(ph + offset);
    // Jalka sivulle lonkan ympäri.
    const leg = byName(side + " jalka");
    const thigh = byName(side + " reisi");
    const shin = byName(side + " sääri");
    const shoe = byName(side + " kenkä");
    if (leg?.points?.length && thigh?.points?.length) {
      const hip = leg.points[0];
      for (const p of [thigh, shin, shoe, leg]) {
        if (!p?.points?.length) continue;
        p.points = p.points.map((q) => rotZ(q, hip, 12 * env * s));
      }
    }
    // Käsi sivulle vastatahtiin.
    const pivot = shoulderPivot(parts, side);
    if (pivot) {
      const zSign = side === "Oikea" ? 1 : -1;
      for (const m of armMembers(parts, side)) {
        if (!m.points?.length) continue;
        m.points = m.points.map((q) => rotZ(q, pivot, zSign * 25 * env * -s));
      }
    }
  }
  // Pieni eteenpäin kallistus tahdissa (+kulma, kuten kumarrus).
  const hip = [0, 0.5, 0];
  const lean = 5 * env * Math.abs(Math.sin(ph));
  for (const p of parts.filter((q) => /^(Taikurin pää|Taikurin vartalo|Taikurin parta)/.test(q.name || ""))) {
    if (!p.points?.length) continue;
    p.points = p.points.map((q) => rotX(q, hip, lean));
  }
  return parts;
}

/** Sormiotteen vahvempi koukistus (asteet, nivel 1/2/3) — ote, joka
 *  näkyy pelin koossa (V1:n 16/13/9° jäi tarkistuksessa näkymättä). */
const GRIP30_BEND_DEG = [35, 28, 20];
const rotFinger = (p, pivot, deg) => {
  const a = (-deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  const d = sub(p, pivot);
  return [p[0], pivot[1] + d[1] * c - d[2] * s, pivot[2] + d[1] * s + d[2] * c];
};

/** Sormiote 3.0:lle (vahvempi kuin V1, sama mekanismi kuin D16W). */
export function gripFingers30(parts, side, strength = 1) {
  if (!Array.isArray(parts)) return parts;
  const s = clamp01(strength);
  if (s <= 0) return parts;
  const byName = (n) => parts.find((p) => p.name === n);
  for (const f of ["peukalo", "etusormi", "keskisormi", "nimetön", "pikkusormi"]) {
    for (let k = 1; k <= 3; k++) {
      const joint = byName(`Taikurin ${side} ${f} nivel ${k} · D16W`);
      if (!joint?.points?.[0]) continue;
      const pivot = joint.points[0];
      const deg = GRIP30_BEND_DEG[k - 1] * s;
      for (let j = k; j <= 3; j++) {
        const seg = byName(`Taikurin ${side} ${f} nivel ${j} · D16W`);
        if (!seg?.points?.length) continue;
        seg.points = seg.points.map((q) => rotFinger(q, pivot, deg));
      }
    }
  }
  return parts;
}

/**
 * Taikuri 3.0:n liike: sama kuin moveWizard, mutta nopeus valittavissa
 * (kävely 2,2 / juoksu 4,4 m/s). input maailman koordinaateissa -1..1.
 */
export function moveTaikuri30(state, input, dt, running = false) {
  const speed = running ? TAIKURI30_RUN_SPEED_M_S : TAIKURI30_WALK_SPEED_M_S;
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
  return { ...state, x, z, yaw, moving: true };
}

/**
 * Hyppy: pystysuora fysiikka. state { y, vy, airborne }.
 * groundY on maan korkeus alla (kartalla groundYAt, esikatselussa 0).
 */
export function jumpStep(state, dt, groundY = 0) {
  if (!state.airborne) return { ...state };
  const vy = state.vy - TAIKURI30_GRAVITY_M_S2 * dt;
  const y = state.y + vy * dt;
  if (y <= groundY) return { ...state, y: groundY, vy: 0, airborne: false };
  return { ...state, y, vy, airborne: true };
}

/** Aloita hyppy: vain maasta (ei ilmassa, ei toiminnon aikana). */
export function startJump(state) {
  if (state.airborne || state.action) return state;
  return { ...state, vy: TAIKURI30_JUMP_VELOCITY_M_S, airborne: true };
}

/**
 * Törmäys: ympyrä (x, z, radius) vasten kirjaston törmäyslaatikkoa.
 * Vain "building"-laji estää (seinät); maa/portaat/lamput eivät.
 * colliders: [{ min: [x,y,z], max: [x,y,z], kind }].
 */
export function collidesAt(x, z, colliders, radius = 0.3) {
  if (!Array.isArray(colliders)) return false;
  for (const c of colliders) {
    if (!c || c.kind !== "building") continue;
    const [minX, , minZ] = c.min;
    const [maxX, , maxZ] = c.max;
    if (x + radius > minX && x - radius < maxX && z + radius > minZ && z - radius < maxZ) return true;
  }
  return false;
}

/**
 * Taikuri 3.0:n tilakone (deterministinen, ei päällekkäisiä tiloja).
 * state: { x, z, yaw, y, vy, airborne, moving, action: null | { kind, t },
 *   walkPhase, walkAmp }.
 * input: { move: { x, z }, run: bool, jump: bool,
 *   action: "spell" | "bow" | "victory" | "ripaska" | null }.
 * env: { groundY, colliders }.
 * - toiminto käynnistyy vain maasta ja vain, kun mikään toiminto ei
 *   ole käynnissä; toiminnon aikana ei liikuta, lopussa paluu idleen.
 * - hyppy vain maasta ja vain ilman toimintoa; ilmassa liike jatkuu,
 *   mutta uutta toimintoa/hyppyä ei voi aloittaa.
 * - juoksu vain liikkeessä. Palauttaa uuden tilan.
 */
export function taikuri30Step(state, input, dt, env = {}) {
  const groundY = env.groundY ?? 0;
  const colliders = env.colliders;
  let s = { ...state };
  // Toiminnon ajastin etenee; lopussa toiminto päättyy.
  if (s.action) {
    const dur = TAIKURI30_ACTIONS[s.action.kind] || 0;
    const t = s.action.t + dt;
    if (t >= dur) s = { ...s, action: null };
    else s = { ...s, action: { kind: s.action.kind, t } };
    s = jumpStep(s, dt, groundY);
    return { ...s, moving: false };
  }
  // Uusi toiminto (vain maasta).
  if (input?.action && TAIKURI30_ACTIONS[input.action] && !s.airborne) {
    return { ...s, action: { kind: input.action, t: 0 }, moving: false };
  }
  // Hyppy (vain maasta).
  if (input?.jump) s = startJump(s);
  // Liike (ilmassakin, mutta törmäys vain maassa — ilmassa ei
  // voi kävellä seinän läpi, koska laskeutuminen tarkistaa maan).
  const bx = s.x, bz = s.z;
  const moved = moveTaikuri30(s, input?.move || { x: 0, z: 0 }, dt, !!input?.run);
  s = moved;
  // Törmäys: täysi siirto, sitten vain X, sitten vain Z (liuku seinää pitkin).
  if (!s.airborne && colliders && collidesAt(s.x, s.z, colliders)) {
    if (!collidesAt(moved.x, bz, colliders)) s = { ...s, z: bz };
    else if (!collidesAt(bx, moved.z, colliders)) s = { ...s, x: bx };
    else s = { ...s, x: bx, z: bz, moving: false };
  }
  // Kävelyanimaation vaihe matkan mukaan (kuten taikurilla).
  const walked = Math.hypot(s.x - bx, s.z - bz);
  s.walkPhase = (s.walkPhase || 0) + walked / 0.6 * Math.PI;
  const targetAmp = s.moving ? Math.min(1, Math.hypot(input?.move?.x || 0, input?.move?.z || 0)) : 0;
  s.walkAmp = (s.walkAmp || 0) + (targetAmp - (s.walkAmp || 0)) * Math.min(1, dt * 8);
  s = jumpStep(s, dt, groundY);
  return s;
}

/** Tallennus: edistyminen erillään mallista, avain "taikuri-3-0". */
export function saveTaikuri30(storage, progress) {
  if (!storage || typeof storage.setItem !== "function") return false;
  try {
    storage.setItem(TAIKURI30_SAVE_KEY, JSON.stringify({
      v: 1,
      character: TAIKURI30_ID,
      x: progress?.x ?? TAIKURI30_START.x,
      z: progress?.z ?? TAIKURI30_START.z,
      yaw: progress?.yaw ?? Math.PI,
      spells: progress?.spells ?? 0,
      emotes: progress?.emotes ?? 0,
      savedAt: new Date().toISOString(),
    }));
    return true;
  } catch (_) { return false; }
}

/** Lataus: palauttaa tallennetun edistymisen tai null. */
export function loadTaikuri30(storage) {
  if (!storage || typeof storage.getItem !== "function") return null;
  try {
    const raw = storage.getItem(TAIKURI30_SAVE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (!p || p.v !== 1 || p.character !== TAIKURI30_ID) return null;
    if (!Number.isFinite(p.x) || !Number.isFinite(p.z) || !Number.isFinite(p.yaw)) return null;
    return { x: p.x, z: p.z, yaw: p.yaw, spells: p.spells || 0, emotes: p.emotes || 0 };
  } catch (_) { return null; }
}

export { cloneParts };
