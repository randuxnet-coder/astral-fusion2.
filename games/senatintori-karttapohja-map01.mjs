/**
 * Senaatintori-karttapohjan apuikkuna (vaihe 1).
 *
 * Sama karttapohja, eri näkymä: päänäkymä näyttää kirjaston 3D:nä,
 * tämä ikkuna näyttää saman datan ylhäältä 2D-projektiona
 * (ortografinen, pohjoinen ylös). Pohja on Seikan dragon-map01.mjs
 * (tuotannossa todistettu raahattava/pienennettävä ikkuna + sama
 * D14B-geometria syöttää 3D:n ja 2D:n); koon muutos on uusi
 * vaatimus, jota Seikan ikkunassa ei ole.
 *
 * 2D-näkymä on projektio 3D-geometriasta (x,z-taso), ei erillinen
 * piirretty kartta: pohja esirenderöidään kerran kirjaston
 * faces()-kolmioista offscreen-canvasiin (kerroksittain:
 * pohja / kiskot / puisto, jotta kerrokset voi piilottaa), ja
 * päälle piirretään joka päivityksellä kameramerkki +
 * katselusuunta sekä valinnainen 9×9-ruudukko.
 *
 * Kristalleja ei näytetä tässä ikkunassa (korjauskierros
 * 2026-12-15, kohta 6): data jää kirjastoon, mutta näkymä ei
 * piirrä niitä eikä HUD ilmoita niitä.
 *
 * Ohjaimet: ikkuna näyttää oletuksena vain pienen zoom-klusterin
 * (+/−); muut ohjaimet (kerrokset, kameranäkymät) näkyvät vain
 * kun ikkunaa osoitetaan, siinä on näppäimistön kohdistus tai
 * ⋯-nappi on kiinnittänyt ne näkyviin (korjauskierros, kohta 7).
 *
 * Ei peliä tässä ikkunassa: ei pitkää painallusta, ei hahmon
 * ohjausta — vain kartan katselu + 3D-kameran ohjaus
 * (näkymät "Torin keskeltä" / "Kirkolta" / "Ylhäältä", Palauta).
 */
import { createSenatintori } from "./astral-world-senatintori01.mjs";

export const KARTTAPOHJA_MAP_BOUNDS = Object.freeze({ minX: -165, maxX: 165, minZ: -151, maxZ: 139 });
export const KARTTAPOHJA_MAP_PREFS_KEY = "astral.senatintori.karttapohja.map.v1";
// Observatorio (korjauskierros 7, lisäys 2 — Mika 2026-12-16
// 11:14 EET): nosturin kyltti on linkki takaisin observatorioon.
// Kohde on observatorio-sovellus reposta (dist/observatorio/
// index.html), joka tarjoillaan polusta /observatorio/
// (vercel.json: /observatorio -> 308 /observatorio/ ->
// /observatorio/index.html). Suhteellinen polku toimii sekä
// esikatselussa että tuotannossa
// (https://astral-fusion2-alfa.vercel.app/observatorio/).
export const KARTTAPOHJA_OBSERVATORY_URL = "/observatorio/";
export const KARTTAPOHJA_MAP_CANVAS_WIDTH = 660;
export const KARTTAPOHJA_MAP_CANVAS_HEIGHT = 580;

// Kameramerkin koko 2D-kartalla (canvas-pikseleinä, 660×580):
// aiempi 5 px piste + 14 px viiva oli ~1 px näytöllä, kun 150 px
// leveä ikkuna skaalaa canvasin 0,23-kertaiseksi — merkki ei
// erottunut lainkaan. Merkki on nyt varsi + kärki + 7 px piste,
// punainen valkoisella reunalla, ja sen ympärillä puoliläpinäkyvä
// sektori (säde 110 px, kulma 60°), joka erottuu myös vaalealla
// maalla ja vihreällä puistolla.
// Korjauskierros 6, kohta 2: kierrosten 3–5 kolmio (46 px,
// lähes yhtä leveä kuin pitkä, kanta kameran takana) luki
// selaimessa yhä vastakkaisena, vaikka Node-laskenta osoitti
// sen ja sektorin samaan suuntaan kaikissa näkymissä —
// pikkuruinen lähes tasasivuinen kolmio ei vain lue nuolena
// 0,2–0,3-kertaisessa skaalassa. Nyt yksiselitteinen nuoli:
// 6 px varsi kamerapisteestä kärkeen + kapea 24 px kärki
// (20 px leveä, 72 px pitkä) — suunta lukee myös pienenä,
// eikä kärkeä voi sekoittaa kantaan.
export const KARTTAPOHJA_MAP_CAMERA_MARKER = Object.freeze({
  arrowLength: 72,
  arrowHeadLength: 24,
  arrowHeadHalfWidth: 10,
  arrowShaftWidth: 6,
  coneHalfAngle: Math.PI / 6,
  coneRadius: 110,
  coneAlpha: 0.35,
  dotRadius: 7,
  color: "#ff453a",
  outline: "#ffffff",
});

/** Kellonajan ruudukko (tuntia): liukusäätimen askel. */
export const KARTTAPOHJA_TIME_STEP = 0.25;

/**
 * Pyöristä kellonaika liukusäätimen ruudukkoon (0,25 h).
 * Korjauskierros 6, sivuhuomio: automaattikierto eteni
 * 0,0625 h askelin, joten näyttö (tarkka aika, esim. 12:49)
 * ja liukusäätimen nuppi (askeleeseen pyöristetty, 12:45)
 * olivat eri mieltä kierron aikana. Nyt koko kohtaus
 * (demo, apuikkuna, kellotaulu) elää samalla 0,25 h
 * ruudukolla, joten näyttö ≡ nuppi ≡ kohtaus aina.
 */
export function karttapohjaQuantizeHour(hour) {
  if (!Number.isFinite(hour)) return 12;
  return Math.round(clamp(hour, 0, 24) / KARTTAPOHJA_TIME_STEP) * KARTTAPOHJA_TIME_STEP;
}

/**
 * Apuikkunan yläreunan lattia: ylätunnisteen (#hud) alareuna
 * + 8 px. Kapeassa pystyikkunassa tunnisteen teksti rivittyy
 * kolmelle riville ja tunniste kasvaa — lattia mitataan joka
 * rajauksessa, ei vain luonnissa (korjauskierros 6, sivuhuomio).
 */
export function karttapohjaPanelTopFloor(hudBottom, defaultTop) {
  const floor = Number.isFinite(hudBottom) && hudBottom > 0
    ? Math.ceil(hudBottom) + 8
    : (Number.isFinite(defaultTop) ? defaultTop : 0);
  return Math.max(floor, Number.isFinite(defaultTop) ? defaultTop : 0);
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Oletuskoko/sijainti (Seikan kartan tapaan: pieni, vasen yläkulma).
 * Korjauskierros 4, kohta 6: oletuskoko on LUKITTU — aiemmin se
 * vaihteli latausten välillä (280×290 vs 155×190 px), koska
 * tallennettu leveys (localStorage, aiemman istunnon veto) ja
 * näkymäkohtaiset leveydet (120/132/150) sekoittuivat
 * "oletukseksi". Nyt joka lataus alkaa samasta koosta: 200 px
 * (alle 768 px leveällä näytöllä 132 px, jotta ikkuna mahtuu)
 * ja top 140 px, jotta sivun ylätunniste (#hud, ~120 px)
 * ei peitä ikkunan yläreunaa. Koko muuttuu yhä vedolla ja
 * Koko-napeilla istunnon aikana, mutta sitä ei enää
 * palauteta latausten yli — oletus on aina sama.
 * Pienennetty-tila säilyy vain matalassa maisemanäkymässä. */
export function karttapohjaMapDefaultLayout(viewport = {}) {
  const width = Number.isFinite(viewport.width) ? viewport.width : 1024;
  const height = Number.isFinite(viewport.height) ? viewport.height : 768;
  if (width > height && height < 500) return { width: 200, top: 140, minimized: true };
  if (width < 768) return { width: 132, top: 140, minimized: false };
  return { width: 200, top: 140, minimized: false };
}

/** Rajaa ikkunan sijainti isäntään (ei HUD-varaa tässä näkymässä: yläreuna 4). */
export function karttapohjaMapClampPosition(position = {}, viewport = {}, size = {}) {
  const hostWidth = Number.isFinite(viewport.width) ? viewport.width : 1024;
  const hostHeight = Number.isFinite(viewport.height) ? viewport.height : 768;
  const panelWidth = Number.isFinite(size.width) ? size.width : 132;
  const panelHeight = Number.isFinite(size.height) ? size.height : 220;
  const left = clamp(Number.isFinite(position.left) ? position.left : 8, 4,
    Math.max(4, hostWidth - panelWidth - 4));
  const top = clamp(Number.isFinite(position.top) ? position.top : 64, 4,
    Math.max(4, hostHeight - panelHeight - 4));
  return { left: Math.round(left), top: Math.round(top) };
}

/** Ikkunan leveyden rajaus: min 100 px, max 40 % isännän leveydestä. */
export function karttapohjaMapClampWidth(width, viewport = {}) {
  const hostWidth = Number.isFinite(viewport.width) ? viewport.width : 1024;
  return Math.round(clamp(Number.isFinite(width) ? width : 150, 100, Math.max(100, hostWidth * 0.4)));
}

export function karttapohjaWorldToMap(x, z, width, height, bounds = KARTTAPOHJA_MAP_BOUNDS) {
  const fx = (x - bounds.minX) / (bounds.maxX - bounds.minX);
  const fz = (z - bounds.minZ) / (bounds.maxZ - bounds.minZ);
  return { x: clamp(fx, 0, 1) * width, y: clamp(fz, 0, 1) * height };
}

export function karttapohjaMapToWorld(mx, my, width, height, bounds = KARTTAPOHJA_MAP_BOUNDS) {
  return {
    x: bounds.minX + clamp(mx / width, 0, 1) * (bounds.maxX - bounds.minX),
    z: bounds.minZ + clamp(my / height, 0, 1) * (bounds.maxZ - bounds.minZ),
  };
}

/** Kameran katselusuunta kartalla: yaw, jolla heading = (dx, dz). */
export function karttapohjaCameraYaw(position, target) {
  const dx = target[0] - position[0];
  const dz = target[2] - position[2];
  if (Math.hypot(dx, dz) < 1e-9) return 0;
  return Math.atan2(dx, -dz);
}

export function karttapohjaHeading(yaw) {
  return { x: Math.sin(yaw), y: -Math.cos(yaw) };
}

/**
 * Kameran katselusuunta (yaw) Babylon ArcRotateCamera -parametrista
 * alpha. Babylon: position = target + r·(cos α·sin β, cos β,
 * sin α·sin β), joten katselusuunta (target − position) vaakatasossa
 * on (−cos α, −sin α) ja yaw = atan2(−cos α, sin α).
 * Korjauskierros 7, kohta 1: merkki johdetaan tästä, ei
 * johdetusta `position`-vektorista.
 */
export function karttapohjaCameraYawFromAlpha(alpha) {
  return Math.atan2(-Math.cos(alpha), Math.sin(alpha));
}

/**
 * Kameran paikka Babylon ArcRotateCamera -parametreista
 * (alpha/beta/radius/target) — sama kaava, jolla Babylon laskee
 * `position`in `_getViewMatrix`:issa. Palauttaa null, jos
 * arc-parametrit puuttuvat.
 */
export function karttapohjaCameraPositionFromArc(camera) {
  if (!camera || !Number.isFinite(camera.alpha) || !Number.isFinite(camera.beta)
    || !Number.isFinite(camera.radius) || !camera.target) return null;
  const sb = Math.sin(camera.beta), cb = Math.cos(camera.beta);
  return [
    camera.target[0] + camera.radius * Math.cos(camera.alpha) * sb,
    camera.target[1] + camera.radius * cb,
    camera.target[2] + camera.radius * Math.sin(camera.alpha) * sb,
  ];
}

/**
 * Merkkiä varten: kameran paikka + katselusuunta (yaw).
 * Arc-parametrit ovat arvovaltaiset: Babylon päivittää johdetun
 * `position`-vektorin vasta seuraavassa ruudussa, joten heti
 * näkymän vaihdon / resetin jälkeen `position` on vielä edellisen
 * näkymän arvo ja pelkkä position/target-lasku osoitti vanhaan
 * suuntaan (selaimessa pysyvästi koilliseen). Jos arc-parametreja
 * ei ole, pudotaan takaisin position/target-laskuun.
 */
export function karttapohjaMarkerHeading(camera) {
  const arc = karttapohjaCameraPositionFromArc(camera);
  if (arc) return { position: arc, yaw: karttapohjaCameraYawFromAlpha(camera.alpha) };
  return { position: camera.position, yaw: karttapohjaCameraYaw(camera.position, camera.target) };
}

export function karttapohjaViewBounds(view = {}, bounds = KARTTAPOHJA_MAP_BOUNDS) {
  const zoom = clamp(Number.isFinite(view.zoom) ? view.zoom : 1, 1, 4);
  const w = (bounds.maxX - bounds.minX) / zoom;
  const h = (bounds.maxZ - bounds.minZ) / zoom;
  const midX = (bounds.minX + bounds.maxX) / 2, midZ = (bounds.minZ + bounds.maxZ) / 2;
  const wantX = Number.isFinite(view.center?.x) ? view.center.x : midX;
  const wantZ = Number.isFinite(view.center?.z) ? view.center.z : midZ;
  const cx = clamp(wantX, bounds.minX + w / 2, bounds.maxX - w / 2);
  const cz = clamp(wantZ, bounds.minZ + h / 2, bounds.maxZ - h / 2);
  return { minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - h / 2, maxZ: cz + h / 2 };
}

// Kerrosluokittelu 2D-projektioon: kiskot ja puisto omille
// canvaseilleen, jotta ne voi piilottaa; muu geometria pohjaan.
const TRACK_KINDS = new Set(["tram-bed", "tram-track", "tram-curve-bed", "tram-curve-rail", "tram"]);
const PARK_KINDS = new Set(["park", "park-tree", "tree-trunk", "tree-layer", "tree-canopy", "tree-glow"]);
function layerOf(kind) {
  if (TRACK_KINDS.has(kind)) return "tracks";
  if (PARK_KINDS.has(kind)) return "park";
  return "base";
}

function rgbCss(c) {
  return `rgb(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)})`;
}

function drawFacesOnto(ctx, faces, width, height, bounds, wantLayer) {
  for (const face of faces) {
    if (layerOf(face.kind) !== wantLayer) continue;
    const p0 = karttapohjaWorldToMap(face.v[0][0], face.v[0][2], width, height, bounds);
    const p1 = karttapohjaWorldToMap(face.v[1][0], face.v[1][2], width, height, bounds);
    const p2 = karttapohjaWorldToMap(face.v[2][0], face.v[2][2], width, height, bounds);
    ctx.fillStyle = rgbCss(face.c);
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.closePath?.();
    ctx.fill();
  }
}

/**
 * Esirenderöi 2D-pohja kerroksittain. Palauttaa { base, tracks, park }
 * (canvas-elementit, documentRef:llä luodut). Kutsutaan kerran.
 */
export function renderKarttapohjaLayers(documentRef, world, width = KARTTAPOHJA_MAP_CANVAS_WIDTH, height = KARTTAPOHJA_MAP_CANVAS_HEIGHT) {
  const faces = world.faces();
  const layers = {};
  for (const layer of ["base", "tracks", "park"]) {
    const canvas = documentRef.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext?.("2d");
    if (ctx) drawFacesOnto(ctx, faces, width, height, KARTTAPOHJA_MAP_BOUNDS, layer);
    layers[layer] = canvas;
  }
  return layers;
}

/**
 * Piirrä kameramerkki + katselusuunta 2D-kartalle: puoliläpinäkyvä
 * katselusuuntasektori (kärki kameran kohdalla, aukeaa katselun
 * suuntaan, säde selvästi merkkiä pidempi) + punainen kolmio +
 * valkoinen keskipiste punaisella renkaalla. Koko on mitoitettu
 * niin, että merkki erottuu myös 132–150 px leveässä ikkunassa
 * (canvas skaalautuu ~0,23-kertaiseksi).
 */
export function drawKarttapohjaCameraMarker(ctx, {
  width, height, camera, view = {},
  marker = KARTTAPOHJA_MAP_CAMERA_MARKER,
}) {
  if (!camera?.target || (!camera.position && !Number.isFinite(camera.alpha))) return false;
  const bounds = karttapohjaViewBounds(view);
  // Korjauskierros 7, kohta 1: suunta arc-parametreista
  // (alpha/beta/radius), ei johdetusta position-vektorista —
  // position on heti näkymän vaihdon jälkeen vielä vanha.
  const { position, yaw } = karttapohjaMarkerHeading(camera);
  const p = karttapohjaWorldToMap(position[0], position[2], width, height, bounds);
  const h = karttapohjaHeading(yaw);
  const half = marker.coneHalfAngle;
  // Sektori ensin (alle): puoliläpinäkyvä, 60°, säde 110 px.
  // Pelkkä nuoli näytti samalta kuin merkki itse, eikä
  // katselusuuntakartiota erottanut (korjauskierros kohta 2).
  const headingAngle = Math.atan2(h.y, h.x);
  ctx.save?.();
  ctx.globalAlpha = marker.coneAlpha;
  ctx.fillStyle = marker.color;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.arc(p.x, p.y, marker.coneRadius, headingAngle - half, headingAngle + half);
  ctx.closePath?.();
  ctx.fill();
  ctx.restore?.();
  // Nuoli (korjauskierros 6, kohta 2): varsi kamerapisteestä
  // kärjen kantaan + kapea kärki. Kärki on arrowLengthin
  // päässä kamerasta katselun suunnassa; varsi tekee
  // suunnasta yksiselitteisen myös 0,2-kertaisessa skaalassa,
  // jossa pelkkä kolmio luki läiskänä.
  const tip = { x: p.x + h.x * marker.arrowLength, y: p.y + h.y * marker.arrowLength };
  const headBase = {
    x: p.x + h.x * (marker.arrowLength - marker.arrowHeadLength),
    y: p.y + h.y * (marker.arrowLength - marker.arrowHeadLength),
  };
  const perp = { x: -h.y, y: h.x };
  ctx.strokeStyle = marker.color;
  ctx.lineWidth = marker.arrowShaftWidth;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(headBase.x, headBase.y);
  ctx.stroke();
  const headLeft = { x: headBase.x + perp.x * marker.arrowHeadHalfWidth, y: headBase.y + perp.y * marker.arrowHeadHalfWidth };
  const headRight = { x: headBase.x - perp.x * marker.arrowHeadHalfWidth, y: headBase.y - perp.y * marker.arrowHeadHalfWidth };
  ctx.fillStyle = marker.color;
  ctx.strokeStyle = marker.outline;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.lineTo(headLeft.x, headLeft.y);
  ctx.lineTo(headRight.x, headRight.y);
  ctx.closePath?.();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = marker.outline;
  ctx.beginPath();
  ctx.arc(p.x, p.y, marker.dotRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = marker.color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, marker.dotRadius - 3, 0, Math.PI * 2);
  ctx.fill();
  return true;
}

/**
 * Piirrä 2D-näkymä: kerrokset (zoom-ikkuna) + kameramerkki.
 * ctx on näkyvän canvasin 2D-konteksti. Kristalleja ei piirretä
 * (poistettu näkymästä korjauskierroksella 2026-12-15).
 */
export function drawKarttapohjaMap(ctx, {
  width, height, layers, camera = null,
  showTracks = true, showPark = true, showGrid = false,
  view = {},
}) {
  ctx.clearRect(0, 0, width, height);
  const bounds = karttapohjaViewBounds(view);
  // Lähde-ikkuna esirenderöidyistä kerroksista (koko kartta 660×580).
  const sx = ((bounds.minX - KARTTAPOHJA_MAP_BOUNDS.minX) /
    (KARTTAPOHJA_MAP_BOUNDS.maxX - KARTTAPOHJA_MAP_BOUNDS.minX)) * KARTTAPOHJA_MAP_CANVAS_WIDTH;
  const sy = ((bounds.minZ - KARTTAPOHJA_MAP_BOUNDS.minZ) /
    (KARTTAPOHJA_MAP_BOUNDS.maxZ - KARTTAPOHJA_MAP_BOUNDS.minZ)) * KARTTAPOHJA_MAP_CANVAS_HEIGHT;
  const sw = ((bounds.maxX - bounds.minX) /
    (KARTTAPOHJA_MAP_BOUNDS.maxX - KARTTAPOHJA_MAP_BOUNDS.minX)) * KARTTAPOHJA_MAP_CANVAS_WIDTH;
  const sh = ((bounds.maxZ - bounds.minZ) /
    (KARTTAPOHJA_MAP_BOUNDS.maxZ - KARTTAPOHJA_MAP_BOUNDS.minZ)) * KARTTAPOHJA_MAP_CANVAS_HEIGHT;
  const drawLayer = (canvas) => {
    if (!canvas) return;
    if (typeof ctx.drawImage === "function") ctx.drawImage(canvas, sx, sy, sw, sh, 0, 0, width, height);
  };
  drawLayer(layers?.base);
  if (showTracks) drawLayer(layers?.tracks);
  if (showPark) drawLayer(layers?.park);

  if (showGrid) {
    // 9×9-ruudukko (x/z-jako, sama kuin 9×9×9-solujako tasossa).
    ctx.strokeStyle = "#ffffff55";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 1; i < 9; i++) {
      const fx = (i / 9) * width, fz = (i / 9) * height;
      ctx.moveTo(fx, 0); ctx.lineTo(fx, height);
      ctx.moveTo(0, fz); ctx.lineTo(width, fz);
    }
    ctx.stroke();
  }
  if (camera?.position && camera?.target) {
    drawKarttapohjaCameraMarker(ctx, { width, height, camera, view });
  }
  return true;
}

function readPrefs(storage) {
  try {
    return JSON.parse(storage?.getItem?.(KARTTAPOHJA_MAP_PREFS_KEY) || "null") || {};
  } catch {
    return {};
  }
}

function writePrefs(storage, prefs) {
  try {
    storage?.setItem?.(KARTTAPOHJA_MAP_PREFS_KEY, JSON.stringify(prefs));
  } catch { /* prefs are best-effort */ }
}

/**
 * Luo apuikkuna isäntäelementtiin.
 * @param {object} args { host, world?, getCamera?, setCameraView?,
 *   timeOfDay?, documentRef?, storage?, initiallyOpen? }
 * getCamera() -> { position:[x,y,z], target:[x,y,z],
 *   alpha, beta, radius } | null — alpha/beta/radius ovat
 *   ArcRotateCamera -parametrit (arvovaltaiset; position on
 *   niistä johdettu ja voi olla hetken vanha, ks.
 *   karttapohjaMarkerHeading).
 * setCameraView(name) — "square" | "church" | "top" | "start".
 * timeOfDay: { hour?, auto?, onChange? } — kellonajan ohjaus
 * (korjauskierros 5, valaistus): onChange({ hour, auto })
 * kutsutaan joka muutoksella; demo soveltaa tunnin 3D-näkymään.
 */
export function createSenatintoriKarttapohjaMap({
  host,
  world = createSenatintori(),
  getCamera = () => null,
  setCameraView = null,
  timeOfDay = null,
  documentRef = globalThis.document,
  storage = globalThis.localStorage,
  initiallyOpen = true,
} = {}) {
  if (!host || !documentRef?.createElement) return null;
  const view = documentRef.defaultView || globalThis;
  const prefs = readPrefs(storage);
  // Kristalleja ei lueta tähän näkymään (poistettu 2026-12-15):
  // world.crystals() jää kirjastoon, näkymä ei käytä sitä.

  const hostRect0 = host.getBoundingClientRect?.();
  const mapLayout = karttapohjaMapDefaultLayout({
    width: hostRect0?.width || view.innerWidth || 1024,
    height: hostRect0?.height || view.innerHeight || 768,
  });
  // Oletussijainti sivun ylätunnisteen alle (korjauskierros 4,
  // kohta 6): #hud on kiinteä ylätunniste (~120 px työpöydällä,
  // korkeampi kapealla näytöllä), ja ikkunan top 64 px vei sen
  // yläreunan tunnisteen alle. Mitataan tunnisteen alareuna,
  // jos se on sivulla; muuten käytetään layoutin top-arvoa.
  let defaultTop = mapLayout.top;
  try {
    const hudBottom = documentRef.querySelector?.("#hud")?.getBoundingClientRect?.().bottom;
    if (Number.isFinite(hudBottom) && hudBottom > 0) defaultTop = Math.ceil(hudBottom) + 8;
  } catch { /* ei HUD-mittausta stub-DOMissa */ }
  const panel = documentRef.createElement("section");
  panel.className = "senatintori-karttapohja-map";
  panel.setAttribute("aria-label", "Senaatintori-kartta");
  // Oletusleveys on lukittu (korjauskierros 4, kohta 6):
  // tallennettua leveyttä ei enää palauteta latausten yli,
  // joten joka lataus alkaa samasta koosta.
  const panelWidth = mapLayout.width;
  panel.style.cssText = "position:absolute;left:8px;top:" + defaultTop + "px;z-index:130;width:" +
    panelWidth + "px;max-width:40vw;background:rgba(12,28,44,.84);border:1px solid #d5bd85;border-radius:10px;color:#f5e8c9;font:12px system-ui;box-shadow:0 4px 16px #0008;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;";
  if (Number.isFinite(prefs.left)) panel.style.left = prefs.left + "px";
  // Tallennettu top rajataan ylätunnisteen alle (korjauskierros 5,
  // kohta 6): vanha tallennettu top (esim. 64 px) vei ikkunan
  // otsikkorivin #hud:n alle, eikä "🗺 Senaatintori" näkynyt.
  if (Number.isFinite(prefs.top)) panel.style.top = Math.max(prefs.top, defaultTop) + "px";

  const header = documentRef.createElement("div");
  header.style.cssText = "display:flex;align-items:center;gap:6px;padding:6px 8px;cursor:grab;user-select:none;-webkit-user-select:none;";
  const title = documentRef.createElement("span");
  title.textContent = "🗺 Senaatintori";
  title.style.cssText = "flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700;";
  const minButton = documentRef.createElement("button");
  minButton.type = "button";
  minButton.textContent = "–";
  minButton.setAttribute("aria-label", "Pienennä kartta");
  const controlsButton = documentRef.createElement("button");
  controlsButton.type = "button";
  controlsButton.textContent = "⋯";
  controlsButton.setAttribute("aria-label", "Näytä tai piilota kartan ohjaimet");
  if (controlsButton.dataset) controlsButton.dataset.tool = "toggle-controls";
  const closeButton = documentRef.createElement("button");
  closeButton.type = "button";
  closeButton.textContent = "×";
  closeButton.setAttribute("aria-label", "Sulje kartta");
  for (const b of [minButton, controlsButton, closeButton]) {
    b.style.cssText = "flex:0 0 auto;min-width:28px;min-height:28px;border:1px solid #ffffff66;border-radius:6px;background:#10232d88;color:#fff;font:16px system-ui;touch-action:manipulation;";
  }
  header.append(title, controlsButton, minButton, closeButton);

  const body = documentRef.createElement("div");
  body.style.cssText = "padding:0 6px 6px;";
  const canvas = documentRef.createElement("canvas");
  canvas.width = KARTTAPOHJA_MAP_CANVAS_WIDTH;
  canvas.height = KARTTAPOHJA_MAP_CANVAS_HEIGHT;
  canvas.style.cssText = "display:block;width:100%;height:auto;border-radius:6px;background:#081426;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;";
  panel.append(header, body);

  const reopen = documentRef.createElement("button");
  reopen.type = "button";
  reopen.textContent = "🗺 Kartta";
  reopen.setAttribute("aria-label", "Avaa Senaatintori-kartta");
  reopen.style.cssText = "position:absolute;left:8px;top:" + defaultTop + "px;z-index:130;min-height:36px;padding:6px 10px;border:1px solid #d5bd85;border-radius:9px;background:rgba(12,28,44,.84);color:#f5e8c9;font:700 12px system-ui;box-shadow:0 4px 16px #0008;";
  reopen.style.display = "none";

  let open = prefs.open !== false && initiallyOpen !== false;
  let minimized = typeof prefs.minimized === "boolean" ? prefs.minimized : mapLayout.minimized;
  let destroyed = false;

  let showTracks = prefs.showTracks !== false;
  let showPark = prefs.showPark !== false;
  let showGrid = prefs.showGrid === true;
  let controlsPinned = prefs.controlsPinned === true;
  let mapView = {
    zoom: clamp(Number.isFinite(prefs.zoom) ? prefs.zoom : 1, 1, 4),
    center: null,
  };
  function saveViewPrefs() {
    prefs.zoom = mapView.zoom;
    prefs.showTracks = showTracks;
    prefs.showPark = showPark;
    prefs.showGrid = showGrid;
    prefs.controlsPinned = controlsPinned;
    writePrefs(storage, prefs);
  }

  // Ohjaimet (kerrokset + kameranäkymät) ovat oletuksena piilossa;
  // näkyvissä vain hoverissa, kohdistuksessa tai ⋯-kiinnityksellä.
  // Zoom (+/−) on aina näkyvissä omana pienenä klusterinaan
  // kartan alakulmassa, jotta karttaa voi lähentää ilman
  // ohjainrivin avaamista.
  const controlsWrap = documentRef.createElement("div");
  controlsWrap.style.cssText = "display:none;";
  const toolbar = documentRef.createElement("div");
  toolbar.style.cssText = "display:flex;flex-wrap:wrap;gap:4px;padding:6px 0;";
  const toolButtons = {};
  function makeTool(tool, text, label, toggle = false, parent = toolbar) {
    const b = documentRef.createElement("button");
    b.type = "button";
    b.textContent = text;
    b.setAttribute("aria-label", label);
    if (toggle) b.setAttribute("aria-pressed", "false");
    if (b.dataset) b.dataset.tool = tool;
    b.style.cssText = "flex:0 0 auto;white-space:nowrap;min-width:28px;min-height:28px;padding:2px 6px;border:1px solid #ffffff66;border-radius:6px;background:#10232d88;color:#fff;font:12px system-ui;touch-action:manipulation;";
    toolButtons[tool] = b;
    parent.append(b);
    return b;
  }
  const centerButton = makeTool("center", "◎", "Näytä koko kartta");
  const tracksButton = makeTool("tracks", "🛤", "Näytä tai piilota raitiotie", true);
  const parkButton = makeTool("park", "🌳", "Näytä tai piilota puisto", true);
  const gridButton = makeTool("grid", "▦", "Näytä tai piilota 9×9-ruudukko", true);
  const viewRow = documentRef.createElement("div");
  viewRow.style.cssText = "display:flex;flex-wrap:wrap;gap:4px;padding:0 0 6px;";
  function makeViewButton(tool, text, label) {
    const b = documentRef.createElement("button");
    b.type = "button";
    b.textContent = text;
    b.setAttribute("aria-label", label);
    if (b.dataset) b.dataset.tool = tool;
    b.style.cssText = "flex:1 1 auto;white-space:nowrap;min-height:28px;padding:2px 6px;border:1px solid #ffffff66;border-radius:6px;background:#10232d88;color:#fff;font:12px system-ui;touch-action:manipulation;";
    toolButtons[tool] = b;
    viewRow.append(b);
    return b;
  }
  const squareViewButton = makeViewButton("view-square", "Torin keskeltä", "Kamera: torin keskeltä");
  const churchViewButton = makeViewButton("view-church", "Kirkolta", "Kamera: kirkolta");
  const topViewButton = makeViewButton("view-top", "Ylhäältä", "Kamera: ylhäältä");
  const resetViewButton = makeViewButton("view-start", "Palauta", "Palauta aloituskuvakulma");
  controlsWrap.append(toolbar, viewRow);

  // Kellonaika + valaistus (korjauskierros 5, valaistus):
  // liukusäädin 0–24 h + esiasetukset (aamu/keskipäivä/ilta/yö)
  // + automaattinen kierto. Rivi on ohjainkääreessä (piilossa
  // oletuksena, kuten muutkin ohjaimet) — aikaohjain ei vie
  // tilaa kartalta. Tila tallentuu prefseihin, oletus 12:00.
  let timeHour = karttapohjaQuantizeHour(
    Number.isFinite(prefs.timeHour) ? prefs.timeHour
      : (Number.isFinite(timeOfDay?.hour) ? timeOfDay.hour : 12));
  let timeAuto = prefs.timeAuto === true || timeOfDay?.auto === true;
  const timeRow = documentRef.createElement("div");
  timeRow.style.cssText = "display:flex;flex-wrap:wrap;gap:4px;align-items:center;padding:0 0 6px;";
  const timeIcon = documentRef.createElement("span");
  timeIcon.textContent = "🕐";
  timeIcon.style.cssText = "flex:0 0 auto;";
  const timeSlider = documentRef.createElement("input");
  timeSlider.type = "range";
  timeSlider.min = "0";
  timeSlider.max = "24";
  timeSlider.step = "0.25";
  timeSlider.value = String(timeHour);
  timeSlider.setAttribute("aria-label", "Kellonaika");
  if (timeSlider.dataset) timeSlider.dataset.tool = "time-slider";
  timeSlider.style.cssText = "flex:1 1 90px;min-width:80px;min-height:28px;touch-action:manipulation;";
  const timeLabel = documentRef.createElement("span");
  if (timeLabel.dataset) timeLabel.dataset.tool = "time-label";
  timeLabel.style.cssText = "flex:0 0 auto;min-width:38px;text-align:right;font-variant-numeric:tabular-nums;";
  timeRow.append(timeIcon, timeSlider, timeLabel);
  const timeAutoButton = makeTool("time-auto", "▶ Kierto", "Käynnistä tai pysäytä kellon automaattinen kierto", true, timeRow);
  const timePresetRow = documentRef.createElement("div");
  timePresetRow.style.cssText = "display:flex;flex-wrap:wrap;gap:4px;padding:0 0 6px;";
  const timeMorningButton = makeTool("time-morning", "Aamu", "Kellonaika: aamu (7.30)", false, timePresetRow);
  const timeNoonButton = makeTool("time-noon", "Keskipäivä", "Kellonaika: keskipäivä (12.00)", false, timePresetRow);
  const timeEveningButton = makeTool("time-evening", "Ilta", "Kellonaika: ilta (18.30)", false, timePresetRow);
  const timeNightButton = makeTool("time-night", "Yö", "Kellonaika: yö (23.00)", false, timePresetRow);
  controlsWrap.append(timeRow, timePresetRow);
  function formatTimeLabel(hour) {
    // Minuutit pyöristetään kokonaisuutena (korjauskierros 6):
    // vanha erillinen minuuttipyöristys antoi 23:60, kun
    // tunti oli 23,999.
    const totalMinutes = Math.round(hour * 60);
    const h = Math.floor(totalMinutes / 60) % 24;
    const m = totalMinutes % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }
  function syncTimeUi() {
    timeSlider.value = String(timeHour);
    timeLabel.textContent = formatTimeLabel(timeHour);
    timeAutoButton.textContent = timeAuto ? "⏸ Kierto" : "▶ Kierto";
    try { timeAutoButton.setAttribute("aria-pressed", timeAuto ? "true" : "false"); } catch { /* stub DOM */ }
  }
  function notifyTimeOfDay() {
    timeHour = karttapohjaQuantizeHour(timeHour);
    prefs.timeHour = timeHour;
    prefs.timeAuto = timeAuto;
    writePrefs(storage, prefs);
    syncTimeUi();
    try { timeOfDay?.onChange?.({ hour: timeHour, auto: timeAuto }); }
    catch (error) { console?.warn?.("Senaatintori-kartta: kellonajan ilmoitus epäonnistui", error); }
  }
  // Esivalinta pysäyttää kierron: käyttäjä valitsi kiinteän ajan.
  timeSlider.addEventListener("input", () => {
    const next = Number(timeSlider.value);
    if (!Number.isFinite(next)) return;
    timeHour = clamp(next, 0, 24);
    timeAuto = false;
    notifyTimeOfDay();
  });
  const timePresetClick = (hour) => () => {
    timeHour = hour;
    timeAuto = false;
    notifyTimeOfDay();
  };
  timeMorningButton.addEventListener("click", timePresetClick(7.5));
  timeNoonButton.addEventListener("click", timePresetClick(12));
  timeEveningButton.addEventListener("click", timePresetClick(18.5));
  timeNightButton.addEventListener("click", timePresetClick(23));
  timeAutoButton.addEventListener("click", () => {
    timeAuto = !timeAuto;
    notifyTimeOfDay();
  });
  syncTimeUi();

  // Aina näkyvät alakontrollit kartan ALLA normaalivirtauksessa
  // (korjauskierros 5, kohta 6): aiemmin säiliö oli absoluuttinen
  // (bottom:6px, right:42px) paneelin lapsi — se meni kartan
  // päälle, ja "Koko"-teksti leikkautui kartan reunan yli.
  // Nyt säiliö on bodyn lapsi canvasin jälkeen, joten se vie
  // oman rivinsä eikä voi peittää karttaa eikä otsikkoa.
  // Korjauskierros 4, kohta 6: aiemmin zoom- ja Koko-napit
  // olivat YHDELLÄ rivillä, joka oli leveämpi (~175 px) kuin
  // kapea ikkuna (150 px) — napit valuivat ikkunan reunan yli
  // ja menivät päällekkäin alareunassa. Nyt kaksi erillistä
  // riviä (zoom ylhäällä, Koko alla), jotka rivittyvät
  // (flex-wrap) eivätkä koskaan mene päällekkäin.
  const bottomControls = documentRef.createElement("div");
  bottomControls.style.cssText = "display:flex;flex-direction:column;gap:4px;padding:6px 0 0;";
  const zoomRow = documentRef.createElement("div");
  zoomRow.style.cssText = "display:flex;flex-wrap:wrap;gap:4px;";
  const zoomInButton = makeTool("zoom-in", "+", "Lähennä karttaa", false, zoomRow);
  const zoomOutButton = makeTool("zoom-out", "−", "Loitonna karttaa", false, zoomRow);
  const sizeRow = documentRef.createElement("div");
  sizeRow.style.cssText = "display:flex;flex-wrap:wrap;gap:4px;align-items:center;";
  // Koon muutos napeilla (korjauskierros 3, kohta 1): kahvaveto
  // on POISTETTU korjauskierroksella 5 (kohta 5) — se epäonnistui
  // selaimessa viidellä eri toteutuksella (capture, ilman
  // capturea, ikkunan kuuntelijat, kahvan kuuntelijat, delegointi),
  // eikä rikkinäistä ohjainta jätetä näkyviin. Koko-napit ovat
  // ainoa koon muutos; ne toimivat selaimessa. Napit muuttavat
  // leveyttä ×1,25 / ÷1,25 samalla rajauksella (100 px .. 40 %
  // isännästä) istunnon ajaksi — aina näkyvässä alaklusterissa,
  // jotta ne löytyvät ilman ohjainrivin avaamista. Leveyttä ei
  // tallenneta latausten yli (korjauskierros 4, kohta 6).
  const sizeLabel = documentRef.createElement("span");
  sizeLabel.textContent = "Koko";
  sizeLabel.style.cssText = "align-self:center;color:#f5e8c9;font:12px system-ui;";
  sizeRow.append(sizeLabel);
  const sizeMinusButton = makeTool("size-minus", "−", "Pienennä apuikkunaa", false, sizeRow);
  const sizePlusButton = makeTool("size-plus", "+", "Suurenna apuikkunaa", false, sizeRow);
  // Nosturin kyltti -> observatorio (korjauskierros 7, lisäys 2,
  // Mika 2026-12-16 11:14 EET): sama linkki kuin 3D-kyltin
  // klikkaus demossa. Linkki on aina näkyvissä alakontrolleissa
  // (kuten zoom/Koko), jotta observatorioon pääsee myös silloin,
  // kun 3D-kyltti ei ole näkyvissä tai klikkaus ei osu siihen.
  // href asetetaan ominaisuutena (ei setAttributella), jotta
  // stub-DOM-testi voi lukea sen takaisin.
  const observatoryRow = documentRef.createElement("div");
  observatoryRow.style.cssText = "display:flex;flex-wrap:wrap;gap:4px;align-items:center;";
  const observatoryLink = documentRef.createElement("a");
  observatoryLink.href = KARTTAPOHJA_OBSERVATORY_URL;
  observatoryLink.textContent = "🔭 Nosturin kyltti → Observatorio";
  observatoryLink.setAttribute("aria-label", "Nosturin kyltti: siirry observatorioon");
  if (observatoryLink.dataset) observatoryLink.dataset.tool = "observatory-link";
  observatoryLink.style.cssText = "color:#f5e8c9;font:12px system-ui;";
  observatoryRow.append(observatoryLink);
  bottomControls.append(zoomRow, sizeRow, observatoryRow);
  body.append(controlsWrap, canvas, bottomControls);

  function updateToolStates() {
    const setPressed = (button, on) => {
      try { button.setAttribute("aria-pressed", on ? "true" : "false"); } catch { /* stub DOM */ }
      button.style.background = on ? "#315c6b" : "#10232d88";
    };
    setPressed(tracksButton, showTracks);
    setPressed(parkButton, showPark);
    setPressed(gridButton, showGrid);
    try { controlsButton.setAttribute("aria-pressed", controlsPinned ? "true" : "false"); } catch { /* stub DOM */ }
  }

  // Ohjaimet näkyviin hoverissa / kohdistuksessa, piiloon kun
  // osoitin poistuu — paitsi ⋯-kiinnitettynä ne pysyvät.
  let controlsHover = false;
  function applyControlsVisibility() {
    const show = controlsPinned || controlsHover;
    controlsWrap.style.display = show ? "" : "none";
    bottomControls.style.display = minimized ? "none" : "";
  }
  panel.addEventListener("mouseenter", () => { controlsHover = true; applyControlsVisibility(); });
  panel.addEventListener("mouseleave", () => { controlsHover = false; applyControlsVisibility(); });
  panel.addEventListener("focusin", () => { controlsHover = true; applyControlsVisibility(); });
  panel.addEventListener("focusout", (event) => {
    const next = event?.relatedTarget;
    if (next && panel.contains?.(next)) return;
    controlsHover = false;
    applyControlsVisibility();
  });
  controlsButton.addEventListener("click", () => {
    controlsPinned = !controlsPinned;
    saveViewPrefs();
    updateToolStates();
    applyControlsVisibility();
  });
  zoomInButton.addEventListener("click", () => { mapView.zoom = clamp(mapView.zoom * 1.5, 1, 4); saveViewPrefs(); update(); });
  zoomOutButton.addEventListener("click", () => { mapView.zoom = clamp(mapView.zoom / 1.5, 1, 4); saveViewPrefs(); update(); });
  // Koon muutos napeilla: sama rajaus kuin kahvavedolla.
  // Leveyttä ei tallenneta (korjauskierros 4, kohta 6):
  // oletuskoko on lukittu, eikä istunnon koko saa vuotaa
  // seuraavaan lataukseen.
  function applyPanelWidth(next) {
    const hostRect = host.getBoundingClientRect?.();
    const hostWidth = hostRect?.width || view.innerWidth || 1024;
    const width = karttapohjaMapClampWidth(next, { width: hostWidth });
    panel.style.width = width + "px";
    clampPanelIntoHost();
    return width;
  }
  sizeMinusButton.addEventListener("click", () => {
    applyPanelWidth((parseInt(panel.style.width, 10) || mapLayout.width) / 1.25);
  });
  sizePlusButton.addEventListener("click", () => {
    applyPanelWidth((parseInt(panel.style.width, 10) || mapLayout.width) * 1.25);
  });
  centerButton.addEventListener("click", () => { mapView.zoom = 1; mapView.center = null; saveViewPrefs(); update(); });
  tracksButton.addEventListener("click", () => { showTracks = !showTracks; saveViewPrefs(); updateToolStates(); update(); });
  parkButton.addEventListener("click", () => { showPark = !showPark; saveViewPrefs(); updateToolStates(); update(); });
  gridButton.addEventListener("click", () => { showGrid = !showGrid; saveViewPrefs(); updateToolStates(); update(); });
  const viewClick = (name) => () => {
    try { setCameraView?.(name); }
    catch (error) { console?.warn?.("Senaatintori-kartta: kameranäkymä epäonnistui", error); }
  };
  squareViewButton.addEventListener("click", viewClick("square"));
  churchViewButton.addEventListener("click", viewClick("church"));
  topViewButton.addEventListener("click", viewClick("top"));
  resetViewButton.addEventListener("click", viewClick("start"));

  function applyVisibility() {
    panel.style.display = open ? "" : "none";
    if (open) clampPanelIntoHost();
    reopen.style.display = open ? "none" : "";
    body.style.display = minimized ? "none" : "";
    minButton.textContent = minimized ? "+" : "–";
    applyControlsVisibility();
  }
  function setOpen(value) {
    open = !!value;
    prefs.open = open;
    writePrefs(storage, prefs);
    applyVisibility();
    if (open) update();
    return open;
  }
  function setMinimized(value) {
    minimized = !!value;
    prefs.minimized = minimized;
    writePrefs(storage, prefs);
    applyVisibility();
    return minimized;
  }
  minButton.addEventListener("click", () => setMinimized(!minimized));
  closeButton.addEventListener("click", () => setOpen(false));
  reopen.addEventListener("click", () => setOpen(true));

  function clampPanelIntoHost() {
    const hostRect = host.getBoundingClientRect?.();
    const rect = panel.getBoundingClientRect?.();
    const pos = karttapohjaMapClampPosition(
      { left: parseInt(panel.style.left, 10), top: parseInt(panel.style.top, 10) },
      { width: hostRect?.width || view.innerWidth || 1024,
        height: hostRect?.height || view.innerHeight || 768 },
      { width: rect?.width || panel.offsetWidth || mapLayout.width,
        height: rect?.height || panel.offsetHeight || 220 });
    // Ylätunnisteen lattia (korjauskierros 6, sivuhuomio):
    // #hud kasvaa kapeassa pystyikkunassa (teksti rivittyy
    // kolmelle riville), joten pelkkä luonnissa mitattu top
    // ei riitä — mitataan tunnisteen alareuna joka
    // rajauksessa (myös koonmuutoksessa ja vedossa), eikä
    // ikkuna pääse sen alle. Ilman #hud:ta lattia on
    // layoutin top-arvo.
    let hudBottom = null;
    try { hudBottom = documentRef.querySelector?.("#hud")?.getBoundingClientRect?.().bottom; } catch { /* ei HUD-mittausta */ }
    const floor = karttapohjaPanelTopFloor(hudBottom, defaultTop);
    const clampedTop = Math.max(pos.top, floor);
    panel.style.left = pos.left + "px";
    panel.style.top = clampedTop + "px";
    return { left: pos.left, top: clampedTop };
  }
  const onMapResize = () => {
    const pos = clampPanelIntoHost();
    prefs.left = pos.left;
    prefs.top = pos.top;
    writePrefs(storage, prefs);
  };
  view.addEventListener?.("resize", onMapResize);

  let drag = null;
  const onDragMove = (event) => {
    if (!drag) return;
    panel.style.left = Math.round(drag.left + (event.clientX - drag.x)) + "px";
    panel.style.top = Math.round(drag.top + (event.clientY - drag.y)) + "px";
    clampPanelIntoHost();
  };
  const onDragEnd = () => {
    if (!drag) return;
    drag = null;
    prefs.left = parseInt(panel.style.left, 10);
    prefs.top = parseInt(panel.style.top, 10);
    writePrefs(storage, prefs);
    view.removeEventListener?.("pointermove", onDragMove);
    view.removeEventListener?.("pointerup", onDragEnd);
    view.removeEventListener?.("pointercancel", onDragEnd);
  };
  header.addEventListener("pointerdown", (event) => {
    // Napit (pienennä/⋯/sulje) eivät aloita raahausta.
    if (event.target && event.target.tagName === "BUTTON") return;
    event.preventDefault?.();
    drag = {
      x: event.clientX, y: event.clientY,
      left: parseInt(panel.style.left, 10) || 8,
      top: parseInt(panel.style.top, 10) || mapLayout.top,
    };
    view.addEventListener?.("pointermove", onDragMove);
    view.addEventListener?.("pointerup", onDragEnd);
    view.addEventListener?.("pointercancel", onDragEnd);
  });

  const layers = renderKarttapohjaLayers(documentRef, world);

  function update() {
    if (destroyed || !open) return false;
    const ctx = canvas.getContext?.("2d");
    if (!ctx) return false;
    let camera = null;
    try { camera = getCamera?.() || null; } catch { camera = null; }
    if (minimized) return false;
    return drawKarttapohjaMap(ctx, {
      width: canvas.width, height: canvas.height,
      layers, camera,
      showTracks, showPark, showGrid,
      view: mapView,
    });
  }

  const timer = setInterval(update, 250);
  host.append(panel, reopen);
  if (open) clampPanelIntoHost();
  applyVisibility();
  updateToolStates();
  update();

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    clearInterval(timer);
    view.removeEventListener?.("resize", onMapResize);
    onDragEnd();
    prefs.timeHour = timeHour;
    prefs.timeAuto = timeAuto;
    writePrefs(storage, prefs);
    panel.remove?.();
    reopen.remove?.();
  }

  // Demon kellon päivitys apuikkunaan (automaattinen kierto):
  // päivittää liukusäätimen + kellonajan näyttämättä
  // kutsuvan onChangea takaisin (demo tietää jo uuden ajan).
  function setTimeOfDay(hour, auto) {
    const next = Number(hour);
    if (!Number.isFinite(next)) return false;
    timeHour = karttapohjaQuantizeHour(next);
    if (typeof auto === "boolean") timeAuto = auto;
    syncTimeUi();
    return true;
  }

  return Object.freeze({
    element: panel, canvas, update, setOpen, setMinimized, setTimeOfDay, destroy,
    getState: () => ({
      open, minimized,
      width: parseInt(panel.style.width, 10),
      view: { zoom: mapView.zoom, center: mapView.center ? { ...mapView.center } : null },
      showTracks, showPark, showGrid, controlsPinned,
      time: { hour: timeHour, auto: timeAuto },
    }),
  });
}
