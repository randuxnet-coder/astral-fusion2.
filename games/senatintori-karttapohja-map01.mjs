/**
 * Senaatintori-karttapohjan apuikkuna (vaihe 1).
 *
 * Sama karttapohja, eri näkymä: päänäkymä näyttää kirjaston 3D:nä,
 * tämä ikkuna näyttää saman datan ylhäältä 2D-projektiona
 * (ortografinen, pohjoinen ylös). Pohja on Seikan dragon-map01.mjs
 * (tuotannossa todistettu raahattava/pienennettävä ikkuna + sama
 * D14B-geometria syöttää 3D:n ja 2D:n); koon muutos on uusi
 * vaatimus, jota Seikan ikkunassa ei ole.
 *
 * 2D-näkymä on projektio 3D-geometriasta (x,z-taso), ei erillinen
 * piirretty kartta: pohja esirenderöidään kerran kirjaston
 * faces()-kolmioista offscreen-canvasiin (kerroksittain:
 * pohja / kiskot / puisto, jotta kerrokset voi piilottaa), ja
 * päälle piirretään joka päivityksellä kameramerkki +
 * katselusuunta sekä valinnainen 9×9-ruudukko.
 *
 * Kristalleja ei näytetä tässä ikkunassa (korjauskierros
 * 2026-12-15, kohta 6): data jää kirjastoon, mutta näkymä ei
 * piirrä niitä eikä HUD ilmoita niitä.
 *
 * Ohjaimet (2026-12-23, minikartta): ikkuna näyttää oletuksena
 * VAIN minikartan — pelkkä kartta (~200 px) kompassin ja
 * yhden laajennusnapin kera; ei otsikkoriviä, ei isoja
 * nappeja, ei erillisiä kompassi-/suuntimarivejä.
 * Täysi ohjauspaneeli (otsikko, kerrokset, kameranäkymät,
 * kellonaika, zoom/koko) aukeaa kartan kulman ⤢-napista
 * (sama nappi sulkee takaisin miniksi). Laajennetussa
 * paneelissa kartta ei koskaan kutistu juovaksi eikä rullaa
 * pois (ohjainalue rullaa sisäisesti, canvas min 160 px).
 * Leveällä näytöllä ohjaimet näkyvät yhä hoverissa /
 * kohdistuksessa; kapealla puhelimella hover ei laajenna
 * (kosketus laukaisee mouseenterin, mikä vei kartan).
 * Oletus on aina mini — tallennettua laajennusta ei palauteta
 * latausten yli. Minin koko + sijainti tallentuvat
 * prefseihin (mini2d.width/left/top); oletuskoko 200 px.
 * Minissä ikkunaa raahataan kompassikiekosta (otsikko on
 * piilossa); vaihto tuplanapautuksella karttaan (toimii jo)
 * tai laajennetun paneelin isosta napista.
 *
 * 2D-navigointi (2026-12-23, vaihe 2a): napautus asettaa
 * suuntiman kohteen, pitkä painallus (~500 ms) lähettää
 * taikurin kävelemään kohteeseen (suora linja + seinistä
 * liuku, ei reititystä), veto kartalla siirtää 3D-kameran
 * kohdetta. Ikkuna pysyy näkyvissä myös nipistyszoomilla:
 * sijainti rajataan näkyvään suorakulmioon (visualViewport)
 * joka muutoksessa, eikä sitä voi kadottaa ruudun
 * ulkopuolelle.
 */
import { createSenatintori } from "./astral-world-senatintori01.mjs";
import { KARTTAPOHJA_VALIKOT_NARROW_MAX_WIDTH } from "./senatintori-valikot01.mjs";

export const KARTTAPOHJA_MAP_BOUNDS = Object.freeze({ minX: -165, maxX: 165, minZ: -151, maxZ: 139 });
export const KARTTAPOHJA_MAP_PREFS_KEY = "astral.senatintori.karttapohja.map.v1";
/**
 * Karttacanvasin vähimmäiskorkeus (2026-12-23, minikartta):
 * laajennetussa paneelissa kartta ei saa koskaan kutistua
 * juovaksi (aiempi minimi 48 px). Kapealla pystynäytöllä
 * 160 px on pienin luettava kartta; alle sen paneelin
 * rullattava ohjainalue ottaa vastaan ylivuodon, ei canvas.
 */
export const KARTTAPOHJA_MAP_CANVAS_MIN_HEIGHT = 160;
/**
 * Paneelin vähimmäisleveys laajennettuna (2026-12-23,
 * minikartta): 160 px korkea canvas säilyttää kuvasuhteensa
 * (660×580) vain, jos paneeli on vähintään ~190 px leveä.
 * Mini-tilassa leveys pysyy lukitussa oletuksessa (132 px).
 */
export const KARTTAPOHJA_MAP_EXPANDED_MIN_WIDTH = 190;
// Observatorio (korjauskierros 7, lisäys 2 — Mika 2026-12-16
// 11:14 EET): nosturin kyltti on linkki takaisin observatorioon.
// Kohde on observatorio-sovellus reposta (dist/observatorio/
// index.html), joka tarjoillaan polusta /observatorio/
// (vercel.json: /observatorio -> 308 /observatorio/ ->
// /observatorio/index.html). Suhteellinen polku toimii sekä
// esikatselussa että tuotannossa
// (https://astral-fusion2-alfa.vercel.app/observatorio/).
export const KARTTAPOHJA_OBSERVATORY_URL = "/observatorio/";
export const KARTTAPOHJA_MAP_CANVAS_WIDTH = 660;
export const KARTTAPOHJA_MAP_CANVAS_HEIGHT = 580;

// Kameramerkin koko 2D-kartalla (canvas-pikseleinä, 660×580):
// aiempi 5 px piste + 14 px viiva oli ~1 px näytöllä, kun 150 px
// leveä ikkuna skaalaa canvasin 0,23-kertaiseksi — merkki ei
// erottunut lainkaan. Merkki on nyt varsi + kärki + 7 px piste,
// punainen valkoisella reunalla, ja sen ympärillä puoliläpinäkyvä
// sektori (säde 110 px, kulma 60°), joka erottuu myös vaalealla
// maalla ja vihreällä puistolla.
// Korjauskierros 6, kohta 2: kierrosten 3–5 kolmio (46 px,
// lähes yhtä leveä kuin pitkä, kanta kameran takana) luki
// selaimessa yhä vastakkaisena, vaikka Node-laskenta osoitti
// sen ja sektorin samaan suuntaan kaikissa näkymissä —
// pikkuruinen lähes tasasivuinen kolmio ei vain lue nuolena
// 0,2–0,3-kertaisessa skaalassa. Nyt yksiselitteinen nuoli:
// 6 px varsi kamerapisteestä kärkeen + kapea 24 px kärki
// (20 px leveä, 72 px pitkä) — suunta lukee myös pienenä,
// eikä kärkeä voi sekoittaa kantaan.
export const KARTTAPOHJA_MAP_CAMERA_MARKER = Object.freeze({
  arrowLength: 72,
  arrowHeadLength: 24,
  arrowHeadHalfWidth: 10,
  arrowShaftWidth: 6,
  coneHalfAngle: Math.PI / 6,
  coneRadius: 110,
  coneAlpha: 0.35,
  dotRadius: 7,
  color: "#ff453a",
  outline: "#ffffff",
});

/**
 * Minikartan oletusleveys 200 px (2026-12-23, minikartta-pienennys).
 * Korjauskierros 4b (Mika 2026-12-24 09:17 — "kirjaimellisesti"
 * vapaasti siirrettävä ja kooltaan muunnettava): käyttäjän
 * valitsema leveys palaa latauksessa sellaisenaan — aiempi
 * [132, 280] -rajaus (karttapohjaMiniMapWidth) poistettiin,
 * koska se kumosi käyttäjän koonmuutoksen latauksessa.
 */
export const KARTTAPOHJA_MINI_MAP_DEFAULT_WIDTH = 200;
export const KARTTAPOHJA_TIME_STEP = 0.25;

/**
 * Pyöristä kellonaika liukusäätimen ruudukkoon (0,25 h).
 * Korjauskierros 6, sivuhuomio: automaattikierto eteni
 * 0,0625 h askelin, joten näyttö (tarkka aika, esim. 12:49)
 * ja liukusäätimen nuppi (askeleeseen pyöristetty, 12:45)
 * olivat eri mieltä kierron aikana. Nyt koko kohtaus
 * (demo, apuikkuna, kellotaulu) elää samalla 0,25 h
 * ruudukolla, joten näyttö ≡ nuppi ≡ kohtaus aina.
 */
export function karttapohjaQuantizeHour(hour) {
  if (!Number.isFinite(hour)) return 12;
  return Math.round(clamp(hour, 0, 24) / KARTTAPOHJA_TIME_STEP) * KARTTAPOHJA_TIME_STEP;
}

/**
 * Apuikkunan yläreunan lattia: ylätunnisteen (#hud) alareuna
 * + 8 px. Kapeassa pystyikkunassa tunnisteen teksti rivittyy
 * kolmelle riville ja tunniste kasvaa — lattia mitataan joka
 * rajauksessa, ei vain luonnissa (korjauskierros 6, sivuhuomio).
 */
export function karttapohjaPanelTopFloor(hudBottom, defaultTop) {
  const floor = Number.isFinite(hudBottom) && hudBottom > 0
    ? Math.ceil(hudBottom) + 8
    : (Number.isFinite(defaultTop) ? defaultTop : 0);
  return Math.max(floor, Number.isFinite(defaultTop) ? defaultTop : 0);
}

/**
 * Apuikkunan oletus-top mitattuna ylätunnisteen otsikkorivistä
 * (korjauskierros 6, ylätunniste PARTIAL): tiivistetyn
 * tunnisteen alareuna + 8 px. #title on aina näkyvissä
 * (ensimmäinen rivi, korkeus vakaa), joten sen alareuna +
 * #panelin alapadding (10 px, karttapohja.html) + 8 px väli
 * on tiivistetyn tunnisteen alareuna + 8 — myös silloin kun
 * tunniste on luontihetkellä vielä laajennettu (initValikot
 * ajetaan vasta apuikkunan luonnin jälkeen, joten #hud:n
 * alareunan mittaus antaisi silloin ~600 px). Tulos on
 * layout-pikseleitä (visualViewport-zoomaus huomioitu kuten
 * karttapohjaHudFloorLayoutissa). Ilman mittausta palautuu
 * oletus (KARTTAPOHJA_PANEL_DEFAULT_TOP, 4 px).
 * Perustelu (Mika 2026-12-24 08:46: "täysin ylhäällä, se yksi
 * rivi riittää"): paneeli on kiinni yhden rivin inforivissä —
 * ylhäällä ei ole mitään muuta kuin se rivi; kiinteä 84 px
 * (kierros 4) hylättiin, koska se oli arvaus, ei mittaus.
 * Vain oletus (ei tallennettua sijaintia): käyttäjä vetää
 * paneelin yhä minne vain, myös tunnisteen päälle.
 */
export const KARTTAPOHJA_PANEL_TITLE_BOTTOM_GAP = 18; // alapadding 10 px + 8 px väli
export function karttapohjaPanelDefaultTopFromTitle(titleBottom, defaultTop, visibleRect = null) {
  const rect = visibleRect || { top: 0, scale: 1 };
  const scale = Number.isFinite(rect.scale) && rect.scale > 0 ? rect.scale : 1;
  const top0 = Number.isFinite(rect.top) ? rect.top : 0;
  const fallback = Number.isFinite(defaultTop) ? defaultTop : KARTTAPOHJA_PANEL_DEFAULT_TOP;
  if (!Number.isFinite(titleBottom) || titleBottom <= 0) return fallback;
  const floor = top0 + titleBottom / scale + KARTTAPOHJA_PANEL_TITLE_BOTTOM_GAP;
  return Math.max(Math.ceil(floor), fallback);
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/**
 * Apuikkunan oletus-top (korjauskierros 4b, Mika 2026-12-24 09:17 —
 * "Kun tarkoitin että se apu ikkuna on vapaasti siirrettävä ja
 * muunnettava kooltaan, niin tarkoitin sitä kirjaimellisesti"):
 * aivan ruudun yläreunassa, top = 4. Yhden rivin ylätunniste
 * jää apuikkunan taakse oletuksena — käyttäjä vetää ikkunan
 * pois sen päältä halutessaan. Kierros 4 asetti oletuksen
 * tunnisteen alle (84 px, "inforivin on pysyttävä näkyvissä");
 * Mika korjasi sen kirjaimelliseksi 09:17.
 */
export const KARTTAPOHJA_PANEL_DEFAULT_TOP = 4;

/** Oletuskoko/sijainti (Seikan kartan tapaan: pieni, vasen yläkulma).
 * Korjauskierros 4b: oletuskoko on LUKITTU 200 px (kuten kierros 4)
 * ja top on KARTTAPOHJA_PANEL_DEFAULT_TOP (4, aivan ruudun
 * yläreunassa) — käyttäjän valitsema leveys tallentuu erikseen
 * (mini2d.width) ja palaa sellaisenaan, ilman rajausta.
 * Koko muuttuu yhä vedolla ja Koko-napeilla istunnon aikana.
 * Pienennetty-tila säilyy vain matalassa maisemanäkymässä. */
export function karttapohjaMapDefaultLayout(viewport = {}) {
  const width = Number.isFinite(viewport.width) ? viewport.width : 1024;
  const height = Number.isFinite(viewport.height) ? viewport.height : 768;
  if (width > height && height < 500) return { width: 200, top: KARTTAPOHJA_PANEL_DEFAULT_TOP, minimized: true };
  if (width < 768) return { width: 200, top: KARTTAPOHJA_PANEL_DEFAULT_TOP, minimized: false };
  return { width: 200, top: KARTTAPOHJA_PANEL_DEFAULT_TOP, minimized: false };
}

/**
 * 3D-mini-ikkunan oletuslayout (vaihto 2026-12-23): oikea reuna,
 * aivan ruudun yläreunassa (korjauskierros 4b: sama kirjaimellinen
 * vapaus kuin 2D-apuikkunalla), 16:9. Koko + sijainti muistetaan
 * prefseissä (mini3d) — 3D-minillä ei ole 2D-minin lukittua
 * oletuskokoa (korjauskierros 4, kohta 6 koskee vain 2D-apuikkunaa).
 */
export function karttapohjaDefaultMini3dLayout(viewport = {}) {
  const width = Number.isFinite(viewport.width) ? viewport.width : 1024;
  const w = width < 768 ? 180 : 260;
  return {
    width: w,
    height: Math.round(w * 9 / 16),
    left: Math.max(8, width - w - 8),
    top: KARTTAPOHJA_PANEL_DEFAULT_TOP,
  };
}

/** Rajaa ikkunan sijainti isäntään (ei HUD-varaa tässä näkymässä: yläreuna 4). */
export function karttapohjaMapClampPosition(position = {}, viewport = {}, size = {}) {
  const hostWidth = Number.isFinite(viewport.width) ? viewport.width : 1024;
  const hostHeight = Number.isFinite(viewport.height) ? viewport.height : 768;
  const panelWidth = Number.isFinite(size.width) ? size.width : 132;
  const panelHeight = Number.isFinite(size.height) ? size.height : 220;
  const left = clamp(Number.isFinite(position.left) ? position.left : 8, 4,
    Math.max(4, hostWidth - panelWidth - 4));
  const top = clamp(Number.isFinite(position.top) ? position.top : 64, 4,
    Math.max(4, hostHeight - panelHeight - 4));
  return { left: Math.round(left), top: Math.round(top) };
}

/** Leveyden rajaus poistettu (korjauskierros 4b): käyttäjän
 * koonmuutos (Koko-napit, kahvaveto) ei rajoitu min 100 px /
 * max 40 % isännästä — ikkunasta saa minkä kokoisen vain.
 * Kartta skaalautuu paneelin sisällä. Oletusleveys on yhä
 * lukittu 200 px (KARTTAPOHJA_MINI_MAP_DEFAULT_WIDTH). */

/**
 * Näkyvä suorakulmio (2026-12-23, zoom-bugi): nipistyszoomilla
 * näkyvä alue on vain osa layout-näkymää — `window.innerWidth`
 * on layout-näkymän leveys, ei näkyvän alueen. `visualViewport`
 * kertoo näkyvän alueen layout-pikseleinä: offsetLeft/offsetTop
 * ovat sen vasemman yläkulman paikka layout-koordinaatistossa,
 * width/height näkyvän alueen koko (layout-px) ja scale
 * zoomauskerroin. Ilman visualViewportia (vanha selain, stub)
 * näkyvä = koko layout-näkymä.
 */
export function karttapohjaVisibleRect(view = {}) {
  const vv = view.visualViewport;
  const layoutW = Number.isFinite(view.innerWidth) ? view.innerWidth : 1024;
  const layoutH = Number.isFinite(view.innerHeight) ? view.innerHeight : 768;
  if (vv && Number.isFinite(vv.width) && Number.isFinite(vv.height) && vv.width > 0 && vv.height > 0) {
    return {
      left: Number.isFinite(vv.offsetLeft) ? vv.offsetLeft : 0,
      top: Number.isFinite(vv.offsetTop) ? vv.offsetTop : 0,
      width: vv.width,
      height: vv.height,
      scale: Number.isFinite(vv.scale) && vv.scale > 0 ? vv.scale : 1,
    };
  }
  return { left: 0, top: 0, width: layoutW, height: layoutH, scale: 1 };
}

/**
 * Ylätunnisteen alareuna layout-pikseleinä (2026-12-23, zoom-bugi):
 * getBoundingClientRect palauttaa VISUAALISIA pikseleitä
 * (zoomauskerroin mukana) visuaalisen näkymän yläreunasta —
 * layout-pikseleinä se on näkymän yläreuna + rect/scale.
 * Zoomaamattomana (scale 1, offsetTop 0) sama kuin ennen:
 * rect.bottom + 8.
 */
export function karttapohjaHudFloorLayout(hudBottom, visibleRect = null, defaultTop = 0) {
  const rect = visibleRect || { top: 0, scale: 1 };
  const scale = Number.isFinite(rect.scale) && rect.scale > 0 ? rect.scale : 1;
  const floor = Number.isFinite(hudBottom)
    ? (Number.isFinite(rect.top) ? rect.top : 0) + hudBottom / scale + 8
    : (Number.isFinite(defaultTop) ? defaultTop : 0);
  return Math.max(floor, Number.isFinite(defaultTop) ? defaultTop : 0);
}

/**
 * Rajaa sijainti näkyvään suorakulmioon (4 px marginaali).
 * Jos ikkuna on leveämpi/korkeampi kuin näkyvä alue, vasen/
 * yläreuna jää näkyvän alueen reunaan (otsikkorivi pysyy
 * tavoitettavissa) — ikkunaa ei voi kadottaa ruudun
 * ulkopuolelle.
 */
export function karttapohjaClampIntoVisibleRect(position = {}, size = {}, rect = {}) {
  const w = Number.isFinite(size.width) ? size.width : 132;
  const h = Number.isFinite(size.height) ? size.height : 220;
  const left0 = Number.isFinite(rect.left) ? rect.left : 0;
  const top0 = Number.isFinite(rect.top) ? rect.top : 0;
  const width = Number.isFinite(rect.width) ? rect.width : 1024;
  const height = Number.isFinite(rect.height) ? rect.height : 768;
  const left = clamp(Number.isFinite(position.left) ? position.left : left0,
    left0 + 4, Math.max(left0 + 4, left0 + width - w - 4));
  const top = clamp(Number.isFinite(position.top) ? position.top : top0,
    top0 + 4, Math.max(top0 + 4, top0 + height - h - 4));
  return { left: Math.round(left), top: Math.round(top) };
}

/**
 * Paneelin rajaus: näkyvään suorakulmioon + ylätunnisteen
 * lattian alle ei mennä; jos lattia työntäisi paneelin
 * näkyvän alueen alareunan yli, paneeli jää näkyvän alueen
 * alareunaan (otsikkorivi näkyy yhä). Käyttäjän veto
 * (korjauskierros 4b): vetoa ei rajata lainkaan — sijainti
 * jää siihen minne käyttäjä sen veti, myös osittain ruudun
 * ulkopuolelle / ylätunnisteen päälle. Tiukka rajaus koskee
 * enää vain puhdasta apuria (yksikkötestit); paneeli itse
 * käyttää latausajan palautusta (karttapohjaRecoverPanelPosition).
 */
export function karttapohjaClampPanel(position = {}, size = {}, visibleRect = null, floorTop = 0, opts = {}) {
  if (opts?.userDrag === true) {
    return {
      left: Math.round(Number.isFinite(position.left) ? position.left : 0),
      top: Math.round(Number.isFinite(position.top) ? position.top : 0),
    };
  }
  const rect = visibleRect || { left: 0, top: 0, width: 1024, height: 768, scale: 1 };
  const clamped = karttapohjaClampIntoVisibleRect(position, size, rect);
  const h = Number.isFinite(size.height) ? size.height : 220;
  const top0 = Number.isFinite(rect.top) ? rect.top : 0;
  const height = Number.isFinite(rect.height) ? rect.height : 768;
  let top = Math.max(clamped.top, Number.isFinite(floorTop) ? floorTop : 0);
  const bottomLimit = top0 + height - h - 4;
  if (top > bottomLimit) top = Math.max(top0 + 4, bottomLimit);
  return { left: clamped.left, top: Math.round(top) };
}

/**
 * Latausajan palautus (korjauskierros 4b, Mika 2026-12-24 09:17 —
 * apuikkuna "kirjaimellisesti" vapaasti siirrettävä; korjauskierros 5
 * laajensi ylikokoon): tallennettu sijainti palautetaan oletukseen
 * (left 8, top KARTTAPOHJA_PANEL_DEFAULT_TOP) kahdessa tapauksessa:
 * (1) sijainti on KOKONAAN näkyvän alueen ulkopuolella (paneelin
 * suorakulmio ei leikkaa näkyvää aluetta lainkaan); (2) paneeli on
 * NÄKYVÄÄ ALUETTA SUUREMPI (leveys > näkyvän alueen leveys TAI
 * korkeus > näkyvän alueen korkeus) — valtava paneeli peittäisi
 * taikurin eikä sen nappeihin yltäisi (selaintarkistus
 * 2026-12-24 09:50–10:21: Koko + kasvatti paneelin lähes koko
 * ruudun levyiseksi ja ruudun yli korkeaksi, minkä jälkeen
 * Koko −, Sulje ja Laajenna olivat ruudun ulkopuolella).
 * Osittain näkyvissä oleva, näkyvää aluetta pienempi sijainti —
 * myös osittain ruudun ulkopuolelle vedetty — jää siihen minne
 * käyttäjä sen jätti. Latausajan turva, ei vedon rajoitus:
 * vetoa ei rajata koskaan, eikä tämä funktio koske vedon
 * aikaista sijaintia.
 * Ylikokopalautus on LATAUSAJAN sääntö: istunnon aikainen
 * clampPanelIntoHost kutsuu tätä opts.oversize = false, jotta
 * käyttäjän istunnon aikainen koonmuutos (Koko-napit) ei vedä
 * sijaintia oletukseen kesken kasvattamisen (korjauskierros 4b:
 * kirjaimellinen vapaus istunnossa). Koko palautetaan
 * oletukseen latauspaikassa erikseen (mini2dWidth), sillä tämä
 * apuri palauttaa vain sijainnin.
 * Palautumistiet kadonneelle/ylikokoiselle ikkunalle: lataa sivu
 * uudelleen — kokonaan ulkopuolella oleva tai ylikokoinen
 * sijainti palautuu oletukseen. Osittain näkyvissä olevan
 * ikkunan saa takaisin vetämällä (minissä kompassikiekosta,
 * laajennetussa otsikkorivistä) tai ⟲-napista (kohta b).
 */
export function karttapohjaPanelExceedsVisible({ width, height } = {}, visibleRect = null) {
  const rect = visibleRect || { left: 0, top: 0, width: 1024, height: 768 };
  const vW = Number.isFinite(rect.width) ? rect.width : 1024;
  const vH = Number.isFinite(rect.height) ? rect.height : 768;
  const w = Number.isFinite(width) ? width : 200;
  const h = Number.isFinite(height) ? height : 220;
  return w > vW || h > vH;
}

export function karttapohjaRecoverPanelPosition({ left, top, width, height } = {}, visibleRect = null, defaultPos = {}, opts = {}) {
  const dLeft = Number.isFinite(defaultPos.left) ? defaultPos.left : 8;
  const dTop = Number.isFinite(defaultPos.top) ? defaultPos.top : KARTTAPOHJA_PANEL_DEFAULT_TOP;
  if (!Number.isFinite(left) || !Number.isFinite(top)) return { left: dLeft, top: dTop };
  const rect = visibleRect || { left: 0, top: 0, width: 1024, height: 768 };
  const vLeft = Number.isFinite(rect.left) ? rect.left : 0;
  const vTop = Number.isFinite(rect.top) ? rect.top : 0;
  const vW = Number.isFinite(rect.width) ? rect.width : 1024;
  const vH = Number.isFinite(rect.height) ? rect.height : 768;
  const w = Number.isFinite(width) ? width : 200;
  const h = Number.isFinite(height) ? height : 220;
  const outside = left + w <= vLeft || left >= vLeft + vW || top + h <= vTop || top >= vTop + vH;
  const oversize = opts?.oversize !== false
    && karttapohjaPanelExceedsVisible({ width: w, height: h }, rect);
  if (outside || oversize) return { left: dLeft, top: dTop };
  return { left: Math.round(left), top: Math.round(top) };
}

/**
 * Paneelin yläreunan sovitus #controls-kattoon (korjauskierros 4):
 * jos paneeli ulottuisi #controls-rivin päälle (top + panelHeight
 * > controlsTop − 8), siirrä yläreunaa ylös juuri sen verran että
 * paneeli mahtuu — ei koskaan näkyvän alueen yläreunan (top + 4)
 * yläpuolelle. Jos paneeli mahtuu tai kattoa ei ole mitattu,
 * top palautuu muuttumattomana. Kartta ei saa leikkautua
 * ruudun ulkopuolelle (Mika 2026-12-24 08:45).
 */
export function karttapohjaPanelFitTop({ top, panelHeight, controlsTop, visibleRect = null } = {}) {
  if (!Number.isFinite(top) || !Number.isFinite(panelHeight) || !Number.isFinite(controlsTop)) return top;
  const rect = visibleRect || { top: 0 };
  const top0 = Number.isFinite(rect.top) ? rect.top : 0;
  const limit = controlsTop - 8 - panelHeight;
  if (top <= limit) return top;
  return Math.max(top0 + 4, limit);
}

/**
 * Koko ruudun 2D:n ylä- ja alarajat layout-pikseleinä
 * (2026-12-23, zoom-bugi): #hud:n alareuna ja #controls:n
 * yläreuna ovat getBoundingClientRect-arvoja (visuaalisia px),
 * joten ne jaetaan zoomauskertoimella ja siirretään näkyvän
 * alueen yläreunaan. Zoomaamattomana samat kuin ennen.
 */
export function karttapohjaFullscreenBounds(hudBottom, controlsTop, visibleRect = null) {
  const rect = visibleRect || { left: 0, top: 0, width: 1024, height: 768, scale: 1 };
  const scale = Number.isFinite(rect.scale) && rect.scale > 0 ? rect.scale : 1;
  const top0 = Number.isFinite(rect.top) ? rect.top : 0;
  const height = Number.isFinite(rect.height) ? rect.height : 768;
  const top = Number.isFinite(hudBottom) ? top0 + hudBottom / scale + 8 : top0;
  const bottom = Number.isFinite(controlsTop) ? Math.max(0, height - controlsTop / scale) + 8 : 0;
  return { top: Math.round(top), bottom: Math.round(bottom) };
}

/**
 * #controls-rivin yläreuna layout-pikseleinä (2026-12-23,
 * joystick-korjaus): getBoundingClientRect on visuaalisia px —
 * sama muunnos kuin ylätunnisteen lattialla, mutta ilman +8
 * (katto, ei lattia). null jos mittausta ei ole.
 */
export function karttapohjaControlsTopLayout(controlsTop, visibleRect = null) {
  const rect = visibleRect || { top: 0, scale: 1 };
  const scale = Number.isFinite(rect.scale) && rect.scale > 0 ? rect.scale : 1;
  if (!Number.isFinite(controlsTop)) return null;
  return (Number.isFinite(rect.top) ? rect.top : 0) + controlsTop / scale;
}

/**
 * Mini-paneelin karttacanvasin korkeusraja (2026-12-23,
 * joystick-korjaus + minikartta): paneelin alareuna ei saa
 * mennä #controls-rivin (joystick) päälle. Jos koko paneeli
 * täydellä canvasilla mahtuu paneelin yläreunan (floorTop)
 * ja katon (controls − 8) väliin, null = ei rajausta. Muuten
 * canvasin korkeus, jolla paneeli mahtuu (min 160 px — kartta
 * ei saa koskaan kutistua juovaksi; laajennetussa paneelissa
 * rajausta ei käytetä lainkaan, vaan ohjainalue rullaa);
 * muut rivit eivät kutistu. floorTop on paneelin TODELLINEN
 * yläreuna (korjauskierros 4): oletussijoittelussa lattia,
 * vedetyllä/tallennetulla paneelilla sen todellinen top —
 * lattiasta laskeminen jätti matalan paneelin rajaamatta ja
 * kartta leikkautui ruudun ulkopuolelle (Mika 2026-12-24).
 * panelHeight/canvasHeight ovat mitattuja
 * (mahdollisesti jo rajattuja), canvasFullHeight täyden
 * canvasin korkeus samalla leveydellä (kuvasuhde) — sillä
 * vältetään rajauksen heiluminen: mitattu korkeus rajatulla
 * canvasilla näyttäisi aina mahtuvan.
 */
export function karttapohjaPanelCanvasHeight({ panelHeight, canvasHeight, canvasFullHeight, floorTop = 0, controlsTop = null } = {}) {
  if (!Number.isFinite(panelHeight) || !Number.isFinite(canvasHeight) || !Number.isFinite(controlsTop)) return null;
  const full = Number.isFinite(canvasFullHeight) ? canvasFullHeight : canvasHeight;
  const nonCanvas = panelHeight - canvasHeight;
  const fullPanelHeight = nonCanvas + full;
  const available = controlsTop - 8 - (Number.isFinite(floorTop) ? floorTop : 0);
  if (fullPanelHeight <= available) return null;
  return Math.max(KARTTAPOHJA_MAP_CANVAS_MIN_HEIGHT, Math.round(available - nonCanvas));
}

/**
 * Ohjainten hover/kohdistus-laajennus vain leveällä näytöllä
 * (2026-12-23, minikartta): kapealla puhelimella kosketus
 * laukaisee mouseenterin, jolloin ohjaimet ilmestyivät ja
 * jäivät näkyviin — paneeli kasvoi täyteen ohjauspaneeliksi
 * ja kartta katosi. Kapealla vain ⋯-nappi laajentaa.
 */
export function karttapohjaControlsHoverEnabled({ width } = {}) {
  const w = Number.isFinite(width) ? width : 1024;
  return w > KARTTAPOHJA_VALIKOT_NARROW_MAX_WIDTH;
}

export function karttapohjaWorldToMap(x, z, width, height, bounds = KARTTAPOHJA_MAP_BOUNDS) {
  const fx = (x - bounds.minX) / (bounds.maxX - bounds.minX);
  const fz = (z - bounds.minZ) / (bounds.maxZ - bounds.minZ);
  return { x: clamp(fx, 0, 1) * width, y: clamp(fz, 0, 1) * height };
}

export function karttapohjaMapToWorld(mx, my, width, height, bounds = KARTTAPOHJA_MAP_BOUNDS) {
  return {
    x: bounds.minX + clamp(mx / width, 0, 1) * (bounds.maxX - bounds.minX),
    z: bounds.minZ + clamp(my / height, 0, 1) * (bounds.maxZ - bounds.minZ),
  };
}

/** Kameran katselusuunta kartalla: yaw, jolla heading = (dx, dz). */
export function karttapohjaCameraYaw(position, target) {
  const dx = target[0] - position[0];
  const dz = target[2] - position[2];
  if (Math.hypot(dx, dz) < 1e-9) return 0;
  return Math.atan2(dx, -dz);
}

export function karttapohjaHeading(yaw) {
  return { x: Math.sin(yaw), y: -Math.cos(yaw) };
}

/**
 * Kameran katselusuunta (yaw) Babylon ArcRotateCamera -parametrista
 * alpha. Babylon: position = target + r·(cos α·sin β, cos β,
 * sin α·sin β), joten katselusuunta (target − position) vaakatasossa
 * on (−cos α, −sin α) ja yaw = atan2(−cos α, sin α).
 * Korjauskierros 7, kohta 1: merkki johdetaan tästä, ei
 * johdetusta `position`-vektorista.
 */
export function karttapohjaCameraYawFromAlpha(alpha) {
  return Math.atan2(-Math.cos(alpha), Math.sin(alpha));
}

/**
 * Suuntima taikurista kohteeseen (vaihto 2026-12-23): asteet
 * (0° = pohjoinen, myötäpäivään: itä 90°, etelä 180°, länsi
 * 270°) + etäisyys metreinä (kartan yksikkö = metri, x itään,
 * z etelään). Sama piste → etäisyys 0 m, suuntima 0°.
 */
export function karttapohjaBearing(fromX, fromZ, toX, toZ) {
  const dx = toX - fromX;
  const dz = toZ - fromZ;
  const distanceM = Math.hypot(dx, dz);
  // Sama piste: suuntimaa ei ole — 0° (atan2(0,-0) antaisi 180°).
  if (distanceM < 1e-9) return { degrees: 0, distanceM: 0 };
  const degrees = (Math.atan2(dx, -dz) * 180 / Math.PI + 360) % 360;
  return { degrees, distanceM };
}

/** Yaw (0 = pohjoinen, karttapohjaHeadingin suunta) kompassiasteiksi. */
export function karttapohjaYawToCompassDeg(yaw) {
  return (yaw * 180 / Math.PI + 360) % 360;
}

/**
 * Kävelysuunta (2026-12-23, 2D-navigointi): yksikkövektori
 * taikurista kohteeseen + etäisyys; perillä (< 0,5 m) null,
 * jotta askel pysähtyy eikä taikuri värise kohteen ympärillä.
 */
export const KARTTAPOHJA_WALK_ARRIVE_M = 0.5;
export function karttapohjaWalkDirection(fromX, fromZ, toX, toZ) {
  const dx = toX - fromX;
  const dz = toZ - fromZ;
  const distanceM = Math.hypot(dx, dz);
  if (!Number.isFinite(distanceM) || distanceM < KARTTAPOHJA_WALK_ARRIVE_M) return null;
  return { x: dx / distanceM, z: dz / distanceM, distanceM };
}

/**
 * Kävelykohteen magneetti (korjauskierros 5, kohta d):
 * minikartta on ~200 px 330 m kaupungille, joten napautus
 * kristallitimanttiin voi osua metrejä ohi. Jos kentällä
 * oleva kristalli (state "field") on `radius` metrin
 * sisällä kohteesta, palautetaan lähimmän sellaisen
 * kristallin {x, z}; muuten kohde muuttumattomana (sama
 * viite). Kannettu/palautettu kristalli ei vedä. Taikuri
 * kävelee silloin kristallin luo, niin että 2,5 m
 * keräyssäde laukeaa. Johdotuksen (demon) tekee pääagentti.
 */
export function karttapohjaSnapWalkTarget(target, crystals, radius = 4) {
  if (!target || !Number.isFinite(target.x) || !Number.isFinite(target.z)) return target;
  const r = Number.isFinite(radius) && radius > 0 ? radius : 4;
  const r2 = r * r;
  let best = null;
  let bestD2 = Infinity;
  for (const c of (Array.isArray(crystals) ? crystals : [])) {
    if (!c || c.state !== "field") continue;
    if (!Number.isFinite(c.x) || !Number.isFinite(c.z)) continue;
    const dx = c.x - target.x;
    const dz = c.z - target.z;
    const d2 = dx * dx + dz * dz;
    if (d2 <= r2 && d2 < bestD2) { best = c; bestD2 = d2; }
  }
  if (!best) return target;
  return { x: best.x, z: best.z };
}

/**
 * Haavoittumattomuuden skaalapulssi (korjauskierros 5,
 * kohta e): demon vilkkuminen piilotti aiemmin koko
 * taikurin setEnabled:llä (näytti kuvakaappauksissa
 * "näkymättömältä"); skaalapulssi pitää hänet näkyvissä
 * ja välkkyy silti. 1 kun ei haavoittumaton tai nowSec ei
 * äärellinen; haavoittumattomana 1.0 / 0.92 8 Hz taajuudella.
 * Johdotuksen (demon) tekee pääagentti; tämä on vain apuri.
 */
export function karttapohjaInvulnerabilityScale({ invulnerable, nowSec } = {}) {
  if (!invulnerable) return 1;
  if (!Number.isFinite(nowSec)) return 1;
  return Math.floor(nowSec * 8) % 2 === 0 ? 1 : 0.92;
}

/** Pitkä painallus 2D-kartalla (ms) = kävely kohteeseen; veto alkaa 12 px liikkeestä.
 * 800 ms (2026-12-23, selaintarkistus): 500 ms oli liian lyhyt —
 * harkittu napautus puhelimella kestää helposti yli 500 ms, ja
 * se lähetti taikurin kävelemään vaikka käyttäjä asetti vain
 * suuntiman. 800 ms + näkyvä pidon rengas (alla) erottavat
 * napautuksen ja pitkän painalluksen selvästi. */
export const KARTTAPOHJA_LONG_PRESS_MS = 800;
export const KARTTAPOHJA_DRAG_MOVE_PX = 12;
/**
 * Tuplanapautuksen ikkuna (ms): kaksi napautusta tämän ajan
 * sisällä vaihtaa näkymät. 700 ms (2026-12-23 korjauskierros,
 * kohta D): 500 ms oli liian tiukka — selaintarkistuksen
 * tuplanapautus asetti suuntiman vaihtamisen sijaan (toisen
 * napautuksen väli ylitti ikkunan / dblclick jäi käsittelemättä).
 * Yksi napautus asettaa suuntiman heti, joten ikkunan
 * leventäminen ei viivästytä sitä; kaksi erillistä napautusta
 * 700 ms välein vaihtaa näkymät, mikä on hyväksyttävä.
 */
export const KARTTAPOHJA_DOUBLE_TAP_MS = 700;

/** Pitkän painalluksen eteneminen 0..1 (renkaan täyttö): kulunut aika / kynnys. */
export function karttapohjaHoldProgress(elapsedMs, thresholdMs = KARTTAPOHJA_LONG_PRESS_MS) {
  if (!Number.isFinite(elapsedMs) || !Number.isFinite(thresholdMs) || thresholdMs <= 0) return 0;
  return clamp(elapsedMs / thresholdMs, 0, 1);
}

/** Kompassiasteet 8-suunnan tunnukseksi (N, NE, E, SE, S, SW, W, NW). */
export function karttapohjaCompassLabel(degrees) {
  if (!Number.isFinite(degrees)) return "–";
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const i = Math.round((((degrees % 360) + 360) % 360) / 45) % 8;
  return dirs[i];
}

/**
 * Kameran paikka Babylon ArcRotateCamera -parametreista
 * (alpha/beta/radius/target) — sama kaava, jolla Babylon laskee
 * `position`in `_getViewMatrix`:issa. Palauttaa null, jos
 * arc-parametrit puuttuvat.
 */
export function karttapohjaCameraPositionFromArc(camera) {
  if (!camera || !Number.isFinite(camera.alpha) || !Number.isFinite(camera.beta)
    || !Number.isFinite(camera.radius) || !camera.target) return null;
  const sb = Math.sin(camera.beta), cb = Math.cos(camera.beta);
  return [
    camera.target[0] + camera.radius * Math.cos(camera.alpha) * sb,
    camera.target[1] + camera.radius * cb,
    camera.target[2] + camera.radius * Math.sin(camera.alpha) * sb,
  ];
}

/** Kameran turvaverkon beta-raja: kamera ei horisontin alle. */
export const KARTTAPOHJA_CAMERA_SAFETY_MAX_BETA = Math.PI / 2 - 0.02;

/**
 * Kameran turvaverkko (korjauskierros 2, 2026-12-23): 3D-näkymän
 * raahaus jätti koko 3D:n harmaaksi tyhjiöksi — kohde oli
 * siirtynyt kartan ulkopuolelle (Babylonin oletus-pan, kahden
 * sormen veto, ei rajoja) ja ruudulla oli vain tyhjää tilaa
 * (taustaväri harmaa). Puhdas apuri, demo kutsuu joka
 * askeleella kävelytilassa (ei POV:ssa, jossa katse ylös on
 * beta > π/2): beta ei horisontin alle, säde annettuihin
 * rajoihin, kohde rajataan kartan alueelle (ulkopuolella →
 * taikurin luo). Vapaa katselu kartan sisällä säilyy.
 */
export function karttapohjaCameraSafety({ beta, radius, target, wizard, pov = false, minRadius = 1, maxRadius = 300, bounds = KARTTAPOHJA_MAP_BOUNDS } = {}) {
  const out = {
    beta: Number.isFinite(beta) ? beta : Math.PI / 3,
    radius: Number.isFinite(radius) ? radius : 10,
    target: Array.isArray(target) ? [...target] : [0, 1, 0],
  };
  if (!pov && out.beta > KARTTAPOHJA_CAMERA_SAFETY_MAX_BETA) out.beta = KARTTAPOHJA_CAMERA_SAFETY_MAX_BETA;
  if (out.radius < minRadius) out.radius = minRadius;
  if (out.radius > maxRadius) out.radius = maxRadius;
  if (wizard && Number.isFinite(wizard.x) && Number.isFinite(wizard.z) && bounds) {
    const tx = Math.max(bounds.minX, Math.min(bounds.maxX, out.target[0]));
    const tz = Math.max(bounds.minZ, Math.min(bounds.maxZ, out.target[2]));
    if (tx !== out.target[0] || tz !== out.target[2]) out.target = [wizard.x, out.target[1], wizard.z];
  }
  return out;
}

/**
 * Joystickin vastekäyrä (korjauskierros 3, kohta l): yksi veto
 * liikutti 0 m — lyhyt veto (~0,1–0,2) antoi 0,2–0,4 m/s,
 * eli 6–12 cm 0,3 s vedolla, mikä pyöristyy 0 m:iin.
 * Kuollut alue alle 0,15 → 0; sen yli vaste skaalataan
 * [0,25, 1]:iin, jotta lyhytkin veto liikuttaa taikuria
 * selvästi (0,25 × 2,2 m/s ≈ 0,55 m/s). Puhdas funktio.
 */
export const KARTTAPOHJA_JOYSTICK_DEAD_ZONE = 0.15;
export const KARTTAPOHJA_JOYSTICK_MIN_OUTPUT = 0.25;
export function karttapohjaJoystickResponse(mag) {
  if (!Number.isFinite(mag) || mag <= KARTTAPOHJA_JOYSTICK_DEAD_ZONE) return 0;
  if (mag >= 1) return 1;
  const t = (mag - KARTTAPOHJA_JOYSTICK_DEAD_ZONE) / (1 - KARTTAPOHJA_JOYSTICK_DEAD_ZONE);
  return KARTTAPOHJA_JOYSTICK_MIN_OUTPUT + (1 - KARTTAPOHJA_JOYSTICK_MIN_OUTPUT) * t;
}

/**
 * POV-kameran kohteen rajaus (korjauskierros 3, kohta g):
 * kierroksen 2 turvaverkko ohitti POV:n, ja raahaus harmaannutti
 * näkymän — katse ylös taivaaseen (tasainen harmaa taustaväri)
 * tai kartan ulkopuolelle. Kohde (taikurin silmistä d metrin
 * päässä katselusuuntaan) rajataan: y ≥ 0,3 m, x/z kartan
 * sisälle. Palauttaa rajatun kohteen + tehollisen etäisyyden
 * (lyhenee, jos kohde osuisi rajaan).
 */
export const KARTTAPOHJA_POV_MIN_TARGET_Y = 0.3;
export function karttapohjaPovCameraClamp({ wizard, target, bounds = KARTTAPOHJA_MAP_BOUNDS } = {}) {
  if (!wizard || !Number.isFinite(wizard.x) || !Number.isFinite(wizard.z) || !Array.isArray(target)) return null;
  const wy = Number.isFinite(wizard.y) ? wizard.y : 0;
  const out = [...target];
  if (bounds) {
    out[0] = Math.max(bounds.minX, Math.min(bounds.maxX, out[0]));
    out[2] = Math.max(bounds.minZ, Math.min(bounds.maxZ, out[2]));
  }
  if (!Number.isFinite(out[1]) || out[1] < KARTTAPOHJA_POV_MIN_TARGET_Y) out[1] = KARTTAPOHJA_POV_MIN_TARGET_Y;
  const d = Math.hypot(out[0] - wizard.x, out[1] - wy, out[2] - wizard.z);
  return { target: out, distance: d };
}

/**
 * Kameran ja taikurin välisen pylvään tunnistus (korjauskierros 3,
 * kohta b): lampun pylväs / ratikkapysäkin tolppa peitti taikurin
 * kokonaan. Pylväät ovat katukalusteita (eivät törmääjiä), mutta
 * kamera ei saa jäädä niiden taakse. poles: [{x, z, r, h, y0}]
 * (pystysuora sylinteri, y y0..y0+h; y0 oletus 0 — terassin
 * lamput alkavat y 7,25). Palauttaa ensimmäisen
 * peittävän pylvään + sen kohdan (t 0..1 kamerasta taikuriin),
 * tai null, jos näköyhteys on vapaa.
 */
export function karttapohjaCameraOcclusion({ camera, wizard, poles = [] } = {}) {
  if (!camera || !wizard || !Array.isArray(poles)) return null;
  const cx = camera[0], cy = camera[1], cz = camera[2];
  const wx = wizard.x, wy = Number.isFinite(wizard.y) ? wizard.y : 0, wz = wizard.z;
  if (![cx, cy, cz, wx, wy, wz].every(Number.isFinite)) return null;
  const dx = wx - cx, dy = wy - cy, dz = wz - cz;
  const len2 = dx * dx + dy * dy + dz * dz;
  if (len2 <= 0) return null;
  for (const p of poles) {
    if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.z)) continue;
    const pr = (Number.isFinite(p.r) ? p.r : 0.15) + 0.3; // pylväs + taikurin puolileveys
    const y0 = Number.isFinite(p.y0) ? p.y0 : 0;
    const ph = Number.isFinite(p.h) ? p.h : 4;
    // Lähin piste XZ-tasossa pylvään akselille.
    const t = Math.max(0, Math.min(1, ((p.x - cx) * dx + (p.z - cz) * dz) / (dx * dx + dz * dz)));
    const px = cx + dx * t, pz = cz + dz * t, py = cy + dy * t;
    const distXZ = Math.hypot(px - p.x, pz - p.z);
    if (distXZ < pr && py >= y0 && py <= y0 + ph) return { pole: p, t, distance: distXZ };
  }
  return null;
}

/**
 * Säteen (kamera -> taikuri) leikkaus yhteen laatikkoon (AABB,
 * slab-testi). Palauttaa kohdan t (0..1 kamerasta taikuriin)
 * tai null. Kamera laatikon sisällä: t on ulostulokohta (kamera
 * on siirrettävä laatikon taikurin puolelle, eli säteen on
 * oltava lyhyempi kuin (1 - t) * etäisyys).
 */
function karttapohjaRayBoxT(camera, wizard, box) {
  const cx = camera[0], cy = camera[1], cz = camera[2];
  const d = [wizard.x - cx, wizard.y - cy, wizard.z - cz];
  // t0 on sisäänmeno (voi olla negatiivinen = kamera laatikon
  // sisällä), t1 ulostulo. Alustus -Infinity säilyttää merkin:
  // t0 = 0 hukkaisi tiedon "kamera sisällä" ja palauttaisi 0,
  // jolloin katto ei lyhentäisi sädettä lainkaan (korjauskierros 6).
  let t0 = -Infinity, t1 = 1;
  for (let k = 0; k < 3; k++) {
    const o = [cx, cy, cz][k], dir = d[k];
    const lo = box.min[k], hi = box.max[k];
    if (Math.abs(dir) < 1e-12) {
      if (o < lo || o > hi) return null;
    } else {
      let ta = (lo - o) / dir, tb = (hi - o) / dir;
      if (ta > tb) { const tmp = ta; ta = tb; tb = tmp; }
      if (ta > t0) t0 = ta;
      if (tb < t1) t1 = tb;
      if (t0 > t1) return null;
    }
  }
  if (t1 < 0 || t0 > 1) return null;
  const t = t0 >= 0 ? t0 : t1;
  return (t >= 0 && t <= 1) ? t : null;
}

/**
 * Säteen (kamera -> taikuri) leikkaus laatikkoon (AABB, slab-testi).
 * boxes: [{min:[x,y,z], max:[x,y,z]}] — kirjaston colliderit
 * (kind "building"/"fill-block") tai ratikka laatikkona.
 * Palauttaa lähimmän laatikon + sen kohdan (t 0..1 kamerasta
 * taikuriin) tai null, jos säde ei osu yhteenkään laatikkoon.
 */
export function karttapohjaCameraOcclusionBoxes({ camera, wizard, boxes = [] } = {}) {
  if (!camera || !wizard || !Array.isArray(boxes)) return null;
  const cx = camera[0], cy = camera[1], cz = camera[2];
  const wx = wizard.x, wy = Number.isFinite(wizard.y) ? wizard.y : 0, wz = wizard.z;
  if (![cx, cy, cz, wx, wy, wz].every(Number.isFinite)) return null;
  const w = { x: wx, y: wy, z: wz };
  let best = null;
  for (const b of boxes) {
    if (!b || !Array.isArray(b.min) || !Array.isArray(b.max)) continue;
    const t = karttapohjaRayBoxT(camera, w, b);
    if (t === null) continue;
    if (!best || t < best.t) best = { box: b, t };
  }
  return best;
}

/**
 * Kameran säteen katto (korjauskierros 6, kohta 7): suurin säde,
 * jolla kamera on vielä joka peittävän esteen (pylväs tai
 * rakennus/ratikka-laatikko) taikurin puolella. Palauttaa
 * { cap, t, kind } tai null, jos näköyhteys on vapaa.
 * cap = max(2, (1 - t) * dist - 0,5): (1 - t) * dist on esteen
 * etäisyys taikurista säteen suunnassa, 0,5 m on turvaväli.
 * Rajoittavin este (suurin t, lähimpänä taikuria) voittaa —
 * yhden pylvään t ei riitä, kun välissä on useita esteitä.
 * Kierros 5:n binääriportti ("palauta vain kun pylvästä ei ole
 * välissä") jäädytti säteen 2 m:iin koko okkluusion ajaksi
 * (lampurivi z 33,5: 62 ruutua putkeen, simulaatiotodiste);
 * katto antaa säteen palautua heti kun este väistyy, eikä
 * palautusta estetä lainkaan — se vain rajoittuu katon alle.
 */
/** Kamerasäteen askel: okkluusion katto otetaan käyttöön heti,
 *  jotta kamera ei vietä useita ruutuja seinän sisällä. Vapaassa
 *  näkymässä säde palautuu pehmeästi 5 %/ruutu.
 */
export function karttapohjaCameraRadiusStep(current, target, cap = null) {
  if (!Number.isFinite(current) || !Number.isFinite(target)) return current;
  if (Number.isFinite(cap)) return Math.max(2, Math.min(target, cap));
  return current + (target - current) * 0.05;
}

export function karttapohjaCameraOcclusionCap({ camera, wizard, poles = [], boxes = [] } = {}) {
  if (!camera || !wizard) return null;
  const cx = camera[0], cy = camera[1], cz = camera[2];
  const wx = wizard.x, wy = Number.isFinite(wizard.y) ? wizard.y : 0, wz = wizard.z;
  if (![cx, cy, cz, wx, wy, wz].every(Number.isFinite)) return null;
  const dx = wx - cx, dy = wy - cy, dz = wz - cz;
  const dist = Math.hypot(dx, dy, dz);
  if (dist <= 0) return null;
  let best = null;
  const consider = (t, kind, ref) => {
    if (!Number.isFinite(t) || t < 0 || t > 1) return;
    const cap = Math.max(2, (1 - t) * dist - 0.5);
    if (!best || cap < best.cap) best = { cap, t, kind, ...ref };
  };
  // Pylväät: sama matematiikka kuin karttapohjaCameraOcclusion,
  // mutta kaikki peittävät pylväät käydään läpi (ei ensimmäistä).
  if (Array.isArray(poles)) {
    for (const p of poles) {
      if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.z)) continue;
      const pr = (Number.isFinite(p.r) ? p.r : 0.15) + 0.3;
      const y0 = Number.isFinite(p.y0) ? p.y0 : 0;
      const ph = Number.isFinite(p.h) ? p.h : 4;
      const t = Math.max(0, Math.min(1, ((p.x - cx) * dx + (p.z - cz) * dz) / (dx * dx + dz * dz)));
      const px = cx + dx * t, pz = cz + dz * t, py = cy + dy * t;
      if (Math.hypot(px - p.x, pz - p.z) < pr && py >= y0 && py <= y0 + ph) {
        consider(t, "pole", { pole: p });
      }
    }
  }
  // Laatikot (rakennukset, ratikka): kaikki osuvat käydään läpi —
  // rajoittavin on lähimpänä taikuria oleva (suurin t), ei lähin.
  if (Array.isArray(boxes)) {
    const w = { x: wx, y: wy, z: wz };
    for (const b of boxes) {
      if (!b || !Array.isArray(b.min) || !Array.isArray(b.max)) continue;
      const t = karttapohjaRayBoxT(camera, w, b);
      if (t !== null) consider(t, "box", { box: b });
    }
  }
  return best;
}

/**
 * Merkkiä varten: kameran paikka + katselusuunta (yaw).
 * Arc-parametrit ovat arvovaltaiset: Babylon päivittää johdetun
 * `position`-vektorin vasta seuraavassa ruudussa, joten heti
 * näkymän vaihdon / resetin jälkeen `position` on vielä edellisen
 * näkymän arvo ja pelkkä position/target-lasku osoitti vanhaan
 * suuntaan (selaimessa pysyvästi koilliseen). Jos arc-parametreja
 * ei ole, pudotaan takaisin position/target-laskuun.
 */
export function karttapohjaMarkerHeading(camera) {
  const arc = karttapohjaCameraPositionFromArc(camera);
  if (arc) return { position: arc, yaw: karttapohjaCameraYawFromAlpha(camera.alpha) };
  return { position: camera.position, yaw: karttapohjaCameraYaw(camera.position, camera.target) };
}

export function karttapohjaViewBounds(view = {}, bounds = KARTTAPOHJA_MAP_BOUNDS) {
  const zoom = clamp(Number.isFinite(view.zoom) ? view.zoom : 1, 1, 4);
  const w = (bounds.maxX - bounds.minX) / zoom;
  const h = (bounds.maxZ - bounds.minZ) / zoom;
  const midX = (bounds.minX + bounds.maxX) / 2, midZ = (bounds.minZ + bounds.maxZ) / 2;
  const wantX = Number.isFinite(view.center?.x) ? view.center.x : midX;
  const wantZ = Number.isFinite(view.center?.z) ? view.center.z : midZ;
  const cx = clamp(wantX, bounds.minX + w / 2, bounds.maxX - w / 2);
  const cz = clamp(wantZ, bounds.minZ + h / 2, bounds.maxZ - h / 2);
  return { minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - h / 2, maxZ: cz + h / 2 };
}

// Kerrosluokittelu 2D-projektioon: kiskot ja puisto omille
// canvaseilleen, jotta ne voi piilottaa; muu geometria pohjaan.
const TRACK_KINDS = new Set(["tram-bed", "tram-track", "tram-curve-bed", "tram-curve-rail", "tram"]);
const PARK_KINDS = new Set(["park", "park-tree", "tree-trunk", "tree-layer", "tree-canopy", "tree-glow"]);
function layerOf(kind) {
  if (TRACK_KINDS.has(kind)) return "tracks";
  if (PARK_KINDS.has(kind)) return "park";
  return "base";
}

function rgbCss(c) {
  return `rgb(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)})`;
}

function drawFacesOnto(ctx, faces, width, height, bounds, wantLayer) {
  for (const face of faces) {
    if (layerOf(face.kind) !== wantLayer) continue;
    const p0 = karttapohjaWorldToMap(face.v[0][0], face.v[0][2], width, height, bounds);
    const p1 = karttapohjaWorldToMap(face.v[1][0], face.v[1][2], width, height, bounds);
    const p2 = karttapohjaWorldToMap(face.v[2][0], face.v[2][2], width, height, bounds);
    ctx.fillStyle = rgbCss(face.c);
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.closePath?.();
    ctx.fill();
  }
}

/**
 * Esirenderöi 2D-pohja kerroksittain. Palauttaa { base, tracks, park }
 * (canvas-elementit, documentRef:llä luodut). Kutsutaan kerran.
 */
export function renderKarttapohjaLayers(documentRef, world, width = KARTTAPOHJA_MAP_CANVAS_WIDTH, height = KARTTAPOHJA_MAP_CANVAS_HEIGHT) {
  const faces = world.faces();
  const layers = {};
  for (const layer of ["base", "tracks", "park"]) {
    const canvas = documentRef.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext?.("2d");
    if (ctx) drawFacesOnto(ctx, faces, width, height, KARTTAPOHJA_MAP_BOUNDS, layer);
    layers[layer] = canvas;
  }
  return layers;
}

/**
 * Piirrä kameramerkki + katselusuunta 2D-kartalle: puoliläpinäkyvä
 * katselusuuntasektori (kärki kameran kohdalla, aukeaa katselun
 * suuntaan, säde selvästi merkkiä pidempi) + punainen kolmio +
 * valkoinen keskipiste punaisella renkaalla. Koko on mitoitettu
 * niin, että merkki erottuu myös 132–150 px leveässä ikkunassa
 * (canvas skaalautuu ~0,23-kertaiseksi).
 */
export function drawKarttapohjaCameraMarker(ctx, {
  width, height, camera, view = {},
  marker = KARTTAPOHJA_MAP_CAMERA_MARKER,
}) {
  if (!camera?.target || (!camera.position && !Number.isFinite(camera.alpha))) return false;
  const bounds = karttapohjaViewBounds(view);
  // Korjauskierros 7, kohta 1: suunta arc-parametreista
  // (alpha/beta/radius), ei johdetusta position-vektorista —
  // position on heti näkymän vaihdon jälkeen vielä vanha.
  const { position, yaw } = karttapohjaMarkerHeading(camera);
  const p = karttapohjaWorldToMap(position[0], position[2], width, height, bounds);
  const h = karttapohjaHeading(yaw);
  const half = marker.coneHalfAngle;
  // Sektori ensin (alle): puoliläpinäkyvä, 60°, säde 110 px.
  // Pelkkä nuoli näytti samalta kuin merkki itse, eikä
  // katselusuuntakartiota erottanut (korjauskierros kohta 2).
  const headingAngle = Math.atan2(h.y, h.x);
  ctx.save?.();
  ctx.globalAlpha = marker.coneAlpha;
  ctx.fillStyle = marker.color;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.arc(p.x, p.y, marker.coneRadius, headingAngle - half, headingAngle + half);
  ctx.closePath?.();
  ctx.fill();
  ctx.restore?.();
  // Nuoli (korjauskierros 6, kohta 2): varsi kamerapisteestä
  // kärjen kantaan + kapea kärki. Kärki on arrowLengthin
  // päässä kamerasta katselun suunnassa; varsi tekee
  // suunnasta yksiselitteisen myös 0,2-kertaisessa skaalassa,
  // jossa pelkkä kolmio luki läiskänä.
  const tip = { x: p.x + h.x * marker.arrowLength, y: p.y + h.y * marker.arrowLength };
  const headBase = {
    x: p.x + h.x * (marker.arrowLength - marker.arrowHeadLength),
    y: p.y + h.y * (marker.arrowLength - marker.arrowHeadLength),
  };
  const perp = { x: -h.y, y: h.x };
  ctx.strokeStyle = marker.color;
  ctx.lineWidth = marker.arrowShaftWidth;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(headBase.x, headBase.y);
  ctx.stroke();
  const headLeft = { x: headBase.x + perp.x * marker.arrowHeadHalfWidth, y: headBase.y + perp.y * marker.arrowHeadHalfWidth };
  const headRight = { x: headBase.x - perp.x * marker.arrowHeadHalfWidth, y: headBase.y - perp.y * marker.arrowHeadHalfWidth };
  ctx.fillStyle = marker.color;
  ctx.strokeStyle = marker.outline;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.lineTo(headLeft.x, headLeft.y);
  ctx.lineTo(headRight.x, headRight.y);
  ctx.closePath?.();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = marker.outline;
  ctx.beginPath();
  ctx.arc(p.x, p.y, marker.dotRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = marker.color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, marker.dotRadius - 3, 0, Math.PI * 2);
  ctx.fill();
  return true;
}

/**
 * Piirrä taikuri + suuntima 2D-kartalle (vaihto 2026-12-23):
 * kultainen taikuripiste (erottuu punaisesta kameramerkistä),
 * katkoviiva taikurista kohteeseen + kohdemerkki (rengas + rasti).
 * Piirretään samalla näkymäikkunalla kuin kartta, joten viiva
 * osuu kohteeseen myös lähennettynä.
 */
export function drawKarttapohjaBearing(ctx, { width, height, view = {}, wizard = null, bearingTarget = null }) {
  const bounds = karttapohjaViewBounds(view);
  const toMap = (x, z) => karttapohjaWorldToMap(x, z, width, height, bounds);
  let from = null;
  if (wizard && Number.isFinite(wizard.x) && Number.isFinite(wizard.z)) {
    from = toMap(wizard.x, wizard.z);
    // Taikurin oma merkki: kultainen kolmio valkoisella
    // ääriviivalla (korjauskierros 2: aiempi r=6 ympyrä oli
    // minikartalla ~2 px eikä erottunut — tarkistaja luki
    // punaisen KAMERAn kolmiota taikurin merkkinä, eikä se
    // seuraa taikuria kun seuranta on katkaistu vedolla).
    // Kolmio osoittaa pohjoiseen (−z = ylös kartalla).
    ctx.fillStyle = "#e7bd6b";
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y - 12);
    ctx.lineTo(from.x + 10, from.y + 9);
    ctx.lineTo(from.x - 10, from.y + 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  if (bearingTarget && Number.isFinite(bearingTarget.x) && Number.isFinite(bearingTarget.z)) {
    const to = toMap(bearingTarget.x, bearingTarget.z);
    if (from) {
      ctx.strokeStyle = "#e7bd6b";
      ctx.lineWidth = 2;
      if (typeof ctx.setLineDash === "function") ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
      if (typeof ctx.setLineDash === "function") ctx.setLineDash([]);
    }
    ctx.strokeStyle = "#e7bd6b";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(to.x, to.y, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(to.x - 6, to.y); ctx.lineTo(to.x + 6, to.y);
    ctx.moveTo(to.x, to.y - 6); ctx.lineTo(to.x, to.y + 6);
    ctx.stroke();
    return true;
  }
  return !!from;
}

/**
 * Piirrä 2D-näkymä: kerrokset (zoom-ikkuna) + kameramerkki.
 * ctx on näkyvän canvasin 2D-konteksti. Kristalleja ei piirretä
 * (poistettu näkymästä korjauskierroksella 2026-12-15).
 */
/**
 * Piirrä pelin merkit 2D-kartalle (Seikka-peli 2026-12-23):
 * kentällä olevat kristallit timantteina (oma väri + valkoinen
 * ääriviiva, jotta pelaaja löytää ne) ja liikkuvat ihmiset
 * tummina pisteinä valkoisella renkaalla (erottuvat kultaisesta
 * taikurista ja punaisesta kameramerkistä). Kannetut/palautetut
 * kristallit eivät näy kentällä — ne ovat taikurilla/karusellissa.
 * Kehityskierros 1: jahtaava ihminen (chasing) saa punaisen
 * varoitusrenkaan, jäässä oleva (frozen) piirretään vaalean-
 * sinisenä — pelaaja näkee tilanteen kartalta.
 * Korjauskierros 2: palautuspiste (game.delivery: karuselli)
 * piirretään kultaisena renkaana + timanttina, jotta pelaaja
 * löytää karusellin — pohjoispään vihreä ympyrä on kupoli.
 * Korjauskierros 3: palautuspiste piirretään VIIMEISEKSI ja
 * isompana (rengas r=14, timantti r=8) — kristalli 2:n timantti
 * peitti sen alleen; jäässä oleva saa valkoisen ulkorenkaan
 * r=9 (erottuu jahtirenkaasta r=8 ja normaalista r=5).
 * game: { crystals: [{ x, z, color }], people: [{ x, z, chasing?, frozen? }], delivery: { x, z } | null } | null.
 */
export function drawKarttapohjaGameMarkers(ctx, { width, height, view = {}, game = null }) {
  if (!game) return false;
  const bounds = karttapohjaViewBounds(view);
  const toMap = (x, z) => karttapohjaWorldToMap(x, z, width, height, bounds);
  const diamond = (x, y, r) => {
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r, y);
    ctx.closePath?.();
  };
  let drawn = false;
  for (const c of game.crystals || []) {
    if (!Number.isFinite(c?.x) || !Number.isFinite(c?.z)) continue;
    const p = toMap(c.x, c.z);
    const color = typeof c.color === "string" && c.color ? c.color : "#35c8ff";
    ctx.save?.();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = color;
    diamond(p.x, p.y, 12);
    ctx.fill();
    ctx.restore?.();
    ctx.fillStyle = color;
    diamond(p.x, p.y, 7);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    diamond(p.x, p.y, 7);
    ctx.stroke();
    drawn = true;
  }
  for (const person of game.people || []) {
    if (!Number.isFinite(person?.x) || !Number.isFinite(person?.z)) continue;
    const p = toMap(person.x, person.z);
    // Jäässä: vaaleansininen piste + VALKOINEN ulkorengas r=9
    // (korjauskierros 3, kohta i: erottuu punaisesta jahtirenkaasta
    // r=8 ja normaalista valkoisesta renkaasta r=5 — 3D:ssä sama
    // jäädytys näkyy valkoisena järenkaana + timanttina).
    // Jahtaava: tumma piste + punainen varoitusrengas.
    ctx.fillStyle = person.frozen ? "#7fd4ff" : "#23262c";
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
    ctx.fill();
    if (person.frozen) {
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.strokeStyle = person.chasing ? "#ff5a5a" : "#ffffff";
      ctx.lineWidth = person.chasing ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, person.chasing ? 8 : 5, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawn = true;
  }
  // Palautuspiste VIIMEISEKSI (korjauskierros 3, kohta c):
  // kristalli 2:n timantti (11.5,2) peitti sen alleen, kun merkki
  // piirrettiin ensin. Isompi: rengas r=14, timantti r=8.
  if (game.delivery && Number.isFinite(game.delivery.x) && Number.isFinite(game.delivery.z)) {
    const p = toMap(game.delivery.x, game.delivery.z);
    ctx.strokeStyle = "#e7bd6b";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#e7bd6b";
    diamond(p.x, p.y, 8);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.5;
    diamond(p.x, p.y, 8);
    ctx.stroke();
    drawn = true;
  }
  return drawn;
}

export function drawKarttapohjaMap(ctx, {
  width, height, layers, camera = null,
  showTracks = true, showPark = true, showGrid = false,
  view = {}, wizard = null, bearingTarget = null,
  // Pitkän painalluksen eteneminen { x, y, progress } canvas-
  // pikseleinä (2026-12-23): rengas täyttyy painalluksen aikana,
  // jotta napautus (suuntima) ja kävelyyn johtava pito erottuvat.
  hold = null,
  // Seikka-peli (2026-12-23): kentän kristallit + ihmiset
  // (peliMarkers-tulos demosta; null = ei peliä).
  game = null,
}) {
  ctx.clearRect(0, 0, width, height);
  const bounds = karttapohjaViewBounds(view);
  // Lähde-ikkuna esirenderöidyistä kerroksista (koko kartta 660×580).
  const sx = ((bounds.minX - KARTTAPOHJA_MAP_BOUNDS.minX) /
    (KARTTAPOHJA_MAP_BOUNDS.maxX - KARTTAPOHJA_MAP_BOUNDS.minX)) * KARTTAPOHJA_MAP_CANVAS_WIDTH;
  const sy = ((bounds.minZ - KARTTAPOHJA_MAP_BOUNDS.minZ) /
    (KARTTAPOHJA_MAP_BOUNDS.maxZ - KARTTAPOHJA_MAP_BOUNDS.minZ)) * KARTTAPOHJA_MAP_CANVAS_HEIGHT;
  const sw = ((bounds.maxX - bounds.minX) /
    (KARTTAPOHJA_MAP_BOUNDS.maxX - KARTTAPOHJA_MAP_BOUNDS.minX)) * KARTTAPOHJA_MAP_CANVAS_WIDTH;
  const sh = ((bounds.maxZ - bounds.minZ) /
    (KARTTAPOHJA_MAP_BOUNDS.maxZ - KARTTAPOHJA_MAP_BOUNDS.minZ)) * KARTTAPOHJA_MAP_CANVAS_HEIGHT;
  const drawLayer = (canvas) => {
    if (!canvas) return;
    if (typeof ctx.drawImage === "function") ctx.drawImage(canvas, sx, sy, sw, sh, 0, 0, width, height);
  };
  drawLayer(layers?.base);
  if (showTracks) drawLayer(layers?.tracks);
  if (showPark) drawLayer(layers?.park);

  if (showGrid) {
    // 9×9-ruudukko (x/z-jako, sama kuin 9×9×9-solujako tasossa).
    ctx.strokeStyle = "#ffffff55";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 1; i < 9; i++) {
      const fx = (i / 9) * width, fz = (i / 9) * height;
      ctx.moveTo(fx, 0); ctx.lineTo(fx, height);
      ctx.moveTo(0, fz); ctx.lineTo(width, fz);
    }
    ctx.stroke();
  }
  if (camera?.position && camera?.target) {
    drawKarttapohjaCameraMarker(ctx, { width, height, camera, view });
  }
  if (wizard || bearingTarget) {
    drawKarttapohjaBearing(ctx, { width, height, view, wizard, bearingTarget });
  }
  if (hold && Number.isFinite(hold.progress) && hold.progress > 0
    && Number.isFinite(hold.x) && Number.isFinite(hold.y)) {
    ctx.strokeStyle = "#ffd76a";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(hold.x, hold.y, 18, -Math.PI / 2, -Math.PI / 2 + hold.progress * Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#ffd76a";
    ctx.beginPath();
    ctx.arc(hold.x, hold.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Pelin merkit viimeisenä (päällimmäisenä): kristallit on
  // löydettävä kartalta, ihmiset on nähtävä ajoissa.
  drawKarttapohjaGameMarkers(ctx, { width, height, view, game });
  return true;
}

function readPrefs(storage) {
  try {
    return JSON.parse(storage?.getItem?.(KARTTAPOHJA_MAP_PREFS_KEY) || "null") || {};
  } catch {
    return {};
  }
}

function writePrefs(storage, prefs) {
  try {
    storage?.setItem?.(KARTTAPOHJA_MAP_PREFS_KEY, JSON.stringify(prefs));
  } catch { /* prefs are best-effort */ }
}

/**
 * Jaetut prefsit (vaihto 2026-12-23): demo lukee ja kirjoittaa
 * 3D-minin layoutin + swapped-lipun samasta JSONista kuin
 * apuikkuna, jotta vaihto säilyy latausten yli.
 */
export function readKarttapohjaPrefs(storage) { return readPrefs(storage); }
export function writeKarttapohjaPrefs(storage, prefs) { writePrefs(storage, prefs); }

/**
 * Luo apuikkuna isäntäelementtiin.
 * @param {object} args { host, world?, getCamera?, getWizard?,
 *   setCameraView?, onSwapChange?, onWalkTarget?, onMapPanTo?,
 *   timeOfDay?, documentRef?, storage?, initiallyOpen? }
 * getCamera() -> { position:[x,y,z], target:[x,y,z],
 *   alpha, beta, radius } | null — alpha/beta/radius ovat
 *   ArcRotateCamera -parametrit (arvovaltaiset; position on
 *   niistä johdettu ja voi olla hetken vanha, ks.
 *   karttapohjaMarkerHeading).
 * getWizard() -> { x, z } | null — taikurin looginen paikka
 *   (suuntiman lähtöpiste; varalla kameran kohde, joka on
 *   seurannassa taikurin paikka).
 * getGame() -> { crystals: [{ x, z, color }], people: [{ x, z }] }
 *   | null — Seikka-pelin merkit 2D-kartalle (2026-12-23);
 *   vapaaehtoinen, ilman sitä kartta piirtyy kuten ennen.
 * setCameraView(name) — "square" | "church" | "top" | "start".
 * onSwapChange(swapped) — kutsutaan, kun näkymien vaihto
 *   (2D koko ruudulle / 3D mini-ikkunaan) muuttuu; demo siirtää
 *   3D-canvasin sen perusteella.
 * onWalkTarget(target|null) — 2D-navigointi (2026-12-23):
 *   pitkä painallus kartalla -> kohde {x, z} (kävely sinne);
 *   napautus / kohteen tyhjennys -> null (kävelyn peruutus).
 * onMapPanTo(x, z) — 2D-navigointi: veto kartalla -> 3D-kameran
 *   kohde vedetyn pisteen alle.
 * timeOfDay: { hour?, auto?, onChange? } — kellonajan ohjaus
 * (korjauskierros 5, valaistus): onChange({ hour, auto })
 * kutsutaan joka muutoksella; demo soveltaa tunnin 3D-näkymään.
 */
export function createSenatintoriKarttapohjaMap({
  host,
  world = createSenatintori(),
  getCamera = () => null,
  getWizard = () => null,
  getGame = () => null,
  setCameraView = null,
  onSwapChange = null,
  onWalkTarget = null,
  onMapPanTo = null,
  timeOfDay = null,
  documentRef = globalThis.document,
  storage = globalThis.localStorage,
  initiallyOpen = true,
} = {}) {
  if (!host || !documentRef?.createElement) return null;
  const view = documentRef.defaultView || globalThis;
  const prefs = readPrefs(storage);
  // Kristalleja ei lueta tähän näkymään (poistettu 2026-12-15):
  // world.crystals() jää kirjastoon, näkymä ei käytä sitä.

  const hostRect0 = host.getBoundingClientRect?.();
  const mapLayout = karttapohjaMapDefaultLayout({
    width: hostRect0?.width || view.innerWidth || 1024,
    height: hostRect0?.height || view.innerHeight || 768,
  });
  // Oletussijainti aivan ruudun yläreunassa (korjauskierros 6,
  // ylätunniste PARTIAL, selaintarkistus 2026-12-24 11:11–11:42):
  // top mitataan ylätunnisteen otsikkorivistä
  // (karttapohjaPanelDefaultTopFromTitle) — paneeli on kiinni
  // yhden rivin inforivissä, eikä ylätunniste peitä enää
  // paneelin yläriviä (⋯, −/×/⟲). Ilman mittausta (stub-DOM,
  // ei #title-elementtiä) palautuu KARTTAPOHJA_PANEL_DEFAULT_TOP
  // (4). Vain oletus (ei tallennettua sijaintia): tallennettu
  // top säilyy sellaisenaan, ja käyttäjä vetää paneelin yhä
  // minne vain, myös tunnisteen päälle (Mika 2026-12-24 09:17,
  // "kirjaimellisesti" — vapaus koskee sijaintia, ei oletusta).
  // Perustelu 08:46-ohjeeseen ("täysin ylhäällä, se yksi rivi
  // riittää"): ylhäällä ei ole mitään muuta kuin se yksi rivi.
  // Kierros 4:n kiinteä 84 px hylättiin, koska se oli arvaus;
  // tämä on mittaus (katso apurin kommentti, miksi #title
  // eikä #hud). Muutos koskee vain oletusta — kierroksen 4b
  // testi (top 4 ilman mittausta) on yhä voimassa.
  let hudTitleBottom = null;
  try { hudTitleBottom = documentRef.querySelector?.("#title")?.getBoundingClientRect?.().bottom; } catch { /* ei mittausta */ }
  const defaultTop = karttapohjaPanelDefaultTopFromTitle(hudTitleBottom, mapLayout.top, karttapohjaVisibleRect(view));

  // Vaihto lennosta (2026-12-23, Mika): swapped-lippu + mini2d-
  // sijainti prefseissä; 2D-minin LEVEYS ei tallennu latausten
  // yli (korjauskierros 4, kohta 6: oletuskoko lukittu) — se
  // säilyy vain istunnon ajan muistissa (mini2dWidth), joten
  // vaihto takaisin palauttaa sen koon, jonka ikkunalla oli.
  // Vanhan muodon prefs.left/top luetaan varalla (taaksepäin
  // yhteensopivuus), ja ne kirjoitetaan yhä mini2d:n rinnalla.
  // Tila on tässä ennen paneelin luontia, koska paneelin
  // aloitussijainti luetaan mini2dPos:sta.
  let swapped = prefs.swapped === true;
  let mini2dPos = {
    left: Number.isFinite(prefs.mini2d?.left) ? prefs.mini2d.left
      : (Number.isFinite(prefs.left) ? prefs.left : 8),
    top: Number.isFinite(prefs.mini2d?.top) ? prefs.mini2d.top
      : (Number.isFinite(prefs.top) ? prefs.top : defaultTop),
  };
  // Minin leveys prefseistä (2026-12-23, minikartta-pienennys):
  // oletus 200 px; käyttäjän Koko-napeilla valitsema leveys
  // tallentuu (mini2d.width) ja palaa sellaisenaan, ilman
  // rajausta (korjauskierros 4b — aiempi [132, 280] kumosi
  // käyttäjän koonmuutoksen latauksessa). Vanha ylätason
  // prefs.width jätetään huomiotta (korjauskierros 4, kohta 6:
  // se vaihteli latausten välillä).
  let mini2dWidth = Number.isFinite(prefs.mini2d?.width)
    ? Math.round(prefs.mini2d.width)
    : mapLayout.width;
  // Latausajan palautus (korjauskierros 4b): kokonaan ruudun
  // ulkopuolelle tallennettu sijainti palautetaan oletukseen
  // (left 8, top 4); osittain näkyvissä oleva jää siihen
  // minne käyttäjä sen jätti — myös osittain ruudun
  // ulkopuolelle vedetty.
  mini2dPos = karttapohjaRecoverPanelPosition(
    { left: mini2dPos.left, top: mini2dPos.top, width: mini2dWidth, height: 220 },
    karttapohjaVisibleRect(view),
    { left: 8, top: defaultTop });
  // Latausajan ylikokopalautus (korjauskierros 5, kohta c):
  // näkyvää aluetta suurempi tallennettu paneeli palautuu
  // myös OLETUSKOOKOON (200 px) — pelkkä sijainnin palautus
  // jättäisi valtavan paneelin peittämään taikurin
  // (selaintarkistus 2026-12-24 09:50–10:21). Korkeus on
  // tässä arvion 220 px (kuten palautuskutsussa yllä);
  // korkeusylikoon hoitaa latauksessa lisäksi canvasin
  // korkeusraja (karttapohjaPanelCanvasHeight).
  if (karttapohjaPanelExceedsVisible(
    { width: mini2dWidth, height: 220 },
    karttapohjaVisibleRect(view))) {
    mini2dWidth = mapLayout.width;
  }
  // Suuntima (2026-12-23): kohdepiste kartan tilaa, säilyy
  // vaihdossa (muistissa, ei prefseissä — väliaikainen apu).
  let bearingTarget = null;
  // Kompassi (2026-12-23): kameran suunta asteina, päivitetään
  // samassa update()-kutsussa kuin kartta.
  let compassDeg = null;
  let lastCanvasClickAt = 0;
  // Viimeisin näkymien vaihto (dblclick-varmistuksen suoja) ja
  // pitkän painalluksen vahvistusrengas (2026-12-23, kohta D).
  let lastSwapAt = 0;
  let holdFlash = null;
  // Kävely kohteeseen (2026-12-23, 2D-navigointi): demo ilmoittaa
  // setWalkingilla, käveleekö taikuri parhaillaan suuntiman
  // kohteeseen — lukema näyttää silloin "Kävelee kohteeseen".
  let walking = false;
  // Canvasin eleen tila (napautus / pitkä painallus / veto).
  let canvasGesture = null;

  const panel = documentRef.createElement("section");
  panel.className = "senatintori-karttapohja-map";
  panel.setAttribute("aria-label", "Senaatintori-kartta");
  // Oletusleveys on lukittu (korjauskierros 4, kohta 6):
  // tallennettua leveyttä ei enää palauteta latausten yli,
  // joten joka lataus alkaa samasta koosta.
  const panelWidth = mapLayout.width;
  panel.style.cssText = "position:absolute;left:8px;top:" + defaultTop + "px;z-index:130;width:" +
    panelWidth + "px;background:rgba(12,28,44,.84);border:1px solid #d5bd85;border-radius:10px;color:#f5e8c9;font:12px system-ui;box-shadow:0 4px 16px #0008;touch-action:pan-y;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;overflow:auto;";
  if (Number.isFinite(mini2dPos.left)) panel.style.left = mini2dPos.left + "px";
  // Tallennettu top sellaisenaan (korjauskierros 4b): latausajan
  // palautus on jo tehty yllä — osittain ruudun ulkopuolelle
  // vedetty sijainti jää siihen minne käyttäjä sen jätti.
  if (Number.isFinite(mini2dPos.top)) panel.style.top = mini2dPos.top + "px";

  const header = documentRef.createElement("div");
  // Kiinnitetty otsikkorivi (korjauskierros 5, kohta a):
  // position:sticky paneelin vieritysalueen (overflow:auto)
  // sisällä — otsikko + ohjaimet pysyvät aina
  // saavutettavissa, vaikka paneeli on valtava. Tausta on
  // oltava, jotta rullaava sisältö ei näy otsikon läpi.
  header.style.cssText = "display:flex;flex:0 0 auto;flex-wrap:wrap;align-items:center;gap:6px;padding:6px 8px;cursor:grab;user-select:none;-webkit-user-select:none;position:sticky;top:0;z-index:3;background:rgba(12,28,44,.95);border-radius:10px 10px 0 0;";
  const title = documentRef.createElement("span");
  title.textContent = "🗺 Senaatintori";
  title.style.cssText = "flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700;";
  // Vaihto lennosta (2026-12-23, mobiili ensin): "⇄ Vaihda
  // näkymät" on ISO painike omalla rivillään otsikkorivillä —
  // vähintään 44 px korkea kosketuskohde, koko ikkunan
  // levyinen myös kapealla puhelimella (132 px). Näppäin (X)
  // on vain vaihtoehto, ei koskaan ainoa tapa vaihtaa.
  const swapButton = documentRef.createElement("button");
  swapButton.type = "button";
  swapButton.textContent = "⇄ Vaihda näkymät";
  swapButton.setAttribute("aria-label", "Vaihda näkymät: 2D-kartta koko ruudulle, 3D mini-ikkunaan (tai takaisin)");
  if (swapButton.dataset) swapButton.dataset.tool = "swap";
  swapButton.style.cssText = "flex:1 1 100%;min-width:44px;min-height:44px;padding:6px 10px;border:1px solid #ffffff66;border-radius:6px;background:#10232d88;color:#fff;font:700 14px system-ui;touch-action:manipulation;";
  const minButton = documentRef.createElement("button");
  minButton.type = "button";
  minButton.textContent = "–";
  minButton.setAttribute("aria-label", "Pienennä kartta");
  const controlsButton = documentRef.createElement("button");
  controlsButton.type = "button";
  controlsButton.textContent = "⋯";
  controlsButton.setAttribute("aria-label", "Näytä tai piilota kartan ohjaimet");
  if (controlsButton.dataset) controlsButton.dataset.tool = "toggle-controls";
  const closeButton = documentRef.createElement("button");
  closeButton.type = "button";
  closeButton.textContent = "×";
  closeButton.setAttribute("aria-label", "Sulje kartta");
  // Koon nollaus (korjauskierros 5, kohta b; korjauskierros 6,
  // kohta 6): "⟲" palauttaa paneelin koon oletukseen (200 px),
  // sijainnin oletukseen ({left: 8, top: defaultTop}) JA
  // laajennuksen pois (mini) — valtavan paneelin saa yhdellä
  // napautuksella takaisin. 44×44 px kuten muutkin
  // otsikon napit. Ei kaksoisnapautusta otsikkorivillä
  // (se vaihtaa näkymät).
  const resetSizeButton = documentRef.createElement("button");
  resetSizeButton.type = "button";
  resetSizeButton.textContent = "⟲";
  resetSizeButton.setAttribute("aria-label", "Palauta koko");
  resetSizeButton.setAttribute("title", "Palauta apuikkunan koko oletukseen (200 px)");
  if (resetSizeButton.dataset) resetSizeButton.dataset.tool = "size-reset";
  for (const b of [minButton, controlsButton, closeButton, resetSizeButton]) {
    b.style.cssText = "flex:0 0 auto;min-width:44px;min-height:44px;border:1px solid #ffffff66;border-radius:6px;background:#10232d88;color:#fff;font:16px system-ui;touch-action:manipulation;";
  }
  header.append(title, controlsButton, minButton, closeButton, resetSizeButton, swapButton);

  const body = documentRef.createElement("div");
  // Body on sarake (flex): kompassi + suuntima + kartta
  // kiinteinä, ohjainalue (alla) ottaa jäljelle jäävän tilan
  // ja rullaa sisäisesti — kartta ei koskaan rullaa pois
  // näkyvistä eikä kutistu juovaksi (2026-12-23, minikartta).
  body.style.cssText = "padding:0 6px 6px;display:flex;flex-direction:column;min-height:0;flex:1 1 auto;";
  const canvas = documentRef.createElement("canvas");
  canvas.width = KARTTAPOHJA_MAP_CANVAS_WIDTH;
  canvas.height = KARTTAPOHJA_MAP_CANVAS_HEIGHT;
  canvas.style.cssText = "display:block;flex:0 0 auto;width:100%;height:auto;border-radius:6px;background:#081426;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;";
  // Kartan kääre (2026-12-23, minikartta-pienennys): minitilan
  // peittoelementit (kompassi, laajennusnappi, suuntimakupla)
  // ovat absoluuttisia tämän päällä — ne eivät siirrä karttaa
  // (sama oppi kuin suuntimarivillä: display-vaihto siirsi
  // canvasta napautuksen välissä). Kääre on bodyn lapsi
  // canvasin paikalla; canvas on sen sisällä.
  const canvasWrap = documentRef.createElement("div");
  canvasWrap.style.cssText = "position:relative;flex:0 0 auto;";
  if (canvasWrap.dataset) canvasWrap.dataset.tool = "canvas-wrap";
  canvasWrap.append(canvas);
  // Minikompassi (2026-12-23, minikartta-pienennys): pieni
  // kiekko kartan vasemmassa yläkulmassa, päällekkäin — ei
  // omaa riviä, joka veisi korkeutta. Samalla minitilan
  // raahauskahva (otsikko on piilossa minissä): pointerdown
  // kiekosta aloittaa paneelin raahauksen (ks. alempana).
  const miniCompass = documentRef.createElement("div");
  miniCompass.style.cssText = "position:absolute;left:4px;top:4px;width:40px;height:40px;border:1px solid #d5bd85;border-radius:50%;background:rgba(16,35,45,.72);cursor:grab;z-index:2;touch-action:none;user-select:none;-webkit-user-select:none;";
  miniCompass.setAttribute("aria-label", "Kompassi — raahaa siirtääksesi karttaa");
  if (miniCompass.dataset) miniCompass.dataset.tool = "compass-mini";
  const miniNeedle = documentRef.createElement("div");
  miniNeedle.style.cssText = "position:absolute;left:50%;top:50%;width:2px;height:30px;margin:-15px 0 0 -1px;background:linear-gradient(to top,#ffffff 50%,#ff453a 50%);transform:rotate(0deg);";
  if (miniNeedle.dataset) miniNeedle.dataset.tool = "compass-mini-needle";
  const miniNorth = documentRef.createElement("span");
  miniNorth.textContent = "N";
  miniNorth.style.cssText = "position:absolute;top:1px;left:50%;margin-left:-4px;font:700 8px system-ui;color:#f5e8c9;";
  miniCompass.append(miniNeedle, miniNorth);
  // Laajennusnappi (2026-12-23, minikartta-pienennys): yksi
  // pieni, selkeä nappi kartan oikeassa yläkulmassa — ainoa
  // kromi minitilassa. ⤢ laajentaa täyteen paneeliin, ⤡
  // sulkee takaisin miniksi (sama nappi molempiin suuntiin).
  // Koko ruudulla piilossa (vaihto hoituu otsikon napista).
  const expandButton = documentRef.createElement("button");
  expandButton.type = "button";
  expandButton.textContent = "⤢";
  expandButton.setAttribute("aria-label", "Laajenna kartta");
  if (expandButton.dataset) expandButton.dataset.tool = "toggle-expand";
  expandButton.style.cssText = "position:absolute;right:4px;top:4px;min-width:44px;min-height:44px;border:1px solid #ffffff66;border-radius:6px;background:rgba(16,35,45,.82);color:#fff;font:16px system-ui;touch-action:manipulation;z-index:2;";
  // Suuntimakupla (2026-12-23, minikartta-pienennys): suuntiman
  // lukema minitilassa kartan alareunassa päällekkäin (ei omaa
  // riviä). Näkyvissä vain kun kohde on asetettu; napautus
  // tyhjentää kohteen (kuten ✕-nappi laajennetussa).
  const bearingPill = documentRef.createElement("div");
  bearingPill.textContent = "";
  bearingPill.setAttribute("aria-label", "Suuntiman kohde — napauta tyhjentääksesi");
  if (bearingPill.dataset) bearingPill.dataset.tool = "bearing-pill";
  bearingPill.style.cssText = "position:absolute;left:50%;bottom:4px;transform:translateX(-50%);max-width:calc(100% - 8px);padding:4px 8px;border-radius:99px;background:rgba(16,35,45,.85);color:#f5e8c9;font:11px system-ui;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:none;z-index:2;cursor:pointer;font-variant-numeric:tabular-nums;";
  canvasWrap.append(miniCompass, expandButton, bearingPill);
  // Minitilan napit (2026-12-23, minikartta-pienennys): ⤢/⤡
  // laajentaa/pienentää paneelia; suuntimakuplan napautus
  // tyhjentää kohteen (kuten ✕-nappi laajennetussa rivissä).
  // stopPropagation, jotta napautus ei osu canvasin eleisiin
  // (peittoelementit ovat canvasin päällä, eivät sen sisällä).
  expandButton.addEventListener("click", (event) => { event.stopPropagation?.(); setExpanded(!expanded); });
  bearingPill.addEventListener("click", (event) => { event.stopPropagation?.(); clearBearingTarget(); });
  panel.append(header, body);

  // Kompassi (2026-12-23): rengas apuikkunan DOMissa, siis
  // 2D-näkymän kyljessä — matkustaa mukana vaihdossa. Neula
  // osoittaa kameran suuntaan (sama yaw kuin kameramerkki),
  // lukema vieressä. Aina näkyvissä (ei ohjainkääreessä),
  // jotta vilkaisu riittää ennen suuntiman ottoa.
  const compassRow = documentRef.createElement("div");
  compassRow.style.cssText = "display:flex;flex:0 0 auto;align-items:center;gap:6px;padding:4px 0;";
  if (compassRow.dataset) compassRow.dataset.tool = "compass-row";
  const compassDial = documentRef.createElement("div");
  compassDial.style.cssText = "position:relative;flex:0 0 auto;width:44px;height:44px;border:1px solid #d5bd85;border-radius:50%;background:#10232d88;";
  if (compassDial.dataset) compassDial.dataset.tool = "compass-dial";
  const compassNeedle = documentRef.createElement("div");
  compassNeedle.style.cssText = "position:absolute;left:50%;top:50%;width:2px;height:36px;margin:-18px 0 0 -1px;background:linear-gradient(to top,#ffffff 50%,#ff453a 50%);transform:rotate(0deg);";
  if (compassNeedle.dataset) compassNeedle.dataset.tool = "compass-needle";
  const compassMarks = { N: "top:1px;left:50%;margin-left:-4px;", E: "right:2px;top:50%;margin-top:-6px;", S: "bottom:1px;left:50%;margin-left:-4px;", W: "left:2px;top:50%;margin-top:-6px;" };
  for (const [letter, pos] of Object.entries(compassMarks)) {
    const mark = documentRef.createElement("span");
    mark.textContent = letter;
    mark.style.cssText = "position:absolute;" + pos + "font:700 8px system-ui;color:#f5e8c9;";
    compassDial.append(mark);
  }
  compassDial.append(compassNeedle);
  const compassLabel = documentRef.createElement("span");
  compassLabel.textContent = "–";
  compassLabel.style.cssText = "flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-variant-numeric:tabular-nums;";
  if (compassLabel.dataset) compassLabel.dataset.tool = "compass-label";
  compassRow.append(compassDial, compassLabel);

  // Suuntiman lukema (2026-12-23): näkyvissä vain kun kohde
  // on asetettu; ✕ tyhjentää kohteen. Matkustaa 2D:n mukana.
  const bearingRow = documentRef.createElement("div");
  // Rivi on aina samassa paikassa (visibility, ei display):
  // display-vaihto siirsi canvasta napautuksen välissä, joten
  // tuplanapautuksen toinen napautus ja veto osuivat rivin
  // päälle eivätkä canvakselle (selaintarkistus 2026-12-23).
  bearingRow.style.cssText = "display:flex;flex:0 0 auto;visibility:hidden;align-items:center;gap:6px;padding:0 0 4px;";
  if (bearingRow.dataset) bearingRow.dataset.tool = "bearing-row";
  const bearingLabel = documentRef.createElement("span");
  bearingLabel.textContent = "";
  bearingLabel.style.cssText = "flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-variant-numeric:tabular-nums;";
  if (bearingLabel.dataset) bearingLabel.dataset.tool = "bearing-label";
  const bearingClearButton = documentRef.createElement("button");
  bearingClearButton.type = "button";
  bearingClearButton.textContent = "✕";
  bearingClearButton.setAttribute("aria-label", "Tyhjennä suuntiman kohde");
  if (bearingClearButton.dataset) bearingClearButton.dataset.tool = "bearing-clear";
  bearingClearButton.style.cssText = "flex:0 0 auto;min-width:44px;min-height:44px;border:1px solid #ffffff66;border-radius:6px;background:#10232d88;color:#fff;font:16px system-ui;touch-action:manipulation;";
  bearingRow.append(bearingLabel, bearingClearButton);

  const reopen = documentRef.createElement("button");
  reopen.type = "button";
  reopen.textContent = "🗺 Kartta";
  reopen.setAttribute("aria-label", "Avaa Senaatintori-kartta");
  reopen.style.cssText = "position:absolute;left:8px;top:" + defaultTop + "px;z-index:130;min-height:36px;padding:6px 10px;border:1px solid #d5bd85;border-radius:9px;background:rgba(12,28,44,.84);color:#f5e8c9;font:700 12px system-ui;box-shadow:0 4px 16px #0008;";
  reopen.style.display = "none";

  let open = prefs.open !== false && initiallyOpen !== false;
  let minimized = typeof prefs.minimized === "boolean" ? prefs.minimized : mapLayout.minimized;
  let destroyed = false;

  let showTracks = prefs.showTracks !== false;
  let showPark = prefs.showPark !== false;
  let showGrid = prefs.showGrid === true;
  // Ohjaimet ovat istunnon aikana laajennetut vain ⋯-napista
  // (2026-12-23, minikartta): oletus on AINA pelkkä minikartta,
  // eikä tallennettua kiinnitystä palauteta latausten yli —
  // edellisessä istunnossa kiinnitetyt ohjaimet veivät kartan
  // (paneeli kasvoi täyteen ohjauspaneeliksi). saveViewPrefs
  // kirjaa istunnon tilan yhä, mutta lataus ei lue sitä.
  let controlsPinned = false;
  // Laajennettu paneeli (2026-12-23, minikartta-pienennys):
  // oletus on aina mini (false); laajennus on istunnon tila,
  // eikä tallennettua laajennusta palauteta latausten yli.
  // Vaihdossa (koko ruutu) kromi näkyy laajennuksesta
  // riippumatta; vaihdosta palattaessa edellinen tila palaa.
  let expanded = false;
  function saveMini2dPrefs() {
    prefs.mini2d = { left: mini2dPos.left, top: mini2dPos.top, width: mini2dWidth };
    writePrefs(storage, prefs);
  }
  let mapView = {
    zoom: clamp(Number.isFinite(prefs.zoom) ? prefs.zoom : 1, 1, 4),
    center: null,
  };
  function saveViewPrefs() {
    prefs.zoom = mapView.zoom;
    prefs.showTracks = showTracks;
    prefs.showPark = showPark;
    prefs.showGrid = showGrid;
    prefs.controlsPinned = controlsPinned;
    writePrefs(storage, prefs);
  }

  // Ohjaimet (kerrokset + kameranäkymät) ovat oletuksena piilossa;
  // näkyvissä vain hoverissa, kohdistuksessa tai ⋯-kiinnityksellä.
  // Zoom (+/−) on aina näkyvissä omana pienenä klusterinaan
  // kartan alakulmassa, jotta karttaa voi lähentää ilman
  // ohjainrivin avaamista.
  const controlsWrap = documentRef.createElement("div");
  controlsWrap.style.cssText = "display:none;";
  const toolbar = documentRef.createElement("div");
  toolbar.style.cssText = "display:flex;flex-wrap:wrap;gap:4px;padding:6px 0;";
  const toolButtons = {};
  function makeTool(tool, text, label, toggle = false, parent = toolbar) {
    const b = documentRef.createElement("button");
    b.type = "button";
    b.textContent = text;
    b.setAttribute("aria-label", label);
    if (toggle) b.setAttribute("aria-pressed", "false");
    if (b.dataset) b.dataset.tool = tool;
    b.style.cssText = "flex:0 0 auto;white-space:nowrap;min-width:28px;min-height:28px;padding:2px 6px;border:1px solid #ffffff66;border-radius:6px;background:#10232d88;color:#fff;font:12px system-ui;touch-action:manipulation;";
    toolButtons[tool] = b;
    parent.append(b);
    return b;
  }
  const centerButton = makeTool("center", "◎", "Näytä koko kartta");
  const tracksButton = makeTool("tracks", "🛤", "Näytä tai piilota raitiotie", true);
  const parkButton = makeTool("park", "🌳", "Näytä tai piilota puisto", true);
  const gridButton = makeTool("grid", "▦", "Näytä tai piilota 9×9-ruudukko", true);
  const viewRow = documentRef.createElement("div");
  viewRow.style.cssText = "display:flex;flex-wrap:wrap;gap:4px;padding:0 0 6px;";
  function makeViewButton(tool, text, label) {
    const b = documentRef.createElement("button");
    b.type = "button";
    b.textContent = text;
    b.setAttribute("aria-label", label);
    if (b.dataset) b.dataset.tool = tool;
    b.style.cssText = "flex:1 1 auto;white-space:nowrap;min-height:28px;padding:2px 6px;border:1px solid #ffffff66;border-radius:6px;background:#10232d88;color:#fff;font:12px system-ui;touch-action:manipulation;";
    toolButtons[tool] = b;
    viewRow.append(b);
    return b;
  }
  const squareViewButton = makeViewButton("view-square", "Torin keskeltä", "Kamera: torin keskeltä");
  const churchViewButton = makeViewButton("view-church", "Kirkolta", "Kamera: kirkolta");
  const topViewButton = makeViewButton("view-top", "Ylhäältä", "Kamera: ylhäältä");
  const resetViewButton = makeViewButton("view-start", "Palauta", "Palauta aloituskuvakulma");
  controlsWrap.append(toolbar, viewRow);

  // Kellonaika + valaistus (korjauskierros 5, valaistus):
  // liukusäädin 0–24 h + esiasetukset (aamu/keskipäivä/ilta/yö)
  // + automaattinen kierto. Rivi on ohjainkääreessä (piilossa
  // oletuksena, kuten muutkin ohjaimet) — aikaohjain ei vie
  // tilaa kartalta. Tila tallentuu prefseihin, oletus 12:00.
  let timeHour = karttapohjaQuantizeHour(
    Number.isFinite(prefs.timeHour) ? prefs.timeHour
      : (Number.isFinite(timeOfDay?.hour) ? timeOfDay.hour : 12));
  let timeAuto = prefs.timeAuto === true || timeOfDay?.auto === true;
  const timeRow = documentRef.createElement("div");
  timeRow.style.cssText = "display:flex;flex-wrap:wrap;gap:4px;align-items:center;padding:0 0 6px;";
  const timeIcon = documentRef.createElement("span");
  timeIcon.textContent = "🕐";
  timeIcon.style.cssText = "flex:0 0 auto;";
  const timeSlider = documentRef.createElement("input");
  timeSlider.type = "range";
  timeSlider.min = "0";
  timeSlider.max = "24";
  timeSlider.step = "0.25";
  timeSlider.value = String(timeHour);
  timeSlider.setAttribute("aria-label", "Kellonaika");
  if (timeSlider.dataset) timeSlider.dataset.tool = "time-slider";
  timeSlider.style.cssText = "flex:1 1 90px;min-width:80px;min-height:28px;touch-action:manipulation;";
  const timeLabel = documentRef.createElement("span");
  if (timeLabel.dataset) timeLabel.dataset.tool = "time-label";
  timeLabel.style.cssText = "flex:0 0 auto;min-width:38px;text-align:right;font-variant-numeric:tabular-nums;";
  timeRow.append(timeIcon, timeSlider, timeLabel);
  const timeAutoButton = makeTool("time-auto", "▶ Kierto", "Käynnistä tai pysäytä kellon automaattinen kierto", true, timeRow);
  const timePresetRow = documentRef.createElement("div");
  timePresetRow.style.cssText = "display:flex;flex-wrap:wrap;gap:4px;padding:0 0 6px;";
  const timeMorningButton = makeTool("time-morning", "Aamu", "Kellonaika: aamu (7.30)", false, timePresetRow);
  const timeNoonButton = makeTool("time-noon", "Keskipäivä", "Kellonaika: keskipäivä (12.00)", false, timePresetRow);
  const timeEveningButton = makeTool("time-evening", "Ilta", "Kellonaika: ilta (18.30)", false, timePresetRow);
  const timeNightButton = makeTool("time-night", "Yö", "Kellonaika: yö (23.00)", false, timePresetRow);
  controlsWrap.append(timeRow, timePresetRow);
  function formatTimeLabel(hour) {
    // Minuutit pyöristetään kokonaisuutena (korjauskierros 6):
    // vanha erillinen minuuttipyöristys antoi 23:60, kun
    // tunti oli 23,999.
    const totalMinutes = Math.round(hour * 60);
    const h = Math.floor(totalMinutes / 60) % 24;
    const m = totalMinutes % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }
  function syncTimeUi() {
    timeSlider.value = String(timeHour);
    timeLabel.textContent = formatTimeLabel(timeHour);
    timeAutoButton.textContent = timeAuto ? "⏸ Kierto" : "▶ Kierto";
    try { timeAutoButton.setAttribute("aria-pressed", timeAuto ? "true" : "false"); } catch { /* stub DOM */ }
  }
  function notifyTimeOfDay() {
    timeHour = karttapohjaQuantizeHour(timeHour);
    prefs.timeHour = timeHour;
    prefs.timeAuto = timeAuto;
    writePrefs(storage, prefs);
    syncTimeUi();
    try { timeOfDay?.onChange?.({ hour: timeHour, auto: timeAuto }); }
    catch (error) { console?.warn?.("Senaatintori-kartta: kellonajan ilmoitus epäonnistui", error); }
  }
  // Esivalinta pysäyttää kierron: käyttäjä valitsi kiinteän ajan.
  timeSlider.addEventListener("input", () => {
    const next = Number(timeSlider.value);
    if (!Number.isFinite(next)) return;
    timeHour = clamp(next, 0, 24);
    timeAuto = false;
    notifyTimeOfDay();
  });
  const timePresetClick = (hour) => () => {
    timeHour = hour;
    timeAuto = false;
    notifyTimeOfDay();
  };
  timeMorningButton.addEventListener("click", timePresetClick(7.5));
  timeNoonButton.addEventListener("click", timePresetClick(12));
  timeEveningButton.addEventListener("click", timePresetClick(18.5));
  timeNightButton.addEventListener("click", timePresetClick(23));
  timeAutoButton.addEventListener("click", () => {
    timeAuto = !timeAuto;
    notifyTimeOfDay();
  });
  syncTimeUi();

  // Alakontrollit kartan ALLA normaalivirtauksessa
  // (korjauskierros 5, kohta 6): aiemmin säiliö oli absoluuttinen
  // (bottom:6px, right:42px) paneelin lapsi — se meni kartan
  // päälle, ja "Koko"-teksti leikkautui kartan reunan yli.
  // Nyt säiliöt ovat bodyn lapsia canvasin jälkeen, joten ne
  // vievät omat rivinsä eivätkä voi peittää karttaa eivätkä
  // otsikkoa. Korjauskierros 4, kohta 6: aiemmin zoom- ja
  // Koko-napit olivat YHDELLÄ rivillä, joka oli leveämpi
  // (~175 px) kuin kapea ikkuna (150 px) — napit valuivat
  // ikkunan reunan yli ja menivät päällekkäin alareunassa.
  // Nyt kaksi erillistä riviä (zoom ylhäällä, Koko alla), jotka
  // rivittyvät (flex-wrap) eivätkä koskaan mene päällekkäin.
  // Korjauskierros 6, kohta 6: Koko-rivi on bodyn SUORA lapsi
  // (aina näkyvissä, myös minissä), zoom/observatorio jäävät
  // rullattavaan ohjainalueeseen (vain laajennetussa).
  const bottomControls = documentRef.createElement("div");
  bottomControls.style.cssText = "display:flex;flex-direction:column;gap:4px;padding:6px 0 0;";
  const zoomRow = documentRef.createElement("div");
  zoomRow.style.cssText = "display:flex;flex-wrap:wrap;gap:4px;";
  const zoomInButton = makeTool("zoom-in", "+", "Lähennä karttaa", false, zoomRow);
  const zoomOutButton = makeTool("zoom-out", "−", "Loitonna karttaa", false, zoomRow);
  const sizeRow = documentRef.createElement("div");
  sizeRow.style.cssText = "display:flex;flex-wrap:wrap;gap:4px;align-items:center;";
  // Koon muutos napeilla (korjauskierros 3, kohta 1): kahvaveto
  // on POISTETTU korjauskierroksella 5 (kohta 5) — se epäonnistui
  // selaimessa viidellä eri toteutuksella (capture, ilman
  // capturea, ikkunan kuuntelijat, kahvan kuuntelijat, delegointi),
  // eikä rikkinäistä ohjainta jätetä näkyviin. Koko-napit ovat
  // ainoa koon muutos; ne toimivat selaimessa. Napit muuttavat
  // leveyttä ×1,25 / ÷1,25 ilman rajausta (korjauskierros 4b)
  // istunnon ajaksi — aina näkyvässä alaklusterissa
  // (korjauskierros 6, kohta 6: rivi on bodyn suora lapsi,
  // ei rullattavassa ohjainalueessa), jotta ne löytyvät ilman
  // ohjainrivin avaamista. Leveyttä ei
  // tallenneta latausten yli (korjauskierros 4, kohta 6).
  const sizeLabel = documentRef.createElement("span");
  sizeLabel.textContent = "Koko";
  sizeLabel.style.cssText = "align-self:center;color:#f5e8c9;font:12px system-ui;";
  sizeRow.append(sizeLabel);
  const sizeMinusButton = makeTool("size-minus", "−", "Pienennä apuikkunaa", false, sizeRow);
  const sizePlusButton = makeTool("size-plus", "+", "Suurenna apuikkunaa", false, sizeRow);
  // Nosturin kyltti -> observatorio (korjauskierros 7, lisäys 2,
  // Mika 2026-12-16 11:14 EET): sama linkki kuin 3D-kyltin
  // klikkaus demossa. Linkki on aina näkyvissä alakontrolleissa
  // (kuten zoom/Koko), jotta observatorioon pääsee myös silloin,
  // kun 3D-kyltti ei ole näkyvissä tai klikkaus ei osu siihen.
  // href asetetaan ominaisuutena (ei setAttributella), jotta
  // stub-DOM-testi voi lukea sen takaisin.
  const observatoryRow = documentRef.createElement("div");
  observatoryRow.style.cssText = "display:flex;flex-wrap:wrap;gap:4px;align-items:center;";
  const observatoryLink = documentRef.createElement("a");
  observatoryLink.href = KARTTAPOHJA_OBSERVATORY_URL;
  observatoryLink.textContent = "🔭 Nosturin kyltti → Observatorio";
  observatoryLink.setAttribute("aria-label", "Nosturin kyltti: siirry observatorioon");
  if (observatoryLink.dataset) observatoryLink.dataset.tool = "observatory-link";
  observatoryLink.style.cssText = "color:#f5e8c9;font:12px system-ui;";
  observatoryRow.append(observatoryLink);
  bottomControls.append(zoomRow, observatoryRow);
  // Rullattava ohjainalue (2026-12-23, minikartta): kaikki
  // ohjaimet (kerrokset/näkymät/aika + zoom/observatorio)
  // ovat TÄSSÄ säiliössä bodyn lopussa, kartan alla. Laajennettu
  // paneeli rajaa säiliön käytettävissä olevaan tilaan ja
  // rullaa sitä sisäisesti — kartta (säiliön yläpuolella) ei
  // koskaan rullaa pois eikä kutistu. Mini-tilassa säiliö on
  // piilossa, joten paneeli on pelkkä minikartta.
  // Koko-rivi EI ole tässä säiliössä (korjauskierros 6,
  // kohta 6): se oli piilossa sekä minissä että laajennetussa
  // ilman ⋯-kiinnitystä, joten karttapaneelissa ei näkynyt
  // +-nappia lainkaan (vain otsikon −-pienennys) —
  // selaintarkistus 2026-12-24 11:11–11:42. Koko-rivi on
  // bodyn suora lapsi canvasin jälkeen: aina näkyvissä
  // (mini + laajennettu, ei koko ruudulla — siellä
  // applyFullscreenLayout piilottaa sen, kuten ennenkin),
  // jotta kokoa voi muuttaa ilman ohjainrivin avaamista.
  const controlsScroll = documentRef.createElement("div");
  controlsScroll.style.cssText = "display:none;flex:1 1 auto;min-height:0;overflow-y:auto;";
  if (controlsScroll.dataset) controlsScroll.dataset.tool = "controls-scroll";
  controlsScroll.append(controlsWrap, bottomControls);
  body.append(compassRow, bearingRow, canvasWrap, sizeRow, controlsScroll);

  function updateToolStates() {
    const setPressed = (button, on) => {
      try { button.setAttribute("aria-pressed", on ? "true" : "false"); } catch { /* stub DOM */ }
      button.style.background = on ? "#315c6b" : "#10232d88";
    };
    setPressed(tracksButton, showTracks);
    setPressed(parkButton, showPark);
    setPressed(gridButton, showGrid);
    try { controlsButton.setAttribute("aria-pressed", controlsPinned ? "true" : "false"); } catch { /* stub DOM */ }
  }

  // Ohjaimet näkyviin ⋯-napista (istunnon laajennus) tai
  // leveällä näytöllä hoverissa / kohdistuksessa. Kapealla
  // hover EI laajenna (minikartta-korjaus): kosketus laukaisee
  // mouseenterin, joten ohjaimet ilmestyivät ja jäivät näkyviin.
  // Näkyvyys koskee rullattavaa ohjainaluetta (controlsScroll),
  // ei enää yksittäisiä rivejä — kartta pysyy aina sen yläpuolella.
  let controlsHover = false;
  function applyControlsVisibility() {
    // Minissä ohjainalue ei näy lainkaan (2026-12-23,
    // minikartta-pienennys) — vain kartta; ohjaimet kuuluvat
    // laajennettuun paneeliin (tai koko ruutuun vaihdettuna).
    // Hover/kohdistus näyttää ne yhä leveällä näytöllä, mutta
    // vain laajennetussa — kosketus laukaisee mouseenterin,
    // mikä veisi minikartan kapealla puhelimella.
    const show = (expanded || swapped) && (controlsPinned || controlsHover) && !minimized;
    controlsScroll.style.display = show ? "" : "none";
    controlsWrap.style.display = "";
    bottomControls.style.display = "";
    clampPanelIntoHost();
  }
  const hoverExpandsPanel = () => karttapohjaControlsHoverEnabled({ width: view.innerWidth });
  panel.addEventListener("mouseenter", () => { if (!hoverExpandsPanel()) return; controlsHover = true; applyControlsVisibility(); });
  panel.addEventListener("mouseleave", () => { controlsHover = false; applyControlsVisibility(); });
  panel.addEventListener("focusin", () => { if (!hoverExpandsPanel()) return; controlsHover = true; applyControlsVisibility(); });
  panel.addEventListener("focusout", (event) => {
    const next = event?.relatedTarget;
    if (next && panel.contains?.(next)) return;
    controlsHover = false;
    applyControlsVisibility();
  });
  controlsButton.addEventListener("click", () => {
    controlsPinned = !controlsPinned;
    saveViewPrefs();
    updateToolStates();
    applyControlsVisibility();
  });
  zoomInButton.addEventListener("click", () => { mapView.zoom = clamp(mapView.zoom * 1.5, 1, 4); saveViewPrefs(); update(); });
  zoomOutButton.addEventListener("click", () => { mapView.zoom = clamp(mapView.zoom / 1.5, 1, 4); saveViewPrefs(); update(); });
  // Koon muutos napeilla: käyttäjän valitsema leveys, ilman
  // rajausta (korjauskierros 4b — aiempi min 100 px / max 40 %
  // kumosi käyttäjän koonmuutoksen). Leveys tallentuu
  // prefseihin (mini2d.width) ja palaa sellaisenaan.
  function applyPanelWidth(next) {
    const width = Number.isFinite(next) ? Math.round(next) : mini2dWidth;
    // Istunnon leveys ensin: clampPanelIntoHost lukee sen
    // mini-leveydeksi (laajennuksen levennys ei tallennu).
    mini2dWidth = width;
    panel.style.width = width + "px";
    saveMini2dPrefs();
    clampPanelIntoHost();
    return width;
  }
  sizeMinusButton.addEventListener("click", () => {
    if (swapped) return; // Koko-napit eivät toimi koko ruudulla
    mini2dWidth = applyPanelWidth((parseInt(panel.style.width, 10) || mapLayout.width) / 1.25);
  });
  sizePlusButton.addEventListener("click", () => {
    if (swapped) return; // Koko-napit eivät toimi koko ruudulla
    mini2dWidth = applyPanelWidth((parseInt(panel.style.width, 10) || mapLayout.width) * 1.25);
  });
  // Koon nollaus (korjauskierros 5, kohta b; korjauskierros 6,
  // kohta 6): palauttaa sekä koon (200 px) että sijainnin
  // ({left: 8, top: defaultTop}).
  // Seuraa Koko-nappien mallia (applyPanelWidth + prefs.mini2d);
  // koko ruudulla ei toimi, kuten Koko-napitkaan.
  // Korjauskierros 6: nappi nollaa MYÖS laajennuksen
  // (setExpanded(false)) — kierroksella 5 se nollasi vain
  // mini2dWidthin, joten laajennettu paneeli jäi laajennetuksi
  // (leveys max(mini2dWidth, 190) + ohjainalue) eikä ⟲
  // muuttanut sen kokoa näkyvästi selaintarkistuksessa
  // 2026-12-24 11:11–11:42. Nyt ⟲ palauttaa minin + 200 px +
  // oletussijainnin yhdellä napautuksella. Pienennystä nappi
  // ei muuta (pienennetty paneeli on käyttäjän valinta).
  resetSizeButton.addEventListener("click", () => {
    if (swapped) return;
    mini2dPos = { left: 8, top: defaultTop };
    prefs.left = mini2dPos.left;
    prefs.top = mini2dPos.top;
    // Tyyli ensin: clampPanelIntoHost lukee sijainnin
    // paneelin tyylistä, joten pelkkä mini2dPos ei riitä —
    // ilman tätä palautus kumoutuisi rajauksessa.
    panel.style.left = mini2dPos.left + "px";
    panel.style.top = mini2dPos.top + "px";
    // Laajennus pois ENSIN: clampPanelIntoHost asettaa
    // laajennetussa leveydeksi max(mini2dWidth, 190), joten
    // pelkkä applyPanelWidth(200) ei näkyisi laajennetussa.
    setExpanded(false);
    applyPanelWidth(mapLayout.width);
  });
  centerButton.addEventListener("click", () => { mapView.zoom = 1; mapView.center = null; saveViewPrefs(); update(); });
  tracksButton.addEventListener("click", () => { showTracks = !showTracks; saveViewPrefs(); updateToolStates(); update(); });
  parkButton.addEventListener("click", () => { showPark = !showPark; saveViewPrefs(); updateToolStates(); update(); });
  gridButton.addEventListener("click", () => { showGrid = !showGrid; saveViewPrefs(); updateToolStates(); update(); });
  const viewClick = (name) => () => {
    try { setCameraView?.(name); }
    catch (error) { console?.warn?.("Senaatintori-kartta: kameranäkymä epäonnistui", error); }
  };
  squareViewButton.addEventListener("click", viewClick("square"));
  churchViewButton.addEventListener("click", viewClick("church"));
  topViewButton.addEventListener("click", viewClick("top"));
  resetViewButton.addEventListener("click", viewClick("start"));

  // Suuntima + kompassi (2026-12-23): taikurin paikka demon
  // getWizard-kutsusta (looginen wiz.x/z); varalla kameran
  // kohde, joka on seurannassa taikurin paikka.
  function currentWizard() {
    try {
      const w = getWizard?.();
      if (w && Number.isFinite(w.x) && Number.isFinite(w.z)) return { x: w.x, z: w.z };
    } catch { /* getWizard on vapaaehtoinen */ }
    try {
      const c = getCamera?.();
      if (c?.target) return { x: c.target[0], z: c.target[2] };
    } catch { /* ei taikuria */ }
    return null;
  }
  function currentBearing() {
    const w = currentWizard();
    if (!w || !bearingTarget) return null;
    const b = karttapohjaBearing(w.x, w.z, bearingTarget.x, bearingTarget.z);
    return {
      degrees: Math.round(b.degrees * 10) / 10,
      distanceM: Math.round(b.distanceM * 10) / 10,
      target: { ...bearingTarget },
    };
  }
  function syncCompassAndBearing() {
    if (Number.isFinite(compassDeg)) {
      const deg = Math.round(compassDeg);
      compassNeedle.style.transform = `rotate(${deg}deg)`;
      compassNeedle.style.opacity = "";
      compassLabel.textContent = `${karttapohjaCompassLabel(compassDeg)} · ${deg}°`;
      miniNeedle.style.transform = `rotate(${deg}deg)`;
      miniNeedle.style.opacity = "";
    } else {
      compassNeedle.style.transform = "rotate(0deg)";
      compassNeedle.style.opacity = "0.35";
      compassLabel.textContent = "–";
      miniNeedle.style.transform = "rotate(0deg)";
      miniNeedle.style.opacity = "0.35";
    }
    const b = currentBearing();
    if (bearingTarget && b) {
      bearingRow.style.visibility = "visible";
      bearingLabel.textContent = `Suuntima: ${karttapohjaCompassLabel(b.degrees)} ${Math.round(b.degrees)}° · ${Math.round(b.distanceM)} m${walking ? " · Kävelee kohteeseen" : ""}`;
      // Suuntimakupla minitilassa (kartan päällä, ei omaa riviä).
      bearingPill.textContent = `${karttapohjaCompassLabel(b.degrees)} ${Math.round(b.degrees)}° · ${Math.round(b.distanceM)} m${walking ? " · Kävelee" : ""}`;
    } else {
      bearingRow.style.visibility = "hidden";
      bearingLabel.textContent = "";
      bearingPill.textContent = "";
    }
    applyMiniOverlays();
  }
  // Canvasin eleet (2026-12-23, 2D-navigointi, mobiili ensin):
  // napautus = suuntiman kohde (+ kävelyn peruutus), pitkä
  // painallus (~800 ms, ilman vetoa, rengas täyttyy) = kävely
  // kohteeseen, veto = 3D-kameran kohteen siirto kartalla,
  // tuplanapautus (< 500 ms) = näkymien vaihto. Veto erotetaan
  // napautuksesta 12 px liikekynnyksellä; pitkä painallus
  // peruuntuu vedosta. Hiiren offsetX tai kosketuksen clientX
  // kelpaavat.
  function canvasPointerPos(event) {
    const rect = canvas.getBoundingClientRect?.() || { width: canvas.width, height: canvas.height, left: 0, top: 0 };
    const offX = Number.isFinite(event?.offsetX) ? event.offsetX
      : (Number.isFinite(event?.clientX) ? event.clientX - (rect.left || 0) : 0);
    const offY = Number.isFinite(event?.offsetY) ? event.offsetY
      : (Number.isFinite(event?.clientY) ? event.clientY - (rect.top || 0) : 0);
    return {
      offX, offY,
      clientX: Number.isFinite(event?.clientX) ? event.clientX : offX,
      clientY: Number.isFinite(event?.clientY) ? event.clientY : offY,
      rect,
    };
  }
  function canvasPointerWorld(pos) {
    const scaleX = canvas.width / (pos.rect.width || canvas.width);
    const scaleY = canvas.height / (pos.rect.height || canvas.height);
    const world = karttapohjaMapToWorld(pos.offX * scaleX, pos.offY * scaleY,
      canvas.width, canvas.height, karttapohjaViewBounds(mapView));
    return { x: Math.round(world.x * 10) / 10, z: Math.round(world.z * 10) / 10 };
  }
  function setBearingTarget(world) {
    bearingTarget = { ...world };
    syncCompassAndBearing();
    update();
  }
  canvas.addEventListener("pointerdown", (event) => {
    if (event?.button !== undefined && event.button !== 0) return;
    if (canvasGesture?.timer) clearTimeout(canvasGesture.timer);
    canvasGesture = { ...canvasPointerPos(event), moved: false, longPressed: false, timer: null, startedAt: Date.now() };
    canvasGesture.timer = setTimeout(() => {
      if (!canvasGesture || canvasGesture.moved) return;
      canvasGesture.longPressed = true;
      const world = canvasPointerWorld(canvasGesture);
      setBearingTarget(world);
      // Vahvistusrengas (2026-12-23 korjauskierros, kohta D):
      // pito laukaisi kävelyn — rengas jää painalluskohtaan
      // 1,2 s, jotta kuvakaappaus ehtii sen (800 ms pito on
      // liian lyhyt kuvattavaksi; rengas ei näkynyt tarkistuksessa).
      holdFlash = { offX: canvasGesture.offX, offY: canvasGesture.offY, at: Date.now() };
      try { onWalkTarget?.({ ...world }); } catch { /* kävelypyyntö on vapaaehtoinen */ }
    }, KARTTAPOHJA_LONG_PRESS_MS);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!canvasGesture) return;
    const pos = canvasPointerPos(event);
    const movedPx = Math.hypot(pos.clientX - canvasGesture.clientX, pos.clientY - canvasGesture.clientY);
    if (movedPx < KARTTAPOHJA_DRAG_MOVE_PX) return;
    if (canvasGesture.timer) { clearTimeout(canvasGesture.timer); canvasGesture.timer = null; }
    canvasGesture.moved = true;
    const world = canvasPointerWorld(pos);
    try { onMapPanTo?.(world.x, world.z); } catch { /* kameran veto on vapaaehtoinen */ }
  });
  function endCanvasGesture() {
    if (!canvasGesture) return;
    const gesture = canvasGesture;
    canvasGesture = null;
    if (gesture.timer) clearTimeout(gesture.timer);
    if (gesture.moved || gesture.longPressed) return;
    // Napautus: tuplanapautus (KARTTAPOHJA_DOUBLE_TAP_MS) vaihtaa
    // näkymät — sama ele kuin otsikkorivillä, ei erillistä
    // dblclickiä (tuplanapautus ei laukaise dblclickiä
    // luotettavasti kaikilla mobiiliselaimilla). Yksi napautus
    // asettaa suuntiman kohteen ja peruuttaa käynnissä olevan
    // kävelyn.
    const now = Date.now();
    if (now - lastCanvasClickAt < KARTTAPOHJA_DOUBLE_TAP_MS) {
      lastCanvasClickAt = 0;
      lastSwapAt = now;
      setSwapped(!swapped);
      return;
    }
    lastCanvasClickAt = now;
    setBearingTarget(canvasPointerWorld(gesture));
    try { onWalkTarget?.(null); } catch { /* kävelyn peruutus on vapaaehtoinen */ }
  }
  canvas.addEventListener("pointerup", endCanvasGesture);
  canvas.addEventListener("pointercancel", () => {
    if (canvasGesture?.timer) clearTimeout(canvasGesture.timer);
    canvasGesture = null;
  });
  // dblclick-varmistus (2026-12-23, kohta D): osa selaimista /
  // automaatio lähettää dblclick-tapahtuman tuplanapautuksesta —
  // jos osoitinpohjainen tuplanapautus ei juuri vaihtanut,
  // dblclick vaihtaa. Suoja kaksoisvaihtoa vastaan: jos vaihto
  // tapahtui alle ikkunan sisällä, dblclick ohitetaan.
  canvas.addEventListener("dblclick", () => {
    if (Date.now() - lastSwapAt < KARTTAPOHJA_DOUBLE_TAP_MS) return;
    lastSwapAt = Date.now();
    setSwapped(!swapped);
  });
  // Suuntiman kohteen tyhjennys (2026-12-23, minikartta-pienennys):
  // sama toiminto sekä laajennetun rivin ✕-napista että
  // minitilan suuntimakuplasta (napautus kuplaan).
  function clearBearingTarget() {
    bearingTarget = null;
    syncCompassAndBearing();
    update();
    try { onWalkTarget?.(null); } catch { /* kävelyn peruutus on vapaaehtoinen */ }
  }
  bearingClearButton.addEventListener("click", clearBearingTarget);
  // Tuplanapautus otsikkoriville vaihtaa näkymät (sama
  // ajoituslogiikka kuin canvasilla; napit ohitetaan, jotta
  // vaihtopainikkeen oma klikkaus ei tuplaannu).
  let lastHeaderTapAt = 0;
  header.addEventListener("click", (event) => {
    if (event.target && event.target.tagName === "BUTTON") return;
    const now = Date.now();
    if (now - lastHeaderTapAt < KARTTAPOHJA_DOUBLE_TAP_MS) {
      lastHeaderTapAt = 0;
      setSwapped(!swapped);
    } else {
      lastHeaderTapAt = now;
    }
  });
  swapButton.addEventListener("click", () => setSwapped(!swapped));

  // Minitilan peittoelementit (2026-12-23, minikartta-pienennys):
  // minikompassi + laajennusnappi kartan kulmissa, suuntimakupla
  // alareunassa. Laajennusnappi näkyy myös laajennetussa (⤡,
  // sulkee takaisin miniksi), mutta ei koko ruudulla (vaihto
  // hoituu otsikon napista) eikä pienennettynä/suljettuna.
  function applyMiniOverlays() {
    const mini = !expanded && !swapped && !minimized && open;
    if (miniCompass) miniCompass.style.display = mini ? "" : "none";
    if (expandButton) expandButton.style.display = open && !minimized && !swapped ? "" : "none";
    if (bearingPill) bearingPill.style.display = mini && bearingPill.textContent ? "" : "none";
  }
  // Laajennus/pienennys (2026-12-23, minikartta-pienennys):
  // oletus on aina mini; laajennus on istunnon tila, eikä
  // tallennettua laajennusta palauteta latausten yli.
  // Vaihdossa (koko ruutu) kromi näkyy laajennuksesta
  // riippumatta; vaihdosta palattaessa edellinen tila palaa.
  function setExpanded(value) {
    const next = !!value;
    if (next === expanded) return expanded;
    expanded = next;
    if (expandButton) {
      expandButton.textContent = expanded ? "⤡" : "⤢";
      expandButton.setAttribute("aria-label", expanded ? "Pienennä kartta" : "Laajenna kartta");
    }
    applyVisibility();
    return expanded;
  }
  function applyVisibility() {
    // Paneeli on flex-sarake molemmissa tiloissa (2026-12-23,
    // minikartta): body (flex 1) rajautuu paneelin
    // enimmäiskorkeuteen ja ohjainalue rullaa sen sisällä.
    panel.style.display = open ? "flex" : "none";
    panel.style.flexDirection = "column";
    if (open) clampPanelIntoHost();
    reopen.style.display = open ? "none" : "";
    // Body on flex-sarake molemmissa tiloissa (2026-12-23,
    // minikartta): minissäkin, jotta ohjainalueen rullaus
    // toimii paneelin enimmäiskorkeuden rajoissa. Pienennettynä
    // body piilossa.
    body.style.display = minimized ? "none" : "flex";
    body.style.flexDirection = "column";
    body.style.minHeight = "0px";
    minButton.textContent = minimized ? "+" : "–";
    // Minikartta (2026-12-23, minikartta-pienennys): oletus on
    // VAIN kartta — otsikkorivi, kompassirivi ja suuntimarivi
    // näkyvät vain laajennetussa paneelissa tai koko ruudulla
    // (vaihdettuna kromi on aina näkyvissä). Pienennettynä
    // näkyy vain otsikko (vanha käyttäytyminen). Suuntimarivi
    // varaa tilansa yhä visibilityllä (ei displayllä), jotta
    // canvas ei siirry suuntiman asetuksen yhteydessä.
    const fullChrome = (expanded || swapped) && !minimized && open;
    header.style.display = minimized || fullChrome ? "flex" : "none";
    compassRow.style.display = fullChrome ? "flex" : "none";
    bearingRow.style.display = fullChrome ? "flex" : "none";
    applyMiniOverlays();
    applyControlsVisibility();
  }
  function setOpen(value) {
    open = !!value;
    prefs.open = open;
    writePrefs(storage, prefs);
    applyVisibility();
    if (open) update();
    return open;
  }
  function setMinimized(value) {
    minimized = !!value;
    prefs.minimized = minimized;
    writePrefs(storage, prefs);
    applyVisibility();
    return minimized;
  }
  // Kävelyn tila (2026-12-23, 2D-navigointi): demo ilmoittaa,
  // käveleekö taikuri parhaillaan suuntiman kohteeseen —
  // suuntiman lukema näyttää silloin "Kävelee kohteeseen".
  function setWalking(active) {
    walking = !!active;
    syncCompassAndBearing();
    return walking;
  }
  minButton.addEventListener("click", () => setMinimized(!minimized));
  closeButton.addEventListener("click", () => setOpen(false));
  reopen.addEventListener("click", () => setOpen(true));

  function clampPanelIntoHost({ userDrag = false } = {}) {
    // Vaihdettuna paneeli on koko ruudun kiinteä asettelu —
    // sitä ei rajata mini-sijaintiin.
    if (swapped) return { left: parseInt(panel.style.left, 10) || 0, top: parseInt(panel.style.top, 10) || 0 };
    // Näkyvä suorakulmio (2026-12-23, zoom-bugi): nipistys-
    // zoomilla näkyvä alue on osa layout-näkymää.
    const visible = karttapohjaVisibleRect(view);
    const curLeft = parseInt(panel.style.left, 10);
    const curTop = parseInt(panel.style.top, 10);
    // Käyttäjän veto (korjauskierros 4b): ei rajoituksia —
    // sijainti jää siihen minne käyttäjä sen veti, myös
    // osittain ruudun ulkopuolelle / ylätunnisteen päälle.
    // Vedon aikana ei tehdä leveys-, korkeus- eikä
    // sovitusmuutoksia lainkaan (ei takaisinponnahdusta).
    if (userDrag) {
      return {
        left: Number.isFinite(curLeft) ? curLeft : 8,
        top: Number.isFinite(curTop) ? curTop : defaultTop,
      };
    }
    // Muut kutsut (lataus, koonmuutos, laajennus, vaihto):
    // vain latausajan palautus — kokonaan ruudun ulkopuolella
    // oleva sijainti palautetaan oletukseen, muuten sijainti
    // jää siihen minne käyttäjä sen jätti. Ei HUD-lattiaa,
    // ei näkyvän suorakulmion rajausta, ei katon sovitusta
    // (korjauskierros 4b; kierros 4 sovitti katon alle).
    // Ylikokosääntö on pois istunnossa (opts.oversize = false,
    // korjauskierros 5, kohta c): se on latausajan sääntö —
    // istunnon aikainen Koko-kasvatus ei saa vetää sijaintia
    // oletukseen kesken kasvattamisen. Tallennetun ylikoon
    // hoitaa latauspaikka (mini2dWidth + recover, yllä).
    const rect = panel.getBoundingClientRect?.();
    const pos = karttapohjaRecoverPanelPosition(
      { left: curLeft, top: curTop,
        width: rect?.width || panel.offsetWidth || mini2dWidth,
        height: rect?.height || panel.offsetHeight || 220 },
      visible, { left: 8, top: defaultTop }, { oversize: false });
    panel.style.left = pos.left + "px";
    panel.style.top = pos.top + "px";
    // Leveys (2026-12-23, minikartta): laajennettu paneeli on
    // leveämpi, jotta 160 px korkea canvas säilyttää
    // kuvasuhteensa; mini-tilassa istunnon leveys.
    // Leveys asetetaan ennen mittausta, jotta rajaus lasketaan
    // uudella leveydellä. Laajennuksen levennys ei tallennu
    // mini2dWidthiin (se on vain Koko-napeista). Leveyttä ei
    // rajata (korjauskierros 4b): käyttäjän leveys pätee myös
    // laajennetussa, eikä maxWidth-katto leikkaa sitä.
    const widePanel = expanded && !minimized && open;
    if (widePanel) {
      const wantW = Math.max(mini2dWidth, KARTTAPOHJA_MAP_EXPANDED_MIN_WIDTH);
      panel.style.width = wantW + "px";
    } else {
      panel.style.width = mini2dWidth + "px";
    }
    // Karttacanvasin korkeus + paneelin katto (2026-12-23,
    // joystick-korjaus + minikartta): korkea paneeli ei saa
    // peittää #controls-riviä — joystick jäi paneelin taakse
    // selaintarkistuksessa, kun paneeli kasvoi korkeaksi.
    // Laajennettu: paneelin enimmäiskorkeus käytettävissä
    // olevaan tilaan, ohjainalue rullaa sisäisesti, kartta ei
    // kutistu lainkaan. Mini: canvasin korkeusraja (min 160 px).
    // Pienennettynä tai suljettuna canvas on piilossa, joten
    // mittaukset eivät päde. Sijaintia ei siirretä tässä
    // (korjauskierros 4b): katon sovitus (karttapohjaPanelFitTop)
    // on enää puhdas apuri, paneeli ei käytä sitä.
    if (!minimized && open) {
      try {
        const scale = Number.isFinite(visible.scale) && visible.scale > 0 ? visible.scale : 1;
        const controlsTopVisual = documentRef.querySelector?.("#controls")?.getBoundingClientRect?.().top;
        const controlsTop = karttapohjaControlsTopLayout(controlsTopVisual, visible);
        const panelW = (rect?.width || panel.offsetWidth || mapLayout.width) / scale;
        const panelH = (rect?.height || panel.offsetHeight || 220) / scale;
        if (widePanel && Number.isFinite(controlsTop)) {
          // (korjauskierros 4): enimmäiskorkeus lasketaan
          // paneelin TODELLISESTA yläreunasta (pos.top), ei
          // lattiasta — matalalle vedetty/tallennettu paneeli
          // ei saa kasvaa #controls-rivin päälle, muuten
          // kartta leikkautuu ruudun ulkopuolelle.
          panel.style.maxHeight = Math.max(0, Math.round(controlsTop - 8 - pos.top)) + "px";
          canvas.style.height = "auto";
          canvas.style.width = "100%";
          canvas.style.margin = "";
        } else {
          // (korjauskierros 5, kohta a): minipaneelillakin on
          // enimmäiskorkeus, jotta valtava paneeli vierittyy
          // paneelin sisällä (overflow:auto) eikä kasva
          // ruudun yli — otsikkorivi (sticky, laajennetussa)
          // ja ⤢-nappi pysyvät tavoitettavissa. Katto koskee
          // vain näkyvää laatikkoa, ei käyttäjän valitsemaa
          // kokoa: sisältö rullaa, koko säilyy.
          if (Number.isFinite(controlsTop)) {
            panel.style.maxHeight = Math.max(0, Math.round(controlsTop - 8 - pos.top)) + "px";
          } else {
            const visH = Number.isFinite(visible.height) ? visible.height : 768;
            const visTop = Number.isFinite(visible.top) ? visible.top : 0;
            panel.style.maxHeight = Math.max(0, Math.round(visTop + visH - pos.top - 8)) + "px";
          }
          const canvasRect = canvas.getBoundingClientRect?.();
          const canvasH = ((canvasRect?.height || 0) / scale)
            || (panelW * KARTTAPOHJA_MAP_CANVAS_HEIGHT / KARTTAPOHJA_MAP_CANVAS_WIDTH);
          const capped = karttapohjaPanelCanvasHeight({
            panelHeight: panelH, canvasHeight: canvasH,
            canvasFullHeight: panelW * KARTTAPOHJA_MAP_CANVAS_HEIGHT / KARTTAPOHJA_MAP_CANVAS_WIDTH,
            floorTop: pos.top, controlsTop,
          });
          if (capped === null) {
            canvas.style.height = "auto";
            canvas.style.width = "100%";
            canvas.style.margin = "";
          } else {
            // Kartta skaalautuu paneelin sisällä (korjauskierros
            // 4b): kapea paneeli ei levene kartan mukaan —
            // rajattu canvas (min 160 px) olisi leveämpi kuin
            // paneeli, joten kartta pienennetään paneelin
            // leveyteen sen sijaan että paneeli kasvaisi.
            const naturalW = Math.round(capped * KARTTAPOHJA_MAP_CANVAS_WIDTH / KARTTAPOHJA_MAP_CANVAS_HEIGHT) + 12;
            const curW = parseInt(panel.style.width, 10) || panelW;
            if (naturalW > curW) {
              canvas.style.height = "auto";
              canvas.style.width = "100%";
              canvas.style.margin = "";
            } else {
              canvas.style.height = capped + "px";
              canvas.style.width = "auto";
              canvas.style.margin = "0 auto";
            }
          }
        }
      } catch { /* korkeusraja on best-effort; paneeli toimii ilmankin */ }
    }
    return pos;
  }
  // Avausnappi (🗺 Kartta) on aina tavoitettavissa: sama
  // näkyvä suorakulmio + HUD-lattia kuin paneelilla.
  function clampReopenIntoView() {
    const visible = karttapohjaVisibleRect(view);
    let hudBottom = null;
    try { hudBottom = documentRef.querySelector?.("#hud")?.getBoundingClientRect?.().bottom; } catch { /* ei HUD-mittausta */ }
    const floor = karttapohjaHudFloorLayout(hudBottom, visible, defaultTop);
    reopen.style.left = (visible.left + 8) + "px";
    reopen.style.top = floor + "px";
  }
  const onMapResize = () => {
    if (swapped) { applyFullscreenLayout(); update(); return; }
    const pos = clampPanelIntoHost();
    clampReopenIntoView();
    mini2dPos = { left: pos.left, top: pos.top };
    prefs.left = pos.left;
    prefs.top = pos.top;
    saveMini2dPrefs();
  };
  view.addEventListener?.("resize", onMapResize);
  // Nipistyszoom (2026-12-23, zoom-bugi): visualViewport
  // muuttuu ilman window-resizea. Zoomi ei siirrä paneelia
  // (korjauskierros 4b): sijainti on käyttäjän valinta myös
  // zoomattuna — vain avausnappi rajataan näkyvään alueeseen.
  // ÄLÄ tallenna zoomattua sijaintia prefseihin (kotipaikka säilyy).
  const onVisualViewportChange = () => {
    if (swapped) { applyFullscreenLayout(); update(); return; }
    clampReopenIntoView();
  };
  view.visualViewport?.addEventListener?.("resize", onVisualViewportChange);
  view.visualViewport?.addEventListener?.("scroll", onVisualViewportChange);

  let drag = null;
  const onDragMove = (event) => {
    if (!drag) return;
    panel.style.left = Math.round(drag.left + (event.clientX - drag.x)) + "px";
    panel.style.top = Math.round(drag.top + (event.clientY - drag.y)) + "px";
    // Käyttäjän veto (korjauskierros 4b): ei rajoituksia —
    // ikkuna jää siihen minne käyttäjä sen veti, myös osittain
    // ruudun ulkopuolelle / ylätunnisteen päälle. Ei lattiaa,
    // ei näkyvän alueen rajausta, ei katon sovitusta vedon aikana.
    clampPanelIntoHost({ userDrag: true });
  };
  const onDragEnd = () => {
    if (!drag) return;
    drag = null;
    mini2dPos = { left: parseInt(panel.style.left, 10), top: parseInt(panel.style.top, 10) };
    prefs.left = mini2dPos.left;
    prefs.top = mini2dPos.top;
    saveMini2dPrefs();
    view.removeEventListener?.("pointermove", onDragMove);
    view.removeEventListener?.("pointerup", onDragEnd);
    view.removeEventListener?.("pointercancel", onDragEnd);
  };
  // Paneelin raahaus (2026-12-23, minikartta-pienennys): minissä
  // otsikko on piilossa, joten raahaus alkaa myös kompassikiekosta
  // (minitilan ainoa "kahva"); laajennetussa otsikkorivistä
  // kuten ennen. Napit eivät aloita raahausta, koko ruudulla
  // ei raahata (paneeli on kiinteä).
  function beginPanelDrag(event) {
    if (swapped) return;
    if (event.target && event.target.tagName === "BUTTON") return;
    event.preventDefault?.();
    drag = {
      x: event.clientX, y: event.clientY,
      left: parseInt(panel.style.left, 10) || 8,
      top: parseInt(panel.style.top, 10) || mapLayout.top,
    };
    view.addEventListener?.("pointermove", onDragMove);
    view.addEventListener?.("pointerup", onDragEnd);
    view.addEventListener?.("pointercancel", onDragEnd);
  }
  header.addEventListener("pointerdown", beginPanelDrag);
  miniCompass.addEventListener("pointerdown", beginPanelDrag);

  // ---- Vaihto lennosta (2026-12-23, mobiili ensin) ----
  // Vain roolit vaihtuvat: 2D koko ruudulle / 3D mini-ikkunaan
  // tai takaisin. Näkymiä ei rakenneta uudelleen: kamera,
  // taikuri, aika, kohde ja diag säilyvät, koska ne elävät
  // demon/kartan tilassa, eivät ikkunan asettelussa.
  function applyFullscreenLayout() {
    // Koko ruudun 2D: ylätunnisteen (#hud) alle, alhaalla
    // joystickin/toimintonappien (#controls) yläpuolelle —
    // #hud ja #controls pysyvät käytettävinä (z-index 2 >
    // paneelin 1). Mitataan joka kerta (hud kasvaa kapealla
    // näytöllä, controlsin korkeus vaihtelee napeista).
    let hudBottom = null;
    try { hudBottom = documentRef.querySelector?.("#hud")?.getBoundingClientRect?.().bottom; } catch { /* ei HUD-mittausta */ }
    let controlsTop = null;
    try { controlsTop = documentRef.querySelector?.("#controls")?.getBoundingClientRect?.().top; } catch { /* ei controls-mittausta */ }
    const bounds = karttapohjaFullscreenBounds(hudBottom, controlsTop, karttapohjaVisibleRect(view));
    const floor = bounds.top;
    const bottomPad = bounds.bottom;
    panel.style.position = "fixed";
    panel.style.left = "0px";
    panel.style.right = "0px";
    panel.style.top = floor + "px";
    panel.style.bottom = bottomPad + "px";
    panel.style.width = "auto";
    panel.style.maxWidth = "none";
    panel.style.zIndex = "1";
    panel.style.display = "flex";
    panel.style.flexDirection = "column";
    panel.style.maxHeight = "";
    body.style.flex = "1 1 auto";
    body.style.minHeight = "0px";
    body.style.display = minimized ? "none" : "flex";
    body.style.flexDirection = "column";
    canvas.style.flex = "1 1 auto";
    canvas.style.minHeight = KARTTAPOHJA_MAP_CANVAS_MIN_HEIGHT + "px";
    canvas.style.height = "100%";
    // Ohjainalue koko ruudulla: sisällön korkuinen, rullaa
    // tarvittaessa — canvas (flex 1, min 160 px) ei kutistu
    // sen alle.
    controlsScroll.style.flex = "0 1 auto";
    sizeRow.style.display = "none"; // Koko-napit eivät toimi koko ruudulla
    // Canvasin tausta vastaamaan näkyvää kokoa (ei venytystä).
    const cw = canvas.clientWidth || canvas.width;
    const ch = canvas.clientHeight || canvas.height;
    if (cw > 0 && ch > 0 && (canvas.width !== cw || canvas.height !== ch)) {
      canvas.width = Math.round(cw);
      canvas.height = Math.round(ch);
    }
    // Koko ruudulla kromi näkyy aina (2026-12-23,
    // minikartta-pienennys): otsikko + kompassi-/suuntimarivit
    // esiin, minin peittoelementit piiloon.
    applyVisibility();
  }
  function applyMiniLayout() {
    // Mini-2D: palauta tallennettu sijainti + istunnon leveys.
    // Paneeli on flex-sarake myös minissä (2026-12-23,
    // minikartta), jotta ohjainalue rullaa enimmäiskorkeuden
    // rajoissa; canvas ei kutistu (flex 0 0 auto).
    panel.style.position = "absolute";
    panel.style.right = "";
    panel.style.bottom = "";
    panel.style.width = mini2dWidth + "px";
    panel.style.zIndex = "130";
    panel.style.display = "flex";
    panel.style.flexDirection = "column";
    panel.style.left = mini2dPos.left + "px";
    // Tallennettu sijainti sellaisenaan (korjauskierros 4b):
    // latausajan palautus on jo tehty luonnissa, eikä vaihtoa
    // takaisin miniksi rajata uudelleen.
    panel.style.top = mini2dPos.top + "px";
    body.style.flex = "1 1 auto";
    body.style.minHeight = "0px";
    body.style.flexDirection = "column";
    canvas.style.flex = "0 0 auto";
    canvas.style.minHeight = "";
    canvas.style.height = "auto";
    controlsScroll.style.flex = "1 1 auto";
    sizeRow.style.display = "flex"; // takaisin riviksi ("" poistaisi cssTextin display:flexin -> block, napit pinoon)
    // Tausta takaisin 660×580 (mini-koko, ei venytystä).
    if (canvas.width !== KARTTAPOHJA_MAP_CANVAS_WIDTH || canvas.height !== KARTTAPOHJA_MAP_CANVAS_HEIGHT) {
      canvas.width = KARTTAPOHJA_MAP_CANVAS_WIDTH;
      canvas.height = KARTTAPOHJA_MAP_CANVAS_HEIGHT;
    }
    clampPanelIntoHost();
    applyVisibility();
  }
  function setSwapped(value) {
    const next = !!value;
    if (next === swapped) return swapped;
    // Mini-sijainti + -koko talteen ennen koko ruudulle menoa.
    if (next) {
      mini2dPos = { left: parseInt(panel.style.left, 10) || 8, top: parseInt(panel.style.top, 10) || defaultTop };
      // Laajennettu leveys (~190 px) ei ole mini-koko: lue
      // tyylistä vain, kun paneeli on mini-tilassa.
      if (!expanded) mini2dWidth = parseInt(panel.style.width, 10) || mini2dWidth;
    }
    swapped = next;
    prefs.swapped = swapped;
    saveMini2dPrefs();
    if (swapped) applyFullscreenLayout();
    else applyMiniLayout();
    update();
    try { onSwapChange?.(swapped); } catch (error) { console?.warn?.("Senaatintori-kartta: vaihdon ilmoitus epäonnistui", error); }
    return swapped;
  }

  const layers = renderKarttapohjaLayers(documentRef, world);

  function update() {
    if (destroyed || !open) return false;
    const ctx = canvas.getContext?.("2d");
    if (!ctx) return false;
    let camera = null;
    try { camera = getCamera?.() || null; } catch { camera = null; }
    // Kompassi samasta kamerasta kuin merkki (samaa mieltä aina).
    compassDeg = null;
    if (camera) {
      try { compassDeg = karttapohjaYawToCompassDeg(karttapohjaMarkerHeading(camera).yaw); } catch { compassDeg = null; }
    }
    syncCompassAndBearing();
    if (minimized) return false;
    const wizard = currentWizard();
    // Seikka-peli (2026-12-23): kristallit + ihmiset kartalle
    // demon getGame-kutsusta; virhe ei kaada kartan piirtoa.
    let game = null;
    try { game = getGame?.() || null; } catch { game = null; }
    // Pitkän painalluksen rengas (2026-12-23): painalluksen
    // aikana piirretään täyttyvä rengas painalluskohtaan —
    // käyttäjä näkee, milloin pito muuttuu kävelyksi. Rengas
    // päivittyy 250 ms välein (tämä ajastin) ilman erillistä
    // väliä; veto tai nosto tyhjentää eleen, joten rengas
    // katoaa.
    let hold = null;
    const g = canvasGesture;
    if (g && !g.moved && !g.longPressed && Number.isFinite(g.startedAt)) {
      const rect = canvas.getBoundingClientRect?.() || { width: canvas.width, height: canvas.height };
      hold = {
        x: g.offX * (canvas.width / (rect.width || canvas.width)),
        y: g.offY * (canvas.height / (rect.height || canvas.height)),
        progress: karttapohjaHoldProgress(Date.now() - g.startedAt),
      };
    } else if (holdFlash && Date.now() - holdFlash.at < 1200) {
      // Vahvistusrengas pitkän painalluksen jälkeen (2026-12-23,
      // kohta D): täysi rengas painalluskohdassa 1,2 s kävelyn
      // alkamisesta, jotta kuvakaappaus ehtii sen.
      const rect = canvas.getBoundingClientRect?.() || { width: canvas.width, height: canvas.height };
      hold = {
        x: holdFlash.offX * (canvas.width / (rect.width || canvas.width)),
        y: holdFlash.offY * (canvas.height / (rect.height || canvas.height)),
        progress: 1,
      };
    }
    return drawKarttapohjaMap(ctx, {
      width: canvas.width, height: canvas.height,
      layers, camera,
      showTracks, showPark, showGrid,
      view: mapView, wizard, bearingTarget, hold, game,
    });
  }

  const timer = setInterval(update, 250);
  host.append(panel, reopen);
  if (open) clampPanelIntoHost();
  clampReopenIntoView(); // avausnappi näkyvissä myös zoomattuna
  applyVisibility();
  updateToolStates();
  // Tallennettu vaihto (prefs.swapped): 2D alkaa koko ruudulla.
  // onSwapChangea ei kutsuta luonnissa — demo lukee tilan
  // getState().swapped-kentästä ja asettaa 3D-puolen itse.
  if (swapped) applyFullscreenLayout();
  update();

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    clearInterval(timer);
    if (canvasGesture?.timer) clearTimeout(canvasGesture.timer);
    canvasGesture = null;
    view.removeEventListener?.("resize", onMapResize);
    view.visualViewport?.removeEventListener?.("resize", onVisualViewportChange);
    view.visualViewport?.removeEventListener?.("scroll", onVisualViewportChange);
    onDragEnd();
    prefs.timeHour = timeHour;
    prefs.timeAuto = timeAuto;
    writePrefs(storage, prefs);
    panel.remove?.();
    reopen.remove?.();
  }

  // Demon kellon päivitys apuikkunaan (automaattinen kierto):
  // päivittää liukusäätimen + kellonajan näyttämättä
  // kutsuvan onChangea takaisin (demo tietää jo uuden ajan).
  function setTimeOfDay(hour, auto) {
    const next = Number(hour);
    if (!Number.isFinite(next)) return false;
    timeHour = karttapohjaQuantizeHour(next);
    if (typeof auto === "boolean") timeAuto = auto;
    syncTimeUi();
    return true;
  }

  return Object.freeze({
    element: panel, canvas, update, setOpen, setMinimized, setSwapped, setExpanded, setWalking, setTimeOfDay, setBearingTarget, clearBearingTarget, destroy,
    getState: () => ({
      open, minimized, swapped, expanded,
      compassDeg,
      bearing: currentBearing(),
      walking,
      walkTarget: walking && bearingTarget ? { ...bearingTarget } : null,
      // Koko ruudulla leveys on näkyvä canvas-leveys (style.width
      // on "auto"); minissä paneelin leveys.
      width: swapped ? Math.round(canvas.clientWidth || canvas.width) : parseInt(panel.style.width, 10),
      view: { zoom: mapView.zoom, center: mapView.center ? { ...mapView.center } : null },
      showTracks, showPark, showGrid, controlsPinned,
      time: { hour: timeHour, auto: timeAuto },
    }),
  });
}
