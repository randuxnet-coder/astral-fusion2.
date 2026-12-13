import { groundEmissiveColor, isGroundBrightenedPart } from "./SenaatintoriGroundLight.mjs";

const PREFIX = "senatintori:";
const FACADE_LAYOUTS = Object.freeze({
  "city:south:west": { color: "#e3c184", cols: 10, rows: 3, lit: 0.30 },
  "city:south:middle": { color: "#e6c98f", cols: 9, rows: 3, lit: 0.45 },
  "city:south:east": { color: "#e0bd7e", cols: 9, rows: 3, lit: 0.50 },
  "city:east:south": { color: "#e6c88c", cols: 8, rows: 3, lit: 0.45 },
  "city:east:middle": { color: "#dfba7c", cols: 8, rows: 3, lit: 0.40 },
  "city:east:north": { color: "#8fa3b0", cols: 9, rows: 3, lit: 0.45 },
  "city:west:south": { color: "#e8cf9c", cols: 7, rows: 3, lit: 0.40 },
  "city:west:middle": { color: "#f0ead8", cols: 6, rows: 3, lit: 0.35 },
  "city:west:north": { color: "#e8cf9c", cols: 9, rows: 3, lit: 0.40 },
  "city:north:west": { color: "#e8dcc0", cols: 13, rows: 3, lit: 0.35 },
  "city:north:east": { color: "#dfd2b2", cols: 13, rows: 3, lit: 0.40 },
  "city:far-north:west": { color: "#ead9b0", cols: 10, rows: 3, lit: 0.35 },
  "city:far-north:middle": { color: "#e6d3a3", cols: 13, rows: 3, lit: 0.40 },
  "city:far-north:east": { color: "#d9c8a8", cols: 9, rows: 3, lit: 0.40 },
});

export const SENATINTORI_EXTRA_SURFACES = Object.freeze({
  street: Object.freeze({ id: "renderer-asphalt", pattern: "asphalt", colors: { base: "#3d4246" } }),
  park: Object.freeze({ id: "renderer-grass", pattern: "grass", colors: { base: "#536c4d" } }),
  terrain: Object.freeze({ id: "renderer-grass", pattern: "grass", colors: { base: "#536c4d" } }),
  "tram-bed": Object.freeze({ id: "renderer-tram-concrete", pattern: "concrete", colors: { base: "#777b7b" } }),
  crosswalk: Object.freeze({ id: "renderer-crosswalk", pattern: "crosswalk", colors: { base: "#34393d", stripe: "#e6e3d8" } }),
  "park-tree": Object.freeze({ id: "renderer-foliage", pattern: "foliage", colors: { base: "#56714f" } }),
  "tree-canopy": Object.freeze({ id: "renderer-foliage", pattern: "foliage", colors: { base: "#56714f" } }),
  "tree-layer": Object.freeze({ id: "renderer-foliage", pattern: "foliage", colors: { base: "#56714f" } }),
  "tree-trunk": Object.freeze({ id: "renderer-bark", pattern: "bark", colors: { base: "#604833" } }),
  column: Object.freeze({ id: "renderer-stone", pattern: "stone", colors: { base: "#b7b0a1" } }),
  pediment: Object.freeze({ id: "renderer-stone", pattern: "stone", colors: { base: "#b7b0a1" } }),
  cornice: Object.freeze({ id: "renderer-stone", pattern: "stone", colors: { base: "#b7b0a1" } }),
  step: Object.freeze({ id: "renderer-stone", pattern: "stone", colors: { base: "#a9a397" } }),
  "statue-plinth": Object.freeze({ id: "renderer-stone", pattern: "stone", colors: { base: "#b7b0a1" } }),
  medallion: Object.freeze({ id: "renderer-stone", pattern: "stone", colors: { base: "#b7b0a1" } }),
  stall: Object.freeze({ id: "renderer-wood", pattern: "wood", colors: { base: "#705137" } }),
  "stall-counter": Object.freeze({ id: "renderer-wood", pattern: "wood", colors: { base: "#705137" } }),
  bench: Object.freeze({ id: "renderer-wood", pattern: "wood", colors: { base: "#705137" } }),
  "deck-plank": Object.freeze({ id: "renderer-wood", pattern: "wood", colors: { base: "#705137" } }),
  door: Object.freeze({ id: "renderer-wood", pattern: "wood", colors: { base: "#705137" } }),
  "stall-roof": Object.freeze({ id: "renderer-canvas", pattern: "canvas", colors: { base: "#d7d0c0" } }),
  "mansard-roof": Object.freeze({ id: "renderer-slate", pattern: "slate", colors: { base: "#4e5659" } }),
  dome: Object.freeze({ id: "renderer-patina", pattern: "patina", colors: { base: "#50756f" } }),
});

const LIGHT_BY_KIND = Object.freeze({
  "light-sphere": { color: "#ffb84d", intensity: 1.8 },
  "tree-glow": { color: "#ffb84d", intensity: 1.6 },
  "light-string": { color: "#ffd9a0", intensity: 0.95 },
  window: { color: "#ffca7d", intensity: 0.42 },
  "stall-counter": { color: "#ffa64d", intensity: 1.15 },
  crystal: { color: "#35c8ff", intensity: 1.0 },
});

function color3(Babylon, hex) {
  const value = /^#[0-9a-f]{6}$/i.test(hex || "") ? hex.slice(1) : "c8d2dc";
  return new Babylon.Color3(
    parseInt(value.slice(0, 2), 16) / 255,
    parseInt(value.slice(2, 4), 16) / 255,
    parseInt(value.slice(4, 6), 16) / 255,
  );
}

function hashSeed(value) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) hash = Math.imul(hash ^ value.charCodeAt(i), 16777619);
  return hash >>> 0;
}

function randomFor(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function roundedRect(ctx, x, y, width, height, radius) {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  if (typeof ctx.roundRect === "function") {
    ctx.beginPath(); ctx.roundRect(x, y, width, height, r); ctx.fill(); return;
  }
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath(); ctx.fill();
}

function rgbWithDelta(rgb, delta) {
  return `rgb(${rgb.map(v => Math.max(0, Math.min(255, Math.round(v + delta)))).join(",")})`;
}

function shadeHex(hex, factor) {
  const value = /^#[0-9a-f]{6}$/i.test(hex || "") ? hex.slice(1) : "c8d2dc";
  const channels = [0, 2, 4].map(offset => Math.max(0, Math.min(255,
    Math.round(parseInt(value.slice(offset, offset + 2), 16) * factor))));
  return "#" + channels.map(channel => channel.toString(16).padStart(2, "0")).join("");
}

export function isVerticalFacadeNormal(normal) {
  if (!Array.isArray(normal) || normal.length !== 3 || !normal.every(Number.isFinite)) return false;
  return Math.abs(normal[1]) < 0.25;
}

function facadeLayout(part) {
  const id = part.sourceId.replace(PREFIX, "").replace(/:body$/, "");
  if (id.startsWith("city:gate:")) return { color: "#f2eee2", cols: 3, rows: 2, lit: 0.35 };
  return FACADE_LAYOUTS[id] || { color: "#cdbfa5", cols: 12, rows: 3, lit: 0.25 };
}

/**
 * Exact normalized window rectangles drawn into a generated facade texture.
 * Texture UVs must be mapped to world-space before using these as wall cuts.
 */
export function getFacadeWindowRects(part) {
  const layout = facadeLayout(part);
  const margin = 0.045, top = 0.066, bottom = 0.79;
  const columnWidth = (1 - margin * 2) / layout.cols;
  const rowHeight = (bottom - top) / layout.rows;
  const windows = [];
  for (let row = 0; row < layout.rows; row++) {
    for (let col = 0; col < layout.cols; col++) {
      const x = margin + col * columnWidth + columnWidth * 0.24;
      const width = columnWidth * 0.52, height = rowHeight * 0.46;
      const y = top + row * rowHeight + rowHeight * 0.2;
      windows.push(Object.freeze({ row, col, x, y, width, height,
        centerX: x + width / 2, centerY: y + height / 2 }));
    }
  }
  return Object.freeze(windows);
}

function isArchitecturalStoneDetail(id) {
  return !id.startsWith("cathedral:") && (
    id.endsWith(":cornice") ||
    id.endsWith(":plinth") ||
    id.includes(":chimney:") ||
    id.endsWith(":portico")
  );
}

function stoneTextureForPart(part) {
  const base = part.color || SENATINTORI_EXTRA_SURFACES.cornice.colors.base;
  return {
    ...SENATINTORI_EXTRA_SURFACES.cornice,
    id: `renderer-stone-${String(base).toLowerCase()}`,
    colors: { ...SENATINTORI_EXTRA_SURFACES.cornice.colors, base },
  };
}

function selectTextureDefinition(part, definitions) {
  const id = String(part?.sourceId || "").replace(PREFIX, "");
  // Small architectural details are stone, not miniature windowed facades.
  // Share one colour-matched stone texture per source colour across buildings.
  if (isArchitecturalStoneDetail(id)) return stoneTextureForPart(part);
  // A fill-block is composed of distinct source parts. Only its body is a
  // facade; the roof keeps its source colour.
  if (part?.kind === "fill-block" && !id.endsWith(":body")) return null;
  const exact = definitions.find(def => def.targets?.ids?.includes(id));
  if (exact) {
    if (exact.id === "sign-bar" && !id.endsWith(":panel")) return null;
    return exact;
  }
  return definitions.find(def => def.targets?.kinds?.includes(part?.kind)) || null;
}

function drawFacade(ctx, width, height, part, definition, seed = hashSeed(part.sourceId)) {
  const layout = facadeLayout(part);
  const colors = definition.colors || {};
  ctx.fillStyle = layout.color;
  ctx.fillRect(0, 0, width, height);
  const random = randomFor(seed);
  for (let i = 0; i < 140; i++) {
    ctx.fillStyle = `rgba(120,100,70,${(random() * 0.05).toFixed(3)})`;
    ctx.fillRect(random() * width, random() * height, 15 + random() * 55, 4 + random() * 15);
  }
  for (const rect of getFacadeWindowRects(part)) {
    const x = rect.x * width, y = rect.y * height;
    const w = rect.width * width, h = rect.height * height;
    ctx.fillStyle = colors.frame || "#f4efe0";
    ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
    const lit = random() < layout.lit;
    ctx.fillStyle = lit ? (colors.glassLit?.[Math.floor(random() * 2)] || "#ffca7d") : (colors.glassDark || "#39424c");
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "rgba(240,236,224,0.9)";
    ctx.lineWidth = Math.max(1, width / 256);
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h);
    ctx.moveTo(x, y + h * 0.42); ctx.lineTo(x + w, y + h * 0.42);
    ctx.stroke();
    if (lit) {
      ctx.fillStyle = "rgba(255,190,110,0.16)";
      ctx.fillRect(x - 5, y - 5, w + 10, h + 10);
    }
  }
  const margin = width * 0.045;
  const top = height * 0.066;
  const rowHeight = (height * 0.79 - top) / layout.rows;
  for (let row = 0; row < layout.rows; row++) {
    const y = top + row * rowHeight;
    ctx.strokeStyle = "rgba(255,252,240,0.55)";
    ctx.lineWidth = Math.max(1, width / 256);
    ctx.beginPath(); ctx.moveTo(margin, y); ctx.lineTo(width - margin, y); ctx.stroke();
  }
  ctx.fillStyle = "rgba(105,88,64,0.35)";
  ctx.fillRect(0, height * 0.82, width, height * 0.18);
  ctx.fillStyle = colors.frame || "#f4efe0";
  ctx.fillRect(0, height * 0.80, width, Math.max(2, height * 0.014));
  const archCount = Math.max(3, Math.round(layout.cols * 0.7));
  for (let i = 0; i < archCount; i++) {
    const x = (i + 0.5) * width / archCount;
    const w = width / archCount * 0.52;
    ctx.fillStyle = random() < 0.4 ? "#ffca7d" : "#33302c";
    ctx.beginPath();
    ctx.arc(x, height * 0.92, w / 2, Math.PI, 0);
    ctx.lineTo(x + w / 2, height); ctx.lineTo(x - w / 2, height);
    ctx.closePath(); ctx.fill();
  }
}

function drawCobble(ctx, size, colors, seed) {
  const base = colors.base || [128, 130, 132];
  const joint = colors.joint || "#5f6265";
  const random = randomFor(seed);
  const cell = size / 8;
  ctx.fillStyle = joint; ctx.fillRect(0, 0, size, size);
  for (let row = 0; row < 8; row++) {
    for (let col = -1; col < 9; col++) {
      const x = col * cell + (row % 2 ? cell / 2 : 0);
      const y = row * cell;
      const delta = (random() * 26) - 13;
      ctx.fillStyle = rgbWithDelta(base, delta);
      roundedRect(ctx, x + cell * 0.06, y + cell * 0.06, cell * 0.875, cell * 0.875, cell * 0.22);
    }
  }
}

function drawAsphalt(ctx, size, colors, seed) {
  const random = randomFor(seed);
  ctx.fillStyle = colors.base || "#3d4246";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 2600; i++) {
    const light = random() > 0.54;
    ctx.fillStyle = light
      ? `rgba(190,198,202,${(0.035 + random() * 0.11).toFixed(3)})`
      : `rgba(10,14,17,${(0.04 + random() * 0.10).toFixed(3)})`;
    const w = 1 + random() * 2.8;
    ctx.fillRect(random() * size, random() * size, w, 1 + random() * 1.8);
  }
  ctx.strokeStyle = "rgba(18,22,25,0.12)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 9; i++) {
    const x = random() * size, y = random() * size;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x + random() * 14, y + random() * 8); ctx.stroke();
  }
}

function drawGrass(ctx, size, colors, seed) {
  const random = randomFor(seed);
  ctx.fillStyle = colors.base || "#536c4d";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 2100; i++) {
    const shade = random();
    ctx.fillStyle = shade > 0.55
      ? `rgba(157,176,112,${(0.08 + random() * 0.18).toFixed(3)})`
      : `rgba(27,52,31,${(0.06 + random() * 0.16).toFixed(3)})`;
    const x = random() * size, y = random() * size;
    ctx.fillRect(x, y, 1 + random() * 2, 2 + random() * 4);
  }
}

function drawConcrete(ctx, size, colors, seed) {
  const random = randomFor(seed);
  ctx.fillStyle = colors.base || "#777b7b";
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = "rgba(35,40,42,0.16)";
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, size - 8, size - 8);
  for (let i = 0; i < 1300; i++) {
    ctx.fillStyle = random() > 0.5
      ? `rgba(225,226,218,${(0.03 + random() * 0.09).toFixed(3)})`
      : `rgba(35,38,38,${(0.03 + random() * 0.08).toFixed(3)})`;
    const x = random() * size, y = random() * size;
    ctx.fillRect(x, y, 1 + random() * 3, 1 + random() * 2);
  }
}

function drawCrosswalk(ctx, size, colors, seed) {
  const random = randomFor(seed);
  ctx.fillStyle = colors.base || "#34393d";
  ctx.fillRect(0, 0, size, size);
  const stripe = colors.stripe || "#e6e3d8";
  const count = 9;
  const gap = size * 0.035;
  const width = (size - gap * (count + 1)) / count;
  for (let i = 0; i < count; i++) {
    const x = gap + i * (width + gap);
    ctx.fillStyle = stripe;
    ctx.fillRect(x, size * 0.08, width, size * 0.84);
    ctx.fillStyle = "rgba(45,48,48,0.12)";
    ctx.fillRect(x + width * 0.82, size * 0.08, width * 0.18, size * 0.84);
  }
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = random() > 0.5 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.045)";
    ctx.fillRect(random() * size, random() * size, 1 + random() * 2, 1 + random() * 2);
  }
}

function drawFoliage(ctx, size, colors, seed) {
  const random = randomFor(seed);
  ctx.fillStyle = colors.base || "#56714f";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 1450; i++) {
    const shade = random();
    ctx.fillStyle = shade > 0.55
      ? `rgba(170,190,126,${(0.10 + random() * 0.20).toFixed(3)})`
      : `rgba(24,58,35,${(0.08 + random() * 0.18).toFixed(3)})`;
    const x = random() * size, y = random() * size;
    ctx.beginPath();
    ctx.ellipse(x, y, 1.5 + random() * 3.2, 1 + random() * 2.2, random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBark(ctx, size, colors, seed) {
  const random = randomFor(seed);
  ctx.fillStyle = colors.base || "#604833";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 36; i++) {
    const x = random() * size;
    ctx.strokeStyle = i % 2 ? "rgba(28,20,14,0.28)" : "rgba(190,151,104,0.18)";
    ctx.lineWidth = 1 + random() * 2;
    ctx.beginPath(); ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x - 8, size * 0.3, x + 7, size * 0.7, x + random() * 4, size);
    ctx.stroke();
  }
}

function drawStone(ctx, size, colors, seed) {
  const random = randomFor(seed);
  ctx.fillStyle = colors.base || "#b7b0a1";
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = "rgba(66,62,54,0.13)";
  ctx.lineWidth = 1;
  for (let y = 42; y < size; y += 42) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(size, y + random() * 2 - 1); ctx.stroke();
  }
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = random() > 0.5
      ? `rgba(255,255,255,${(0.025 + random() * 0.08).toFixed(3)})`
      : `rgba(50,45,38,${(0.025 + random() * 0.08).toFixed(3)})`;
    ctx.fillRect(random() * size, random() * size, 1 + random() * 2, 1 + random() * 2);
  }
}

function drawGranite(ctx, size, colors, seed) {
  const random = randomFor(seed);
  ctx.fillStyle = colors?.base || "#f1f0eb";
  ctx.fillRect(0, 0, size, size);
  // Fine, low-contrast mineral grains: the stone remains visibly white.
  for (let i = 0; i < 2600; i++) {
    const shade = random();
    ctx.fillStyle = shade > 0.78
      ? `rgba(255,255,255,${(0.10 + random() * 0.16).toFixed(3)})`
      : `rgba(82,88,94,${(0.025 + random() * 0.075).toFixed(3)})`;
    const x = random() * size, y = random() * size;
    const dot = 0.6 + random() * 1.8;
    ctx.fillRect(x, y, dot, dot);
  }
  ctx.strokeStyle = "rgba(110,116,120,0.045)";
  ctx.lineWidth = 0.7;
  for (let i = 0; i < 24; i++) {
    const x = random() * size, y = random() * size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (random() - 0.5) * 18, y + (random() - 0.5) * 7);
    ctx.stroke();
  }
}

function drawWood(ctx, size, colors, seed) {
  const random = randomFor(seed);
  ctx.fillStyle = colors.base || "#705137";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 70; i++) {
    const y = random() * size;
    ctx.strokeStyle = i % 2 ? "rgba(31,20,12,0.18)" : "rgba(226,184,126,0.14)";
    ctx.lineWidth = 1 + random() * 2;
    ctx.beginPath(); ctx.moveTo(0, y);
    ctx.bezierCurveTo(size * 0.3, y - 3, size * 0.7, y + 3, size, y + random() * 3);
    ctx.stroke();
  }
  for (let i = 0; i < 5; i++) {
    const x = random() * size, y = random() * size;
    ctx.strokeStyle = "rgba(35,22,12,0.22)";
    ctx.beginPath(); ctx.ellipse(x, y, 4 + random() * 6, 2 + random() * 4, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawCanvas(ctx, size, colors, seed) {
  const random = randomFor(seed);
  ctx.fillStyle = colors.base || "#d7d0c0";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 48; i++) {
    ctx.strokeStyle = i % 2 ? "rgba(55,61,64,0.07)" : "rgba(255,255,255,0.16)";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(i * size / 48, 0); ctx.lineTo(i * size / 48, size); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i * size / 48); ctx.lineTo(size, i * size / 48); ctx.stroke();
  }
  ctx.fillStyle = "rgba(60,70,72,0.10)";
  for (let i = 0; i < 6; i++) ctx.fillRect(i * size / 6, 0, size / 12, size);
}

function drawSlate(ctx, size, colors, seed) {
  const random = randomFor(seed);
  ctx.fillStyle = colors.base || "#4e5659";
  ctx.fillRect(0, 0, size, size);
  const row = 28;
  for (let y = 0; y < size; y += row) {
    const offset = (Math.floor(y / row) % 2) * 24;
    for (let x = -24; x < size + 24; x += 48) {
      ctx.fillStyle = random() > 0.5 ? "rgba(190,198,198,0.08)" : "rgba(15,21,24,0.12)";
      ctx.fillRect(x + offset, y + 2, 46, row - 4);
      ctx.strokeStyle = "rgba(10,14,16,0.26)";
      ctx.strokeRect(x + offset, y + 2, 46, row - 4);
    }
  }
}

function drawPatina(ctx, size, colors, seed) {
  const random = randomFor(seed);
  ctx.fillStyle = colors.base || "#50756f";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 700; i++) {
    ctx.fillStyle = random() > 0.5
      ? `rgba(166,190,154,${(0.04 + random() * 0.13).toFixed(3)})`
      : `rgba(25,65,62,${(0.04 + random() * 0.12).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(random() * size, random() * size, 2 + random() * 8, 2 + random() * 6, random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlazaGrid(ctx, size, colors, seed) {
  const base = colors.cell || [143, 113, 96];
  const random = randomFor(seed);
  const cell = size / 2;
  ctx.fillStyle = colors.joint || "#b3a28c"; ctx.fillRect(0, 0, size, size);
  for (let row = 0; row < 2; row++) for (let col = 0; col < 2; col++) {
    const x = col * cell + 5, y = row * cell + 5;
    ctx.fillStyle = rgbWithDelta(base, random() * 16 - 8);
    ctx.fillRect(x, y, cell - 10, cell - 10);
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = random() < 0.5 ? "rgba(90,66,54,0.20)" : "rgba(196,168,146,0.20)";
      ctx.fillRect(x + random() * (cell - 12), y + random() * (cell - 12), 2 + random() * 6, 1 + random() * 4);
    }
    ctx.strokeStyle = "rgba(179,162,140,0.55)"; ctx.lineWidth = 5;
    ctx.strokeRect(x + 12, y + 12, cell - 34, cell - 34);
    ctx.strokeStyle = "rgba(179,162,140,0.45)"; ctx.lineWidth = 2;
    ctx.strokeRect(x + 24, y + 24, cell - 58, cell - 58);
  }
  ctx.strokeStyle = colors.trim || "#a89c8c"; ctx.lineWidth = 7;
  ctx.strokeRect(3, 3, size - 6, size - 6);
}

function drawFlag(ctx, width, height, colors) {
  ctx.fillStyle = colors.field || "#fff"; ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = colors.cross || "#002f6c";
  ctx.fillRect(width * (130 / 480), 0, width * (80 / 480), height);
  ctx.fillRect(0, height * (110 / 300), width, height * (80 / 300));
}

function drawTextSign(ctx, width, height, text, colors, fontScale = 1) {
  ctx.fillStyle = colors.background || "#f4f1ea"; ctx.fillRect(0, 0, width, height);
  if (colors.border) {
    ctx.strokeStyle = colors.border; ctx.lineWidth = Math.max(2, width / 160);
    ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, width - ctx.lineWidth, height - ctx.lineWidth);
  }
  ctx.fillStyle = colors.text || "#23262c";
  ctx.font = `700 ${Math.round(height * 0.46 * fontScale)}px Segoe UI, Arial, sans-serif`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(text, width / 2, height / 2, width * 0.9);
}

function drawBarSign(ctx, width, height, colors) {
  ctx.fillStyle = colors.background || "#f4f1ea"; ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = colors.border || "#8a8578"; ctx.lineWidth = Math.max(3, width / 48);
  ctx.strokeRect(5, 5, width - 10, height - 10);
  ctx.fillStyle = colors.title || "#33302a";
  ctx.font = "700 20px Segoe UI, Arial, sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("HOT COCKTAIL", width / 2, height * 0.34);
  ctx.fillStyle = colors.text || "#5a564c";
  ctx.font = "600 19px Segoe UI, Arial, sans-serif";
  ctx.fillText("· glögi ·", width / 2, height * 0.68);
}

function drawCarousel(ctx, width, height, colors) {
  const stripes = colors.stripes || ["#e9e4d8", "#7d94a8"];
  const stripeWidth = width / 16;
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = stripes[i % stripes.length];
    ctx.fillRect(i * stripeWidth, 0, stripeWidth + 1, height);
  }
}

function drawGlow(ctx, size, colors) {
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, colors.core || "#fff0cd");
  gradient.addColorStop(0.42, "#ffcd78");
  gradient.addColorStop(1, "rgba(255,205,120,0)");
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, size, size);
}

function drawSky(ctx, width, height, colors) {
  const stops = colors.gradient || ["#98a2ab", "#b7bfc6", "#c9cdd0", "#d8d2c4", "#c4beb0"];
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  stops.forEach((color, index) => gradient.addColorStop(index / (stops.length - 1), color));
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, width, height);
  const random = randomFor(20261212);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = `rgba(255,255,255,${(0.025 + random() * 0.075).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(random() * width, random() * height, 2 + random() * 9, 1 + random() * 4, random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
}

function dimensionsFor(pattern, scale) {
  const base = {
    facade: [512, 256], cobble: [256, 256], "grid-paving": [512, 512],
    flag: [480, 300], "street-sign": [640, 128], "tram-sign": [640, 96],
    "bar-sign": [256, 340], stripes: [256, 64], glow: [64, 64], "sky-gradient": [64, 512],
    asphalt: [256, 256], grass: [256, 256], concrete: [256, 256],
    foliage: [256, 256], bark: [256, 256], stone: [256, 256], granite: [256, 256], wood: [256, 256], canvas: [256, 256], slate: [256, 256], patina: [256, 256], crosswalk: [256, 256],
  }[pattern] || [256, 256];
  return { width: Math.max(32, Math.round(base[0] * scale)), height: Math.max(32, Math.round(base[1] * scale)) };
}

function texturePatternFor(definition) {
  if (definition.pattern === "text-sign") {
    if (definition.id === "sign-tram-stop") return "tram-sign";
    if (definition.id === "sign-bar") return "bar-sign";
    return "street-sign";
  }
  if (definition.pattern === "sky-gradient") return "sky-gradient";
  return definition.pattern;
}

export function createSenaatintoriSurfaceMaterials(Babylon, scene, world, { quality = "medium" } = {}) {
  if (!Babylon?.DynamicTexture || !Babylon?.StandardMaterial || !scene || !world?.textures || !world?.lights) {
    throw new TypeError("Senaatintori materials require Babylon DynamicTexture, StandardMaterial, scene and world metadata.");
  }
  const definitions = world.textures();
  const lights = world.lights();
  const lightByKind = new Map((lights.emissive || []).map(item => [item.kind, {
    color: item.emissive || item.color,
    intensity: item.intensity,
  }]));
  const textureCache = new Map();
  const materialCache = new Map();
  const qualityScale = quality === "high" ? 1.5 : quality === "low" ? 0.5 : 1;
  let materialRequests = 0;
  let materialCacheHits = 0;
  let disposed = false;

  function makeTexture(key, pattern, draw, { repeatU = 1, repeatV = 1, alpha = false } = {}) {
    if (textureCache.has(key)) return textureCache.get(key);
    const { width, height } = dimensionsFor(pattern, qualityScale);
    const texture = new Babylon.DynamicTexture(
      `senatintori-texture-${key}`,
      { width, height },
      scene,
      false,
      Babylon.Texture?.BILINEAR_SAMPLINGMODE,
    );
    const context = texture.getContext();
    context.clearRect(0, 0, width, height);
    draw(context, width, height);
    texture.update(true);
    texture.hasAlpha = alpha;
    texture.wrapU = Babylon.Texture?.WRAP_ADDRESSMODE;
    texture.wrapV = Babylon.Texture?.WRAP_ADDRESSMODE;
    texture.uScale = repeatU;
    texture.vScale = repeatV;
    textureCache.set(key, texture);
    return texture;
  }

  function textureFor(part, definition) {
    if (["asphalt", "grass", "concrete", "foliage", "bark", "stone", "granite", "wood", "canvas", "slate", "patina", "crosswalk"].includes(definition.pattern)) {
      const pattern = definition.pattern;
      const repeat = pattern === "asphalt" ? 7 : pattern === "grass" || pattern === "foliage" ? 5 : pattern === "bark" || pattern === "wood" ? 4 : pattern === "stone" || pattern === "granite" || pattern === "concrete" ? 3 : pattern === "crosswalk" ? 1 : 2;
      const key = definition.id;
      const drawByPattern = {
        asphalt: drawAsphalt, grass: drawGrass, concrete: drawConcrete,
        foliage: drawFoliage, bark: drawBark, stone: drawStone, granite: drawGranite, crosswalk: drawCrosswalk,
        wood: drawWood, canvas: drawCanvas, slate: drawSlate, patina: drawPatina,
      };
      const draw = drawByPattern[pattern];
      const texture = makeTexture(key, pattern, (ctx, w, h) => draw(ctx, w, definition.colors, hashSeed(key)), {
        repeatU: repeat,
        repeatV: repeat,
      });
      return { key, texture, repeatU: repeat, repeatV: repeat };
    }
    const id = part.sourceId.replace(PREFIX, "");
    const pattern = texturePatternFor(definition);
    if (pattern === "facade") {
      const layout = facadeLayout(part);
      // Fill-block body facades share the same default layout and material
      // appearance. Reuse one deterministic texture instead of allocating
      // one DynamicTexture per building. Keep all other facade textures
      // source-specific so their existing seeded variation is unchanged.
      const shareFillBlockBody = part.kind === "fill-block" && id.endsWith(":body");
      const key = shareFillBlockBody
        ? `facade-fill-block-body-${layout.color}-${layout.cols}-${layout.rows}-${layout.lit}`
        : `facade-${part.kind}-${id}-${layout.color}-${layout.cols}-${layout.rows}-${layout.lit}`;
      const seed = shareFillBlockBody ? hashSeed(key) : hashSeed(part.sourceId);
      const texture = makeTexture(key, "facade", (ctx, w, h) => drawFacade(ctx, w, h, part, definition, seed));
      return { key, texture, repeatU: 1, repeatV: 1 };
    }
    if (pattern === "cobble") {
      const repeat = Number(definition.colors?.repeat) || 1;
      const key = definition.id;
      const texture = makeTexture(key, "cobble", (ctx, w, h) => drawCobble(ctx, w, definition.colors, hashSeed(key)), { repeatU: repeat, repeatV: repeat });
      return { key, texture, repeatU: repeat, repeatV: repeat };
    }
    if (pattern === "grid-paving") {
      const key = definition.id;
      const texture = makeTexture(key, pattern, (ctx, w, h) => drawPlazaGrid(ctx, w, definition.colors, hashSeed(key)), { repeatU: 8, repeatV: 7 });
      return { key, texture, repeatU: 8, repeatV: 7 };
    }
    if (pattern === "flag") {
      const key = definition.id;
      const texture = makeTexture(key, pattern, (ctx, w, h) => drawFlag(ctx, w, h, definition.colors));
      return { key, texture };
    }
    if (pattern === "text-sign") {
      let text = definition.texts?.[0] || "Senaatintori";
      if (definition.id === "sign-street") {
        const match = id.match(/sign:(\d+):/);
        const index = Math.max(0, Math.min((definition.texts?.length || 1) - 1, Number(match?.[1] || 0)));
        text = definition.texts?.[index] || text;
      }
      const key = `${definition.id}-${text}`;
      const texture = makeTexture(key, pattern === "text-sign" ? (definition.id === "sign-tram-stop" ? "tram-sign" : definition.id === "sign-bar" ? "bar-sign" : "street-sign") : pattern,
        (ctx, w, h) => {
          if (definition.id === "sign-bar") drawBarSign(ctx, w, h, definition.colors);
          else drawTextSign(ctx, w, h, text, definition.colors);
        });
      return { key, texture };
    }
    if (pattern === "stripes") {
      const key = definition.id;
      const texture = makeTexture(key, "stripes", (ctx, w, h) => drawCarousel(ctx, w, h, definition.colors));
      return { key, texture };
    }
    if (pattern === "glow") {
      const key = definition.id;
      const texture = makeTexture(key, "glow", (ctx, w) => drawGlow(ctx, w, definition.colors), { alpha: true });
      return { key, texture };
    }
    if (pattern === "sky-gradient") {
      const key = definition.id;
      const texture = makeTexture(key, pattern, (ctx, w, h) => drawSky(ctx, w, h, definition.colors));
      return { key, texture };
    }
    return null;
  }

  function materialFor(part, faceNormal = null) {
    if (disposed) throw new Error("Senaatintori material factory is disposed.");
    materialRequests += 1;
    let definition = selectTextureDefinition(part, definitions) || SENATINTORI_EXTRA_SURFACES[part.kind] || null;
    let baseColor = part.kind === "window" ? "#354b59" : part.color;
    if ((part.kind === "building" || part.kind === "fill-block") && faceNormal && !isVerticalFacadeNormal(faceNormal)) {
      definition = null;
      const id = String(part.sourceId || "").replace(PREFIX, "");
      const isFillBlockDetail = part.kind === "fill-block" && !id.endsWith(":body");
      baseColor = isFillBlockDetail || isArchitecturalStoneDetail(id)
        ? (part.color || "#c8d2dc")
        : shadeHex(id.startsWith("cathedral:") ? (part.color || "#e8e4da") : facadeLayout(part).color, 0.92);
    }
    const textureInfo = definition ? textureFor(part, definition) : null;
    const light = lightByKind.get(part.kind) || LIGHT_BY_KIND[part.kind];
    const ground = isGroundBrightenedPart(part);
    // Closed architectural solids have outward-facing faces. Let the GPU
    // reject their hidden reverse sides; genuinely thin/open world surfaces
    // retain two-sided rendering. Keep sidedness in the cache key so a shared
    // texture or colour can never accidentally reuse the wrong material.
    const architecturalSolid = part.kind === "building" || part.kind === "fill-block";
    const sidedness = architecturalSolid ? "solid-front" : "two-sided";
    const key = textureInfo
      ? `texture:${textureInfo.key}:${part.kind === "window" ? "window" : ""}:${sidedness}`
      : `color:${baseColor}:${light?.color || ""}:${ground ? "ground" : ""}:${sidedness}`;
    if (materialCache.has(key)) {
      materialCacheHits += 1;
      return materialCache.get(key);
    }

    const usePbr = typeof Babylon.PBRMaterial === "function";
    const material = usePbr
      ? new Babylon.PBRMaterial(`senatintori-material-${materialCache.size}`, scene)
      : new Babylon.StandardMaterial(`senatintori-material-${materialCache.size}`, scene);
    if (usePbr) {
      material.albedoColor = textureInfo ? new Babylon.Color3(1, 1, 1) : color3(Babylon, baseColor);
      const metallicKind = /metal|tram-track|tram$|car$|catenary|lamp-post|statue-ring|statue-figure|crane|carousel|clock/.test(part.kind);
      material.metallic = part.kind === "window" ? 0.18 : metallicKind ? (part.kind === "statue-figure" ? 0.58 : /tram$|car$/.test(part.kind) ? 0.24 : 0.36) : 0.02;
      material.roughness = part.kind === "window" ? 0.22 : metallicKind ? 0.38 : /roof|stone|ground|street|park|terrain|tram-bed|foliage|bark|wood|canvas|crosswalk|slate|patina/.test(part.kind) ? 0.92 : 0.76;
      material.directIntensity = 1;
    } else {
      material.diffuseColor = textureInfo ? new Babylon.Color3(1, 1, 1) : color3(Babylon, baseColor);
      material.specularColor = new Babylon.Color3(0.18, 0.18, 0.18);
      material.specularPower = part.kind === "window" ? 72 : 28;
    }
    // Architectural building/fill-block faces are closed, outward-wound
    // solids. Back-face culling here removes only invisible raster work; it
    // does not remove source geometry, triangles, or model detail.
    material.backFaceCulling = architecturalSolid;
    material.twoSidedLighting = !architecturalSolid;
    if (textureInfo) {
      if (usePbr) material.albedoTexture = textureInfo.texture;
      else material.diffuseTexture = textureInfo.texture;
      if (textureInfo.texture.hasAlpha) {
        if (usePbr) material.useAlphaFromAlbedoTexture = true;
        else material.useAlphaFromDiffuseTexture = true;
      }
    }
    if (light) {
      const dayEmission = part.kind === "window" ? 0.025 : part.kind === "stall-counter" ? 0.16 : 0.35;
      material.emissiveColor = color3(Babylon, light.color).scale(light.intensity * dayEmission);
    } else if (ground) {
      const [r, g, b] = groundEmissiveColor(part.color);
      material.emissiveColor = new Babylon.Color3(r, g, b);
    } else {
      material.emissiveColor = new Babylon.Color3(0, 0, 0);
    }
    if (part.kind === "window") material.alpha = 0.96;
    // City materials and their DynamicTextures are immutable after creation.
    material.freeze?.();
    materialCache.set(key, material);
    return material;
  }

  function createSkyTexture() {
    const definition = definitions.find(item => item.id === "sky-dome");
    const texture = makeTexture("sky-dome", "sky-gradient", (ctx, w, h) => drawSky(ctx, w, h, definition?.colors || {}));
    return texture;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const material of materialCache.values()) material.dispose(false, false);
    for (const texture of textureCache.values()) texture.dispose();
    materialCache.clear(); textureCache.clear();
  }

  return Object.freeze({
    materialFor,
    createSkyTexture,
    dispose,
    diagnostics: () => {
      const textureDetails = [...textureCache.entries()].map(([key, texture]) => {
        const size = texture.getSize?.() || {};
        const width = Number(size.width) || 0;
        const height = Number(size.height) || 0;
        return Object.freeze({
          key,
          width,
          height,
          estimatedBytes: width * height * 4,
          hasAlpha: !!texture.hasAlpha,
          uScale: Number(texture.uScale) || 1,
          vScale: Number(texture.vScale) || 1,
        });
      });
      const textureBytesEstimate = textureDetails.reduce((sum, item) => sum + item.estimatedBytes, 0);
      return Object.freeze({
        quality,
        qualityScale,
        materialRequests,
        materialCacheHits,
        materialCacheHitRate: materialRequests ? materialCacheHits / materialRequests : 0,
        materials: materialCache.size,
        frozenMaterials: [...materialCache.values()].filter(material => material.checkReadyOnlyOnce === true).length,
        textures: textureCache.size,
        textureBytesEstimate,
        textureDetails: Object.freeze(textureDetails),
      });
    },
  });
}

export function createSenaatintoriSkyDome(Babylon, scene, materialFactory) {
  if (!Babylon?.MeshBuilder?.CreateSphere || !Babylon?.StandardMaterial || !materialFactory?.createSkyTexture) {
    throw new TypeError("Sky dome requires Babylon sphere/material support and the Senaatintori material factory.");
  }
  const texture = materialFactory.createSkyTexture();
  const mesh = Babylon.MeshBuilder.CreateSphere("senatintori-sky-dome", { diameter: 3000, segments: 24 }, scene);
  const material = new Babylon.StandardMaterial("senatintori-sky-material", scene);
  material.emissiveTexture = texture;
  material.emissiveColor = new Babylon.Color3(1, 1, 1);
  material.diffuseColor = new Babylon.Color3(0, 0, 0);
  material.disableLighting = true;
  material.backFaceCulling = false;
  material.specularColor = new Babylon.Color3(0, 0, 0);
  mesh.material = material;
  mesh.infiniteDistance = true;
  mesh.isPickable = false;
  mesh.renderingGroupId = 0;
  return Object.freeze({
    mesh,
    dispose() { mesh.dispose(false, false); material.dispose(false, false); },
  });
}

export const SENATINTORI_FACADE_LAYOUTS = FACADE_LAYOUTS;
export const SENATINTORI_SELECT_TEXTURE = selectTextureDefinition;
