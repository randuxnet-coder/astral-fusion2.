/**
 * Senaatintori-karttapohjan tekstuurit — node-testit.
 * Piirtofunktiot ajetaan tallentavalla 2D-kontekstilla
 * (ei selainta, ei oikeaa canvasia).
 */
import test from "node:test";
import assert from "node:assert/strict";
import {
  SENATINTORI_TEXTURE_TILES,
  drawCobbleTexture,
  drawFacadeTexture,
  drawSlabTexture,
  senatintoriSeededRandom,
} from "./senatintori-textures01.mjs";

function recordingCtx() {
  const calls = { rects: [], fills: [] };
  return {
    calls,
    set fillStyle(v) { this._fill = v; calls.fills.push(v); },
    get fillStyle() { return this._fill; },
    fillRect(x, y, w, h) { calls.rects.push([x, y, w, h, this._fill]); },
    save() {},
    restore() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
    arc() {},
    fill() {},
    stroke() {},
  };
}

test("seedattu satunnaisuus on deterministinen", () => {
  const a = senatintoriSeededRandom(7), b = senatintoriSeededRandom(7);
  for (let i = 0; i < 10; i++) assert.equal(a(), b());
  assert.notEqual(senatintoriSeededRandom(7)(), senatintoriSeededRandom(8)());
});

test("mukulakivi: 8x8 kiveä, sauma taustana, laatta 4 m", () => {
  assert.equal(SENATINTORI_TEXTURE_TILES.cobble.tileMeters, 4);
  assert.equal(SENATINTORI_TEXTURE_TILES.cobble.cells, 8);
  const ctx = recordingCtx();
  const out = drawCobbleTexture(ctx, {});
  assert.equal(out.stones, 64, "8x8 kiveä");
  assert.equal(out.size, 256);
  // Ensimmäinen täyttö on sauman väri koko kankaalle.
  assert.equal(ctx.calls.fills[0], "#5f6265");
  assert.equal(ctx.calls.rects[0][2], 256, "tausta koko kangas");
  // Deterministinen: sama seed, sama tulos.
  const ctx2 = recordingCtx();
  const out2 = drawCobbleTexture(ctx2, {});
  assert.deepEqual(ctx.calls.rects, ctx2.calls.rects);
  assert.deepEqual(out, out2);
});

test("ruudukkokiveys: 2x2 solua, 260 pilkkua / solu, saumat", () => {
  assert.equal(SENATINTORI_TEXTURE_TILES.slab.tileMetersX, 76 / 8);
  assert.ok(Math.abs(SENATINTORI_TEXTURE_TILES.slab.tileMetersZ - 62 / 7) < 1e-9);
  const ctx = recordingCtx();
  const out = drawSlabTexture(ctx, {});
  assert.equal(out.speckles, 4 * 260, "260 pilkkua / solu, 4 solua");
  assert.equal(out.cells, 2);
  // Sauman väriä on käytetty (ulkoreuna + sisäreuna).
  assert.ok(ctx.calls.fills.includes("#b3a28c"), "vaaleat saumat");
  // Pohjaväri on punertava kivi (textures.md §3): ensimmäinen
  // täyttö on koko kankaan pohja rgb(143,113,96).
  assert.equal(ctx.calls.fills[0], "rgb(143,113,96)", "laatan pohja punertava");
});

test("julkisivu: 8x3 ikkunaa, kehykset + lasit + kerroslistat + alakerta", () => {
  assert.equal(SENATINTORI_TEXTURE_TILES.facade.cols, 8);
  assert.equal(SENATINTORI_TEXTURE_TILES.facade.rows, 3);
  assert.equal(SENATINTORI_TEXTURE_TILES.facade.tileMetersX, 16);
  assert.equal(SENATINTORI_TEXTURE_TILES.facade.tileMetersY, 8);
  const ctx = recordingCtx();
  const out = drawFacadeTexture(ctx, { wallColor: "#d8b45c" });
  assert.equal(out.windows, 24, "8 saraketta x 3 riviä");
  assert.ok(out.lit > 0 && out.lit < out.windows, "osa ikkunoista valaistuja");
  // Seinäväri on taustana ensimmäisenä.
  assert.equal(ctx.calls.fills[0], "#d8b45c");
  // Ikkunakehyksiä (#f4efe0) on yksi / ikkuna + alakerran viiva.
  const frames = ctx.calls.rects.filter((r) => r[4] === "#f4efe0");
  assert.ok(frames.length >= 24, `kehysrectejä ${frames.length}`);
  // Tummia laseja ja valaistuja laseja on molempia.
  assert.ok(ctx.calls.fills.includes("#39424c"), "tummia laseja");
  assert.ok(ctx.calls.fills.includes("#ffca7d") || ctx.calls.fills.includes("#ffd9a0"),
    "valaistuja laseja");
  // Rustikoidun alakerran tumma kaista + vaalea viiva.
  assert.ok(ctx.calls.fills.includes("rgba(105,88,64,0.35)"), "alakerran kaista");
  // Deterministinen.
  const ctx2 = recordingCtx();
  assert.deepEqual(drawFacadeTexture(ctx2, { wallColor: "#d8b45c" }), out);
  assert.deepEqual(ctx.calls.rects, ctx2.calls.rects);
});

test("julkisivu: litRatio 0 on pimeä, 1 on valaistu", () => {
  const dark = recordingCtx();
  const outDark = drawFacadeTexture(dark, { litRatio: 0 });
  assert.equal(outDark.lit, 0);
  const lit = recordingCtx();
  const outLit = drawFacadeTexture(lit, { litRatio: 1 });
  assert.equal(outLit.lit, outLit.windows);
});
