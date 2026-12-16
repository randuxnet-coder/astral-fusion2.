// games/astral-day-night-weather01.test.mjs
// ASTRAL-DAY-NIGHT-WEATHER01 — unit tests. Pure Node, no DOM/WebGL/network.
// Run: node --test games/astral-day-night-weather01.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createDayNight, createWeather, lightAt, phaseAt, skyAt,
  PHASES, SKY_KEYFRAMES, WEATHER_TYPES,
} from './astral-day-night-weather01.mjs';

const allFinite = (arr) => arr.every(Number.isFinite);
const inUnit = (v) => v >= 0 && v <= 1;
const vecLen = (v) => Math.hypot(...v);

// --- day/night: phases and boundaries ---------------------------------------

test('phaseAt: boundaries dawn 5, day 7, dusk 17, night 19', () => {
  assert.equal(phaseAt(0), 'night');
  assert.equal(phaseAt(4.99), 'night');
  assert.equal(phaseAt(5), 'dawn');
  assert.equal(phaseAt(6.99), 'dawn');
  assert.equal(phaseAt(7), 'day');
  assert.equal(phaseAt(12), 'day');
  assert.equal(phaseAt(16.99), 'day');
  assert.equal(phaseAt(17), 'dusk');
  assert.equal(phaseAt(18.99), 'dusk');
  assert.equal(phaseAt(19), 'night');
  assert.equal(phaseAt(23.99), 'night');
  for (const p of PHASES) assert.ok(['dawn', 'day', 'dusk', 'night'].includes(p));
});

test('lightAt: noon is day, sun up; midnight is night, moon active', () => {
  const noon = lightAt(12);
  assert.equal(noon.phase, 'day');
  assert.equal(noon.isNight, false);
  assert.equal(noon.activeLight, 'sun');
  assert.ok(noon.sun[1] > 0.9, `sun y at noon ${noon.sun[1]}`);
  assert.ok(noon.sunPower > 0.9);
  assert.ok(noon.moonPower === 0);
  const midnight = lightAt(0);
  assert.equal(midnight.phase, 'night');
  assert.equal(midnight.isNight, true);
  assert.equal(midnight.activeLight, 'moon');
  assert.ok(midnight.sun[1] < -0.9);
  assert.equal(midnight.sunPower, 0);
  assert.ok(midnight.moonPower > 0);
  assert.equal(midnight.stars, 1);
  assert.equal(noon.stars, 0);
});

test('lightAt: all outputs finite, bounded, sun/moon are unit vectors', () => {
  for (let h = 0; h < 24; h += 0.25) {
    const s = lightAt(h);
    assert.ok(allFinite([s.hour, s.sunAltitude, s.sunPower, s.moonPower, s.ambient, s.stars]));
    assert.ok(allFinite(s.sun) && allFinite(s.moon) && allFinite(s.lightColor) && allFinite(s.skyColor));
    assert.ok(inUnit(s.sunPower) && inUnit(s.moonPower) && inUnit(s.stars));
    assert.ok(s.ambient >= 0.27 && s.ambient <= 0.5, `ambient ${s.ambient} at ${h}`);
    for (const c of [...s.lightColor, ...s.skyColor]) assert.ok(inUnit(c), `colour ${c} at ${h}`);
    assert.ok(Math.abs(vecLen(s.sun) - 1) < 1e-9, `sun not unit at ${h}`);
    assert.ok(Math.abs(vecLen(s.moon) - 1) < 1e-9, `moon not unit at ${h}`);
    assert.deepEqual(s.direction, s.activeLight === 'sun' ? s.sun : s.moon);
  }
});

test('lightAt: determinism — same hour gives identical state', () => {
  assert.deepEqual(lightAt(9.5), lightAt(9.5));
  assert.notDeepEqual(lightAt(9.5), lightAt(10.5));
});

test('lightAt: invalid hours throw (NaN, -1, 24, strings, undefined)', () => {
  for (const bad of [NaN, Infinity, -Infinity, -0.5, -1, 24, 25, '12', null, undefined, {}, []]) {
    assert.throws(() => lightAt(bad), TypeError, `hour ${String(bad)}`);
    assert.throws(() => phaseAt(bad), TypeError);
    assert.throws(() => skyAt(bad), TypeError);
  }
});

test('skyAt: night sky is darker than day sky; keyframes are honoured', () => {
  const night = skyAt(0);
  const day = skyAt(12);
  const sum = (c) => c[0] + c[1] + c[2];
  assert.ok(sum(night) < sum(day), `night ${sum(night)} vs day ${sum(day)}`);
  assert.deepEqual(skyAt(0), SKY_KEYFRAMES[0][1]);
  assert.deepEqual(skyAt(12), SKY_KEYFRAMES[4][1]);
  assert.deepEqual(skyAt(24 - 1e-9).map((v) => +v.toFixed(6)), skyAt(0).map((v) => +v.toFixed(6)));
  for (let h = 0; h < 24; h += 0.1) {
    const s = skyAt(h);
    assert.ok(allFinite(s) && s.every(inUnit), `sky ${s} at ${h}`);
  }
});

test('createDayNight: defaults, setHour, invalid setHour leaves state unchanged', () => {
  const dn = createDayNight();
  assert.equal(dn.hour, 12);
  assert.equal(dn.phase, 'day');
  assert.equal(dn.hoursPerSecond, 0);
  assert.equal(dn.setHour(21.5), true);
  assert.equal(dn.hour, 21.5);
  assert.equal(dn.phase, 'night');
  for (const bad of [NaN, -1, 24, '20', null]) {
    assert.equal(dn.setHour(bad), false, `setHour(${String(bad)})`);
    assert.equal(dn.hour, 21.5);
  }
  assert.throws(() => createDayNight({ hour: 24 }), TypeError);
  assert.throws(() => createDayNight({ hour: -1 }), TypeError);
  assert.throws(() => createDayNight(null), TypeError);
  assert.throws(() => createDayNight({ hoursPerSecond: -1 }), TypeError);
  assert.throws(() => createDayNight({ hoursPerSecond: 2 }), TypeError);
});

test('createDayNight: advance is deterministic and wraps at midnight', () => {
  const a = createDayNight({ hour: 23, hoursPerSecond: 0.5 });
  const b = createDayNight({ hour: 23, hoursPerSecond: 0.5 });
  assert.deepEqual(a.advance(2), b.advance(2)); // +1 h -> 0:00
  assert.equal(a.hour, 0);
  assert.equal(a.phase, 'night');
  const c = createDayNight({ hour: 6, hoursPerSecond: 1 / 60 });
  c.advance(60); // +1 game hour
  assert.ok(Math.abs(c.hour - 7) < 1e-9, `hour ${c.hour}`);
  assert.equal(c.phase, 'day');
  // Manual mode does not move.
  const d = createDayNight({ hour: 10 });
  d.advance(3600);
  assert.equal(d.hour, 10);
  assert.throws(() => d.advance(-1), TypeError);
  assert.throws(() => d.advance(NaN), TypeError);
  assert.equal(d.setHoursPerSecond(0.25), true);
  assert.equal(d.hoursPerSecond, 0.25);
  assert.equal(d.setHoursPerSecond(5), false);
  assert.equal(d.hoursPerSecond, 0.25);
});

test('createDayNight: full-day sweep visits all phases in order', () => {
  const dn = createDayNight({ hour: 0, hoursPerSecond: 1 });
  const seen = [];
  for (let i = 0; i < 24; i++) {
    const s = dn.advance(1); // +1 game hour per step
    if (seen[seen.length - 1] !== s.phase) seen.push(s.phase);
  }
  assert.deepEqual(seen, ['night', 'dawn', 'day', 'dusk', 'night']);
});

// --- weather: parameters, determinism, bounds ------------------------------

test('createWeather: defaults are type none, 200 particles, no faces', () => {
  const w = createWeather();
  assert.equal(w.type, 'none');
  assert.equal(w.count, 200);
  assert.deepEqual(w.particles(), []);
  assert.deepEqual(w.faces(), []);
  assert.deepEqual(w.velocity(), [0, 0, 0]);
});

test('createWeather: rain falls faster than snow', () => {
  const rain = createWeather({ type: 'rain' });
  const snow = createWeather({ type: 'snow' });
  assert.ok(rain.velocity()[1] < snow.velocity()[1], 'rain vy must be more negative');
  assert.equal(rain.velocity()[1], -6);
  assert.equal(snow.velocity()[1], -0.8);
});

test('createWeather: determinism — same seed and time, same particles', () => {
  const a = createWeather({ type: 'rain', seed: 42 });
  const b = createWeather({ type: 'rain', seed: 42 });
  assert.deepEqual(a.particles(), b.particles());
  a.advance(1.5);
  b.advance(1.5);
  assert.deepEqual(a.particles(), b.particles());
  assert.notDeepEqual(
    createWeather({ type: 'rain', seed: 42 }).particles(),
    createWeather({ type: 'rain', seed: 43 }).particles(),
  );
  // Same total advance in different steps lands on the same positions.
  const c = createWeather({ type: 'snow', seed: 7 });
  const d = createWeather({ type: 'snow', seed: 7 });
  c.advance(0.4); c.advance(0.6);
  d.advance(1.0);
  assert.deepEqual(c.particles(), d.particles());
});

test('createWeather: particles stay inside the area and fall over time', () => {
  const w = createWeather({ type: 'rain', count: 100, seed: 3 });
  const before = w.particles();
  for (const [x, y, z] of before) {
    assert.ok(x >= -5 && x <= 5 && z >= -5 && z <= 5, `particle out of area [${x}, ${y}, ${z}]`);
    assert.ok(y >= -0.57 && y <= 4, `particle y ${y} out of [groundY, topY]`);
    assert.ok(allFinite([x, y, z]));
  }
  w.advance(0.5);
  const after = w.particles();
  let moved = 0;
  for (let i = 0; i < before.length; i++) {
    assert.ok(allFinite(after[i]));
    assert.ok(after[i][1] >= -0.57 && after[i][1] <= 4);
    if (Math.abs(after[i][1] - before[i][1]) > 1e-9) moved++;
  }
  assert.ok(moved > before.length / 2, `expected most particles to fall, moved ${moved}`);
});

test('createWeather: wind drifts particles sideways', () => {
  const calm = createWeather({ type: 'rain', seed: 5, wind: { x: 0, z: 0 } });
  const windy = createWeather({ type: 'rain', seed: 5, wind: { x: 2, z: 0 } });
  calm.advance(1);
  windy.advance(1);
  const c = calm.particles();
  const w = windy.particles();
  let drifted = 0;
  for (let i = 0; i < c.length; i++) if (Math.abs(w[i][0] - c[i][0]) > 1e-9) drifted++;
  assert.ok(drifted > 0, 'wind must move particles in x');
});

test('createWeather: count boundaries 0 and 2000, invalid options throw', () => {
  assert.equal(createWeather({ type: 'snow', count: 0 }).particles().length, 0);
  assert.equal(createWeather({ type: 'snow', count: 2000 }).particles().length, 2000);
  for (const bad of [
    { count: -1 }, { count: 2001 }, { count: 1.5 }, { count: '100' },
    { type: 'hail' }, { type: 'RAIN' }, { seed: -1 }, { seed: 1.5 },
    { area: { x: [5, -5] } }, { area: { x: [0, 11] } },
    { area: { topY: -1 } }, { area: { topY: -0.57, groundY: -0.57 } },
    { fallSpeed: 0 }, { fallSpeed: -2 }, { fallSpeed: NaN },
    { wind: { x: NaN } }, { drift: -0.1 }, { rainLength: 0 }, { flakeRadius: -1 },
  ]) {
    assert.throws(() => createWeather(bad), TypeError, JSON.stringify(bad));
  }
  assert.throws(() => createWeather(null), TypeError);
  assert.throws(() => createWeather([]), TypeError);
  const w = createWeather({ type: 'rain' });
  assert.equal(w.setType('hail'), false);
  assert.equal(w.type, 'rain');
  assert.equal(w.setType('snow'), true);
  assert.equal(w.type, 'snow');
  assert.throws(() => w.advance(-0.5), TypeError);
  assert.throws(() => w.advance(Infinity), TypeError);
});

test('createWeather: faces() are valid D14B triangles, finite, coloured in [0,1]', () => {
  for (const type of ['rain', 'snow']) {
    const w = createWeather({ type, count: 50, seed: 11 });
    const faces = w.faces();
    assert.equal(faces.length, 100, `${type}: 2 triangles per particle`);
    for (const f of faces) {
      assert.equal(f.v.length, 3, 'triangle must have 3 vertices');
      assert.ok(f.v.flat().every(Number.isFinite), 'vertex coordinates finite');
      assert.ok(f.c.every((ch) => ch >= 0 && ch <= 1), 'colour in [0,1]');
      assert.ok(f.a > 0 && f.a <= 1, 'opacity in (0,1]');
      assert.equal(f.kind, type === 'rain' ? 'weather-rain' : 'weather-snow');
      const [a, b, c] = f.v;
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const area2 = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
      assert.ok(area2 > 1e-12, `degenerate weather triangle, area ${area2}`);
    }
    // Rain streaks are vertical: each triangle spans exactly rainLength in y.
    if (type === 'rain') {
      for (const f of faces) {
        const ys = f.v.map((p) => p[1]);
        const span = Math.max(...ys) - Math.min(...ys);
        assert.ok(Math.abs(span - 0.25) < 1e-9, `rain streak span ${span}, expected 0.25`);
      }
    }
    assert.equal(w.faces(10).length, 20, 'maxParticles caps the output');
    assert.equal(w.faces(0).length, 0);
    assert.throws(() => w.faces(-1), TypeError);
    assert.throws(() => w.faces(2001), TypeError);
  }
});

test('createWeather: no NaN/Infinity over a long deterministic run', () => {
  const w = createWeather({ type: 'snow', count: 200, seed: 99, wind: { x: 1.5, z: -0.7 } });
  for (let i = 0; i < 120; i++) {
    w.advance(0.5);
    for (const p of w.particles()) assert.ok(allFinite(p), `particle ${p} at t=${w.time}`);
    for (const f of w.faces()) assert.ok(f.v.flat().every(Number.isFinite));
  }
  assert.ok(Number.isFinite(w.time) && w.time === 60);
});
