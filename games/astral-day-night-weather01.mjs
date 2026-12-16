// games/astral-day-night-weather01.mjs
// ASTRAL-DAY-NIGHT-WEATHER01 — pure day/night cycle + rain/snow core.
// Data layer only. No DOM, WebGL, canvas, localStorage, network or
// external resources (no external images, models or libraries).
// Deterministic: same options and same advanced time always produce
// the same light state and the same particle positions.
//
// Coordinate system: Astral XYZ, Y-up, same as D14B (terrain-d14b.js)
// and D14i (daynight-d14i.js): x right, y up, z toward viewer;
// world extent [-size/2, +size/2] in x and z (default size 10).
//
// Relation to existing code (read 2026-12-10 before coding):
// - D14i (board-source/board/liitutaulu/daynight-d14i.js) already has a
//   DOM-bound day/night panel: hour 0-23.99, sun/moon direction,
//   sunPower/moonPower, ambient, light colour, shade(), shadow() and
//   celestial(). It has NO automatic cycle loop, NO sky colour and NO
//   weather. This module does NOT duplicate its DOM layer. It provides
//   the missing pure, testable core (cycle + sky + weather) that D14i
//   and the renderer (02cz-3d.js) can later consume; the sun/moon
//   formulas below deliberately match D14i's lightAt() so the two
//   agree on the same hour.
// - 02cz-3d.js (6839 lines) is the single renderer (WebGL + Canvas2D
//   software fallback). Faces are { v: [[x,y,z] x3], c: [r,g,b], a? }.
//   Per-face lighting goes through AstralDayNightD14I.shade(face) in
//   both paths; shadow()/celestial() polygons are appended to
//   skinPolygons. gl.clearColor(0,0,0,0): the canvas is transparent,
//   so there is NO sky colour in the renderer today. Weather faces
//   from this module are meant to be appended the same way (see .md).
// - D14B (terrain-d14b.js) is a 25x25 XYZ heightmesh (SIZE 10) with
//   sample(x, z) and polygons(). It has no lighting and no weather.
//   This module does NOT touch D14B code; the integration doc shows
//   how groundY can be taken from AstralTerrainD14B.sample().

const SCHEMA = 'astral.day-night-weather.v1';

const isFiniteNumber = (v) => typeof v === 'number' && Number.isFinite(v);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

function fail(message) { throw new TypeError(`astral-day-night-weather01: ${message}`); }

function checkHour(v, name = 'hour') {
  if (!isFiniteNumber(v) || v < 0 || v >= 24) fail(`${name} must be a finite number in [0, 24)`);
  return v;
}
function checkNonNegative(v, name) {
  if (!isFiniteNumber(v) || v < 0) fail(`${name} must be a finite number >= 0`);
  return v;
}
function checkPositive(v, name) {
  if (!isFiniteNumber(v) || v <= 0) fail(`${name} must be a finite number > 0`);
  return v;
}
function checkInt(v, name, min, max) {
  if (!Number.isInteger(v) || v < min || v > max) fail(`${name} must be an integer in [${min}, ${max}]`);
  return v;
}
function checkPoint2(p, name) {
  if (!Array.isArray(p) || p.length !== 2 || !p.every(isFiniteNumber)) {
    fail(`${name} must be [x, z] of finite numbers`);
  }
  return [p[0], p[1]];
}

// ---------------------------------------------------------------------------
// Day / night
// ---------------------------------------------------------------------------

export const PHASES = Object.freeze(['dawn', 'day', 'dusk', 'night']);

// Sky keyframes: [hour, [r, g, b]] (colours 0..1). Linear interpolation
// between keyframes; the cycle is continuous across midnight.
export const SKY_KEYFRAMES = Object.freeze([
  Object.freeze([0, Object.freeze([0.02, 0.04, 0.10])]),
  Object.freeze([5, Object.freeze([0.03, 0.05, 0.13])]),
  Object.freeze([6, Object.freeze([0.55, 0.35, 0.30])]),
  Object.freeze([7.5, Object.freeze([0.45, 0.62, 0.85])]),
  Object.freeze([12, Object.freeze([0.42, 0.65, 0.92])]),
  Object.freeze([17, Object.freeze([0.48, 0.60, 0.85])]),
  Object.freeze([18.5, Object.freeze([0.85, 0.45, 0.25])]),
  Object.freeze([19.5, Object.freeze([0.08, 0.08, 0.18])]),
  Object.freeze([24, Object.freeze([0.02, 0.04, 0.10])]),
]);

export function phaseAt(hour) {
  const h = checkHour(hour, 'hour');
  if (h >= 5 && h < 7) return 'dawn';
  if (h >= 7 && h < 17) return 'day';
  if (h >= 17 && h < 19) return 'dusk';
  return 'night';
}

export function skyAt(hour) {
  const h = checkHour(hour, 'hour');
  const frames = SKY_KEYFRAMES;
  for (let i = 0; i < frames.length - 1; i++) {
    const [h0, c0] = frames[i];
    const [h1, c1] = frames[i + 1];
    if (h >= h0 && h <= h1) {
      const t = h1 === h0 ? 0 : (h - h0) / (h1 - h0);
      return lerp3(c0, c1, t);
    }
  }
  return [...frames[frames.length - 1][1]];
}

// Pure light state for one hour. Sun/moon formulas match D14i lightAt()
// so this core and the existing D14i panel agree on the same hour.
export function lightAt(hour) {
  const h = checkHour(hour, 'hour');
  const altitude = Math.sin(Math.PI * (h - 6) / 12);
  const azimuth = (2 * Math.PI * h) / 24 + 0.85;
  const horizontal = Math.sqrt(Math.max(0, 1 - altitude * altitude));
  const sun = [Math.cos(azimuth) * horizontal, altitude, Math.sin(azimuth) * horizontal];
  const moon = [-sun[0], -sun[1], -sun[2]];
  const sunPower = clamp((altitude + 0.02) / 0.23, 0, 1);
  const moonPower = clamp((-altitude - 0.03) / 0.35, 0, 1) * 0.19;
  const ambient = 0.27 + 0.19 * sunPower + 0.04 * moonPower;
  const lightColor = sunPower > 0.05
    ? [1, 0.92 + 0.08 * sunPower, 0.81 + 0.19 * sunPower]
    : [0.70, 0.79, 1];
  // Stars fade in only once the sun is clearly below the horizon.
  const stars = clamp(-altitude / 0.25, 0, 1);
  return {
    hour: h,
    phase: phaseAt(h),
    sunAltitude: altitude,
    sun: [...sun],
    moon: [...moon],
    sunPower,
    moonPower,
    ambient,
    lightColor,
    skyColor: skyAt(h),
    stars,
    isNight: sunPower < 0.08,
    activeLight: sunPower >= 0.08 ? 'sun' : 'moon',
    direction: sunPower >= 0.08 ? [...sun] : [...moon],
  };
}

export const DAY_NIGHT_DEFAULTS = Object.freeze({
  hour: 12,
  // Game hours advanced per real second. 0 = manual (no automatic cycle).
  // 1/60 = one full day per hour; 1 = one full day per 24 seconds.
  hoursPerSecond: 0,
});

export function createDayNight(options) {
  if (options === undefined) options = {};
  if (options === null || typeof options !== 'object' || Array.isArray(options)) {
    fail('options must be an object or omitted');
  }
  const d = DAY_NIGHT_DEFAULTS;
  let hour = options.hour === undefined ? d.hour : checkHour(options.hour, 'hour');
  let hoursPerSecond = options.hoursPerSecond === undefined
    ? d.hoursPerSecond
    : checkNonNegative(options.hoursPerSecond, 'hoursPerSecond');
  if (hoursPerSecond > 1) fail('hoursPerSecond must be <= 1 (one day per 24 s is the fastest cycle)');

  return {
    schema: SCHEMA,
    state() { return lightAt(hour); },
    get hour() { return hour; },
    get hoursPerSecond() { return hoursPerSecond; },
    get phase() { return phaseAt(hour); },
    // D14i-compatible behaviour: invalid input is rejected (false) and
    // the state is left unchanged, instead of throwing.
    setHour(value) {
      if (!isFiniteNumber(value) || value < 0 || value >= 24) return false;
      hour = value;
      return true;
    },
    setHoursPerSecond(value) {
      if (!isFiniteNumber(value) || value < 0 || value > 1) return false;
      hoursPerSecond = value;
      return true;
    },
    // Advance the cycle by dt real seconds. Deterministic: the same dt
    // sequence always lands on the same hour. Wraps at midnight (24 -> 0).
    advance(dtSeconds) {
      if (!isFiniteNumber(dtSeconds) || dtSeconds < 0) {
        fail('advance(dtSeconds) requires a finite number >= 0');
      }
      hour = (hour + dtSeconds * hoursPerSecond) % 24;
      return lightAt(hour);
    },
  };
}

// ---------------------------------------------------------------------------
// Rain / snow
// ---------------------------------------------------------------------------

export const WEATHER_TYPES = Object.freeze(['none', 'rain', 'snow']);

// mulberry32: small deterministic PRNG, seeded per weather instance.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const WEATHER_DEFAULTS = Object.freeze({
  type: 'none',
  count: 200,
  seed: 1,
  area: Object.freeze({ x: Object.freeze([-5, 5]), z: Object.freeze([-5, 5]), topY: 4, groundY: -0.57 }),
  fallSpeed: null, // null = per-type default (rain 6, snow 0.8)
  wind: Object.freeze({ x: 0.3, z: 0 }),
  drift: 0.15, // snow sideways sway amplitude (world units)
  rainLength: 0.25, // rain streak length (world units)
  flakeRadius: 0.02, // snow flake half-size (world units)
});

const TYPE_FALL_SPEED = Object.freeze({ rain: 6, snow: 0.8 });
const MAX_COUNT = 2000;

function normalizeWeatherOptions(options) {
  if (options === undefined) options = {};
  if (options === null || typeof options !== 'object' || Array.isArray(options)) {
    fail('options must be an object or omitted');
  }
  const d = WEATHER_DEFAULTS;
  const type = options.type === undefined ? d.type : options.type;
  if (!WEATHER_TYPES.includes(type)) fail(`type must be one of ${WEATHER_TYPES.join(', ')}`);
  const count = options.count === undefined ? d.count : checkInt(options.count, 'count', 0, MAX_COUNT);
  const seed = options.seed === undefined ? d.seed : checkInt(options.seed, 'seed', 0, 0xFFFFFFFF);
  const areaIn = { ...d.area, ...(options.area || {}) };
  const xRange = checkPoint2(areaIn.x, 'area.x');
  const zRange = checkPoint2(areaIn.z, 'area.z');
  if (xRange[0] >= xRange[1]) fail('area.x must satisfy min < max');
  if (zRange[0] >= zRange[1]) fail('area.z must satisfy min < max');
  if (Math.abs(xRange[0]) > 10 || Math.abs(xRange[1]) > 10 ||
      Math.abs(zRange[0]) > 10 || Math.abs(zRange[1]) > 10) {
    fail('area.x and area.z must stay within [-10, 10]');
  }
  const topY = areaIn.topY === undefined ? d.area.topY : checkPositive(areaIn.topY, 'area.topY');
  const groundY = areaIn.groundY === undefined ? d.area.groundY : areaIn.groundY;
  if (!isFiniteNumber(groundY)) fail('area.groundY must be a finite number');
  if (topY <= groundY) fail('area.topY must be above area.groundY');
  const fallSpeed = options.fallSpeed === undefined || options.fallSpeed === null
    ? null
    : checkPositive(options.fallSpeed, 'fallSpeed');
  const windIn = { ...d.wind, ...(options.wind || {}) };
  const wind = {
    x: isFiniteNumber(windIn.x) ? windIn.x : fail('wind.x must be a finite number'),
    z: isFiniteNumber(windIn.z) ? windIn.z : fail('wind.z must be a finite number'),
  };
  return {
    type,
    count,
    seed,
    area: { x: xRange, z: zRange, topY, groundY },
    fallSpeed,
    wind,
    drift: options.drift === undefined ? d.drift : checkNonNegative(options.drift, 'drift'),
    rainLength: options.rainLength === undefined ? d.rainLength : checkPositive(options.rainLength, 'rainLength'),
    flakeRadius: options.flakeRadius === undefined ? d.flakeRadius : checkPositive(options.flakeRadius, 'flakeRadius'),
  };
}

export function createWeather(options) {
  const o = normalizeWeatherOptions(options);
  // Fixed per-particle seeds: position at time t is a pure function of
  // (seed, index, t), so two instances with the same options agree
  // exactly, and rewinding is just setting the clock back.
  const rng = mulberry32(o.seed);
  const height = o.area.topY - o.area.groundY;
  const seeds = [];
  for (let i = 0; i < o.count; i++) {
    seeds.push({
      x0: lerp(o.area.x[0], o.area.x[1], rng()),
      z0: lerp(o.area.z[0], o.area.z[1], rng()),
      phase: rng(), // fall progress at t = 0, in [0, 1)
      sway: rng() * 2 * Math.PI,
    });
  }
  let time = 0; // internal clock, seconds

  const speed = () => o.fallSpeed ?? (o.type === 'rain' ? TYPE_FALL_SPEED.rain : TYPE_FALL_SPEED.snow);
  const wrapRange = (v, min, max) => {
    const span = max - min;
    return min + ((((v - min) % span) + span) % span);
  };
  const positionAt = (s, t) => {
    const v = speed();
    const fall = (s.phase * height + v * t) % height;
    const y = o.area.topY - fall;
    const elapsed = fall / v; // seconds this particle has been falling
    let x = wrapRange(s.x0 + o.wind.x * elapsed, o.area.x[0], o.area.x[1]);
    const z = wrapRange(s.z0 + o.wind.z * elapsed, o.area.z[0], o.area.z[1]);
    if (o.type === 'snow') x = wrapRange(x + o.drift * Math.sin(t * 0.9 + s.sway), o.area.x[0], o.area.x[1]);
    return [x, y, z];
  };

  return {
    schema: SCHEMA,
    get type() { return o.type; },
    get count() { return o.count; },
    get time() { return time; },
    setType(value) {
      if (!WEATHER_TYPES.includes(value)) return false;
      o.type = value;
      return true;
    },
    // Deterministic clock. Same dt sequence -> same positions.
    advance(dtSeconds) {
      if (!isFiniteNumber(dtSeconds) || dtSeconds < 0) {
        fail('advance(dtSeconds) requires a finite number >= 0');
      }
      time += dtSeconds;
      return this.particles();
    },
    velocity() {
      if (o.type === 'none') return [0, 0, 0];
      return [o.wind.x, -speed(), o.wind.z];
    },
    particles() {
      if (o.type === 'none') return [];
      return seeds.map((s) => positionAt(s, time));
    },
    // D14B polygons() contract: { v: [[x,y,z] x3], c: [r,g,b], a? }.
    // Rain: one thin vertical quad (2 triangles) per particle.
    // Snow: one small diamond (2 triangles) per particle.
    // The renderer (02cz-3d.js) draws these like any other face; the
    // adapter must append them to skinPolygons (see .md). maxParticles
    // caps the cost: default all particles, at most MAX_COUNT.
    faces(maxParticles) {
      if (o.type === 'none') return [];
      const limit = maxParticles === undefined ? o.count : checkInt(maxParticles, 'maxParticles', 0, MAX_COUNT);
      const n = Math.min(limit, o.count);
      const out = [];
      if (o.type === 'rain') {
        const color = [0.65, 0.75, 0.95];
        const w = 0.008;
        for (let i = 0; i < n; i++) {
          const [x, y, z] = positionAt(seeds[i], time);
          const yTop = Math.min(y, o.area.topY);
          const yBot = yTop - o.rainLength;
          out.push(
            { v: [[x - w, yTop, z], [x + w, yTop, z], [x + w, yBot, z]], c: color, a: 0.55, kind: 'weather-rain' },
            { v: [[x - w, yTop, z], [x + w, yBot, z], [x - w, yBot, z]], c: color, a: 0.55, kind: 'weather-rain' },
          );
        }
      } else {
        const color = [0.95, 0.96, 1];
        const r = o.flakeRadius;
        for (let i = 0; i < n; i++) {
          const [x, y, z] = positionAt(seeds[i], time);
          out.push(
            { v: [[x, y + r, z], [x + r, y, z], [x, y - r, z]], c: color, a: 0.9, kind: 'weather-snow' },
            { v: [[x, y + r, z], [x, y - r, z], [x - r, y, z]], c: color, a: 0.9, kind: 'weather-snow' },
          );
        }
      }
      return out;
    },
  };
}
