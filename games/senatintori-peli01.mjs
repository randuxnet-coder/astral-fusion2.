/**
 * Seikka-peli: kristallit + ihmiset (Mika 2026-12-23 19:38–19:54 EET).
 *
 * Taikuri välttelee ihmisiä ja kerää kristalleja, jotka palautetaan
 * pieneen karuselliin — osissa saa palauttaa. Ihmiseen koskettaessa
 * menetetään yksi kolmesta elämästä JA kaikki kannetut (ei vielä
 * palautetut) kristallit palaavat takaisin kentälle alkuperäisille
 * paikoilleen. Ihmiset hakeutuvat taikurin seuraan, kohtuullisen
 * hitaasti.
 *
 * Tasot 1–13 (Mika 2026-12-23 19:54): tasolla n kentällä on n
 * kristallia (ensimmäiset n 13 maamerkkipaikasta) ja ihmiset ovat
 * nopeampia kuin edellisellä tasolla (0,5 + 0,1×(n−1) m/s; taso 13:
 * 1,7 m/s — yhä hitaampia kuin taikurin kävely 2,2 m/s). Taso
 * valmistuu kun sen kaikki kristallit on palautettu karuselliin →
 * seuraava taso. Voitto = tason 13 valmistuminen. Elämät (3)
 * säilyvät tasojen yli.
 *
 * Puhdas logiikka, ei Babylon/DOM/storage-riippuvuutta — testattavissa
 * Nodella. Ihmisten liike käyttää samaa pyyhkäistyä
 * `resolveWizardMove`-tarkistusta kuin taikuri, joten ihmiset eivät
 * läpäise seiniä (eivät kirkon eteläseinää, tapaus x 7–12,
 * z −15…−55, selaintarkistus 2026-12-23). Ihmiset pysyvät maan
 * tasalla: portaiden käytävä on suljettu ylimääräisellä
 * "building"-laatikolla (SENATINTORI_PELI_PORTAAT_ESTE), joten he
 * eivät nouse portaille/terassille; eivät nouse ratikkaan eivätkä
 * nosturitasanteelle (sinne ei ole kävelyreittiä maasta).
 *
 * Kehityskierros 1 (Mika 2026-12-23 20:46 EET):
 * - Loitsu jäädyttää lähimmät ihmiset (8 m, 3 s, jäähdytys 10 s) —
 *   vain 3.0:lla (demo välittää loitsun `freeze`-syötteenä).
 * - Ihmisillä havaintosäde: vaeltelu → jahti ≤ tason säteen
 *   (taso 1: 8 m, taso 5+: 15 m; korjauskierros 6) → kiinnostuksen
 *   menetys >25 m; varoitus kun jahtaava ihminen ≤6 m; tason
 *   alussa 6 s armahdus, jolloin ei jahdata (korjauskierros 6).
 * - Koukku noutaa korkeista kristalleista patsaan huipun (10,5 m)
 *   ja karusellin katon (6,2 m); kupoli (47,9 m) jää ulottumattomiin.
 *   Koukulla kerätty kristalli palauttaa yhden elämän (max 3).
 * - Yötasot 3/6/9/12 (`peliIsNightLevel`); ennätykset
 *   (paras taso + voitot) tallentuvat pelin tallennukseen.
 * - Karusellin edistyminen (`peliProgress`): tasot + palautukset.
 *
 * Kirjaston 3 kristallia (patsaan huippu 10,5 m, karusellin katto
 * 6,2 m, kupoli 47,9 m) EIVÄT kuulu pelin 13:een — ne ovat
 * kävelevän taikurin ulottumattomissa. Pelin kristallit ovat
 * erillinen maan tasalla oleva sarja; koordinaatit on johdettu
 * kirjaston datasta (pysäkit LOOP_STOPSista, karuselli
 * square:carousel-osista, portaat/terassi kirkko-portaat-
 * moduulista, patsas square:statue-osista, nosturi
 * square:crane-osista, lounaiskulma salaperäisen laatikon
 * kohdalta) ja varmistettu collidesAt-tarkistuksella (testit).
 */
import { resolveWizardMove } from "../astral-graphics/taikuri-3-0-logic01.mjs";
import { KIRKKO_PORTAAT_X0, KIRKKO_PORTAAT_X1, KIRKKO_PORTAAT_ASKELMAT } from "./senatintori-kirkko-portaat01.mjs";

/** Tasojen määrä (1–13) ja liikkuvien ihmisten määrä (kiinteä). */
export const SENATINTORI_PELI_TASOJA = 13;
export const SENATINTORI_PELI_IHMISIA = 6;
/** Elämät koko pelin ajan (säilyvät tasojen yli). */
export const SENATINTORI_PELI_ELAMAT = 3;
/** Keräys 2,5 m säteellä (sama kuin kirjaston collectRadius). */
export const SENATINTORI_PELI_KERAYS_SADE_M = 2.5;
/** Palautus karusellin lavan luona 4 m säteellä (korjauskierros 2:
 *  2,5 m oli liian ahdas — lava on 7×7 m ja palautuspiste sen
 *  lounaiskulmassa; 4 m kattaa lavan kulman + lähestymisen). */
export const SENATINTORI_PELI_TOIMITUS_SADE_M = 4;
/** Kosketus ihmiseen 0,6 m säteellä. Tätä ei pidä kasvattaa
 *  kosketusnäytön epätarkkuuden vuoksi: kyse on NPC:n ja pelaajan
 *  törmäys-/elämärangaistuksesta, ei ohjaimen osumatarkkuudesta.
 *  0,8 m osoittautui liian väljäksi (korjauskierros 6). */
export const SENATINTORI_PELI_KOSKETUS_SADE_M = 0.6;
/** Keräys vaatii myös korkeuden: taikurin jalat enintään 2 m
 *  kristallin maan korkeudesta (terassin kristallia ei saa
 *  kerättyä terassin alta). */
export const SENATINTORI_PELI_KORKEUS_SADE_M = 2.0;
/** Koskemattomuus kosketuksen jälkeen (s), taikuri välkkyy. */
/** Kosketuksessa pudonnut kristalli: taikurin on poistuttava
 *  vähintään 5 m pudotuspaikasta ennen kuin sen voi kerätä
 *  uudelleen (korjauskierros 2: pelkkä 2 s tauko ei riittänyt —
 *  paikallaan seissyt taikuri keräsi kristallin takaisin heti
 *  tauon päätyttyä, joten kosketus maksoi vain elämän).
 *  Pudotuspaikka on taikurin paikka kosketushetkellä. */
export const SENATINTORI_PELI_PUDOTUS_ETAISYYS_M = 5;
export const SENATINTORI_PELI_KOSKEMATTOMUUS_S = 2;
/** Loitsun jäädytys (kehityskierros 1): säde 8 m, kesto 3 s,
 *  jäähdytys 10 s. Vain 3.0:lla (loitsu on 3.0:n toiminto). */
export const SENATINTORI_PELI_JAADYTYS_SADE_M = 8;
export const SENATINTORI_PELI_JAADYTYS_KESTO_S = 3;
export const SENATINTORI_PELI_JAADYTYS_JAAHDYTYS_S = 10;
/** Havaintosäde (kehityskierros 1): jahti alkaa ≤15 m,
 *  kiinnostus menetetään >25 m; vaeltelu on hidasta (0,3 m/s).
 *  Korjauskierros 6: säde kasvaa tasoittain — tasolla 1 vain
 *  8 m (+2 m/taso, enintään 15 m) — jotta ihmiset eivät lähde
 *  jahtiin torin toiselta laidalta heti pelin alussa, vaan
 *  taikuri ehtii kristallille ennen kuin kukaan huomaa häntä.
 *  Nopeus (0,5 + 0,1×(n−1) m/s) ja tasojen kristallimäärä
 *  säilyvät speksin mukaisina. */
export const SENATINTORI_PELI_HAVAINTOSADE_M = 15;
export const SENATINTORI_PELI_HAVAINTOSADE_MENETYS_M = 25;
export const SENATINTORI_PELI_VAELLUS_NOPEUS_M_S = 0.3;
/** Havaintosäde tasolla n (m): 8 m tasolla 1, +2 m/taso,
 *  enintään 15 m (tasolta 5 alkaen täysi säde). */
export function peliHavaintosade(taso) {
  const n = Math.max(1, Math.min(SENATINTORI_PELI_TASOJA, Math.floor(taso) || 1));
  return Math.min(SENATINTORI_PELI_HAVAINTOSADE_M, 8 + 2 * (n - 1));
}
/** Armahdusaika tason alussa (s, korjauskierros 6): tason
 *  ensimmäiset 6 s ihmiset vaeltavat eivätkä jahdaa — pelaaja
 *  ehtii orientoitua ja liikkeelle ennen kuin jahti alkaa.
 *  Koskee myös tason vaihtoa (ihmiset syntyvät uudelleen). */
export const SENATINTORI_PELI_ARMAHDUS_S = 6;
/** Vaelluskohteen voimassaolo (s): uusi kohde, kun vanha on
 *  saavutettu tai aika loppuu — ihminen ei työnnä seinää
 *  ikuisesti, jos kohde on rakennuksen takana. */
export const SENATINTORI_PELI_VAELLUS_KOHDE_S = 6;
/** Varoitus kun jahtaava ihminen ≤6 m päässä. */
export const SENATINTORI_PELI_VAROITUS_SADE_M = 6;
/** Karusellin pyöriminen (kehityskierros 1): täydellä
 *  edistymisellä 0,6 rad/s (kierros ~10 s). */
export const SENATINTORI_PELI_KARUSELLI_MAX_PYORIMISNOPEUS = 0.6;
/** Korkeat kristallit (kehityskierros 1): kirjaston 3 kristallia,
 *  kerättävissä vain nosturin koukulla (tai kuormalla) 2,5 m
 *  säteellä. Koukku 4–42 m: patsas (10,5 m) ja karusellin katto
 *  (6,2 m) ulottuvilla; kupoli (47,9 m) EI (reachable: false).
 *  Eivät kuulu 13:n sarjaan; koukulla kerätty palauttaa elämän. */
export const SENATINTORI_PELI_KORKEAT_KRISTALLIT = Object.freeze([
  { id: "korkea:sininen", label: "Sininen kristalli · patsaan huippu", color: "#35c8ff", x: 3, y: 10.5, z: 5, reachable: true, sourceId: "senatintori:crystal:blue" },
  { id: "korkea:kultainen", label: "Kultainen kristalli · karusellin katto", color: "#ffd23e", x: 15, y: 6.2, z: 11, reachable: true, sourceId: "senatintori:crystal:gold" },
  { id: "korkea:violetti", label: "Violetti kristalli · keskikupoli", color: "#b45cff", x: -16, y: 47.9, z: -72, reachable: false, sourceId: "senatintori:crystal:violet" },
]);

/** Yötaso (kehityskierros 1): joka kolmas taso (3, 6, 9, 12). */
export function peliIsNightLevel(level) {
  const n = Math.floor(level) || 1;
  return n % 3 === 0;
}

/** Korkeat kristallit alkutilassa ("field"). */
export function peliKorkeatKristallit() {
  return SENATINTORI_PELI_KORKEAT_KRISTALLIT.map((c) => ({ ...c, state: "field" }));
}

/** Palautuspiste: karusellin lava (square:carousel:platform
 *  [11.5, 0, 7.5]–[18.5, 0.4, 14.5]); palautus lavan lounais-
 *  kulman luona, johon taikuri pääsee kävellen. */
export const SENATINTORI_PELI_KARUSELLI = Object.freeze({ x: 11.5, z: 7.5 });

/**
 * Pelin 13 kristallia maan tasalla (järjestys = tasojen
 * avautumisjärjestys: tasolla n kentällä ovat ensimmäiset n).
 * y = maan korkeus kohdassa (demon groundYAt: laituri 0,28,
 * terassi 7,25, muualla 0,06). Paikat varmistettu datasta
 * (collidesAt: yksikään ei ole esteen sisällä).
 */
export const SENATINTORI_PELI_KRISTALLIT = Object.freeze([
  { id: "peli:1-patsas", label: "Patsaan juuri", x: 3, z: 11, y: 0.06, color: "#35c8ff" },
  { id: "peli:2-karuselli", label: "Karusellin sisäänkäynti", x: 11.5, z: 2, y: 0.06, color: "#ffd23e" },
  { id: "peli:3-portaat", label: "Kirkon portaiden alaosa", x: -16, z: -30, y: 0.06, color: "#b45cff" },
  { id: "peli:4-terassi", label: "Kirkon terassi", x: -40, z: -70, y: 7.25, color: "#3ddc84" },
  { id: "peli:5-h0405", label: "Ratikkapysäkki Senaatintori", x: 15, z: 46, y: 0.28, color: "#ff5a5a" },
  { id: "peli:6-mariankatu", label: "Ratikkapysäkki Mariankatu", x: 114, z: -20, y: 0.28, color: "#2ee6d6" },
  { id: "peli:7-tori", label: "Torin keskusta", x: -15, z: 15, y: 0.06, color: "#ff9f2e" },
  { id: "peli:8-ita", label: "Itäpuoli / Unioninkatu", x: 90, z: 20, y: 0.06, color: "#ff6fb5" },
  { id: "peli:9-lansi", label: "Länsipuoli", x: -100, z: 20, y: 0.06, color: "#a8e10c" },
  { id: "peli:10-etela", label: "Eteläpuoli / Aleksanterinkatu", x: 0, z: 100, y: 0.06, color: "#12b5a5" },
  { id: "peli:11-pohjoinen", label: "Pohjoispuoli", x: -60, z: -110, y: 0.06, color: "#e14eca" },
  { id: "peli:12-nosturi", label: "Nosturin juuri", x: 148, z: 69.5, y: 0.06, color: "#f2f2f2" },
  { id: "peli:13-lounais", label: "Lounaiskulma", x: -100, z: 36.6, y: 0.06, color: "#ffb020" },
]);

/** Ihmisten syntypisteet torin reunoilla (kaikki vapaita,
 *  varmistettu collidesAt-tarkistuksella). */
export const SENATINTORI_PELI_SPAWN = Object.freeze([
  { x: -50, z: 30 },
  { x: 40, z: 30 },
  { x: 40, z: -30 },
  { x: -50, z: -30 },
  { x: -45, z: 0 },
  { x: 40, z: 0 },
]);

/**
 * Portaiden käytävän sulku ihmisiltä: "building"-laatikko koko
 * portaiden jalanjäljen yli (x −39..7, z −55,6..−32,58,
 * y 0..7 — johdettu KIRKKO_PORTAAT_ASKELMAT-taulukosta, ei
 * arvattu). Ihmisten törmäysaineistoon lisätään tämä kirjaston
 * estäjien lisäksi; taikuri käyttää pelkkiä kirjaston estäjiä,
 * joten portaat pysyvät taikurille auki. Terassin tukimuuri
 * (podium, kind "building") sulkee terassin sivut jo valmiiksi.
 */
export const SENATINTORI_PELI_PORTAAT_ESTE = Object.freeze({
  id: "peli:portaat-este",
  sourceId: "peli:portaat-este",
  kind: "building",
  min: Object.freeze([KIRKKO_PORTAAT_X0, 0, Math.min(...KIRKKO_PORTAAT_ASKELMAT.map((s) => s.z0))]),
  max: Object.freeze([KIRKKO_PORTAAT_X1, 7, Math.max(...KIRKKO_PORTAAT_ASKELMAT.map((s) => s.z1))]),
});

/** Ihmisen nopeus tasolla n (m/s): 0,5 + 0,1×(n−1), pyöristettynä
 *  0,1 m/s tarkkuuteen (liukuluku 0,1×12 ei ole tasan 1,2). */
export function peliIhmisenNopeus(taso) {
  const n = Math.max(1, Math.min(SENATINTORI_PELI_TASOJA, Math.floor(taso) || 1));
  return Math.round((0.5 + 0.1 * (n - 1)) * 10) / 10;
}

/** Tason kristallit (ensimmäiset n, kaikki "field"-tilassa). */
export function peliTasonKristallit(taso) {
  const n = Math.max(1, Math.min(SENATINTORI_PELI_TASOJA, Math.floor(taso) || 1));
  return SENATINTORI_PELI_KRISTALLIT.slice(0, n).map((c) => ({ ...c, state: "field" }));
}

function peliIhmisetAlkuun() {
  // mode: "wander" (vaeltelu, kunnes taikuri ≤ havaintosäteen)
  // | "chase" (jahti tason nopeudella); frozenUntil: jäädytyksen
  // loppu (peliaikaa, 0 = ei jäässä).
  return SENATINTORI_PELI_SPAWN.map((p, i) => ({
    id: `peli:ihminen:${i}`, x: p.x, z: p.z, yaw: 0,
    mode: "wander", wanderTarget: null, wanderUntil: 0, frozenUntil: 0,
  }));
}

/** Uusi peli: taso 1, 3 elämää, 1 kristalli kentällä. */
export function createPeli() {
  return {
    level: 1,
    lives: SENATINTORI_PELI_ELAMAT,
    phase: "play",
    crystals: peliTasonKristallit(1),
    carried: 0,
    delivered: 0,
    invulnerableUntil: 0,
    time: 0,
    // Korjauskierros 6: tason alkuaika (peliaikaa) — armahdus
    // lasketaan tästä; tason vaihdossa asetetaan uudelleen.
    levelStartedAt: 0,
    people: peliIhmisetAlkuun(),
    rabbitDecoy: { active: false, grace: false, x: 0, z: 0 },
    stats: { collected: 0, delivered: 0, touches: 0, hookCollected: 0 },
    // Kehityskierros 1: jäädytyksen jäähdytys (peliaikaa),
    // varoitus (jahtaava ihminen ≤6 m), korkeat kristallit
    // (koukulla kerättävät) + ennätykset.
    freezeCooldownUntil: 0,
    warning: false,
    warningDist: null,
    highCrystals: peliKorkeatKristallit(),
    hookCollected: [],
    records: { bestLevel: 1, wins: 0 },
  };
}

/** Uusi peli (sama kuin createPeli; nollaus "Yritä uudestaan" / "Pelaa uudestaan"). */
export function resetPeli() {
  return createPeli();
}

/** Pelin edistyminen 0..1 (kehityskierros 1, karuselli):
 *  valmiit tasot + nykyisen tason palautukset, jaettuna 13:lla.
 *  Tasolla 1, 0 palautettu → 0; tasolla 13, 13 palautettu → 1.
 *  Kasvaa monotonisesti tasojen yli (tason vaihto ei nollaa). */
export function peliProgress(state) {
  if (!state) return 0;
  const level = Math.max(1, Math.min(SENATINTORI_PELI_TASOJA, Math.floor(state.level) || 1));
  const total = state.crystals?.length || 0;
  const frac = total > 0 ? Math.max(0, Math.min(1, (state.delivered || 0) / total)) : 0;
  return Math.max(0, Math.min(1, (level - 1 + frac) / SENATINTORI_PELI_TASOJA));
}

/** Karusellin pyörimisnopeus (rad/s) edistymisen mukaan. */
export function peliKaruselliNopeus(state) {
  return peliProgress(state) * SENATINTORI_PELI_KARUSELLI_MAX_PYORIMISNOPEUS;
}

/** Loitsun jäädytyksen tila: valmis vai jäähdytyksessä
 *  (sekunteja jäljellä, pyöristettynä ylös). */
export function peliFreezeStatus(state) {
  const left = Math.max(0, (state?.freezeCooldownUntil || 0) - (state?.time || 0));
  return { ready: left <= 0, readyIn: Math.ceil(left) };
}

const dist2d = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
const dist3d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

/**
 * Pelin askel.
 * input: { wizard: { x, z, y }, active: bool, dt,
 *   freeze: { x, z } | null (3.0:n loitsu alkoi — jäädytys
 *   8 m säteellä, 3 s, jäähdytys 10 s),
 *   hook: { x, y, z } | null, load: { x, y, z } | null
 *   (nosturin koukku/kuorma maailmassa — vain ohjaamossa) }
 *   — active on tosi vain kun taikuri kävelee (walk-tila):
 *   kyydissä / tikkailla / ohjaamossa keräys, palautus ja
 *   kosketus eivät tapahdu, mutta ihmiset jahtaavat yhä
 *   taikurin (x, z) -paikkaa maan tasalla. Koukulla keräys
 *   toimii myös ohjaamossa (active=false). dt sekunteina
 *   (rajataan 0..0,5).
 * env: { colliders, groundYAt } — colliders = kirjaston estäjät
 *   + SENATINTORI_PELI_PORTAAT_ESTE; groundYAt = ihmisten maan
 *   korkeus (laiturit 0,28, muualla 0,06; portaita ei ole, koska
 *   käytävä on suljettu). Ilman env:iä ihmiset eivät liiku
 *   (puhdas keräys/palautus yhä toimii — testit).
 * Palauttaa { state, events } — events: collected / delivered /
 *   levelUp / touched / gameOver / won / frozen / danger /
 *   hookCollected (demo näyttää ne).
 */
export function peliStep(state, input = {}, env = {}) {
  const dt = Math.min(Math.max(input?.dt || 0, 0), 0.5);
  const s = {
    ...state,
    crystals: state.crystals.map((c) => ({ ...c })),
    people: state.people.map((p) => ({ ...p })),
    rabbitDecoy: { ...(state.rabbitDecoy || { active: false, grace: false, x: 0, z: 0 }) },
    highCrystals: (state.highCrystals || peliKorkeatKristallit()).map((c) => ({ ...c })),
    hookCollected: [...(state.hookCollected || [])],
    records: { ...(state.records || { bestLevel: 1, wins: 0 }) },
    stats: { ...state.stats },
    time: (state.time || 0) + dt,
  };
  const events = [];
  const wiz = input?.wizard;
  const active = !!input?.active && !!wiz && Number.isFinite(wiz.x) && Number.isFinite(wiz.z);
  const wizardY = Number.isFinite(wiz?.y) ? wiz.y : 0;
  if (input?.rabbit && Number.isFinite(input.rabbit.x) && Number.isFinite(input.rabbit.z)) {
    s.rabbitDecoy = { active: !!input.rabbit.active, grace: !!input.rabbit.grace, x: input.rabbit.x, z: input.rabbit.z };
  } else {
    s.rabbitDecoy.active = false;
    s.rabbitDecoy.grace = false;
  }
  if (s.phase !== "play" || !wiz) return { state: s, events };

  // Loitsun jäädytys (kehityskierros 1, vain 3.0: demo antaa
  // `freeze`-syötteen loitsun alkaessa): lähimmät ihmiset
  // (8 m) jäätyvät 3 s:ksi; jäähdytys 10 s alkaa loitsusta
  // silloinkin, kun ketään ei ole säteellä.
  if (input?.freeze && Number.isFinite(input.freeze.x) && Number.isFinite(input.freeze.z)
    && s.time >= (s.freezeCooldownUntil || 0)) {
    let count = 0;
    for (const p of s.people) {
      if (dist2d(p.x, p.z, input.freeze.x, input.freeze.z) <= SENATINTORI_PELI_JAADYTYS_SADE_M) {
        p.frozenUntil = s.time + SENATINTORI_PELI_JAADYTYS_KESTO_S;
        count++;
      }
    }
    s.freezeCooldownUntil = s.time + SENATINTORI_PELI_JAADYTYS_JAAHDYTYS_S;
    if (count > 0) events.push({ type: "frozen", count });
  }

  // Ihmiset: vaeltelu (hidas satunnaiskävely) → jahti, kun
  // taikuri on ≤ tason havaintosäteen (taso 1: 8 m, taso 5+:
  // 15 m) → kiinnostuksen menetys >25 m. Tason alun
  // armahdusaika (6 s): ei jahtia lainkaan, jotta pelaaja
  // ehtii liikkeelle. Jäätyneet eivät liiku. Seinät torjuvat
  // (sama pyyhkäisty tarkistus kuin taikurilla).
  const colliders = Array.isArray(env?.colliders) ? env.colliders : null;
  const groundYAt = typeof env?.groundYAt === "function" ? env.groundYAt : () => 0.06;
  const havainto = peliHavaintosade(s.level);
  const armahdus = s.time - (s.levelStartedAt || 0) < SENATINTORI_PELI_ARMAHDUS_S;
  if (colliders && dt > 0) {
    for (const p of s.people) {
      if ((p.frozenUntil || 0) > s.time) { p.y = groundYAt(p.x, p.z); continue; }
      const dWiz = dist2d(p.x, p.z, wiz.x, wiz.z);
      if (s.rabbitDecoy.active) {
        p.mode = "followRabbit";
        p.wanderTarget = null;
      } else if (p.mode === "followRabbit") {
        p.mode = "wander";
        p.wanderTarget = null;
      }
      if (!s.rabbitDecoy.active && p.mode === "chase" && dWiz > SENATINTORI_PELI_HAVAINTOSADE_MENETYS_M) {
        p.mode = "wander";
        p.wanderTarget = null;
      } else if (!s.rabbitDecoy.active && !armahdus && p.mode !== "chase" && dWiz <= havainto) {
        p.mode = "chase";
      }
      let tx, tz, speed;
      if (p.mode === "followRabbit" && s.rabbitDecoy.active) {
        tx = s.rabbitDecoy.x; tz = s.rabbitDecoy.z;
        speed = peliIhmisenNopeus(s.level);
      } else if (p.mode === "chase") {
        tx = wiz.x; tz = wiz.z;
        speed = peliIhmisenNopeus(s.level);
      } else {
        // Vaeltelu: satunnainen kohde torilla, voimassa 6 s
        // tai saapumiseen asti (1 m) — uusi kohde, jos vanha
        // on rakennuksen takana (ihminen ei työnnä seinää).
        speed = SENATINTORI_PELI_VAELLUS_NOPEUS_M_S;
        if (!p.wanderTarget || s.time >= (p.wanderUntil || 0)
          || dist2d(p.x, p.z, p.wanderTarget.x, p.wanderTarget.z) < 1) {
          p.wanderTarget = { x: -90 + Math.random() * 180, z: -60 + Math.random() * 160 };
          p.wanderUntil = s.time + SENATINTORI_PELI_VAELLUS_KOHDE_S;
        }
        tx = p.wanderTarget.x; tz = p.wanderTarget.z;
      }
      let mx = tx - p.x, mz = tz - p.z;
      const d = Math.hypot(mx, mz);
      if (d < 1e-6) { p.y = groundYAt(p.x, p.z); continue; }
      mx /= d; mz /= d;
      // Erottelu: toisiaan lähellä olevat ihmiset työntävät
      // toisiaan erilleen, etteivät he kasaannu yhteen pisteeseen
      // taikurin päälle (suuntaan vaikutus ennen törmäystä).
      for (const q of s.people) {
        if (q === p) continue;
        const ox = p.x - q.x, oz = p.z - q.z;
        const od = Math.hypot(ox, oz);
        if (od < 0.9 && od > 1e-6) {
          const w = ((0.9 - od) / 0.9) * 0.8;
          mx += (ox / od) * w;
          mz += (oz / od) * w;
        }
      }
      const ml = Math.hypot(mx, mz);
      if (ml < 1e-6) { p.y = groundYAt(p.x, p.z); continue; }
      mx /= ml; mz /= ml;
      const r = resolveWizardMove(p.x, p.z, p.x + mx * speed * dt, p.z + mz * speed * dt, colliders,
        { groundYAt, stairsAt: () => false, radius: 0.35 });
      if (r.moved) {
        p.yaw = Math.atan2(mx, mz);
        p.x = r.x;
        p.z = r.z;
      }
      p.y = groundYAt(p.x, p.z);
    }
  }

  // Kosketus ihmiseen: −1 elämä + kannetut kristallit takaisin
  // kentälle alkuperäisille paikoilleen; palautetut turvassa.
  // Koskemattomuus 2 s estää ketjukosketukset; pudonneella
  // kristallilla on sama 2 s keräystauko (droppedUntil), ettei
  // taikuri kerää sitä heti uudelleen omilta jaloiltaan —
  // ilman taukoa kosketus maksaisi vain elämän, ei kannettuja
  // kristalleja. Törmännyt ihminen syntyy uudelleen kauimpaan
  // syntypisteeseen. Jäätyneet eivät kosketa.
  if (active && !s.rabbitDecoy.active && !s.rabbitDecoy.grace && s.time >= (s.invulnerableUntil || 0)) {
    const hit = s.people.find((p) => (p.frozenUntil || 0) <= s.time
      && dist2d(p.x, p.z, wiz.x, wiz.z) < SENATINTORI_PELI_KOSKETUS_SADE_M);
    if (hit) {
      s.lives -= 1;
      s.stats.touches += 1;
      const lost = s.carried;
      for (const c of s.crystals) {
        if (c.state === "carried") {
          c.state = "field";
          c.droppedUntil = s.time + SENATINTORI_PELI_KOSKEMATTOMUUS_S;
          // Pudotuspaikka (korjauskierros 2): kristalli palaa
          // alkuperäiselle paikalleen, mutta taikuri seisoo
          // yleensä sen päällä — ilman etäisyyssääntöä hän
          // keräisi sen takaisin heti tauon päätyttyä.
          c.droppedAt = { x: wiz.x, z: wiz.z };
        }
      }
      s.carried = 0;
      s.invulnerableUntil = s.time + SENATINTORI_PELI_KOSKEMATTOMUUS_S;
      // Törmännyt ihminen kauas: kauin syntypiste taikurista.
      let best = SENATINTORI_PELI_SPAWN[0], bestD = -1;
      for (const sp of SENATINTORI_PELI_SPAWN) {
        const d = dist2d(sp.x, sp.z, wiz.x, wiz.z);
        if (d > bestD) { bestD = d; best = sp; }
      }
      hit.x = best.x;
      hit.z = best.z;
      hit.y = groundYAt(best.x, best.z);
      events.push({ type: "touched", lives: s.lives, lostCarried: lost });
      if (s.lives <= 0) {
        s.lives = 0;
        s.phase = "over";
        s.records.bestLevel = Math.max(s.records.bestLevel || 1, s.level);
        events.push({ type: "gameOver", level: s.level });
        return { state: s, events };
      }
    }
  }

  // Varoitus (kehityskierros 1): jahtaava, ei-jäätynyt ihminen
  // ≤6 m päässä — reunan hehku + merkki kartalla + HUD.
  // "danger"-tapahtuma vain varoituksen syttyessä (reuna).
  {
    let nearest = null;
    for (const p of s.people) {
      if (p.mode !== "chase" || (p.frozenUntil || 0) > s.time) continue;
      const d = dist2d(p.x, p.z, wiz.x, wiz.z);
      if (nearest === null || d < nearest) nearest = d;
    }
    const warnNow = nearest !== null && nearest <= SENATINTORI_PELI_VAROITUS_SADE_M;
    if (warnNow && !s.warning) events.push({ type: "danger", dist: Math.round(nearest * 10) / 10 });
    s.warning = warnNow;
    s.warningDist = warnNow ? nearest : null;
  }

  // Keräys automaattisesti 2,5 m säteellä (+ korkeus 2 m).
  // Juuri pudonnutta kristallia ei kerätä keräystauon aikana
  // eikä ennen kuin taikuri on poistunut vähintään 5 m
  // pudotuspaikasta (korjauskierros 2: paikallaan seisominen
  // ei saa palauttaa kannettuja kristalleja ilmaiseksi).
  // Etäisyys on salpa: kun taikuri on kerran käynyt ≥5 m
  // päässä, pudotuspaikka nollataan ja kristalli kerätään
  // normaalisti — muuten kristalli olisi ikuisesti
  // keräämätön, koska se on samassa kohdassa kuin pudotus.
  if (active) {
    for (const c of s.crystals) {
      if (c.state !== "field") continue;
      if ((c.droppedUntil || 0) > s.time) continue;
      if (c.droppedAt) {
        if (dist2d(c.droppedAt.x, c.droppedAt.z, wiz.x, wiz.z) >= SENATINTORI_PELI_PUDOTUS_ETAISYYS_M) c.droppedAt = null;
        else continue;
      }
      if (dist2d(c.x, c.z, wiz.x, wiz.z) <= SENATINTORI_PELI_KERAYS_SADE_M
        && Math.abs(wizardY - c.y) <= SENATINTORI_PELI_KORKEUS_SADE_M) {
        c.state = "carried";
        s.carried += 1;
        s.stats.collected += 1;
        events.push({ type: "collected", id: c.id, label: c.label, carried: s.carried });
      }
    }
    // Palautus karuselliin osissa: kaikki kannetut kerralla.
    if (s.carried > 0 && dist2d(wiz.x, wiz.z, SENATINTORI_PELI_KARUSELLI.x, SENATINTORI_PELI_KARUSELLI.z) <= SENATINTORI_PELI_TOIMITUS_SADE_M) {
      const n = s.carried;
      for (const c of s.crystals) if (c.state === "carried") c.state = "delivered";
      s.carried = 0;
      s.delivered += n;
      s.stats.delivered += n;
      events.push({ type: "delivered", count: n, delivered: s.delivered, total: s.crystals.length });
      // Taso valmis: kaikki palautettu → seuraava taso tai voitto.
      if (s.delivered >= s.crystals.length) {
        if (s.level >= SENATINTORI_PELI_TASOJA) {
          s.phase = "won";
          s.records.wins = (s.records.wins || 0) + 1;
          s.records.bestLevel = SENATINTORI_PELI_TASOJA;
          events.push({ type: "won", level: s.level });
        } else {
          s.level += 1;
          s.records.bestLevel = Math.max(s.records.bestLevel || 1, s.level);
          s.crystals = peliTasonKristallit(s.level);
          s.carried = 0;
          s.delivered = 0;
          s.people = peliIhmisetAlkuun();
          // Korjauskierros 6: uusi taso alkaa armahduksella —
          // ihmiset syntyvät uudelleen eivätkä jahdaa 6 s:iin.
          s.levelStartedAt = s.time;
          events.push({ type: "levelUp", level: s.level, crystals: s.crystals.length });
        }
      }
    }
  }

  // Koukulla keräys (kehityskierros 1): vain ohjaamossa
  // (demo antaa hook/load-paikat vain cab-tilassa) — toimii
  // myös active=false, koska taikuri ei kävele ohjaamossa.
  // Koukku TAI kuorma 2,5 m päässä korkeasta kristallista →
  // kerätään; +1 elämä (max 3), täysillä vain lasketaan.
  // Kupoli (reachable: false) ei keräänny koskaan.
  {
    const points = [];
    for (const key of ["hook", "load"]) {
      const pt = input?.[key];
      if (pt && Number.isFinite(pt.x) && Number.isFinite(pt.y) && Number.isFinite(pt.z)) points.push(pt);
    }
    if (points.length > 0) {
      for (const hc of s.highCrystals) {
        if (hc.state !== "field" || !hc.reachable) continue;
        const near = points.some((h) => dist3d(h, hc) <= SENATINTORI_PELI_KERAYS_SADE_M);
        if (!near) continue;
        hc.state = "hook-collected";
        s.hookCollected.push(hc.id);
        const healed = s.lives < SENATINTORI_PELI_ELAMAT;
        if (healed) s.lives += 1;
        s.stats.hookCollected = (s.stats.hookCollected || 0) + 1;
        events.push({ type: "hookCollected", id: hc.id, label: hc.label, healed, lives: s.lives });
      }
    }
  }
  return { state: s, events };
}

/**
 * Yhden rivin HUD-teksti (demon tilariville): taso + elämät +
 * kristallit (palautetut/kannetut) + tilannevihje. wizard
 * (valinnainen { x, z }) antaa "Palauta karuselliin!" -vihjeen,
 * kun kannossa on kristalleja ja karuselli on lähellä.
 * opts.freeze = { ready, readyIn } (3.0:n loitsu; V1:llä ei
 * anneta — V1 pelaa ilman jäädytystä): jäähdytys näkyy HUDissa.
 * Varoitus (jahtaava ihminen ≤6 m) ja koukulla kerätyt
 * (bonus) näkyvät myös rivillä.
 */
export function peliHudText(state, wizard = null, opts = {}) {
  if (!state) return "";
  const hearts = "♥".repeat(Math.max(0, state.lives)) + "♡".repeat(Math.max(0, SENATINTORI_PELI_ELAMAT - state.lives));
  if (state.phase === "over") return `Peli ohi · T${state.level}/${SENATINTORI_PELI_TASOJA} · ${hearts}`;
  if (state.phase === "won") return `Voitit! · ${SENATINTORI_PELI_TASOJA}/${SENATINTORI_PELI_TASOJA} · ${hearts}`;
  const total = state.crystals.length;
  // Tiivis muoto (korjauskierros 3): "kannossa"-sana pois —
  // kannettujen määrä yksinään luvun perässä; vihje ("→
  // karuselliin!" / "Kerää kristalli!") on oma elementtinsä
  // (#gameHint), jota ellipsis ei syö (kohta h). Pahin tapaus
  // ~55 merkkiä (ks. testi).
  let text = `T${state.level}/${SENATINTORI_PELI_TASOJA} ${hearts} 💎 ${state.delivered}/${total} · ${state.carried}`;
  if ((state.hookCollected || []).length > 0) text += ` · 🪝 ${state.hookCollected.length}`;
  if (opts?.freeze) {
    text += opts.freeze.ready ? " · ❄️ valmis" : ` · ❄️ ${opts.freeze.readyIn}s`;
  }
  if (state.warning) text += " · ⚠️ lähellä!";
  return text;
}

/**
 * Pelin tilannevihje erilliseen elementtiin (#gameHint, korjaus-
 * kierros 3, kohta h): statusrivin ellipsis söi vihjeen 886 px
 * leveydellä. Näkyy aina kannettaessa (ei vain 12 m sisällä —
 * vihjeen tarkoitus on kertoa, minne kristalli viedään) ja
 * tason 1 alussa, kun mitään ei ole vielä kerätty.
 */
export function peliHudHint(state, wizard = null) {
  if (!state || state.phase !== "play") return "";
  if (state.carried > 0) return "→ karuselliin!";
  if (state.level === 1 && state.delivered === 0) return "Kerää kristalli!";
  return "";
}

/** 2D-kartan merkit: kentällä olevat kristallit + ihmiset
 *  (chasing: jahtaa — varoitus; frozen: jäässä). Palautuspiste
 *  (delivery: karuselli) mukana pelin aikana (korjauskierros 2:
 *  tarkistaja ei löytänyt karusellia kartalta — pohjoispään
 *  vihreä ympyrä on kupoli, ei karuselli). */
export function peliMarkers(state) {
  if (!state) return { crystals: [], people: [] };
  return {
    crystals: state.crystals.filter((c) => c.state === "field").map((c) => ({ x: c.x, z: c.z, color: c.color, label: c.label })),
    people: state.people.map((p) => ({
      x: p.x, z: p.z, yaw: p.yaw || 0,
      chasing: p.mode === "chase",
      frozen: (p.frozenUntil || 0) > (state.time || 0),
    })),
    delivery: state.phase === "play" ? { ...SENATINTORI_PELI_KARUSELLI } : null,
  };
}

/** Tallennus: pelin tila hahmon tallennuksen yhteyteen, avain "seikka-peli". */
export const SENATINTORI_PELI_SAVE_KEY = "seikka-peli";

export function savePeli(storage, state) {
  if (!storage || typeof storage.setItem !== "function" || !state) return false;
  try {
    storage.setItem(SENATINTORI_PELI_SAVE_KEY, JSON.stringify({
      v: 1,
      level: state.level,
      lives: state.lives,
      phase: state.phase,
      time: state.time || 0,
      // Korjauskierros 6: tason alkuaika (vanha tallenne → 0).
      levelStartedAt: state.levelStartedAt || 0,
      crystals: state.crystals.map((c) => ({ id: c.id, state: c.state })),
      people: state.people.map((p) => ({ x: p.x, z: p.z, yaw: p.yaw || 0 })),
      stats: state.stats || { collected: 0, delivered: 0, touches: 0 },
      // Kehityskierros 1: korkeat kristallit + ennätykset.
      highCrystals: (state.highCrystals || peliKorkeatKristallit()).map((c) => ({ id: c.id, state: c.state })),
      records: state.records || { bestLevel: 1, wins: 0 },
      savedAt: new Date().toISOString(),
    }));
    return true;
  } catch (_) { return false; }
}

/** Lataus: palauttaa tallennetun pelin tai null (virheellinen → uusi peli). */
export function loadPeli(storage) {
  if (!storage || typeof storage.getItem !== "function") return null;
  try {
    const raw = storage.getItem(SENATINTORI_PELI_SAVE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (!p || p.v !== 1) return null;
    const level = p.level;
    if (!Number.isInteger(level) || level < 1 || level > SENATINTORI_PELI_TASOJA) return null;
    if (!Number.isInteger(p.lives) || p.lives < 0 || p.lives > SENATINTORI_PELI_ELAMAT) return null;
    if (p.phase !== "play" && p.phase !== "over" && p.phase !== "won") return null;
    if (!Array.isArray(p.crystals) || p.crystals.length !== level) return null;
    const expected = peliTasonKristallit(level);
    const crystals = [];
    for (let i = 0; i < expected.length; i++) {
      const saved = p.crystals[i];
      if (!saved || saved.id !== expected[i].id) return null;
      if (saved.state !== "field" && saved.state !== "carried" && saved.state !== "delivered") return null;
      crystals.push({ ...expected[i], state: saved.state });
    }
    if (!Array.isArray(p.people) || p.people.length !== SENATINTORI_PELI_IHMISIA) return null;
    const people = [];
    for (const q of p.people) {
      if (!q || !Number.isFinite(q.x) || !Number.isFinite(q.z)) return null;
      people.push({
        id: `peli:ihminen:${people.length}`, x: q.x, z: q.z, yaw: Number.isFinite(q.yaw) ? q.yaw : 0,
        mode: "wander", wanderTarget: null, wanderUntil: 0, frozenUntil: 0,
      });
    }
    // Kehityskierros 1: korkeat kristallit + ennätykset.
    // Vanha tallenne (ilman niitä) → oletukset, ei null.
    const expectedHigh = peliKorkeatKristallit();
    const highCrystals = [];
    if (Array.isArray(p.highCrystals) && p.highCrystals.length === expectedHigh.length) {
      for (let i = 0; i < expectedHigh.length; i++) {
        const saved = p.highCrystals[i];
        if (!saved || saved.id !== expectedHigh[i].id) return null;
        if (saved.state !== "field" && saved.state !== "hook-collected") return null;
        highCrystals.push({ ...expectedHigh[i], state: saved.state });
      }
    } else if (p.highCrystals !== undefined) {
      return null;
    } else {
      highCrystals.push(...expectedHigh);
    }
    const records = {
      bestLevel: Number.isInteger(p.records?.bestLevel)
        ? Math.max(1, Math.min(SENATINTORI_PELI_TASOJA, p.records.bestLevel)) : level,
      wins: Number.isInteger(p.records?.wins) ? Math.max(0, p.records.wins) : 0,
    };
    const carried = crystals.filter((c) => c.state === "carried").length;
    const delivered = crystals.filter((c) => c.state === "delivered").length;
    return {
      level,
      lives: p.lives,
      phase: p.phase,
      crystals,
      carried,
      delivered,
      invulnerableUntil: 0,
      time: Number.isFinite(p.time) ? p.time : 0,
      levelStartedAt: Number.isFinite(p.levelStartedAt) ? p.levelStartedAt : 0,
      people,
      stats: {
        collected: Number.isFinite(p.stats?.collected) ? p.stats.collected : 0,
        delivered: Number.isFinite(p.stats?.delivered) ? p.stats.delivered : 0,
        touches: Number.isFinite(p.stats?.touches) ? p.stats.touches : 0,
        hookCollected: Number.isFinite(p.stats?.hookCollected) ? p.stats.hookCollected : 0,
      },
      freezeCooldownUntil: 0,
      warning: false,
      warningDist: null,
      highCrystals,
      hookCollected: highCrystals.filter((c) => c.state === "hook-collected").map((c) => c.id),
      records,
    };
  } catch (_) { return null; }
}
