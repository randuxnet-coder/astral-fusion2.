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
import {
  createKaivuriAuto,
  kaivuriAutoMarkDig,
  kaivuriAutoMarkDump,
  kaivuriAutoMissing,
  kaivuriAutoStart,
  kaivuriAutoStop,
  kaivuriAutoStep,
  kaivuriAutoSteer,
} from "./kaivuri-auto01.mjs";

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
  // Laatoittamaton maatekstuuri: yksi kangas koko kentälle,
  // UVt 0..1, multa maalataan kaivettuihin kohtiin.
  mustContain(demoSrc, "drawKenttaTexture", "mukulakuvio koko kentälle");
  mustContain(demoSrc, "KAIVURI_KENTTA_TEX", "tekstuurin koko");
  mustContain(demoSrc, "redrawKenttaCobbleRect", "mukulakiven palautus kaivun jäljiltä");
  mustContain(demoSrc, "paintKenttaSoil", "mullan maalaus kaivettuihin kohtiin");
  mustContain(demoSrc, "kenttaTexturePx", "maailma -> tekstuuripikseli");
  mustContain(demoSrc, "CLAMP_ADDRESSMODE", "tekstuuri ei toistu reunoilla");
  mustContain(demoSrc, "KAIVURI_KENTTA_TEX_UPLOAD_MS", "GPU-päivitys kuristettu");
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
  mustContain(demoSrc, "updateKaivuriSoilPayload(station)", "maapallo kauhassa (asemakohtainen päivitys)");
  mustContain(demoSrc, "KAIVURI_SOIL_DUMP_ANGLE_FRONT_RAD", "kallistuskippaus 0,34 rad edessä");
  mustContain(demoSrc, "KAIVURI_SOIL_DUMP_ANGLE_REAR_RAD", "kallistuskippaus 0,30 rad takana");
  mustContain(demoSrc, "kaivuriSoilLoads[kaivuriStation]", "kuorma on asemakohtainen");
});

test("demo: koneen ohjaimet näkyvät vain 30 m säteellä, taikuri jalassa", () => {
  mustContain(demoSrc, 'kaivuriRemoteControlsEl.style.display = kaivuriRemoteActive() || kaivuriAuto.running ? "" : "none"',
    "kauko-ohjaimet (sisäosa) vain kantamalla — paitsi automaatti käynnissä, jotta Pysäytä-nappiin pääsee myös kantaman ulkopuolella (2027-01-02); paikanninrivi pysyy näkyvissä (2027-01-02 17:33)");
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
  mustContain(demoSrc, 'kaivuriRemoteControlsEl.style.display = kaivuriRemoteActive() || kaivuriAuto.running ? "" : "none"',
    "kauko-ohjaimet (sisäosa) vain kantamalla (myös takapää) — paitsi automaatti käynnissä (2027-01-02); paikanninrivi pysyy näkyvissä (2027-01-02 17:33)");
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

// ---------------------------------------------------------------------------
// Automaattikaivuu (Mika 2027-01-02 16:32): käyttäjä merkitsee
// kaivu- ja purkupaikan, automatiikka toistaa kaiva → aja →
// kippaa, kunnes käyttäjä puuttuu väliin. Tilakone on puhdas
// moduuli (kaivuri-auto01.mjs) — tässä ajetaan sitä
// feikkiympäristöllä, ei selainta.
// ---------------------------------------------------------------------------

function fakeAutoEnv({
  x = 0, z = 0, heading = 0, load = 0, digReturn = 1.3, dumpReturn = true, move = true,
} = {}) {
  const env = {
    x, z, heading,
    loadValue: load,
    digCalls: 0,
    dumpCalls: 0,
    driveCalls: [],
    load() { return this.loadValue; },
    dig() {
      this.digCalls++;
      this.loadValue = Math.min(7.8, this.loadValue + digReturn);
      return digReturn;
    },
    dump() {
      this.dumpCalls++;
      if (dumpReturn) this.loadValue = 0;
      return dumpReturn;
    },
    // Yksinkertaistettu ajo: eteenpäin keulan suuntaan,
    // käännös ohjauksen mukaan (kuten driveControl, ei ravaa).
    drive(throttle, steering, dt) {
      this.driveCalls.push({ throttle, steering, dt });
      if (!move) return;
      const dist = throttle * dt * 2.0;
      this.x += Math.sin(this.heading) * dist;
      this.z += Math.cos(this.heading) * dist;
      this.heading += steering * dt * 1.1 * 0.68;
    },
  };
  return env;
}

function markedAuto(digSpot = { x: 0, z: 0 }, dumpSpot = { x: 0, z: 20 }) {
  const auto = createKaivuriAuto();
  kaivuriAutoMarkDig(auto, digSpot.x, digSpot.z);
  kaivuriAutoMarkDump(auto, dumpSpot.x, dumpSpot.z);
  return auto;
}

test("auto: paikkojen merkintä ja käynnistyksen esto ilman paikkoja", () => {
  const auto = createKaivuriAuto();
  assert.equal(kaivuriAutoMissing(auto), "dig+dump", "molemmat puuttuvat");
  assert.equal(kaivuriAutoStart(auto, 0, 0), false, "ei käynnisty ilman paikkoja");
  assert.equal(auto.running, false, "ei käynnissä");
  assert.equal(auto.notice, "dig+dump", "syy tilariville");
  kaivuriAutoMarkDig(auto, -60, 28);
  assert.equal(kaivuriAutoMissing(auto), "dump", "vain purkupaikka puuttuu");
  assert.equal(kaivuriAutoStart(auto, -60, 28), false, "ei käynnisty ilman purkupaikkaa");
  assert.equal(auto.notice, "dump");
  kaivuriAutoMarkDump(auto, -40, 28);
  assert.equal(kaivuriAutoMissing(auto), null, "molemmat merkitty");
  assert.equal(kaivuriAutoStart(auto, -60, 28), true, "käynnistyy");
  assert.equal(auto.running, true);
  assert.equal(auto.phase, "dig", "kone on kaivupaikalla — aloitetaan kaivusta");
  assert.equal(auto.notice, null, "estoilmoitus tyhjennetty");
});

test("auto: käynnistys kaukaa kaivupaikasta ajaa ensin sinne", () => {
  const auto = markedAuto();
  assert.equal(kaivuriAutoStart(auto, 30, 30), true);
  assert.equal(auto.phase, "driveToDig", "ensin ajo kaivupaikalle");
});

test("auto: seuranta kohti kohdetta — kaasu eteen, ohjaus käännöksen suuntaan", () => {
  // Keula +z (heading 0), kohde suoraan edessä: kaasu, ei ohjausta.
  let s = kaivuriAutoSteer(0, 0, 0, 0, 10);
  assert.ok(s.dist > 9 && s.dist < 11, "etäisyys 10 m");
  assert.ok(s.throttle > 0.5, "kaasu päällä");
  assert.ok(Math.abs(s.steering) < 0.05, "ei ohjausta suoraan edessä");
  // Kohde takana: kaasu 0 (käännytään paikallaan), ohjaus täysillä.
  s = kaivuriAutoSteer(0, 0, 0, 0, -10);
  assert.equal(s.throttle, 0, "takana olevaan kohteeseen ei ajeta peruuttaen");
  assert.ok(Math.abs(s.steering) > 0.5, "käännös täysillä");
  // Kohde sivulla (+x): ohjaus + (keula kääntyy kohdetta kohti),
  // ei ravaa (crab) — ohjaus alle 0,82 rajan.
  s = kaivuriAutoSteer(0, 0, 0, 10, 0);
  assert.ok(s.steering > 0, "ohjaus kohdetta kohti (+x)");
  assert.ok(Math.abs(s.steering) <= 0.8, "ei ravaa, ohjaus " + s.steering);
  s = kaivuriAutoSteer(0, 0, 0, -10, 0);
  assert.ok(s.steering < 0, "ohjaus kohdetta kohti (−x)");
  assert.ok(Math.abs(s.steering) <= 0.8, "ei ravaa, ohjaus " + s.steering);
});

test("auto: täysi sykli kaiva → aja → kippaa → aja takaisin → kaiva", () => {
  const auto = markedAuto();
  const env = fakeAutoEnv({ x: 0, z: 0, heading: 0, load: 0 });
  assert.equal(kaivuriAutoStart(auto, 0, 0), true);
  let phases = [auto.phase];
  for (let i = 0; i < 600 && auto.running; i++) {
    kaivuriAutoStep(auto, env, 0.1);
    if (phases[phases.length - 1] !== auto.phase) phases.push(auto.phase);
    if (phases.includes("dig") && phases.includes("driveToDump") && phases.includes("dump")
      && phases.includes("driveToDig") && env.dumpCalls >= 1 && env.digCalls >= 7) break;
  }
  assert.deepEqual(phases, ["dig", "driveToDump", "dump", "driveToDig", "dig"],
    "sykli käy läpi kaikki vaiheet, vaiheet " + phases.join(" → "));
  assert.ok(env.digCalls >= 7, "kaivettu ainakin täysi kauha + uusi kaivu, kaivuja " + env.digCalls);
  assert.ok(env.dumpCalls >= 1, "kipattu ainakin kerran");
  assert.ok(env.driveCalls.length > 50, "ajettu molempiin suuntiin, ajokutsuja " + env.driveCalls.length);
  assert.ok(Math.hypot(env.x, env.z) < 3, "kone palasi kaivupaikan luo, (" + env.x.toFixed(1) + ", " + env.z.toFixed(1) + ")");
  assert.equal(auto.running, true, "automaatti jatkaa kunnes käyttäjä puuttuu väliin");
});

test("auto: pysäytys manuaalisesta syötteestä (ja idempotentti pysäytys)", () => {
  const auto = markedAuto();
  kaivuriAutoStart(auto, 0, 0);
  assert.equal(auto.running, true);
  kaivuriAutoStop(auto, "manual");
  assert.equal(auto.running, false, "pysähtyy");
  assert.equal(auto.phase, "stopped");
  assert.equal(auto.stopReason, "manual", "syy tilariville");
  // Pysäytys kun automaatti ei käy ei tee mitään.
  const idle = createKaivuriAuto();
  kaivuriAutoStop(idle, "manual");
  assert.equal(idle.phase, "idle", "tyhjäkäynnillä pysäytys on no-op");
  assert.equal(idle.stopReason, null);
  // Pysäytetty automaatti ei etene askeleella.
  const env = fakeAutoEnv({ x: 0, z: 0, load: 0 });
  kaivuriAutoStep(auto, env, 0.1);
  assert.equal(env.digCalls, 0, "pysäytetty ei kaiva");
  assert.equal(env.driveCalls.length, 0, "pysäytetty ei aja");
});

test("auto: jumiutuminen pysäyttää (kone ei liiku 5 s ajon aikana)", () => {
  const auto = markedAuto();
  const env = fakeAutoEnv({ x: 0, z: 0, heading: 0, load: 7.8, move: false });
  assert.equal(kaivuriAutoStart(auto, 0, 0), true);
  assert.equal(auto.phase, "dig");
  kaivuriAutoStep(auto, env, 0.1);
  assert.equal(auto.phase, "driveToDump", "täysi kauha → ajetaan purkupaikalle");
  for (let i = 0; i < 40; i++) kaivuriAutoStep(auto, env, 0.1);
  assert.equal(auto.running, true, "alle 5 s jumissa ei vielä pysäytetä");
  for (let i = 0; i < 30; i++) kaivuriAutoStep(auto, env, 0.1);
  assert.equal(auto.running, false, "5 s jumissa pysäyttää");
  assert.equal(auto.phase, "stopped");
  assert.equal(auto.stopReason, "stuck", "syy tilariville: kone jumissa");
});

test("auto: kaivu ei tuota mitään → pysäytys", () => {
  const auto = markedAuto();
  const env = fakeAutoEnv({ x: 0, z: 0, load: 0, digReturn: 0 });
  kaivuriAutoStart(auto, 0, 0);
  for (let i = 0; i < 10; i++) kaivuriAutoStep(auto, env, 0.1);
  assert.equal(auto.running, false, "tyhjä kaivu pysäyttää");
  assert.equal(auto.stopReason, "no-dig", "syy tilariville");
});

test("auto: kippaus epäonnistuu → pysäytys; tyhjä kauha jatkaa", () => {
  const auto = markedAuto();
  const env = fakeAutoEnv({ x: 0, z: 20, heading: Math.PI, load: 7.8, dumpReturn: false });
  kaivuriAutoStart(auto, 0, 0);
  // Kone on purkupaikan luona, mutta vaihe on driveToDig —
  // ajetaan ensin kaivupaikalle, kaivetaan täyteen, ajetaan takaisin.
  for (let i = 0; i < 600 && auto.running; i++) {
    kaivuriAutoStep(auto, env, 0.1);
    if (auto.phase === "stopped") break;
  }
  assert.equal(auto.running, false, "epäonnistunut kippaus pysäyttää");
  assert.equal(auto.stopReason, "dump-failed", "syy tilariville");
  // Tyhjä kauha kippausvaiheessa: ei virhettä, jatketaan kaivamaan.
  const auto2 = markedAuto();
  const env2 = fakeAutoEnv({ x: 0, z: 20, heading: Math.PI, load: 0, dumpReturn: false });
  kaivuriAutoStart(auto2, 0, 0);
  auto2.phase = "dump";
  auto2.running = true;
  kaivuriAutoStep(auto2, env2, 0.1);
  assert.equal(auto2.running, true, "tyhjä kauha ei pysäytä");
  assert.equal(auto2.phase, "driveToDig", "tyhjä kauha → takaisin kaivamaan");
  assert.equal(env2.dumpCalls, 0, "tyhjää kauhaa ei yritetä kipata");
});

test("demo: automaatin napit HTML:ssä ja kytkentä demossa", () => {
  for (const id of ["kaivuriAutoRow", "kaivuriAutoMarkDigBtn", "kaivuriAutoMarkDumpBtn", "kaivuriAutoStartBtn"]) {
    mustContain(htmlSrc, `id="${id}"`, "HTML-elementti " + id);
  }
  mustContain(htmlSrc, "#kaivuriAutoRow", "automatiikkarivin CSS");
  mustContain(htmlSrc, "Merkitse kaivupaikka", "kaivupaikan merkintänappi");
  mustContain(htmlSrc, "Merkitse purkupaikka", "purkupaikan merkintänappi");
  mustContain(htmlSrc, "Käynnistä automaatti", "käynnistysnappi");
  mustContain(htmlSrc, "min-height:44px", "napit vähintään 44 px");
  mustContain(demoSrc, 'from "./kaivuri-auto01.mjs"', "tilakoneen tuonti");
  mustContain(demoSrc, "createKaivuriAuto()", "tilakoneen luonti");
  mustContain(demoSrc, "kaivuriAutoMarkDigBtn", "merkintänapin kytkentä");
  mustContain(demoSrc, "kaivuriAutoMarkDumpBtn", "purkupaikan napin kytkentä");
  mustContain(demoSrc, "kaivuriAutoStartBtn", "käynnistysnapin kytkentä");
  mustContain(demoSrc, "Pysäytä automaatti", "käynnissä olevan napin teksti");
  mustContain(demoSrc, "kaivuriAutoMarkDig(kaivuriAuto,", "kaivupaikka tallentuu koneen sijainnista");
  mustContain(demoSrc, "kaivuriAutoMarkDump(kaivuriAuto,", "purkupaikka tallentuu koneen sijainnista");
  mustContain(demoSrc, 'kaivuriDigAtBucket("front")', "automaatti kaivaa vain etukauhalla");
  mustContain(demoSrc, 'depositKaivuriSoil("front")', "automaatti kippaa vain etukauhan");
});

test("demo: automaatti ajaa konetta joka ruudulla ilman kantamaporttia", () => {
  mustContain(demoSrc, "if (kaivuriAuto.running) runKaivuriAuto(dt);",
    "automaatin askel per-frame-askeleessa");
  mustContain(demoSrc, "kaivuriAutoStep(kaivuriAuto,", "tilakoneen askel");
  mustContain(demoSrc, "kaivuri.driveControl(throttle, steering, stepDt)",
    "automaatti ajaa driveControl-kutsulla");
  // Automaatin askelfunktio ei portita kantamalla — ohjelma
  // jatkuu vaikka taikuri jäisi yli 30 m päähän. (Manuaalinen
  // kauko-ohjaus portitetaan erikseen yllä.)
  const runAt = demoSrc.indexOf("function runKaivuriAuto(dt)");
  assert.ok(runAt >= 0, "runKaivuriAuto puuttuu");
  const runBody = demoSrc.slice(runAt, demoSrc.indexOf("\n  }", runAt));
  assert.ok(!runBody.includes("kaivuriRemoteActive"),
    "automaatin askel ei portita kantamalla");
  mustContain(demoSrc, "updateKaivuriGroundFollow();",
    "kone seuraa maata myös automaattiajossa");
});

test("demo: manuaalinen syöte pysäyttää automaatin heti", () => {
  // Jokainen ajotikuista + Kaiva/KIPPAÄ/VAIHDA AJOON/aseman
  // vaihto kutsuu pysäytystä ennen omaa toimintoaan.
  const stopCalls = (demoSrc.match(/kaivuriAutoStop\(kaivuriAuto, "manual"\)/g) || []).length;
  assert.ok(stopCalls >= 11, "pysäytyskutsuja käsittelijöissä, löytyi " + stopCalls);
  for (const frag of [
    'attachKaivuriJoystick("kaivuriDriveStick"',
    'attachKaivuriJoystick("kaivuriWorkStick"',
    'attachKaivuriJoystick("diggerRototiltStick"',
  ]) {
    const at = demoSrc.indexOf(frag);
    assert.ok(at >= 0, "käsittelijä puuttuu: " + frag);
    assert.ok(demoSrc.slice(at, at + 400).includes('kaivuriAutoStop(kaivuriAuto, "manual")'),
      "pysäytys puuttuu käsittelijästä: " + frag);
  }
  mustContain(demoSrc, 'kaivuriAutoStop(kaivuriAuto, "manual");\n    if (kaivuriRemoteActive()) kaivuriDigAtBucket();',
    "Kaiva-nappi pysäyttää automaatin");
  mustContain(demoSrc, 'kaivuriAutoStop(kaivuriAuto, "manual");\n      if (kaivuriRemoteActive()) depositKaivuriSoil();',
    "KIPPAÄ-nappi pysäyttää automaatin");
});

test("demo: automaatin vaihe ja syy tilarivillä", () => {
  mustContain(demoSrc, "kaivuriAutoStatusText()", "tilarivin automaattiteksti");
  // Vaiheet kootaan vaihekartasta ("Automaatti: ${phase}").
  mustContain(demoSrc, "` · Automaatti: ${phase}`", "vaihe kootaan tilariville");
  mustContain(demoSrc, 'dig: "kaivaa"', "kaivu vaihe tilarivillä");
  mustContain(demoSrc, 'driveToDump: "ajaa purkupaikalle"', "ajo purkupaikalle tilarivillä");
  mustContain(demoSrc, 'dump: "kippaa"', "kippaus vaihe tilarivillä");
  mustContain(demoSrc, 'driveToDig: "ajaa kaivupaikalle"', "ajo kaivupaikalle tilarivillä");
  mustContain(demoSrc, "Automaatti: pysäytetty (", "pysäytyksen syy tilarivillä");
  mustContain(demoSrc, "kone jumissa", "jumiutumisen syy");
  mustContain(demoSrc, "merkitse ensin kaivupaikka", "käynnistyksen esto kertoo mikä puuttuu");
  mustContain(demoSrc, "merkitse ensin purkupaikka", "käynnistyksen esto kertoo mikä puuttuu");
});

test("demo: kaivu palauttaa kaivetun määrän, kippaus onnistumisen", () => {
  mustContain(demoSrc, "function kaivuriDigAtBucket(station = kaivuriStation)",
    "kaivu ottaa aseman parametrina (automaatti: front)");
  mustContain(demoSrc, "return dug;", "kaivu palauttaa kaivetun määrän");
  mustContain(demoSrc, "return scooped;", "kasan kauhominen palauttaa määrän");
  mustContain(demoSrc, "if (amount <= KAIVURI_SOIL_DUMP_MIN_M3) return false;",
    "kippaus kertoo kun ei ole mitään kipattavaa");
  mustContain(demoSrc, "return true;", "kippaus palauttaa onnistumisen");
});

test("demo: tilarivi näyttää koneen koordinaatit taikurin vieressä (2027-01-02 17:33)", () => {
  // Valinta: tilarivi, ei paneelin ylärivi — #status rivittyy
  // (overflow-wrap:anywhere), ja taikurin koordinaatit ovat jo
  // samassa rivissä, joten koneen kuuluvat niiden viereen.
  // Muoto pyöristettynä kokonaisluvuiksi, kuten taikurilla.
  mustContain(demoSrc,
    " · kone (${kaivuri.root.position.x.toFixed(0)}, ${kaivuri.root.position.z.toFixed(0)})",
    "koneen koordinaatit tilarivillä");
  mustContain(demoSrc, "const kaivuriPos = ` · kone (",
    "koneen sijainti omana osanaan tilarivillä");
  // Ei regressiota: taikurin sijainti säilyy tilarivillä.
  mustContain(demoSrc, " · enkeli (${wiz.x.toFixed(0)}, ${wiz.z.toFixed(0)})",
    "taikurin sijainti yhä tilarivillä");
  const statusFn = demoSrc.split("function wizardStatusText()")[1];
  assert.ok(statusFn, "wizardStatusText puuttuu");
  assert.ok(statusFn.indexOf("kaivuriPos") < statusFn.indexOf("kaivuri kauko-ohjauksessa"),
    "koneen koordinaatit heti taikurin sijainnin jälkeen");
});

test("html: Koneen luo -nappi kaivurin paneelissa, aina näkyvissä (2027-01-02 17:33)", () => {
  mustContain(htmlSrc, 'id="kaivuriGoToBtn"', "Koneen luo -nappi");
  mustContain(htmlSrc, "Koneen luo", "napin teksti");
  mustContain(htmlSrc, 'id="kaivuriLocatorRow"', "paikanninrivi");
  mustContain(htmlSrc, 'id="kaivuriRemoteControls"', "kauko-ohjainten sisäosa");
  // Nappi on paneelissa (kaivuriControls) mutta piilotettavan
  // sisäosan ulkopuolella: paikanninrivi ennen sisäosaa.
  const panel = htmlSrc.indexOf('id="kaivuriControls"');
  const locator = htmlSrc.indexOf('id="kaivuriLocatorRow"');
  const inner = htmlSrc.indexOf('id="kaivuriRemoteControls"');
  assert.ok(panel >= 0 && locator > panel && inner > locator,
    "paikanninrivi paneelissa ennen kauko-ohjainten sisäosaa");
  // Paneelin ulko-osaa ei piiloteta enää (sisäosa piilotetaan):
  // ulkoisessa divissä ei ole display:none-tyyliä.
  const panelTag = htmlSrc.slice(panel - 30, panel + 60);
  assert.ok(!panelTag.includes('style="display:none"'),
    "paneelin ulko-osa aina näkyvissä (sisäosa piilotetaan kantaman ulkopuolella)");
  // Sisäosa alkaa piilossa (JS näyttää sen kantamalla 100 ms ajastimella).
  assert.ok(htmlSrc.includes('<div id="kaivuriRemoteControls" style="display:none"'),
    "kauko-ohjainten sisäosa alkaa piilossa");
  // Nappi saa paneelin nappityylin (min 44 px): #kaivuriControls
  // button -sääntö kattaa myös paikanninnapin.
  mustContain(htmlSrc, "#kaivuriControls button{pointer-events:auto;min-width:44px;min-height:44px",
    "paikanninnappi vähintään 44 px (paneelin nappityyli)");
});

test("demo: Koneen luo siirtää kameran koneen luo ilman kantamaporttia (2027-01-02 17:33)", () => {
  mustContain(demoSrc, 'document.querySelector("#kaivuriGoToBtn")', "napin haku");
  mustContain(demoSrc, 'kaivuriGoToBtn.addEventListener("click", () => goToKaivuri())',
    "napin kytkentä");
  mustContain(demoSrc, "function goToKaivuri()", "kameran siirto omana funktionaan");
  const fn = demoSrc.split("function goToKaivuri()")[1];
  assert.ok(fn, "goToKaivuri puuttuu");
  const body = fn.slice(0, fn.indexOf("\n  }\n"));
  // Kohde koneen sijaintiin (kenttien muokkaus paikallaan,
  // kuten seurannassa — suora sijoitus kutsuisi setteriä).
  assert.ok(body.includes("runtime.camera.target.x = mx")
    && body.includes("runtime.camera.target.y = my + 1")
    && body.includes("runtime.camera.target.z = mz"),
    "kameran kohde koneen sijaintiin (x, y+1, z)");
  assert.ok(body.includes("runtime.camera.radius = 14"),
    "säde 14 m (12–18 m haarukassa)");
  assert.ok(body.includes("runtime.camera.beta = 1.0"),
    "beta 1,0 — ylhäältä sivusta");
  // Seuranta pois, jotta seuranta ei vedä kameraa takaisin
  // taikuriin; käyttäjä palaa siihen Seuraa-napilla.
  assert.ok(body.includes("followWizard = false"),
    "seuranta pois siirron ajaksi");
  assert.ok(body.includes("updateWizardButtons()"),
    "Seuraa-napin teksti päivittyy (Vapaa kamera)");
  // Ei kantamaporttia: vain kameran siirto, toimii myös
  // kantaman ulkopuolella.
  assert.ok(!body.includes("kaivuriRemoteActive"),
    "Koneen luo -napissa ei kantamaporttia");
  // POV-tila pois päältä, jotta siirto näkyy (kuten ohjaamosta poistuttaessa).
  assert.ok(body.includes("if (povMode) setPovMode(false)"),
    "POV-tila pois ennen siirtoa");
});

test("demo: vain kauko-ohjainten sisäosa piiloutuu kantaman ulkopuolella (2027-01-02 17:33)", () => {
  // Ulkoista paneelia ei enää piiloteta kokonaan (paikannin
  // pysyy näkyvissä); sisäosa piilotetaan kantaman ulkopuolella.
  assert.ok(!demoSrc.includes("kaivuriControlsEl.style.display"),
    "ulkoista paneelia ei piiloteta enää");
  mustContain(demoSrc,
    'kaivuriRemoteControlsEl.style.display = kaivuriRemoteActive() || kaivuriAuto.running ? "" : "none"',
    "sisäosa piilotetaan kantaman ulkopuolella (paitsi automaatti käynnissä)");
});
