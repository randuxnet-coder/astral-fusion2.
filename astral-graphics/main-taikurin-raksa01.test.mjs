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
  for (const id of ["enterCar", "exitCar", "couplingButton", "toolCycleButton", "homeTarget", "digGround", "resetGround", "serviceStall", "clearSelection", "resetMaterials", "resetCamera", "menuClose"]) {
    assert.ok(html.includes(`id="${id}"`), `valikossa on ${id}`);
  }
  for (const action of ["supports", "liftUp", "liftDown", "scoop", "dig", "dump", "stone"]) {
    assert.ok(html.includes(`data-action="${action}"`), `valikossa on ${action}`);
  }
  // Aseman valinta on valikossa (hiekkalaatikon data-station-malli);
  // kytkentä on oma nappinsa (#couplingButton), ei data-action.
  assert.ok(html.includes('data-station="rear"'), "valikossa on TAKAPÄÄ-asemanappi");
  assert.ok(html.includes('data-station="front"'), "valikossa on ETUPÄÄ-asemanappi");
  assert.ok(!html.includes('data-action="disconnect"'), "kytkentä ei ole enää data-action (sillä on oma käsittelijä)");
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
  // Ajodiag (2026-12-31): keskimmäinen joystick AJO-tilassa ei
  // liikuttanut konetta selaintarkistuksessa (63 s täysi veto),
  // vaikka kytkentä on hiekkalaatikon oma. Diag näyttää tikun
  // akselin, tilan (drive/rototilt), koneen juuren paikan ja
  // ajokohteen, jotta näkyy tuleeko veto perille ja liikkuuko juuri.
  assert.match(source, /id="driveDiag"/, "ajodiag-elementti on koodissa");
  assert.match(source, /centerMode/, "diag näyttää keskisauvan tilan");
  assert.match(source, /vehicle\.root\?\.position/, "diag lukee koneen juuren paikan");
  assert.match(source, /driveTarget/, "diag näyttää ajokohteen");
});

test("taikurin-raksa: takapään joystickit, tilapainikkeet ja liukukytkimet ovat hiekkalaatikon kaavalla", () => {
  // Mika 2026-12-31 14:56 EET: Kaivurin käyttö tarvitsee kaikki sen
  // ohjaimet; Raksaan oli portattu vasta etupään kaksi joystickia.
  // Takapää (5 joystickia + tilapainikkeet + liukukytkimet) portataan
  // hiekkalaatikon koodista sellaisenaan — akseleita ei käännetä,
  // suunta varmistetaan selaintarkistuksessa erikseen.
  const htmlPath = resolve(root, "experiments/astral-graphics-chase01/taikurin-raksa01.html");
  const html = readFileSync(htmlPath, "utf8");
  const source = readFileSync(raksaPath, "utf8");
  // Viisi takajoystickia + keskimmäinen (jaettu) + etupään kaksi.
  for (const id of ["scissorStick", "diggerLeftStick", "diggerRightStick", "diggerExtensionStick", "diggerRototiltStick"]) {
    assert.ok(html.includes(`id="${id}"`), `takapään joystick ${id} löytyy`);
  }
  assert.match(html, /id="rearControls"/, "takapään ohjainryhmä löytyy");
  assert.match(html, /id="frontControls"[^>]*hidden/, "etupään ohjainryhmä on piilossa oletuksena (oletusasema takapää)");
  assert.match(html, /KÄÄNTÖ \/ VARSI/, "kaivurin vasemman joystickin otsikko");
  assert.match(html, /PUOMI \/ KAUHA/, "kaivurin oikean joystickin otsikko");
  assert.match(html, /AJO \/ ROTOTILTTI/, "keskimmäisen joystickin otsikko");
  assert.match(html, /id="scissorModeButton"/, "saksilavan tilanappi löytyy");
  assert.match(html, /id="scissorModeLabel"/, "saksilavan tilan otsikko löytyy");
  assert.match(html, /id="centerModeButton"/, "keskijoystickin tilanappi löytyy");
  assert.match(html, /id="attachmentSlider" type="range"/, "työlaiteen liukukytkin löytyy");
  assert.match(html, /id="dozerHeightSlider" type="range"/, "puskulevyn liukukytkin löytyy");
  assert.match(html, /id="dozerHeightValue"/, "puskulevyn korkeuden näyttö löytyy");
  // JS: joystickit kytketty hiekkalaatikon kartoituksella (akselit
  // kääntämättä: -y kuten hiekkalaatikossa).
  assert.match(source, /attachJoystick\("scissorStick"/, "saksilavan joystick kytketään");
  assert.match(source, /rotatePlatform\(x\*1\.25\*dt\)/, "saksilava pyörii");
  assert.match(source, /vehicle\.lift\(-y\*1\.6\*dt\)/, "saksilava nousee hiekkalaatikon akselilla");
  assert.match(source, /extendPlatform\(x\*\.9\*dt\)/, "saksilavan kippi-tila leventää");
  assert.match(source, /tiltPlatform\(-y\*\.9\*dt\)/, "saksilavan kippi-tila kallistaa");
  assert.match(source, /attachJoystick\("diggerLeftStick"/, "kaivurin vasen joystick kytketään");
  assert.match(source, /rotateDigger\(x\*1\.5\*dt\)/, "kaivuri kääntyy");
  assert.match(source, /moveDiggerArm\(-y\*1\.25\*dt\)/, "kaivurin varsi liikkuu hiekkalaatikon akselilla");
  assert.match(source, /attachJoystick\("diggerRightStick"/, "kaivurin oikea joystick kytketään");
  assert.match(source, /moveDiggerBucket\(x\*1\.5\*dt\)/, "kaivurin kauha liikkuu");
  assert.match(source, /moveDiggerBoom\(-y\*1\.15\*dt\)/, "kaivurin puomi liikkuu hiekkalaatikon akselilla");
  assert.match(source, /attachJoystick\("diggerExtensionStick"/, "jatkejoystick kytketään");
  assert.match(source, /extendDiggerBoom\(x\*\.8\*dt\)/, "pääpuomin jatke liikkuu");
  assert.match(source, /extendDiggerArm\(-y\*\.8\*dt\)/, "toisen puomin jatke liikkuu");
  assert.match(source, /attachJoystick\("diggerRototiltStick"/, "keskimmäinen joystick kytketään");
  assert.match(source, /rotateCab\(x\*1\.9\*dt\)/, "keskijoystick kääntää etuhyttiä etupäässä");
  assert.match(source, /tiltLoaderBucket\(y\*1\.25\*dt\)/, "keskijoystick kallistaa etukauhaa etupäässä");
  assert.match(source, /rotateDiggerRototilt\(x\*1\.5\*dt\)/, "keskijoystick pyörittää rototilttiä");
  assert.match(source, /tiltDiggerRototilt\(y\*1\.2\*dt\)/, "keskijoystick kallistaa rototilttiä");
  assert.match(source, /setCenterMode\(/, "keskijoystickin tila vaihtuu ajoneuvomoduulin kautta");
  assert.match(source, /setDozerHeight\(/, "puskulevyn korkeus asetetaan ajoneuvomoduulin kautta");
  assert.match(source, /ALHAALLA/, "puskulevyn ala-asennon teksti");
  assert.match(source, /YLHÄÄLLÄ/, "puskulevyn yläasennon teksti");
  // Etupään workStickin käännetty akseli säilyy (Mikan päätös 2026-12-31):
  // takapään porttaus ei saa koskea siihen.
  assert.match(source, /moveLoader\(y\*1\.0\*dt\)/, "etupään työjoystickin käännetty akseli säilyy");
  // Aseman valinta: data-station-malli, vain yhden aseman ohjaimet näkyvät.
  assert.match(source, /selectStation\(/, "aseman valinta on koodissa");
  assert.match(source, /rearControls\.hidden=!rearSelected/, "takapään ohjaimet piilotetaan etupäässä");
  assert.match(source, /frontControls\.hidden=rearSelected/, "etupään ohjaimet piilotetaan takapäässä");
  assert.match(source, /selectStation\("rear"\)/, "oletusasema on takapää (hiekkalaatikon kaava)");
  // Työlaitekierto valikossa + kytkentä samalla toggleDisconnectilla.
  assert.match(source, /cycleWorkTool\(stationAtStart\)/, "työlaite vaihtuu ajoneuvomoduulin kautta");
  assert.match(source, /TYÖLAITE: "/, "työlaiteen nimi näytetään napissa");
  assert.match(source, /toggleDisconnect\(\)/, "kytkentä käyttää ajoneuvomoduulin toggleDisconnectia");
  assert.match(source, /ALLE 1 M/, "kytkentä kertoo kun moduulit ovat liian kaukana");
  // Vanhat laatikkonapit eivät palaa.
  assert.ok(!source.includes("data-action=\"disconnect\""), "kytkentä ei ole enää data-action-käsittelyssä");
});

test("taikurin-raksa: kivikasa ja soralavat ovat kartalla kaivuulaikun vieressä", () => {
  // Mika 2026-12-31 14:57 EET: porttaa myös kivikasa ja lavat.
  // Sijoitus mitattu karttadatasta: kasa (-14,0,25), lavat
  // (-7.15/-4.3/-1.45,0,25) — laikun (-5,15) eteläpuolella avoimella
  // maalla, lähin koju 7 m pohjoiseen, ratikkarata 14 m etelään.
  const source = readFileSync(raksaPath, "utf8");
  assert.match(source, /loose-gravel-stockpile/, "kivikasan juurisolmu on koodissa");
  assert.match(source, /gravelRoot\.position\.set\(-14,0,25\)/, "kivikasa on (-14,0,25)");
  assert.match(source, /gravelCount=440/, "kivikasassa on 440 kiveä");
  assert.match(source, /stackable-gravel-bin-/, "pinottavat soralavat ovat koodissa");
  assert.match(source, /root\.position\.set\(-7\.15\+i\*2\.85,0,25\)/, "lavat ovat rivissä (-7.15/-4.3/-1.45, 25)");
  assert.match(source, /gravel-bin-fork-skid-/, "lavoissa on haarukalle sopivat jalakset");
  assert.match(source, /findBinForStone/, "kiven varastointi lavaan tunnistaa lavan");
  assert.match(source, /releaseGravelStone/, "kiven vapautus (lavaan tai maahan) on koodissa");
  assert.match(source, /shouldReleaseToolLoad/, "kuorman vapautusehto (kallistus/koura) on koodissa");
  assert.match(source, /toolCaptureZone/, "kiven tarttuminen työkaluun on koodissa");
  assert.match(source, /resetGravelAndBins/, "kasan ja lavojen nollaus on koodissa");
});

test("taikurin-raksa: kaivulaikku on aito muokattava korkeuskenttä", async () => {
  // Mika 2026-12-31 14:58 EET: porttaa myös muokattava maa.
  // Visuaalinen madallus korvataan hiekkalaatikon mekanismilla:
  // updatable-korkeuskenttä, terrainHeightAt, alterTerrain,
  // flushTerrain (paikat + normaalit + vertex-värit), maakuormat,
  // kippaus. Hila 0,25 m (subdivisions 32) — 1 m hila olisi liian karkea.
  const source = readFileSync(raksaPath, "utf8");
  assert.match(source, /patchSize=8, patchSubdivisions=32/, "laikku on 8×8 m 0,25 m hilalla (33×33 kärkeä)");
  assert.match(source, /CreateGround\("torin-kaivettava-maapohja",\{width:patchSize,height:patchSize,subdivisions:patchSubdivisions,updatable:true\}/, "laikku on updatable-korkeuskenttä");
  assert.match(source, /terrainHeightAt\(/, "korkeuden näytteenotto on koodissa");
  assert.match(source, /alterTerrain\(/, "maaston muokkaus on koodissa");
  assert.match(source, /flushPatch\(/, "laikun päivitys (paikat + normaalit + värit) on koodissa");
  assert.match(source, /dugTerrainShade/, "kaivetun maan tummuminen on koodissa");
  assert.match(source, /patchColors/, "vertex-väripuskuri on koodissa");
  assert.match(source, /useVertexColors=true/, "vertex-värit ovat käytössä");
  assert.match(source, /soilLoads=\{front:0,rear:0\}/, "maakuormat ovat asemittain");
  assert.match(source, /soilCapacities=\{front:7\.8,rear:2\.8\}/, "maakuormien kapasiteetit ovat hiekkalaatikon");
  assert.match(source, /depositSoil\(/, "kippaus luo kasan tai täyttää lavan");
  assert.match(source, /updateSoilPayload\(/, "maapallo kauhassa on koodissa");
  assert.match(source, /\.055\)/, "kaivun purema on hiekkalaatikon .055");
  assert.match(source, /maxDepth:bucketDepth/, "kaivun syvyysraja on kauhan mukaan (.68/.88)");
  assert.match(source, /dumpSoilButton/, "KIPPAÄ MAA -nappi on koodissa");
  assert.match(source, /refreshDumpButton\(/, "kippausnapin tilan päivitys on koodissa");
  // TDZ-järjestys (kippaushaaran esikatselu kaatui tähän 2026-12-31):
  // napin const on ENNEN ensimmäistä selectStation("rear")-kutsua.
  const stripped = source.replace(/\/\*[\s\S]*?\*\//g, "");
  const buttonAt = stripped.indexOf("const dumpSoilButton");
  const selectAt = stripped.indexOf('selectStation("rear");');
  assert.ok(buttonAt !== -1 && selectAt !== -1 && buttonAt < selectAt,
    "kippausnappi on määritelty ennen ensimmäistä selectStation-kutsua (latausjärjestys)");
  // Tummuminen: puhdas funktio, testataan suoraan.
  const { dugTerrainShade } = await import("./sandboxTerrainShade.mjs");
  assert.equal(dugTerrainShade(0), 1, "koskematon pinta on valkoinen");
  assert.equal(dugTerrainShade(-0.45), 0.7, "puolen metrin kaivu tummenee 0.7:ään");
  assert.equal(dugTerrainShade(-0.9), 0.4, "syvin kaivu on 0.4");
  assert.equal(dugTerrainShade(0.5), 1, "nostettu maa ei tummene");
});

test("taikurin-raksa: kaivu täyttää valitun aseman kauhan, jotta KIPPAÄ MAA aktivoituu", () => {
  // Selaintarkistus 2026-12-31: "Kauha maa" näytti 0,7 m³ mutta
  // KIPPAÄ MAA pysyi pois käytöstä — kaksi eri kuormajärjestelmää.
  // Nappi lukee soilLoads-kuormaa, jota täytti vain kauhan fyysinen
  // leikkaus; digPatchStep madalsi laikun täyttämättä kuormaa.
  const source = readFileSync(raksaPath, "utf8");
  const step = source.slice(source.indexOf("function digPatchStep()"), source.indexOf("function resetPatchSurface()"));
  assert.match(step, /soilLoads\[selectedStation\]/, "kaivu täyttää valitun aseman kuorman");
  assert.match(step, /removedVolume\*8\.0/, "kaivu käyttää leikkauksen kaavaa (tilavuus × 8.0)");
  assert.match(step, /soilCapacities\[selectedStation\]/, "kuorma rajataan kapasiteettiin");
  assert.match(step, /updateSoilPayload\(selectedStation/, "maapallo kauhassa päivittyy kaivussa");
});

test("taikurin-raksa: laikun korkeuskenttä madaltuu ja korkeus näytteistyy (NullEngine)", async () => {
  // Sama kaava kuin sivulla: 8×8 m laikku, 0,25 m hila, alterTerrain
  // falloffilla ja bilineaarinen terrainHeightAt. Todistaa että
  // mekanismi toimii oikealla Babylon-geometrialla (ei vain lähteenä).
  await import("@babylonjs/core/Culling/ray.js");
  const { Babylon } = await import("./BabylonRuntime.mjs");
  const { NullEngine } = await import("@babylonjs/core/Engines/nullEngine.js");
  const { Scene } = await import("@babylonjs/core/scene.js");
  const { dugTerrainShade } = await import("./sandboxTerrainShade.mjs");
  const engine = new NullEngine();
  try {
    const scene = new Scene(engine);
    const size = 8, sub = 32, half = size / 2, baseY = .09;
    const ground = Babylon.MeshBuilder.CreateGround("patch", { width: size, height: size, subdivisions: sub, updatable: true }, scene);
    ground.position.set(-5, baseY, 15);
    const positions = ground.getVerticesData(Babylon.VertexBuffer.PositionKind);
    const grid = new Int32Array((sub + 1) * (sub + 1));
    for (let i = 0; i < positions.length; i += 3) {
      const ix = Math.max(0, Math.min(sub, Math.round((positions[i] + half) / size * sub)));
      const iz = Math.max(0, Math.min(sub, Math.round((positions[i + 2] + half) / size * sub)));
      grid[iz * (sub + 1) + ix] = i / 3;
    }
    const heightAt = (x, z) => {
      const gx = (x - (-5 - half)) / size * sub, gz = (z - (15 - half)) / size * sub;
      if (gx < 0 || gz < 0 || gx > sub || gz > sub) return 0;
      const x0 = Math.floor(gx), z0 = Math.floor(gz);
      const x1 = Math.min(sub, x0 + 1), z1 = Math.min(sub, z0 + 1);
      const tx = gx - x0, tz = gz - z0;
      const h = (ix, iz) => positions[grid[iz * (sub + 1) + ix] * 3 + 1] || 0;
      return baseY + (h(x0, z0) * (1 - tx) + h(x1, z0) * tx) * (1 - tz) + (h(x0, z1) * (1 - tx) + h(x1, z1) * tx) * tz;
    };
    const alter = (x, z, radiusX, delta, radiusZ = radiusX) => {
      let changed = false;
      const lx = x - (-5), lz = z - 15;
      for (let i = 0; i < positions.length; i += 3) {
        const dx = (positions[i] - lx) / radiusX, dz = (positions[i + 2] - lz) / radiusZ;
        const d = Math.hypot(dx, dz);
        if (d >= 1) continue;
        const next = Math.max(-3.5, Math.min(2.2, positions[i + 1] + delta * (1 - d) * (1 - d)));
        if (Math.abs(next - positions[i + 1]) > .00001) { positions[i + 1] = next; changed = true; }
      }
      return changed;
    };
    assert.equal(positions.length / 3, 33 * 33, "laikussa on 33×33 kärkeä (0,25 m hila)");
    assert.ok(Math.abs(heightAt(-5, 15) - baseY) < 1e-6, "koskematon laikku on pinnassa (.09)");
    assert.equal(heightAt(100, 100), 0, "laikun ulkopuolella korkeus on kartan maa (0)");
    assert.ok(alter(-5, 15, 2.8, -.18), "kaivu muuttaa kärkiä");
    const dug = heightAt(-5, 15);
    assert.ok(dug < 0 && dug > -0.1, `keskusta madaltui (nyt ${dug.toFixed(3)})`);
    assert.ok(heightAt(-5, 15 + 3.5) > dug, "kaivannon reuna on keskustaa korkeammalla (falloff)");
    assert.ok(dugTerrainShade(dug - baseY) < 1, "kaivettu kohta tummenee");
    ground.updateVerticesData(Babylon.VertexBuffer.PositionKind, positions);
    ground.refreshBoundingInfo();
    assert.ok(ground.getBoundingInfo().minimum.y < 0, "laikun rajatieto seuraa kaivua");
  } finally {
    engine.dispose();
  }
});

test("taikurin-raksa: liikkuva ratikka (Linja 2) ajaa silmukkaa eikä törmää työmaahan", async () => {
  const source = readFileSync(raksaPath, "utf8");
  // Porttaus pääkartasta: sama liikelogiikka + vaunumalli.
  assert.match(source, /createTramRun/, "ratikan ajo createTramRunilla");
  assert.match(source, /createVaunu/, "vaunut createVaunulla");
  assert.match(source, /raksa-tram-/, "vaunujen juuret ovat Raksan nimillä");
  assert.match(source, /stepTrams\(\)/, "ratikan askel ajetaan");
  assert.match(source, /setInterval\(\(\)=>\{stepTrams\(\)/, "ratikka + kello päivittyvät 100 ms välein");
  assert.match(source, /rotation\.y=-pose\.headingRad/, "vaunun keula osoittaa kulkusuuntaan");
  // Nouseminen EI kuulu tähän työhön (rajaus).
  assert.ok(!source.includes("Nouse ratikkaan"), "nousunappia ei ole portattu (rajaus)");
  // Toiminnallinen törmäystarkistus oikealla silmukkamoduulilla:
  // silmukka 705,2 m, 5 pysäkkiä; vapaa väli radasta nosturiin
  // (puomi ~30 m huomioitu), kasaan, lavoihin ja laikkuun.
  const { positionAt, LOOP_LENGTH, LOOP_STOPS } = await import("../games/senatintori-ratikka-silmukka01.mjs");
  assert.ok(Math.abs(LOOP_LENGTH - 705.2) < 1, `silmukka ${LOOP_LENGTH.toFixed(1)} m`);
  assert.equal(LOOP_STOPS.length, 5, "5 pysäkkiä");
  const obstacles = [
    ["nosturi (-30,-25) + puomi ~30 m", -30, -25, 30, 30],
    ["kivikasa (-14,25)", -14, 25, 2.85, 5],
    ["lavat (-4.3,25)", -4.3, 25, 4, 5],
    ["kaivulaikku (-5,15)", -5, 15, 4, 5],
  ];
  for (const [label, ox, oz, r, minFree] of obstacles) {
    let free = Infinity;
    for (let s = 0; s < LOOP_LENGTH; s += 0.5) {
      const p = positionAt(s);
      free = Math.min(free, Math.hypot(p.x - ox, p.z - oz) - r);
    }
    assert.ok(free > minFree, `${label}: vapaa väli radasta ${free.toFixed(1)} m (vaaditaan > ${minFree} m)`);
  }
});

test("taikurin-raksa: kellon viisarit seuraavat laitteen paikallista aikaa", async () => {
  const source = readFileSync(raksaPath, "utf8");
  // Porttaus pääkartasta: sama taulujen luku + viisarien rakennus.
  assert.match(source, /clockHandAngles/, "viisarien kulmat pääkartan kaavalla");
  assert.match(source, /clockFaceFrame/, "taulujen kehykset pääkartan kaavalla");
  assert.match(source, /SENATINTORI_CLOCK_HANDS/, "viisarien mitat pääkartasta");
  assert.match(source, /senatintori:cathedral:clock-face/, "taulut luetaan kirjastosta");
  assert.match(source, /applyClockHands\(\)/, "viisarit asetetaan");
  // Raksassa ei ole kohtauksen kelloa (ei dayNightia), joten
  // viisarit seuraavat laitteen paikallista aikaa — kiinteä
  // 12:00 jättäisi ne väärään aikaan.
  assert.match(source, /raksaClockHour/, "kellonaika lasketaan paikallisesta ajasta");
  assert.match(source, /new Date\(\)/, "aika luetaan laitteelta");
  assert.ok(!source.includes("createSenatintoriDayNight"), "dayNight-kelloa ei tuotu (ei päiväkiertoa Raksassa)");
  // Toiminnallinen tarkistus: klo 3:00 minuuttiviisari on ylhäällä
  // (0 rad) ja tuntiviisari osoittaa oikealle (PI/2).
  const { clockHandAngles } = await import("../games/senatintori-karttapohja-adapter01.mjs");
  const at3 = clockHandAngles(3);
  assert.ok(Math.abs(at3.minuteAngle - 0) < 1e-9, "klo 3:00 minuuttiviisari ylhäällä");
  assert.ok(Math.abs(at3.hourAngle - Math.PI / 2) < 1e-9, "klo 3:00 tuntiviisari oikealla");
  const at1230 = clockHandAngles(12.5);
  assert.ok(Math.abs(at1230.minuteAngle - Math.PI) < 1e-9, "klo 12:30 minuuttiviisari alhaalla");
});
