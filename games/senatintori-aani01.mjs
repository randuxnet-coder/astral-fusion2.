/**
 * Seikka-pelin äänet (kehityskierros 1, Mika 2026-12-23 20:46 EET).
 *
 * Syntetisoidut WebAudio-äänet, EI ulkoisia tiedostoja eikä
 * ääniassetteja. Tämä moduuli on puhdas logiikka (ei AudioContext-
 * eikä DOM-riippuvuutta): `aaniTones(nimi)` palauttaa sävelten
 * sarjan, jonka demo soittaa WebAudiolla; `createAani` pitää
 * mykistyksen + avauksen tilan. Testattavissa Nodella.
 *
 * Sävel: { f: aloitustaajuus (Hz), f2: lopputaajuus (Hz,
 * valinnainen — lineaarinen liuku), t: kesto (s),
 * type: "sine" | "triangle" | "square", g: voimakkuus 0..1,
 * delay: viive sarjan alusta (s) }.
 */

/** Äänten nimet (demo kutsuu näillä tapahtumissa). */
export const AANI_NIMET = Object.freeze([
  "collected", // keräyksen kilahdus
  "danger", // vaaran merkki (jahtaava ihminen lähellä)
  "touched", // kosketuksen isku
  "levelUp", // tason valmistumisen sävel
  "won", // voittofanfaari
  "frozen", // jäädytyksen helinä
]);

const TONES = Object.freeze({
  collected: Object.freeze([
    { f: 659, t: 0.12, type: "sine", g: 0.25, delay: 0 },
    { f: 988, t: 0.2, type: "sine", g: 0.25, delay: 0.1 },
  ]),
  danger: Object.freeze([
    { f: 110, t: 0.25, type: "triangle", g: 0.3, delay: 0 },
  ]),
  touched: Object.freeze([
    { f: 160, f2: 70, t: 0.3, type: "sine", g: 0.35, delay: 0 },
  ]),
  levelUp: Object.freeze([
    { f: 523, t: 0.12, type: "sine", g: 0.25, delay: 0 },
    { f: 659, t: 0.12, type: "sine", g: 0.25, delay: 0.09 },
    { f: 784, t: 0.12, type: "sine", g: 0.25, delay: 0.18 },
    { f: 1047, t: 0.25, type: "sine", g: 0.25, delay: 0.27 },
  ]),
  won: Object.freeze([
    { f: 523, t: 0.12, type: "sine", g: 0.25, delay: 0 },
    { f: 659, t: 0.12, type: "sine", g: 0.25, delay: 0.12 },
    { f: 784, t: 0.12, type: "sine", g: 0.25, delay: 0.24 },
    { f: 1047, t: 0.15, type: "sine", g: 0.25, delay: 0.36 },
    { f: 1319, t: 0.5, type: "sine", g: 0.3, delay: 0.48 },
  ]),
  frozen: Object.freeze([
    { f: 1568, t: 0.1, type: "sine", g: 0.2, delay: 0 },
    { f: 1319, t: 0.15, type: "sine", g: 0.2, delay: 0.08 },
  ]),
});

/** Sävelsarja nimellä (kopio) tai null (tuntematon nimi). */
export function aaniTones(name) {
  const tones = TONES[name];
  if (!tones) return null;
  return tones.map((t) => ({ ...t }));
}

/** Äänten tila: mykistetty + avattu (autoplay-sääntö: äänet
 *  vasta ensimmäisen kosketuksen / näppäinpainalluksen jälkeen). */
export function createAani() {
  return { muted: false, unlocked: false };
}

/** Merkitse äänet avatuiksi (käyttäjän ensimmäinen ele). */
export function aaniUnlock(state) {
  if (!state) return null;
  state.unlocked = true;
  return state;
}

/** Mykistys päälle/pois. Palauttaa uuden tilan. */
export function aaniSetMuted(state, muted) {
  if (!state) return null;
  state.muted = !!muted;
  return state.muted;
}

/** Saako äänen soittaa (avattu + ei mykistetty)? */
export function aaniCanPlay(state) {
  return !!state && state.unlocked === true && state.muted !== true;
}
