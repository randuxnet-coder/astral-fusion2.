/**
 * Senaatintorin karttapohjan ohjainlaatikot — node-testit.
 * Puhdas moduuli (ei DOMia, ei selainta).
 */
import test from "node:test";
import assert from "node:assert/strict";
import {
  KARTTAPOHJA_BOXES,
  KARTTAPOHJA_BOXES_PREFS_KEY,
  karttapohjaBoxButtonIds,
  karttapohjaBoxVisible,
  karttapohjaBoxesVisible,
  readKarttapohjaBoxPrefs,
  writeKarttapohjaBoxPrefs,
} from "./senatintori-ohjainlaatikot01.mjs";

function stubStorage() {
  const data = {};
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
    data,
  };
}

test("laatikot: kolme laatikkoa, jokainen #actions-nappi kuuluu yhteen", () => {
  assert.deepEqual(KARTTAPOHJA_BOXES.map((b) => b.id), ["taikuri", "ratikka", "nosturi"]);
  assert.deepEqual(karttapohjaBoxButtonIds(), [
    "wizardWaveBtn", "wizardJumpBtn", "wizardSpellBtn",
    "wizardBowBtn", "wizardVictoryBtn", "wizardRipaskaBtn",
    "wizardStopBtn", "wizardWalkToCarBtn", "wizardWalkToCraneBtn", "wizardFollowBtn", "wizardPovBtn", "chars",
    "wizardBoardBtn", "wizardAlightBtn",
    "wizardClimbBtn", "wizardCabBtn",
    "wizardSlewLeftBtn", "wizardSlewRightBtn",
    "wizardHookUpBtn", "wizardHookDownBtn",
  ]);
  // Ei päällekkäisiä nappeja.
  const ids = karttapohjaBoxButtonIds();
  assert.equal(new Set(ids).size, ids.length, "jokainen nappi yhdessä laatikossa");
});

test("näkyvyys: Taikuri aina, Ratikka/Nosturi vain kun nappi näkyvissä", () => {
  const [taikuri, ratikka, nosturi] = KARTTAPOHJA_BOXES;
  const none = {};
  assert.equal(karttapohjaBoxVisible(taikuri, none), true, "Taikuri aina näkyvissä");
  assert.equal(karttapohjaBoxVisible(ratikka, none), false, "Ratikka piilossa ilman nappia");
  assert.equal(karttapohjaBoxVisible(nosturi, none), false, "Nosturi piilossa ilman nappia");
  // Ratikan luona: nousunappi näkyvissä.
  const nearTram = { wizardBoardBtn: "", wizardAlightBtn: "none", wizardClimbBtn: "none" };
  assert.equal(karttapohjaBoxVisible(ratikka, nearTram), true);
  assert.equal(karttapohjaBoxVisible(nosturi, nearTram), false);
  // Kyydissä: poistumisnappi näkyvissä.
  assert.equal(karttapohjaBoxVisible(ratikka, { wizardAlightBtn: "" }), true);
  // Nosturin luona: kiipeämisnappi näkyvissä.
  assert.equal(karttapohjaBoxVisible(nosturi, { wizardClimbBtn: "" }), true);
  // Ohjaamossa: kääntö- ja koukkunapit näkyvissä.
  assert.equal(karttapohjaBoxVisible(nosturi, { wizardSlewLeftBtn: "", wizardHookUpBtn: "" }), true);
  // Diag-lista: vain näkyvät laatikot.
  assert.deepEqual(karttapohjaBoxesVisible(nearTram), ["taikuri", "ratikka"]);
  assert.deepEqual(karttapohjaBoxesVisible({ wizardClimbBtn: "" }), ["taikuri", "nosturi"]);
  assert.deepEqual(karttapohjaBoxesVisible({}), ["taikuri"]);
});

test("prefsit: tallennus/palautus + rikki JSON -> tyhjä", () => {
  const storage = stubStorage();
  assert.deepEqual(readKarttapohjaBoxPrefs(storage), {});
  const prefs = {
    taikuri: { collapsed: true, left: null, top: null },
    nosturi: { collapsed: false, left: 120, top: 300 },
  };
  assert.equal(writeKarttapohjaBoxPrefs(storage, prefs), true);
  assert.deepEqual(readKarttapohjaBoxPrefs(storage), prefs);
  assert.equal(storage.data[KARTTAPOHJA_BOXES_PREFS_KEY], JSON.stringify(prefs));
  // Rikki JSON / väärä tyyppi -> tyhjä, ei kaadu.
  storage.setItem(KARTTAPOHJA_BOXES_PREFS_KEY, "{rikki");
  assert.deepEqual(readKarttapohjaBoxPrefs(storage), {});
  storage.setItem(KARTTAPOHJA_BOXES_PREFS_KEY, "[1,2]");
  assert.deepEqual(readKarttapohjaBoxPrefs(storage), {});
  // Puutteellinen tila: collapsed oletus false, paikka null.
  storage.setItem(KARTTAPOHJA_BOXES_PREFS_KEY, JSON.stringify({ ratikka: { left: "x" } }));
  assert.deepEqual(readKarttapohjaBoxPrefs(storage), { ratikka: { collapsed: false, left: null, top: null } });
  // Tyhjä storage -> tyhjä.
  assert.deepEqual(readKarttapohjaBoxPrefs(null), {});
  assert.equal(writeKarttapohjaBoxPrefs(null, prefs), false);
});
