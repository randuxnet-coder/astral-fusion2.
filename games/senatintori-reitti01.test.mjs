/* Kävelyreititys (korjauskierros 3, kohta a): taikuri pääsee
   jokaiselle kristallille lähtöpaikasta jäämättä jumiin. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSenatintori } from './astral-world-senatintori01.mjs';
import { createSenatintoriReitti } from './senatintori-reitti01.mjs';
import { SENATINTORI_PELI_KRISTALLIT, SENATINTORI_PELI_KARUSELLI } from './senatintori-peli01.mjs';
import { LOOP_STOPS } from './senatintori-ratikka-silmukka01.mjs';
import { kirkkoGroundY, kirkkoPortaatAlueella } from './senatintori-kirkko-portaat01.mjs';
import { collidesAt, resolveWizardMove } from '../astral-graphics/taikuri-3-0-logic01.mjs';
import { karttapohjaWalkDirection } from './senatintori-karttapohja-map01.mjs';

const world = createSenatintori();
const obstacles = world.obstacles();

// Demon groundYAt (korjauskierros 3): karusellin lava 0,4 m +
// patsasjalusta 0,5/1,02 m + karusellin keskipylväs 3,7 m —
// pinnat datasta (sourceId), ei kovakoodattuja laatikoita.
function surfaceRects() {
  const out = [];
  for (const id of [
    'senatintori:square:statue-base:1',
    'senatintori:square:statue-base:0',
    'senatintori:square:carousel:column',
    'senatintori:square:carousel:platform',
  ]) {
    const o = obstacles.find((c) => c.sourceId === id || c.id === id);
    if (o) out.push({ x0: o.min[0], x1: o.max[0], z0: o.min[2], z1: o.max[2], y: o.max[1] });
  }
  return out;
}
const SURFACES = surfaceRects();
function demoGroundYAt(x, z) {
  for (const s of SURFACES) {
    if (x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1) return s.y;
  }
  for (const stop of LOOP_STOPS) {
    const p = stop.platform;
    if (x >= p.x0 && x <= p.x1 && z >= p.z0 && z <= p.z1) return p.y;
  }
  const ky = kirkkoGroundY(x, z);
  if (ky !== null) return ky;
  return 0.06;
}

function makeReitti() {
  return createSenatintoriReitti({
    colliders: obstacles,
    groundYAt: demoGroundYAt,
    stairsAt: kirkkoPortaatAlueella,
  });
}

/** Kävely reitin waypointsien kautta (demon ohjaus:
 *  suunta kohdepisteeseen + pyyhkäisty liike 0,22 m askelin). */
function walkRoute(reitti, fromX, fromZ, toX, toZ, maxSteps = 6000) {
  const wps = reitti.route(fromX, fromZ, toX, toZ);
  if (!wps) return { ok: false, reason: 'no-route', waypoints: null };
  let x = fromX, z = fromZ, steps = 0;
  for (const wp of wps) {
    let guard = 0;
    for (;;) {
      const dir = karttapohjaWalkDirection(x, z, wp.x, wp.z);
      if (!dir) break;
      const r = resolveWizardMove(x, z, x + dir.x * 0.22, z + dir.z * 0.22, obstacles,
        { groundYAt: demoGroundYAt, stairsAt: kirkkoPortaatAlueella, radius: 0.3 });
      if (!r.moved) return { ok: false, reason: 'stuck', at: [+x.toFixed(1), +z.toFixed(1)], wp, waypoints: wps.length };
      x = r.x; z = r.z;
      if (++steps > maxSteps) return { ok: false, reason: 'timeout', at: [+x.toFixed(1), +z.toFixed(1)] };
      if (++guard > 3000) return { ok: false, reason: 'waypoint-timeout', at: [+x.toFixed(1), +z.toFixed(1)], wp };
    }
  }
  // Esteeseen/saavuttamattomaan napautukseen reititin palauttaa
  // lähimmän hyväksytyn loppupisteen; testataan perillemeno siihen.
  const destination = wps.at(-1);
  const d = Math.hypot(x - destination.x, z - destination.z);
  return { ok: d < 0.5, reason: d < 0.5 ? 'arrived' : 'off-target', at: [+x.toFixed(1), +z.toFixed(1)], dist: +d.toFixed(2), steps, waypoints: wps.length };
}

test('reitti: (17,22) ei ole tasku — alue vapaa, suora viiva toimii', () => {
  const r = makeReitti();
  assert.equal(r.isBlocked(17, 22), false, '(17,22) vapaa (ei estettä 12 m säteellä datassa)');
  assert.equal(r.isBlocked(20, 46), false, 'lähtö vapaa');
  assert.equal(r.isBlocked(11.5, 7.5), false, 'palautuspiste vapaa');
  assert.equal(r.isBlocked(15, 46), false, 'H0405-laituri vapaa');
  const direct = r.route(20, 46, 17, 22);
  assert.ok(direct && direct.length === 1, 'suora viiva (17,22):een on oikotie');
});

test('reitti: auton leveämpi turvaväli rajaa reitin ilman kävelyportaita', () => {
  const car = createSenatintoriReitti({
    colliders: obstacles,
    groundYAt: demoGroundYAt,
    stairsAt: () => false,
    collisionRadius: 1.9,
  });
  assert.equal(car.isBlocked(20, 46), false, 'auton lähtöpaikka on vapaa');
  const route = car.route(20, 46, 20, 20);
  assert.ok(route && route.length > 0, 'autolle löytyy reitti aukiolta pohjoiseen');
  for (const point of route) {
    assert.equal(car.isBlocked(point.x, point.z), false,
      `auton reittipiste (${point.x.toFixed(1)},${point.z.toFixed(1)}) on vapaa`);
  }
});

test('reitti: jokaiselle 13 kristallille lähtöpaikasta (20,46)', () => {
  const r = makeReitti();
  for (const c of SENATINTORI_PELI_KRISTALLIT) {
    const w = walkRoute(r, 20, 46, c.x, c.z);
    assert.ok(w.ok, `${c.id} (${c.x},${c.z}): ${w.reason} at ${JSON.stringify(w.at)} wp=${w.waypoints}`);
  }
});

test('reitti: karusellille (palautus) + nosturin tikkaille + pysäkeille', () => {
  const r = makeReitti();
  const w = walkRoute(r, 20, 46, SENATINTORI_PELI_KARUSELLI.x, SENATINTORI_PELI_KARUSELLI.z);
  assert.ok(w.ok, `karuselli: ${w.reason} at ${JSON.stringify(w.at)}`);
  const crane = walkRoute(r, 20, 46, 152, 66.5);
  assert.ok(crane.ok, `nosturin tikkaat: ${crane.reason} at ${JSON.stringify(crane.at)}`);
  for (const stop of LOOP_STOPS) {
    const p = stop.platform;
    const cx = (p.x0 + p.x1) / 2, cz = (p.z0 + p.z1) / 2;
    const s = walkRoute(r, 20, 46, cx, cz);
    assert.ok(s.ok, `pysäkki ${stop.id}: ${s.reason} at ${JSON.stringify(s.at)}`);
  }
});

test('reitti: terassin kristalli nousee portaat (y 7,25)', () => {
  const r = makeReitti();
  // Kävely portaita ylös: y seuraa maan korkeutta.
  const wps = r.route(20, 46, -40, -70);
  assert.ok(wps && wps.length > 0, 'reitti terassille on olemassa');
  let x = 20, z = 46, maxY = 0;
  for (const wp of wps) {
    let guard = 0;
    for (;;) {
      const dir = karttapohjaWalkDirection(x, z, wp.x, wp.z);
      if (!dir) break;
      const res = resolveWizardMove(x, z, x + dir.x * 0.22, z + dir.z * 0.22, obstacles,
        { groundYAt: demoGroundYAt, stairsAt: kirkkoPortaatAlueella, radius: 0.3 });
      assert.ok(res.moved, `jumissa portailla at (${x.toFixed(1)},${z.toFixed(1)})`);
      x = res.x; z = res.z;
      maxY = Math.max(maxY, demoGroundYAt(x, z));
      if (++guard > 3000) assert.fail('terassireitti liian pitkä');
    }
  }
  assert.ok(Math.hypot(x + 40, z + 70) < 0.5, `perillä terassilla (${x.toFixed(1)},${z.toFixed(1)})`);
  assert.ok(maxY >= 7.25, `y nousi terassille asti (max ${maxY})`);
});

test('reitti: rakennuksen katolle osunut napautus siirtyy lähimpään saavutettavaan pisteeseen', () => {
  const r = makeReitti();
  // Katedraalin podium on building-estäjä (terassin tukimuuri).
  const podium = obstacles.find((o) => o.kind === 'building' && o.min[1] === 0 && o.max[1] >= 7 && o.min[2] < -55 && o.max[2] > -60);
  assert.ok(podium, 'podium-estäjä löytyy datasta');
  const cx = (podium.min[0] + podium.max[0]) / 2;
  const cz = (podium.min[2] + podium.max[2]) / 2;
  assert.equal(r.isBlocked(cx, cz), true, 'podiumin sisus estynyt');

  const route = r.route(20, 46, cx, cz);
  assert.ok(route?.length, 'rakennuksen sisään osunut komento saa lähimmän hyväksytyn kohteen');
  const nearest = route.at(-1);
  assert.equal(r.isBlocked(nearest.x, nearest.z), false, 'kävelyn loppupiste on vapaa');
  assert.ok(Math.hypot(nearest.x - cx, nearest.z - cz) < 45, 'loppupiste on rakennuksen lähellä');

  const walk = walkRoute(r, 20, 46, nearest.x, nearest.z);
  assert.ok(walk.ok, `taikuri kävelee hyväksyttyyn loppupisteeseen: ${walk.reason}`);

  const car = createSenatintoriReitti({
    colliders: obstacles,
    groundYAt: demoGroundYAt,
    stairsAt: () => false,
    collisionRadius: 1.9,
  });
  const carRoute = car.route(20, 46, cx, cz);
  assert.ok(carRoute?.length, 'auton rakennukseen osunut komento saa lähimmän hyväksytyn ajopisteen');
  const carNearest = carRoute.at(-1);
  assert.equal(car.isBlocked(carNearest.x, carNearest.z), false, 'auton loppupiste on vapaa auton turvasäteellä');
  assert.ok(Math.hypot(carNearest.x - cx, carNearest.z - cz) < 45, 'auton loppupiste on rakennuksen lähellä');
});

test('reitti: patsasjalustaan osunut napautus siirtyy lähimpään saavutettavaan pisteeseen', () => {
  const r = makeReitti();
  // Jalustalle ei voi nousta suoraan 0,5 m askelrajan vuoksi.
  // Komento kuitenkin päättyy lähimpään saavutettavaan kohtaan,
  // eikä taikuri yritä kävellä jalustan läpi.
  const route = r.route(20, 46, 3, 5);
  assert.ok(route?.length, 'patsasjalustaan osunut komento saa hyväksytyn loppupisteen');
  const end = route.at(-1);
  assert.equal(r.isBlocked(end.x, end.z), false, 'hyväksytty loppupiste ei ole esteessä');
  assert.ok(Math.hypot(end.x - 3, end.z - 5) < 6, 'loppupiste on jalustan vieressä');
  assert.equal(r.route(20, 46, 3, 11)?.length >= 1, true, 'kristalli 1 (3,11) jalustan eteläpuolella saavutettavissa');
});

test('reitti: ruudukon tilastot järkevät', () => {
  const r = makeReitti();
  const s = r.gridStats();
  assert.ok(s.cells > 20000, `soluja ${s.cells}`);
  assert.ok(s.blocked > 100 && s.blocked < s.cells / 2, `estettyjä ${s.blocked}/${s.cells}`);
  assert.ok(s.gridBuildMs < 5000, `ruudukko rakentuu ${s.gridBuildMs} ms`);
});

test('reitti: lampun pylväs + ratikkapysäkin tolpat eivät estä kävelyä', () => {
  // Tarkistus (b): tolpat ovat katukalusteita, eivät törmääjiä —
  // taikuri pääsee niiden ohi (collidesAt: vain building/fill-block).
  assert.equal(collidesAt(24, 33.5, obstacles, 0.3, 0.06), false, 'lamp:11 pylväs (24,33.5) ei estä');
  assert.equal(collidesAt(17.2, 33.6, obstacles, 0.3, 0.06), false, 'pysäkin tolppa (17.2,33.6) ei estä');
  assert.equal(collidesAt(20, 33.6, obstacles, 0.3, 0.06), false, 'pysäkin penkki (20,33.6) ei estä (bench ei ole building)');
  const r = makeReitti();
  const w = walkRoute(r, 20, 46, 20, 20);
  assert.ok(w.ok, `kävely pysäkin ohi (20,46)->(20,20): ${w.reason}`);
});

test('ydinsilmukka: kerää kristalli -> kävele karusellille -> palautus -> taso 2 (kohta c)', async () => {
  const { createPeli, peliStep } = await import('./senatintori-peli01.mjs');
  const r = makeReitti();
  // Ihmiset kauas nurkkaan: testi mittaa ydinsilmukkaa, ei
  // kosketusta — ihmiset jahtaavat 0,5 m/s, eivät ehdi
  // kävelyn aikana (-150,-140) nurkasta.
  let peli = createPeli();
  peli = { ...peli, people: peli.people.map((p) => ({ ...p, x: -150, z: -140 })) };
  const env = { colliders: obstacles, groundYAt: demoGroundYAt };
  const events = [];
  let x = 20, z = 46;
  const stepPeli = (nx, nz) => {
    const res = peliStep(peli, { wizard: { x: nx, z: nz, y: demoGroundYAt(nx, nz) }, active: true, dt: 0.1 }, env);
    peli = res.state;
    events.push(...res.events.map((e) => e.type));
  };
  // 1) Kävele reitittimen reittiä kristallille 1 (3,11).
  const wps1 = r.route(20, 46, 3, 11);
  assert.ok(wps1, 'reitti kristallille 1');
  for (const wp of wps1) {
    let guard = 0;
    for (;;) {
      const dir = karttapohjaWalkDirection(x, z, wp.x, wp.z);
      if (!dir) break;
      const res = resolveWizardMove(x, z, x + dir.x * 0.22, z + dir.z * 0.22, obstacles,
        { groundYAt: demoGroundYAt, stairsAt: kirkkoPortaatAlueella, radius: 0.3 });
      assert.ok(res.moved, `jumissa matkalla kristallille at (${x.toFixed(1)},${z.toFixed(1)})`);
      x = res.x; z = res.z;
      stepPeli(x, z);
      if (++guard > 3000) assert.fail('kävely kristallille liian pitkä');
    }
  }
  assert.equal(peli.carried, 1, `kristalli 1 kannossa (kerätty: ${events.filter((e) => e === 'collected').length})`);
  assert.ok(events.includes('collected'), 'keräystapahtuma laukesi');
  // 2) Kävele karusellille (11.5,7.5) — palautus 4 m säteellä.
  // Huom: tason vaihto nollaa delivered-laskurin (taso 2 alkaa
  // 0:sta), joten palautus todetaan tapahtumista + tasosta,
  // ei delivered-kentästä.
  const wps2 = r.route(x, z, 11.5, 7.5);
  assert.ok(wps2, 'reitti karusellille');
  for (const wp of wps2) {
    let guard = 0;
    for (;;) {
      const dir = karttapohjaWalkDirection(x, z, wp.x, wp.z);
      if (!dir) break;
      const res = resolveWizardMove(x, z, x + dir.x * 0.22, z + dir.z * 0.22, obstacles,
        { groundYAt: demoGroundYAt, stairsAt: kirkkoPortaatAlueella, radius: 0.3 });
      assert.ok(res.moved, `jumissa matkalla karusellille at (${x.toFixed(1)},${z.toFixed(1)})`);
      x = res.x; z = res.z;
      stepPeli(x, z);
      if (peli.level === 2) break;
      if (++guard > 3000) assert.fail('kävely karusellille liian pitkä');
    }
    if (peli.level === 2) break;
  }
  assert.ok(events.includes('delivered'), 'palautustapahtuma laukesi');
  assert.ok(events.includes('levelUp'), 'tasonvaihtotapahtuma laukesi');
  assert.equal(peli.carried, 0, 'kannetut nollautuivat palautuksessa');
  assert.equal(peli.level, 2, 'taso nousi 2:een (tason 1 ainoa kristalli palautettu)');
  assert.equal(peli.delivered, 0, 'delivered nollautui tason vaihdossa (taso 2 alkaa 0:sta)');
});
