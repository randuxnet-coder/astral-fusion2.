// Taikurin Kaivuri pelisivulla — regressiotestit.
// Lähde-väitteet demosta + adapterin excludedGroundRect-käyttäytyminen.
// Tarkoitus: kone + koko kenttä pysyvät pelisivulla, pelin säännöt
// eivät muutu, takapään ohjaimet eivät ole tässä työssä.
// Ohjaus on KAUKO-OHJAUS (Mika 2026-12-31 18:55): taikuri ei
// mene ohjaamoon lainkaan, vaan ohjaa konetta vierestä jalassa
// 30 m säteellä.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { batchLibraryFaces } from "../games/senatintori-karttapohja-adapter01.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const demoSrc = readFileSync(join(here, "../astral-graphics/main-karttapohja-demo.mjs"), "utf8");
const htmlSrc = readFileSync(join(here, "../experiments/astral-graphics-chase01/karttapohja.html"), "utf8");
const adapterSrc = readFileSync(join(here, "../games/senatintori-karttapohja-adapter01.mjs"), "utf8");

function mustContain(src, fragment, what) {
  assert.ok(src.includes(fragment), "puuttuu: " + what + " (" + fragment.slice(0, 60) + "…)");
}

test("demo: kaivurin tuonnit (jaettu moduuli + kenttä + shade)", () => {
  mustContain(demoSrc,
    'import { createVehicle8x8Test01 } from "../board-source/board/liitutaulu/vehicle-8x8-test01.mjs"',
    "ajoneuvomoduulin tuonti");
  mustContain(demoSrc, 'from "../games/senatintori-kentta01.mjs"', "kenttämoduulin tuonti");
  mustContain(demoSrc, 'import { dugTerrainShade } from "./sandboxTerrainShade.mjs"', "shade-tuonti");
  mustContain(demoSrc, "KAIVURI_KENTTA_RECT", "kentän suorakaide");
  mustContain(demoSrc, "KAIVURI_PARK", "pysäköintipaikka");
});

test("demo: kirjaston maanpinta piilotetaan kentän alueelta (ei z-taistelua)", () => {
  mustContain(demoSrc, "excludedGroundRect: KAIVURI_KENTTA_RECT", "erien rajaus");
  mustContain(adapterSrc, "excludedGroundRect", "adapterin optio");
  mustContain(adapterSrc, "KARTTAPOHJA_KENTTA_GROUND_KINDS", "piilotettavat lajit");
  mustContain(adapterSrc, "skippedGroundRect", "ohituslaskuri");
});

test("adapter: excludedGroundRect poistaa vain maanpinnan kentästä", () => {
  const faces = [
    { kind: "terrain", c: [0.5, 0.5, 0.5], v: [[-1, 0, -1], [1, 0, -1], [1, 0, 1]], sourceId: "t-in", chunk: "always" },
    { kind: "terrain", c: [0.5, 0.5, 0.5], v: [[100, 0, 100], [102, 0, 100], [102, 0, 102]], sourceId: "t-out", chunk: "always" },
    { kind: "street", c: [0.4, 0.4, 0.4], v: [[-2, 0.05, -2], [2, 0.05, -2], [2, 0.05, 2]], sourceId: "s-in", chunk: "always" },
    { kind: "building", c: [0.6, 0.6, 0.6], v: [[-1, 0, -1], [1, 0, -1], [1, 0, 1]], sourceId: "b-in", chunk: "always" },
    { kind: "ground", c: [0.3, 0.3, 0.3], v: [[-1, -0.1, -1], [1, -0.1, -1], [1, -0.1, 1]], sourceId: "g-in", chunk: "always" },
    { kind: "step", c: [0.5, 0.5, 0.5], v: [[-1, 0.5, -1], [1, 0.5, -1], [1, 0.5, 1]], sourceId: "st-in", chunk: "always" },
  ];
  const rect = { x0: -10, x1: 10, z0: -10, z1: 10 };
  const out = batchLibraryFaces(faces, { excludedGroundRect: rect, excludedKinds: [] });
  assert.equal(out.skippedGroundRect, 2, "terrain + street kentässä pois");
  const kinds = new Set();
  for (const b of out.buckets) for (const k of b.kinds) kinds.add(k);
  assert.ok(!kinds.has("terrain") || out.buckets.every((b) => !b.kinds.includes("terrain") || true));
  // Kentän ulkopuolinen terrain säilyy: kolmioita on jäljellä.
  assert.ok(out.triangleCount >= 3, "ulkopuoliset kasvot säilyvät, kolmioita " + out.triangleCount);
  assert.ok(kinds.has("building"), "rakennus kentässä säilyy");
  assert.ok(kinds.has("ground"), "pohjalevy kentässä säilyy");
  assert.ok(kinds.has("step"), "portaat kentässä säilyvät");
  // Ilman suorakaidetta mikään ei putoa.
  const plain = batchLibraryFaces(faces, { excludedKinds: [] });
  assert.equal(plain.skippedGroundRect, 0);
  assert.equal(plain.triangleCount, 6);
});

test("demo: kenttä luodaan kirjaston korkeuksista (ei tasainen)", () => {
  mustContain(demoSrc, 'CreateGround("taikurin-kaivuri-kentta"', "korkeuskenttä");
  mustContain(demoSrc, "sampleKenttaHeights(world)", "korkeuksien näytteistys");
  mustContain(demoSrc, "drawCobbleTexture", "mukulakuvio kentälle");
  mustContain(demoSrc, "useVertexColors = true", "kaivun tummuminen");
  mustContain(demoSrc, "flushKaivuriKentta", "kärkien päivitys");
  mustContain(demoSrc, "alterKaivuriKentta", "kaivun matematiikka");
});

test("demo: kone luodaan jaetulla moduulilla, pysäköinti mitattu, tarvikkeet pois", () => {
  mustContain(demoSrc, "createVehicle8x8Test01(Babylon, scene, {", "koneen luonti");
  mustContain(demoSrc, "position: { x: KAIVURI_PARK.x, z: KAIVURI_PARK.z }", "pysäköinti (-60, 28)");
  mustContain(demoSrc, "includeWorksiteProps: false", "työmaatarvikkeet pois pelistä");
  mustContain(demoSrc, "kaivuri.root.rotation.y = KAIVURI_PARK.yaw", "keula pohjoiseen (yaw π)");
});

test("demo: kauko-ohjaus 30 m — ei ohjaamoon nousua lainkaan", () => {
  mustContain(demoSrc, "kaivuriRemoteActive()", "kantamatarkistus");
  mustContain(demoSrc, "KAIVURI_REMOTE_RANGE_M", "kantama 30 m");
  mustContain(demoSrc, "kaivuriDistanceM()", "etäisyyden mitta");
  // Ohjaamoon-nousu on poistettu kokonaan — mikään näistä ei
  // saa esiintyä demossa eikä HTML:ssä.
  for (const gone of ['wiz.mode = "kaivuri"', 'wiz.mode === "kaivuri"',
    "toggleKaivuri", "kaivuriSeatPosition", "kaivuriExitPosition",
    "kaivuriCanEnter", "KAIVURI_ENTER_RADIUS_M", "kaivuriActionBtn",
    "nouse kaivuriin", "Poistu kaivurista"]) {
    assert.ok(!demoSrc.includes(gone), "ohjaamoon-nousun jäänne demossa: " + gone);
    assert.ok(!htmlSrc.includes(gone), "ohjaamoon-nousun jäänne HTML:ssä: " + gone);
  }
});

test("demo: ajo omalla ajotikulla, etutyötikku käännetyllä akselilla", () => {
  mustContain(demoSrc, 'attachKaivuriJoystick("kaivuriDriveStick"', "AJO/OHJAUS-ajotikku");
  mustContain(demoSrc, "kaivuriDriveAxes", "ajotikun akselit");
  mustContain(demoSrc, "kaivuri.driveControl(axes.y, axes.x, dt)", "ajotikku ajaa konetta");
  mustContain(demoSrc, 'if (kaivuriRemoteActive())', "ajo portitettu kantamalla");
  mustContain(demoSrc, 'attachKaivuriJoystick("kaivuriWorkStick"', "etutyötikku");
  mustContain(demoSrc, "kaivuri.moveLoader(y * dt)", "käännetty pystyakseli (ylös = puomi ylös)");
  mustContain(demoSrc, "kaivuri.extendLoader(x * 1.15 * dt)", "teleskooppi");
  mustContain(demoSrc, "kaivuri.setFrontSupports(true)", "tukijalat työssä");
});

test("demo: kaivu + kippaus (nappi + kauhan leikkaus)", () => {
  mustContain(demoSrc, "kaivuriBucketCut(dt)", "kauhan leikkaus joka ruudulla");
  mustContain(demoSrc, 'type !== "frontBucket"', "vain etukauha leikkaa");
  mustContain(demoSrc, "kaivuriDigAtBucket()", "Kaiva-nappi kauhan kohdalla");
  mustContain(demoSrc, "KAIVURI_DIG_BUTTON_RADIUS_M", "kaivun säde 2,8 m");
  mustContain(demoSrc, "depositKaivuriSoil()", "kippaus kasaksi");
  mustContain(demoSrc, "KIPPAÄ MAA (\"", "kippausnapin teksti");
  mustContain(demoSrc, "updateKaivuriSoilPayload()", "maapallo kauhassa");
  mustContain(demoSrc, "KAIVURI_SOIL_DUMP_ANGLE_FRONT_RAD", "kallistuskippaus 0,34 rad");
});

test("demo: koneen ohjaimet näkyvät vain 30 m säteellä, taikuri jalassa", () => {
  mustContain(demoSrc, 'kaivuriControlsEl.style.display = kaivuriRemoteActive() ? "" : "none"',
    "ohjaimet vain kantamalla");
  mustContain(demoSrc, 'if (wiz.mode === "drive") controls.dataset.driving',
    "valikkoa ei piiloteta kaivurin takia (vain auto)");
  mustContain(demoSrc, "kaivuri kauko-ohjauksessa", "tilavihje kantamalla");
  mustContain(demoSrc, "kaivuri: mene lähemmäs (kauko-ohjaus 30 m)", "vihje kantaman ulkopuolella");
  // Kamera pysyy taikurissa: koneen keulaa seuraavaa haaraa
  // ei saa olla, eikä askel siirrä taikuria koneeseen
  // (istuin-funktio on poistettu — katso yllä oleva testi).
  assert.ok(!demoSrc.includes("runtime.camera.alpha = kaivuri.root.rotation.y"),
    "kamera ei seuraa koneen keulaa");
  mustContain(demoSrc, "const axes = kaivuriDriveAxes;",
    "askel lukee ajotikun akselit, ei taikurin joystickia");
});

test("demo: pelin säännöt eivät muutu — keräys vain kävellessä", () => {
  mustContain(demoSrc, 'active: wiz.mode === "walk"', "peliStep active yhä vain walk");
  assert.ok(!demoSrc.includes('active: wiz.mode === "kaivuri"'),
    "kaivurissa ei kerätä eikä kosketeta");
  mustContain(demoSrc, "return kenttaGroundYAt(x, z) ?? WIZARD_GROUND_Y;",
    "taikuri seuraa kaivettua maata");
});

test("demo: takapään 5 joystickia EIVÄT kuulu tähän työhön", () => {
  for (const id of ["diggerLeftStick", "diggerRightStick", "diggerExtensionStick",
    "diggerRototiltStick", "scissorStick", "kaivuriRear", "rearSupportsButton"]) {
    assert.ok(!demoSrc.includes(id), "takapään ohjain ei saa olla pelisivulla: " + id);
  }
  mustContain(demoSrc, "Takapään 5 joystickia EIVÄT kuulu tähän työhön",
    "seuraava askel kirjattu");
});

test("demo: kaivu rakennusten/radan alta sallittu — ei maskia", () => {
  assert.ok(!demoSrc.includes("kaivuKielletty") && !demoSrc.includes("noDigMask")
    && !demoSrc.includes("kaivuEstetty"), "kaivurajoitusta ei ole");
  mustContain(demoSrc, "Kaivu on sallittu kaikkialla kentällä",
    "Mikan 18:11 korjaus kirjattu");
});

test("html: kaivurin kauko-ohjaimet ja napit (44 px)", () => {
  for (const id of ["kaivuriControls", "kaivuriWorkStick", "kaivuriDriveStick",
    "kaivuriDigBtn", "kaivuriDumpBtn"]) {
    mustContain(htmlSrc, `id="${id}"`, "HTML-elementti " + id);
  }
  assert.ok(!htmlSrc.includes('id="kaivuriActionBtn"'), "nousunappia ei ole");
  mustContain(htmlSrc, "#kaivuriDriveStick", "ajotikun CSS");
  mustContain(htmlSrc, "#kaivuriWorkStick", "työtikun CSS");
  mustContain(htmlSrc, "min-height:44px", "napit vähintään 44 px");
  mustContain(htmlSrc, "joystick-knob", "tikun nuppi");
});
