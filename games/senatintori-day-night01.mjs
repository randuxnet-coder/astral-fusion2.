/**
 * Senaatintori-karttapohjan vuorokaudenaikaan perustuva valaistus
 * (korjauskierros 5, 2026-12-16).
 *
 * Ydin on Astralin oma päivä/yö-moduuli
 * (games/astral-day-night-weather01.mjs, branch
 * feature/astral-day-night-weather01 — puhdas, deterministinen,
 * testit 17/17): auringon/kuun suunta, sunPower/moonPower,
 * ambient, valon väri, taivaan väri ja vaihe tulevat sieltä,
 * ei keksitä uudelleen. Tämä moduuli on karttapohjan sovitus:
 * - lightAt(hour) -> Babylon-parametrit (aurinkovalon suunta ja
 *   voimakkuus, hemisfäärin voimakkuus, taivaan väri),
 * - yöhehku (nightGlow): katu-, kuu- ja valonauhovalot syttyvät
 *   hämärässä, sammuvat päivällä,
 * - maahehku (groundGlow): maan emissiivinen pohja (päivän
 *   korjaus) himmenee yöllä, jotta maa ei hehku pimeässä,
 * - hehkupisteet kirjaston metadatasta (world.lights():
 *   lampGlobes + treeLights + stringBulbs + carouselRim =
 *   283 pistettä) yhtenä eränä + oktaedrimeshin data niille.
 *
 * Puhdas moduuli: ei Babylon-, DOM- tai WebGL-riippuvuutta —
 * demo (main-karttapohja-demo.mjs) soveltaa tilan sceneen, ja
 * apuikkuna (senatintori-karttapohja-map01.mjs) ohjaa kellonaikaa.
 */
import { createDayNight, lightAt } from "./astral-day-night-weather01.mjs";

export const SENATINTORI_TIME_PRESETS = Object.freeze({
  aamu: Object.freeze({ hour: 7.5, label: "Aamu" }),
  keskipäivä: Object.freeze({ hour: 12, label: "Keskipäivä" }),
  ilta: Object.freeze({ hour: 18.5, label: "Ilta" }),
  yö: Object.freeze({ hour: 23, label: "Yö" }),
});

export const SENATINTORI_DAY_NIGHT_DEFAULTS = Object.freeze({
  hour: 12,
  hoursPerSecond: 0,
  // Automaattinen kierto: 0,25 pelituntia / sekunti (vuorokausi
  // 96 sekunnissa) — näkyvä liike ilman kiirettä.
  autoHoursPerSecond: 0.25,
});

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/**
 * Aktiivisen valon suunnan kallistus: korkeus (altitude) ei
 * koskaan ylitä 60°. Korjauskierros 7, kohta 3 — pilarien
 * pyöreys: keskipäivällä aurinko on suoraan päälaen yllä
 * (altitude 90°, vaakakomponentti 0), joten pystysuorat pinnat
 * eivät saa lainkaan suuntavaloa ja vain tasainen hemisfäärivalo
 * jää jäljelle — lieriö lukee tasaisena laattana. Kallistus
 * säilyttää atsimuutin (valon suunta horisontissa) ja
 * voimakkuuden; vain suuntavektori muuttuu. Kun
 * vaakakomponentti on ~0 (keskipäivän zeniitti, atsimuutti
 * määrittelemätön), pudotaan etelään (0, +z).
 * Jaettu ydin (lightAt) ei muutu — tämä on karttapohjan sovitus.
 */
export const SENATINTORI_MAX_SUN_ALTITUDE = Math.PI / 3;
export function tiltSunDirection(toLight, maxAltitude = SENATINTORI_MAX_SUN_ALTITUDE) {
  if (!Array.isArray(toLight) || toLight.length !== 3) throw new TypeError("tiltSunDirection: [x,y,z] required");
  const len = Math.hypot(toLight[0], toLight[1], toLight[2]);
  if (len < 1e-9) return Object.freeze([0, 1, 0]);
  const [ux, uy, uz] = [toLight[0] / len, toLight[1] / len, toLight[2] / len];
  const alt = Math.asin(clamp(uy, -1, 1));
  if (alt <= maxAltitude) return Object.freeze([ux, uy, uz]);
  const horizontal = Math.cos(maxAltitude);
  const hx = ux, hz = uz;
  const hl = Math.hypot(hx, hz);
  const [dx, dz] = hl < 1e-6 ? [0, horizontal] : [hx / hl * horizontal, hz / hl * horizontal];
  return Object.freeze([dx, Math.sin(maxAltitude), dz]);
}

/**
 * Kellon taustavalon emissiivisyys yöhehkusta: päivällä himmeä
 * (0,15 — taulu näkyy valaistuna), yöllä kirkas (1,0).
 * Korjauskierros 7, kohta 6.
 */
export function clockBacklightEmissive(nightGlow) {
  return 0.15 + 0.85 * clamp(Number(nightGlow) || 0, 0, 1);
}

// Päivän ankkurit SenaatintoriGraphicsScene-moduulista:
// hemi 1,50, aurinko 1,35, taivas (0.706, 0.737, 0.765).
// Yöllä hemi 0,35 ja kuunvalo 0,30 (suunta kuusta).
export const SENATINTORI_LIGHT_ANCHORS = Object.freeze({
  hemiDay: 1.5,
  hemiNight: 0.35,
  sunDay: 1.35,
  moonNight: 0.3,
  ambientDay: 0.46,
  ambientNight: 0.278,
});

/**
 * Puhdas valaistustila yhdelle kellonajalle, Babylonin
 * koordinaateissa: sunDirection on DirectionalLightin suunta
 * (valosta POISPÄIN, eli -sun), sunIntensity on aktiivisen
 * valon (aurinko päivällä, kuu yöllä) voimakkuus.
 */
export function senatintoriLightAt(hour) {
  const light = lightAt(hour);
  const a = SENATINTORI_LIGHT_ANCHORS;
  const dayT = clamp((light.ambient - a.ambientNight) / (a.ambientDay - a.ambientNight), 0, 1);
  const hemiIntensity = a.hemiNight + dayT * (a.hemiDay - a.hemiNight);
  const sunIntensity = light.activeLight === "sun"
    ? a.sunDay * light.sunPower
    : a.moonNight * (light.moonPower / 0.19);
  // Yövalot syttyvät, kun aurinko painuu horisontin alle
  // (sunPower < 0,08 = lightAt:n isNight-raja); täysi hehku,
  // kun aurinko on kokonaan poissa.
  const nightGlow = clamp((0.08 - light.sunPower) / 0.08, 0, 1);
  // Maan emissiivinen pohja on päivän korjaus: yöllä 0.
  const groundGlow = clamp(light.sunPower, 0, 1);
  // Korjauskierros 7, kohta 3: kallista aktiivisen valon
  // suuntaa (max 60° korkeus), jotta pystysuorat pinnat
  // (pilarit) saavat suuntavaloa myös keskipäivällä.
  // Vain suuntavektori muuttuu — voimakkuudet, värit ja
  // vaiheet tulevat ytimestä sellaisenaan.
  const tilted = tiltSunDirection(light.direction);
  return Object.freeze({
    hour: light.hour,
    phase: light.phase,
    isNight: light.isNight,
    stars: light.stars,
    sunAltitude: light.sunAltitude,
    sunDirection: Object.freeze([-tilted[0], -tilted[1], -tilted[2]]),
    sunIntensity,
    hemiIntensity,
    lightColor: Object.freeze([...light.lightColor]),
    skyColor: Object.freeze([...light.skyColor]),
    nightGlow,
    groundGlow,
  });
}

/**
 * Hehkupisteet kirjaston metadatasta yhtenä listana:
 * [{ position: [x, y, z], kind: "lamp"|"tree"|"string"|"carousel" }].
 * Karusellin kehä lasketaan keskuksesta + renkaista (36 pistettä /
 * rengas, kulmat tasavälein — täysi rengas, joten kulman suunta
 * ei vaikuta pistejoukkoon).
 */
export function senatintoriGlowPoints(world) {
  if (!world || typeof world.lights !== "function") {
    throw new TypeError("senatintoriGlowPoints: world with lights() required");
  }
  const g = world.lights().glowPoints;
  if (!g) throw new TypeError("senatintoriGlowPoints: world.lights().glowPoints missing");
  const points = [];
  for (const p of g.lampGlobes || []) points.push({ position: [...p], kind: "lamp" });
  for (const p of g.treeLights || []) points.push({ position: [...p], kind: "tree" });
  for (const s of g.stringBulbs || []) {
    for (const p of s.bulbs || []) points.push({ position: [...p], kind: "string" });
  }
  if (g.carouselRim) {
    const [rcx, rcz] = g.carouselRim.center;
    for (const ring of g.carouselRim.rings || []) {
      for (let j = 0; j < ring.count; j++) {
        const angle = (j / ring.count) * Math.PI * 2;
        points.push({
          position: [rcx + ring.radius * Math.cos(angle), ring.y, rcz + ring.radius * Math.sin(angle)],
          kind: "carousel",
        });
      }
    }
  }
  return Object.freeze(points);
}

// Oktaedri (8 kolmiota) yhden hehkupisteen ympärille — sama
// primitiivi kuin presetin valonauhan lamppu (octaGeometry).
function octahedronAt(center, r) {
  const [x, y, z] = center;
  const points = [[x, y + r, z], [x, y - r, z], [x + r, y, z], [x, y, z + r], [x - r, y, z], [x, y, z - r]];
  const faces = [[0, 2, 3], [0, 3, 4], [0, 4, 5], [0, 5, 2], [1, 3, 2], [1, 4, 3], [1, 5, 4], [1, 2, 5]];
  return { points, faces };
}

function normalOf(a, b, c) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const len = Math.hypot(nx, ny, nz);
  return len === 0 ? [0, 1, 0] : [nx / len, ny / len, nz / len];
}

/**
 * Yhden erän mesh-data kaikille hehkupisteille: joka piste on
 * pieni oktaedri (8 kolmiota), kaikki samassa erässä, jotta
 * yövalot eivät maksa 283:aa draw-kutsua. Palauttaa
 * { positions, normals, indices, triangleCount, pointCount }.
 */
export function buildGlowPointMeshData(points, radius = 0.32) {
  if (!Array.isArray(points)) throw new TypeError("buildGlowPointMeshData: points array required");
  if (typeof radius !== "number" || !(radius > 0)) {
    throw new TypeError("buildGlowPointMeshData: radius must be a number > 0");
  }
  const positions = [];
  const normals = [];
  const indices = [];
  let triangleCount = 0;
  for (const point of points) {
    const center = point.position || point;
    const { points: pts, faces } = octahedronAt(center, radius);
    const base = positions.length / 3;
    faces.forEach((f, fi) => {
      const n = normalOf(pts[f[0]], pts[f[1]], pts[f[2]]);
      for (const vi of f) {
        positions.push(pts[vi][0], pts[vi][1], pts[vi][2]);
        normals.push(n[0], n[1], n[2]);
      }
      indices.push(base + fi * 3, base + fi * 3 + 1, base + fi * 3 + 2);
      triangleCount++;
    });
  }
  return Object.freeze({
    positions: Object.freeze(positions),
    normals: Object.freeze(normals),
    indices: Object.freeze(indices),
    triangleCount,
    pointCount: points.length,
  });
}

/**
 * Karttapohjan päivä/yö-kello: ytimen createDayNight +
 * karttapohjan sovitus. setPreset(name) asettaa esiasetuksen
 * tunnin; auto-kierto (hoursPerSecond > 0) etenee advance(dt):llä.
 */
export function createSenatintoriDayNight(options = {}) {
  const d = SENATINTORI_DAY_NIGHT_DEFAULTS;
  const cycle = createDayNight({
    hour: options.hour === undefined ? d.hour : options.hour,
    hoursPerSecond: options.hoursPerSecond === undefined ? d.hoursPerSecond : options.hoursPerSecond,
  });
  const autoHoursPerSecond = options.autoHoursPerSecond === undefined
    ? d.autoHoursPerSecond
    : options.autoHoursPerSecond;
  return {
    get hour() { return cycle.hour; },
    get phase() { return cycle.phase; },
    get hoursPerSecond() { return cycle.hoursPerSecond; },
    get autoHoursPerSecond() { return autoHoursPerSecond; },
    state() { return senatintoriLightAt(cycle.hour); },
    setHour(value) { return cycle.setHour(value); },
    setPreset(name) {
      const preset = SENATINTORI_TIME_PRESETS[name];
      if (!preset) return false;
      return cycle.setHour(preset.hour);
    },
    setAuto(on) {
      const next = on ? autoHoursPerSecond : 0;
      return cycle.setHoursPerSecond(next);
    },
    advance(dtSeconds) {
      cycle.advance(dtSeconds);
      return this.state();
    },
  };
}
