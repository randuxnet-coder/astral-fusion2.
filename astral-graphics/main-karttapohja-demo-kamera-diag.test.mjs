// Korjauskierros 6, osa B — demon kamera/diag/seinät
// (astral-graphics/main-karttapohja-demo-kamera-diag.test.mjs).
//
// Sisältö:
//  A. Kamerasimulaatiot todellisilla apureilla + kirjastodatalla
//     (kohta 7): eteläjalka ilman okkluusiota, lampurivin
//     katto-pohjainen palautuminen, rakennuslaatikon katto.
//  B. Seinätodiste todellisilla collidereilla (kohta 9):
//     (18,52) on rakennuksen seinälinja, joystick pysähtyy
//     z≈51.7, käytävä x 14..18 on laillinen, reititin null.
//  C. Diag-lähdeväitteet (kohta 8): kentät ovat diag.wizard-
//     objektissa ja ?diag=wizard palauttaa sen.
//  D. PATCH-PORTIT: nämä testit ovat PUNAISIA kunnes
//     koordinaattori laittaa demon johdotuspatchit demoon
//     (kamera: karttapohjaCameraOcclusionCap ruutukoodiin;
//     diag: säde tilariville TAI diag auki oletuksena;
//     3D-mini: sticky-otsikko + ⟲-nappi). Portti ei ole
//     "rikkinäinen testi" — se on patchin hyväksymiskriteeri.
//
// Ajo: node --test astral-graphics/main-karttapohja-demo-kamera-diag.test.mjs
// (EI npm run vercel-build; koordinaattori ajaa sen lopuksi.)
// Selaintarkistus on tekemättä — tämä tiedosto on Node-todiste.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createSenatintori } from "../games/astral-world-senatintori01.mjs";
import {
  karttapohjaCameraSafety,
  karttapohjaCameraPositionFromArc,
  karttapohjaCameraOcclusion,
  karttapohjaCameraOcclusionCap,
  karttapohjaYawToCompassDeg,
  karttapohjaCameraYawFromAlpha,
} from "../games/senatintori-karttapohja-map01.mjs";
import { resolveWizardMove, collidesAt } from "./taikuri-3-0-logic01.mjs";
import { createSenatintoriReitti } from "../games/senatintori-reitti01.mjs";
import { LOOP_STOPS } from "../games/senatintori-ratikka-silmukka01.mjs";
import { kirkkoGroundY, kirkkoPortaatAlueella } from "../games/senatintori-kirkko-portaat01.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const demoSource = readFileSync(resolve(root, "astral-graphics/main-karttapohja-demo.mjs"), "utf8");

// --- todellinen maailma (kuten koettimet /tmp/probe-r6b*.mjs) ---------------
const world = createSenatintori();
const obstacles = world.obstacles();
const groundSurfaces = obstacles
  .filter((o) => ["senatintori:square:statue-base:1", "senatintori:square:statue-base:0", "senatintori:square:carousel:column", "senatintori:square:carousel:platform"].includes(o.sourceId || o.id))
  .map((o) => ({ x0: o.min[0], x1: o.max[0], z0: o.min[2], z1: o.max[2], y: o.max[1] }))
  .sort((a, b) => b.y - a.y);
function groundYAt(x, z) {
  for (const s of groundSurfaces) if (x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1) return s.y;
  for (const stop of LOOP_STOPS) {
    const p = stop.platform;
    if (x >= p.x0 && x <= p.x1 && z >= p.z0 && z <= p.z1) return p.y;
  }
  const ky = kirkkoGroundY(x, z);
  if (ky !== null) return ky;
  return 0.06;
}
// Demon cameraPoles (demo ~1045): lampun pylväät + pysäkkien tolpat.
const cameraPoles = obstacles
  .filter((o) => o.kind === "lamp-post" || (o.kind === "tram-stop" && /post/.test(o.id || o.sourceId || "")))
  .map((o) => ({ x: (o.min[0] + o.max[0]) / 2, z: (o.min[2] + o.max[2]) / 2, r: Math.max(o.max[0] - o.min[0], o.max[2] - o.min[2]) / 2, y0: o.min[1], h: o.max[1] - o.min[1] }));
// Rakennuslaatikot (korjauskierros 6, kohta 7): kind building/fill-block.
const buildingBoxes = obstacles
  .filter((o) => o.kind === "building" || o.kind === "fill-block")
  .map((o) => ({ min: o.min, max: o.max, id: o.id || o.sourceId }));

// Kompassi 194° (selaintarkistuksen suunta) vastaava alpha.
let alpha194 = null;
for (let a = -Math.PI; a < Math.PI; a += 0.0005) {
  if (Math.abs(karttapohjaYawToCompassDeg(karttapohjaCameraYawFromAlpha(a)) - 194) < 0.05) { alpha194 = a; break; }
}
assert.ok(alpha194 !== null, "alpha kompassille 194° löytyi");

// Demon ruutukoodi (vanha binääriportti, demo ~2571–2621):
// adopt + safety + pylväsokkluusio + palautus 5 %/ruutu VAIN
// kun pylvästä ei ole välissä.
function frameCameraBinary(cam, wiz, targetRadius, lastWritten) {
  let radius = cam.radius;
  if (lastWritten !== null && Math.abs(radius - lastWritten) > 0.02) targetRadius = Math.max(6, Math.min(15, radius));
  const safe = karttapohjaCameraSafety({ beta: cam.beta, radius, target: [cam.target[0], cam.target[1], cam.target[2]], wizard: { x: wiz.x, z: wiz.z }, minRadius: 6, maxRadius: 15 });
  cam.beta = safe.beta; radius = safe.radius;
  cam.target[0] = safe.target[0]; cam.target[1] = safe.target[1]; cam.target[2] = safe.target[2];
  let occluded = false;
  const camPos = karttapohjaCameraPositionFromArc({ alpha: cam.alpha, beta: cam.beta, radius, target: [cam.target[0], cam.target[1], cam.target[2]] });
  if (camPos) {
    const occ = karttapohjaCameraOcclusion({ camera: camPos, wizard: { x: wiz.x, y: (wiz.y ?? groundYAt(wiz.x, wiz.z)) + 1.1, z: wiz.z }, poles: cameraPoles });
    if (occ) {
      occluded = true;
      const nr = Math.max(2, (1 - occ.t) * radius - 0.5);
      if (nr < radius) radius = nr;
    }
  }
  if (!occluded) radius += (targetRadius - radius) * 0.05;
  cam.radius = radius;
  return { targetRadius, lastWritten: radius, occluded };
}

// Korjauskierros 6, kohta 7 (patch-ohje koordinaattorille):
// katto-pohjainen palautus — joka ruutu lasketaan
// karttapohjaCameraOcclusionCap (pylväät + rakennuslaatikot)
// ja sädettä palautetaan kohti min(tavoite, cap) 5 %/ruutu.
// Binääriporttia (`if (!occluded)`) ei ole: katto on voimassa
// myös okkluusion aikana, joten säde ei jää 2 m:iin.
function frameCameraCap(cam, wiz, targetRadius) {
  const safe = karttapohjaCameraSafety({ beta: cam.beta, radius: cam.radius, target: [cam.target[0], cam.target[1], cam.target[2]], wizard: { x: wiz.x, z: wiz.z }, minRadius: 6, maxRadius: 15 });
  cam.beta = safe.beta;
  let radius = safe.radius;
  cam.target[0] = safe.target[0]; cam.target[1] = safe.target[1]; cam.target[2] = safe.target[2];
  const camPos = karttapohjaCameraPositionFromArc({ alpha: cam.alpha, beta: cam.beta, radius, target: [cam.target[0], cam.target[1], cam.target[2]] });
  let limit = targetRadius;
  if (camPos) {
    const cap = karttapohjaCameraOcclusionCap({
      camera: camPos,
      wizard: { x: wiz.x, y: (wiz.y ?? groundYAt(wiz.x, wiz.z)) + 1.1, z: wiz.z },
      poles: cameraPoles,
      boxes: buildingBoxes,
    });
    if (cap) limit = Math.min(targetRadius, cap.cap);
  }
  radius += (limit - radius) * 0.05;
  cam.radius = radius;
  return { limit };
}

// Joystick-tyylinen jatkuva kävely (2,2 m/s, 60 fps) kohti
// kohdetta; frame-funktio annetaan parametrina.
function walkSim(fromX, fromZ, toX, toZ, beta, frameFn, maxSeconds = 25) {
  let wiz = { x: fromX, z: fromZ, y: 0.06 };
  const cam = { alpha: alpha194, beta, radius: 9, target: [wiz.x, 1.16, wiz.z] };
  let targetRadius = 9, lastWritten = null, occ = 0, frames = 0, minR = 9;
  while (frames < 60 * maxSeconds) {
    const dx = toX - wiz.x, dz = toZ - wiz.z, d = Math.hypot(dx, dz);
    if (d < 0.5) break;
    const nx = wiz.x + (dx / d) * 2.2 / 60, nz = wiz.z + (dz / d) * 2.2 / 60;
    const r = resolveWizardMove(wiz.x, wiz.z, nx, nz, obstacles, { groundYAt, stairsAt: kirkkoPortaatAlueella });
    wiz.x = r.x; wiz.z = r.z; wiz.y = groundYAt(wiz.x, wiz.z);
    cam.target[0] += (wiz.x - cam.target[0]) * 0.15;
    cam.target[1] += (wiz.y + 1.1 - cam.target[1]) * 0.15;
    cam.target[2] += (wiz.z - cam.target[2]) * 0.15;
    const f = frameFn(cam, wiz, targetRadius, lastWritten);
    targetRadius = f.targetRadius ?? targetRadius;
    lastWritten = f.lastWritten ?? cam.radius;
    if (f.occluded) occ++;
    frames++;
    if (cam.radius < minR) minR = cam.radius;
  }
  return { frames, occ, minR, endR: cam.radius, wiz: { ...wiz } };
}

// --- A. Kamera (kohta 7) ----------------------------------------------------
test("kamera: eteläjalka (20,46)->(20,56) ilman okkluusiota, säde pysyy 9 m (kohta 7)", () => {
  // Kierroksen 5 palautuslogiikka toimii Nodessa; "vain
  // minitilassa" -hypoteesi on väärä (sama kamera, sama koodi
  // molemmissa tiloissa). Selaimen 4–6 m ei tule tästä jalasta.
  for (const beta of [1.02, 1.48, 1.2]) {
    const s = walkSim(20, 46, 20, 56, beta, frameCameraBinary);
    assert.equal(s.occ, 0, `beta ${beta}: ei okkluusiota eteläjalalla`);
    assert.ok(Math.abs(s.endR - 9) < 0.05, `beta ${beta}: säde pysyy 9 m, saatiin ${s.endR.toFixed(2)}`);
    assert.ok(Math.abs(s.minR - 9) < 0.05, `beta ${beta}: säde ei dippaa, min ${s.minR.toFixed(2)}`);
  }
});

test("kamera: lampurivi (12,28)->(12,50) katto-pohjaisella palautuksella — dippaa mutta palaa 9 m:iin (kohta 7)", () => {
  // Vika: lampurivi z=33.5 (lamput x -24..36, 12 m välein).
  // Binääriportilla säde putosi 2,00 m:iin HETI (nr asetetaan
  // suoraan) ja palautui hitaasti: puhelimen 16–21 FPS:llä
  // 5 %/ruutu on ~5 s palautuminen 2 m:stä 9 m:iin, ja
  // seuraava lamppu laukaisi sen uudelleen — taikuri jumissa
  // 2 m:ssä lampuriviltä toiselle. Katto-pohjaisella
  // palautuksella säde liikkuu 5 %/ruutu kohti kattoa, joten
  // se EI snapaa 2 m:iin lyhyessä (~1 s) okkluusioikkunassa:
  // dippi on matala (~5,8 m, taikuri yhä näkyvissä) ja
  // palautuminen alkaa heti kun taikuri ohittaa lampun.
  const s = walkSim(12, 28, 12, 50, 1.02, (cam, wiz, tr) => frameCameraCap(cam, wiz, tr));
  assert.ok(s.minR < 7, `säde dippaa lampun kohdalla (katto toimii), min ${s.minR.toFixed(2)}`);
  assert.ok(s.minR > 2, `säde ei snapaa 2 m:iin (5 %/ruutu tasoitus), min ${s.minR.toFixed(2)}`);
  assert.ok(s.endR >= 8.5, `säde palaa 9 m:iin lampurivin jälkeen, loppu ${s.endR.toFixed(2)}`);
  assert.ok(s.wiz.z > 49, `taikuri pääsi lampurivin läpi z=${s.wiz.z.toFixed(1)}`);
});

test("kamera: rakennuslaatikon katto todellisella datalla — kamera rakennuksen sisällä lyhentää sädettä alle 9 m (kohta 7)", () => {
  // Todellinen geometria: taikuri kadulla itärakennuksen
  // itäpuolella (50,60), kamera 9 m länteen (41,60) — eli
  // rakennuksen city:south:east:body (x[18,46] z[52,66])
  // sisällä. Katto vetää kameran ulos rakennuksesta.
  const east = buildingBoxes.find((b) => b.id === "city:south:east:body");
  assert.ok(east, "itörakennus löytyy datasta");
  assert.deepEqual(east.min, [18, 0, 52], "itörakennuksen min");
  assert.deepEqual(east.max, [46, 13, 66], "itörakennuksen max");
  const cap = karttapohjaCameraOcclusionCap({
    camera: [41, 4.5, 60],
    wizard: { x: 50, y: 1.16, z: 60 },
    poles: [],
    boxes: buildingBoxes,
  });
  assert.ok(cap, "rakennus säteen tiellä -> katto");
  assert.equal(cap.kind, "box", "katto tulee laatikosta");
  assert.ok(cap.cap < 9, `katto alle 9 m, saatiin ${cap.cap.toFixed(2)}`);
  assert.ok(cap.cap >= 2, `katto lattia 2 m, saatiin ${cap.cap.toFixed(2)}`);
  // Vapaa näköyhteys samalla geometrialla (kamera itään):
  const free = karttapohjaCameraOcclusionCap({
    camera: [59, 4.5, 60],
    wizard: { x: 50, y: 1.16, z: 60 },
    poles: [],
    boxes: buildingBoxes,
  });
  assert.equal(free, null, "vapaa näköyhteys idästä -> ei kattoa");
});

// --- B. Seinät (kohta 9) ----------------------------------------------------
test("seinät: (18,52) on rakennuksen seinälinja, ei rakennusten eteläpuoli (kohta 9)", () => {
  // Selaintarkistus: taikuri "päätyi (18,52) rakennusten
  // eteläpuolelle". Datasta: (18,52) on rakennuksen
  // city:south:east:body luoteiskulma (x[18,46] z[52,66]) —
  // seinälinja, ei eteläpuoli (se olisi z>66). Tarkistajan
  // väärinluku; seinä pitää (ks. joystick-simulaatio alla).
  const east = obstacles.find((o) => (o.id || o.sourceId) === "city:south:east:body");
  assert.ok(east, "itörakennus löytyy");
  assert.deepEqual(east.min, [18, 0, 52]);
  assert.deepEqual(east.max, [46, 13, 66]);
  assert.equal(collidesAt(18, 52, obstacles), true, "(18,52) on colliderin sisällä");
  assert.equal(collidesAt(18, 51.5, obstacles), false, "(18,51.5) on seinän pohjoispuolella vapaa");
  assert.equal(collidesAt(20, 46, obstacles), false, "lähtö (20,46) on vapaa");
});

test("seinät: joystick etelään (20,46)->(20,56) pysähtyy z≈51.7, ei läpimenoa 40 s yrityksellä (kohta 9)", () => {
  const s = walkSim(20, 46, 20, 56, 1.02, frameCameraBinary, 40);
  assert.ok(s.wiz.z < 52, `pysähtyi ennen seinää, z=${s.wiz.z.toFixed(2)}`);
  assert.ok(s.wiz.z > 51, `pysähtyi seinään asti, z=${s.wiz.z.toFixed(2)}`);
  assert.equal(collidesAt(s.wiz.x, s.wiz.z, obstacles), false, "loppupiste ei ole colliderin sisällä");
});

test("seinät: suoraan kohteeseen (18,52) kävely pysähtyy kulmaan (18.16,51.53) (kohta 9)", () => {
  const s = walkSim(20, 46, 18, 52, 1.02, frameCameraBinary, 40);
  assert.ok(s.wiz.z < 52, `ei päässyt kohteeseen (18,52), z=${s.wiz.z.toFixed(2)}`);
  assert.ok(Math.abs(s.wiz.x - 18) < 0.5, `jumittui kulmaan x≈18, x=${s.wiz.x.toFixed(2)}`);
});

test("seinät: laillinen käytävä x 14..18 vie rakennusten välistä etelään (kohta 9)", () => {
  // Keskirakennus x[-14,14] z[55.4,69.4] ja itärakennus x≥18
  // välissä on 4 m käytävä — tätä kautta (16,70) on laillinen.
  const s = walkSim(20, 46, 16, 70, 1.02, frameCameraBinary, 40);
  assert.ok(s.wiz.z > 69, `käytävän läpi z=${s.wiz.z.toFixed(1)}`);
  assert.ok(s.wiz.x > 14 && s.wiz.x < 18, `käytävässä x=${s.wiz.x.toFixed(1)}`);
});

test("seinät: rakennukseen osunut reitityskohde napsahtaa lähimpään saavutettavaan pisteeseen (kohta 9)", () => {
  const reitti = createSenatintoriReitti({ colliders: obstacles, groundYAt, stairsAt: kirkkoPortaatAlueella });
  const route = reitti.route(20, 46, 18, 52);
  assert.ok(route?.length, "(18,52) rakennuksen sisällä -> lähin hyväksytty kohde valitaan");
  const nearest = route.at(-1);
  assert.equal(collidesAt(nearest.x, nearest.z, obstacles), false, "reitityksen loppupiste ei ole colliderin sisällä");
  assert.ok(Math.hypot(nearest.x - 18, nearest.z - 52) < 4, "loppupiste jää lähelle käyttäjän napautusta");
  assert.ok(reitti.route(20, 46, 16, 70), "käytävän kohteeseen (16,70) reitti löytyy");
});

// --- C. Diag (kohta 8) ------------------------------------------------------
test("diag: diag.wizard sisältää cameraRadius, hookY, loadY, x, y, z (kohta 8)", () => {
  // Kentät OVAT jo diag.wizard-objektissa (demo ~3450–3473) —
  // vika on näkyvyydessä (kohta D), ei kenttien puutteessa.
  // Tämä testi lukitsee kentät: jos joku siirtää ne pois
  // wizard-objektista, testi punastuu (sama virhemalli kuin
  // kierroksella 1).
  const start = demoSource.indexOf("wizard: wizardRenderer ? {");
  assert.ok(start !== -1, "diag.wizard-lohko löytyy demosta");
  const block = demoSource.slice(start, start + 4000);
  for (const key of ["x:", "z:", "y:", "cameraRadius:", "hookY:", "loadY:"]) {
    assert.ok(new RegExp(`^\\s*${key}`, "m").test(block), `diag.wizard sisältää ${key}`);
  }
  assert.ok(block.includes("runtime.camera.radius"), "cameraRadius lukee runtime.camera.radius");
});

test("diag: ?diag=wizard palauttaa diag.wizard-olion (kohta 8)", () => {
  assert.ok(demoSource.includes('} else if (fn === "wizard") {'), "?diag=wizard-haara löytyy");
  assert.ok(demoSource.includes("return diag.wizard;"), "?diag=wizard palauttaa diag.wizard");
});

// --- D. PATCH-PORTIT (punaisia kunnes koordinaattorin patch on demossa) -----
test("PATCH-PORTTI kamera: demo käyttää karttapohjaCameraOcclusionCapia ruutukoodissa (kohta 7)", () => {
  // Koordinaattorin patch: tuonti map01.mjs:stä + ruutukoodin
  // binääriportin korvaus katto-pohjaisella palautuksella
  // (ks. raportin patch-ohje). Ilman tätä lampurivi ja
  // rakennukset jättävät säteen 2 m:iin / taikurin piiloon.
  assert.ok(demoSource.includes("karttapohjaCameraOcclusionCap("), "demo kutsuu karttapohjaCameraOcclusionCapia");
});

test("PATCH-PORTTI diag: säde näkyy tilarivillä TAI diag on auki oletuksena myös kapealla (kohta 8)", () => {
  // Juurisyy: kapealla diag alkaa tiivistettynä
  // (diagCollapsed = narrowLayout === true, demo ~3683) ja
  // tilarivillä (wizardStatusText, demo ~1529) ei ole sädettä
  // lainkaan — tarkistaja ei nähnyt cameraRadiusia missään.
  // Patch (jompikumpi riittää): (a) tilariville
  // `· säde ${runtime.camera.radius.toFixed(1)} m` (ja z) TAI
  // (b) diag auki oletuksena myös kapealla.
  const statusStart = demoSource.indexOf("function wizardStatusText()");
  assert.ok(statusStart !== -1, "wizardStatusText löytyy");
  const statusFn = demoSource.slice(statusStart, statusStart + 2000);
  const statusHasRadius = statusFn.includes("runtime.camera.radius") && /säde/.test(statusFn);
  const diagOpenByDefault = !demoSource.includes("let diagCollapsed = narrowLayout === true;");
  assert.ok(statusHasRadius || diagOpenByDefault, "säde tilarivillä TAI diag auki oletuksena — kumpikaan patch ei ole demossa");
});

test("PATCH-PORTTI 3D-mini: sticky-otsikko + ⟲-nappi minipaneelissa (kohta 6)", () => {
  // Koordinaattorin patch: createMini3dPanel (demo ~3049):
  // otsikko sticky (kuten karttapaneeli), paneelille
  // overflow:auto + maxHeight, ⟲-nappi otsikkoon (nollaa
  // mini3dLayout oletukseen + poistaa minimoinnin).
  const start = demoSource.indexOf("function createMini3dPanel()");
  assert.ok(start !== -1, "createMini3dPanel löytyy");
  const fn = demoSource.slice(start, start + 12000);
  assert.ok(fn.includes("⟲"), "3D-minin otsikossa on ⟲-nappi");
  assert.ok(/position:\s*sticky/.test(fn), "3D-minin otsikko on sticky");
});
