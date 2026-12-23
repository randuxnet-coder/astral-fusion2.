/**
 * Senaatintorin karttapohjan puhelinvalikot — yhdistelmäuudistus
 * (2026-12-23).
 *
 * Kolme kerrosta yhtenä suunnitelmana (Mika 2026-12-23 16:20/16:27,
 * kuvakaappaukset esikatselusta: yläosan tumma infopaneeli vei
 * puolet näytöstä ja Taikuri-laatikko toisen puolen, 3D-näkymä jäi
 * pieneksi kaistaleeksi; toiminnallisuus toimi, sommittelu oli
 * ongelma):
 * 1. Oletus = 3D ensin: kapealla pystynäytöllä näkyvissä vain
 *    joystick, pieni valikkonappi ja yhden rivin tila.
 * 2. Alareunan vetolaatikko: valikkonapista aukeaa laatikko;
 *    sulkeutuu pyyhkäisemällä alas tai napauttamalla ulos.
 * 3. Tiivis ruudukko laatikon sisällä: 2–3 saraketta, kaikki
 *    napit yhdellä näytöllä ilman vieritystä, kohteet ≥ 44 px.
 * Infopaneeli (#hud #panel) on kapealla oletuksena yhden rivin
 * tila; napautus otsikkoon avaa/sulkee. Apuikkuna (2D) ja 3D-mini
 * pysyvät kelluvina kuten ennen; vaihto, kompassi, suuntima ja
 * visualViewport-rajaus säilyvät (mikään paneeli ei saa kadota
 * ruudun ulkopuolelle millään zoomilla).
 *
 * Puhdas moduuli (ei DOMia): demo hoitaa DOMin. Laatikoiden
 * ryhmittely ja näkyvyyssäännöt ovat yhä
 * senatintori-ohjainlaatikot01.mjs:ssä — tämä moduuli ei muuta
 * niitä, vetolaatikko vain sisältää laatikot.
 */

export const KARTTAPOHJA_VALIKOT_PREFS_KEY = "astral.senatintori.karttapohja.valikot.v1";
/** Kapea layout: puhelimen pystymitta (viiteleveydet 360–430 px). */
export const KARTTAPOHJA_VALIKOT_NARROW_MAX_WIDTH = 520;
/** Ruudukon solun vähimmäiskoko (kosketuskohde). */
export const KARTTAPOHJA_VALIKOT_GRID_MIN_PX = 44;
/** Ruudukon rivikorkeus (44 px minimi + rivivara tekstin rivittymiseen). */
export const KARTTAPOHJA_VALIKOT_GRID_ROW_PX = 48;
export const KARTTAPOHJA_VALIKOT_GRID_GAP_PX = 8;
/** Vetolaatikon enimmäiskorkeus (% näkymän korkeudesta). */
export const KARTTAPOHJA_VALIKOT_SHEET_MAX_VH = 55;
/** Pyyhkäisy alas sulkee laatikon, kun veto ylittää tämän. */
export const KARTTAPOHJA_VALIKOT_SWIPE_CLOSE_PX = 60;
/**
 * Toimintovalikon järjestys (Mika 2026-12-23 17:53: taikurin
 * painikkeet toimivat YHDELLÄ komentopainikkeella — "✦ Toimi"
 * avaa valikon, jossa näkyvät vain sillä hetkellä mahdolliset
 * toiminnot). Aina-toiminnot ensin, sitten tilanteen mukaiset
 * (ratikka/nosturi/ohjaamo), hahmonvaihto viimeisenä. Järjestys
 * vastaa KARTTAPOHJA_BOXESin laatikoiden nappijärjestystä
 * (ohjainlaatikot01), jotta esitystavan vaihto (laatikot →
 * yksi valikko) ei sekoita nappien paikkoja; "chars" on
 * hahmonvalinnan div, ei yksittäinen nappi.
 */
export const KARTTAPOHJA_ACTION_MENU_ORDER = Object.freeze([
  "wizardWaveBtn", "wizardJumpBtn", "wizardSpellBtn",
  "wizardBowBtn", "wizardVictoryBtn", "wizardRipaskaBtn",
  "wizardStopBtn", "wizardFollowBtn", "wizardPovBtn",
  "wizardBoardBtn", "wizardAlightBtn",
  // "Kävele nosturille" (korjauskierros 2): nappi oli olemassa
  // (updateWizardButtons näyttää sen kävellessä) mutta puuttui
  // valikon järjestyksestä, joten tarkistaja ei löytänyt sitä
  // "✦ Toimi" -valikosta — eikä nosturia 3D:stä/kartasta.
  "wizardClimbBtn", "wizardWalkToCraneBtn", "wizardCabBtn",
  "wizardSlewLeftBtn", "wizardSlewRightBtn",
  "wizardHookUpBtn", "wizardHookDownBtn",
  "chars",
]);

/**
 * Valikossa näkyvät toiminnot napin display-tiloista (sama
 * lähde kuin laatikoiden näkyvyys: demon updateWizardButtons
 * asettaa jokaisen napin displayn tilanteen mukaan, joten
 * näkyvä nappi = toiminto mahdollinen juuri nyt). "chars"
 * (hahmonvaihto) näkyy aina — demo ei piilota sitä displayllä.
 * Puuttuva avain = nappia ei ole asetettu näkyväksi (piilossa).
 */
export function karttapohjaActionMenuItems(buttonDisplay = {}) {
  const out = [];
  for (const id of KARTTAPOHJA_ACTION_MENU_ORDER) {
    if (id === "chars") { out.push(id); continue; }
    if (buttonDisplay[id] !== undefined && buttonDisplay[id] !== "none") out.push(id);
  }
  return out;
}
/** Vetolaatikon kahvarivi + alareunan täyte (ruudukon sovituksen laskussa). */
export const KARTTAPOHJA_VALIKOT_DRAWER_CHROME_PX = 64;

/**
 * Kapea layout leveyden perusteella (viite: 360–430 px pysty).
 * Leveällä näytöllä vanha asettelu (paneeli kokonaan auki,
 * laatikot #actions-sarakkeessa) säilyy.
 */
export function karttapohjaNarrowLayout(viewport = {}) {
  const width = Number.isFinite(viewport.width) ? viewport.width : 1024;
  return width <= KARTTAPOHJA_VALIKOT_NARROW_MAX_WIDTH;
}

/** Oletustila: laatikko kiinni, paneeli tiivistetty (3D ensin). */
export function karttapohjaValikotDefaults() {
  return { drawerOpen: false, panelExpanded: false };
}

export function readKarttapohjaValikotPrefs(storage) {
  try {
    const raw = storage?.getItem?.(KARTTAPOHJA_VALIKOT_PREFS_KEY);
    if (!raw) return karttapohjaValikotDefaults();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return karttapohjaValikotDefaults();
    return {
      drawerOpen: parsed.drawerOpen === true,
      panelExpanded: parsed.panelExpanded === true,
    };
  } catch {
    return karttapohjaValikotDefaults();
  }
}

export function writeKarttapohjaValikotPrefs(storage, prefs) {
  if (!storage?.setItem) return false;
  try {
    storage.setItem(KARTTAPOHJA_VALIKOT_PREFS_KEY, JSON.stringify({
      drawerOpen: prefs?.drawerOpen === true,
      panelExpanded: prefs?.panelExpanded === true,
    }));
    return true;
  } catch {
    return false;
  }
}

/**
 * Infopaneeli tiivistetty yhdeksi riviksi vain kapealla
 * näytöllä, kun sitä ei ole avattu. Leveällä aina auki.
 */
export function karttapohjaPanelCollapsed({ narrow = false, panelExpanded = false } = {}) {
  return Boolean(narrow && !panelExpanded);
}

/**
 * Ruudukon asettelu: sarakkeet leveydestä (alle 390 px → 2,
 * muuten 3), rivit nappien määrästä. contentHeightPx on
 * kahvarivi + ruudukko + täyte; sheetMaxPx on 55 % näkymän
 * korkeudesta. fits kertoo mahtuvatko kaikki napit yhdelle
 * näytölle ilman vieritystä.
 */
export function karttapohjaGridLayout({ width = 390, height = 740, buttonCount = 0 } = {}) {
  const count = Number.isFinite(buttonCount) && buttonCount > 0 ? Math.floor(buttonCount) : 0;
  const w = Number.isFinite(width) ? width : 390;
  const h = Number.isFinite(height) && height > 0 ? height : 740;
  const columns = count === 0 ? 0 : (w < 390 ? 2 : 3);
  const rows = columns === 0 ? 0 : Math.ceil(count / columns);
  const bodyHeight = rows === 0 ? 0
    : rows * KARTTAPOHJA_VALIKOT_GRID_ROW_PX + (rows - 1) * KARTTAPOHJA_VALIKOT_GRID_GAP_PX;
  const contentHeightPx = rows === 0 ? 0
    : KARTTAPOHJA_VALIKOT_DRAWER_CHROME_PX + bodyHeight;
  const sheetMaxPx = Math.floor((h * KARTTAPOHJA_VALIKOT_SHEET_MAX_VH) / 100);
  return {
    columns,
    rows,
    cellMinPx: KARTTAPOHJA_VALIKOT_GRID_MIN_PX,
    contentHeightPx,
    sheetMaxPx,
    fits: contentHeightPx <= sheetMaxPx,
  };
}

/**
 * Pyyhkäisy alas sulkee vetolaatikon, kun veto ylittää
 * kynnyksen. Ylös- tai sivuveto ei sulje.
 */
export function karttapohjaDrawerSwipeClose({ startY, endY } = {}) {
  if (!Number.isFinite(startY) || !Number.isFinite(endY)) return false;
  return (endY - startY) > KARTTAPOHJA_VALIKOT_SWIPE_CLOSE_PX;
}

/**
 * Yhden rivin tila tiivistettyyn infopaneeliin: FPS + taikurin
 * paikka (+ valinnainen lisä, esim. tila). Puuttuvat arvot
 * näytetään viivana, ei kaaduta. y mukana (korjauskierros 2:
 * otsikko näytti vain (x,z) — terassilla/nosturissa korkeus
 * on olennainen). Rivi ei saa rivittyä (CSS nowrap).
 * Korjauskierros 3: "taikuri"-sana pois — pelkkä koordinaatti
 * (lyhyempi rivi, 886 px:ssä ellipsis söi pelin vihjeen).
 */
export function karttapohjaStatusLine({ fps, x, y, z, extra } = {}) {
  const fpsText = Number.isFinite(fps) ? `${Math.round(fps)} FPS` : "– FPS";
  const xText = Number.isFinite(x) ? x.toFixed(0) : "–";
  const zText = Number.isFinite(z) ? z.toFixed(0) : "–";
  const yText = Number.isFinite(y) ? `, ${y.toFixed(0)}` : "";
  const base = `${fpsText} · (${xText}, ${zText}${yText})`;
  return extra ? `${base} · ${extra}` : base;
}
