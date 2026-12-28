/**
 * Senaatintorin karttapohjan ohjainlaatikot (2026-12-23, vaihe 2b).
 *
 * #actionsin ~15 nappia ryhmitellään tilanteen mukaan nimetyiksi
 * laatikoiksi, etteivät ne ole ryhmittelemätön, ruudun reunaan
 * leikkautuva pino (Mika 2026-12-23 05:29). Napin id + toiminta
 * säilyvät — vain säiliö muuttuu.
 *
 * Laatikot:
 * - Taikuri: heilauta/hyppy/loitsu/emotet/pysäkille/seuraa/
 *   silmistä/hahmo — aina saatavilla, suljettava.
 * - Ratikka: nouse/poistu — vain ratikan luona/kyydissä.
 * - Nosturi: kiipeä/ohjaamo/kääntö/koukku — vain nosturin
 *   luona/ohjaamossa.
 *
 * Tämä moduuli on puhdas (ei DOMia): laatikoiden määritelmät,
 * näkyvyyssäännöt napin display-tiloista + prefsien luku/
 * tallennus. Demo hoitaa DOMin (raahaus, sulkeminen, näkyvyys).
 */

export const KARTTAPOHJA_BOXES_PREFS_KEY = "astral.senatintori.karttapohja.boxes.v1";

/** Laatikoiden määritelmät: id, otsikko, napit, aina näkyvissä? */
export const KARTTAPOHJA_BOXES = Object.freeze([
  Object.freeze({
    id: "taikuri",
    title: "🧙 Taikuri",
    alwaysVisible: true,
    buttonIds: Object.freeze([
      "wizardWaveBtn", "wizardJumpBtn", "wizardSpellBtn",
      "wizardBowBtn", "wizardVictoryBtn", "wizardRipaskaBtn",
      "wizardStopBtn", "wizardWalkToCarBtn", "wizardWalkToCraneBtn", "wizardFollowBtn", "wizardPovBtn",
    ]),
    // Hahmonvalinta (#chars: charV1Btn/char30Btn) kuuluu
    // Taikuri-laatikkoon — se on div, ei yksittäinen nappi.
    extraIds: Object.freeze(["chars"]),
  }),
  Object.freeze({
    id: "ratikka",
    title: "🚋 Ratikka",
    alwaysVisible: false,
    buttonIds: Object.freeze(["wizardBoardBtn", "wizardAlightBtn"]),
    extraIds: Object.freeze([]),
  }),
  Object.freeze({
    id: "nosturi",
    title: "🏗️ Nosturi",
    alwaysVisible: false,
    buttonIds: Object.freeze([
      "wizardClimbBtn", "wizardCabBtn",
      "wizardSlewLeftBtn", "wizardSlewRightBtn",
      "wizardHookUpBtn", "wizardHookDownBtn",
    ]),
    extraIds: Object.freeze([]),
  }),
]);

/** Kaikki laatikoiden napit + lisät (tarkistus: jokainen #actionsin lapsi kuuluu johonkin laatikkoon). */
export function karttapohjaBoxButtonIds() {
  const ids = [];
  for (const box of KARTTAPOHJA_BOXES) ids.push(...box.buttonIds, ...box.extraIds);
  return ids;
}

/**
 * Laatikon näkyvyys napin display-tiloista (samat ehdot kuin
 * updateWizardButtonsin display:none-logiikka — tätä kutsutaan
 * sen jälkeen, joten näkyvä nappi = laatikko ajankohtainen).
 * buttonDisplay: { [buttonId]: "none" | "" | ... }.
 * Taikuri näkyy aina; muut vain kun vähintään yksi niiden
 * napeista on näkyvissä.
 */
export function karttapohjaBoxVisible(box, buttonDisplay = {}) {
  if (box.alwaysVisible) return true;
  // Puuttuva avain = nappia ei ole asetettu näkyväksi (piilossa),
  // ei "näkyvä" — undefined !== "none" olisi väärä tulkinta.
  return box.buttonIds.some((id) => buttonDisplay[id] !== undefined && buttonDisplay[id] !== "none");
}

/** Näkyvät laatikot id-luettelona (diagia varten). */
export function karttapohjaBoxesVisible(buttonDisplay = {}) {
  return KARTTAPOHJA_BOXES.filter((box) => karttapohjaBoxVisible(box, buttonDisplay)).map((box) => box.id);
}

/**
 * Laatikon tila prefseissä: { [boxId]: { collapsed, left, top } }.
 * left/top ovat irrotetun (raahatun) laatikon sijainti
 * layout-pikseleinä; ilman niitä laatikko on #actions-sarakkeessa.
 */
export function karttapohjaDefaultBoxPrefs() {
  return {};
}

export function readKarttapohjaBoxPrefs(storage) {
  try {
    const raw = storage?.getItem?.(KARTTAPOHJA_BOXES_PREFS_KEY);
    if (!raw) return karttapohjaDefaultBoxPrefs();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return karttapohjaDefaultBoxPrefs();
    const out = {};
    for (const [id, state] of Object.entries(parsed)) {
      if (!state || typeof state !== "object") continue;
      out[id] = {
        collapsed: !!state.collapsed,
        left: Number.isFinite(state.left) ? state.left : null,
        top: Number.isFinite(state.top) ? state.top : null,
      };
    }
    return out;
  } catch {
    return karttapohjaDefaultBoxPrefs();
  }
}

export function writeKarttapohjaBoxPrefs(storage, prefs) {
  if (!storage?.setItem) return false;
  try {
    storage.setItem(KARTTAPOHJA_BOXES_PREFS_KEY, JSON.stringify(prefs || {}));
    return true;
  } catch {
    return false;
  }
}
