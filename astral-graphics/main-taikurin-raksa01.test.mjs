import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const raksaPath = resolve(root, "astral-graphics/main-taikurin-raksa01.mjs");

function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1");
}

test("taikurin-raksa: jokainen käytetty Babylon-jäsen on nimiavaruudessa (VertexBuffer-regressio)", async () => {
  // Tuotannossa 2026-12-30 Raksa ei käynnistynyt lainkaan:
  // "Cannot read properties of undefined (reading 'PositionKind')" —
  // sivu käytti Babylon.VertexBufferia ja Babylon.PointerEventTypesiä,
  // joita BabylonRuntime.mjs:n kuratoitu nimiavaruus ei vienyt.
  // Bundleri hyväksyy viittauksen, joten vika näkyy vasta selaimessa
  // käynnistyksessä. Tämä testi lukee Raksan lähteestä kaikki
  // Babylon.<Nimi>-viittaukset ja vaatii jokaisen nimiavaruudesta,
  // jotta sama virheluokka ei toistu.
  const { Babylon } = await import("./BabylonRuntime.mjs");
  const source = stripComments(readFileSync(raksaPath, "utf8"));
  const used = new Set([...source.matchAll(/Babylon\.([A-Za-z][A-Za-z0-9]*)/g)].map((m) => m[1]));
  assert.ok(used.size > 0, "Raksa käyttää Babylon-nimiavaruutta");
  for (const name of [...used].sort()) {
    assert.ok(name in Babylon && Babylon[name] != null,
      `Babylon.${name} puuttuu BabylonRuntime-nimiavaruudesta (sivu kaatuu käynnistyksessä)`);
  }
  assert.ok("VertexBuffer" in Babylon, "VertexBuffer (kaivulaikun pintadata) on nimiavaruudessa");
  assert.ok("PointerEventTypes" in Babylon, "PointerEventTypes (kojun valinta napauttamalla) on nimiavaruudessa");
});

test("taikurin-raksa: kaivulaikun ja kojunvalinnan käyttämät Babylon-vakiot ovat oikeat", async () => {
  const { Babylon } = await import("./BabylonRuntime.mjs");
  assert.ok(Babylon.VertexBuffer != null, "VertexBuffer on nimiavaruudessa");
  assert.equal(Babylon.VertexBuffer.PositionKind, "position", "PositionKind on 'position'");
  assert.equal(Babylon.VertexBuffer.NormalKind, "normal", "NormalKind on 'normal'");
  assert.ok(Babylon.PointerEventTypes != null, "PointerEventTypes on nimiavaruudessa");
  assert.equal(typeof Babylon.PointerEventTypes.POINTERPICK, "number", "POINTERPICK on numero");
});

test("taikurin-raksa: kojun napautus osuu osumalaatikkoon (NullEngine-pick)", async () => {
  // Selaintarkistus 2026-12-31: viisi kojunapautusta eivät valinneet mitään.
  // Tämä testi todistaa poiminnan toimivan oikealla datalla: rakennetaan
  // kojujen osumalaatikot kuten sivu, kohdistetaan kamera kojulle ja
  // poimitaan sen ruutukoordinaateista. Tyhjän kohdan poiminta ei saa
  // osua, jotta testi erottaa osuman ja ohilaukauksen.
  await import("@babylonjs/core/Culling/ray.js");
  const { Babylon } = await import("./BabylonRuntime.mjs");
  const { NullEngine } = await import("@babylonjs/core/Engines/nullEngine.js");
  const { Scene } = await import("@babylonjs/core/scene.js");
  const { createSenatintori } = await import("../games/astral-world-senatintori01.mjs");
  const engine = new NullEngine();
  try {
    const scene = new Scene(engine);
    scene.useRightHandedSystem = true;
    const camera = new Babylon.ArcRotateCamera("cam", -Math.PI / 2.8, Math.PI / 3.15, 76, new Babylon.Vector3(-3, 5, 1), scene);
    scene.activeCamera = camera;
    const world = createSenatintori({ variant: "day" });
    const stalls = new Map();
    for (const o of world.objects()) {
      const m = /^market:stall:(\d+):/.exec(String(o.sourceId).replace(/^senatintori:/, ""));
      if (!m) continue;
      const n = Number(m[1]); const b = o.bounds;
      const item = stalls.get(n) || { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
      for (let k = 0; k < 3; k++) { item.min[k] = Math.min(item.min[k], b.min[k]); item.max[k] = Math.max(item.max[k], b.max[k]); }
      stalls.set(n, item);
    }
    assert.ok(stalls.size > 0, "kojuja löytyy karttadatasta");
    for (const [n, b] of stalls) {
      const mesh = Babylon.MeshBuilder.CreateBox("stall-target-" + n, { width: Math.max(3.5, b.max[0] - b.min[0] + 1), height: Math.max(2.5, b.max[1] - b.min[1] + .5), depth: Math.max(3.2, b.max[2] - b.min[2] + 1) }, scene);
      mesh.position.set((b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2);
      const hit = new Babylon.StandardMaterial("stall-hit-" + n, scene); hit.alpha = .015; hit.disableLighting = true; mesh.material = hit; mesh.isPickable = true; mesh.metadata = { raksaStall: n };
    }
    const pickAt = (x, y, z) => {
      const center = new Babylon.Vector3(x, y, z);
      camera.target = center.clone(); camera.radius = 30;
      camera.computeWorldMatrix(true);
      scene.render();
      const proj = Babylon.Vector3.Project(center, Babylon.Matrix.Identity(), scene.getTransformMatrix(), camera.viewport.toGlobal(engine.getRenderWidth(), engine.getRenderHeight()));
      return scene.pick(proj.x, proj.y);
    };
    for (const n of [0, 5]) {
      const b = stalls.get(n);
      const pick = pickAt((b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2);
      assert.ok(pick?.hit, `kojun ${n} keskustan poiminta osuu`);
      assert.equal(pick.pickedMesh?.name, "stall-target-" + n, `kojun ${n} osumalaatikko poimitaan`);
      assert.equal(pick.pickedMesh?.metadata?.raksaStall, n, `kojun ${n} metadata on oikein`);
    }
    const miss = pickAt(100, 0, 100);
    assert.ok(!miss?.hit, "tyhjän kohdan poiminta ei osu mihinkään");
  } finally {
    engine.dispose();
  }
});

test("taikurin-raksa: napautuksen poimintadiag näkyy sivulla", () => {
  // Valinnan vianmääritys vaatii, että sivu kertoo mitä napautus osui —
  // muuten ohilaukaus ja tapahtumavian erottaminen on mahdotonta.
  // POINTERPICK ei laukea tyhjälle kohdalle, joten tyhjän kohdan diag
  // tulee POINTERTAPista; tapahtumatyypin diag (pointerDiag) näyttää
  // tulivatko DOWN/UP/PICK/TAP perille lainkaan.
  const source = readFileSync(raksaPath, "utf8");
  assert.match(source, /pointerDiag/, "tapahtumatyypin diag-kenttä on sivulla");
  assert.match(source, /POINTERTAP/, "tyhjän kohdan diag tulee POINTERTAPista");
  assert.match(source, /suora pick/, "diag tekee suoran scene.pick-kutsun InputManagerin ohi");
  assert.match(source, /createPickingRay/, "diag mittaa poimintasäteen napautushetkellä");
  assert.match(source, /distS0/, "diag näyttää säteen etäisyyden kojun 0 keskustaan");
  assert.match(source, /_checkForPicking/, "diag näyttää napautushetken picking-tilan");
  assert.match(source, /ei mihinkään \(tyhjä kohta\)/, "tyhjä osuma kerrotaan erikseen");
  assert.match(source, /Valittu työmaakohde: myyntikoju /, "kojun valinta kirjoitetaan targetInfoon");
});

test("taikurin-raksa: ohjaimet ovat Kaivurin joystickit + nouseva valikko, laatikkonapit poissa", () => {
  // Mika 2026-12-31 11:32 EET: Raksan laatikkonappi-ohjaimet eivät toimi;
  // Kaivurin ohjaimet toimivat täydellisesti sekä hiekkalaatikossa että
  // Senaatintorin kartalla, joten Raksan ohjaimet korvataan kokonaan
  // Kaivurin ohjaimilla. Joystick-vastineettomat toiminnot menevät
  // pieneen nousevaan valikkoon. Tämä testi varmistaa rakenteen:
  // joystickit + valikko löytyvät, vanhat laatikkonappiryhmät eivät.
  const htmlPath = resolve(root, "experiments/astral-graphics-chase01/taikurin-raksa01.html");
  const html = readFileSync(htmlPath, "utf8");
  const source = readFileSync(raksaPath, "utf8");
  // Joystickit (Kaivurin kaava): kaksi kosketustikkua nuppeineen.
  assert.match(html, /id="driveStick" class="joystick"/, "vasen ajojoystick löytyy");
  assert.match(html, /id="workStick" class="joystick"/, "oikea työjoystick löytyy");
  assert.match(html, /AJO \/ OHJAUS/, "ajojoystickin otsikko");
  assert.match(html, /PUOMI \/ TELESKOOPPI/, "työjoystickin otsikko");
  assert.ok((html.match(/class="joystick-knob"/g) || []).length >= 2, "molemmissa stickeissä on nuppi");
  // Nouseva valikko: piilossa oletuksena, sisältää toiminnot ilman joystick-vastinetta.
  assert.match(html, /id="actionMenu"[^>]*hidden/, "toimintovalikko on piilossa oletuksena");
  assert.match(html, /id="menuButton"/, "valikon avausnappi löytyy");
  for (const id of ["enterCar", "exitCar", "homeTarget", "digGround", "resetGround", "serviceStall", "clearSelection", "resetMaterials", "resetCamera", "menuClose"]) {
    assert.ok(html.includes(`id="${id}"`), `valikossa on ${id}`);
  }
  for (const action of ["disconnect", "supports", "liftUp", "liftDown", "scoop", "dig", "dump", "stone"]) {
    assert.ok(html.includes(`data-action="${action}"`), `valikossa on ${action}`);
  }
  assert.ok(html.includes("/ajoneuvo-hiekkalaatikko/"), "valikossa on linkki hiekkalaatikon ohjaamoon");
  assert.match(html, /#actionMenu button[^{]*\{[^}]*min-height:44px/, "valikon napit ovat vähintään 44 px");
  // Vanhat laatikkonappiryhmät ovat poissa.
  assert.ok(!html.includes('id="controls"'), "vanha #controls-palkki on poistettu");
  assert.ok(!html.includes("Taikuri ja auto"), "vanha 'Taikuri ja auto' -ryhmä on poistettu");
  assert.ok(!html.includes("8×8-monitoimiajoneuvo"), "vanha '8×8-monitoimiajoneuvo' -ryhmä on poistettu");
  assert.ok(!html.includes("Torin työmaa"), "vanha 'Torin työmaa' -ryhmä on poistettu");
  assert.ok(!html.includes("data-drive"), "vanhat data-drive-ajonapit ovat poissa");
  // Kojunvalinnan diag-ankkuri säilyy (targetInfo), jotta pointerDiag toimii.
  assert.ok(html.includes('id="targetInfo"'), "targetInfo säilyy diag-ankkurina");
  // JS: joystickit kytketty Kaivurin kaavalla.
  assert.match(source, /attachJoystick\("driveStick"/, "ajojoystick kytketään");
  assert.match(source, /driveControl\(-y,x,dt\)/, "ajojoystick ajaa 8×8:aa driveControlilla");
  assert.match(source, /attachJoystick\("workStick"/, "työjoystick kytketään");
  // Pystyakseli on käännetty hiekkalaatikkoon nähden (2026-12-31):
  // moveLoader(y*dt), jotta ylös nostaa puomin. Hiekkalaatikon
  // moveLoader(-y*dt) ajaa kauhan maan alle ylösvedolla (oikeakätinen
  // scene, positiivinen rotation.x kallistaa +z-puomia alas) — niin
  // kävi selaintarkistuksessa (kauha y -2,2 m).
  assert.match(source, /moveLoader\(y\*1\.0\*dt\)/, "työjoystick nostaa kuormainta ylösvedolla");
  assert.match(source, /extendLoader\(x\*1\.15\*dt\)/, "työjoystick liikuttaa teleskooppia");
  // Työtikun diag (2026-12-31): oikea joystick ei liikuttanut puomia
  // selaintarkistuksessa, vaikka kytkentä on hiekkalaatikon oma.
  // Diag näyttää tikun akselin, kuormaimen kulman/pidennyksen ja
  // toolSwitching-tilan, jotta syy näkyy selaimessa.
  assert.match(source, /id="workDiag"/, "työtikun diag-elementti on koodissa");
  assert.match(source, /loaderAngle\.toFixed\(2\)/, "diag näyttää kuormaimen kulman");
  assert.match(source, /toolSwitching/, "diag näyttää toolSwitching-tilan");
  // Nivelen todellinen kierto: tila integroitui selaimessa mutta kuva
  // ei seurannut, joten diag lukee myös rotation.x:n suoraan solmusta.
  assert.match(source, /front-telescopic-boom-pivot/, "diag lukee kuormaimen nivelen todellisen kierron");
  // Etukauhan maailmanpaikka: jos nivel kiertyy, kauhan on liikuttava.
  assert.match(source, /front-loader-bucket-tool/, "diag lukee etukauhan maailmanpaikan");
  assert.match(source, /setMenu\(/, "valikon avaus/sulku on koodissa");
  assert.ok(!source.includes("[data-drive]"), "vanha data-drive-käsittelijä on poistettu");
});
