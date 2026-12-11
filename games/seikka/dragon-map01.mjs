/**
 * Seikka dragon map 01 — read-only top-down map of the Taivas field.
 *
 * Shows the route graph (games/seikka/field01.mjs), the dragon as a white
 * dot with a heading line, the three crystals and home. Read-only in v1:
 * the dragon is flight-controlled by the stick/keyboard, and the map must
 * never fight that input, so map taps do not move anything.
 *
 * The module is deliberately independent of the hybrid companion
 * (games/astral-chase/pupu-hybrid-companion01.mjs): it only reads Seikka
 * state through the getters passed to createSeikkaDragonMap, and a map
 * failure must never fail the boot (see the guarded import in boot.mjs).
 */
import { SEIKKA_FIELD01, buildRealmRouteProjection } from "./field01.mjs";

export const SEIKKA_MAP_BOUNDS = Object.freeze({ minX: -24, maxX: 24, minZ: -30, maxZ: 22 });
export const SEIKKA_MAP_PREFS_KEY = "astral.seikka.map.v1";
export const SEIKKA_MAP_CRYSTAL_IDS = Object.freeze(["azure", "violet", "gold"]);
export const SEIKKA_MAP_CRYSTAL_COLORS = Object.freeze(["#65dcff", "#c59aff", "#ffe18a"]);

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function worldToMap(x, z, width, height, bounds = SEIKKA_MAP_BOUNDS) {
  const fx = (x - bounds.minX) / (bounds.maxX - bounds.minX);
  const fz = (z - bounds.minZ) / (bounds.maxZ - bounds.minZ);
  return { x: clamp(fx, 0, 1) * width, y: clamp(fz, 0, 1) * height };
}

export function mapToWorld(mx, my, width, height, bounds = SEIKKA_MAP_BOUNDS) {
  return {
    x: bounds.minX + clamp(mx / width, 0, 1) * (bounds.maxX - bounds.minX),
    z: bounds.minZ + clamp(my / height, 0, 1) * (bounds.maxZ - bounds.minZ)
  };
}

/** Map heading for a flight yaw (yaw 0 points toward -Z, i.e. map up). */
export function dragonHeading(yaw) {
  return { x: Math.sin(yaw), y: -Math.cos(yaw) };
}

export function seikkaMapRoute() {
  return buildRealmRouteProjection(SEIKKA_FIELD01.realms[0]);
}

function heightColor(h) {
  if (!Number.isFinite(h)) return null;
  const t = clamp((h + 1) / 6, 0, 1);
  const lo = [24, 58, 74], hi = [127, 176, 105];
  const c = lo.map((v, i) => Math.round(v + (hi[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

export function drawSeikkaMap(ctx, { width, height, terrainSample, route, dragon, crystals, home }) {
  ctx.clearRect(0, 0, width, height);
  const cols = 24, rows = 20, cw = width / cols, ch = height / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const w = mapToWorld((c + .5) * cw, (r + .5) * ch, width, height);
      const color = heightColor(typeof terrainSample === "function" ? terrainSample(w.x, w.z) : null);
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(c * cw, r * ch, cw + .5, ch + .5);
    }
  }
  if (route) {
    ctx.strokeStyle = "#d5bd85";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const e of route.edges) {
      const a = route.nodes.find(n => n.id === e.from), b = route.nodes.find(n => n.id === e.to);
      if (!a || !b) continue;
      const pa = worldToMap(a.x, a.z, width, height), pb = worldToMap(b.x, b.z, width, height);
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
    }
    ctx.stroke();
    for (const n of route.nodes) {
      const p = worldToMap(n.x, n.z, width, height);
      ctx.fillStyle = n.kind === "entry" || n.kind === "exit" ? "#ffe18a" : "#8fa8bf";
      ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
    }
  }
  if (home) {
    const p = worldToMap(home[0], home[2], width, height);
    ctx.fillStyle = "#cda95d";
    ctx.fillRect(p.x - 5, p.y - 5, 10, 10);
  }
  for (const c of crystals || []) {
    const p = worldToMap(c.x, c.z, width, height);
    ctx.fillStyle = c.got ? "#555a63" : c.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (dragon) {
    const p = worldToMap(dragon.x, dragon.z, width, height);
    const h = dragonHeading(dragon.yaw || 0);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + h.x * 14, p.y + h.y * 14);
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  return true;
}

function readPrefs(storage) {
  try {
    return JSON.parse(storage?.getItem?.(SEIKKA_MAP_PREFS_KEY) || "null") || {};
  } catch {
    return {};
  }
}

function writePrefs(storage, prefs) {
  try {
    storage?.setItem?.(SEIKKA_MAP_PREFS_KEY, JSON.stringify(prefs));
  } catch { /* prefs are best-effort */ }
}

export function createSeikkaDragonMap({
  host,
  documentRef = globalThis.document,
  storage = globalThis.localStorage,
  terrainSample = null,
  getDragon = () => null,
  getQuest = () => null,
  initiallyOpen = true
} = {}) {
  if (!host || !documentRef?.createElement) return null;
  const view = documentRef.defaultView || globalThis;
  const prefs = readPrefs(storage);
  const route = seikkaMapRoute();

  const panel = documentRef.createElement("section");
  panel.className = "seikka-dragon-map";
  panel.setAttribute("aria-label", "Seikka-kartta");
  panel.style.cssText = "position:absolute;left:12px;top:84px;z-index:100;width:220px;max-width:min(220px,62vw);background:#0c1c2cee;border:1px solid #d5bd85;border-radius:10px;color:#f5e8c9;font:12px system-ui;box-shadow:0 4px 16px #0008;touch-action:none;";
  if (Number.isFinite(prefs.left)) panel.style.left = prefs.left + "px";
  if (Number.isFinite(prefs.top)) panel.style.top = prefs.top + "px";

  const header = documentRef.createElement("div");
  header.style.cssText = "display:flex;align-items:center;gap:6px;padding:6px 8px;cursor:grab;user-select:none;-webkit-user-select:none;";
  const title = documentRef.createElement("span");
  title.textContent = "🐉 Seikka-kartta";
  title.style.cssText = "flex:1 1 auto;font-weight:700;";
  const minButton = documentRef.createElement("button");
  minButton.type = "button";
  minButton.textContent = "–";
  minButton.setAttribute("aria-label", "Pienennä kartta");
  const closeButton = documentRef.createElement("button");
  closeButton.type = "button";
  closeButton.textContent = "×";
  closeButton.setAttribute("aria-label", "Sulje kartta");
  for (const b of [minButton, closeButton]) {
    b.style.cssText = "min-width:28px;min-height:28px;border:1px solid #ffffff66;border-radius:6px;background:#10232d88;color:#fff;font:16px system-ui;touch-action:manipulation;";
  }
  header.append(title, minButton, closeButton);

  const body = documentRef.createElement("div");
  body.style.cssText = "padding:0 6px 6px;";
  const canvas = documentRef.createElement("canvas");
  canvas.width = 220;
  canvas.height = 200;
  canvas.style.cssText = "display:block;width:100%;height:auto;border-radius:6px;background:#081426;";
  body.append(canvas);
  panel.append(header, body);

  const reopen = documentRef.createElement("button");
  reopen.type = "button";
  reopen.textContent = "🗺 Kartta";
  reopen.setAttribute("aria-label", "Avaa Seikka-kartta");
  reopen.style.cssText = "position:absolute;left:12px;top:84px;z-index:100;min-height:36px;padding:6px 10px;border:1px solid #d5bd85;border-radius:9px;background:#0c1c2cee;color:#f5e8c9;font:700 12px system-ui;box-shadow:0 4px 16px #0008;";
  reopen.style.display = "none";

  let open = prefs.open !== false && initiallyOpen !== false;
  let minimized = prefs.minimized === true;
  let destroyed = false;

  function applyVisibility() {
    panel.style.display = open ? "" : "none";
    reopen.style.display = open ? "none" : "";
    body.style.display = minimized ? "none" : "";
    minButton.textContent = minimized ? "+" : "–";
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
  minButton.addEventListener("click", () => setMinimized(!minimized));
  closeButton.addEventListener("click", () => setOpen(false));
  reopen.addEventListener("click", () => setOpen(true));

  let drag = null;
  const onDragMove = event => {
    if (!drag) return;
    panel.style.left = Math.round(drag.left + (event.clientX - drag.x)) + "px";
    panel.style.top = Math.round(drag.top + (event.clientY - drag.y)) + "px";
  };
  const onDragEnd = () => {
    if (!drag) return;
    drag = null;
    prefs.left = parseInt(panel.style.left, 10);
    prefs.top = parseInt(panel.style.top, 10);
    writePrefs(storage, prefs);
    view.removeEventListener?.("pointermove", onDragMove);
    view.removeEventListener?.("pointerup", onDragEnd);
    view.removeEventListener?.("pointercancel", onDragEnd);
  };
  header.addEventListener("pointerdown", event => {
    if (event.target === minButton || event.target === closeButton) return;
    event.preventDefault?.();
    drag = {
      x: event.clientX, y: event.clientY,
      left: parseInt(panel.style.left, 10) || 12,
      top: parseInt(panel.style.top, 10) || 84
    };
    view.addEventListener?.("pointermove", onDragMove);
    view.addEventListener?.("pointerup", onDragEnd);
    view.addEventListener?.("pointercancel", onDragEnd);
  });

  function snapshot() {
    let dragon = null, quest = null;
    try { dragon = getDragon?.() || null; } catch { dragon = null; }
    try { quest = getQuest?.() || null; } catch { quest = null; }
    const state = dragon?.state ?? dragon;
    const pos = state?.position;
    const dragonPoint = Array.isArray(pos) && pos.length === 3
      ? { x: pos[0], z: pos[2], yaw: state.yaw || 0 }
      : null;
    let crystals = [], home = null;
    try {
      const points = quest?.framePoints?.() || null;
      const status = quest?.status?.() || null;
      if (points && points.length >= 4) {
        home = points[0];
        crystals = points.slice(1, 4).map((p, i) => ({
          x: p[0], z: p[2],
          color: SEIKKA_MAP_CRYSTAL_COLORS[i],
          got: status ? (status.collectedIds || []).includes(SEIKKA_MAP_CRYSTAL_IDS[i]) : false
        }));
      }
    } catch { crystals = []; home = null; }
    return { dragon: dragonPoint, crystals, home };
  }

  function update() {
    if (destroyed || !open) return false;
    const ctx = canvas.getContext?.("2d");
    if (!ctx) return false;
    return drawSeikkaMap(ctx, {
      width: canvas.width, height: canvas.height,
      terrainSample, route, ...snapshot()
    });
  }

  const timer = setInterval(update, 100);
  host.append(panel, reopen);
  applyVisibility();
  update();

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    clearInterval(timer);
    onDragEnd();
    panel.remove?.();
    reopen.remove?.();
  }

  return Object.freeze({ element: panel, canvas, update, setOpen, setMinimized, destroy });
}
