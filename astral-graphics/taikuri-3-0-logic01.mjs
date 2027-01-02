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
import { buildWizard, cloneParts, shoeMembers } from "./taikuri-logic01.mjs";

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
/** Alkuperäisen hahmon valinta: ?hahmo=taikuri-3-0 valitsee suoraan uuden
 *  taikurin (etusivun "Uusi taikuri" -korttilinkki), ?hahmo=taikuri
 *  vanhan; muuten VIIMEKSI PELATTU hahmo, muuten 3.0 (oletushahmo
 *  2026-12-25, Mika). (Korjauskierros 2: aiemmin
 *  tallennettu 3.0 voitti aina, joten V1 palautui 3.0:ksi
 *  latauksen jälkeen ja paikka luettiin väärästä tallenteesta.) */
export function resolveInitialCharacterId(saved30, hahmoParam, lastPlayed) {
  if (hahmoParam === TAIKURI30_ID) return TAIKURI30_ID;
  if (hahmoParam === "taikuri") return "taikuri";
  if (lastPlayed === TAIKURI30_ID) return TAIKURI30_ID;
  if (lastPlayed === "taikuri") return "taikuri";
  // Oletus 2026-12-25 (Mika): Taikuri 3.0 on oletushahmo pelin
  // käynnistyksessä; kamera seuraa häntä (followWizard = true).
  // Aiemmin ilman valintaa palautui V1.
  return TAIKURI30_ID;
}

/** Viimeksi pelattu hahmo (latauksen yli säilyvä valinta). */
export const TAIKURI_VIIMEISIN_HAHMO_KEY = "astral.senatintori.karttapohja.viimeisin-hahmo";
export function saveLastCharacter(storage, id) {
  try {
    if (id === TAIKURI30_ID || id === "taikuri") storage?.setItem?.(TAIKURI_VIIMEISIN_HAHMO_KEY, id);
  } catch { /* tallennus on best-effort */ }
}
export function loadLastCharacter(storage) {
  try {
    const raw = storage?.getItem?.(TAIKURI_VIIMEISIN_HAHMO_KEY);
    if (raw === TAIKURI30_ID || raw === "taikuri") return raw;
  } catch { /* tallennus on best-effort */ }
  return null;
}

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

/** Ulkonäkö (Meta AI:n "UUSI TAIKURI" -referenssi, Mika 2026-12-23):
 *  tummansininen takki kultareunuksilla, pitkä harmaa parta,
 *  koristeellinen sauva hehkuvalla sinisellä kristallilla. */
export const TAIKURI30_COAT_NAVY = "#1e3a6e";
export const TAIKURI30_BOOT_BROWN = "#6b4a2b";
export const TAIKURI30_BEARD_GREY = "#d5d5d5";
export const TAIKURI30_CRYSTAL_BLUE = "#4fa3e8";
export const TAIKURI30_GOLD = "#e7bd6b";
export const TAIKURI30_RED = "#8a2f3c";
/** Sauvan pituus (m): referenssin pitkä sauva (olalta polven alle),
 *  ei V1:n 0,665 m pikku tikku. */
export const TAIKURI30_WAND_LENGTH_M = 1.3;

/**
 * Rakenna Taikuri 3.0 mallimoduuleista. Pohja on sama taikuri kuin
 * V1:llä (A08a + D16ZB + D16W), mutta ulkonäkö on referenssimallin
 * ("UUSI TAIKURI", Meta AI) mukainen:
 * - takki + housut tummansinisiä (#1e3a6e), vyö punainen, kengät
 *   ruskeat kultareunuksella, olkapoletit kultaa, punaiset
 *   koristeet rinnan etupuolella; viitta säilyy ennallaan
 * - pitkä harmaa parta leuasta rinnan puoliväliin (3 ovaalia),
 *   ei pieni tumma tupsu
 * - sauva on pitkä koristeellinen sauva (1,3 m, ruskea varsi,
 *   kultarenkaat, vihreä + sininen kivi, hehkuva sininen kristalli
 *   kärjessä), levossa selässä viitan takana vinottain
 * - hattu on sama (siinä ei ole sulkaa); hatun tähtirengas
 *   rakennetaan renderöijässä (taikuri-render01.mjs).
 * Palauttaa { wizard (118 osaa), hat, rabbit } kuten buildWizard.
 */
export function buildTaikuri30(model) {
  const { wizard, hat, rabbit } = buildWizard(model);
  const byName = (n) => wizard.find((p) => p.name === n);
  // Takki + housut tummansinisiksi (V1:n violetti #633ca0 / housujen
  // #312d48 pois); vyö punaiseksi, kengät ruskeiksi. Vain 3.0:n
  // kopio muuttuu — V1 säilyy ennallaan.
  for (const n of ["Taikurin vartalo", "Taikurin rinta", "Taikurin hartiat", "Taikurin vyötärö", "Taikurin lantio",
    "Oikea olkavarsi", "Oikea kyynärpää", "Oikea kyynärvarsi",
    "Vasen olkavarsi", "Vasen kyynärpää", "Vasen kyynärvarsi",
    "Taikurin puku käänne oikea", "Taikurin puku käänne vasen",
    "Taikurin puku liepe oikea", "Taikurin puku liepe vasen",
    "Oikea jalka", "Oikea reisi", "Oikea sääri",
    "Vasen jalka", "Vasen reisi", "Vasen sääri"]) {
    const p = byName(n);
    if (p) p.color = TAIKURI30_COAT_NAVY;
  }
  const belt = byName("Taikurin puku vyö");
  if (belt) belt.color = TAIKURI30_RED;
  for (const side of ["Oikea", "Vasen"]) {
    const shoe = byName(side + " kenkä");
    if (shoe) shoe.color = TAIKURI30_BOOT_BROWN;
  }
  // Pitkä harmaa parta: 3 päällekkäistä ovaalia leuasta (y 1,37)
  // rinnan puoliväliin (y 0,72). Vartalo-ellipsoidi (keskipiste
  // (0,0.82,0), säteet 0.27/0.45/0.21): parran takaosa pysyy
  // etupinnan ulkopuolella joka korkeudella (z >= 0,19).
  for (const [name, center, radii] of [
    ["Taikurin parta", [0, 1.25, 0.23], [0.10, 0.12, 0.04]],
    ["Taikurin parta 2", [0, 1.03, 0.25], [0.09, 0.12, 0.035]],
    ["Taikurin parta 3", [0, 0.83, 0.25], [0.06, 0.11, 0.035]],
  ]) {
    wizard.push({ name, color: TAIKURI30_BEARD_GREY, points: ovalPoints(center, radii) });
  }
  // Olkapoletit: viitan olkasiivet OVAT olkapoletit. Siivet ovat
  // isot (x-säde 0,17), olkapäiden päällä joka suunnasta — aiemmat
  // pienet kultakiekot (y 1,20, säteet 0,09/0,025/0,055) olivat
  // kokonaan siipien sisällä (36/36 pistettä viittaellipsoidin
  // sisällä), joten olka luki violettina joka suunnasta ja kiekot
  // näkyivät vain takaa auringoiden vierestä (selaintarkistus
  // 2026-12-23). Siivet maalataan kullaksi ja nimetään
  // olkapoleteiksi; kiekot poistetaan (118 osaa, raja 120).
  for (const side of ["oikea", "vasen"]) {
    const wing = byName(`Taikurin viitta hartia ${side}`);
    if (wing) {
      wing.color = TAIKURI30_GOLD;
      wing.name = `Taikurin olkapoletti ${side}`;
    }
  }
  // Punaiset koristeet rinnan etupuolella, parran sivussa
  // (rinnan etupinta y 0,98:ssa z ~0,21 — koristeet sen edessä).
  for (const [side, x] of [["Oikea", 0.13], ["Vasen", -0.13]]) {
    wizard.push({
      name: `Taikurin puku koriste ${side.toLowerCase()}`,
      color: TAIKURI30_RED,
      points: ovalPoints([x, 0.98, 0.23], [0.04, 0.06, 0.015]),
    });
  }
  // Saappaiden kultareuna: litteä kultakiekko nilkan ympärillä
  // (kengän yläpinnan y 0,125 yläpuolella). Seuraa kenkää joka
  // asennossa (shoeMembers, taikuri-logic01.mjs).
  for (const [side, x] of [["Oikea", 0.18], ["Vasen", -0.18]]) {
    wizard.push({
      name: `${side} saappaan reuna`,
      color: TAIKURI30_GOLD,
      points: ovalPoints([x, 0.14, 0.02], [0.075, 0.02, 0.075]),
    });
  }
  // Sauva selkään: pitkä (1,3 m), ruskea varsi, vinottain alas
  // (vasemmalta olalta oikealle polvelle), viitan takana
  // (viitan selän takapinta z -0,33 — sauva sen takana).
  const wand = byName("Taikurin sauva");
  const wandTop = [-0.18, 1.62, -0.36];
  const wandDir = norm([0.25, -0.97, 0]);
  const wandLen = TAIKURI30_WAND_LENGTH_M;
  if (wand?.points?.length === 2) {
    wand.points = [wandTop, add(wandTop, mul(wandDir, wandLen))];
    wand.color = TAIKURI30_BOOT_BROWN;
    wand.width = 0.02; // varren paksuus 4 cm (renderöijän sylinteri)
  }
  // Sauvan koristeet: renkaat + kivet + kristalli kärjessä.
  // wandT on paikka sauvan akselilla (0 = tyvi, 1 = kärki):
  // wandToHand siirtää koristeet sauvan mukana käteen.
  const shaftPoint = (t) => add(wandTop, mul(wandDir, wandLen * t));
  for (const [name, t, color, radii] of [
    ["Taikurin sauvan rengas 1", 0.3, TAIKURI30_GOLD, [0.03, 0.03, 0.03]],
    ["Taikurin sauvan rengas 2", 0.55, TAIKURI30_GOLD, [0.03, 0.03, 0.03]],
    ["Taikurin sauvan rengas 3", 0.8, TAIKURI30_GOLD, [0.03, 0.03, 0.03]],
    ["Taikurin sauvan kivi vihreä", 0.42, "#2e8b57", [0.022, 0.022, 0.022]],
    ["Taikurin sauvan kivi sininen", 0.68, "#3f7fbf", [0.022, 0.022, 0.022]],
    ["Taikurin sauvan kristalli", 1.06, TAIKURI30_CRYSTAL_BLUE, [0.028, 0.055, 0.028]],
  ]) {
    wizard.push({ name, color, points: ovalPoints(shaftPoint(t), radii), wandT: t });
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
/**
 * Sauvan koristeet (renkaat, kivet, kristalli) takaisin sauvan
 * akselille: jokainen osa keskitetään uudelleen sauvan nykyisen
 * asennon kohdalle (wandT = paikka akselilla, 0 = tyvi, 1 = kärki).
 * Puhdas siirto — muoto säilyy, eikä kertymistä synny, koska
 * jokainen ruutu kloonataan mallista (cloneParts) ennen poseja.
 * Tarvitaan sekä loitsussa (wandToHand siirtää sauvan) että
 * heilautuksessa (D16V-wave siirtää sauvan käteen suoraan).
 * V1:llä ei ole wandT-osia, joten ei vaikutusta.
 */
export function recenterWandDecorations(live) {
  if (!Array.isArray(live)) return live;
  const wand = live.find((p) => p.name === "Taikurin sauva");
  if (!wand?.points?.length || wand.points.length < 2) return live;
  for (const part of live) {
    if (!part || typeof part.wandT !== "number" || !Number.isFinite(part.wandT) || !part.points?.length) continue;
    const t = part.wandT;
    const target = wand.points[0].map((v, j) => v + (wand.points[1][j] - v) * t);
    const center = part.points.reduce((acc, p) => acc.map((v, j) => v + p[j] / part.points.length), [0, 0, 0]);
    const delta = target.map((v, j) => v - center[j]);
    part.points = part.points.map((p) => p.map((v, j) => v + delta[j]));
  }
  return live;
}

export function wandToHand(live, k) {
  if (!Array.isArray(live)) return live;
  const kk = clamp01(k);
  if (kk <= 0) return live;
  const hand = wandHandPoints(live);
  if (!hand) return live;
  const wand = live.find((p) => p.name === "Taikurin sauva");
  if (!wand?.points?.length) return live;
  wand.points = wand.points.map((p, i) => p.map((v, j) => v + (hand[i][j] - v) * kk));
  // Koristeet seuraavat sauvaa käteen (renkaat/kivet/kristalli).
  recenterWandDecorations(live);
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
      || n.startsWith("Taikurin olkapoletti")
      || n.startsWith("Taikurin puku")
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
      for (const p of [thigh, shin, ...shoeMembers(parts, side), leg]) {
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
  for (const p of parts.filter((q) => /^(Taikurin pää|Taikurin vartalo|Taikurin parta|Taikurin olkapoletti|Taikurin puku koriste)/.test(q.name || ""))) {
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

/** Taikurin korkeus (m): törmäyksen pystysuora ulottuvuus. */
export const TAIKURI30_HEIGHT_M = 1.8;

/**
 * Törmäys: ympyrä (x, z, radius) vasten kirjaston törmäyslaatikkoa.
 * "building"- ja "fill-block"-lajit estävät (seinät ja
 * kaupunkitalojen täyttölohkot); maa/portaat/lamput eivät.
 * "fill-block" (2026-12-23 korjauskierros, kohta J): aiemmin vain
 * "building" esti, joten taikuri käveli kaupunkitalojen läpi
 * (esim. nosturille mennessä täyttölohkojen 2/3 läpi) — talot
 * ovat kiinteitä, eikä yksikään niistä leikkaa keskeaukiota,
 * joten muutos ei vaikuta torin reitteihin.
 * colliders: [{ min: [x,y,z], max: [x,y,z], kind }].
 * y (valinnainen, jalkojen korkeus metreinä): kun annettu, este
 * estää vain jos taikurin pystysuora ulottuvuus [y, y + 1,8]
 * leikkaa laatikon y-alueen — terassin päällä (y 7,25) podium
 * (y 0..7) ei estä, mutta torilla (y 0,06) se estää; ilman y:tä
 * vanha käytös (vain x/z), jotta vanhat kutsut toimivat.
 * stepUp (valinnainen, metreinä): kun annettu, laatikko jonka
 * yläreuna (maxY) on korkeintaan jalkojen + stepUp korkeudella
 * on ASTELTAVA — taikuri voi astua sen päälle, eikä se estä
 * (reunasääntö tarkistaa nousun erikseen). Terassin laatta
 * (yläreuna 7,25) on asteltava yläportaalta (jalat 6,6,
 * stepUp 0,75 portailla), mutta podium (yläreuna 7) ei ole
 * torilta (jalat 0,06, stepUp 0,35) — muuten taikuri jäisi
 * jumiin terassin reunaan eikä pääsisi portailta terassille
 * (selaintarkistus 2026-12-23, kohta B).
 */
export function collidesAt(x, z, colliders, radius = 0.3, y, stepUp) {
  if (!Array.isArray(colliders)) return false;
  for (const c of colliders) {
    if (!c || (c.kind !== "building" && c.kind !== "fill-block")) continue;
    const [minX, minY, minZ] = c.min;
    const [maxX, maxY, maxZ] = c.max;
    if (x + radius > minX && x - radius < maxX && z + radius > minZ && z - radius < maxZ) {
      if (y === undefined) return true;
      if (Number.isFinite(stepUp) && maxY <= y + stepUp) continue;
      if (y + TAIKURI30_HEIGHT_M > minY && y < maxY) return true;
    }
  }
  return false;
}

/** Törmäysympyrän säde (m) ja pyyhkäisyn osasiirron enimmäispituus (m). */
export const KARTTAPOHJA_WIZARD_COLLISION_RADIUS_M = 0.3;
export const KARTTAPOHJA_WIZARD_MOVE_SUBSTEP_M = 0.1;

/**
 * Pyyhkäisty liike: siirto (fromX, fromZ) -> (toX, toZ) jaettuna
 * korkeintaan 0,1 m askeliin, jotta ohut seinä ei jää yhden
 * framen siirron väliin (puhelimella 15–23 FPS juoksu on
 * ~0,3 m/frame — vanha loppupisteen tarkistus päästi
 * taikurin seinän läpi). Jokainen osasiirto tarkistetaan;
 * seinään osuessa kokeillaan liukua (ensin x, sitten z),
 * ja jos kumpikaan ei onnistu, liike pysähtyy seinään.
 * - colliders: kirjaston törmäyslaatikot (kind "building").
 * - opts.radius: taikurin ympyrän säde (0,3 m).
 * - opts.groundYAt(x, z): maan korkeus (valinnainen) — kun
 *   annettu, törmäys on y-tietoinen (jalkojen korkeus =
 *   maan korkeus kohteessa) ja maassa sovelletaan
 *   reunasääntöä: ylös saa nousta korkeintaan maxStepUp,
 *   alas pudota korkeintaan maxDrop — paitsi portailla /
 *   terassilla (opts.stairsAt), jossa raja on
 *   maxStepUpStairs/maxDropStairs (yläportaat 0,7 m).
 *   Ilmassa (opts.airborne) reunasääntö ei päde (hypystä
 *   saa pudota alas), mutta seinät estävät yhä.
 * - Jos lähtöpaikka on jo esteen sisällä (tallennettu paikka
 *   ennen korjausta), sallitaan vain ulospäin suuntautuva liike:
 *   kohteen on oltava esteen ulkopuolella tai lähempänä
 *   ulospääsyä (tunkeutumissyvyys pienenee) — korjauskierros 6,
 *   kohta 9: vanha "liike ulos sallitaan" ohitti seinähaaran
 *   kokonaan, joten (18,52) → (18,60) käveli rakennuksen läpi
 *   (päätyi (18,00, 59,52), yhä colliderin sisällä).
 * Palauttaa { x, z, moved } (moved = etenikö lainkaan).
 */
export function resolveWizardMove(fromX, fromZ, toX, toZ, colliders, opts = {}) {
  const radius = opts.radius ?? KARTTAPOHJA_WIZARD_COLLISION_RADIUS_M;
  const groundYAt = typeof opts.groundYAt === "function" ? opts.groundYAt : null;
  const stairsAt = typeof opts.stairsAt === "function" ? opts.stairsAt : null;
  const airborne = !!opts.airborne;
  const maxStepUp = opts.maxStepUp ?? 0.35;
  const maxStepUpStairs = opts.maxStepUpStairs ?? 0.75;
  const maxDrop = opts.maxDrop ?? 0.35;
  const maxDropStairs = opts.maxDropStairs ?? 0.75;
  const dx = toX - fromX, dz = toZ - fromZ;
  const dist = Math.hypot(dx, dz);
  if (dist < 1e-9) return { x: fromX, z: fromZ, moved: false };
  const yAt = (x, z) => (groundYAt ? groundYAt(x, z) : undefined);
  const onStairs = (x, z) => (stairsAt ? stairsAt(x, z) : false);
  // Reuna: kohteen maan korkeus saa nousta/pudota vain rajan
  // verran lähtöpaikan maasta (maassa; ilmassa hypystä saa pudota).
  const ledgeOk = (cx, cz, nx, nz) => {
    if (airborne || !groundYAt) return true;
    const fromY = yAt(cx, cz), toY = yAt(nx, nz);
    if (fromY === undefined || toY === undefined) return true;
    const up = (onStairs(cx, cz) || onStairs(nx, nz)) ? maxStepUpStairs : maxStepUp;
    const down = (onStairs(cx, cz) || onStairs(nx, nz)) ? maxDropStairs : maxDrop;
    return toY - fromY <= up && fromY - toY <= down;
  };
  const blockedAt = (x, z) => {
    // Asteltavuus (2026-12-23, kohta B): portailla/terassilla
    // nousuraja on maxStepUpStairs, muualla maxStepUp — laatikko,
    // jonka päälle taikuri voi astua, ei estä (reunasääntö
    // tarkistaa nousun). Ilmassa stepUp on 0 (hypystä ei
    // astuta seinän päälle).
    const stepUp = airborne ? 0 : ((onStairs(x, z)) ? maxStepUpStairs : maxStepUp);
    return collidesAt(x, z, colliders, radius, yAt(x, z), stepUp);
  };
  // Tunkeutumissyvyys (m): pienin työntö, joka vie ympyrän
  // ulos sitä estävästä laatikosta — sama estotesti kuin
  // blockedAt:ssa (y + stepUp), joten syvyys > 0 täsmälleen
  // silloin kun blockedAt on tosi. Käytetään vain sisällä
  // aloitettaessa: askel on "ulospäin", jos kohde on esteen
  // ulkopuolella tai syvyys pienenee (korjauskierros 6,
  // kohta 9).
  const penetrationDepth = (x, z) => {
    if (!Array.isArray(colliders)) return 0;
    const y = yAt(x, z);
    const stepUp = airborne ? 0 : ((onStairs(x, z)) ? maxStepUpStairs : maxStepUp);
    let depth = Infinity;
    for (const c of colliders) {
      if (!c || (c.kind !== "building" && c.kind !== "fill-block")) continue;
      const [minX, minY, minZ] = c.min;
      const [maxX, maxY, maxZ] = c.max;
      if (x + radius > minX && x - radius < maxX && z + radius > minZ && z - radius < maxZ) {
        if (y !== undefined) {
          if (Number.isFinite(stepUp) && maxY <= y + stepUp) continue;
          if (!(y + TAIKURI30_HEIGHT_M > minY && y < maxY)) continue;
        }
        const d = Math.min(x + radius - minX, maxX - (x - radius), z + radius - minZ, maxZ - (z - radius));
        if (d < depth) depth = d;
      }
    }
    return depth === Infinity ? 0 : depth;
  };
  const n = Math.max(1, Math.ceil(dist / KARTTAPOHJA_WIZARD_MOVE_SUBSTEP_M));
  // Liuku (akseli- tai kohtisuora): ehdokkaan on oltava aito siirto
  // (ei nykyinen sijainti) ja läpäistävä sekä collider- että
  // reunasääntö. Puhdas akseliliike tekee (px, z):sta nykyisen
  // sijainnin (no-op) — se ei ole liuku, vaan jumitus.
  const slideOk = (cx, cz, nx, nz) =>
    Math.hypot(nx - cx, nz - cz) > 1e-9 && !blockedAt(nx, nz) && ledgeOk(cx, cz, nx, nz);
  let x = fromX, z = fromZ;
  for (let i = 0; i < n; i++) {
    // Jäljellä oleva matka kohteeseen (liuku muuttaa suuntaa).
    const rx = toX - x, rz = toZ - z;
    const remaining = Math.hypot(rx, rz);
    if (remaining < 1e-9) break;
    const stepLen = Math.min(KARTTAPOHJA_WIZARD_MOVE_SUBSTEP_M, remaining);
    const px = x + (rx / remaining) * stepLen;
    const pz = z + (rz / remaining) * stepLen;
    // Kohtisuora pako (korjauskierros 5, bugi 1): kun akseliliuvut
    // epäonnistuvat tai ovat degeneroituneita, kokeile todellisia
    // kohtisuoria siirtoja liikesuunnasta (perp = (-dz, dx),
    // stepLen-mittaisia), järjestettynä jäljellä olevaan suuntaan
    // pistetulon mukaan laskevasti. Ensimmäinen läpäisevä
    // (collider + reuna) voittaa — taikuri liukuu reunaa/seinää
    // pitkin sen sijaan että pysähtyisi kuolleena. Ei uusia
    // rajoja: ehdokas käy läpi samat tarkistukset kuin liuvut.
    const perpEscape = () => {
      const ux = rx / remaining, uz = rz / remaining;
      const perpX = -uz, perpZ = ux;
      const dot = perpX * ux + perpZ * uz;
      const cands = [
        { nx: x + perpX * stepLen, nz: z + perpZ * stepLen, dot },
        { nx: x - perpX * stepLen, nz: z - perpZ * stepLen, dot: -dot },
      ].sort((a, b) => b.dot - a.dot);
      for (const c of cands) {
        if (slideOk(x, z, c.nx, c.nz)) { x = c.nx; z = c.nz; return true; }
      }
      return false;
    };
    // Lähtöpaikka esteen sisällä: liike ulos sallitaan.
    const wasOutside = !blockedAt(x, z);
    if (wasOutside && blockedAt(px, pz)) {
      // Seinä: liuku ensin pelkällä x:llä, sitten pelkällä z:llä,
      // sitten kohtisuora pako.
      if (slideOk(x, z, px, z)) { x = px; continue; }
      if (slideOk(x, z, x, pz)) { z = pz; continue; }
      if (perpEscape()) continue;
      break;
    }
    if (!wasOutside) {
      // Sisällä aloitettaessa (korjauskierros 6, kohta 9): vain
      // ulospäin — kohde esteen ulkopuolella tai syvyys
      // pienenee. Suora askel, akseliliuvut ja kohtisuora pako
      // samalla ehdolla; muuten pysähdytään (ei kävellä
      // syvemmälle rakennukseen).
      const depthNow = penetrationDepth(x, z);
      const outOk = (nx, nz) =>
        Math.hypot(nx - x, nz - z) > 1e-9 &&
        (!blockedAt(nx, nz) || penetrationDepth(nx, nz) < depthNow - 1e-9) &&
        ledgeOk(x, z, nx, nz);
      if (outOk(px, pz)) { x = px; z = pz; continue; }
      if (outOk(px, z)) { x = px; continue; }
      if (outOk(x, pz)) { z = pz; continue; }
      const ux = rx / remaining, uz = rz / remaining;
      const perpX = -uz, perpZ = ux;
      if (outOk(x + perpX * stepLen, z + perpZ * stepLen)) { x += perpX * stepLen; z += perpZ * stepLen; continue; }
      if (outOk(x - perpX * stepLen, z - perpZ * stepLen)) { x -= perpX * stepLen; z -= perpZ * stepLen; continue; }
      break;
    }
    if (!ledgeOk(x, z, px, pz)) {
      // Reuna (nousu/pudotus liian jyrkkä): liuku reunaa pitkin,
      // sitten kohtisuora pako.
      if (slideOk(x, z, px, z)) { x = px; continue; }
      if (slideOk(x, z, x, pz)) { z = pz; continue; }
      if (perpEscape()) continue;
      break;
    }
    x = px; z = pz;
  }
  return { x, z, moved: Math.hypot(x - fromX, z - fromZ) > 1e-9 };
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
  const colliders = env.colliders;
  const groundYAt = typeof env.groundYAt === "function" ? env.groundYAt : null;
  const stairsAt = typeof env.stairsAt === "function" ? env.stairsAt : null;
  // Maan korkeus sijainnin mukaan (portaat/terassi/laituri/tasanne);
  // ilman funktiota vanha kiinteä groundY (esikatselu: 0).
  const groundYAtPos = (x, z) => (groundYAt ? groundYAt(x, z) : (env.groundY ?? 0));
  let s = { ...state };
  // Toiminnon ajastin etenee; lopussa toiminto päättyy.
  if (s.action) {
    const dur = TAIKURI30_ACTIONS[s.action.kind] || 0;
    const t = s.action.t + dt;
    if (t >= dur) s = { ...s, action: null };
    else s = { ...s, action: { kind: s.action.kind, t } };
    s = jumpStep(s, dt, groundYAtPos(s.x, s.z));
    return { ...s, moving: false };
  }
  // Uusi toiminto (vain maasta).
  if (input?.action && TAIKURI30_ACTIONS[input.action] && !s.airborne) {
    return { ...s, action: { kind: input.action, t: 0 }, moving: false };
  }
  // Hyppy (vain maasta).
  if (input?.jump) s = startJump(s);
  // Liike: pyyhkäisty törmäys (jaettu askeliin) + reunasääntö —
  // seinät estävät myös ilmassa (hypyllä ei pääse seinän läpi),
  // mutta reuna (pudotus/nousu) koskee vain maassa kävelyä.
  const bx = s.x, bz = s.z;
  const moved = moveTaikuri30(s, input?.move || { x: 0, z: 0 }, dt, !!input?.run);
  s = moved;
  if (colliders) {
    const r = resolveWizardMove(bx, bz, moved.x, moved.z, colliders, { groundYAt, stairsAt, airborne: s.airborne });
    s = { ...s, x: r.x, z: r.z, moving: s.moving && r.moved };
  }
  // Kävelyanimaation vaihe matkan mukaan (kuten taikurilla).
  const walked = Math.hypot(s.x - bx, s.z - bz);
  s.walkPhase = (s.walkPhase || 0) + walked / 0.6 * Math.PI;
  const targetAmp = s.moving ? Math.min(1, Math.hypot(input?.move?.x || 0, input?.move?.z || 0)) : 0;
  s.walkAmp = (s.walkAmp || 0) + (targetAmp - (s.walkAmp || 0)) * Math.min(1, dt * 8);
  // Maan korkeus laskeutumispaikalla: maassa y napsahtaa maan
  // pinnalle (portaat nousevat alla), ilmassa hyppy laskeutuu
  // samalle korkeudelle — ei maan läpi portailla.
  const groundY = groundYAtPos(s.x, s.z);
  if (!s.airborne) s = { ...s, y: groundY };
  s = jumpStep(s, dt, groundY);
  // Laskeutumisen turvaverkko: jos taikuri päätyi rakennuksen
  // sisään (tallennettu paikka / ulkopuolinen siirto), palaa
  // askeleen alkupaikkaan — ei jäädä seinän sisään. Asteltava
  // laatikko (terassilaatta yläportaalta) ei ole "sisään
  // päätyminen" — sama stepUp kuin pyyhkäisyssä (2026-12-23,
  // kohta B), muuten taikuri jumittuu terassin reunaan.
  if (!s.airborne && colliders) {
    const stepUp = stairsAt && stairsAt(s.x, s.z) ? 0.75 : 0.35;
    if (collidesAt(s.x, s.z, colliders, 0.3, groundY, stepUp)) {
      s = { ...s, x: bx, z: bz };
    }
  }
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
