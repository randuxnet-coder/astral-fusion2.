/**
 * Senaatintori-karttapohjan tekstuurit — node-testit.
 * Piirtofunktiot ajetaan tallentavalla 2D-kontekstilla
 * (ei selainta, ei oikeaa canvasia).
 */
import test from "node:test";
import assert from "node:assert/strict";
import {
  SENATINTORI_TEXTURE_TILES,
  drawChurchFacadeTexture,
  drawCobbleTexture,
  drawCopperTexture,
  drawFacadeTexture,
  drawGraniteTexture,
  drawRoofTexture,
  drawSlabTexture,
  drawTerraceTexture,
  drawKenttaTexture,
  redrawKenttaCobbleRect,
  paintKenttaSoil,
  kenttaTextureGeom,
  kenttaStoneBrightness,
  senatintoriSeededRandom,
} from "./senatintori-textures01.mjs";

function recordingCtx() {
  const calls = { rects: [], fills: [], gradients: [] };
  return {
    calls,
    set fillStyle(v) { this._fill = v; calls.fills.push(v); },
    get fillStyle() { return this._fill; },
    fillRect(x, y, w, h) { calls.rects.push([x, y, w, h, this._fill]); },
    createRadialGradient(x0, y0, r0, x1, y1, r1) {
      const grad = { stops: [], addColorStop(o, c) { this.stops.push([o, c]); } };
      calls.gradients.push(grad);
      return grad;
    },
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

test("julkisivu: 8x3 ikkunaa, kehykset + lasit + kerroslistat (ei alakertakaistaa)", () => {
  assert.equal(SENATINTORI_TEXTURE_TILES.facade.cols, 8);
  assert.equal(SENATINTORI_TEXTURE_TILES.facade.rows, 3);
  assert.equal(SENATINTORI_TEXTURE_TILES.facade.tileMetersX, 16);
  assert.equal(SENATINTORI_TEXTURE_TILES.facade.tileMetersY, 8);
  const ctx = recordingCtx();
  const out = drawFacadeTexture(ctx, { wallColor: "#d8b45c" });
  assert.equal(out.windows, 24, "8 saraketta x 3 riviä");
  assert.ok(out.lit > 0 && out.lit < out.windows, "osa ikkunoista valaistuja");
  // Rappausvaihtelu on vahva (korjauskierros 4): 48 aluetta +
  // 300 pilkkua, jotta pinta ei lue tasavärisenä kaukaa.
  assert.equal(out.plaster, 48, "rappausalueet");
  assert.equal(out.speckles, 300, "rappauspilkut");
  // Seinäväri on taustana ensimmäisenä.
  assert.equal(ctx.calls.fills[0], "#d8b45c");
  // Ikkunakehyksiä (#f4efe0) on yksi / ikkuna (alakerran viiva poistettu).
  const frames = ctx.calls.rects.filter((r) => r[4] === "#f4efe0");
  assert.ok(frames.length >= 24, `kehysrectejä ${frames.length}`);
  // Ikkunat ovat korkeampia kuin leveitä (korjauskierros 7,
  // kohta 2: 0,58 -> 0,75 rivin korkeudesta), jotta ne lukevat
  // ikkunoina eivätkä pieninä ruutuina.
  const glass = ctx.calls.rects.filter((r) => ["#39424c", "#ffca7d", "#ffd9a0"].includes(r[4]));
  assert.ok(glass.length >= 24, `lasirectejä ${glass.length}`);
  assert.ok(glass.every((r) => r[3] > r[2]), "jokainen ikkuna korkeampi kuin leveä");
  // Tummia laseja ja valaistuja laseja on molempia.
  assert.ok(ctx.calls.fills.includes("#39424c"), "tummia laseja");
  assert.ok(ctx.calls.fills.includes("#ffca7d") || ctx.calls.fills.includes("#ffd9a0"),
    "valaistuja laseja");
  // Rustikoitu alakerta POISTETTU (korjauskierros 7, kohta 2):
  // 8 m laatta toistuu seinällä, joten kaista + viiva
  // ilmestyivät keskelle seinää ja lukivat ruudukkona.
  // Laatan on oltava tiiliturvallinen.
  assert.ok(!ctx.calls.fills.includes("rgba(105,88,64,0.35)"), "ei alakerran kaistaa");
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

// --- Kirkon kuviot (korjauskierros 3) ----------------------------------------
test("terassi: 4x4 laattaa, saumat, laatta 8 m", () => {
  assert.equal(SENATINTORI_TEXTURE_TILES.terrace.tileMeters, 8);
  assert.equal(SENATINTORI_TEXTURE_TILES.terrace.cells, 4);
  const ctx = recordingCtx();
  const out = drawTerraceTexture(ctx, {});
  assert.equal(out.slabs, 16, "4x4 laattaa");
  assert.equal(out.speckles, 16 * 48, "48 pilkkua / laatta (korjauskierros 4: vahvistettu)");
  assert.equal(ctx.calls.fills[0], "#a9a294", "sauma taustana");
  assert.equal(ctx.calls.rects[0][2], 512, "tausta koko kangas");
  const ctx2 = recordingCtx();
  const out2 = drawTerraceTexture(ctx2, {});
  assert.deepEqual(ctx.calls.rects, ctx2.calls.rects);
  assert.deepEqual(out, out2);
});

test("kirkon julkisivu: valkoinen rappaus, ei ikkunaruudukkoa", () => {
  assert.equal(SENATINTORI_TEXTURE_TILES["church-facade"].tileMetersX, 16);
  assert.equal(SENATINTORI_TEXTURE_TILES["church-facade"].tileMetersY, 8);
  const ctx = recordingCtx();
  const out = drawChurchFacadeTexture(ctx, { wallColor: "#e8e4da" });
  assert.equal(ctx.calls.fills[0], "#e8e4da", "seinäväri taustana");
  // Rappaus on SILEÄ (korjauskierros 6, kohta 3): kierroksen 5
  // vahvistus (3 vyöhykettä + kurssitus + kerroslistat +
  // 90 laikkua alpha 0,08–0,22 + 600 pilkkua) luki
  // selaimessa säännöllisenä ruudukkona. Nyt 70 heikkoa
  // laikkua (alpha <= 0,08) + 400 haaleaa pilkkua, EI
  // säännöllisiä viivoja lainkaan.
  assert.equal(out.plaster, 70, "rappauslaikut (korjauskierros 6: vähennetty)");
  assert.equal(out.speckles, 400, "rappauspilkut");
  assert.equal(out.bands, undefined, "ei sävyvyöhykkeitä");
  assert.equal(out.courses, undefined, "ei kurssitusta");
  // Heikko kontrasti: yksikään rappauslaikku ei ylitä
  // alphaa 0,08 — pinta lukee lähes tasavärisenä.
  assert.ok(!ctx.calls.fills.some((f) => /^rgba\(110,100,85,0\.[1-9]/.test(f)),
    "ei vahvoja (alpha >= 0,1) rappauslaikkuja");
  assert.ok(ctx.calls.fills.some((f) => /^rgba\(110,100,85,0\.0[3-8]\d\)$/.test(f)),
    "heikkoja rappauslaikkuja alpha 0,03–0,08");
  // Ei ikkunalaseja eikä -kehyksiä: kirkon ikkunat ovat geometriaa.
  assert.ok(!ctx.calls.fills.includes("#39424c"), "ei maalattuja laseja");
  assert.ok(!ctx.calls.fills.includes("#ffca7d"), "ei valaistuja laseja");
  // Ei säännöllisiä vaakaviivoja yläosassa (kurssitus,
  // kerroslistat, vyöhykkeet): täysleveä rect y < 200
  // saa olla vain tausta (h = 256) — sokkeli ja sen viivat
  // on poistettu kokonaan (korjauskierros 7, kohta 2).
  assert.ok(!ctx.calls.rects.some((r) => r[2] === 512 && r[1] < 200 && (r[3] <= 3 || (r[3] > 40 && r[3] < 200))),
    "ei täysleveitä ruudukkoviivoja/vyöhykkeitä");
  // Kerroslistat poistettu; sokkeli poistettu (korjauskierros 7,
  // kohta 2): alareunaan ankkuroitu kaista toistui laatan
  // mukana keskellä seinää. Tiiliturvallisuus: ei yhtään
  // täysleveää rectiä y >= 200 paitsi tausta.
  assert.ok(!ctx.calls.fills.includes("rgba(255,252,240,0.6)"), "ei kerroslistoja");
  assert.ok(!ctx.calls.fills.includes("rgba(105,95,80,0.3)"), "ei sokkelin kaistaa");
  assert.ok(!ctx.calls.rects.some((r) => r[2] === 512 && r[1] >= 200 && r[3] !== 256),
    "ei alareunan kaistaa");
  const ctx2 = recordingCtx();
  assert.deepEqual(drawChurchFacadeTexture(ctx2, { wallColor: "#e8e4da" }), out);
  assert.deepEqual(ctx.calls.rects, ctx2.calls.rects);
});

test("kupari: verdigris-pohja, laikkuja, laatta 3 m", () => {
  assert.equal(SENATINTORI_TEXTURE_TILES.copper.tileMeters, 3);
  const ctx = recordingCtx();
  const out = drawCopperTexture(ctx, {});
  assert.equal(out.blotches, 90, "90 laikkua (korjauskierros 4: vahvistettu)");
  assert.equal(out.streaks, 28, "28 valumajuovaa");
  assert.equal(ctx.calls.fills[0], "rgb(94,138,114)", "verdigris-pohja");
  // Patina erottuu: tummia laikkuja on selvästi (alpha 0,55).
  assert.ok(ctx.calls.fills.includes("rgba(48,80,62,0.55)"), "tummat patinalaikut");
  assert.ok(ctx.calls.fills.includes("rgba(150,185,162,0.45)"), "vaaleat patinalaikut");
  const ctx2 = recordingCtx();
  const out2 = drawCopperTexture(ctx2, {});
  assert.deepEqual(ctx.calls.rects, ctx2.calls.rects);
  assert.deepEqual(out, out2);
});

test("graniitti: 2x2 laattaa, harmaa pohja, laatta 2 m", () => {
  assert.equal(SENATINTORI_TEXTURE_TILES.granite.tileMeters, 2);
  assert.equal(SENATINTORI_TEXTURE_TILES.granite.cells, 2);
  const ctx = recordingCtx();
  const out = drawGraniteTexture(ctx, {});
  assert.equal(out.stones, 4, "2x2 laattaa (korjauskierros 6: 4x4 pikkukiveä luki ruudukkona)");
  assert.equal(out.speckles, 4 * 20, "20 pilkkua / laatta (korjauskierros 6: haaleampi)");
  assert.equal(ctx.calls.fills[0], "#a8a397", "sauma taustana (lähellä pohjaa, ei tumma ruudukko)");
  // 1 tausta + 4 laattaa + 80 pilkkua; ensimmäisen laatan väri
  // on pohja ±8 (seedattu heitto, ei tarkka arvo).
  assert.equal(ctx.calls.rects.length, 1 + 4 + 4 * 20, "kaikki rectit");
  const m = /^rgb\((\d+),(\d+),(\d+)\)$/.exec(ctx.calls.rects[1][4]);
  assert.ok(m, `ensimmäinen laatta rgb-muodossa: ${ctx.calls.rects[1][4]}`);
  for (let i = 0; i < 3; i++) {
    const base = [179, 173, 161][i];
    assert.ok(Math.abs(Number(m[i + 1]) - base) <= 8, `kanava ${i} pohjan ±8 sisällä`);
  }
  const ctx2 = recordingCtx();
  const out2 = drawGraniteTexture(ctx2, {});
  assert.deepEqual(ctx.calls.rects, ctx2.calls.rects);
  assert.deepEqual(out, out2);
});

test("katto: sileä peltikatto, ei saumaverkkoa, laatta 8x4 m", () => {
  assert.equal(SENATINTORI_TEXTURE_TILES.roof.tileMetersX, 8);
  assert.equal(SENATINTORI_TEXTURE_TILES.roof.tileMetersY, 4);
  const ctx = recordingCtx();
  const out = drawRoofTexture(ctx, { baseColor: "#7a8a6a" });
  assert.equal(out.panels, 16, "16 pystylevyä 256 px kankaalla");
  // Korjauskierros 7, kohta 2: säännöllinen saumaverkko (0,5 m
  // pysty- + 2 m vaakasaumat) luki ruudukkona katolla — nyt
  // saumoja ei ole lainkaan, vain levykohtainen heitto (±5)
  // ja 10 haaleaa, epäsäännöllistä juovaa.
  assert.equal(out.seams, 0, "ei saumoja");
  assert.equal(out.streaks, 10, "10 haaleaa juovaa");
  assert.equal(ctx.calls.fills[0], "rgb(122,138,106)", "erän väri taustana");
  // Ei tummia saumaviivoja.
  assert.ok(!ctx.calls.fills.includes("rgba(40,48,38,0.55)"), "ei tummia saumoja");
  // Ei yhtään koko canvasin ylittävää ohutta viivaa
  // (pysty: leveys <= 3 ja y=0 -> y+h = korkeus; vaaka:
  // korkeus <= 3 ja x=0 -> x+w = leveys). Juovat ovat
  // osittaisia (max 60 % korkeudesta) ja epäsäännöllisiä.
  assert.ok(!ctx.calls.rects.some((r) => (r[2] <= 3 && r[1] <= 0 && r[1] + r[3] >= 256)
    || (r[3] <= 3 && r[0] <= 0 && r[0] + r[2] >= 256)),
    "ei täysmittaisia ohuita viivoja");
  // Levykohtainen heitto: useampaa kuin yhtä pohjaväriä.
  const panelFills = new Set(ctx.calls.fills.filter((f) => f.startsWith("rgb(")));
  assert.ok(panelFills.size > 1, "levyjen kirkkaus vaihtelee");
  const ctx2 = recordingCtx();
  const out2 = drawRoofTexture(ctx2, { baseColor: "#7a8a6a" });
  assert.deepEqual(ctx.calls.rects, ctx2.calls.rects);
  assert.deepEqual(out, out2);
});

test("kentän maatekstuuri: geometria 2048x1264, kivi 0,5 m = 4,5 px", () => {
  const geom = kenttaTextureGeom(2048, 1264);
  assert.equal(geom.nx, 460, "230 m / 0,5 m");
  assert.equal(geom.nz, 284, "142 m / 0,5 m");
  assert.ok(Math.abs(geom.stonePxX - 4.45) < 0.01, "kiven leveys px " + geom.stonePxX);
  assert.ok(Math.abs(geom.stonePxY - 4.45) < 0.01, "kiven korkeus px " + geom.stonePxY);
  assert.ok(Math.abs(geom.stonePxX - geom.stonePxY) < 0.01, "neliöpikselit");
  // Kiven kirkkaus: deterministinen, ±18, vaihtelee kivien välillä.
  assert.equal(kenttaStoneBrightness(3, 5), kenttaStoneBrightness(3, 5));
  assert.ok(kenttaStoneBrightness(3, 5) >= -18 && kenttaStoneBrightness(3, 5) <= 18);
  const vals = new Set();
  for (let i = 0; i < 50; i++) vals.add(kenttaStoneBrightness(i, i * 3));
  assert.ok(vals.size > 10, "kirkkaus vaihtelee");
});

test("kentän maatekstuuri: koko kentän mukulakivi, sauma taustana, deterministinen", () => {
  // Pieni kangas samalla mittakaavalla (64 px / 7,2 m = 8,9 px/m):
  // 14x9 kiveä — täyden 2048-kankaan piirtäminen testissä olisi
  // 130 640 kiveä, geometria testataan erikseen yllä.
  const ctx = recordingCtx();
  const out = drawKenttaTexture(ctx, { width: 64, height: 40, fieldWidthM: 7.2, fieldHeightM: 4.5 });
  assert.equal(out.stones, 14 * 9, "14x9 kiveä");
  assert.equal(out.width, 64);
  assert.equal(ctx.calls.fills[0], "#5f6265", "sauma taustana");
  assert.equal(ctx.calls.rects[0][2], 64, "tausta koko kangas");
  // Kivien väri on mukulakiven pohja ±18 (201,196,184).
  const stoneFills = ctx.calls.fills.filter((f) => f.startsWith("rgb(2"));
  assert.ok(stoneFills.length > 0);
  for (const f of stoneFills) {
    const m = /^rgb\((\d+),(\d+),(\d+)\)$/.exec(f);
    assert.ok(m, f);
    assert.ok(+m[1] >= 183 && +m[1] <= 219, "punainen " + f);
  }
  const ctx2 = recordingCtx();
  const out2 = drawKenttaTexture(ctx2, { width: 64, height: 40, fieldWidthM: 7.2, fieldHeightM: 4.5 });
  assert.deepEqual(ctx.calls.rects, ctx2.calls.rects);
  assert.deepEqual(out, out2);
});

test("kentän mukulakiven palautus: suorakaide täsmää alkuperäisen piirron kanssa", () => {
  const opts = { width: 64, height: 40, fieldWidthM: 7.2, fieldHeightM: 4.5 };
  const full = recordingCtx();
  drawKenttaTexture(full, opts);
  // Koko kankaan palautus: samat kivisuorakaiteet kuin alkuperäisessä.
  const back = recordingCtx();
  const out = redrawKenttaCobbleRect(back, { px0: 0, py0: 0, px1: 64, py1: 40, ...opts });
  assert.ok(out.stones > 0, "kiviä palautettu " + out.stones);
  const sortRects = (rs) => rs.map((r) => JSON.stringify(r)).sort();
  // Taustatäyttö pois molemmista; kivet samoissa paikoissa samoilla väreillä.
  // Reunan yli kääntyvät kopiot, jotka jäävät kokonaan kankaan
  // ulkopuolelle (x+w < 0), eivät näy — suodatetaan pois vertailusta.
  const visible = (rs) => rs.filter((r) => r[0] + r[2] > 0 && r[0] < 64 && r[1] + r[3] > 0 && r[1] < 40);
  assert.deepEqual(sortRects(visible(back.calls.rects.slice(1))), sortRects(visible(full.calls.rects.slice(1))));
  // Osittainen palautus: vain leikkaavat kivet, tausta vain suorakaiteelle.
  const part = recordingCtx();
  const pout = redrawKenttaCobbleRect(part, { px0: 10, py0: 10, px1: 30, py1: 20, ...opts });
  assert.deepEqual(part.calls.rects[0], [10, 10, 20, 10, "#5f6265"], "tausta vain suorakaiteelle");
  assert.ok(pout.stones > 0 && pout.stones < out.stones, "osittainen palautus");
  assert.ok(part.calls.rects.slice(1).every((r) => r[0] + r[2] >= 10 && r[0] <= 30
    && r[1] + r[3] >= 10 && r[1] <= 20), "vain leikkaavat kivet");
});

test("kentän multa: syvyys 0 ei maalaa, syvä ruskea läiskä + paakut, deterministinen", () => {
  const none = recordingCtx();
  const nout = paintKenttaSoil(none, { px: 32, py: 20, radiusPx: 7, depthF: 0, seed: 5 });
  assert.equal(nout.speckles, 0);
  assert.equal(none.calls.rects.length, 0, "syvyys 0 ei maalaa");
  assert.equal(none.calls.gradients.length, 0);

  const ctx = recordingCtx();
  const out = paintKenttaSoil(ctx, { px: 32, py: 20, radiusPx: 7, depthF: 1, seed: 5 });
  assert.equal(out.speckles, 12, "12 paakkua/pikkukiveä");
  assert.equal(ctx.calls.gradients.length, 1, "yksi säteittäinen läiskä");
  const grad = ctx.calls.gradients[0];
  assert.deepEqual(grad.stops[0], [0, "rgba(139,109,71,1.000)"], "keskusta täysi multa");
  assert.deepEqual(grad.stops[2], [1, "rgba(139,109,71,0)"], "reuna häipyy");
  // Läiskä täytetään gradientilla; paakut ruskeina/harmaina.
  assert.ok(ctx.calls.fills.some((f) => typeof f === "object"), "gradientti täyttönä");
  const speckleFills = ctx.calls.fills.filter((f) => typeof f === "string" && f.startsWith("rgba("));
  assert.ok(speckleFills.some((f) => f.startsWith("rgba(105,80,50,")), "tumma paakku");
  assert.ok(speckleFills.some((f) => f.startsWith("rgba(170,140,105,")), "vaalea paakku");
  assert.ok(speckleFills.some((f) => f.startsWith("rgba(150,145,135,")), "harmaa pikkukivi");

  // Puoliksi kaivettu: läiskän alpha puolittuu.
  const half = recordingCtx();
  paintKenttaSoil(half, { px: 32, py: 20, radiusPx: 7, depthF: 0.5, seed: 5 });
  assert.deepEqual(half.calls.gradients[0].stops[0], [0, "rgba(139,109,71,0.500)"]);
  assert.deepEqual(half.calls.gradients[0].stops[1], [0.7, "rgba(139,109,71,0.425)"]);

  // Deterministinen: sama seed, samat paakut (gradientti-objektit
  // vertaillaan pysähdysten kautta, sillä funktio addColorStop
  // ei ole deepEqual-verrattavissa).
  const ctx2 = recordingCtx();
  paintKenttaSoil(ctx2, { px: 32, py: 20, radiusPx: 7, depthF: 1, seed: 5 });
  const flat = (c) => c.calls.rects.map((r) => [r[0], r[1], r[2], r[3], typeof r[4] === "object" ? "gradient" : r[4]]);
  assert.deepEqual(flat(ctx), flat(ctx2));
  assert.deepEqual(ctx.calls.gradients[0].stops, ctx2.calls.gradients[0].stops);
});
