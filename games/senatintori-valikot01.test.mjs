/**
 * Senaatintorin karttapohjan puhelinvalikot — node-testit.
 * Puhdas moduuli (ei DOMia, ei selainta). Viiteleveydet
 * 360–430 px (puhelimen pysty).
 */
import test from "node:test";
import assert from "node:assert/strict";
import {
  KARTTAPOHJA_ACTION_MENU_ORDER,
  KARTTAPOHJA_VALIKOT_PREFS_KEY,
  KARTTAPOHJA_VALIKOT_GRID_MIN_PX,
  KARTTAPOHJA_VALIKOT_NARROW_MAX_WIDTH,
  karttapohjaActionMenuItems,
  karttapohjaDrawerSwipeClose,
  karttapohjaGridLayout,
  karttapohjaNarrowLayout,
  karttapohjaPanelCollapsed,
  karttapohjaStatusLine,
  karttapohjaValikotDefaults,
  readKarttapohjaValikotPrefs,
  writeKarttapohjaValikotPrefs,
} from "./senatintori-valikot01.mjs";
import {
  KARTTAPOHJA_BOXES,
  karttapohjaBoxesVisible,
} from "./senatintori-ohjainlaatikot01.mjs";

function stubStorage() {
  const data = {};
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
    data,
  };
}

test("valikot: kapea layout puhelimen pystyleveyksillä, leveä ei", () => {
  assert.equal(KARTTAPOHJA_VALIKOT_NARROW_MAX_WIDTH, 520);
  for (const width of [360, 390, 400, 430, 520]) {
    assert.equal(karttapohjaNarrowLayout({ width, height: 740 }), true, `leveys ${width}`);
  }
  for (const width of [521, 768, 1024]) {
    assert.equal(karttapohjaNarrowLayout({ width, height: 740 }), false, `leveys ${width}`);
  }
  assert.equal(karttapohjaNarrowLayout({}), false, "oletus 1024 ei kapea");
  assert.equal(karttapohjaNarrowLayout(), false);
});

test("valikot: oletus on 3D ensin (laatikko kiinni, paneeli tiivistetty)", () => {
  assert.deepEqual(karttapohjaValikotDefaults(), { drawerOpen: false, panelExpanded: false });
  assert.deepEqual(readKarttapohjaValikotPrefs(stubStorage()), { drawerOpen: false, panelExpanded: false });
  assert.deepEqual(readKarttapohjaValikotPrefs(null), { drawerOpen: false, panelExpanded: false });
  assert.deepEqual(readKarttapohjaValikotPrefs(undefined), { drawerOpen: false, panelExpanded: false });
});

test("valikot: prefsit tallentuvat ja palautuvat, viallinen JSON -> oletukset", () => {
  const storage = stubStorage();
  assert.equal(writeKarttapohjaValikotPrefs(storage, { drawerOpen: true, panelExpanded: true }), true);
  assert.deepEqual(readKarttapohjaValikotPrefs(storage), { drawerOpen: true, panelExpanded: true });
  assert.equal(writeKarttapohjaValikotPrefs(null, { drawerOpen: true }), false);
  storage.setItem(KARTTAPOHJA_VALIKOT_PREFS_KEY, "{viallinen");
  assert.deepEqual(readKarttapohjaValikotPrefs(storage), { drawerOpen: false, panelExpanded: false });
  storage.setItem(KARTTAPOHJA_VALIKOT_PREFS_KEY, JSON.stringify({ drawerOpen: "kyllä", panelExpanded: 1 }));
  assert.deepEqual(readKarttapohjaValikotPrefs(storage), { drawerOpen: false, panelExpanded: false });
});

test("valikot: paneeli tiivistetty vain kapealla ja avaamattomana", () => {
  assert.equal(karttapohjaPanelCollapsed({ narrow: true, panelExpanded: false }), true);
  assert.equal(karttapohjaPanelCollapsed({ narrow: true, panelExpanded: true }), false);
  assert.equal(karttapohjaPanelCollapsed({ narrow: false, panelExpanded: false }), false);
  assert.equal(karttapohjaPanelCollapsed({ narrow: false, panelExpanded: true }), false);
  assert.equal(karttapohjaPanelCollapsed({}), false);
});

test("valikot: ruudukko — Taikurin 11 nappia mahtuu 360–430 px ilman vieritystä", () => {
  // 360 px: 2 saraketta, 6 riviä; 430 px: 3 saraketta, 4 riviä.
  const narrow = karttapohjaGridLayout({ width: 360, height: 740, buttonCount: 11 });
  assert.equal(narrow.columns, 2);
  assert.equal(narrow.rows, 6);
  assert.equal(narrow.cellMinPx, KARTTAPOHJA_VALIKOT_GRID_MIN_PX);
  assert.equal(narrow.cellMinPx >= 44, true);
  assert.equal(narrow.fits, true);
  const wide = karttapohjaGridLayout({ width: 430, height: 740, buttonCount: 11 });
  assert.equal(wide.columns, 3);
  assert.equal(wide.rows, 4);
  assert.equal(wide.fits, true);
  // 15 nappia 430 px: 3 saraketta, 5 riviä — mahtuu.
  assert.equal(karttapohjaGridLayout({ width: 430, height: 740, buttonCount: 15 }).fits, true);
});

test("valikot: ruudukko — kaikki laatikot yhtä aikaa eivät mahdu lyhyelle näytölle", () => {
  // 19 nappia (Taikuri 9 + hahmo 2 + Ratikka 2 + Nosturi 6) 390x740:
  // 3 saraketta, 7 riviä, sisältö 448 px > laatikon 407 px — silloin
  // laatikko vierittää (overflow-y), eikä väitä mahtuvansa.
  const all = karttapohjaGridLayout({ width: 390, height: 740, buttonCount: 19 });
  assert.equal(all.columns, 3);
  assert.equal(all.rows, 7);
  assert.equal(all.fits, false);
  assert.equal(all.contentHeightPx > all.sheetMaxPx, true);
  // Tyhjä ruudukko: ei sarakkeita/rivejä, mahtuu.
  assert.deepEqual(
    karttapohjaGridLayout({ width: 390, height: 740, buttonCount: 0 }),
    { columns: 0, rows: 0, cellMinPx: 44, contentHeightPx: 0, sheetMaxPx: 407, fits: true },
  );
});

test("valikot: pyyhkäisy alas sulkee, lyhyt veto ja ylösveto eivät", () => {
  assert.equal(karttapohjaDrawerSwipeClose({ startY: 100, endY: 180 }), true);
  assert.equal(karttapohjaDrawerSwipeClose({ startY: 100, endY: 161 }), true);
  assert.equal(karttapohjaDrawerSwipeClose({ startY: 100, endY: 160 }), false, "tasan kynnys ei sulje");
  assert.equal(karttapohjaDrawerSwipeClose({ startY: 100, endY: 140 }), false);
  assert.equal(karttapohjaDrawerSwipeClose({ startY: 100, endY: 30 }), false);
  assert.equal(karttapohjaDrawerSwipeClose({}), false);
});

test("valikot: yhden rivin tila näyttää FPS:n ja taikurin paikan", () => {
  assert.equal(karttapohjaStatusLine({ fps: 17, x: 6, z: -24 }), "17 FPS · (6, -24)");
  assert.equal(karttapohjaStatusLine({ fps: 17.4, x: 6.2, z: -24.7 }), "17 FPS · (6, -25)");
  assert.equal(
    karttapohjaStatusLine({ fps: 12, x: 0, z: 0, extra: "ohjaamossa" }),
    "12 FPS · (0, 0) · ohjaamossa",
  );
  assert.equal(karttapohjaStatusLine({}), "– FPS · (–, –)");
  // y mukana (korjauskierros 2): otsikko näytti vain (x,z) —
  // terassilla (y 7) / nosturissa korkeus on olennainen.
  assert.equal(karttapohjaStatusLine({ fps: 17, x: -40, y: 7.25, z: -70 }), "17 FPS · (-40, -70, 7)");
  assert.equal(karttapohjaStatusLine({ fps: 17, x: 20, y: 0.06, z: 46 }), "17 FPS · (20, 46, 0)");
  // "taikuri"-sana pois (korjauskierros 3, kohta h): lyhyempi
  // rivi, 886 px:ssä ellipsis söi pelin vihjeen.
  assert.doesNotMatch(karttapohjaStatusLine({ fps: 17, x: 6, z: -24 }), /taikuri/);
});

test("valikot: laatikoiden näkyvyyssäännöt säilyvät (vetolaatikko ei muuta niitä)", () => {
  assert.equal(KARTTAPOHJA_BOXES.length, 3);
  // Tyhjällä displayllä vain Taikuri näkyy.
  assert.deepEqual(karttapohjaBoxesVisible({}), ["taikuri"]);
  // Ratikka ilmestyy, kun sen nappi on näkyvissä; Nosturi samoin.
  assert.deepEqual(
    karttapohjaBoxesVisible({ wizardBoardBtn: "", wizardHookUpBtn: "" }),
    ["taikuri", "ratikka", "nosturi"],
  );
  // Piilotettu nappi ("none") ei tuo laatikkoa näkyviin.
  assert.deepEqual(karttapohjaBoxesVisible({ wizardBoardBtn: "none" }), ["taikuri"]);
});

test("valikot: toimintovalikko — järjestys seuraa laatikoiden järjestystä", () => {
  // Kaikki näkyvissä: tulos on KARTTAPOHJA_ACTION_MENU_ORDER sellaisenaan.
  const all = Object.fromEntries(KARTTAPOHJA_ACTION_MENU_ORDER.filter((id) => id !== "chars").map((id) => [id, ""]));
  assert.deepEqual(karttapohjaActionMenuItems(all), [...KARTTAPOHJA_ACTION_MENU_ORDER]);
  // Tyhjällä displayllä vain hahmonvaihto (chars näkyy aina).
  assert.deepEqual(karttapohjaActionMenuItems({}), ["chars"]);
  assert.deepEqual(karttapohjaActionMenuItems(), ["chars"]);
  // "none" piilottaa, puuttuva avain piilottaa.
  assert.deepEqual(
    karttapohjaActionMenuItems({ wizardJumpBtn: "none", wizardSpellBtn: "" }),
    ["wizardSpellBtn", "chars"],
  );
});

test("valikot: toimintovalikko — 'Kävele nosturille' löytyy valikosta (korjauskierros 2)", () => {
  // Nappi oli olemassa mutta puuttui valikon järjestyksestä,
  // joten tarkistaja ei löytänyt sitä "✦ Toimi" -valikosta.
  const items = karttapohjaActionMenuItems({ wizardWalkToCraneBtn: "", wizardClimbBtn: "none" });
  assert.ok(items.includes("wizardWalkToCraneBtn"), "kävely nosturille valikossa kun nappi näkyvissä");
  // Järjestys: kiipeämisen jälkeen, ohjaamonapin edellä (nosturiryhmä).
  const order = [...KARTTAPOHJA_ACTION_MENU_ORDER];
  assert.ok(order.indexOf("wizardWalkToCraneBtn") > order.indexOf("wizardClimbBtn"));
  assert.ok(order.indexOf("wizardWalkToCraneBtn") < order.indexOf("wizardCabBtn"));
  // Piilossa ("none") ei näy valikossa.
  assert.ok(!karttapohjaActionMenuItems({ wizardWalkToCraneBtn: "none" }).includes("wizardWalkToCraneBtn"));
  // Korjauskierros 3 (kohta e): valikko renderöi LAATIKOT, ei
  // järjestyslistaa — nappi puuttui kaikista laatikoista, joten
  // sitä ei näkynyt kummankaan hahmon valikossa, vaikka se oli
  // järjestyksessä. Nyt Taikuri-laatikossa (navigointitoiminto,
  // kuten "Pysäkille" / wizardStopBtn).
  const taikuri = KARTTAPOHJA_BOXES.find((b) => b.id === "taikuri");
  assert.ok(taikuri.buttonIds.includes("wizardWalkToCraneBtn"),
    "kävely nosturille Taikuri-laatikossa — vetolaatikko näyttää sen");
  // Kiipeämisen luona (tikkaiden juurella) nappi piiloutuu ja
  // "Kiipeä nosturiin" tulee tilalle — valikko näyttää vain
  // toisen kerrallaan.
  assert.ok(!karttapohjaActionMenuItems({ wizardWalkToCraneBtn: "none", wizardClimbBtn: "" }).includes("wizardWalkToCraneBtn"));
  assert.ok(karttapohjaActionMenuItems({ wizardWalkToCraneBtn: "none", wizardClimbBtn: "" }).includes("wizardClimbBtn"));
});

test("valikot: toimintovalikko — perus-tila V1 vs 3.0", () => {
  // V1 kävelyssä (2026-12-23 korjauskierros, kohta C): heilautus
  // + hyppy + kumarrus + pysäytä/seuraa/silmistä + hahmonvaihto.
  // Loitsu/voitontanssi/ripaska ovat 3.0:n — V1:llä ei ole
  // niille klippejä (D16V:ssä on vain wave/bow), joten ne
  // eivät näy V1:llä.
  assert.deepEqual(
    karttapohjaActionMenuItems({ wizardWaveBtn: "", wizardJumpBtn: "", wizardBowBtn: "", wizardStopBtn: "", wizardFollowBtn: "", wizardPovBtn: "" }),
    ["wizardWaveBtn", "wizardJumpBtn", "wizardBowBtn", "wizardStopBtn", "wizardFollowBtn", "wizardPovBtn", "chars"],
  );
  // 3.0 kävelyssä: hyppy + loitsu + emotet, ei heilautusta.
  assert.deepEqual(
    karttapohjaActionMenuItems({
      wizardJumpBtn: "", wizardSpellBtn: "", wizardBowBtn: "", wizardVictoryBtn: "",
      wizardRipaskaBtn: "", wizardStopBtn: "", wizardFollowBtn: "", wizardPovBtn: "",
    }),
    ["wizardJumpBtn", "wizardSpellBtn", "wizardBowBtn", "wizardVictoryBtn", "wizardRipaskaBtn",
      "wizardStopBtn", "wizardFollowBtn", "wizardPovBtn", "chars"],
  );
});

test("valikot: toimintovalikko — tilannekohtaiset toiminnot vain kun mahdollisia", () => {
  const base30 = {
    wizardJumpBtn: "", wizardSpellBtn: "", wizardBowBtn: "", wizardVictoryBtn: "",
    wizardRipaskaBtn: "", wizardStopBtn: "", wizardFollowBtn: "", wizardPovBtn: "",
  };
  // Ratikkaan nousu vain kun boardable.
  const boardable = karttapohjaActionMenuItems({ ...base30, wizardBoardBtn: "" });
  assert.ok(boardable.includes("wizardBoardBtn"), "nousu näkyy kun boardable");
  assert.ok(!boardable.includes("wizardAlightBtn"), "poistuminen ei näy maissa");
  assert.ok(!boardable.includes("wizardClimbBtn"), "kiipeäminen ei näy kaukana tikkaista");
  assert.ok(!boardable.includes("wizardCabBtn"), "ohjaamo ei näy maissa");
  // Kiipeäminen vain tikkaiden luona.
  const climbable = karttapohjaActionMenuItems({ ...base30, wizardClimbBtn: "" });
  assert.ok(climbable.includes("wizardClimbBtn"), "kiipeäminen näkyy tikkaiden luona");
  assert.ok(!climbable.includes("wizardBoardBtn"), "nousu ei näy ilman ratikkaa");
  // Ratikassa (dwell): poistuminen näkyy, nousu ei.
  const onTram = karttapohjaActionMenuItems({ ...base30, wizardAlightBtn: "" });
  assert.ok(onTram.includes("wizardAlightBtn"), "poistuminen näkyy ratikassa");
  assert.ok(!onTram.includes("wizardBoardBtn"), "nousu ei näy ratikassa");
  // Ohjaamossa: kääntö + koukku + ohjaamo, ei hyppyä/loitsua/nousua/kiipeämistä.
  const inCab = karttapohjaActionMenuItems({
    wizardStopBtn: "", wizardFollowBtn: "", wizardPovBtn: "",
    wizardCabBtn: "", wizardSlewLeftBtn: "", wizardSlewRightBtn: "",
    wizardHookUpBtn: "", wizardHookDownBtn: "",
  });
  assert.deepEqual(inCab, ["wizardStopBtn", "wizardFollowBtn", "wizardPovBtn", "wizardCabBtn",
    "wizardSlewLeftBtn", "wizardSlewRightBtn", "wizardHookUpBtn", "wizardHookDownBtn", "chars"]);
});
