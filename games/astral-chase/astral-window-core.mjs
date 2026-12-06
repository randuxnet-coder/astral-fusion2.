/**
 * Astral shared window core — S1.
 * UI-independent state machine. It never owns or mutates window content,
 * reactor state, maintenance data, camera state or WebGL resources.
 */
export const ASTRAL_WINDOW_LAYOUT_KEY = 'astral.window-layout.v1';
export const ASTRAL_WINDOW_LAYOUT_VERSION = 1;

const EDGES = new Set(['left', 'right', 'bottom']);
const MODES = new Set(['floating', 'docked', 'maximized']);

const finite = (n, fallback) => Number.isFinite(n) ? n : fallback;
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

export function createAstralWindowState(options = {}) {
  const rect = normalizeRect(options.rect);
  return Object.freeze({
    open: options.open === true,
    mode: MODES.has(options.mode) ? options.mode : 'floating',
    dock: EDGES.has(options.dock) ? options.dock : 'right',
    rect,
    opacity: clamp(finite(options.opacity, 1), 0.65, 1)
  });
}

export function normalizeRect(rect = {}) {
  return Object.freeze({
    x: finite(rect.x, 24),
    y: finite(rect.y, 72),
    width: clamp(finite(rect.width, 360), 280, 1200),
    height: clamp(finite(rect.height, 480), 220, 1200)
  });
}

export function openAstralWindow(state) {
  return Object.freeze({ ...state, open: true });
}

export function closeAstralWindow(state) {
  // Closing hides the shell only. Geometry, mode and the host's content state survive.
  return Object.freeze({ ...state, open: false });
}

export function toggleAstralWindow(state) {
  return state.open ? closeAstralWindow(state) : openAstralWindow(state);
}

export function setAstralWindowRect(state, rect, viewport = {}) {
  const width = Math.max(280, finite(viewport.width, Infinity));
  const height = Math.max(220, finite(viewport.height, Infinity));
  const next = normalizeRect(rect);
  return Object.freeze({
    ...state,
    mode: 'floating',
    rect: Object.freeze({
      x: clamp(next.x, 0, Math.max(0, width - 80)),
      y: clamp(next.y, 0, Math.max(0, height - 56)),
      width: Math.min(next.width, width),
      height: Math.min(next.height, height)
    })
  });
}

export function dockAstralWindow(state, edge) {
  if (!EDGES.has(edge)) throw new TypeError('Unsupported Astral window dock edge');
  return Object.freeze({ ...state, mode: 'docked', dock: edge });
}

export function maximizeAstralWindow(state) {
  return Object.freeze({ ...state, mode: 'maximized' });
}

export function setAstralWindowOpacity(state, opacity) {
  return Object.freeze({ ...state, opacity: clamp(finite(opacity, state.opacity), 0.65, 1) });
}

export function saveAstralWindowLayout(state, storage) {
  if (!storage?.setItem) return false;
  const payload = {
    version: ASTRAL_WINDOW_LAYOUT_VERSION,
    mode: state.mode,
    dock: state.dock,
    rect: { ...state.rect },
    opacity: state.opacity
  };
  storage.setItem(ASTRAL_WINDOW_LAYOUT_KEY, JSON.stringify(payload));
  return true;
}

export function restoreAstralWindowLayout(storage, defaults = {}) {
  const fallback = createAstralWindowState(defaults);
  if (!storage?.getItem) return fallback;
  try {
    const raw = storage.getItem(ASTRAL_WINDOW_LAYOUT_KEY);
    if (!raw) return fallback;
    const saved = JSON.parse(raw);
    if (saved?.version !== ASTRAL_WINDOW_LAYOUT_VERSION) return fallback;
    return createAstralWindowState({ ...saved, open: false });
  } catch {
    return fallback;
  }
}
