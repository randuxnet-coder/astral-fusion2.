/**
 * Senaatintori-karttapohjan tekstuurit (korjauskierros 2026-12-15, kohta 4).
 *
 * Kirjaston 14 kuviota (games/astral-world-senatintori01.textures.md)
 * olivat pelkkää dokumentaatiota: Babylon-esitys käytti litteitä
 * värejä, eikä adapterissa ollut UV-koordinaatteja lainkaan, joten
 * kuvioita ei voinut maalata minkään päälle. Tämä moduuli on se
 * puuttuva kerros: puhtaat, deterministiset piirtofunktiot
 * (seedattu satunnaisuus, ei Math.randomia) + laattamitat, joilla
 * adapteri (senatintori-karttapohja-adapter01.mjs) laskee UV:t ja
 * demo (main-karttapohja-demo.mjs) luo Babylon-DynamicTexturet.
 *
 * Toteutettu nyt (ilman uutta maalaustyökalua, P0-TOOL):
 * - mukulakivi maan päälle (textures.md §2),
 * - torin ruudukkokiveys laatalle (textures.md §3),
 * - julkisivutekstuuri rakennusten pystyseinille (textures.md §1):
 *   ikkunaruudukko + kerroslistat + rustikoitu alakerta.
 * Kaikki piirretään fillRect-pohjaisesti, jotta funktiot ovat
 * testattavissa Nodessa tallentavalla kontekstilla.
 *
 * Rajaus (avoin päätös, ei toteutettu tässä): liput, katukyltit,
 * pysäkin kyltti, BAR-kyltin pienet rivit ja karusellin raidat
 * vaativat joko tekstiprimitiivin tai rakennuskohtaisen kuvion
 * (ei geneeristä laattaa); kirkon kellotaulu ja kapiteelit
 * eivät ole tämän dokumentin kohteita. Myös pyöristetyt
 * mukulakivet piirretään suorina (fillRect) — canvasin
 * roundRect-reunat ovat kosmeettinen ero, ei kuvion ero.
 * Täysi PBR-teksturointi (normaali-/roughness-kartat) vaatii
 * Liitutaulun maalaustyökalun tai Babylon-PBR-materiaalit,
 * eikä kuulu tähän kierrokseen.
 */
export const SENATINTORI_TEXTURE_TILES = Object.freeze({
  // Mukulakivi: 256 px kangas, 8×8 kiveä; laatta 4 m -> kivi 0,5 m.
  cobble: Object.freeze({ width: 256, height: 256, tileMeters: 4, cells: 8 }),
  // Ruudukkokiveys: 512 px kangas, 2×2 solua; toisto 8×7
  // 76×62 m laatalla -> laatta 9,5 × 62/7 m.
  slab: Object.freeze({ width: 512, height: 512, tileMetersX: 76 / 8, tileMetersZ: 62 / 7, cells: 2 }),
  // Julkisivu: 512×256 px kangas, 8×3 ikkunaa; laatta 16 m leveä,
  // 8 m korkea (kerros ~2,7 m) — toistuu seinän mitan mukaan.
  facade: Object.freeze({ width: 512, height: 256, tileMetersX: 16, tileMetersY: 8, cols: 8, rows: 3 }),
});

/** Deterministinen satunnaislukugeneraattori (mulberry32). */
export function senatintoriSeededRandom(seed = 1) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rgb(c) {
  return `rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`;
}

/**
 * Mukulakivi (textures.md §2): tausta = sauman väri, päällä
 * 8×8 pyöristettyä kiveä (tässä suorina fillRecteinä),
 * kirkkausheitto ±13 kanavissa.
 */
export function drawCobbleTexture(ctx, {
  size = SENATINTORI_TEXTURE_TILES.cobble.width,
  base = [201, 196, 184],
  seam = "#5f6265",
  cells = SENATINTORI_TEXTURE_TILES.cobble.cells,
  seed = 11,
} = {}) {
  const rnd = senatintoriSeededRandom(seed);
  const cell = size / cells;
  ctx.fillStyle = seam;
  ctx.fillRect(0, 0, size, size);
  let stones = 0;
  for (let row = 0; row < cells; row++) {
    for (let col = 0; col < cells; col++) {
      const v = Math.round((rnd() * 2 - 1) * 13);
      ctx.fillStyle = rgb([base[0] + v, base[1] + v, base[2] + v]);
      // Joka toinen rivi puoli solua sivussa (reunalle kääntyvä
      // kivi piirretään kahteen kertaan, kuten Space-mallissa).
      const x = col * cell + (row % 2 === 1 ? cell / 2 : 0);
      const w = cell - 4;
      ctx.fillRect(x + 2, row * cell + 2, w, cell - 4);
      if (x + cell > size) ctx.fillRect(x + 2 - size, row * cell + 2, w, cell - 4);
      stones++;
    }
  }
  return Object.freeze({ stones, size, cells });
}

/**
 * Torin ruudukkokiveys (textures.md §3): 2×2 solua, punertava
 * kivi ±8, 260 pilkkua / solu, vaaleat saumat (ulko 11 px,
 * sisä 3 px). Pilkut piirretään fillRecteinä.
 */
export function drawSlabTexture(ctx, {
  size = SENATINTORI_TEXTURE_TILES.slab.width,
  cells = SENATINTORI_TEXTURE_TILES.slab.cells,
  base = [143, 113, 96],
  seed = 23,
} = {}) {
  const rnd = senatintoriSeededRandom(seed);
  const cell = size / cells;
  ctx.fillStyle = rgb(base);
  ctx.fillRect(0, 0, size, size);
  let speckles = 0;
  for (let cy = 0; cy < cells; cy++) {
    for (let cx = 0; cx < cells; cx++) {
      const v = Math.round((rnd() * 2 - 1) * 8);
      ctx.fillStyle = `rgb(${Math.round(base[0] * 1 + v)},${Math.round(base[1] * 0.8 + v)},${Math.round(base[2] * 0.6 + v)})`;
      ctx.fillRect(cx * cell, cy * cell, cell, cell);
      for (let i = 0; i < 260; i++) {
        const dark = rnd() < 0.5;
        ctx.fillStyle = dark ? "rgba(90,66,54,0.20)" : "rgba(196,168,146,0.20)";
        ctx.fillRect(
          cx * cell + rnd() * cell,
          cy * cell + rnd() * cell,
          3 + rnd() * 7,
          2 + rnd() * 5,
        );
        speckles++;
      }
    }
  }
  // Vaaleat saumat: ulkoreuna 11 px (5 px sisään), sisäreuna 3 px.
  ctx.fillStyle = "#b3a28c";
  const seam = (x, y, w, h) => ctx.fillRect(x, y, w, h);
  seam(5, 5, size - 10, 11); seam(5, size - 16, size - 10, 11);
  seam(5, 5, 11, size - 10); seam(size - 16, 5, 11, size - 10);
  seam(cell - 1.5, 24, 3, size - 48); seam(24, cell - 1.5, size - 48, 3);
  return Object.freeze({ speckles, size, cells });
}

/**
 * Julkisivu (textures.md §1): seinäväri + rappausvaihtelu,
 * ikkunaruudukko (kehys #f4efe0, lasi valaistu #ffca7d/#ffd9a0
 * tai tumma #39424c, ristikkokehys), kerroslistat ja
 * rustikoitu alakerta. Kangas 512×256 on textures.md:n
 * 1024×512-kankaan puolikas (skaala 0,5).
 */
export function drawFacadeTexture(ctx, {
  width = SENATINTORI_TEXTURE_TILES.facade.width,
  height = SENATINTORI_TEXTURE_TILES.facade.height,
  wallColor = "#d8b45c",
  cols = SENATINTORI_TEXTURE_TILES.facade.cols,
  rows = SENATINTORI_TEXTURE_TILES.facade.rows,
  litRatio = 0.35,
  seed = 7,
} = {}) {
  const rnd = senatintoriSeededRandom(seed);
  ctx.fillStyle = wallColor;
  ctx.fillRect(0, 0, width, height);
  // Rappausvaihtelu: 24 suorakulmiota, opasiteetti 0..0,05.
  for (let i = 0; i < 24; i++) {
    ctx.fillStyle = `rgba(120,100,70,${(rnd() * 0.05).toFixed(3)})`;
    ctx.fillRect(rnd() * width, rnd() * height, 15 + rnd() * 40, 4 + rnd() * 11);
  }
  // Ikkunaruudukko: marginaali x 23 px, ylä 17 px, ala 202 px.
  const marginX = 23, topY = 17, bottomY = 202;
  const cw = (width - marginX * 2) / cols;
  const ch = (bottomY - topY) / rows;
  let windows = 0, lit = 0;
  for (let r = 0; r < rows; r++) {
    // Kerroslista: vaalea viiva rivin yläreunassa.
    ctx.fillStyle = "rgba(255,252,240,0.55)";
    ctx.fillRect(0, topY + r * ch, width, 2);
    for (let c = 0; c < cols; c++) {
      const x = marginX + c * cw, y = topY + r * ch;
      const ww = cw * 0.62, wh = ch * 0.58;
      const wx = x + (cw - ww) / 2, wy = y + (ch - wh) / 2;
      ctx.fillStyle = "#f4efe0";
      ctx.fillRect(wx - 2.5, wy - 2.5, ww + 5, wh + 5);
      const isLit = rnd() < litRatio;
      ctx.fillStyle = isLit ? (rnd() < 0.5 ? "#ffca7d" : "#ffd9a0") : "#39424c";
      if (isLit) {
        // Valaistun ikkunan hehku (+4 px joka suuntaan).
        ctx.fillStyle = "rgba(255,190,110,0.25)";
        ctx.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);
        ctx.fillStyle = rnd() < 0.5 ? "#ffca7d" : "#ffd9a0";
      }
      ctx.fillRect(wx, wy, ww, wh);
      // Ristikkokehys: pysty keskellä + vaaka 42 % korkeudesta.
      ctx.fillStyle = "rgba(240,236,224,0.9)";
      ctx.fillRect(wx + ww / 2 - 0.75, wy, 1.5, wh);
      ctx.fillRect(wx, wy + wh * 0.42 - 0.75, ww, 1.5);
      windows++;
      if (isLit) lit++;
    }
  }
  // Rustikoitu alakerta: tumma kaista + vaaka viiva.
  ctx.fillStyle = "rgba(105,88,64,0.35)";
  ctx.fillRect(0, 209, width, height - 209);
  ctx.fillStyle = "#f4efe0";
  ctx.fillRect(0, 206, width, 3.5);
  return Object.freeze({ windows, lit, cols, rows, width, height });
}
