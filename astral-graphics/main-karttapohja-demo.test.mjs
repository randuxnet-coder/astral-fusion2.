import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import path from "node:path";
import { CRANE_CARRIER, carrierFloorY, carrierIsGrounded, carrierContainsPoint, carrierClampPoint, carrierVehicleFits, carrierVehicleWithinWidth, carrierWorldToLocal, carrierLocalToWorld } from "./CraneCarrier01.mjs";
import { createWizardRenderer } from "./taikuri-render01.mjs";
import { buildTaikuri30 } from "./taikuri-3-0-logic01.mjs";
import { cloneParts, idlePose, craneReturnStep, isCraneAligned } from "./taikuri-logic01.mjs";
import { createPeli, peliStep, resetPeli } from "../games/senatintori-peli01.mjs";
import { stepRoadsterState } from "./TaikuriRoadster01.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const demoPath = resolve(root, "astral-graphics/main-karttapohja-demo.mjs");
const bundlePath = resolve(root, "experiments/astral-graphics-chase01/dist/karttapohja-demo.mjs");

function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1");
}

// Poista mount-metodin runko (aaltosulkeet tasapainossa) lähteestä.
function withoutMountBody(source) {
  const start = source.indexOf("mount({ scene: mountScene, babylon }) {");
  assert.ok(start !== -1, "mount-metodia ei löytynyt demosta");
  // Rungon avaava sulje on vasta parametrilistan `})` jälkeen
  // (allekirjoituksen `{` on destrukturointia, ei rungon alku).
  const sigEnd = source.indexOf("})", start);
  let depth = 0;
  let i = source.indexOf("{", sigEnd);
  for (; i < source.length; i += 1) {
    if (source[i] === "{") depth += 1;
    if (source[i] === "}") {
      depth -= 1;
      if (depth === 0) return source.slice(0, start) + source.slice(i + 1);
    }
  }
  throw new Error("mount-metodin loppusuljetta ei löytynyt");
}

test("karttapohja-demo: Taikuri 3.0 kävely käyttää erillistä puhdasta ohjausmoduulia", () => {
  const source = stripComments(readFileSync(demoPath, "utf8"));
  assert.match(source, /from "\.\/WizardWalkControl01\.mjs"/);
  assert.match(source, /createWizardWalkControl\(\{ response: karttapohjaJoystickResponse \}\)/);
  assert.doesNotMatch(source, /const wizardKeys = new Set\(\)/, "erillistä näppäintilan peilikopiota ei luoda");
  assert.match(source, /wizardWalkControl\.keyDown\(e\.code\)/);
  assert.match(source, /wizardWalkControl\.keyUp\(e\.code\)/);
  assert.match(source, /wizardWalkControl\.pointerDown\(e\.pointerId\)/);
  assert.match(source, /wizardWalkControl\.pointerMove\(e\.pointerId, dx, dy\)/);
  assert.match(source, /wizardWalkControl\.pointerUp\(e\?\.pointerId\)/);
  assert.match(source, /wizardWalkControl\.reset\(\)/);
});

test("karttapohja-demo: 2D-kartta ja 3D-hahmo lukevat saman wiz-sijainnin", () => {
  const source = stripComments(readFileSync(demoPath, "utf8"));
  assert.match(source, /getWizard:.*hideWizardsForGhostTest.*wiz\.x.*wiz\.z/,
    "2D-kartan pelaajamerkki lukee wiz.x/z");
  assert.match(source, /wizardRenderer\.root\.position\s*=\s*new Babylon\.Vector3\(wiz\.x, y, wiz\.z\)/,
    "3D-hahmon juuri käyttää samaa wiz.x/z-sijaintia");
  assert.match(source, /rootAbsolutePosition:\s*wizardRootAbsolutePosition/,
    "diagnostiikka näyttää 3D-juuren maailmanpaikan");
  assert.match(source, /wizardRenderer\.root\.computeWorldMatrix\?\.\(true\)/,
    "diagnostiikka päivittää maailmanmatriisin ennen absoluuttisen sijainnin lukua");
});

test("karttapohja-demo: Taikuri 3.0 ja Viikatemies paljastavat syötteen, pelipaikan ja renderöidyn juuren erikseen", () => {
  const source = stripComments(readFileSync(demoPath, "utf8"));
  assert.match(source, /let lastWalkDiagnostics = null/);
  assert.match(source, /active: sampledWalk\.active/);
  assert.match(source, /move: \{ x: sampledWalk\.move\.x, z: sampledWalk\.move\.z \}/);
  assert.match(source, /lastWalkDiagnostics\.input = \{ x: input\.x, z: input\.z \}/);
  assert.match(source, /lastWalkDiagnostics\.after = \{ x: wiz\.x, z: wiz\.z, moving: !!wiz\.moving \}/);
  assert.match(source, /lastWalkDiagnostics\.rendered = \{ x: p\.x, y: p\.y, z: p\.z \}/);
  assert.match(source, /walkDiagnostics: lastWalkDiagnostics/);
  assert.match(source, /peliMarkers, peliProgress, savePeli, loadPeli/,
    "the progress helper used by carousel lighting and wizard diagnostics is imported");
  assert.match(source, /lastWalkDiagnostics\.collision = lastWalkResolution/,
    "angel diagnostics report whether the shared collision resolver blocked the proposed step");
  assert.match(source, /blocked: Math\.hypot\(resolved\.x - toX, resolved\.z - toZ\) > 1e-4/,
    "collision blocking is measured against the proposed world position");
  assert.match(source, /mapMarkerPosition: \{ x: Math\.round\(wiz\.x \* 100\) \/ 100, z: Math\.round\(wiz\.z \* 100\) \/ 100 \}/,
    "2D marker coordinates are exposed alongside the 3D root");
  assert.match(source, /rootEnabled: wizardRenderer\?\.root\?\.isEnabled\?\.\(\) \?\? null/,
    "the diagnostic reveals whether the active angel root is enabled");
  assert.match(source, /diagnosticError: String\(error\?\.stack \|\| error\)/,
    "diagnostic reader failures are visible instead of silently removing the panel");
});

test("karttapohja-demo: enkelin lentoonlähtö on asteittainen eikä aseta korkeutta suoraan 3,5 metriin", () => {
  const source = stripComments(readFileSync(demoPath, "utf8"));
  assert.match(source, /flightTakeoff = \{/);
  assert.match(source, /duration: 1\.8/);
  assert.match(source, /wiz\.flightTakeoff = null/);
});

test("karttapohja-demo: pieni `babylon` on käytössä vain mountin sisällä", () => {
  const source = stripComments(readFileSync(demoPath, "utf8"));
  const outsideMount = withoutMountBody(source);
  // Mountin ulkopuolella ainoa sallittu `babylon` on ominaisuusavain
  // createAstralGraphicsCore-kutsussa (`babylon: Babylon`).
  for (const match of outsideMount.matchAll(/\bbabylon\b/g)) {
    const rest = outsideMount.slice(match.index + match[0].length);
    assert.match(rest, /^\s*:/, "vapaa `babylon`-tunniste mountin ulkopuolella (kierros 4: 'babylon is not defined')");
  }
  // Mountin sisällä parametria käytetään yhä (poistotarkistus).
  assert.match(source, /mount\(\{ scene: mountScene, babylon \}\)/);
  assert.match(source, /new babylon\.Mesh\(/);
});

test("karttapohja-demo: ?hahmo=taikuri-3-0 valitsee uuden taikurin suoraan (etusivun kortti)", () => {
  const source = readFileSync(demoPath, "utf8");
  assert.match(source, /let character = requestedCharacter === "taikuri" \? "taikuri" : \(requestedCharacter === REAPER_ID \? REAPER_ID : TAIKURI30_ID\);/, "Taikuri 3.0 on oletus; Viikatemies ja vanha Taikuri valitaan erikseen");
});

test("karttapohja-demo: bucketMaterial käyttää tuotua Babylon-nimiavaruutta", () => {
  const source = stripComments(readFileSync(demoPath, "utf8"));
  const start = source.indexOf("function bucketMaterial(");
  assert.ok(start !== -1, "bucketMaterial-funktiota ei löytynyt");
  const body = source.slice(start, source.indexOf("const adapter = {", start));
  assert.match(body, /new Babylon\.StandardMaterial\(/);
  assert.match(body, /new Babylon\.Color3\(/);
  assert.doesNotMatch(body, /\bbabylon\./, "bucketMaterial viittaa pieneen `babylon`-tunnisteeseen, jota ei ole sen näkyvyysalueella");
  // Lasi (ohjaamon ikkunat, Mika 2026-12-18): specin alpha
  // sovelletaan materiaaliin — alpha < 1 piirtää meshin
  // läpinäkyvänä Babylonissa.
  assert.match(body, /if \(spec\.alpha < 1\) material\.alpha = spec\.alpha;/, "lasi saa läpinäkyvän materiaalin");
});

test("karttapohja-demo: vuorokauden valaistus on johdotettu (kierros 5)", () => {
  const source = stripComments(readFileSync(demoPath, "utf8"));
  // Päivä/yö-sovitus tuodaan, kello luodaan, hehkupisteet
  // kirjastosta ja yövalojen mesh rakennetaan niistä.
  assert.match(source, /from "\.\.\/games\/senatintori-day-night01\.mjs"/);
  assert.match(source, /createSenatintoriDayNight\(\{ hour: 12 \}\)/);
  assert.match(source, /senatintoriGlowPoints\(world\)/);
  assert.match(source, /buildGlowPointMeshData\(glowPoints\)/);
  assert.match(source, /new Babylon\.Mesh\("karttapohja-glow-points"/);
  // applyTimeOfDay soveltaa taivaan, valot ja emissiivit.
  assert.match(source, /function applyTimeOfDay\(\)/);
  assert.match(source, /scene\.clearColor = new Babylon\.Color4\(sr, sg, sb, 1\)/);
  assert.match(source, /hemi\.intensity = state\.hemiIntensity/);
  assert.match(source, /sun\.intensity = state\.sunIntensity/);
  assert.match(source, /glowMesh\.setEnabled\(state\.nightGlow > 0\.02\)/);
  // Apuikkuna ohjaa aikaa (onChange -> kello + sovellus),
  // ja kierto etenee 250 ms välein ilman takaisinkutsua.
  assert.match(source, /timeOfDay: \{/);
  assert.match(source, /dayNight\.setHour\(hour\)/);
  assert.match(source, /dayNight\.setAuto\(auto\)/);
  assert.match(source, /setInterval\(\(\) => \{/);
  assert.match(source, /mapWindow\?\.setTimeOfDay\(state\.hour, true\)/);
  // Diag paljastaa ajan selaintarkistukselle.
  assert.match(source, /nightGlow: dayNight\.state\(\)\.nightGlow/);
  assert.match(source, /glowPoints: glowPoints\.length/);
});

test("karttapohja-demo: nosturin kyltti on linkki observatorioon (korjauskierros 7, lisäys 2)", () => {
  const source = stripComments(readFileSync(demoPath, "utf8"));
  // Kohde on sama vakio kuin apuikkunassa (/observatorio/).
  assert.match(source, /KARTTAPOHJA_OBSERVATORY_URL/);
  assert.match(source, /from "\.\.\/games\/senatintori-karttapohja-map01\.mjs"/);
  // Laatta luetaan datasta (ei kovakoodattua paikkaa); sen
  // kohdalle tehdään oma näkymätön poimittava taso, koska
  // erät ovat ryhmiteltyjä eikä laattaa voi poimia erästä.
  assert.match(source, /world\.objects\(\)\.find\(\(o\) => o\.sourceId === "senatintori:square:crane:sign:plate"\)/);
  assert.match(source, /Babylon\.MeshBuilder\.CreatePlane\("karttapohja-crane-sign-link"/);
  assert.match(source, /craneSignMesh\.isPickable = true/);
  assert.match(source, /craneSignLink: true/);
  // Napautus erotetaan vedosta (liike + kesto); vain osuma
  // kylttiin navigoi, veto ei.
  assert.match(source, /canvas\.addEventListener\("pointerdown", onCraneSignPointerDown\)/);
  assert.match(source, /canvas\.addEventListener\("pointerup", onCraneSignPointerUp\)/);
  assert.match(source, /moved >= 8 \|\| Date\.now\(\) - down\.at >= 600/);
  assert.match(source, /pick\?\.hit && pick\.pickedMesh === craneSignMesh/);
  assert.match(source, /window\.location\.assign\(KARTTAPOHJA_OBSERVATORY_URL\)/);
  // Diag paljastaa linkin selaintarkistukselle; unmount siivoaa.
  assert.match(source, /craneSignLink: craneSignMesh \? \{/);
  assert.match(source, /craneSignMesh\?\.dispose\?\.\(\)/);
  assert.match(source, /canvas\.removeEventListener\?\.\("pointerdown", onCraneSignPointerDown\)/);
});

test("karttapohja-demo: rakennetussa bundlessa ei ole vapaita `babylon.`-viitteitä", () => {
  const build = spawnSync(process.execPath, ["astral-graphics/build-karttapohja-demo.mjs"], {
    cwd: root, encoding: "utf8",
  });
  assert.equal(build.status, 0, `karttapohja-bundle build epäonnistui: ${build.stderr || build.stdout}`);
  assert.ok(existsSync(bundlePath), "karttapohja-demo.mjs-bundle puuttuu buildin jälkeen");
  const bundle = readFileSync(bundlePath, "utf8");
  // Vapaa `babylon`-tunniste bundlessa kaataa käynnistyksen selaimessa
  // (kierros 4: "babylon is not defined"); Babylonin oma koodi ei
  // käytä näitä nimiä vapaana tunnisteena.
  for (const name of ["StandardMaterial", "Color3", "Mesh", "VertexData", "DynamicTexture"]) {
    assert.doesNotMatch(bundle, new RegExp(`\\bbabylon\\.${name}\\b`), `bundle sisältää vapaan viitteen babylon.${name}`);
  }
  assert.match(bundle, /StandardMaterial/, "bundle ei sisällä Babylonin StandardMaterial-koodia lainkaan");
});

test("karttapohja-demo: peilinkorjaus (korjauskierros 8) — oikeakätinen scene ennen grafiikkasceneä", () => {
  // Kirjasto on oikeakätinen (x itä, y ylös, z etelä), Babylon
  // oletuksena vasenkätinen: ilman tätä riviä koko 3D-näkymä on
  // peilikuva datasta (itä vasemmalla, BAR lukee RAB).
  // Asetus heti createScenen jälkeen, ennen kuin yhtään meshiä
  // luodaan (createSenaatintoriGraphicsScene).
  const source = readFileSync(demoPath, "utf8");
  const createAt = source.indexOf("core.createScene({");
  const fixAt = source.indexOf("scene.useRightHandedSystem = true;");
  const graphicsAt = source.indexOf("createSenaatintoriGraphicsScene(");
  assert.ok(createAt !== -1, "createScene-kutsu löytyy");
  assert.ok(fixAt !== -1, "useRightHandedSystem = true löytyy");
  assert.ok(graphicsAt !== -1, "createSenaatintoriGraphicsScene-kutsu löytyy");
  assert.ok(createAt < fixAt, "peilinkorjaus createScenen jälkeen");
  assert.ok(fixAt < graphicsAt, "peilinkorjaus ennen grafiikkasceneä");
  assert.equal(source.split("useRightHandedSystem").length - 1, 1, "vain yksi kätisyysasetus");
});

test("karttapohja-demo: 12-merkki (korjauskierros 8) joka taululla + LOD + siivous + diag", () => {
  // Paljaalla kiekolla viisarien lukema on silmämääräinen
  // arvio — 12-merkki jokaiseen neljään tauluun, sama
  // materiaali ja LOD-sääntö kuin viisareilla.
  const source = stripComments(readFileSync(demoPath, "utf8"));
  assert.match(source, /const clockTwelves = \[\];/, "12-merkkien taulukko on");
  assert.ok(source.includes("karttapohja-clock-${face.name}-twelve"), "12-merkki luodaan joka taululle");
  assert.match(source, /twelve\.metadata = \{ astral: \{ clockTwelve: face\.name \} \}/, "12-merkin metadata on");
  assert.match(source, /for \(const twelve of clockTwelves\) twelve\.setEnabled\(kirkkoLod === "full"\);/,
    "12-merkki piiloutuu reduced-tilassa kuten viisarit");
  assert.match(source, /for \(const twelve of clockTwelves\) twelve\.dispose\?\.\(\);/, "12-merkki siivotaan unmountissa");
  assert.match(source, /clockTwelveMarks: clockTwelves\.length,/, "diag paljastaa 12-merkkien määrän");
});

test("karttapohja-demo: jokainen käytetty Babylon-jäsen on nimiavaruudessa (TransformNode-regressio)", async () => {
  // Ratikkalinja V2/V3 kaatui esikatselussa käynnistykseen:
  // "ut.TransformNode is not a constructor" — demo käytti
  // Babylon.TransformNodea, jota BabylonRuntime.mjs:n kuratoitu
  // nimiavaruus ei vienyt. Tämä testi lukee demon lähteestä
  // kaikki Babylon.<Nimi>-viittaukset ja vaatii jokaisen
  // nimiavaruudesta, jotta sama virheluokka ei toistu.
  const { Babylon } = await import("./BabylonRuntime.mjs");
  const source = stripComments(readFileSync(demoPath, "utf8"));
  const used = new Set([...source.matchAll(/Babylon\.([A-Za-z][A-Za-z0-9]*)/g)].map((m) => m[1]));
  assert.ok(used.size > 0, "demo käyttää Babylon-nimiavaruutta");
  for (const name of [...used].sort()) {
    assert.ok(name in Babylon && Babylon[name] != null,
      `Babylon.${name} puuttuu BabylonRuntime-nimiavaruudesta (sivu kaatuu käynnistyksessä: "${name} is not a constructor")`);
  }
  assert.ok("TransformNode" in Babylon, "TransformNode (ratikoiden juuri) on nimiavaruudessa");
});

test("karttapohja-demo + taikuri-demo: ei CreatePolygonia (earcut-regressio)", () => {
  // Taikuri 3.0:n tähtikipinä rakennettiin MeshBuilder.CreatePolygonilla,
  // joka tarvitsee earcut-kirjaston — sitä ei ole paketissa, joten
  // KOKO sivu kaatui käynnistyksessä ("earcut is not defined") sekä
  // kartalla että esikatselussa, kolmessa selaimessa (2026-12-23).
  // Tähti rakennetaan nyt suoraan kolmioista (VertexData-viuhka).
  const taikuriDemoPath = resolve(root, "astral-graphics/main-taikuri-demo.mjs");
  for (const [name, path] of [["karttapohja", demoPath], ["taikuri", taikuriDemoPath]]) {
    const source = stripComments(readFileSync(path, "utf8"));
    assert.ok(!source.includes("CreatePolygon"),
      `${name}-demo ei käytä CreatePolygonia (earcut puuttuu paketista)`);
    assert.ok(!source.includes("earcut"),
      `${name}-demo ei viittaa earcutiin`);
  }
  const mapSource = stripComments(readFileSync(demoPath, "utf8"));
  assert.match(mapSource, /new Babylon\.VertexData\(\)/, "tähti rakennetaan VertexDatalla");
  assert.match(mapSource, /vd\.applyToMesh\(star\)/, "VertexData liitetään tähteen");
});

test("karttapohja-demo: diag tunnistaa meshin kohdasta (lounaiskulman laatikko)", () => {
  // Selaintarkistus näki lounaiskaarteen raiteella laatikon, jota
  // data ei selitä. Diagissa on oltava meshesNear + pickAt, jotta
  // mesh tunnistetaan nimen (erä/väri/lohkko tai ratikan osa)
  // perusteella eikä arvaamalla.
  const source = stripComments(readFileSync(demoPath, "utf8"));
  const diagStart = source.indexOf("window.AstralKarttapohjaDiag = () => {");
  assert.ok(diagStart !== -1, "diag-funktio on");
  const diag = source.slice(diagStart);
  assert.match(diag, /meshesNear\(x, z, radius = 15\) \{/, "meshesNear-apuri on diagissa");
  // Etäisyys mitataan rajauslaatikon reunaan (minimumWorld /
  // maximumWorld), ei keskipisteeseen: erä-meshit kattavat
  // kokonaisia lohkoja, joten keskipiste-suodatus palautti
  // tyhjän listan vaikka laatikko on ruudulla.
  assert.match(diag, /minimumWorld/, "meshesNear mittaa etäisyyden laatikon reunaan");
  assert.match(diag, /boxDist/, "meshesNear palauttaa laatikkoetäisyyden");
  assert.match(diag, /pickAt\(px, py\) \{/, "pickAt-apuri on diagissa");
  assert.match(diag, /scene\.pick\(px, py\)/, "pickAt käyttää scene.pickia");
  assert.match(diag, /name: mesh\.name/, "meshesNear paljastaa meshin nimen");
  assert.match(diag, /name: m\.name/, "pickAt paljastaa meshin nimen");
  // ?diag=wizard on ELÄVÄ (2026-12-18): aiemmin <pre> kirjoitettiin
  // kerran latauksessa, joten se näytti aina lähtötilaa (20,46, walk)
  // myös kyydissä — selaintarkistus luki sijainnit väärin.
  const full = readFileSync(demoPath, "utf8");
  assert.match(full, /setInterval\(\(\) => \{ pre\.textContent = JSON\.stringify\(readDiag\(\), null, 2\); \}, 500\);/, "diag päivittyy 500 ms välein");
  assert.match(full, /if \(fn === "wizard" \|\| fn === "trams" \|\| fn === "all"\) \{/, "vain tilat päivittyvät, kertakyselyt eivät");
});

test("karttapohja-demo: taikuri — ensimmäinen pelattava hahmo kartalla (2026-12-18)", () => {
  const source = stripComments(readFileSync(demoPath, "utf8"));
  // Jaettu renderöijä + puhdas logiikka (sama malli kuin esikatselussa).
  assert.match(source, /from "\.\/taikuri-render01\.mjs"/, "demo tuo jaetun taikurirenderöijän");
  assert.match(source, /from "\.\/taikuri-logic01\.mjs"/, "demo tuo taikurin logiikan");
  assert.match(source, /createWizardRenderer\(Babylon, scene, wizardModel, wizardMaterial\)/, "taikuri rakennetaan jaetulla renderöijällä");
  assert.match(source, /function stepWizard\(\)/, "taikurin askel on");
  assert.match(source, /try \{ stepWizard\(\); wizardStepError = null; \} catch \(e\) \{/, "askel ajetaan onFramessa ja virhe talletetaan");
  // Kävely + istuminen: moveWizard kävellessä, sitPose kyydissä.
  assert.match(source, /wiz = moveWizard\(wiz, input, dt\)/, "kävely moveWizardilla");
  assert.match(source, /sitPose\(live\)/, "istuma-asento ratikassa");
  // Nousu/poistuminen: pysähtynyt ratikka + oven läheisyys + istuin.
  assert.match(source, /function boardableTram\(\)/, "nousukelpoisuuden tarkistus on");
  assert.match(source, /tram\.run\.phase !== "dwell"/, "vain pysähtyneeseen ratikkaan");
  assert.match(source, /BOARD_DISTANCE_M/, "oven läheisyysraja on");
  assert.match(source, /function boardTram\(spot\)/, "nousu on");
  assert.match(source, /function alightTram\(\)/, "poistuminen on");
  assert.match(source, /nearestSeat\(spot\.tram, spot\.doorX, spot\.side\)/, "istuin valitaan oven läheltä");
  assert.match(source, /tramLocalToWorld\(pose, \[wiz\.seat\.x, TRAM_FLOOR_Y, wiz\.seat\.z\]\)/, "kyydissä paikka ratikan kehyksestä");
  assert.match(source, /tramWorldYaw\(pose\.headingRad\)/, "kyydissä suunta ratikan keulaan");
  // Seurantakamera: oletuksena päällä, alaraja 1 m (oletus 60 m estäisi).
  assert.match(source, /runtime\.camera\.lowerRadiusLimit = 1;/, "seurantakamera pääsee lähelle");
  assert.match(source, /let followWizard = !hideWizardsForGhostTest && !freeCameraTest;/, "haamukokeessa kamera ei seuraa piilotettua taikuria");
  // Ratikan ikkunat läpinäkyvät (Mika 2026-12-19): lasiosat
  // saavat alpha 0,3 -materiaalin (kuten ohjaamon lasi), ja
  // ovilehden kaikki 3 osaa (ala + lasi + ylä) kerätään
  // door-tiedon perusteella, jotta lasi liukuu lehden mukana.
  assert.match(source, /if \(key === "window"\) \{\s*mat\.alpha = 0\.3;/, "ratikan ikkuna on läpinäkyvä lasi");
  assert.match(source, /if \(part\.door\) \{/, "ovilehdet kerätään door-tiedolla, ei kindillä");
  // HTML: mallitiedostot + taikurin ohjaimet.
  const html = readFileSync(resolve(root, "experiments/astral-graphics-chase01/karttapohja.html"), "utf8");
  for (const f of ["attachment-d08a.js", "d16zb-magician-model.js", "d16v-magician.js", "d16w-finger-joints.js", "city-d06.js"]) {
    assert.ok(html.includes(f), `HTML lataa ${f}`);
  }
  for (const id of ["wizardBoardBtn", "wizardAlightBtn", "wizardWaveBtn", "wizardStopBtn", "wizardFollowBtn", "stick", "knob"]) {
    assert.ok(html.includes(`id="${id}"`), `HTML:ssä on #${id}`);
  }
  // Julkaisu kopioi mallitiedostot.
  const publish = readFileSync(resolve(root, "astral-graphics/publish-karttapohja-demo.mjs"), "utf8");
  assert.match(publish, /board-source", "board", "liitutaulu"/, "julkaisu kopioi mallitiedostot");
  assert.match(publish, /attachment-d08a\.js/, "julkaisu kopioi magician-mallin");
  // Diag paljastaa taikurin selaintarkistukselle.
  assert.match(source, /wizard: wizardRenderer \? \{/, "diag paljastaa taikurin");
  assert.match(source, /boardable: boardableTram\(\)\?\.tram\.tramId/, "diag paljastaa nousumahdollisuuden");
  // Unmount siivoaa taikurin.
  assert.ok(source.includes("wizardRenderer?.root.dispose?.()"), "taikuri siivotaan unmountissa");
  assert.match(source, /window\.removeEventListener\("keydown", onWizardKeyDown\)/, "näppäinkuuntelija poistetaan");
  // Virtuaalijoystick (2026-12-18): veto toimii myös kaappauksen
  // ulkopuolella — ikkunan kuuntelijat jatkavat päivitystä, vaikka
  // sormi liukuu tikun päältä; kaappaus ei saa kaataa käsittelijää.
  assert.match(source, /window\.addEventListener\("pointermove", onWizardJoyMove\)/, "joystickin veto jatkuu ikkunassa");
  assert.match(source, /window\.addEventListener\("pointerup", onWizardJoyEnd\)/, "joystickin veto päättyy ikkunassa");
  assert.match(source, /try \{ stick\?\.setPointerCapture\(e\.pointerId\); \} catch/, "kaappaus ei kaada joystickia");
  assert.match(source, /window\.removeEventListener\("pointermove", onWizardJoyMove\)/, "joystickin kuuntelija poistetaan");
  // Kävelyanimaatio (2026-12-18, Mika): vaihe matkan mukaan (jalat
  // eivät liuku), amplitudi nopeuden mukaan (joystickin veto: pieni
  // veto = pieni askel, täysi veto = täysi askel), pomppu vaiheen mukaan.
  assert.match(source, /walkPose\(live, wiz\.walkPhase \|\| 0, wiz\.walkAmp \|\| 0\)/, "kävelyanimaatio ajetaan");
  assert.match(source, /wiz\.walkPhase = \(wiz\.walkPhase \|\| 0\) \+ walked \/ 0\.6 \* Math\.PI;/, "vaihe etenee matkan mukaan");
  assert.match(source, /const targetAmp = wiz\.moving \? Math\.min\(1, Math\.hypot\(input\.x, input\.z\)\) : 0;/, "amplitudi on nopeuden suhde");
  assert.match(source, /Math\.abs\(Math\.sin\(wiz\.walkPhase \|\| 0\)\) \* 0\.04 \* \(wiz\.walkAmp \|\| 0\)/, "pomppu seuraa vaihetta");
  // Selaintarkistus 2026-12-18: nousun kamera käytävälle päin (ei seinän
  // läpi) + kohde napsaistaan hypyn jälkeen suoraan taikurin luo.
  assert.match(source, /function aimRideCamera\(tram\)/, "nousun kamera on oma apuri");
  assert.match(source, /aimRideCamera\(spot\.tram\)/, "nousu tähtää kameran käytävälle");
  assert.match(source, /runtime\.camera\.alpha = Math\.atan2\(dir\[2\] \/ dl, dir\[0\] \/ dl\)/, "nousun kamera osoittaa käytävälle");
  assert.match(source, /runtime\.camera\.beta = Math\.acos\(dir\[1\] \/ dl\)/, "nousun kamera hieman yläviistosta");
  assert.ok(source.includes("wizardSnapTarget = true"), "hyppy napsauttaa kameran kohteen");
  assert.match(source, /const followBlend = 1 - Math\.pow\(0\.85, dt \* 60\);/, "seurantakameran pehmennys skaalautuu ruudunpäivitysnopeuden mukaan");
  assert.match(source, /const next = wizardSnapTarget \? desired : Babylon\.Vector3\.Lerp\(runtime\.camera\.target, desired, followBlend\);/, "napsautus ohittaa aikaperusteisen liun");
  // Kamera kääntyy ratikan mukana: kiinteä alpha jäi seinän puolelle,
  // kun ratikka kääntyi kaarteessa — istuva taikuri katosi näkyvistä.
  assert.match(source, /let wizardLastHeading = null;/, "ratikan suunta talletetaan");
  assert.match(source, /runtime\.camera\.alpha \+= dh;/, "kamera seuraa ratikan käännöstä");
  assert.match(source, /if \(wiz\.mode === "ride"\) \{\s*const tram = trams\.find\(\(t\) => t\.key === wiz\.tramKey\);\s*if \(tram\) aimRideCamera\(tram\);/, "seuranta takaisin päälle tähtää käytävälle");
  // "Pysäkille" toimii myös kyydissä: ensin pois kyydistä, sitten
  // lähimmälle pysäkille — muuten se ei tehnyt mitään kyydissä.
  assert.ok(!source.includes('if (wiz.mode === "ride") return;'), "Pysäkille ei palaa tyhjää kyydissä");
  // Tilarivi joka ruudulla: "nouse ratikkaan!" -vihje ei saa jäädä
  // roikkumaan ratikan lähdettyä.
  assert.ok(source.includes("lastVisibleCount"), "näkyvien erien määrä talletetaan");
  assert.match(source, /status\.textContent = `\$\{backendDetails\}.*lastVisibleCount.*wizardStatusText\(\)\}`/s, "tilarivi päivittyy joka ruudulla");
  // Diag: taikuri + tuntemattomalle funktiolle ohje, ei "null".
  // (2026-12-18: readDiag palauttaa diag.wizardin; <pre> päivittyy
  // 500 ms välein, joten tila on elävä eikä lataushetken tilannekuva.)
  assert.match(source, /else if \(fn === "wizard"\) \{\s*return diag\.wizard;/, "diag=wizard toimii");
  // Nousukameran vianmääritys (2026-12-18): stepWizardin catch
  // nielaisi virheet hiljaa, joten kyydissä juuren mahdollinen
  // jumiutuminen nousupisteeseen ei näkynyt missään. Nyt virhe
  // talletetaan ja näytetään diagissa, samoin juuren MAAILMAN
  // paikka (kyydissä penkki, kävellessä wiz.x/z).
  assert.ok(!source.includes("try { stepWizard(); } catch { /* taikuri ei vielä valmis */ }"), "askeleen virhettä ei niellä hiljaa");
  assert.match(source, /let wizardStepError = null;/, "askeleen virhe talletetaan");
  assert.match(source, /stepError: wizardStepError,/, "diag näyttää askeleen virheen");
  assert.match(source, /root: \(\(\) => \{ const p = wizardRenderer\.root\.position;/, "diag näyttää juuren maailmanpaikan");
  // Kameran tila diagissa (2026-12-18): puhdas ajotarkistus näytti,
  // että kamera jää yleisnäkymään vaikka juuri liikkuu ratikan
  // mukana — seuraava tarkistus lukee säteen, kohteen ja alphan
  // suoraan diagista, niin syy selviää ilman arvaamista.
  assert.match(source, /camera: freeCameraTest \? \{[\s\S]*?\} : \{\s*position: \[Math\.round\(runtime\.camera\.position\.x/, "diag näyttää vapaan ja normaalin kameran tilan");
  assert.match(source, /alpha: Math\.round\(runtime\.camera\.alpha \* 100\) \/ 100,/, "diag näyttää kameran kulman");
  assert.match(source, /radius: Math\.round\(runtime\.camera\.radius/, "diag näyttää kameran säteen");
  assert.match(source, /lowerRadiusLimit: runtime\.camera\.lowerRadiusLimit,/, "diag näyttää säteen alarajan");
  // Seurantakameran juurisyy (2026-12-18): suora
  // `camera.target = ...` kutsuu Babylonin setTargetia, joka ilman
  // cloneAlphaBetaRadiusia kutsuu rebuildAnglesAndRadiusia ja laskee
  // säteen/kulmat VANHASTA kameran paikasta — kamera jäi
  // yleisnäkymään vaikka juuri liikkui ratikan mukana. Kohde on
  // muokattava paikallaan (kentät .x/.y/.z), jolloin setteri ei
  // laukea ja kulmat/säde säilyvät.
  assert.ok(!source.includes("runtime.camera.target = desired;"), "seurantakamera ei aseta kohdetta sijoituksena");
  assert.ok(!source.includes("runtime.camera.target = Babylon.Vector3.Lerp"), "seurantakamera ei aseta lerpattua kohdetta sijoituksena");
  assert.match(source, /runtime\.camera\.target\.x = next\.x;/, "seurantakamera muokkaa kohdetta paikallaan");
  // Taikurin silmistä (POV, 2026-12-18, Mika): sama ArcRotate-
  // kamera silmien kohdalle katsomaan taikurin suuntaan — säde =
  // kohteen etäisyys ja kohde silmien edessä, joten kamera on
  // silmien paikalla; veto kääntää katsetta, taikurin meshit
  // piiloon (pää/hattu peittäisivät näkymän).
  assert.match(source, /const WIZARD_EYE_HEIGHT = 1\.55;/, "silmien korkeus on");
  assert.match(source, /let povMode = false;/, "POV-tila on oletuksena pois");
  assert.match(source, /function setPovMode\(on\)/, "POV kytketään omalla apurilla");
  assert.match(source, /function updatePovCamera\(\)/, "POV-kamera päivitetään joka ruutu");
  assert.match(source, /const rawTarget = \[eye\[0\] \+ fwd\[0\] \* d, eye\[1\] \+ fwd\[1\] \* d, eye\[2\] \+ fwd\[2\] \* d\];/, "POV-kohde on silmien edessä");
  assert.match(source, /const clamped = karttapohjaPovCameraClamp\(\{/, "POV-kohde rajataan (korjauskierros 3, kohta g)");
  assert.match(source, /runtime\.camera\.radius = dist;/, "POV-säde on rajatun kohteen etäisyys");
  assert.match(source, /runtime\.camera\.beta = Math\.acos\(Math\.max\(-1, Math\.min\(1, -cf\[1\]\)\)\);/, "POV-kulma on rajatun katseen vastasuunta");
  assert.match(source, /runtime\.camera\.alpha = Math\.atan2\(-cf\[2\], -cf\[0\]\)/, "POV-suunta on rajatun katseen vastasuunta");
  assert.match(source, /if \(povMode\) \{\s*updatePovCamera\(\);/, "POV korvaa seurannan päällä ollessaan");
  assert.match(source, /wizardRenderer\.root\.setEnabled\(false\)/, "taikurin meshit piiloon POV:ssä");
  assert.match(source, /wizardRenderer\.root\.setEnabled\(!hideWizardsForGhostTest\)/, "taikurin meshit takaisin POV:stä");
  assert.match(source, /povLookYaw -= dx \* 0\.005;/, "veto kääntää katsetta sivulle");
  assert.match(source, /povLookPitch = Math\.max\(-1\.2, Math\.min\(1\.2, povLookPitch - dy \* 0\.005\)\)/, "veto kääntää katsetta pystyssä");
  assert.match(source, /if \(povMode\) \{ setPovMode\(false\); return; \}/, "seurantanappi poistuu ensin POV:stä");
  assert.match(source, /if \(povMode\) setPovMode\(false\);/, "apuikkunan näkymä poistuu ensin POV:stä");
  assert.match(source, /pov: povMode,/, "diag näyttää POV-tilan");
  assert.ok(html.includes('id="wizardPovBtn"'), "HTML:ssä on #wizardPovBtn");
  assert.match(source, /canvas\.removeEventListener\?\.\("pointerdown", onPovPointerDown\)/, "POV-kuuntelija poistetaan");
  // Kiipeäminen nosturiin (2026-12-18, Mika): tikkaat maston
  // pohjoissivulla + tasanne ohjaamon viereen — logiikka
  // (climbStep/climbPose) tuodaan, tila on 'climb', painike
  // näkyy tikkaiden juurella ja tasanteella, tasanne on
  // groundYAtissa ja sen reuna rajoittaa kävelyä (40 m pudotus),
  // yläpäässä astutaan tasanteelle ja alapäässä takaisin maahan.
  assert.match(source, /climbStep, climbPose, isOnCranePlatform, isCabDoorNear, wrapAngle, slewStep, craneDoorAt, isCraneAligned, craneReturnStep, craneTopPointAt, CRANE_HOOK, hookStep, hookLoadY, CAB_STICK_MAX_TILT_RAD, cabStickTilts, CRANE_LADDER, CRANE_PLATFORM, CRANE_CAB, CRANE_PIVOT, CLIMB_START_DISTANCE_M/, "kiipeämisen logiikka tuodaan");
  assert.match(source, /function climbableLadder\(\)/, "kiipeämisen ehto on oma apuri");
  assert.match(source, /function startClimb\(\)/, "kiipeämisen aloitus on oma apuri");
  assert.match(source, /wiz\.mode = "climb";/, "kiipeäminen on oma tila");
  assert.match(source, /wiz = climbStep\(wiz, \{ up \}, dt\);/, "kiipeäminen etenee syötteellä");
  assert.match(source, /if \(wiz\.atTop\) \{\s*wiz\.mode = "walk";\s*wiz\.onPlatform = true;/, "yläpäässä astutaan tasanteelle");
  assert.match(source, /else if \(wiz\.atBottom\) \{\s*wiz\.mode = "walk";\s*wiz\.onPlatform = false;/, "alapäässä palataan maahan");
  assert.match(source, /if \(wiz\.onPlatform && isOnCranePlatform\(x, z\)\) return CRANE_PLATFORM\.y;/, "tasanne on groundYAtissa");
  assert.match(source, /if \(wiz\.onPlatform\) \{\s*wiz\.x = Math\.max\(CRANE_PLATFORM\.x0 \+ 0\.2/, "tasanteen reuna rajoittaa kävelyä");
  assert.match(source, /climbPose\(live, wiz\.climbPhase \|\| 0\)/, "kiipeämisasento ajetaan");
  assert.match(source, /const y = wiz\.mode === "climb"\s*\? wiz\.y/, "tikkailla korkeus on kiipeämisen tila");
  assert.match(source, /wiz\.yaw = 0;/, "kiivetessä kasvot mastoon");
  assert.match(source, /climbBtn\.textContent = wiz\.onPlatform \? "🪜 Kiipeä alas" : "🪜 Kiipeä nosturiin";/, "painikkeen teksti riippuu paikasta");
  assert.match(source, /climbable: climbableLadder\(\),/, "diag näyttää kiipeämismahdollisuuden");
  assert.match(source, /onPlatform: !!wiz\.onPlatform,/, "diag näyttää tasanteen");
  assert.ok(html.includes('id="wizardClimbBtn"'), "HTML:ssä on #wizardClimbBtn");
  assert.ok(source.includes('diag: meshesNear:x,z,r | pickAt:px,py | trams | all | wizard'), "tuntematon diag näyttää ohjeen");
});

test("karttapohja-demo: taikuri — ohjaamon sisustus ja sisäänmeno (2026-12-18)", () => {
  const source = stripComments(readFileSync(demoPath, "utf8"));
  // Logiikka (CRANE_CAB + isCabDoorNear) tuodaan, tila on 'cab'.
  assert.match(source, /isCabDoorNear, wrapAngle, slewStep, craneDoorAt, isCraneAligned, craneReturnStep, craneTopPointAt, CRANE_HOOK, hookStep, hookLoadY, CAB_STICK_MAX_TILT_RAD, cabStickTilts, CRANE_LADDER, CRANE_PLATFORM, CRANE_CAB, CRANE_PIVOT, CLIMB_START_DISTANCE_M/, "ohjaamon logiikka tuodaan");
  assert.match(source, /function cabEnterable\(\)/, "sisäänmenon ehto on oma apuri");
  assert.match(source, /function enterCab\(\)/, "sisäänmeno on oma apuri");
  assert.match(source, /function exitCab\(\)/, "ulosmeno on oma apuri");
  assert.match(source, /wiz\.mode = "cab";/, "ohjaamo on oma tila");
  assert.match(source, /wiz\.inCab = true;/, "ohjaamossa-tila talletetaan");
  assert.match(source, /wiz\.x = CRANE_CAB\.seatX;/, "sisäänmeno napsauttaa istuimelle");
  assert.match(source, /wiz\.yaw = CRANE_CAB\.seatYaw \+ craneSlew;/, "istuimella kasvot istuimen suuntaan (+ kääntö)");
  assert.match(source, /setPovMode\(false\);/, "ohjaamoon mentäessä hahmo jää näkyviin istuma-animaatiota varten");
  assert.match(source, /wiz\.x = CRANE_CAB\.exitX;/, "ulosmeno palauttaa tasanteelle oven eteen");
  assert.match(source, /wiz\.yaw = CRANE_CAB\.exitYaw;/, "ulostullessa kasvot pohjoiseen");
  assert.match(source, /if \(povMode\) setPovMode\(false\);/, "ulosmeno poistuu POV:stä");
  // Istuma-asento ohjaamossa, korkeus on ohjaamon lattia —
  // istuin on tasanteen rajauksen ulkopuolella (z 69,5), joten
  // groundYAt palauttaisi maan.
  assert.match(source, /if \(wiz\.mode === "ride" \|\| wiz\.mode === "cab" \|\| wiz\.mode === "drive"\) \{\s*sitPose\(live\);/, "istuimella istuma-asento");
  assert.match(source, /: wiz\.mode === "cab"\s*\? CRANE_CAB\.floorY/, "ohjaamossa korkeus on ohjaamon lattia");
  // POV ohjaamossa: katse istuimen suuntaan (itään + kääntö),
  // ei wiz.yawin mukaan (se on sama arvo, mutta haara dokumentoi sen).
  assert.match(source, /else if \(wiz\.mode === "cab"\) \{\s*baseYaw = CRANE_CAB\.seatYaw \+ craneSlew;/, "POV ohjaamossa katsoo istuimen suuntaan (+ kääntö)");
  // "Pysäkille" toimii myös ohjaamosta: ensin ulos, sitten pysäkille.
  assert.match(source, /if \(wiz\.mode === "cab"\) \{\s*wiz\.mode = "walk";\s*wiz\.inCab = false;/, "Pysäkille poistuu ensin ohjaamosta");
  // Painike + tilarivi + diag.
  assert.match(source, /cabBtn\.textContent = wiz\.mode === "cab" \? \(craneExitRequested \? "↩️ Palautetaan poistumisasentoon…" : "🚪 Poistu ohjaamosta"\) : "🪑 Mene ohjaamoon";/, "painikkeen teksti riippuu tilasta ja palautuksen etenemisestä");
  assert.match(source, /` · ohjaamossa \(40 m, koukku \$\{craneHookY\.toFixed\(1\)\} m\)`/, "tilarivi näyttää ohjaamon + koukun korkeuden");
  assert.match(source, /cabEnterable: cabEnterable\(\),/, "diag näyttää sisäänmenomahdollisuuden");
  assert.match(source, /inCab: !!wiz\.inCab,/, "diag näyttää ohjaamossa-tilan");
  const html = readFileSync(resolve(root, "experiments/astral-graphics-chase01/karttapohja.html"), "utf8");
  assert.ok(html.includes('id="wizardCabBtn"'), "HTML:ssä on #wizardCabBtn");
});

test("nosturin ohjaamo palautuu turvallisesti poistumisasentoon", () => {
  const start = Math.PI / 2;
  const left = craneReturnStep(start, 1);
  const right = craneReturnStep(-start, 1);
  assert.ok(left < start && left > 0, "positiivinen kulma pienenee kohti nollaa");
  assert.ok(right > -start && right < 0, "negatiivinen kulma kasvaa kohti nollaa");
  assert.equal(craneReturnStep(0.2, 0.1), 0, "sallitun poistumakulman sisällä pysäytetään nollaan");
  assert.equal(craneReturnStep(-0.2, 0.1), 0, "sallitun poistumakulman sisällä pysäytetään nollaan myös vastakkaiselta puolelta");
  assert.equal(craneReturnStep(Math.PI, 100), 0, "pitkä askel ei ohita nollakulmaa");
  assert.equal(isCraneAligned(craneReturnStep(start, 1)), false, "palautus etenee asteittain eikä teleporttaa");
});

test("karttapohja-demo: taikuri — nosturin kääntyminen ohjaamosta (2026-12-19)", () => {
  const source = stripComments(readFileSync(demoPath, "utf8"));
  // Yläosan osat pois värieristä (excludeCraneTop) ja omina
  // mesheinään kääntyvän solmun alle — muuten ne sulautuisivat
  // värieriin eikä niitä voisi kääntää erikseen. (Kehityskierros
  // 1: samassa kutsussa myös karusellin pyörivä osa pois
  // eristä — excludeCarousel.)
  assert.match(source, /createKarttapohjaBatches\(\{ excludeCraneTop: true, excludeCarousel: true \}\)/, "yläosa pois värieristä");
  assert.match(source, /new Babylon\.TransformNode\("karttapohja-crane-top", scene\)/, "kääntyvä solmu on");
  assert.match(source, /craneTop\.position = new Babylon\.Vector3\(CRANE_PIVOT\.x, 0, CRANE_PIVOT\.z\)/, "solmu maston akselilla");
  assert.match(source, /mesh\.parent = craneTop;/, "yläosan meshit solmun alla");
  assert.match(source, /batchLibraryFaces\(partFaces\)/, "yläosan meshit osien omista kasvoista");
  assert.match(source, /craneTopMeshes\.length/, "yläosan meshien määrä talletetaan");
  // Kääntö vain ohjaamosta: A/D + joystickin vaakaveto +
  // kääntönappulat (pito). Solmun kierto + taikurin suunta
  // seuraavat kääntökulmaa.
  assert.match(source, /if \(wiz\.mode === "cab"\) \{[\s\S]*?const sampledAxes = wizardWalkControl\.readAxes\(\);\s*let slew = 0;[\s\S]*?slew = sampledAxes\.x \+ craneSlewButtons;/, "kääntö vain ohjaamossa yhteisen ohjaimen vaaka-akselilla");
  assert.match(source, /craneSlew = slewStep\(craneSlew, slew, dt\);/, "kääntökulma etenee askelittain");
  assert.match(source, /if \(craneTop\) craneTop\.rotation\.y = craneSlew;/, "solmu kääntyy kulman mukaan");
  assert.match(source, /wiz\.yaw = CRANE_CAB\.seatYaw \+ craneSlew;/, "taikuri kääntyy ohjaamon mukana");
  assert.match(source, /bindSlewButton\(document\.querySelector\("#wizardSlewLeftBtn"\), -1\);/, "vasen kääntönappula");
  assert.match(source, /bindSlewButton\(document\.querySelector\("#wizardSlewRightBtn"\), 1\);/, "oikea kääntönappula");
  // Ovi kiertää mukana: sisään vain kun ovi on tasanteella,
  // ulos vain kun ohjaamo on käännetty takaisin.
  assert.match(source, /return isCabDoorNear\(wiz\.x, wiz\.z, craneDoorAt\(craneSlew\)\);/, "sisäänmeno mittaa käännetyn oven paikkaa");
  assert.match(source, /if \(!isCraneAligned\(craneSlew\)\) \{\s*craneExitRequested = true;\s*craneSlewButtons = 0;\s*craneHookButtons = 0;\s*craneSlewInput = 0;\s*wizardWalkControl\.reset\(\);/, "poistumispyyntö käynnistää palautuksen ja vapauttaa pidetyt ohjaimet");
  assert.match(source, /craneSlew = craneReturnStep\(craneSlew, dt\);/, "ohjaamo palautuu poistumisasentoon");
  assert.match(source, /if \(isCraneAligned\(craneSlew\)\) \{\s*craneSlew = 0;[\s\S]*?completeCabExit\(\);/, "poistuminen viimeistellään vasta oven ollessa tasanteelle päin");
  assert.match(source, /paina Poistu: ohjaamo palautuu automaattisesti/, "tilarivi kertoo automaattisesta palautuksesta");
  // Painikkeet näkyvät ohjaamossa ja kuljetusalustalla; diag näyttää käännön.
  assert.match(source, /const carrierControls = \(wiz\.mode === "drive" && roadsterOnCarrier\) \|\| \(wiz\.mode === "walk" && wiz\.onCarrier\)/);
  assert.match(source, /const craneControlsVisible = wiz\.mode === "cab" \|\| carrierControls/);
  assert.match(source, /slewLeftBtn\.style\.display = craneButtonFallback \? "" : "none";/, "vasen varakääntönappula näkyy vain autossa lavalla");
  assert.match(source, /slewRightBtn\.style\.display = craneButtonFallback \? "" : "none";/, "oikea varakääntönappula näkyy vain autossa lavalla");
  assert.match(source, /slewDeg: Math\.round\(wrapAngle\(craneSlew\) \* 180 \/ Math\.PI\),/, "diag näyttää kääntökulman");
  assert.match(source, /craneAligned: isCraneAligned\(craneSlew\),/, "diag näyttää kohdallaan-olon");
  // Siivous: yläosan meshit + solmu hävitetään unmountissa.
  assert.match(source, /for \(const mesh of craneTopMeshes\) mesh\.dispose/, "yläosan meshit hävitetään");
  assert.match(source, /craneTop\?\.dispose/, "solmu hävitetään");
  const html = readFileSync(resolve(root, "experiments/astral-graphics-chase01/karttapohja.html"), "utf8");
  assert.ok(html.includes('id="wizardSlewLeftBtn"'), "HTML:ssä on #wizardSlewLeftBtn");
  assert.ok(html.includes('id="wizardSlewRightBtn"'), "HTML:ssä on #wizardSlewRightBtn");
  assert.ok(html.includes("Ajotila: joystickilla ohjaat autoa"), "ohje näyttää uuden ajotilan");
});

test("karttapohja-demo: nosturin yläosa pyörii maston akselilla, ei karkaa (pivot-korjaus 2026-12-23)", async () => {
  // Kärjet ovat kirjaston maailman koordinaateissa; solmun alla
  // niiden on oltava akselin suhteen, muuten solmun paikka
  // (+152, +69,5) lisättäisiin kärkiin ja yläosa renderöityisi
  // 166 m kaakkoon mastosta eikä pyörisi akselinsa ympäri
  // (todettu NullEngine-kokeella: koukku (166,5, 34,9, 69,5)
  // päätyi (318,5, 34,9, 139)). Sama vika selittää, miksei
  // ohjaamoa/laseja/tikkuja löytynyt ulkoa eikä puomin valoriviä
  // näkynyt yöllä — nekin olivat siirtyneinä.
  const source = stripComments(readFileSync(demoPath, "utf8"));
  assert.match(source, /positions\[i\] -= CRANE_PIVOT\.x;/, "kärjet akselin suhteen (x)");
  assert.match(source, /positions\[i \+ 2\] -= CRANE_PIVOT\.z;/, "kärjet akselin suhteen (z)");
  const { NullEngine } = await import("@babylonjs/core/Engines/nullEngine.js");
  const { Scene } = await import("@babylonjs/core/scene.js");
  const { TransformNode } = await import("@babylonjs/core/Meshes/transformNode.js");
  const { Mesh } = await import("@babylonjs/core/Meshes/mesh.js");
  const { VertexData } = await import("@babylonjs/core/Meshes/mesh.vertexData.js");
  const { Vector3 } = await import("@babylonjs/core/Maths/math.vector.js");
  const engine = new NullEngine();
  const scene = new Scene(engine);
  const pivot = new TransformNode("top", scene);
  pivot.position = new Vector3(152, 0, 69.5);
  // Koukkuplokin keskipiste kirjaston koordinaateissa; demossa
  // kärjet tehdään akselin suhteen ennen meshin rakentamista.
  const hookLocal = [166.5 - 152, 34.9, 69.5 - 69.5];
  const mesh = new Mesh("hook", scene);
  const vd = new VertexData();
  vd.positions = [...hookLocal, ...hookLocal, ...hookLocal];
  vd.indices = [0, 1, 2];
  vd.applyToMesh(mesh, false);
  mesh.parent = pivot;
  const worldAt = (slew) => {
    pivot.rotation.y = slew;
    mesh.computeWorldMatrix(true);
    return Vector3.TransformCoordinates(new Vector3(...hookLocal), mesh.getWorldMatrix());
  };
  const at0 = worldAt(0);
  assert.ok(Math.abs(at0.x - 166.5) < 0.01 && Math.abs(at0.y - 34.9) < 0.01 && Math.abs(at0.z - 69.5) < 0.01,
    `kääntö 0: koukku puomin alla (166,5, 34,9, 69,5), saatiin (${at0.x.toFixed(2)}, ${at0.y.toFixed(2)}, ${at0.z.toFixed(2)})`);
  const atHalf = worldAt(0.5);
  assert.ok(Math.abs(atHalf.x - 164.72) < 0.01 && Math.abs(atHalf.z - 62.55) < 0.01,
    `kääntö 0,5 rad: koukku kiertää akselia (164,72, 62,55), saatiin (${atHalf.x.toFixed(2)}, ${atHalf.z.toFixed(2)})`);
  assert.ok(Math.abs(Math.hypot(atHalf.x - 152, atHalf.z - 69.5) - 14.5) < 0.01,
    "koukku pysyy 14,5 m etäisyydellä mastosta kääntyessä");
  engine.dispose();
});

test("karttapohja-demo: taikuri — koukun nosto/lasku + ohjainsauvat ohjaamosta (2026-12-23)", () => {
  const source = stripComments(readFileSync(demoPath, "utf8"));
  // Logiikka tuodaan: hookStep, hookLoadY, cabStickTilts, CRANE_HOOK.
  assert.match(source, /craneTopPointAt, CRANE_HOOK, hookStep, hookLoadY, CAB_STICK_MAX_TILT_RAD, cabStickTilts,/, "koukun logiikka tuodaan");
  // Koukun osat talletetaan yläosan rakentamisessa.
  assert.match(source, /craneHookMeshes/, "koukun meshit talletetaan");
  assert.match(source, /craneLoadMeshes/, "kuorman meshit talletetaan");
  assert.match(source, /craneCableMeshes/, "vaijerien meshit talletetaan");
  assert.match(source, /craneStickLeft = mesh/, "vasen tikku talletetaan");
  assert.match(source, /craneStickRight = mesh/, "oikea tikku talletetaan");
  // Tikut kallistuvat kantapisteensä ympäri (setPivotPoint kirjaston mitoista).
  assert.match(source, /craneStickLeft\.setPivotPoint\(leftPivot\)/, "vasen tikku kallistuu kannastaan");
  assert.match(source, /craneStickRight\.setPivotPoint\(rightPivot\)/, "oikea tikku kallistuu kannastaan");
  // Ohjaus vain ohjaamossa: W/S + joystickin pystyveto + napit (pito).
  assert.match(source, /const hook = sampledAxes\.y \+ craneHookButtons;/, "koukku käyttää yhteisen ohjaimen pystyakselia ja säilyttää nappulat");
  assert.match(source, /craneHookY = hookStep\(craneHookY, craneHookInput, dt\);/, "koukku etenee askelittain rajoineen");
  assert.match(source, /applyCraneHook\(craneHookY - CRANE_HOOK\.hookY0\);/, "koukku/kuorma/vaijerit seuraavat korkeutta");
  assert.match(source, /bindHookButton\(document\.querySelector\("#wizardHookUpBtn"\), 1\);/, "koukun nostonappula");
  assert.match(source, /bindHookButton\(document\.querySelector\("#wizardHookDownBtn"\), -1\);/, "koukun laskunappula");
  // Vaijerit venyvät: skaalaus + siirto pitää yläpään vaunussa.
  assert.match(source, /const s = \(CRANE_HOOK\.cableLen - dy\) \/ CRANE_HOOK\.cableLen;/, "vaijerin venymä lasketaan");
  assert.match(source, /m\.scaling\.y = s; m\.position\.y = p;/, "vaijeri venyy yläpää kiinni");
  // Tikut kallistuvat syötteen mukaan joka ruutu.
  assert.match(source, /const tilts = cabStickTilts\(craneSlewInput, craneHookInput\);/, "tikkujen kallistus lasketaan syötteestä");
  assert.match(source, /if \(craneStickLeft\) craneStickLeft\.rotation\.x = tilts\.left;/, "vasen tikku kallistuu käännön mukaan");
  assert.match(source, /if \(craneStickRight\) craneStickRight\.rotation\.z = tilts\.right;/, "oikea tikku kallistuu koukun mukaan");
  // Napit näkyvät vain ohjaamossa; diag näyttää koukun tilan.
  assert.match(source, /hookUpBtn\.style\.display = craneButtonFallback \? "" : "none";/, "noston varanappi näkyy vain autossa lavalla");
  assert.match(source, /hookDownBtn\.style\.display = craneButtonFallback \? "" : "none";/, "laskun varanappi näkyy vain autossa lavalla");
  assert.match(source, /hookY: Math\.round\(craneHookY \* 100\) \/ 100,/, "diag näyttää koukun korkeuden");
  assert.match(source, /loadY: Math\.round\(hookLoadY\(craneHookY\) \* 100\) \/ 100,/, "diag näyttää kuorman korkeuden");
  assert.match(source, /hookWorld: craneTopPointAt\(/, "diag näyttää koukun maailmanpaikan");
  assert.match(source, /function applyCraneTrolley\(offsetM\)/, "kelkka siirtää koukun ja kuorman puomin paikallisella akselilla");
  assert.match(source, /positions\[i\] = 148\.06 \+ \(worldX - 148\.06\) \* scale - CRANE_PIVOT\.x;/, "työpuomi pidennetään ilman tornin korkeuden muutosta");
  assert.match(source, /const craneControlsVisible = wiz\.mode === "cab" \|\| carrierControls;/, "nosturin ohjaimet näkyvät ohjaamossa ja nostolavalla");
  assert.match(source, /trolleyControl\) trolleyControl\.style\.display = craneControlsVisible \? "flex" : "none";/, "kelkan liukusäädin näkyy ohjaamossa ja nostolavalla");
  assert.match(source, /stickLeftDeg: Math\.round\(craneSlewInput \* CAB_STICK_MAX_TILT_RAD \* 180 \/ Math\.PI\),/, "diag näyttää vasemman tikun kallistuksen");
  assert.match(source, /stickRightDeg: Math\.round\(craneHookInput \* CAB_STICK_MAX_TILT_RAD \* 180 \/ Math\.PI\),/, "diag näyttää oikean tikun kallistuksen");
  // Poistumissääntö säilyy: ulos vain kohdallaan olevasta ohjaamosta.
  assert.match(source, /craneExitRequested,/, "diag näyttää automaattisen palautuksen tilan");
  assert.match(source, /cabBtn\.textContent = wiz\.mode === "cab" \? \(craneExitRequested \? "↩️ Palautetaan poistumisasentoon…"/, "painike kertoo palautuksen etenemisestä");
  const html = readFileSync(resolve(root, "experiments/astral-graphics-chase01/karttapohja.html"), "utf8");
  assert.ok(html.includes('id="wizardHookUpBtn"'), "HTML:ssä on #wizardHookUpBtn");
  assert.ok(html.includes('id="wizardHookDownBtn"'), "HTML:ssä on #wizardHookDownBtn");
  assert.ok(html.includes('id="craneTrolleySlider"'), "HTML:ssä on puomikelkan liukusäädin joystickin vieressä");
  assert.doesNotMatch(html, /nostaa\/laskee koukkua/, "vanha nosturiohje ei ole ajotilan ohjeessa");
});

test("karttapohja-demo: taikuri — rento asento + sormiotteet (2026-12-19)", () => {
  const source = stripComments(readFileSync(demoPath, "utf8"));
  // Rento normaaliasento: idlePose tuodaan ja sitä kutsutaan
  // joutilaan haaran yhteydessä (D16V idle) — EI heilautuksen,
  // tempun eikä kiipeämisen päälle (ne poseeraavat kädet itse).
  assert.match(source, /idlePose, gripFingers,/, "rento asento + otteet tuodaan logiikasta");
  assert.match(source, /wizardModel\.D16V\.pose\(live, \{ clip: "idle" \}, nowSec\);\s*idlePose\(live\);/, "rento asento joutilaan haarassa");
  assert.match(source, /else idlePose\(live\);/, "rento asento myös istuessa");
  // Sormiotteet sormien johtamisen jälkeen (otteet taipuvat
  // johdettuja sormia, eivät tallennettuja): sauva heilautuksessa
  // (oikea käsi) ja tikkaat kiivetessä (molemmat kädet).
  assert.match(source, /if \(waveT >= 0\) gripFingers\(live, "Oikea", 1\);/, "sauvaote heilautuksessa");
  assert.match(source, /if \(wiz\.mode === "climb"\) \{ gripFingers\(live, "Oikea", 1\); gripFingers\(live, "Vasen", 1\); \}/, "molempien käsien ote tikkaille");
});

test("karttapohja-demo: Taikuri 3.0 — hahmonvalinta napautettavissa + kristallihehku loitsussa (2026-12-23)", () => {
  const html = readFileSync(resolve(root, "experiments/astral-graphics-chase01/karttapohja.html"), "utf8");
  // Viikatemies on oletus; Taikuri 3.0 säilyy erikseen valittavana vertailuhahmona.
  assert.match(html, /id="charReaperBtn"/, "Viikatemiehen valinta on näkyvissä");
  assert.match(html, /id="char30Btn"/, "Taikuri 3.0:n vertailuvalinta on näkyvissä");
  const source = stripComments(readFileSync(demoPath, "utf8"));
  // 3.0:n renderöijä saa hatun tähtirenkaan; koristeet seuraavat sauvaa.
  assert.match(source, /createWizardRenderer\(Babylon, scene, wizardModel, wizardMaterial, parts30\.wizard, \{ hatRing: true \}\)/, "3.0:n hatussa tähtirengas");
  assert.match(source, /recenterWandDecorations\(live\);/, "sauvan koristeet keskitetään akselille");
  // Loitsun visuaali: kristallihehku (oktaedri + sininen valo)
  // sauvan kärjessä, tähti isompana. Ei CreatePolygonia.
  assert.match(source, /function buildCrystalGlow30\(Babylon, scene\)/, "kristallihehkun rakentaja on");
  assert.match(source, /CreatePolyhedron\("crystal-glow", \{ type: 1, size: 0\.09 \}, scene\)/, "hehku on oktaedri");
  assert.match(source, /crystalGlow30\.position = new Babylon\.Vector3\(\.\.\.world\);/, "hehku sauvan kärjessä");
  assert.match(source, /crystalLight30\.intensity = 3 \* sparkK30;/, "sininen valo osoituksen aikana");
  assert.match(source, /const r = i % 2 === 0 \? 0\.13 : 0\.055;/, "tähti isompana (0,13/0,055)");
});

test("karttapohja-demo: diag ajettavissa URL-parametrilla ilman konsolia", () => {
  // Pilviselaimessa ja puhelimessa konsolia ei saa auki, joten
  // ?diag=meshesNear:x,z,r kirjoittaa tuloksen näkyvään
  // #astral-diag-output-elementtiin sivulle.
  const source = stripComments(readFileSync(demoPath, "utf8"));
  assert.match(source, /get\("diag"\)/, "?diag-parametri luetaan");
  assert.match(source, /astral-diag-output/, "diag-tulosteen elementin id on");
  assert.match(source, /meshesNear\(x, z, r\)/, "?diag=meshesNear ajaa meshesNearin");
  assert.match(source, /pickAt\(px, py\)/, "?diag=pickAt ajaa pickAtin");
  assert.match(source, /JSON\.stringify\(readDiag\(\), null, 2\)/, "tulos kirjoitetaan JSONina");
  // stripComments poistaa kommentit, joten tyhjä catch-lohko
  // näkyy siivottuna: debug-virhe ei kaada sivua.
  assert.match(source, /} catch \{\s*\}/, "debug-virhe ei kaada sivua");
});

test("karttapohja-demo: vaihto lennosta — 3D-mini, X-näppäin, engine.resize, diag", () => {
  // Vaihto 2026-12-23 (Mika, mobiili ensin): 2D koko ruudulle /
  // 3D mini-ikkunaan. Näppäin (X) on vain vaihtoehto — iso
  // "⇄ Vaihda näkymät" -painike + tuplanapautus ovat ensisijaiset.
  const source = stripComments(readFileSync(demoPath, "utf8"));
  assert.match(source, /getWizard:.*hideWizardsForGhostTest.*wiz\.x.*wiz\.z/,
    "taikurin paikka välitetään apuikkunalle suuntimaa varten");
  assert.match(source, /onSwapChange: \(swapped\) => applySwap3d\(swapped\)/,
    "vaihto ilmoitetaan demolle");
  assert.match(source, /createMini3dPanel\(\)/, "3D-mini-paneeli luodaan");
  assert.match(source, /applySwap3d\(mapWindow\.getState\(\)\.swapped\)/,
    "tallennettu vaihto asetetaan latauksessa");
  assert.match(source, /mini3dWrap\.append\(canvas\)/, "3D-canvas siirtyy mini-ikkunaan");
  assert.match(source, /document\.body\.prepend\(canvas\)/, "3D-canvas palaa koko ruudulle");
  assert.match(source, /core\.resize\(\)/, "moottorin koko päivitetään vaihdossa");
  assert.match(source, /destroyMini3dPanel\(\)/, "3D-mini siivotaan unmountissa");
  assert.match(source, /e\.code === "KeyX"/, "X on vain vaihtoehto vaihtoon (ei ainoa tapa)");
  assert.match(source, /swapped: mapState\?\.swapped/, "diag paljastaa vaihdon");
  assert.match(source, /compassDeg: mapState\?\.compassDeg/, "diag paljastaa kompassin");
  assert.match(source, /bearingDeg: mapState\?\.bearing\?\.degrees/, "diag paljastaa suuntiman asteet");
  assert.match(source, /bearingDistM: mapState\?\.bearing\?\.distanceM/, "diag paljastaa suuntiman etäisyyden");
  assert.match(source, /bearingTarget: mapState\?\.bearing\?\.target/, "diag paljastaa suuntiman kohteen");
  // 3D-minin napit ovat kosketuskohteita (44 px), kuten 2D:n
  // vaihtopainike — ei 28 px pikkunappeja uudessa paneelissa.
  assert.match(source, /min-width:44px;min-height:44px;/, "3D-minin napit vähintään 44 px");
  assert.match(source, /⇄ Vaihda näkymät/, "3D-minissä on iso vaihtopainike");
});

test("TaikuriRoadster: tiukempi kääntösäde huippunopeudella", () => {
  const next = stepRoadsterState({ x: 0, z: 0, yaw: 0, speed: 11 }, { x: 1, y: 0 }, 0.01);
  const yawRate = Math.abs(next.yaw) / 0.01;
  const radius = Math.abs(next.speed) / yawRate;
  assert.ok(radius > 6.5 && radius < 7.6, `kääntösäde ${radius.toFixed(2)} m`);
});

test("karttapohja-demo: 2D-navigointi — pitkä painallus kävelee, veto siirtää kameraa (2026-12-23)", () => {
  // Vaihe 2a (Mika, mobiili ensin): 2D-kartan pitkä painallus
  // lähettää taikurin kävelemään kohteeseen, veto siirtää
  // 3D-kameran kohdetta. Korjauskierros 3 (kohta a): reititys
  // rakennusten ympäri (A*) — suora linja pysähtyi seinään
  // (tasku 17,22), joten askel ohjaa reitin välipisteeseen.
  const source = stripComments(readFileSync(demoPath, "utf8"));
  assert.match(source, /if \(wiz\.mode === "walk"\) return setWalkTarget\(target\)/,
    "pitkä painallus välitetään kävelykohteeksi kävellessä");
  assert.match(source, /if \(wiz\.mode === "drive"\) return setVehicleTarget\(target\)/,
    "pitkä painallus käynnistää auton reittiajon ajotilassa");
  assert.match(source, /const vehicleReitti = createSenatintoriReitti\([\s\S]*?collisionRadius: 1\.9/,
    "autolla on leveämpi oma reittiturva");
  assert.match(source, /function setVehicleTarget\(target\)/,
    "auton määränpää asetetaan erikseen kävelystä");
  assert.match(source, /const headingError = wrapAngle\(desiredYaw - roadsterState\.yaw\)/,
    "auto ohjautuu reittipisteen suuntaan");
  assert.match(source, /driveAxes = \{ x: steering, y: throttle \}/,
    "automaattiohjaus käyttää roadsterin yaw-suunnan merkkiä");
  assert.match(source, /if \(vehicleTarget && manualDriving\) \{\s*setVehicleTarget\(null\);\s*vehicleDestinationStop = false;\s*\}/,
    "manuaalinen ajo peruuttaa automaattisen reittiajon ja vapauttaa jarrutilan");
  assert.match(source, /onMapPanTo: \(x, z\) => panCameraTo\(x, z\)/,
    "veto välitetään kameran siirroksi");
  assert.match(source, /function setWalkTarget\(target, \{ snapCrystals = true \} = \{\}\)/, "kävelykohteen asettaja sallii kohteen ilman kristallimagneettia");
  assert.match(source, /setWalkTarget\(\{ x: exit\.x, z: exit\.z \}, \{ snapCrystals: false \}\)/, "autolle kävellessä kohde ei siirry kristalliin");
  assert.match(source, /wizardReitti\?\.route\(wiz\.x, wiz\.z, walkTarget\.x, walkTarget\.z\)/,
    "kävelykohde reititetään (A*, ei suoraa viivaa)");
  assert.match(source, /karttapohjaWalkDirection\(wiz\.x, wiz\.z, steer\.x, steer\.z\)/,
    "askel ohjaa reitin nykyiseen välipisteeseen");
  assert.match(source, /if \(manualMove && walkTarget\) setWalkTarget\(null\)/,
    "joystick/WASD peruuttaa kävelyn");
  assert.match(source, /function panCameraTo\(x, z\)/, "kameran siirto vedosta on");
  assert.match(source, /runtime\.camera\.target\.x = x;/,
    "kameran kohde muokataan paikallaan (ei setTarget-rebuild)");
  assert.match(source, /runtime\.camera\.target\.z = z;/,
    "kameran kohde muokataan paikallaan (z)");
  // Peruutusehdot: nousu, kiipeäminen, ohjaamo, pysäkille.
  for (const fn of ["boardTram", "startClimb", "enterCab", "goToNearestStop"]) {
    const start = source.indexOf(`function ${fn}(`);
    const end = source.indexOf("\n  }", start);
    assert.ok(start >= 0 && source.slice(start, end).includes("setWalkTarget(null)"),
      `${fn} peruuttaa kävelyn`);
  }
  assert.match(source, /walkTarget: walkTarget \? \{ \.\.\.walkTarget \} : null/,
    "diag paljastaa kävelykohteen");
});

test("karttapohja-demo: nipistyszoom — apuikkuna ja ohjaimet pysyvät näkyvissä (2026-12-23)", () => {
  // Zoom-bugi (Mika 2026-12-23 05:29, Facebookin selain):
  // nipistyszoomilla apuikkuna katosi ruudun ulkopuolelle ja
  // keltaiset napit leikkautuivat oikeaan reunaan. Korjaus:
  // visualViewport kertoo näkyvän alueen; kiinteät elementit
  // kiinnitetään siihen, paneelit rajataan siihen.
  const source = stripComments(readFileSync(demoPath, "utf8"));
  assert.match(source, /karttapohjaVisibleRect\(window\)/,
    "näkyvä suorakulmio luetaan visualViewportista");
  assert.match(source, /window\.visualViewport\?\.addEventListener\?\.\("resize", applyVisibleViewportLayout\)/,
    "zoom seuraa visualViewport-resizea");
  assert.match(source, /window\.visualViewport\?\.addEventListener\?\.\("scroll", applyVisibleViewportLayout\)/,
    "vieritys zoomattuna seuraa visualViewport-scrollia");
  assert.match(source, /function applyVisibleViewportLayout\(\)/,
    "#hud/#controls kiinnitetään näkyvään alueeseen");
  assert.match(source, /hud\.style\.left = \(vv\.left \+ 10\)/,
    "#hud siirtyy näkyvän alueen vasempaan reunaan");
  assert.match(source, /controls\.style\.width = vv\.width \+ "px"/,
    "#controls rajataan näkyvän alueen leveyteen");
  assert.doesNotMatch(source, /function clampMini3dIntoView\(\)/,
    "3D-miniä ei rajata zoom/resize-muutoksissa (korjauskierros 4b — sijainti on käyttäjän valinta)");
  assert.match(source, /karttapohjaClampIntoVisibleRect\(/,
    "rajaus näkyvään suorakulmioon käytössä (ohjainlaatikoilla)");
  assert.doesNotMatch(source, /karttapohjaHudFloorLayout\(/,
    "demo ei käytä HUD-lattiaa enää (korjauskierros 4b)");
  // Apuikkuna: visualViewport-kuuntelijat + rajaus.
  const mapSource = stripComments(readFileSync(resolve(root, "games/senatintori-karttapohja-map01.mjs"), "utf8"));
  assert.match(mapSource, /view\.visualViewport\?\.addEventListener\?\.\("resize", onVisualViewportChange\)/,
    "apuikkuna kuuntelee visualViewport-resizea");
  assert.match(mapSource, /view\.visualViewport\?\.addEventListener\?\.\("scroll", onVisualViewportChange\)/,
    "apuikkuna kuuntelee visualViewport-scrollia");
  assert.match(mapSource, /function clampReopenIntoView\(\)/,
    "avausnappi rajataan näkyviin");
  assert.match(mapSource, /setWalking\(active\)/,
    "kävelyn tila välitetään apuikkunalle");
});

test("karttapohja-demo: ohjainlaatikot — Taikuri/Ratikka/Nosturi, raahaus, sulkeminen, diag (2026-12-23)", () => {
  // Vaihe 2b (Mika 2026-12-23 05:29): toimintanapit olivat
  // ryhmittelemätön pino, joka leikkautui ruudun reunaan.
  // Nyt kolme nimettyä laatikkoa; napin id + toiminta säilyvät.
  const html = readFileSync(resolve(root, "experiments/astral-graphics-chase01/karttapohja.html"), "utf8");
  for (const id of ["taikuri", "ratikka", "nosturi"]) {
    assert.ok(html.includes(`data-box="${id}"`), `HTML:ssä on ${id}-laatikko`);
    assert.ok(html.includes(`data-box-collapse="${id}"`), `${id}-laatikolla on sulkemisnappi`);
  }
  // Jokainen #actions-nappi on yhden laatikon sisällä: lähin
  // edeltävä data-box= on sen laatikko (laatikot eivät sisäkkäin).
  const boxOf = {
    taikuri: ["wizardWaveBtn", "wizardJumpBtn", "wizardSpellBtn", "wizardBowBtn", "wizardVictoryBtn",
      "wizardRipaskaBtn", "wizardStopBtn", "wizardWalkToCarBtn", "wizardWalkToCraneBtn", "wizardFollowBtn", "wizardPovBtn"],
    ratikka: ["wizardBoardBtn", "wizardAlightBtn"],
    nosturi: ["wizardClimbBtn", "wizardCabBtn", "wizardSlewLeftBtn", "wizardSlewRightBtn",
      "wizardHookUpBtn", "wizardHookDownBtn"],
  };
  for (const [boxId, ids] of Object.entries(boxOf)) {
    for (const id of ids) {
      assert.ok(html.includes(`id="${id}"`), `HTML:ssä on #${id}`);
      const btnIdx = html.indexOf(`id="${id}"`);
      const marker = html.lastIndexOf('data-box="', btnIdx);
      assert.ok(marker >= 0, `#${id} on laatikon sisällä`);
      assert.equal(html.slice(marker + 10, marker + 10 + boxId.length), boxId, `#${id} on ${boxId}-laatikossa`);
    }
  }
  // Ratikka/Nosturi piilossa oletuksena (vain Taikuri näkyy).
  assert.ok(html.includes('data-box="ratikka" style="display:none"'), "Ratikka piilossa oletuksena");
  assert.ok(html.includes('data-box="nosturi" style="display:none"'), "Nosturi piilossa oletuksena");
  // Sulkemisnappi + otsikko 44 px (mobiili).
  assert.match(html, /\.ctrl-box-collapse\{min-width:44px;min-height:44px;/, "sulkemisnappi 44 px");
  assert.match(html, /\.ctrl-box-header\{[^}]*min-height:44px;/, "otsikkorivi 44 px");
  assert.doesNotMatch(html, /id="chars"/, "hahmonvalintaryhmä on poistettu");
  const source = stripComments(readFileSync(demoPath, "utf8"));
  assert.match(source, /import \{ KARTTAPOHJA_BOXES, karttapohjaBoxVisible, karttapohjaBoxesVisible, readKarttapohjaBoxPrefs, writeKarttapohjaBoxPrefs \} from "\.\.\/games\/senatintori-ohjainlaatikot01\.mjs"/,
    "laatikkomoduuli tuodaan");
  assert.match(source, /function initControlBoxes\(\)/, "laatikot alustetaan");
  assert.match(source, /initControlBoxes\(\)/, "alustus kutsutaan");
  assert.match(source, /function updateControlBoxes\(\)/, "näkyvyys päivitetään napin tiloista");
  assert.match(source, /karttapohjaBoxVisible\(box, display\)/, "näkyvyys puhtaan apurin mukaan");
  assert.match(source, /function onBoxDragStart\(event, id\)/, "raahaus otsikosta on");
  assert.match(source, /window\.addEventListener\("pointermove", onBoxDragMove\)/, "raahaus jatkuu ikkunassa");
  assert.match(source, /window\.addEventListener\("pointerup", onBoxDragEnd\)/, "raahaus päättyy ikkunassa");
  assert.match(source, /function setBoxCollapsed\(id, collapsed\)/, "sulkeminen tallentaa prefseihin");
  assert.match(source, /boxes: karttapohjaBoxesVisible\(/, "diag paljastaa näkyvät laatikot");
  assert.match(source, /clampBoxesIntoView\(\)/, "laatikot rajataan näkyviin zoomissa");
  assert.match(source, /window\.removeEventListener\("pointermove", onBoxDragMove\)/, "raahaus siivotaan unmountissa");
});

test("karttapohja-demo: puhelinvalikot — vetolaatikko, tiivis ruudukko, tiivistetty paneeli (2026-12-23)", () => {
  const html = readFileSync(resolve(root, "experiments/astral-graphics-chase01/karttapohja.html"), "utf8");
  // Valikkonappi + vetolaatikon kahva/sulkeminen + tausta + lyhyt tila.
  assert.ok(html.includes('id="menuBtn"'), "valikkonappi on");
  assert.match(html, /#menuBtn\{[^}]*min-height:44px;/, "valikkonappi 44 px");
  assert.ok(html.includes('class="drawer-handle"'), "vetolaatikon kahva on");
  assert.ok(html.includes('class="drawer-close"'), "vetolaatikon sulkemisnappi on");
  assert.ok(html.includes('id="drawerBackdrop"'), "vetolaatikon tausta on");
  assert.ok(html.includes('id="statusShort"'), "yhden rivin tila on");
  // Kapean näytön säännöt: vetolaatikko alareunassa (max 55vh),
  // kiinni ollessa ruudun alla; ruudukko 3 saraketta (2 alle 390 px).
  assert.match(html, /@media \(max-width:520px\)/, "kapea media query on");
  assert.match(html, /#actions\[data-drawer="open"\]\{transform:translateY\(0\)/, "laatikko aukeaa");
  assert.match(html, /max-height:55vh/, "vetolaatikko enintään 55vh");
  assert.match(html, /grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/, "ruudukko 3 saraketta");
  assert.match(html, /@media \(max-width:390px\)\{\s*#actions\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)\}/, "ruudukko 2 saraketta alle 390 px");
  assert.match(html, /#actions \.ctrl-box-body button\{min-height:44px;/, "ruudukon napit 44 px");
  // Tiivistetty paneeli: vain otsikko + lyhyt tila näkyvissä.
  assert.match(html, /#panel\[data-collapsed="true"\] #status,#panel\[data-collapsed="true"\] #help/, "tiivistetty paneeli piilottaa ohjeet");
  const source = stripComments(readFileSync(demoPath, "utf8"));
  assert.match(source, /import \{ karttapohjaActionMenuItems, karttapohjaDrawerSwipeClose, karttapohjaGridLayout, karttapohjaNarrowLayout, karttapohjaPanelCollapsed, karttapohjaStatusLine, readKarttapohjaValikotPrefs, writeKarttapohjaValikotPrefs \} from "\.\.\/games\/senatintori-valikot01\.mjs"/, "valikkomoduuli tuodaan");
  assert.match(source, /function initValikot\(\)/, "valikot alustetaan");
  assert.match(source, /initValikot\(\)/, "alustus kutsutaan");
  assert.match(source, /function setDrawer\(open\)/, "vetolaatikon avaus/sulkeminen on");
  assert.match(source, /function applyValikotLayout\(\)/, "asettelu lasketaan kapeudesta");
  assert.match(source, /function togglePanel\(\)/, "paneelin avaus/sulkeminen on");
  assert.match(source, /function onDrawerSwipeStart\(event\)/, "pyyhkäisy kahvasta on");
  assert.match(source, /karttapohjaDrawerSwipeClose\(\{ startY: swipe\.startY, endY:/, "pyyhkäisy sulkee kynnyksen ylittäessä");
  assert.match(source, /#menuBtn.*addEventListener\("click", \(\) => setDrawer\(!drawerOpen\)\)/, "valikkonappi vaihtaa laatikon tilaa");
  assert.match(source, /#drawerBackdrop.*addEventListener\("click", \(\) => setDrawer\(false\)\)/, "taustan napautus sulkee");
  assert.match(source, /drawerOpen,/, "diag paljastaa laatikon tilan");
  assert.match(source, /panelExpanded,/, "diag paljastaa paneelin tilan");
  assert.match(source, /narrowLayout,/, "diag paljastaa kapean asettelun");
  assert.match(source, /drawerGrid: karttapohjaGridLayout\(/, "diag paljastaa ruudukon sovituksen");
  assert.match(source, /statusShort\.textContent = karttapohjaStatusLine\(/, "lyhyt tila päivittyy");
});

test("karttapohja-demo: korjauskierros 4 — pienennetty tunniste yksi rivi, vihje paneelin ulkopuolella, veto ylös", () => {
  const html = readFileSync(resolve(root, "experiments/astral-graphics-chase01/karttapohja.html"), "utf8");
  // (1) Pienennetty tunniste = tarkalleen yksi rivi (Mika
  // 2026-12-24 08:46): paneeli inline-flex, otsikko katkeaa
  // ellipsiksellä, "▸" paneelin omassa ::afterissa (otsikon
  // oma ::after piilossa, jottei kaksi nuolta), lyhyt tila
  // rivillä, tulosrivi piilossa. Aiemmin pienennettykin
  // näytti 4 riviä (~180 px).
  assert.match(html, /#panel\[data-collapsed="true"\]\{display:inline-flex;align-items:center;gap:8px\}/, "pienennetty paneeli yksi rivi (inline-flex)");
  assert.match(html, /#panel\[data-collapsed="true"\] #title\{flex:1 1 auto;min-width:0;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis\}/, "otsikko katkeaa ellipsiksellä");
  assert.match(html, /#panel\[data-collapsed="true"\] #title::after\{display:none\}/, "otsikon nuoli piilossa pienennettynä");
  assert.match(html, /#panel\[data-collapsed="true"\]::after\{content:"▸";flex:0 0 auto;font-size:16px\}/, "▸ paneelin omassa ::afterissa");
  assert.match(html, /#panel\[data-collapsed="true"\] #statusShort\{display:block;flex:0 1 auto;min-width:0\}/, "lyhyt tila rivillä");
  assert.match(html, /#panel\[data-collapsed="true"\] #gameRecords\{display:none\}/, "tulosrivi piilossa pienennettynä");
  // (2) Vihje paneelin ulkopuolella (sisarus, ei lapsi): se ei
  // kasvata pienennettyä paneelia; näkyy vain laajennettuna.
  // Error-rivin ja vihjeen välissä on oltava KAKSI sulkevaa
  // diviä (errorin + paneelin) — vanhassa rakenteessa vihje
  // oli paneelin sisällä, joten välissä oli vain errorin oma.
  const errorIdx = html.indexOf('<div id="error"');
  const hintIdx = html.indexOf('<div id="gameHint"></div>');
  assert.ok(errorIdx !== -1 && hintIdx !== -1 && hintIdx > errorIdx, "error-rivi + vihje löytyvät");
  const between = html.slice(errorIdx, hintIdx);
  assert.equal((between.match(/<\/div>/g) || []).length, 2, "vihje paneelin ulkopuolella: errorin + paneelin sulkeva tagi ennen vihjettä");
  assert.equal((between.match(/<div /g) || []).length, 1, "välissä ei ole muita avautuvia divejä");
  assert.doesNotMatch(html, /#panel\[data-collapsed="true"\] #gameHint\{display:block\}/, "vanha paneelin-lapsi-sääntö poistettu");
  assert.match(html, /#panel:not\(\[data-collapsed="true"\]\) ~ #gameHint\{display:block\}/, "vihje näkyy vain laajennetussa tilassa");
  // (3) Demo: veto ylös + oletus-top (mini-3D-paneeli) + lyhyt
  // tila ilman koordinaatteja (korjauskierros 4).
  const source = stripComments(readFileSync(demoPath, "utf8"));
  assert.match(source, /drag = \{ x: event\.clientX, y: event\.clientY, left: parseInt\(panel\.style\.left, 10\) \|\| 8, top: parseInt\(panel\.style\.top, 10\) \|\| KARTTAPOHJA_PANEL_DEFAULT_TOP \};/, "mini-3D-vedon oletus-top on aivan ylhäällä (top 4, korjauskierros 4b)");
  assert.doesNotMatch(source, /const pos = karttapohjaClampIntoVisibleRect\(\n        \{ left: parseInt\(panel\.style\.left, 10\), top: parseInt\(panel\.style\.top, 10\) \},\n        \{ width: panel\.offsetWidth \|\| mini3dLayout\.width, height: panel\.offsetHeight \|\| 220 \},\n        visible\);/, "mini-3D-vedossa ei ole näkyvän alueen rajausta (korjauskierros 4b)");
  assert.doesNotMatch(source, /Math\.max\(pos\.top, floor\)/, "veto ei rajata lattiaan missään");
  assert.match(source, /const recovered = karttapohjaRecoverPanelPosition\(\n        \{ left: mini3dLayout\.left, top: mini3dLayout\.top, width: mini3dLayout\.width, height: mini3dLayout\.height \},\n        karttapohjaVisibleRect\(window\),\n        \{ left: mini3dDefault\.left, top: mini3dDefault\.top \}\);/, "latauksessa kokonaan ulkopuolella oleva 3D-mini palautuu oletukseen (korjauskierros 4b)");
  assert.match(source, /karttapohjaStatusLine\(\{ fps, extra:/, "lyhyt tila: FPS + peli, ei koordinaatteja");
});

test("karttapohja-demo: selaintarkistuksen 2026-12-23 löydökset — diag, veto/seuranta, joystick, sulkeminen", () => {
  const source = stripComments(readFileSync(demoPath, "utf8"));
  // 1. ?diag=wizard: vaihto + kompassi + suuntima myös wizard-oliossa
  // (ylätasolla ne olivat jo; ?diag=wizard palauttaa vain tämän olion).
  const wizardStart = source.indexOf("wizard: wizardRenderer ? {");
  assert.ok(wizardStart !== -1, "wizard-diag on");
  const wizard = source.slice(wizardStart);
  assert.match(wizard, /swapped: mapState\?\.swapped \?\? false,/, "wizard-diagissa swapped");
  assert.match(wizard, /compassDeg: mapState\?\.compassDeg \?\? null,/, "wizard-diagissa compassDeg");
  assert.match(wizard, /bearingDeg: mapState\?\.bearing\?\.degrees \?\? null,/, "wizard-diagissa bearingDeg");
  assert.match(wizard, /bearingDistM: mapState\?\.bearing\?\.distanceM \?\? null,/, "wizard-diagissa bearingDistM");
  // Diag tiivistettävä: ?diag peitti 2D-apuikkunan kokonaan.
  // Kapealla oletuksena kiinni (vain 44 px nappi ylhäällä),
  // napautus avaa/sulkee; teksti päivittyy yhä 500 ms välein.
  assert.match(source, /id = "astral-diag-toggle"/, "diag-toggle on");
  assert.match(source, /let diagCollapsed = narrowLayout === true;/, "diag tiivistetty kapealla oletuksena");
  assert.match(source, /diagToggle\.addEventListener\("click", \(\) => \{ diagCollapsed = !diagCollapsed;/, "diag-toggle vaihtaa tilaa");
  assert.match(source, /pre\.style\.display = diagCollapsed \? "none" : "";/, "diag piiloutuu tiivistettynä");
  // 4. Joystick peruuttaa kävelyn: manuaalinen liike sisältää sen.
  assert.match(source, /const manualMove = sampledWalk\.active && !carrierCraneControl;/, "manuaalinen ohjaus keskeyttää kävelyn, mutta nostolavalla joystick kuuluu nosturille");
  assert.match(source, /if \(manualMove && walkTarget\) setWalkTarget\(null\);/, "manuaalinen liike peruuttaa kävelyn");
  // 5. Veto katkaisee seurannan: johdotus + panCameraTo.
  assert.match(source, /onMapPanTo: \(x, z\) => panCameraTo\(x, z\),/, "veto johdettu panCameraToon");
  const panStart = source.indexOf("function panCameraTo(x, z) {");
  assert.ok(panStart !== -1, "panCameraTo on");
  const pan = source.slice(panStart, panStart + 500);
  assert.match(pan, /followWizard = false;/, "veto katkaisee seurannan");
  assert.match(pan, /updateWizardButtons\(\);/, "veto päivittää napit");
  // 6. Laatikon sulkeminen: "–" kutsuu setBoxCollapsedtia, eikä
  // otsikon raahaus niele sitä; vetolaatikko on alareunassa
  // (bottom 124 px kontrollirivin yläpuolella), joten Vercelin
  // työkalupalkki (yläoikea) ei peitä sulkemisnappia.
  assert.match(source, /el\.querySelector\("\[data-box-collapse\]\"\)\?\.addEventListener\("click"/, "sulkemisnappi johdotettu");
  assert.match(source, /setBoxCollapsed\(box\.id, el\.dataset\.collapsed !== "true"\);/, "sulkeminen vaihtaa tilaa");
  assert.match(source, /closest\?\.\("\[data-box-collapse\]"\)/, "raahaus ohittaa sulkemisnapin");
  const html = readFileSync(resolve(root, "experiments/astral-graphics-chase01/karttapohja.html"), "utf8");
  assert.match(html, /#actions\{[^}]*bottom:calc\(max\(12px, env\(safe-area-inset-bottom\)\) \+ 124px\)/, "vetolaatikko kontrollirivin yläpuolella, ei työkalupalkin alla");
  // Diagissa yksi camera-avain (2026-12-23, build-varoitus):
  // kaksi avainta varjosti ensimmäisen, joten camera.position katosi.
  const full = readFileSync(demoPath, "utf8");
  const diagStart = full.indexOf("window.AstralKarttapohjaDiag = () => {");
  assert.ok(diagStart !== -1, "diag-funktio on");
  const diagEnd = full.indexOf("const diagParam = new URLSearchParams", diagStart);
  const diag = full.slice(diagStart, diagEnd);
  assert.equal((diag.match(/      camera: (?:freeCameraTest \? \{|\{)/g) || []).length, 1, "diagissa yksi camera-avain");
  assert.match(diag, /camera: freeCameraTest \? \{\s*position: \[Math\.round\(runtime\.camera\.position\.x/, "vapaa ja normaali camera näyttävät paikan");
});

test("karttapohja-demo: yksi komentopainike ✦ Toimi + tilannekohtainen valikko (alareunan vetolaatikko)", () => {
  const source = readFileSync(demoPath, "utf8");
  // Valikko tulee puhtaasta valikot-moduulista (sama lähde kuin laatikot).
  assert.match(source, /karttapohjaActionMenuItems.*from\s*"..\/games\/senatintori-valikot01\.mjs"/);
  const menu = readFileSync(resolve(root, "games/senatintori-valikot01.mjs"), "utf8");
  assert.match(menu, /"wizardWalkToCarBtn"/, "Kävele autolle kuuluu toimintovalikon järjestykseen");
  assert.match(source, /walkToCarBtn\.style\.display = wiz\.mode === "walk" && !roadsterOnCarrier \? "" : "none"/, "Kävele autolle näkyy kävelytilassa");
  // Komentopainike: kapealla "✦ Toimi" (kiinni) / "✕ Sulje" (auki), leveällä "☰ Valikko".
  assert.match(source, /menuBtn\.textContent = !narrowLayout \? "☰ Valikko" : \(drawerOpen \? "✕ Sulje" : "✦ Toimi"\);/);
  // Valinta sulkee laatikon — paitsi ohjaamon pitonapit (kääntö/koukku).
  assert.match(source, /document\.querySelector\("#actions"\)\?\.addEventListener\("click"/);
  assert.match(source, /\["wizardSlewLeftBtn", "wizardSlewRightBtn", "wizardHookUpBtn", "wizardHookDownBtn"\]\.includes\(btn\.id\)\) return;/);
  // Diagissa näkyvät valikon toiminnot.
  assert.match(source, /actionMenu: karttapohjaActionMenuItems\(/);
  const html = readFileSync(resolve(root, "experiments/astral-graphics-chase01/karttapohja.html"), "utf8");
  // Vetolaatikko on ALAREUNAN laatikko (kiinteä, täysleveys, max 55vh),
  // z-index 140 apuikkunan (130) yläpuolella; tausta 135 himmentää.
  assert.ok(html.includes('id="wizardWalkToCarBtn"'), "HTML:ssä on Kävele autolle -painike");
  assert.match(html, /#actions\{[^}]*position:fixed;left:0;right:0;bottom:calc\(max\(12px, env\(safe-area-inset-bottom\)\) \+ 124px\);z-index:140;max-height:55vh/);
  assert.match(html, /#drawerBackdrop\{[^}]*z-index:135\}/);
  // Kapealla laatikot litistyvät yhteen ruudukkoon (display:contents).
  assert.match(html, /#actions \.ctrl-box\{display:contents\}/);
  assert.match(html, /#actions \.ctrl-box-body\{display:contents\}/);
  assert.doesNotMatch(html, /#actions \.ctrl-box-body #chars/);
  // 390 px: kaksi saraketta, kohde on #actions (ei vanha .ctrl-box).
  assert.match(html, /@media \(max-width:390px\)\{\s*#actions\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)\}/);
});

test("karttapohja-demo: V1:llä törmäys kuten 3.0:lla + portaat/terassi groundYAt:issa", () => {
  const source = readFileSync(demoPath, "utf8");
  // Pyyhkäisty törmäys tuodaan 3.0:n logiikasta; portaat omasta moduulista.
  assert.match(source, /resolveWizardMove.*from\s*"\.\/taikuri-3-0-logic01\.mjs"/);
  assert.match(source, /kirkkoGroundY, kirkkoPortaatAlueella.*from\s*"..\/games\/senatintori-kirkko-portaat01\.mjs"/);
  // V1-haara: moveWizard ja sitten sama tarkistus kuin 3.0:lla
  // (regressio: V1:llä ei ollut törmäystä lainkaan). airborne
  // on mukana (2026-12-23 korjauskierros, kohta C): ilmassa
  // reunasääntö ei ole voimassa, kuten 3.0:llakin.
  assert.match(source, /const resolved = resolveWizardMove\(bx, bz, wiz\.x, wiz\.z, wizardObstacles, \{ groundYAt, stairsAt: kirkkoPortaatAlueella, airborne: wiz\.airborne \}\);/);
  // 3.0:n askel saa maan korkeuden sijainnin mukaan (ei kiinteää 0:aa).
  assert.match(source, /taikuri30Step\(wiz, \{ move: input, run, jump: jumpReq30, action: actionReq \}, dt, \{ groundYAt, stairsAt: kirkkoPortaatAlueella, colliders: wizardObstacles \}\);/);
  assert.match(source, /const dt = Math\.min\(Math\.max\(\(now - wizardLastTick\) \/ 1000, 0\), 0\.1\);/, "taikurin peliaskeleen aika rajataan 100 ms:iin pitkän puhelimen kehystauon jälkeen");
  // groundYAt palauttaa portaiden/terassin korkeuden.
  assert.match(source, /const kirkkoY = kirkkoGroundY\(x, z\);/);
  // Kävelyn korkeus on absoluuttinen (V1 napsautetaan maahan, 3.0 tulee askeleesta).
  assert.match(source, /wiz\.y = groundYAt\(wiz\.x, wiz\.z\);/);
  assert.match(source, /\(wiz\.y \?\? groundYAt\(wiz\.x, wiz\.z\)\)/);
  // Tikkaiden yläpäässä y on tasanteen pinta (ei 0).
  assert.match(source, /wiz\.y = CRANE_PLATFORM\.y;/);
});

test("karttapohja-demo: pelin kehityskierros 1 — jäädytys, koukku, karuselli, yö, äänet, ennätykset", () => {
  const source = readFileSync(demoPath, "utf8");
  const html = readFileSync(resolve(root, "experiments/astral-graphics-chase01/karttapohja.html"), "utf8");
  // 1. Loitsu = jäädytys (vain 3.0): loitsun alkaessa jäädytys-
  // pyyntö peliaskeleeseen; jäähdytys näkyy napissa + HUDissa.
  assert.match(source, /freezeReq = \{ x: wiz\.x, z: wiz\.z \};/, "loitsu asettaa jäädytyspyynnön");
  assert.match(source, /freeze: freezeReq,/, "jäädytys syötetään peliaskeleeseen");
  assert.match(source, /peliFreezeStatus\(peli\)/, "jäähdytys luetaan pelitilasta");
  assert.match(source, /Loitsu \(\$\{freeze\.readyIn\} s\)/, "jäähdytys näkyy loitsunapissa");
  // 2. Havainto: varoitus näkyy reunahehkuna (demo ohjaa opacitya).
  assert.match(source, /dangerGlowEl\.style\.opacity = peli\.warning \? "1" : "0";/, "vaaran reunahehku");
  assert.ok(html.includes('id="dangerGlow"'), "HTML:ssä on #dangerGlow");
  // 3. Koukku: ohjaamossa koukun/kuorman maailmanpaikat peliaskeleeseen.
  assert.match(source, /craneTopPointAt\(\[CRANE_HOOK\.trolleyX \+ craneTrolleyOffsetM, craneHookY, CRANE_HOOK\.trolleyZ\], craneSlew\)/, "koukun maailmanpaikka seuraa kelkan sijaintia");
  assert.match(source, /hookLoadY\(craneHookY\)/, "kuorman korkeus koukusta");
  assert.match(source, /hook: hookWorld \? \{ x: hookWorld\[0\], y: hookWorld\[1\], z: hookWorld\[2\] \} : null,/, "koukku syötetään peliin");
  assert.match(source, /ev\.type === "hookCollected"/, "koukulla kerätty tapahtuma käsitellään");
  // 4. Karuselli herää: pyörivä solmu + valo, nopeus/valot edistymisestä.
  assert.match(source, /new Babylon\.TransformNode\("karttapohja-carousel", scene\)/, "karusellin pyörivä solmu");
  assert.match(source, /carouselNode\.rotation\.y = carouselAngle;/, "karuselli pyörii");
  assert.match(source, /carouselLight\.intensity = peliProgress\(peli\) \* 1\.2;/, "karusellin valo edistymisestä");
  assert.match(source, /carouselAngle \+= peliKaruselliNopeus\(peli\) \* dt;/, "pyörimisnopeus edistymisestä");
  // Korkeat kristallit omina mesheinään (laji on pois eristä).
  assert.match(source, /highCrystalMeshes\.push\(\{ mesh, def \}\)/, "korkeat kristallit omina mesheinään");
  // 5. Äänet: WebAudio-synteesi, avaus ensimmäisestä eleestä, mykistys.
  assert.match(source, /aaniTones, createAani, aaniUnlock, aaniSetMuted, aaniCanPlay.*from\s*"..\/games\/senatintori-aani01\.mjs"/, "äänimoduuli tuodaan");
  assert.match(source, /window\.addEventListener\("pointerdown", ensureAudio\);/, "äänet avautuvat ensimmäisestä kosketuksesta");
  assert.match(source, /playAani\("collected"\)/, "keräysääni");
  assert.match(source, /playAani\("danger"\)/, "vaaraääni");
  assert.match(source, /playAani\("won"\)/, "voittofanfaari");
  assert.ok(html.includes('id="muteBtn"'), "HTML:ssä on #muteBtn");
  assert.match(html, /#muteBtn\{[^}]*min-width:44px;min-height:44px/, "mykistysnappi 44 px");
  // 6. Yötasot + ennätykset + tarina.
  assert.match(source, /peliIsNightLevel\(peli\.level\)/, "yötaso luetaan pelitilasta");
  assert.match(source, /const hour = night \? 23 : 12;/, "yötasolla kello 23, päivällä 12");
  assert.match(source, /dayNight\.setHour\(hour\);/, "yötason kellonaika sovelletaan");
  assert.match(source, /applyPeliNight\(\);/, "yötaso sovelletaan tason vaihtuessa ja latauksessa");
  assert.match(source, /Paras: taso \$\{peli\.records\.bestLevel\} · Voitot: \$\{peli\.records\.wins\}/, "ennätykset näkyvät");
  assert.ok(html.includes("Ajotila: joystickilla ohjaat autoa"), "ajotilan ohje näkyy");
  assert.ok(html.includes('id="gameRecords"'), "HTML:ssä on #gameRecords");
  // Diag: pelin tila numeroina (jäädytys, varoitus, korkeat, yö, ennätykset).
  assert.match(source, /freeze: peliFreezeStatus\(peli\),/, "diag: jäädytys");
  assert.match(source, /warning: peli\.warning,/, "diag: varoitus");
  assert.match(source, /highCrystals: peli\.highCrystals\.map/, "diag: korkeat kristallit");
  assert.match(source, /night: peliIsNightLevel\(peli\.level\),/, "diag: yötaso");
  assert.match(source, /records: peli\.records,/, "diag: ennätykset");
});

test("karttapohja-demo: korjauskierros 2 — selaintarkistuksen 2026-12-23 21:44–22:22 löydökset", () => {
  const source = readFileSync(demoPath, "utf8");
  const html = readFileSync(resolve(root, "experiments/astral-graphics-chase01/karttapohja.html"), "utf8");
  // 1. Kosketusilmoitus ei hävinnyt (~30 min): piiloutuu
  // ajastimella (ei vain askelsilmukan tarkistuksella) + pelin
  // päättyessä / voitettaessa.
  assert.match(source, /peliToastTimer = setTimeout\(\(\) => \{ hidePeliToast\(\); peliToastUntil = 0; peliToastTimer = null; \}, 2600\);/, "ilmoitus piiloutuu ajastimella");
  assert.match(source, /function hidePeliToast\(\) \{\n    const el = document\.querySelector\("#gameToast"\);\n    if \(peliToastTimer\) \{ clearTimeout\(peliToastTimer\); peliToastTimer = null; \}/, "piilotus nollaa ajastimen");
  assert.ok(source.indexOf('} else if (ev.type === "gameOver") {') < source.indexOf("hidePeliToast();\n      showPeliOverlay(\"Peli ohi\""), "ilmoitus pois pelin päättyessä");
  // 2. 3D harmaantui raahauksesta: Babylonin oletus-pan pois
  // päältä + turvaverkko joka askeleella kävelytilassa.
  assert.match(source, /runtime\.camera\.panningSensibility = 0;/, "oletus-pan pois päältä");
  assert.match(source, /const safe = karttapohjaCameraSafety\(\{/, "turvaverkko kutsutaan");
  assert.match(source, /if \(\(wiz\.mode === "walk" \|\| wiz\.mode === "fly" \|\| wiz\.mode === "drive"\) && !povMode && !freeCameraTest\) \{[\s\S]{0,1400}?const safe = karttapohjaCameraSafety\(/, "turvaverkko kävely- ja ajotilassa, ei POV:ssa");
  assert.match(source, /karttapohjaCameraSafety,/, "turvaverkko tuodaan karttamoduulista");
  // 3. Karusellipalautus: majakka 3D:ssä (rengas + pylväs).
  assert.match(source, /Babylon\.MeshBuilder\.CreateTorus\("peli-palautus-rengas", \{ diameter: 4, thickness: 0\.15 \}, scene\)/, "palautusrengas (4 m = palautussäde)");
  assert.match(source, /Babylon\.MeshBuilder\.CreateCylinder\("peli-palautus-pylvas", \{ height: 10, diameter: 1\.2 \}, scene\)/, "palautuspylväs (10 m, 1,2 m — korjauskierros 3: 8 m / 0,5 m piiloutui katon alle)");
  assert.match(source, /ring\.position = new Babylon\.Vector3\(SENATINTORI_PELI_KARUSELLI\.x, 0\.5, SENATINTORI_PELI_KARUSELLI\.z\);/, "rengas karusellin kohdalla");
  // 4. HUD yhdelle riville: tilarivin CSS ei rivitä.
  assert.match(html, /#statusShort\{[^}]*white-space:nowrap;overflow:hidden;text-overflow:ellipsis/, "tilarivi ei rivitä (nowrap + ellipsis)");
  // 6. "Kävele nosturille" valikossa: korjauskierros 5 — nappi
  // on AINA listalla, mistä vain (ei vain kävellessä);
  // käsittelijä palauttaa ensin kävelytilaan (ratikasta /
  // ohjaamosta / tikkailta). Valikon järjestys on
  // valikot01:ssä, testi siellä.
  assert.match(source, /walkToCraneBtn\.style\.display = "";/, "kävely nosturille aina näkyvissä");
  // 7. Hahmo + sijainti latauksen yli: viimeksi pelattu
  // tallentuu vaihdossa + sivun sulkeutuessa; tallennus 5 s
  // välein (ei 5 ms — now on Date.now() millisekunteina).
  assert.match(source, /saveLastCharacter\(window\.localStorage, character\);/, "viimeksi pelattu tallentuu");
  assert.match(source, /window\.addEventListener\("pagehide", \(\) => \{ saveProgress30\(\); saveProgressV1\(\); saveLastCharacter\(window\.localStorage, character\); \}\);/, "viimeksi pelattu tallentuu sivun sulkeutuessa");
  assert.match(source, /if \(now - lastSave30 > 5000\) \{ saveProgress30\(\); lastSave30 = now; \}/, "3.0-tallennus 5 s välein");
  assert.match(source, /if \(now - lastSaveV1 > 5000\) \{ saveProgressV1\(\); lastSaveV1 = now; \}/, "V1-tallennus 5 s välein");
  assert.doesNotMatch(source, /lastSave30 > 5\)/, "ei 5 ms tallennuskynnystä");
  assert.doesNotMatch(source, /lastSaveV1 > 5\)/, "ei 5 ms tallennuskynnystä (V1)");
  // 8. Näppäimistö ilman erillistä klikkausta: canvasilla
  // tabindex + kohdistus latauksessa / kosketuksessa; joystickin
  // pito: ikkunatason pointerup/pointercancel lopettavat vedon.
  assert.ok(html.includes('<canvas id="renderCanvas" tabindex="0"'), "canvasilla tabindex (fokus mahdollinen)");
  assert.match(source, /canvas\.addEventListener\("pointerdown", focusCanvas\);/, "kangas kohdistetaan kosketuksessa");
  assert.match(source, /focusCanvas\(\);/, "kangas kohdistetaan latauksessa");
  assert.match(source, /window\.addEventListener\("pointercancel", onWizardJoyEnd\);/, "joystickin pito katkeaa pointercancelista");
  assert.match(source, /window\.addEventListener\("pointerup", onWizardJoyEnd\);/, "joystickin pito katkeaa pointerupista");
  assert.match(source, /window\.addEventListener\("lostpointercapture", onWizardJoyEnd\);/, "joystickin pito nollautuu myös pointer capture -menetyksessä");
  assert.match(source, /function bindSlewButton\(btn, dir\) \{[\s\S]*?btn\.addEventListener\("lostpointercapture", end\);/, "nosturin kääntönappi vapautuu pointer capture -menetyksessä");
  assert.match(source, /function bindHookButton\(btn, dir\) \{[\s\S]*?btn\.addEventListener\("lostpointercapture", end\);/, "nosturin koukkunappi vapautuu pointer capture -menetyksessä");
  // 10. Diag: paikka + y diag-otsikossa (x, z, y), ei tilarivillä
  // — korjauskierros 4 (Mika 2026-12-24 08:46): pienennetty
  // tunniste on yksi rivi, koordinaatit eivät mahdu siihen.
  // (spellT on null loitsun ulkopuolella, joten ?diag=wizard
  // ei näyttänyt loitsun tilaa lainkaan). Korjauskierros 3
  // (kohta k): avainkentät ensin — stepError, freeze, hookY
  // ja loadY olivat 40-avaimen olion pohjalla.
  assert.match(source, /karttapohjaStatusLine\(\{ fps, extra:/, "tilarivi: FPS + peli, ei koordinaatteja");
  assert.match(source, /stepError: wizardStepError,\n        stepErrorCount: wizardStepErrorCount,\n        freeze: peliFreezeStatus\(peli\),/, "diag: stepError + freeze wizard-olion alussa");
  // 11. Kamera kauemmas taikurista: seurantasäde 6 → 9 m.
  assert.match(source, /const WIZARD_FOLLOW_RADIUS_WALK = 9;/, "seurantasäde 9 m");
});

test("karttapohja-demo: korjauskierros 3 — selaintarkistuksen 2026-12-23 23:07–23:41 löydökset", () => {
  const source = readFileSync(demoPath, "utf8");
  const html = readFileSync(resolve(root, "experiments/astral-graphics-chase01/karttapohja.html"), "utf8");
  // (a) Reititys: 2D-kartan pitkä painallus reititetään A*:lla,
  // ei suoralla viivalla (tasku 17,22).
  assert.match(source, /import \{ createSenatintoriReitti \} from "\.\.\/games\/senatintori-reitti01\.mjs";/, "reititin tuodaan");
  assert.match(source, /const wizardReitti = createSenatintoriReitti\(\{/, "reititin luodaan kirjaston estäjistä");
  assert.match(source, /walkWaypoints = route;/, "reitin välipisteet tallentuvat");
  // (b) Pylväät + rakennukset: lampun pylväät + pysäkkien tolpat
  // kirjastodatasta, okkluusiokatto rajoittaa sädettä
  // (korjauskierros 6, kohta 7 — korvaa kierroksen 3
  // binääriportin, joka snapasi säteen 2 m:iin lampurivillä).
  assert.match(source, /const cameraPoles = wizardObstacles/, "pylväät johdetaan kirjastodatasta");
  assert.match(source, /karttapohjaCameraOcclusionCap\(\{/, "okkluusiokatto tarkistetaan");
  assert.match(source, /if \(cap\) cameraLimit = Math\.min\(cameraFollowTargetRadius, cap\.cap\);/, "katto rajoittaa sädettä");
  // (d) Seurantasäde 6–15 m (tarkistaja mittasi 2–3 m).
  assert.match(source, /\.\.\.\(followWizard \? \{ minRadius: 6, maxRadius: 15 \} : \{\}\)/, "seurannassa säde 6–15 m");
  // (f) Ratikka: nousuetäisyys 4,5 m (lähin ovi 3,70 m laiturin
  // keskeltä) + dt-raja 5 s (tausta kuristi ratikan puoleen nopeuteen).
  assert.match(source, /const BOARD_DISTANCE_M = 4\.5;/, "nousuetäisyys 4,5 m");
  assert.match(source, /const dt = Math\.min\(Math\.max\(\(now - tramLastTick\) \/ 1000, 0\), 5\);/, "ratikan dt-raja 5 s");
  // (g) POV-turvaverkko (kohta g).
  assert.match(source, /karttapohjaPovCameraClamp\(\{/, "POV-kohde rajataan");
  // (h) Pelin vihje omassa elementissään (ei statusrivin ellipsis).
  assert.ok(html.includes('<div id="gameHint"></div>'), "#gameHint HTML:ssä");
  assert.match(source, /if \(gameHint\) gameHint\.textContent = peliHudHint\(peli, \{ x: wiz\.x, z: wiz\.z \}\);/, "vihje kirjoitetaan #gameHint:iin");
  // (i) Jäädytys: valkoinen jäärengas + timantti (sininen vartalo
  // ei erottunut sinisten ihmisten joukossa).
  assert.match(source, /const iceRing = Babylon\.MeshBuilder\.CreateTorus\(`peli-ihminen-\$\{i\}-jaati`/, "jäädytysrengas luodaan");
  assert.match(source, /const iceGem = Babylon\.MeshBuilder\.CreatePolyhedron\(`peli-ihminen-\$\{i\}-jaatimantti`/, "jäädytystimantti luodaan");
  assert.match(source, /m\.iceRing\.setEnabled\(frozen\);/, "rengas näkyy vain jäädytyksessä");
  assert.match(source, /m\.iceGem\.setEnabled\(frozen\);/, "timantti näkyy vain jäädytyksessä");
  // (j) Näppäimistön fokus: blur tyhjentää näppäimet, mikä
  // tahansa napautus palauttaa fokuksen canvasille.
  assert.match(source, /const resetWalkInput = \(\) => \{\s*wizardWalkControl\.reset\(\);/, "blur tyhjentää yhteisen ohjaustilan");
  assert.match(source, /window\.addEventListener\("blur", resetWalkInput\);/, "ikkunan blur nollaa ohjauksen");
  assert.match(source, /if \(document\.hidden\) resetWalkInput\(\);/, "sivun piiloutuminen nollaa ohjauksen");
  assert.match(source, /const resetWalkInput = \(\) => \{\s*wizardWalkControl\.reset\(\);[\s\S]*?craneSlewButtons = 0;\s*craneHookButtons = 0;/, "blur ja sivun piiloutuminen vapauttavat myös nosturin pitonapit");
  assert.match(source, /document\.addEventListener\("pointerdown", focusCanvas\);/, "napautus palauttaa fokuksen");
  // (k) Diag: avainkentät ensin (x/z/y/mode/character/stepError/
  // freeze/spellT/hookY/loadY/boardable/climbable/cabEnterable).
  const wizardStart = source.indexOf("wizard: wizardRenderer ? {");
  assert.ok(wizardStart !== -1, "wizard-diag löytyy");
  const wizardHead = source.slice(wizardStart, wizardStart + 2600);
  for (const field of ["stepError: wizardStepError", "freeze: peliFreezeStatus(peli)",
    "hookY: Math.round(craneHookY", "loadY: Math.round(hookLoadY(craneHookY",
    "boardable: boardableTram()", "climbable: climbableLadder()", "cabEnterable: cabEnterable()"]) {
    assert.ok(wizardHead.includes(field), `diag: ${field} wizard-olion alussa`);
  }
  assert.ok(wizardHead.indexOf("stepError: wizardStepError") < wizardHead.indexOf("yaw: Math.round(wiz.yaw"),
    "diag: stepError ennen yksityiskohtia (yaw)");
  // (l) Joystickin vastekäyrä kaikissa kulutuspisteissä.
  assert.doesNotMatch(source, /wizardJoyCurved/, "vastekäyrä ei ole enää erillisessä ohjauspolussa");
  assert.match(source, /const sampledAxes = wizardWalkControl\.readAxes\(\);\s*const up = sampledAxes\.y;/, "kiipeäminen käyttää yhteistä pystyakselia");
  assert.match(source, /const sampledAxes = wizardWalkControl\.readAxes\(\);\s*let slew = 0;[\s\S]*?slew = sampledAxes\.x \+ craneSlewButtons;/, "nosturin kääntö käyttää yhteistä vaaka-akselia");
  assert.match(source, /const sampledWalk = wizardWalkControl\.read\(/, "kävely lukee syötteen uudesta puhtaasta ohjaimesta");
  assert.match(source, /runtime\.camera\.getDirection\(new Babylon\.Vector3\(1, 0, 0\)\)/, "oikea suunta luetaan kameran omasta maailmakoordinaatistosta");
  assert.match(source, /const manualMove = sampledWalk\.active && !carrierCraneControl;/, "manuaalinen ohjaus keskeyttää kohdekävelyn, paitsi nostolavan nosturiohjauksessa");
  assert.match(source, /const run = sampledWalk\.run;/, "kävely ja juoksu käyttävät samaa syötenäytettä");
  assert.match(source, /wizardWalkControl\.readAxes\(\)/, "kiipeäminen ja nosturi käyttävät ohjaimen yhteistä akselilukijaa");
  // (c) Majakka: pystyrengas + leijuva oktaedri (pylväs 10 m / 1,2 m).
  assert.match(source, /Babylon\.MeshBuilder\.CreateTorus\("peli-palautus-pystyrengas"/, "pystysuora palautusrengas");
  assert.match(source, /Babylon\.MeshBuilder\.CreatePolyhedron\("peli-palautus-kristalli", \{ type: 1, size: 0\.7 \}, scene\)/, "leijuva palautus-oktaedri");
  assert.match(source, /pillarMat\.alpha = 0\.6;/, "pylväs läpinäkymättömämpi (0,6)");
  // Maan pinnat groundYAt:issa (karusellin lava + patsasjalusta).
  assert.match(source, /const groundSurfaces = wizardObstacles/, "maan pinnat kirjastodatasta");
  assert.match(source, /for \(const s of groundSurfaces\) \{/, "groundYAt lukee pinnat");
});

test("karttapohja-demo: korjauskierros 5 — selaintarkistuksen 2026-12-24 09:50–10:21 löydökset", () => {
  const source = readFileSync(demoPath, "utf8");
  const html = readFileSync(resolve(root, "experiments/astral-graphics-chase01/karttapohja.html"), "utf8");
  // 1. Suojatie + seinät: liukuestin on logiikassa (testi
  // taikuri-3-0-logic01.test.mjs:ssä); demo käyttää
  // pyyhkäistyä törmäystä molemmilla hahmoilla.
  assert.match(source, /resolveWizardMove\(/, "pyyhkäisty törmäys käytössä");
  // 2. Koon palautumistiet ovat karttamoduulissa (testi
  // map01:ssä); demo tuo apurit.
  assert.match(source, /karttapohjaSnapWalkTarget,/, "magneetti tuodaan karttamoduulista");
  assert.match(source, /karttapohjaInvulnerabilityScale,/, "skaalapulssi tuodaan karttamoduulista");
  // 3. 3.0 näkymätön 3D:ssä: vilkkuminen EI enää piilota juurta
  // setEnabled:llä (näytti kuvakaappauksissa siltä kuin 3.0
  // katoaisi kokonaan) — skaalapulssi pitää hänet näkyvissä.
  assert.doesNotMatch(source, /wizardRenderer\.root\.setEnabled\(show\);/, "vilkkuminen ei piilota juurta");
  assert.doesNotMatch(source, /wizardRenderer\.hatRoot\.setEnabled\(show\);/, "vilkkuminen ei piilota hattua");
  assert.match(source, /karttapohjaInvulnerabilityScale\(\{ invulnerable: inv, nowSec \}\)/, "skaalapulssi vilkkumisen tilalla");
  // 4. Ydinsilmukka: napautuskohteen magneetti kristalliin +
  // suuntima samaan pisteeseen; uudelleenkäynnistys aloitukseen.
  assert.match(source, /const snapped = snapCrystals \? karttapohjaSnapWalkTarget\(walkTarget, peli\?\.crystals\) : walkTarget;/, "tavallinen kävely magneetoituu kristalliin, autolle kävely ei");
  assert.match(source, /mapWindow\?\.setBearingTarget\?\.?\(walkTarget\);/, "suuntima seuraa magneettia");
  assert.match(source, /function resetWizardToStart\(\) \{/, "aloituspalautus on");
  assert.match(source, /roadsterState = \{ \.\.\.ROADSTER_START, y: 0, speed: 0 \};[\s\S]{0,250}?wiz\.mode = "walk";/, "aloitus palauttaa enkelin auton viereen jalan");
  assert.match(source, /peli = resetPeli\(\);\n        resetWizardToStart\(\);/, "peli ohi palauttaa sijainnin");
  // 5. Ylätunniste kartan yläpuolella: #hud z 132 > apuikkunan
  // 130, alle vetolaatikon taustan 135 — otsikko klikattavissa
  // kartan päältä, teksti luettavissa.
  assert.match(html, /#hud\{[^}]*z-index:132/, "#hud apuikkunan yläpuolella (132 > 130)");
  // Kamera: säde palautuu kohti min(tavoite, okkluusiokatto)
  // (korjauskierros 6, kohta 7 — korvaa kierroksen 5
  // binääriportin, joka snapasi säteen 2 m:iin lampurivillä
  // eikä palauttanut sitä) + diag-kenttä.
  assert.match(source, /cameraFollowTargetRadius = WIZARD_FOLLOW_RADIUS_WALK;/, "seurannan tavoitesäde 9 m");
  assert.match(source, /karttapohjaCameraOcclusionCap\(\{/, "okkluusiokatto käytössä");
  assert.match(source, /runtime\.camera\.radius \+= \(cameraLimit - runtime\.camera\.radius\) \* 0\.05;/, "säde palautuu kohti min(tavoite, katto)");
  assert.match(source, /cameraRadius: Math\.round\(runtime\.camera\.radius \* 100\) \/ 100,/, "kameran etäisyys diagissa");
  // "Kävele nosturille" aina valikossa, mistä vain.
  assert.match(source, /if \(wiz\.mode === "ride"\) alightTram\(\);/, "nosturille ratikasta");
  assert.match(source, /if \(wiz\.mode === "cab"\) exitCab\(\);/, "nosturille ohjaamosta");
});

// Taikurin mallit vm-hiekkalaatikosta (kuten
// taikuri-render01.test.mjs) — todellisen vaihtopolun ajoa varten.
const demoTestDir = path.dirname(fileURLToPath(import.meta.url));
const demoTestBoardDir = path.join(demoTestDir, "..", "board-source", "board", "liitutaulu");
function loadWizardModelForDemoTest() {
  const el = () => ({
    style: {}, classList: { add() {} }, dataset: {},
    setAttribute() {}, append() {}, appendChild() {}, addEventListener() {},
    querySelector() { return null; },
  });
  const sandbox = {
    console,
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    MutationObserver: class { observe() {} disconnect() {} },
    CustomEvent: class { constructor(type, opts = {}) { this.type = type; this.detail = opts.detail; } },
    document: {
      documentElement: { lang: "fi" },
      readyState: "complete",
      getElementById: () => null,
      createElement: el,
      addEventListener() {},
      dispatchEvent() {},
      querySelector: () => null,
      head: { append() {} },
      body: {},
    },
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  for (const file of ["attachment-d08a.js", "d16zb-magician-model.js", "d16v-magician.js", "d16w-finger-joints.js", "city-d06.js"]) {
    vm.runInContext(readFileSync(path.join(demoTestBoardDir, file), "utf8"), sandbox, { filename: file });
  }
  return {
    A08a: sandbox.AstralAttachmentD08a,
    D16ZB: sandbox.AstralMagicianModelD16ZB,
    D16W: sandbox.AstralMagicianHandsD16W,
    D16V: sandbox.AstralMagicianD16V,
    City: sandbox.AstralCity,
  };
}

test("karttapohja-demo: korjauskierros 6 — Taikuri 3.0:n vaihto: juuri enabled, 118 meshiä scenessä (selaintarkistus 2026-12-24 11:11–11:42)", async () => {
  // Selaintarkistus 2026-12-24 11:11–11:42: 3.0 ei näkynyt 3D:ssä
  // 2 min tarkkailussa eikä kahdessa vaihdossa, vaikka V1 näkyi
  // samassa paikassa heti takaisin vaihdettaessa. Kierroksen 5
  // vilkkumishypoteesi on VÄÄRÄ (kosketusta ei tapahtunut) —
  // tämä testi ajaa demon todellisen vaihtopolun oikealla
  // Babylonilla (NullEngine) ja väittää, että vaihdon jälkeen
  // 3.0:n juuri on enabled, kaikki 118 meshiä ovat scenessä ja
  // paikat äärellisiä. Jos tämä menee läpi, vika ei ole
  // vaihtopolussa/renderöijässä, vaan kamerassa (osa B, bugi 7)
  // tai WebGPU-kohtaisessa renderöinnissä — selaintarkistus
  // ratkaisee, ei uusi koodiarvaus.
  const { Babylon } = await import("./BabylonRuntime.mjs");
  const { NullEngine } = await import("@babylonjs/core/Engines/nullEngine.js");
  const { Scene } = await import("@babylonjs/core/scene.js");
  const { FreeCamera } = await import("@babylonjs/core/Cameras/freeCamera.js");
  const { Vector3 } = await import("@babylonjs/core/Maths/math.vector.js");
  const engine = new NullEngine();
  const scene = new Scene(engine);
  // NullEngine renderöi vain jos scenessä on kamera (sivulla on).
  const camera = new FreeCamera("test-camera", new Vector3(20, 5, 55), scene);
  scene.activeCamera = camera;
  const wizardModel = loadWizardModelForDemoTest();
  assert.ok(Object.values(wizardModel).every(Boolean), "taikurin mallit latautuvat");
  const materials = new Map();
  const wizardMaterial = (color) => {
    const key = color || "#888888";
    if (!materials.has(key)) {
      const m = new Babylon.StandardMaterial("karttapohja-wizard-mat-" + materials.size, scene);
      m.diffuseColor = Babylon.Color3.FromHexString(key);
      m.specularColor = new Babylon.Color3(0, 0, 0);
      m.backFaceCulling = false;
      materials.set(key, m);
    }
    return materials.get(key);
  };
  // Rakennus täsmälleen kuten demossa (rivit ~881–884).
  const rV1 = createWizardRenderer(Babylon, scene, wizardModel, wizardMaterial);
  const parts30 = buildTaikuri30(wizardModel);
  const r30 = createWizardRenderer(Babylon, scene, wizardModel, wizardMaterial, parts30.wizard, { hatRing: true });
  assert.equal(rV1.wizardMeshes.length, 105, "V1: 105 meshiä");
  assert.equal(r30.wizardMeshes.length, 118, "3.0: 118 meshiä");
  assert.equal(parts30.wizard.length, 118, "3.0: 118 osaa");
  // Demon setCharacter30:n (rivi ~1173) tarkka järjestys:
  // lähtevän tallennus ohitetaan (ei localStoragea testissä),
  // sitten root/hatRoot-liput + rabbitRoot pois + renderöijä.
  const switchTo = (is30) => {
    rV1.root.setEnabled(!is30);
    rV1.hatRoot.setEnabled(!is30);
    r30.root.setEnabled(is30);
    r30.hatRoot.setEnabled(is30);
    r30.rabbitRoot.setEnabled(false);
    return is30 ? r30 : rV1;
  };
  // Alku: V1 (kuten demon alkulataus rivit ~1150–1161).
  let current = switchTo(false);
  current.root.position = new Babylon.Vector3(20, 0.06, 46);
  assert.equal(rV1.root.isEnabled(), true, "alussa V1 enabled");
  assert.equal(r30.root.isEnabled(), false, "alussa 3.0 pois");
  // Vaihto 3.0:een + demon synkkauspolku (idle-pose + sync,
  // 120 ruutua kuten selaimessa ~2 s).
  current = switchTo(true);
  current.root.position = new Babylon.Vector3(20, 0.06, 46);
  for (let i = 0; i < 120; i += 1) {
    const live = cloneParts(parts30.wizard);
    idlePose(live);
    current.sync(live);
    scene.render();
  }
  assert.equal(r30.root.isEnabled(), true, "vaihdon jälkeen 3.0:n juuri enabled");
  assert.equal(r30.hatRoot.isEnabled(), true, "vaihdon jälkeen 3.0:n hattu enabled");
  assert.equal(r30.rabbitRoot.isEnabled(), false, "pupu pois päältä");
  assert.equal(rV1.root.isEnabled(), false, "V1 pois päältä vaihdon jälkeen");
  assert.equal(rV1.hatRoot.isEnabled(), false, "V1:n hattu pois päältä");
  const inScene30 = r30.wizardMeshes.map((e) => e.mesh).filter((m) => scene.meshes.includes(m));
  assert.equal(inScene30.length, 118, "3.0:n kaikki 118 meshiä scenessä vaihdon jälkeen");
  let minY = Infinity, maxY = -Infinity;
  for (const { mesh: m } of r30.wizardMeshes) {
    m.computeWorldMatrix(true);
    const p = m.absolutePosition;
    assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z),
      `3.0:n meshin ${m.name} paikka äärellinen`);
    minY = Math.min(minY, p.y);
    maxY = Math.max(maxY, p.y);
  }
  assert.ok(maxY - minY > 1.5 && maxY - minY < 2.0,
    `3.0:n korkeus ~1,72 m, saatiin ${(maxY - minY).toFixed(2)} m`);
  const rootP = r30.root.absolutePosition;
  assert.ok(Math.abs(rootP.x - 20) < 0.01 && Math.abs(rootP.z - 46) < 0.01,
    `3.0:n juuri paikassa (20, 46), saatiin (${rootP.x.toFixed(2)}, ${rootP.z.toFixed(2)})`);
  // Vaihto takaisin V1:een — sama polku toiseen suuntaan.
  current = switchTo(false);
  current.root.position = new Babylon.Vector3(20, 0.06, 46);
  for (let i = 0; i < 10; i += 1) {
    const live = cloneParts(rV1.wizard);
    idlePose(live);
    current.sync(live);
    scene.render();
  }
  assert.equal(rV1.root.isEnabled(), true, "takaisin vaihdettuna V1 enabled");
  assert.equal(r30.root.isEnabled(), false, "takaisin vaihdettuna 3.0 pois");
  assert.equal(r30.wizardMeshes.map((e) => e.mesh).filter((m) => scene.meshes.includes(m)).length, 118,
    "3.0:n meshit yhä scenessä (piilossa, ei tuhottu)");
  engine.dispose();
});

test("karttapohja-demo: korjauskierros 6 — uudelleenyritys, suuntiman tyhjennys, nosturille-kävely, 3.0-diag (selaintarkistus 2026-12-24 11:11–11:42)", () => {
  // HUOM: osa väitteistä on patch-vartijoita — ne FAILAAVAT
  // kunnes koordinaattori laittaa raportin patch-ohjeet (P1,
  // P3, P4) demoon / karttamoduuliin / HTML:ään. Ajonaikainen
  // peliosa menee läpi jo nyt.
  // --- Ajonaikainen osa (peli): peli ohi → resetPeli → uusi peli.
  let s = createPeli();
  s.time = 10; // armahdus ohi, jotta kosketukset osuvat
  const env = { colliders: [], groundYAt: () => 0.06 };
  for (let hit = 0; hit < 3; hit++) {
    s.people[0].x = 3; s.people[0].z = 11;
    s.invulnerableUntil = 0;
    const r = peliStep(s, { wizard: { x: 3, z: 11, y: 0.06 }, active: true, dt: 0.1 }, env);
    s = r.state;
  }
  assert.equal(s.lives, 0, "3 kosketusta vie elämät");
  assert.equal(s.phase, "over", "peli ohi");
  const fresh = resetPeli();
  assert.equal(fresh.lives, 3, "uudelleenyritys palauttaa 3 elämää");
  assert.equal(fresh.level, 1, "uudelleenyritys aloittaa tasolta 1");
  assert.equal(fresh.phase, "play", "uudelleenyritys jatkaa peliä");
  assert.equal(fresh.carried, 0, "uudelleenyritys ei kanna kristalleja");
  assert.equal(fresh.crystals[0].state, "field", "kristalli kentällä");
  // --- Patch-vartijat (demo + karttamoduuli + HTML). ---
  const source = readFileSync(demoPath, "utf8");
  const mapSource = readFileSync(resolve(root, "games/senatintori-karttapohja-map01.mjs"), "utf8");
  const html = readFileSync(resolve(root, "experiments/astral-graphics-chase01/karttapohja.html"), "utf8");
  // P1: diag näyttää 3.0:n meshmäärän / näkyvyyden / sijainnin,
  // jotta seuraava tarkistus näkee ovatko meshit olemassa mutta
  // piilossa vai puuttuvatko ne kokonaan.
  assert.match(source, /wizard30: wizardRenderer30 \? \{/, "diagissa wizard30-kenttä (meshit/näkyvyys/sijainti)");
  // P3a: suuntima tyhjenee uudelleenyrityksessä — setWalkTarget(null)
  // ei riitä (se kutsuu vain setWalking(false)); resetWizardToStart
  // kutsuu kartan clearBearingTargetia, joka on vietävä ulos.
  assert.match(mapSource, /setBearingTarget, clearBearingTarget,/, "karttamoduuli vie clearBearingTargetin ulos");
  const resetStart = source.indexOf("function resetWizardToStart() {");
  assert.ok(resetStart !== -1, "resetWizardToStart on");
  const resetBody = source.slice(resetStart, source.indexOf("function onPeliEvent", resetStart));
  assert.match(resetBody, /mapWindow\?\.clearBearingTarget\?\.?\(\);/, "resetWizardToStart tyhjentää suuntiman");
  // Sama teleportissa: goToNearestStop siirtää taikurin
  // lähimmälle pysäkille, mutta vanha suuntima jäi voimaan —
  // tarkistaja luki sen niin, että "Pysäkille asetti vain
  // suuntiman", vaikka teleportti tapahtui.
  const gotoStart = source.indexOf("function goToNearestStop() {");
  assert.ok(gotoStart !== -1, "goToNearestStop on");
  const gotoBody = source.slice(gotoStart, source.indexOf("function wizardStatusText", gotoStart));
  assert.match(gotoBody, /mapWindow\?\.clearBearingTarget\?\.?\(\);/, "goToNearestStop tyhjentää suuntiman");
  // P3b: uudelleenyritys tallentaa nollatun sijainnin HETI —
  // 5 s tallennusajastin ei riitä (lataus ikkunan sisällä
  // palautti kuolinpaikan elämät 3/3).
  assert.match(source, /peli = resetPeli\(\);\n        resetWizardToStart\(\);\n        hidePeliOverlay\(\);\n        savePeli\(window\.localStorage, peli\);\n        saveProgress30\(\);\n        saveProgressV1\(\);/, "uudelleenyritys tallentaa sijainnin heti (gameOver)");
  // P4a: setWalkTarget asettaa suuntiman AINA, ei vain magneetti-
  // haarassa — (65,69) ei ole kristallin luona, joten vanha
  // suuntima (NW 145 m) jäi voimaan nosturille-kävelyssä.
  assert.match(source, /const routeEndpoint = route\[route\.length - 1\];\n      if \(routeEndpoint !== walkTarget\) \{\n        walkTarget = routeEndpoint;\n      \}\n      try \{ mapWindow\?\.setBearingTarget\?\.?\(walkTarget\); \} catch \{/, "setWalkTarget käyttää reitittimen hyväksymää loppupistettä myös suuntimassa");
  // P4b: "Kävele nosturille" -nappi on Taikuri-laatikossa
  // HTML:ssä — Nosturi-laatikossa se piiloutui laatikon mukana
  // kaukana nosturista, vaikka napin oma display oli "".
  assert.match(html, /data-box="taikuri"[\s\S]*?id="wizardWalkToCraneBtn"[\s\S]*?data-box="ratikka"/, "kävele-nosturille-nappi Taikuri-laatikossa");
  assert.doesNotMatch(html, /data-box="nosturi"[\s\S]*?id="wizardWalkToCraneBtn"/, "kävele-nosturille-nappi ei Nosturi-laatikossa");
});


test("karttapohja-demo: hahmonvaihto säilyttää POV-näkymän piilotuksen", () => {
  const source = readFileSync(demoPath, "utf8");
  const start = source.indexOf("function setCharacter30(id) {");
  const end = source.indexOf("\n  let followWizard", start);
  assert.ok(start !== -1 && end > start, "setCharacter30 löytyy");
  const body = source.slice(start, end);
  assert.match(body, /wizardRendererV1\.root\.setEnabled\(!is30 && !isReaper && !povMode && !hideWizardsForGhostTest\)/,
    "V1 pysyy piilossa POV-tilassa myös hahmonvaihdossa");
  assert.match(body, /wizardRendererV1\.hatRoot\.setEnabled\(!is30 && !isReaper && !povMode && !hideWizardsForGhostTest\)/,
    "V1:n hattu pysyy piilossa POV-tilassa");
  assert.match(body, /wizardRenderer30\.root\.setEnabled\(is30 && !povMode && !hideWizardsForGhostTest\)/,
    "3.0 pysyy piilossa POV-tilassa myös hahmonvaihdossa");
  assert.match(body, /wizardRenderer30\.hatRoot\.setEnabled\(is30 && !povMode && !hideWizardsForGhostTest\)/,
    "3.0:n hattu pysyy piilossa POV-tilassa");
});


test("karttapohja-demo: POV-tilasta poistuminen palauttaa myös hatRootin näkyviin", () => {
  const source = stripComments(readFileSync(demoPath, "utf8"));
  const start = source.indexOf("function setPovMode(on) {");
  const end = source.indexOf("\n  }", start);
  assert.ok(start !== -1 && end > start, "setPovMode löytyy");
  const body = source.slice(start, end);
  assert.match(body, /wizardRenderer\.root\.setEnabled\(false\)/,
    "POV piilottaa hahmon juuren");
  assert.match(body, /wizardRenderer\.hatRoot\.setEnabled\(false\)/,
    "POV piilottaa hatun erikseen");
  assert.match(body, /wizardRenderer\.root\.setEnabled\(!hideWizardsForGhostTest\)/,
    "POV:stä poistuminen palauttaa hahmon juuren");
  assert.match(body, /wizardRenderer\.hatRoot\.setEnabled\(!hideWizardsForGhostTest\)/,
    "POV:stä poistuminen palauttaa hatun näkyviin");
});


test("karttapohja-demo: haamukoe poistaa molemmat taikurit 3D- ja 2D-kartalta", () => {
  const source = stripComments(readFileSync(demoPath, "utf8"));
  const mapSource = stripComments(readFileSync(resolve(root, "games/senatintori-karttapohja-map01.mjs"), "utf8"));
  assert.match(source, /get\("haamukoe"\) === "1"/, "haamukoe käynnistyy URL-parametrilla");
  assert.match(source, /wizardRendererV1\.root\.setEnabled\(character === "taikuri" && !hideWizardsForGhostTest\)/, "V1:n juuri pysyy poissa");
  assert.match(source, /wizardRenderer30\.root\.setEnabled\(character === TAIKURI30_ID && !hideWizardsForGhostTest\)/, "3.0:n juuri pysyy poissa");
  assert.match(source, /reaperRenderer\.root\.setEnabled\(character === REAPER_ID && !hideWizardsForGhostTest\)/, "Viikatemiehen juuri on oletuksena aktiivinen");
  assert.match(source, /let followWizard = !hideWizardsForGhostTest/, "kamera ei seuraa näkymätöntä taikuria");
  assert.match(source, /getWizard:.*hideWizardsForGhostTest.*wiz\.x.*wiz\.z/, "haamukoe estää 2D-kartan taikurimerkin");
  assert.match(mapSource, /if \(w === false\) return null;/, "2D-kartta ei korvaa piilotettua taikuria kameramerkillä");
});


test("karttapohja-demo: vapaa kamera toimii ilman kohdelukkoa", () => {
  const source = stripComments(readFileSync(demoPath, "utf8"));
  const controls = stripComments(readFileSync(resolve(root, "astral-graphics/FreeCameraControls01.mjs"), "utf8"));
  assert.match(source, /get\("vapaakamera"\) === "1"/, "vapaa kameratila käynnistyy URL-parametrilla");
  assert.match(source, /createFreeCameraControls\(\{ canvas, camera: runtime\.camera, Babylon \}\)/, "oma eleohjain liitetään kameraan");
  assert.match(source, /if \(\(wiz\.mode === "walk" \|\| wiz\.mode === "fly" \|\| wiz\.mode === "drive"\) && !povMode && !freeCameraTest\)/, "kävely ja ajotila ohittavat rajat vain vapaan kameran testissä");
  assert.match(source, /let followWizard = !hideWizardsForGhostTest && !freeCameraTest;/, "kamera ei seuraa hahmoa testitilassa");
  assert.match(source, /function stepWizard\(\) \{[\s\S]{0,180}?if \(!wizardRenderer \|\| freeCameraTest\) return;/, "hahmon sijainti ei muutu vapaan kameran testissä");
  assert.match(source, /new Babylon\.FreeCamera\(/, "testitila käyttää aitoa FreeCamera-kameraa");
  assert.match(source, /scene\.activeCamera = freeCamera/, "FreeCamera on scenen aktiivinen kamera");
  assert.match(source, /runtime\.camera = freeCamera/, "runtime käyttää FreeCamera-oliota");
  assert.match(controls, /camera\.position\.addInPlace\(new Babylon\.Vector3\(pan\.x, pan\.y, pan\.z\)\)/, "kahden sormen veto siirtää kameran omaa sijaintia");
  assert.match(controls, /freeCameraDollyDelta\(forward, previous\.distance, next\.distance/, "nipistys erotetaan sormien keskipisteen liikkeestä");
  assert.match(controls, /freeCameraRotateInPlace\(camera, next\.x - previous\.x, next\.y - previous\.y/, "yhden sormen veto muuttaa vain kameran suuntaa");
  assert.doesNotMatch(controls, /camera\.target|camera\.radius|camera\.alpha|camera\.beta/, "ohjain ei käytä kohdepistettä tai orbit-parametreja");
});


test("karttapohja-demo: one angel starts beside the car and has walk, flight, and drive modes", () => {
  const source = stripComments(readFileSync(demoPath, "utf8"));
  const html = readFileSync(resolve(root, "experiments/astral-graphics-chase01/karttapohja.html"), "utf8");
  assert.match(source, /import \{ createAngelRenderer \} from "\.\/AngelCharacter01\.mjs"/);
  assert.match(source, /const reaperRenderer = createAngelRenderer\(Babylon, scene\)/);
  assert.match(source, /mode: "walk"/, "player starts on foot");
  assert.match(source, /const spawn = roadster\.exitPosition\(\)/, "angel spawns outside the parked car");
  assert.match(source, /runtime\.camera\.target = new Babylon\.Vector3\(wiz\.x, wiz\.y \+ 1\.1, wiz\.z\)/, "startup camera follows the angel rather than the car seat");
  assert.match(source, /function toggleAngelFlight\(\)/);
  assert.match(source, /if \(wiz\.mode === "fly"\)/);
  assert.match(source, /stepReaperCharacter\(wiz, \{[\s\S]{0,180}?mode: "fly"/);
  assert.match(source, /roadsterCanEnter\(roadsterState, wiz\)/, "same player can enter the car");
  assert.match(source, /function toggleRoadster\(\)/, "the angel has a car entry/exit transition");
  assert.match(source, /wiz\.mode = "drive"/, "entering the car switches the same player into drive mode");
  assert.match(source, /runtime\.camera\.alpha = roadsterState\.yaw - Math\.PI \/ 2;[\s\S]{0,100}?runtime\.camera\.beta = 1\.12;/, "car entry sets the initial follow angle once");
  assert.match(source, /if \(wiz\.mode === "drive"\) \{[\s\S]{0,300}?cameraFollowTargetRadius = 14;/, "driving preserves the user-adjusted camera angle");
  assert.match(source, /e\.code === "KeyE"[\s\S]{0,120}?toggleRoadster\(\)/, "E key toggles car entry/exit");
  assert.match(source, /vehicleActionBtn\.addEventListener\("click", toggleRoadster\)/, "the visible vehicle button uses the same transition");
  assert.match(html, /id="angelFlightBtn"/);
  assert.match(html, /id="angelRiseBtn"/);
  assert.match(html, /id="angelDescendBtn"/);
  const controlsStart = html.indexOf('<div id="controls">');
  const actionsStart = html.indexOf('<div id="actions">');
  const flightControlsStart = html.indexOf('<div id="angelFlightControls"');
  assert.ok(flightControlsStart > controlsStart && flightControlsStart < actionsStart, "flight controls stay outside the hidden action drawer");
  assert.match(html, /#characterSelect\{[^}]*display:none!important/);
  assert.match(source, /show30\("#wizardSpellBtn", is30 && inWalk\)/, "legacy Reaper spell action is hidden for the angel");
  assert.match(source, /show30\("#wizardBowBtn", inWalk && !isReaper\)/, "legacy hood/rat action is hidden for the angel");
  assert.match(source, /collidesAt\(wiz\.x, wiz\.z, wizardObstacles, 0\.32, landingY \?\? WIZARD_GROUND_Y\)/, "landing is blocked inside building colliders");
});

test("karttapohja-demo seats the angel at the wheel and the independent reaper beside her", () => {
  const source = stripComments(readFileSync(demoPath, "utf8"));
  assert.match(source, /createReaperRenderer/);
  assert.match(source, /const reaperPassengerRenderer = createReaperRenderer\(Babylon, scene\)/);
  assert.match(source, /roadster\.passengerSeatPosition\(\)/);
  assert.match(source, /reaperPassengerRenderer\.update\(\{ mode: "passenger" \}\)/);
  const angelSource = readFileSync(resolve(root, "astral-graphics/AngelCharacter01.mjs"), "utf8");
  assert.match(angelSource, /aimArmAt\(leftArm/);
  const roadsterSource = readFileSync(resolve(root, "astral-graphics/TaikuriRoadster01.mjs"), "utf8");
  assert.match(roadsterSource, /steeringWheelPosition/);
  assert.match(roadsterSource, /passengerSeatPosition/);
});


test("karttapohja-demo: angel follows the tram seat and remains visible in the crane cabin", () => {
  const source = stripComments(readFileSync(demoPath, "utf8"));
  assert.match(source, /else if \(wiz\.mode === "ride"\) \{\s*const tram = trams\.find/);
  assert.match(source, /const wp = tramLocalToWorld\(pose, \[wiz\.seat\.x, TRAM_FLOOR_Y, wiz\.seat\.z\]\);/);
  assert.match(source, /reaperRenderer\.root\.position\.set\(wp\[0\], wp\[1\], wp\[2\]\);/);
  assert.match(source, /reaperRenderer\.update\(\{\s*moving: !!wiz\.moving,[\s\S]*?mode: wiz\.mode/);
  assert.match(source, /setPovMode\(false\);\s*updateWizardButtons\(\);\s*\}\s*function completeCabExit[\s\S]*?function exitCab/);
});


test("karttapohja-demo: nosturin ohjaamoon noustaan näkyvällä animaatiolla", () => {
  const source = stripComments(readFileSync(demoPath, "utf8"));
  assert.match(source, /wiz\.mode = "cab-enter";/);
  assert.match(source, /wiz\.cabEntryFrom = \{/);
  assert.match(source, /const duration = 0\.85;/);
  assert.match(source, /const eased = t \* t \* \(3 - 2 \* t\);/);
  assert.match(source, /wiz\.climbPhase = t \* Math\.PI \* 2;/);
  assert.match(source, /wiz\.mode = "cab";\s*wiz\.inCab = true;/);
  assert.match(source, /mode: wiz\.mode === "cab-enter" \? "climb" : wiz\.mode/);
});


test("karttapohja-demo: toimintovalikko näkyy normaalitilassa ja piiloutuu vain auton ajossa", () => {
  const htmlPath = resolve(root, "experiments/astral-graphics-chase01/karttapohja.html");
  const html = readFileSync(htmlPath, "utf8");
  const source = stripComments(readFileSync(demoPath, "utf8"));
  assert.match(html, /#controls\[data-driving="true"\] #menuBtn/);
  assert.match(html, /#controls\[data-driving="true"\] #actions/);
  assert.doesNotMatch(html, /#menuBtn,#muteBtn,#actions,#drawerBackdrop,\.ctrl-box\{display:none!important\}/);
  assert.match(source, /const controls = document\.querySelector\("#controls"\);[\s\S]*?controls\.dataset\.driving = "true"/);
  assert.match(source, /else delete controls\.dataset\.driving/);
});

test("CraneCarrier01: floor, ground lock, rotated coordinates and vehicle fit", () => {
  assert.equal(carrierFloorY(1), CRANE_CARRIER.floorThickness);
  assert.equal(carrierIsGrounded(4), true);
  assert.equal(carrierIsGrounded(4.3), false);
  const pose = { x: 10, z: 20, yaw: Math.PI / 2, floorY: 0.18 };
  const world = carrierLocalToWorld(0, 2, pose);
  assert.ok(Math.abs(world.x - 12) < 1e-9);
  assert.ok(Math.abs(world.z - 20) < 1e-9);
  const local = carrierWorldToLocal(world.x, world.z, pose);
  assert.ok(Math.abs(local.x) < 1e-9);
  assert.ok(Math.abs(local.z - 2) < 1e-9);
  assert.equal(carrierContainsPoint(world.x, world.z, pose, 0.2), true);
  const clamped = carrierClampPoint(100, 100, pose, 0.4);
  assert.equal(carrierContainsPoint(clamped.x, clamped.z, pose, 0.4), true);
  assert.equal(carrierVehicleFits({ x: 10, z: 20, yaw: Math.PI / 2 }, pose), true);
  assert.equal(carrierVehicleFits({ x: 13, z: 20, yaw: Math.PI / 2 }, pose), false);
  assert.equal(carrierVehicleWithinWidth({ x: 13, z: 20, yaw: Math.PI / 2 }, pose), true);
  assert.equal(carrierVehicleWithinWidth({ x: 13, z: 20, yaw: Math.PI / 2 }, pose), true);
  assert.equal(carrierVehicleWithinWidth({ x: 10, z: 20, yaw: 0 }, pose, 0.2), false);
});

test("karttapohja-demo: auto ja Taikuri liittyvät nostolaatikon liikkuvaan alustaan", () => {
  const source = stripComments(readFileSync(demoPath, "utf8"));
  assert.match(source, /const craneCarrierRoot = new Babylon\.TransformNode\("crane-vehicle-carrier", scene\)/);
  assert.match(source, /craneCarrierRoot\.parent = craneTop/);
  assert.match(source, /for \(const m of craneLoadMeshes\) m\.setEnabled\(false\)/);
  assert.match(source, /roadsterState\.y = pose\.floorY/);
  assert.match(source, /driveAxes = \{ \.\.\.axes, x: -axes\.x \}/, "manuaalinen oikealle ohjaaminen kääntää auton oikealle");
  assert.match(source, /carrierVehicleFits\(roadsterState, pose, 0\.05\)/, "auton lavalle kiinnitys sallii pienen reunamarginaalin");
  assert.match(source, /const currentInside = carrierContainsPoint\(roadsterState\.x, roadsterState\.z, pose, 0\)/, "lavan alle jäänyt auto saa ajaa ulos nousevan lavan alta");
  assert.match(source, /roadster\.setPose\(roadsterState, dt, driveAxes\.x\)/, "ohjauspyörän animaatio seuraa korjattua ohjaussuuntaa");
  assert.match(source, /wiz\.onCarrier = roadsterOnCarrier/);
  assert.match(source, /carrierClampPoint\(wiz\.x, wiz\.z, pose, 0\.42\)/);
  assert.match(source, /else if \(\(wiz\.mode === "drive" && roadsterOnCarrier\) \|\| \(wiz\.mode === "walk" && wiz\.onCarrier\)\)/);
  const roadsterSource = readFileSync(resolve(root, "astral-graphics/TaikuriRoadster01.mjs"), "utf8");
  assert.match(roadsterSource, /root\.position\.set\(state\.x,Number\(state\.y\)\|\|0,state\.z\)/);
  assert.match(roadsterSource, /y:\(Number\(state\.y\)\|\|0\)\+local\.y/);
});


test("karttapohja-demo: nostolavan joystick ohjaa nosturin kääntöä ja koukun korkeutta; kelkkasäädin näkyy nostolavalla ja ohjaamossa", () => {
  const source = stripComments(readFileSync(demoPath, "utf8"));
  assert.match(source, /const carrierAxes = wiz\.mode === "walk" \? wizardWalkControl\.readAxes\(\) : \{ x: 0, y: 0 \}/);
  assert.match(source, /const slew = carrierAxes\.x \+ craneSlewButtons/);
  assert.match(source, /carrierAxes\.y \+ craneHookButtons/);
  assert.match(source, /trolleyControl\.style\.display = craneControlsVisible \? "flex" : "none"/);
  assert.match(source, /controls\.dataset\.craneControls = "true"/);
});


test("karttapohja-demo: nostolavan joystick ei samalla kävelytä taikuria", () => {
  const source = stripComments(readFileSync(demoPath, "utf8"));
  assert.match(source, /const carrierCraneControl = wiz\.onCarrier/);
  assert.match(source, /const manualMove = sampledWalk\.active && !carrierCraneControl/);
  assert.match(source, /let input = carrierCraneControl \? \{ x: 0, z: 0 \} : sampledWalk\.move/);
  assert.match(source, /const craneButtonFallback = wiz\.mode === "drive" && roadsterOnCarrier/);
});
