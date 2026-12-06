import {
  createAstralWindowState, openAstralWindow, closeAstralWindow,
  setAstralWindowRect, saveAstralWindowLayout, restoreAstralWindowLayout
} from '../games/astral-chase/astral-window-core.mjs';

export const ASTRAL_SHARED_WINDOW_UI_VERSION = 'S2.2';

export function clampSharedWindowRect(rect, viewport) {
  const vw = Math.max(280, Number(viewport?.width) || 280);
  const vh = Math.max(220, Number(viewport?.height) || 220);
  const width = Math.min(Math.max(280, Number(rect?.width) || 360), vw);
  const height = Math.min(Math.max(220, Number(rect?.height) || 480), vh);
  return Object.freeze({
    x: Math.max(0, Math.min(Number(rect?.x) || 0, Math.max(0, vw - 80))),
    y: Math.max(0, Math.min(Number(rect?.y) || 0, Math.max(0, vh - 56))),
    width, height
  });
}

export function installAstralSharedWindow(doc = document, win = window) {
  if (win.AstralSharedWindowS2) return win.AstralSharedWindowS2.getStatus();
  const $ = id => doc.getElementById(id);
  const panel = $('cp209-service-window');
  const host = $('astral-3d-float-window');
  const close = $('cp209-close');
  const maintenance = win.AstralCP209Maintenance;
  if (!panel || !host || !close || typeof maintenance?.getStatus !== 'function' || typeof maintenance?.reopen !== 'function') return { ready: false, reason: 'native-service-ui-not-ready' };
  const header = close.parentElement;
  if (!header || !panel.contains(header)) return { ready: false, reason: 'native-service-header-not-found' };

  let state;
  let userHidden = false;
  let drag = null;
  let resize = null;
  let layoutWrites = 0;
  let toggles = 0;
  let restoreCount = 0;
  const storage = (() => { try { return win.localStorage; } catch { return null; } })();
  const mobileViewport = () => (win.innerWidth || 0) <= 699;
  const initialViewport = {
    width: Math.max(280, host.getBoundingClientRect().width || win.innerWidth || 280),
    height: Math.max(220, host.getBoundingClientRect().height || win.innerHeight || 220)
  };
  // On phones, keep the service controls in a compact lower-corner panel so
  // the original WebGL chamber and detached part remain visible above it.
  const defaultRect = mobileViewport()
    ? { x: 8, y: Math.max(8, initialViewport.height - 258),
        width: Math.min(340, initialViewport.width - 16), height: Math.min(250, initialViewport.height - 16) }
    : { x: 16, y: 72, width: 380, height: 340 };
  try { state = restoreAstralWindowLayout(storage, { rect: defaultRect }); }
  catch { state = createAstralWindowState({ rect: defaultRect }); }

  const style = doc.createElement('style');
  style.id = 'astral-shared-window-s2-style';
  style.textContent = `
    #cp209-service-window.astral-shared-window-hidden{display:none!important}
    #cp209-service-window.astral-shared-window-floating{inset:auto!important;right:auto!important;bottom:auto!important;box-sizing:border-box!important;max-width:calc(100% - 12px)!important;max-height:calc(100% - 12px)!important;overflow:auto!important;overscroll-behavior:contain!important;resize:none!important;padding-bottom:44px!important;background:rgba(5,20,30,.16)!important}
    #cp209-service-window.astral-shared-window-floating > :first-child{position:sticky;top:0;z-index:12010}
    #cp209-service-window #astral-shared-window-grip{position:absolute;right:5px;bottom:5px;z-index:12020;width:34px;height:34px;min-width:34px;min-height:34px;border:1px solid #9de3d0;border-radius:8px;background:#145d59;color:#fff;font:700 18px system-ui;touch-action:none;pointer-events:auto;cursor:nwse-resize}
    #cp209-service-window #astral-shared-window-grip:focus-visible,#astral-shared-window-toggle:focus-visible{outline:3px solid #ffe39a;outline-offset:2px}
    #cp209-service-window.astral-shared-window-floating #astral-shared-window-grip{display:block}
    #astral-shared-window-toggle{position:absolute;right:9px;bottom:9px;z-index:12030;min-height:44px;max-width:calc(100% - 18px);padding:7px 12px;border:2px solid #a6e5d4;border-radius:10px;background:#145d59;color:#fff;font:700 13px system-ui;touch-action:manipulation;pointer-events:auto}
    #cp209-service-window.astral-shared-window-floating #astral-shared-window-grip{display:block}
    @media(max-width:699px){#cp209-service-window.astral-shared-window-floating{max-width:calc(100% - 12px)!important}}
  `;
  doc.head.append(style);

  const toggle = doc.createElement('button');
  toggle.id = 'astral-shared-window-toggle';
  toggle.type = 'button';
  toggle.hidden = true;
  toggle.setAttribute('aria-controls', panel.id);
  toggle.setAttribute('aria-expanded', 'false');
  host.append(toggle);

  const grip = doc.createElement('button');
  grip.id = 'astral-shared-window-grip';
  grip.type = 'button';
  grip.textContent = '↘';
  grip.title = 'Muuta huoltoikkunan kokoa';
  grip.setAttribute('aria-label', 'Muuta huoltoikkunan kokoa');
  panel.append(grip);

  function viewport() {
    const r = host.getBoundingClientRect();
    return { width: Math.max(280, r.width || win.innerWidth), height: Math.max(220, r.height || win.innerHeight) };
  }
  function applyRect(rect) {
    const v = viewport();
    const next = clampSharedWindowRect(rect, v);
    panel.classList.add('astral-shared-window-floating');
    panel.style.left = next.x + 'px';
    panel.style.top = next.y + 'px';
    panel.style.right = 'auto';
    panel.style.bottom = 'auto';
    panel.style.inset = 'auto';
    panel.style.width = next.width + 'px';
    panel.style.height = next.height + 'px';
    state = setAstralWindowRect(state, next, v);
    return next;
  }
  function persist() {
    try { if (saveAstralWindowLayout(state, storage)) layoutWrites++; } catch {}
  }
  function activeStatus() {
    try { return maintenance.getStatus?.() || {}; } catch { return {}; }
  }
  function isOccupied(s) { return !!(s.slot || s.detachedPart || s.occupied || s.serviceSlotOccupied); }
  function sync() {
    const s = activeStatus();
    const occupied = isOccupied(s);
    const active = !!(s.windowOpen || s.active || s.activePart);
    toggle.hidden = !occupied;
    if (!occupied) {
      userHidden = false;
      panel.classList.remove('astral-shared-window-hidden');
      toggle.textContent = 'Avaa huoltoikkuna';
      toggle.setAttribute('aria-expanded', 'false');
      return;
    }
    const shown = active && !userHidden;
    if (shown) {
      panel.classList.remove('astral-shared-window-hidden');
      if (!panel.classList.contains('astral-shared-window-floating')) applyRect(state.rect);
      // A compact window must not cover the chamber's focal area on phones.
      if (mobileViewport() && !state._phonePlaced) {
        const v = viewport();
        const r = { ...state.rect,
          width: Math.min(state.rect.width, Math.max(280, v.width - 16), 340),
          height: Math.min(state.rect.height, Math.max(220, v.height - 16), 250),
          x: 8, y: Math.max(8, v.height - Math.min(state.rect.height, 250) - 8) };
        const placed = applyRect(r);
        state = { ...state, rect: placed, _phonePlaced: true };
      }
      state = openAstralWindow(state);
    } else {
      panel.classList.add('astral-shared-window-hidden');
      state = closeAstralWindow(state);
    }
    toggle.textContent = shown ? 'Piilota huoltoikkuna' : 'Avaa huoltoikkuna';
    toggle.setAttribute('aria-expanded', String(shown));
  }
  function toggleWindow() {
    toggles++;
    const s = activeStatus();
    if (userHidden || panel.classList.contains('astral-shared-window-hidden')) {
      if (!(s.windowOpen || s.active || s.activePart)) {
        const result = maintenance.reopen?.();
        if (result?.ok === false) return;
      }
      userHidden = false;
      panel.classList.remove('astral-shared-window-hidden');
      state = openAstralWindow(state);
    } else {
      userHidden = true;
      panel.classList.add('astral-shared-window-hidden');
      state = closeAstralWindow(state);
    }
    toggle.textContent = userHidden ? 'Avaa huoltoikkuna' : 'Piilota huoltoikkuna';
    toggle.setAttribute('aria-expanded', String(!userHidden));
    persist();
  }
  toggle.addEventListener('click', toggleWindow);

  function point(e) { return { x: e.clientX, y: e.clientY }; }
  header.style.touchAction = 'none';
  header.addEventListener('pointerdown', e => {
    if (e.button !== 0 || e.target?.closest?.('button,input,select,a,[role=button]')) return;
    if (panel.classList.contains('astral-shared-window-hidden')) return;
    const r = panel.getBoundingClientRect(), h = host.getBoundingClientRect();
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, left: r.left - h.left, top: r.top - h.top };
    header.setPointerCapture?.(e.pointerId);
    e.preventDefault();
  });
  header.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    const next = applyRect({ ...state.rect, x: drag.left + e.clientX - drag.x, y: drag.top + e.clientY - drag.y });
    state = { ...state, rect: next };
  });
  const endDrag = e => { if (drag && drag.id === e.pointerId) { drag = null; persist(); } };
  header.addEventListener('pointerup', endDrag);
  header.addEventListener('pointercancel', endDrag);

  grip.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    const r = panel.getBoundingClientRect();
    resize = { id: e.pointerId, x: e.clientX, y: e.clientY, width: r.width, height: r.height };
    grip.setPointerCapture?.(e.pointerId);
    e.preventDefault(); e.stopPropagation();
  });
  grip.addEventListener('pointermove', e => {
    if (!resize || resize.id !== e.pointerId) return;
    const next = applyRect({ ...state.rect, width: resize.width + e.clientX - resize.x, height: resize.height + e.clientY - resize.y });
    state = { ...state, rect: next };
  });
  const endResize = e => { if (resize && resize.id === e.pointerId) { resize = null; persist(); } };
  grip.addEventListener('pointerup', endResize);
  grip.addEventListener('pointercancel', endResize);

  win.addEventListener('astral-cp209-service-state', sync);
  win.addEventListener('resize', () => {
    if (!panel.classList.contains('astral-shared-window-hidden') && panel.classList.contains('astral-shared-window-floating')) {
      const next = applyRect(state.rect); state = { ...state, rect: next }; persist();
    }
  }, { passive: true });

  const initial = activeStatus();
  if (initial.windowOpen || initial.active || initial.activePart) {
    restoreCount++;
    applyRect(state.rect);
  }
  sync();
  win.AstralSharedWindowS2 = Object.freeze({
    getStatus: () => ({ ready: true, version: ASTRAL_SHARED_WINDOW_UI_VERSION,
      visible: !panel.classList.contains('astral-shared-window-hidden'),
      occupied: isOccupied(activeStatus()), rect: { ...state.rect }, layoutWrites, toggles, restoreCount,
      oneCanvas: doc.querySelectorAll('#reactor-3d-canvas-v0130').length === 1,
      nativeClosePreserved: !!$('cp209-close'), nativeMaintenancePreserved: !!win.AstralCP209Maintenance,
      rendererWrites: 0, solverWrites: 0 }),
    toggle: toggleWindow
  });
  return win.AstralSharedWindowS2.getStatus();
}


// The native CP209 panel is created by the original page after parsing.
// Wait for its DOMContentLoaded setup, then observe until the native controls exist.
if (typeof document !== 'undefined' && typeof window !== 'undefined') {
  const boot = () => {
    const attempt = () => {
      const result = installAstralSharedWindow(document, window);
      if (result?.ready) return true;
      return false;
    };
    if (attempt()) return;
    const observer = new MutationObserver(() => {
      if (attempt()) observer.disconnect();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
}
