/* Seikka-pelin äänet — puhtaan logiikan testit
   (kehityskierros 1: syntetisoidut WebAudio-äänet, ei tiedostoja). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AANI_NIMET,
  aaniTones,
  createAani,
  aaniUnlock,
  aaniSetMuted,
  aaniCanPlay,
} from './senatintori-aani01.mjs';

test('kaikki äänet määritelty: sävelet kelvollisia', () => {
  assert.deepEqual([...AANI_NIMET].sort(), ['collected', 'danger', 'frozen', 'levelUp', 'touched', 'won'].sort());
  for (const name of AANI_NIMET) {
    const tones = aaniTones(name);
    assert.ok(Array.isArray(tones) && tones.length > 0, `${name}: sarja puuttuu`);
    for (const t of tones) {
      assert.ok(Number.isFinite(t.f) && t.f >= 50 && t.f <= 2000, `${name}: taajuus ${t.f}`);
      assert.ok(Number.isFinite(t.t) && t.t > 0 && t.t <= 1, `${name}: kesto ${t.t}`);
      assert.ok(['sine', 'triangle', 'square'].includes(t.type), `${name}: tyyppi ${t.type}`);
      assert.ok(Number.isFinite(t.g) && t.g > 0 && t.g <= 1, `${name}: voimakkuus ${t.g}`);
      assert.ok(Number.isFinite(t.delay) && t.delay >= 0, `${name}: viive ${t.delay}`);
      if (t.f2 !== undefined) assert.ok(Number.isFinite(t.f2) && t.f2 > 0, `${name}: lopputaajuus ${t.f2}`);
    }
  }
  assert.equal(aaniTones('tuntematon'), null, 'tuntematon nimi → null');
  // Kopio: kutsuja ei muuta moduulin sarjaa.
  const a = aaniTones('collected');
  a[0].f = 1;
  assert.notEqual(aaniTones('collected')[0].f, 1);
});

test('avaus + mykistys: ääni soi vain avattuna ja mykistämättömänä', () => {
  const s = createAani();
  assert.equal(aaniCanPlay(s), false, 'aluksi lukittu (autoplay)');
  aaniUnlock(s);
  assert.equal(aaniCanPlay(s), true, 'avauksen jälkeen soi');
  aaniSetMuted(s, true);
  assert.equal(aaniCanPlay(s), false, 'mykistettynä ei soi');
  assert.equal(aaniSetMuted(s, false), false, 'mykistyksen poisto palauttaa false');
  assert.equal(aaniCanPlay(s), true, 'mykistyksen poiston jälkeen soi taas');
  assert.equal(aaniCanPlay(null), false);
  assert.equal(aaniUnlock(null), null);
  assert.equal(aaniSetMuted(null, true), null);
});

test('sävelsarjojen ajoitus: keräys, taso, voitto erottuvat', () => {
  // Keräys on lyhyt kilahdus (kaksi säveltä, < 0,4 s).
  const collected = aaniTones('collected');
  assert.equal(collected.length, 2);
  assert.ok(Math.max(...collected.map((t) => t.delay + t.t)) < 0.4);
  // Voittofanfaari on pisin (viisi säveltä, viimeinen 0,5 s).
  const won = aaniTones('won');
  assert.equal(won.length, 5);
  assert.ok(Math.max(...won.map((t) => t.delay + t.t)) >= 0.9);
  // Tason sävel nousee (taajuudet kasvavat sarjassa).
  const levelUp = aaniTones('levelUp');
  const freqs = levelUp.map((t) => t.f);
  assert.deepEqual(freqs, [...freqs].sort((a, b) => a - b), 'nouseva arpeggio');
  // Kosketus on matala isku (liuku alas).
  const touched = aaniTones('touched');
  assert.equal(touched.length, 1);
  assert.ok(touched[0].f2 < touched[0].f, 'taajuus liukuu alas');
});
