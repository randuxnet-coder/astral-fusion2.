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
 * Korjauskierros 3 (2026-12-15) lisää kirkon kuviot:
 * - terassin kiveys (vaalea laatta, ei enää litteä valkoinen pinta),
 * - kirkon julkisivu (valkoinen rappaus, ei maalattua ikkunaruudukkoa —
 *   kirkon ikkunat ovat geometriaa),
 * - patinoitunut kupari kupoleille (vihreä marmorikuvio),
 * - harmaa graniitti portaille.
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
  // Kirkon terassi: 512 px kangas, 4×4 laattaa; laatta 8 m ->
  // kivi 2 m. Vaalea lämmin kivi, tummat saumat.
  terrace: Object.freeze({ width: 512, height: 512, tileMeters: 8, cells: 4 }),
  // Kirkon julkisivu: 512×256 px kangas, laatta 16×8 m kuten
  // facade, mutta ILMAN ikkunaruudukkoa — kirkon ikkunat ovat
  // geometriaa (preset), joten maalattu ruudukko tekisi
  // tuplaikkunat. Valkoinen rappaus + kerroslistat + sokkeli.
  "church-facade": Object.freeze({ width: 512, height: 256, tileMetersX: 16, tileMetersY: 8 }),
  // Patinoitunut kupari (kupolit): 256 px kangas, laatta 3 m.
  // Vihreä marmorikuvio, ei suuntariippuvuutta (tasoprojektio).
  copper: Object.freeze({ width: 256, height: 256, tileMeters: 3 }),
  // Harmaa graniitti (portaat): 256 px kangas, 2×2 kiveä;
  // laatta 2 m -> kivi 1 m.
  granite: Object.freeze({ width: 256, height: 256, tileMeters: 2, cells: 2 }),
  // Katto (peltikatto, seisomasauma): 256 px kangas, laatta
  // 8×4 m. Pystysaumat 0,5 m välein + vaakasaumat 2 m välein
  // + levykohtainen kirkkausheitto — katot olivat aiemmin
  // litteitä, vaikka saumat kuuluvat kuvaan (korjauskierros 4).
  roof: Object.freeze({ width: 256, height: 256, tileMetersX: 8, tileMetersY: 4 }),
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
      const v = Math.round((rnd() * 2 - 1) * 18);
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
        ctx.fillStyle = dark ? "rgba(90,66,54,0.28)" : "rgba(196,168,146,0.28)";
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
  // Rappausvaihtelu (korjauskierros 4: vahvistettu — aiempi
  // 0..0,05 opasiteetti ei näkynyt lainkaan kaukaa, joten
  // julkisivu luki tasavärisenä): 48 suorakulmiota,
  // opasiteetti 0..0,12, + hieno pilkku.
  let plaster = 0, speckles = 0;
  for (let i = 0; i < 48; i++) {
    ctx.fillStyle = `rgba(120,100,70,${(rnd() * 0.12).toFixed(3)})`;
    ctx.fillRect(rnd() * width, rnd() * height, 15 + rnd() * 40, 4 + rnd() * 11);
    plaster++;
  }
  for (let i = 0; i < 300; i++) {
    ctx.fillStyle = rnd() < 0.5 ? "rgba(120,100,70,0.10)" : "rgba(255,250,235,0.10)";
    ctx.fillRect(rnd() * width, rnd() * height, 2 + rnd() * 3, 2 + rnd() * 3);
    speckles++;
  }
  // Ikkunaruudukko: marginaali x 23 px, ylä 17 px, ala 202 px.
  const marginX = 23, topY = 17, bottomY = 202;
  const cw = (width - marginX * 2) / cols;
  const ch = (bottomY - topY) / rows;
  let windows = 0, lit = 0;
  for (let r = 0; r < rows; r++) {
    // Kerroslista: haalea viiva rivin yläreunassa
    // (korjauskierros 7: 0,55 -> 0,35, jotta se ei lue ruudukkona).
    ctx.fillStyle = "rgba(255,252,240,0.35)";
    ctx.fillRect(0, topY + r * ch, width, 2);
    for (let c = 0; c < cols; c++) {
      const x = marginX + c * cw, y = topY + r * ch;
      // Korjauskierros 7, kohta 2: ikkunat korkeammiksi
      // (0,58 -> 0,75 rivin korkeudesta) ja leveämmiksi
      // (0,62 -> 0,68), jotta ne lukevat ikkunoina eivätkä
      // pieninä ruutuina.
      const ww = cw * 0.68, wh = ch * 0.75;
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
  // Rustikoitu alakerta POISTETTU (korjauskierros 7, kohta 2):
  // sama toistuva kaista kuin kirkon julkisivussa — 8 m laatta
  // toistuu seinällä, joten kaista + viiva ilmestyivät keskelle
  // seinää ja lukivat ruudukkona. Sokkelin hoitaa geometria.
  return Object.freeze({ windows, lit, cols, rows, width, height, plaster, speckles });
}

/**
 * Kirkon terassin kiveys (korjauskierros 3): 4×4 vaaleaa
 * laattaa (2 m), tummat saumat, laattakohtainen kirkkausheitto
 * ±8 ja pilkkuja. Terassi oli aiemmin iso litteä valkoinen
 * tekstuuriton pinta — nyt se on kiveystä.
 */
export function drawTerraceTexture(ctx, {
  size = SENATINTORI_TEXTURE_TILES.terrace.width,
  base = [217, 212, 200],
  seam = "#a9a294",
  cells = SENATINTORI_TEXTURE_TILES.terrace.cells,
  seed = 31,
} = {}) {
  const rnd = senatintoriSeededRandom(seed);
  const cell = size / cells;
  ctx.fillStyle = seam;
  ctx.fillRect(0, 0, size, size);
  let slabs = 0, speckles = 0;
  for (let row = 0; row < cells; row++) {
    for (let col = 0; col < cells; col++) {
      const v = Math.round((rnd() * 2 - 1) * 8);
      ctx.fillStyle = rgb([base[0] + v, base[1] + v, base[2] + v]);
      // Sauma leveämmäksi (korjauskierros 4: 3 -> 4 px), jotta
      // laattojen rajat erottuvat myös kaukaa.
      ctx.fillRect(col * cell + 4, row * cell + 4, cell - 8, cell - 8);
      for (let i = 0; i < 48; i++) {
        const dark = rnd() < 0.5;
        ctx.fillStyle = dark ? "rgba(120,112,96,0.28)" : "rgba(240,236,226,0.28)";
        ctx.fillRect(col * cell + 6 + rnd() * (cell - 12), row * cell + 6 + rnd() * (cell - 12), 3 + rnd() * 6, 2 + rnd() * 4);
        speckles++;
      }
      slabs++;
    }
  }
  return Object.freeze({ slabs, speckles, size, cells });
}

/**
 * Kirkon julkisivu (korjauskierros 3): valkoinen rapattu pinta,
 * rappausvaihtelu, kaksi kerroslistaa ja rustikoitu sokkeli —
 * mutta EI ikkunaruudukkoa: kirkon ikkunat ovat geometriaa
 * (presetissä kehys + lasi + kaari), joten maalattu ruudukko
 * tekisi tuplaikkunat. wallColor tulee erän väristä
 * (kirkon runko #e8e4da, sokkeli tummempi).
 */
export function drawChurchFacadeTexture(ctx, {
  width = SENATINTORI_TEXTURE_TILES["church-facade"].width,
  height = SENATINTORI_TEXTURE_TILES["church-facade"].height,
  wallColor = "#e8e4da",
  seed = 41,
} = {}) {
  const rnd = senatintoriSeededRandom(seed);
  ctx.fillStyle = wallColor;
  ctx.fillRect(0, 0, width, height);
  // Rappaus (korjauskierros 6, kohta 3): kierroksen 5
  // vahvistus meni väärään suuntaan — 3 tasaista
  // sävyvyöhykettä + tiheä 0,5 m kurssitus + kerroslistat
  // lukivat selaimessa säännöllisenä ruudukkona, eivät
  // rappauksena. Rappaus on sileä pinta: EI säännöllisiä
  // viivoja lainkaan — vain epäsäännöllisiä, heikkoja
  // sävylaikkuja (alpha <= 0,08) ja haaleaa pilkkua.
  // Kaukaa pinta lukee lähes tasavärisenä, läheltä siinä
  // on hienovarainen elävyys, ei ruutua.
  let plaster = 0, speckles = 0;
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = `rgba(110,100,85,${(0.03 + rnd() * 0.05).toFixed(3)})`;
    ctx.fillRect(rnd() * width, rnd() * height, 30 + rnd() * 70, 10 + rnd() * 22);
    plaster++;
  }
  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = rnd() < 0.5 ? "rgba(110,100,85,0.07)" : "rgba(255,252,240,0.07)";
    ctx.fillRect(rnd() * width, rnd() * height, 2 + rnd() * 4, 2 + rnd() * 4);
    speckles++;
  }
  // Kerroslistat POISTETTU (korjauskierros 6, kohta 3):
  // kaksi vahvaa vaakaviivaa 1/3- ja 2/3-korkeudella
  // lukivat ruudukkona rappauksen päällä. Kerrosjaon
  // hoitaa geometria (palkisto/frontoni), ei tekstuuri.
  // Sokkeli POISTETTU (korjauskierros 7, kohta 2): 8 m laatta
  // toistuu 13,5 m seinällä, joten alareunaan ankkuroitu
  // tumma kaista + viiva toistui keskellä seinää ja luki
  // ruudukkona. Laatan on oltava tiiliturvallinen: ei
  // alareunaan ankkuroituja kaistoja. Sokkelin hoitaa
  // geometria (plintti), ei tekstuuri.
  return Object.freeze({ width, height, wallColor, plaster, speckles });
}

/**
 * Patinoitunut kupari (korjauskierros 3): vihreä marmorikuvio
 * kupoleille. Pohja verdigris (#5e8a72), päällä tummempia ja
 * vaaleampia laikkuja — ei suuntariippuvuutta, joten
 * tasoprojektio (x/z) riittää UV:ksi.
 */
export function drawCopperTexture(ctx, {
  size = SENATINTORI_TEXTURE_TILES.copper.width,
  base = [94, 138, 114],
  seed = 53,
} = {}) {
  const rnd = senatintoriSeededRandom(seed);
  ctx.fillStyle = rgb(base);
  ctx.fillRect(0, 0, size, size);
  // Patina (korjauskierros 4: vahvistettu — aiemmat 46 laikkua
  // alpha 0,30–0,35 eivät erottuneet kaukaa, joten kupoli luki
  // tasavärisenä): 90 laikkua, tummat alpha 0,55 / vaaleat 0,45,
  // isommat koot, + tummia patinapesäkkeitä ja valumajuovia.
  let blotches = 0, streaks = 0;
  for (let i = 0; i < 90; i++) {
    const dark = rnd() < 0.5;
    ctx.fillStyle = dark ? "rgba(48,80,62,0.55)" : "rgba(150,185,162,0.45)";
    ctx.fillRect(rnd() * size, rnd() * size, 12 + rnd() * 54, 8 + rnd() * 38);
    blotches++;
  }
  // Pystysuorat valumajuovat: ohuet, haaleat.
  for (let i = 0; i < 28; i++) {
    ctx.fillStyle = "rgba(60,95,74,0.30)";
    ctx.fillRect(rnd() * size, 0, 2 + rnd() * 3, size * (0.3 + rnd() * 0.7));
    streaks++;
  }
  return Object.freeze({ blotches, streaks, size });
}

/**
 * Harmaa graniitti (korjauskierros 3): portaiden pinta.
 * 2×2 isoa laattaa (1 m, korjauskierros 6 — 4×4 pikkukiveä
 * luki ruudukkona), harmaa pohja, haaleat pilkut, 1 px sauma.
 */
export function drawGraniteTexture(ctx, {
  size = SENATINTORI_TEXTURE_TILES.granite.width,
  base = [179, 173, 161],
  seam = "#a8a397",
  cells = SENATINTORI_TEXTURE_TILES.granite.cells,
  seed = 67,
} = {}) {
  const rnd = senatintoriSeededRandom(seed);
  const cell = size / cells;
  ctx.fillStyle = seam;
  ctx.fillRect(0, 0, size, size);
  let stones = 0, speckles = 0;
  for (let row = 0; row < cells; row++) {
    for (let col = 0; col < cells; col++) {
      const v = Math.round((rnd() * 2 - 1) * 8);
      ctx.fillStyle = rgb([base[0] + v, base[1] + v, base[2] + v]);
      // Korjauskierros 6, kohta 3: 4×4 pikkukiveä 0,5 m
      // saumoineen luki portaissa ruudukkona. Nyt 2×2
      // isoa laattaa (1 m), 1 px haalea sauma — portaat
      // ovat isoja graniittilaattoja, eivät pikkukiveystä.
      // Sauman väri on lähellä pohjaa, ei tumma ruudukko.
      ctx.fillRect(col * cell + 1, row * cell + 1, cell - 2, cell - 2);
      for (let i = 0; i < 20; i++) {
        const dark = rnd() < 0.5;
        ctx.fillStyle = dark ? "rgba(90,84,74,0.18)" : "rgba(220,214,202,0.18)";
        ctx.fillRect(col * cell + 4 + rnd() * (cell - 8), row * cell + 4 + rnd() * (cell - 8), 2 + rnd() * 6, 2 + rnd() * 5);
        speckles++;
      }
      stones++;
    }
  }
  return Object.freeze({ stones, speckles, size, cells });
}

function hexToRgb(hex) {
  const m = /^#([0-9a-fA-F]{6})$/.exec(String(hex || ""));
  if (!m) return [122, 138, 106];
  return [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16)];
}

/**
 * Katto (korjauskierros 7, kohta 2): sileä peltikatto — EI
 * säännöllistä saumaverkkoa. Kierroksen 4 pystysaumat 0,5 m
 * välein + vaakasaumat 2 m välein lukivat selaimessa
 * ruudukkona katolla (37 m katolla ~75 pystyviivaa).
 * Jäljellä vain levykohtainen kirkkausheitto (±5) ja muutama
 * haalea, epäsäännöllinen pystyjuova — ei yhtään koko
 * canvasin ylittävää ohutta viivaa.
 */
export function drawRoofTexture(ctx, {
  width = SENATINTORI_TEXTURE_TILES.roof.width,
  height = SENATINTORI_TEXTURE_TILES.roof.height,
  baseColor = "#7a8a6a",
  seed = 71,
} = {}) {
  const rnd = senatintoriSeededRandom(seed);
  const base = hexToRgb(baseColor);
  ctx.fillStyle = rgb(base);
  ctx.fillRect(0, 0, width, height);
  // Levykohtainen kirkkausheitto: pystylevyt 16 px (0,5 m),
  // mutta EI saumaviivoja levyjen rajalla.
  let panels = 0;
  const panelW = 16;
  for (let x = 0; x < width; x += panelW) {
    const v = Math.round((rnd() * 2 - 1) * 5);
    ctx.fillStyle = rgb([base[0] + v, base[1] + v, base[2] + v]);
    ctx.fillRect(x, 0, panelW, height);
    panels++;
  }
  // Muutama haalea, epäsäännöllinen pystyjuova (ei koko
  // korkeutta, ei säännöllistä jakoa): elävyyttä ilman verkkoa.
  let streaks = 0;
  for (let i = 0; i < 10; i++) {
    const x = rnd() * width, y = rnd() * height * 0.5, len = height * (0.2 + rnd() * 0.4);
    ctx.fillStyle = "rgba(40,48,38,0.18)";
    ctx.fillRect(x, y, 2, len);
    streaks++;
  }
  return Object.freeze({ panels, seams: 0, streaks, width, height });
}

// ---------------------------------------------------------------------------
// Kaivurin kentän maatekstuuri (2027-01-02): laatoittamaton, yksi
// kangas koko kentälle (2048x1264 px, 8,9 px/m — ks.
// KAIVURI_KENTTA_TEX games/senatintori-kentta01.mjs:ssä).
// Mukulakivi piirretään samalla 0,5 m kivikoolla, samalla
// pohjalla ([201,196,184]) ja saumalla (#5f6265) kuin laatta
// (drawCobbleTexture), mutta kiven kirkkaus hajautetaan kiven
// (si, sj) -indekseistä — ei peräkkäistä RNG:tä — jotta
// mielivaltainen suorakaide voidaan piirtää uudelleen
// täsmälleen samana. Siksi kaivun jäljiltä mukulakivi voidaan
// palauttaa ja multa maalata vain kaivetun kohdan päälle,
// eikä laatoituksen toisto näy missään: kiviä ei toisteta,
// ne jatkuvat kentän yli yhtenä ruudukkona.
// Kankaan yläreuna on kentän ETELÄreuna (DynamicTexture
// invertY; kenttaTexturePx kenttämoduulissa) — kivirivien
// parittomuus lasketaan kankaan rivistä, jotta uudelleenpiirto
// täsmää alkuperäisen kanssa.

/** Kentän kiviruudukko: kivi 0,5 m, pikselikoko kankaasta. */
export function kenttaTextureGeom(width, height, fieldWidthM = 230, fieldHeightM = 142) {
  const stonePxX = (width * 0.5) / fieldWidthM;
  const stonePxY = (height * 0.5) / fieldHeightM;
  return Object.freeze({
    stonePxX, stonePxY,
    nx: Math.round(fieldWidthM / 0.5),
    nz: Math.round(fieldHeightM / 0.5),
  });
}

/** Kiven kirkkausheitto ±18, hajautettuna kiven indekseistä. */
export function kenttaStoneBrightness(si, sj) {
  const h = ((si * 73856093) ^ (sj * 19349663)) >>> 0;
  return (h % 37) - 18;
}

function kenttaStoneRects(si, sj, geom, width) {
  // Kivirivi kankaalla: yläreuna (py=0) on etelä (sj=nz-1).
  const cr = geom.nz - 1 - sj;
  const x0 = si * geom.stonePxX + (cr % 2 === 1 ? geom.stonePxX / 2 : 0);
  const y0 = cr * geom.stonePxY;
  const rects = [[x0 + 0.5, y0 + 0.5, geom.stonePxX - 1, geom.stonePxY - 1]];
  // Reunan yli kääntyvä kivi piirretään kahteen kertaan
  // (kuten laatan mukulakivessä), jotta vasen reuna täyttyy.
  if (x0 + geom.stonePxX > width) {
    rects.push([x0 + 0.5 - width, y0 + 0.5, geom.stonePxX - 1, geom.stonePxY - 1]);
  }
  return rects;
}

/**
 * Koko kentän mukulakivi yhdellä kankaalla (ei laatoitusta):
 * tausta = sauman väri, päällä 460×284 kiveä (0,5 m).
 * Palauttaa { stones, width, height, stonePx }.
 */
export function drawKenttaTexture(ctx, {
  width = 2048, height = 1264,
  fieldWidthM = 230, fieldHeightM = 142,
  base = [201, 196, 184], seam = "#5f6265",
} = {}) {
  const geom = kenttaTextureGeom(width, height, fieldWidthM, fieldHeightM);
  ctx.fillStyle = seam;
  ctx.fillRect(0, 0, width, height);
  let stones = 0;
  for (let sj = 0; sj < geom.nz; sj++) {
    for (let si = 0; si < geom.nx; si++) {
      const v = kenttaStoneBrightness(si, sj);
      ctx.fillStyle = rgb([base[0] + v, base[1] + v, base[2] + v]);
      for (const [x, y, w, h] of kenttaStoneRects(si, sj, geom, width)) {
        ctx.fillRect(x, y, w, h);
      }
      stones++;
    }
  }
  return Object.freeze({ stones, width, height, stonePx: geom.stonePxX });
}

/**
 * Mukulakiven palautus pikselisuorakaiteen alueelta (kaivun
 * jäljiltä): sauma taustaksi, päällä suorakaiteeseen osuvat
 * kivet — täsmälleen samat kuin alkuperäisessä piirrossa
 * (sama hajautus), joten rajaa ei erota. Palauttaa
 * { stones } (leikkaavien kivien määrä).
 */
export function redrawKenttaCobbleRect(ctx, {
  px0, py0, px1, py1,
  width = 2048, height = 1264,
  fieldWidthM = 230, fieldHeightM = 142,
  base = [201, 196, 184], seam = "#5f6265",
} = {}) {
  const geom = kenttaTextureGeom(width, height, fieldWidthM, fieldHeightM);
  const x0 = Math.max(0, Math.floor(px0)), y0 = Math.max(0, Math.floor(py0));
  const x1 = Math.min(width, Math.ceil(px1)), y1 = Math.min(height, Math.ceil(py1));
  ctx.fillStyle = seam;
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  // Kivirivit kankaalla: rivi cr vastaa maailman riviä
  // sj = nz-1-cr; leikkaavat kivet si- ja sj-väleinä.
  const cr0 = Math.max(0, Math.floor(y0 / geom.stonePxY));
  const cr1 = Math.min(geom.nz - 1, Math.floor((y1 - 1) / geom.stonePxY));
  const si0 = Math.max(0, Math.floor(x0 / geom.stonePxX) - 1);
  const si1 = Math.min(geom.nx - 1, Math.ceil(x1 / geom.stonePxX));
  let stones = 0;
  for (let cr = cr0; cr <= cr1; cr++) {
    const sj = geom.nz - 1 - cr;
    for (let si = si0; si <= si1; si++) {
      const v = kenttaStoneBrightness(si, sj);
      ctx.fillStyle = rgb([base[0] + v, base[1] + v, base[2] + v]);
      for (const [x, y, w, h] of kenttaStoneRects(si, sj, geom, width)) {
        if (x + w < x0 || x > x1 || y + h < y0 || y > y1) continue;
        ctx.fillRect(x, y, w, h);
      }
      stones++;
    }
  }
  return Object.freeze({ stones });
}

// Mullan värit (sama ruskea suku kuin kipatuilla kasoilla
// ja kärkisävyssä ennen tätä muutosta): pohja, tumma ja
// vaalea paakku, mukulakivestä sekoittunut harmaa pikkukivi.
const KENTTA_SOIL_BASE = [139, 109, 71];
const KENTTA_SOIL_SPECKLES = [
  [105, 80, 50], [170, 140, 105], [150, 145, 135],
];

/**
 * Multaa yhden kaivetun kärjen kohdalle: ruskea, säteittäisesti
 * haaleneva läiskä (peitto = syvyyskerroin depthF 0..1) +
 * paakkuja/pikkukiviä. depthF 0 ei maalaa mitään.
 * Palauttaa { speckles }.
 */
export function paintKenttaSoil(ctx, { px, py, radiusPx, depthF, seed = 1 } = {}) {
  if (!(depthF > 0)) return Object.freeze({ speckles: 0 });
  const grad = ctx.createRadialGradient(px, py, 0, px, py, radiusPx);
  grad.addColorStop(0, `rgba(${KENTTA_SOIL_BASE[0]},${KENTTA_SOIL_BASE[1]},${KENTTA_SOIL_BASE[2]},${depthF.toFixed(3)})`);
  grad.addColorStop(0.7, `rgba(${KENTTA_SOIL_BASE[0]},${KENTTA_SOIL_BASE[1]},${KENTTA_SOIL_BASE[2]},${(depthF * 0.85).toFixed(3)})`);
  grad.addColorStop(1, `rgba(${KENTTA_SOIL_BASE[0]},${KENTTA_SOIL_BASE[1]},${KENTTA_SOIL_BASE[2]},0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(px - radiusPx, py - radiusPx, radiusPx * 2, radiusPx * 2);
  const rnd = senatintoriSeededRandom(seed);
  let speckles = 0;
  for (let i = 0; i < 12; i++) {
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd()) * radiusPx * 0.9;
    const c = KENTTA_SOIL_SPECKLES[i % KENTTA_SOIL_SPECKLES.length];
    ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${(0.9 * depthF).toFixed(3)})`;
    ctx.fillRect(px + Math.cos(a) * d, py + Math.sin(a) * d, 1 + rnd() * 2, 1 + rnd() * 2);
    speckles++;
  }
  return Object.freeze({ speckles });
}
