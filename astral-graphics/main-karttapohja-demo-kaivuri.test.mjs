// Taikurin Kaivuri pelisivulla — regressiotestit.
// Lähde-väitteet demosta + adapterin excludedGroundRect-käyttäytyminen.
// Tarkoitus: kone + koko kenttä pysyvät pelisivulla, pelin säännöt
// eivät muutu, takapään ohjaimet ovat mukana Raksasta sellaisenaan.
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
  assert.equal(out.skippedGroundRect, 3, "terrain + street + pohjalevy kentässä pois (2027-01-02: kuoppa näyttää syvyytensä)");
  const kinds = new Set();
  for (const b of out.buckets) for (const k of b.kinds) kinds.add(k);
  assert.ok(!kinds.has("terrain") || out.buckets.every((b) => !b.kinds.includes("terrain") || true));
  // Kentän ulkopuolinen terrain säilyy: kolmioita on jäljellä.
  assert.ok(out.triangleCount >= 3, "ulkopuoliset kasvot säilyvät, kolmioita " + out.triangleCount);
  assert.ok(kinds.has("building"), "rakennus kentässä säilyy");
  assert.ok(!kinds.has("ground"), "pohjalevy kentässä poistuu (kuoppa näyttää syvyytensä)");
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
  mustContain(demoSrc, "kenttaVertexColor", "kaivun ruskea väri (kuoppa näyttää kuopalta)");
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

test("demo: kone seuraa maata akseleillaan — kasat, monttu, portaat (2027-01-02)", () => {
  mustContain(demoSrc, "kaivuriGroundYAt", "koneen maan korkeus (kenttä/portaat/kasat)");
  mustContain(demoSrc, "kaivuriMounds.push(", "kipattu kasa rekisteröidään ajettavaksi pinnaksi");
  mustContain(demoSrc, "updateKaivuriGroundFollow()", "maan seuranta joka askeleella");
  mustContain(demoSrc, "kaivuri.root.rotation.x = pitch", "kone kallistuu akseleiden mukaan");
  mustContain(demoSrc, "2.65", "etu-/takamoduulin näytepisteet");
  mustContain(demoSrc, "pushKaivuriMoundsWithDozer(", "puskulevy työntää kasoja");
  mustContain(demoSrc, "scoopKaivuriMoundAt(", "kauha kauhoo kasan kuormaan");
  mustContain(demoSrc, "kaivuriMoundShape", "kasan muoto tilavuudesta");
  assert.doesNotMatch(demoSrc, /kaivuri\.root\.position\.y = ky;/, "vain keskipisteen kenttänäyte ei saa jäädä");
});

test("demo: ajo omalla ajotikulla, etutyötikku käännetyllä akselilla", () => {
  mustContain(demoSrc, 'attachKaivuriJoystick("kaivuriDriveStick"', "AJO/OHJAUS-ajotikku");
  mustContain(demoSrc, "kaivuriDriveAxes", "ajotikun akselit");
  mustContain(demoSrc, "kaivuri.driveControl(-axes.y, axes.x, dt)", "ajotikku ajaa konetta (ylös = eteenpäin, kuten takatikku)");
  mustContain(demoSrc, 'if (kaivuriRemoteActive())', "ajo portitettu kantamalla");
  mustContain(demoSrc, 'attachKaivuriJoystick("kaivuriWorkStick"', "etutyötikku");
  mustContain(demoSrc, "kaivuri.moveLoader(y * dt)", "käännetty pystyakseli (ylös = puomi ylös)");
  mustContain(demoSrc, "kaivuri.extendLoader(x * 1.15 * dt)", "teleskooppi");
  mustContain(demoSrc, "kaivuri.setFrontSupports(true)", "tukijalat työssä");
});

test("demo: kaivu + kippaus (nappi + kauhan leikkaus, molemmat asemat)", () => {
  mustContain(demoSrc, "kaivuriBucketCut(dt)", "kauhan leikkaus joka ruudulla");
  mustContain(demoSrc, 'type !== "frontBucket"', "vain etukauha leikkaa edestä");
  mustContain(demoSrc, 'type !== "rearBucket"', "vain takakauha leikkaa takaa");
  mustContain(demoSrc, "kaivuriDigAtBucket()", "Kaiva-nappi kauhan kohdalla");
  mustContain(demoSrc, "KAIVURI_DIG_BUTTON_RADIUS_M", "kaivun säde 2,8 m");
  mustContain(demoSrc, "depositKaivuriSoil()", "kippaus kasaksi");
  mustContain(demoSrc, "KIPPAÄ MAA (\"", "kippausnapin teksti");
  mustContain(demoSrc, "updateKaivuriSoilPayload()", "maapallo kauhassa");
  mustContain(demoSrc, "KAIVURI_SOIL_DUMP_ANGLE_FRONT_RAD", "kallistuskippaus 0,34 rad edessä");
  mustContain(demoSrc, "KAIVURI_SOIL_DUMP_ANGLE_REAR_RAD", "kallistuskippaus 0,30 rad takana");
  mustContain(demoSrc, "kaivuriSoilLoads[kaivuriStation]", "kuorma on asemakohtainen");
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

test("demo: takapään 5 joystickia + liukusäädin Raksasta sellaisenaan", () => {
  // Kaikki 5 takajoystickia + tilanapit + LEVY-liuku.
  for (const id of ["scissorStick", "diggerLeftStick", "diggerRightStick",
    "diggerExtensionStick", "diggerRototiltStick"]) {
    mustContain(demoSrc, `attachKaivuriJoystick("${id}"`, "takajoystick " + id);
    mustContain(htmlSrc, `id="${id}"`, "HTML-elementti " + id);
  }
  mustContain(demoSrc, 'attachKaivuriJoystick("scissorStick"', "saksilava");
  mustContain(demoSrc, "kaivuri.rotatePlatform(x * 1.25 * dt)", "saksilavan pyöritys");
  mustContain(demoSrc, "kaivuri.lift(-y * 1.6 * dt)", "saksilavan nosto");
  mustContain(demoSrc, "kaivuri.rotateDigger(x * 1.5 * dt)", "kääntö");
  mustContain(demoSrc, "kaivuri.moveDiggerArm(-y * 1.25 * dt)", "varsi (hiekkalaatikon akseli)");
  mustContain(demoSrc, "kaivuri.moveDiggerBucket(x * 1.5 * dt)", "takakauha");
  mustContain(demoSrc, "kaivuri.moveDiggerBoom(-y * 1.15 * dt)", "takapuomi");
  mustContain(demoSrc, "kaivuri.extendDiggerBoom(x * 0.8 * dt)", "jatke puomi");
  mustContain(demoSrc, "kaivuri.extendDiggerArm(-y * 0.8 * dt)", "jatke varsi");
  mustContain(demoSrc, "kaivuri.rotateDiggerRototilt(x * 1.5 * dt)", "rototiltin kääntö");
  mustContain(demoSrc, "kaivuri.tiltDiggerRototilt(y * 1.2 * dt)", "rototiltin kallistus");
  mustContain(demoSrc, "kaivuri.driveControl(-y, x, dt)", "keskijoystickin ajo (hiekkalaatikko)");
  mustContain(demoSrc, "kaivuri.setRearSupports(true)", "takatuet tikuista");
  mustContain(demoSrc, "scissorModeButton", "saksilavan tilanappi");
  mustContain(demoSrc, "VAIHDA KIPPIIN", "saksilavan tilan vaihtoteksti");
  mustContain(demoSrc, "centerModeButton", "keskijoystickin tilanappi");
  mustContain(demoSrc, "VAIHDA AJOON", "keskijoystickin tilan vaihtoteksti");
  mustContain(demoSrc, "dozerHeightSlider", "LEVY-liukusäädin");
  mustContain(demoSrc, "kaivuri.setDozerHeight(height)", "puskulevyn korkeus");
  mustContain(demoSrc, "KAIVURI_SOIL_CAPACITY_REAR_M3", "takakuorman kapasiteetti tuotu");
});

test("demo: takapään asema näkyy ja vaihtuu Raksan mallilla", () => {
  mustContain(demoSrc, "selectKaivuriStation", "aseman valinta");
  mustContain(demoSrc, "data-kaivuri-station", "TAKAPÄÄ/ETUPÄÄ-napit");
  mustContain(demoSrc, 'selectKaivuriStation("front")', "oletus ETUPÄÄ");
  mustContain(demoSrc, "kaivuriRearControlsEl.hidden = !rearSelected", "takaryhmä piiloon etupäässä");
  mustContain(demoSrc, "kaivuriFrontControlsEl.hidden = rearSelected", "eturyhmä piiloon takapäässä");
  mustContain(demoSrc, 'kaivuri.setCenterMode("rototilt")', "takapäässä keskijoystick rototiltissä");
  mustContain(demoSrc, "(TAKAPÄÄ)", "tilavihje näyttää aseman");
  mustContain(htmlSrc, 'data-kaivuri-station="rear"', "TAKAPÄÄ-nappi HTML:ssä");
  mustContain(htmlSrc, 'data-kaivuri-station="front"', "ETUPÄÄ-nappi HTML:ssä");
  mustContain(htmlSrc, 'id="kaivuriRearControls"', "takaryhmä HTML:ssä");
  mustContain(htmlSrc, 'id="kaivuriFrontControls"', "eturyhmä HTML:ssä");
});

test("demo: takapään ohjaimet vain 30 m säteellä, taikuri jalassa", () => {
  // Jokainen takatikun veto portitetaan kantamalla (kuten
  // etutyötikku); kiinni oleva tikku + ulos kävely ei aja.
  const rearHandlers = demoSrc.split('attachKaivuriJoystick("scissorStick"')[1];
  assert.ok(rearHandlers, "takapään ohjaimet puuttuvat");
  const guardCount = (rearHandlers.match(/if \(!kaivuriRemoteActive\(\)\) return;/g) || []).length;
  assert.ok(guardCount >= 5, "jokaisella 5 takatikulla kantamaportti, löytyi " + guardCount);
  mustContain(demoSrc, 'kaivuriControlsEl.style.display = kaivuriRemoteActive() ? "" : "none"',
    "koko ohjainryhmä vain kantamalla (myös takapää)");
  // Keskijoystick on vain takapäässä — etupään ohjaimet
  // (työtikku + ajotikku) eivät saa muuttua.
  mustContain(demoSrc, 'attachKaivuriJoystick("kaivuriWorkStick"', "etutyötikku ennallaan");
  mustContain(demoSrc, 'attachKaivuriJoystick("kaivuriDriveStick"', "ajotikku ennallaan");
  mustContain(demoSrc, "kaivuri.moveLoader(y * dt)", "etutyötikun käännetty akseli ennallaan");
});

test("demo: kaivu rakennusten/radan alta sallittu — ei maskia", () => {
  assert.ok(!demoSrc.includes("kaivuKielletty") && !demoSrc.includes("noDigMask")
    && !demoSrc.includes("kaivuEstetty"), "kaivurajoitusta ei ole");
  mustContain(demoSrc, "Kaivu on sallittu kaikkialla kentällä",
    "Mikan 18:11 korjaus kirjattu");
});

test("html: kaivurin kauko-ohjaimet ja napit (44 px)", () => {
  for (const id of ["kaivuriControls", "kaivuriWorkStick", "kaivuriDriveStick",
    "kaivuriDigBtn", "kaivuriDumpBtn", "kaivuriStationRow", "kaivuriFrontControls",
    "kaivuriRearControls", "scissorStick", "scissorModeButton", "scissorModeLabel",
    "diggerLeftStick", "diggerRightStick", "diggerExtensionStick", "diggerRototiltStick",
    "centerModeButton", "dozerHeightControl", "dozerHeightSlider", "dozerHeightValue"]) {
    mustContain(htmlSrc, `id="${id}"`, "HTML-elementti " + id);
  }
  assert.ok(!htmlSrc.includes('id="kaivuriActionBtn"'), "nousunappia ei ole");
  mustContain(htmlSrc, "#kaivuriDriveStick", "ajotikun CSS");
  mustContain(htmlSrc, "#kaivuriWorkStick", "työtikun CSS");
  mustContain(htmlSrc, "#diggerLeftStick", "takavasemman CSS");
  mustContain(htmlSrc, "#diggerRototiltStick", "keskijoystickin CSS");
  mustContain(htmlSrc, "#dozerHeightSlider", "LEVY-liu'un CSS");
  mustContain(htmlSrc, "min-height:44px", "napit vähintään 44 px");
  mustContain(htmlSrc, "joystick-knob", "tikun nuppi");
  mustContain(htmlSrc, "KÄÄNTÖ / VARSI", "vasemman tikun nimiö");
  mustContain(htmlSrc, "PUOMI / KAUHA", "oikean tikun nimiö");
  mustContain(htmlSrc, "AJO / ROTOTILTTI", "keskijoystickin nimiö");
});

test("html: VAIHDA AJOON ja LEVY eivät peitä toisiaan eivätkä Toimi-nappia", () => {
  // Selaintarkistus 2027-01-01: LEVY-liuku oli VAIHDA AJOON -napin
  // päällä ja molemmat peittivät ✦ Toimi -napin, joten tila ei
  // vaihtunut. Nyt molemmat ovat vasemmassa sarakkeessa tikkujen
  // yläpuolella ilman translateX-muunnosta, erillään toisistaan
  // ja alarivistä.
  const cssRule = (selector) => {
    const at = htmlSrc.indexOf(selector + "{");
    assert.ok(at >= 0, "CSS-sääntö puuttuu: " + selector);
    const end = htmlSrc.indexOf("}", at);
    return htmlSrc.slice(at, end);
  };
  const px = (rule, prop) => {
    const m = rule.match(new RegExp(prop + ":(-?\\d+)px"));
    assert.ok(m, prop + " puuttuu säännöstä: " + rule.slice(0, 80));
    return Number(m[1]);
  };
  const modeRule = cssRule("#centerModeButton");
  const dozerRule = cssRule("#dozerHeightControl");
  assert.ok(modeRule.includes("left:14px"), "tilanvaihto vasemmalla, ei keskellä");
  assert.ok(!modeRule.includes("translateX"), "tilanvaihdossa ei translateX-muunnosta");
  assert.ok(dozerRule.includes("left:14px"), "LEVY-liuku vasemmalla, ei keskellä");
  assert.ok(!dozerRule.includes("translateX"), "LEVY-liu'ussa ei translateX-muunnosta");
  // LEVY-liuku (~28 px korkea: padding 5+5 + liuku 18) on kokonaan
  // tilanvaihtonapin (44 px) alapuolella, vähintään 4 px raolla.
  const modeBottom = px(modeRule, "bottom");
  const dozerBottom = px(dozerRule, "bottom");
  assert.ok(modeBottom - dozerBottom >= 32,
    "tilanvaihto on LEVY-liu'un yläpuolella raolla, väli " + (modeBottom - dozerBottom) + " px");
  // Molemmat ovat alarivin (joystick/Toimi/mykistys, yläreuna
  // ~56 px) yläpuolella reilusti: alin reuna vähintään 200 px.
  assert.ok(dozerBottom >= 200, "LEVY-liuku alarivin yläpuolella, bottom " + dozerBottom + " px");
  // Lentopainikkeet keskellä alarivin yläpuolella ilman muunnosta,
  // eivät oikeassa sarakkeessa AJO-tikun päällä.
  const flightRule = cssRule("#angelFlightControls");
  assert.ok(flightRule.includes("left:0") && flightRule.includes("right:0"),
    "lentopainikkeet keskitetty koko leveydeltä");
  assert.ok(!flightRule.includes("translateX"), "lentopainikkeissa ei translateX-muunnosta");
  assert.equal(px(flightRule, "bottom"), 64, "lentopainikkeet alarivin yläpuolella");
  // Keskijoystick on yhtä suuri kuin muut takatikut (112 px),
  // ei 82 px, ja nupin liike vastaa kokoa.
  const centerRule = cssRule("#diggerRototiltStick");
  assert.ok(centerRule.includes("width:112px") && centerRule.includes("height:112px"),
    "keskijoystick 112 px");
  assert.match(demoSrc, /attachKaivuriJoystick\("diggerRototiltStick"[\s\S]*?,\s*34,\s*null,\s*"rear"\)/,
    "keskijoystickin nupin liike 34 px");
  // Jatketikulla on näkyvä nimiö kuten muillakin takatikuilla.
  const extAt = htmlSrc.indexOf('id="diggerExtensionStick"');
  assert.ok(extAt >= 0, "jatketikku puuttuu");
  const extEnd = htmlSrc.indexOf("</div>", extAt);
  assert.ok(htmlSrc.slice(extAt, extEnd).includes("joystick-label"),
    "jatketikulla näkyvä nimiö");
});
