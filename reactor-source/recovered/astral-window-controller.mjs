import {
  createAstralWindowState, restoreAstralWindowLayout, saveAstralWindowLayout,
  setAstralWindowRect, openAstralWindow, closeAstralWindow
} from '/games/astral-chase/astral-window-core.mjs';

(() => {
  'use strict';
  if (window.AstralCP209WindowController) return;
  const $ = id => document.getElementById(id);
  const storage = (() => { try { return window.localStorage; } catch { return null; } })();
  let state = restoreAstralWindowLayout(storage, {
    rect: { x: 16, y: 16, width: 520, height: 520 },
    mode: 'floating', dock: 'right', open: false
  });
  let root = null, header = null, resizeHandle = null, drag = null, resize = null;
  let attached = false, moves = 0, saves = 0, rejectedGestures = 0;

  function viewport() {
    const host = root?.parentElement;
    const r = host?.getBoundingClientRect?.();
    return { width: Math.max(1, r?.width || innerWidth), height: Math.max(1, r?.height || innerHeight) };
  }
  function persist() {
    try { if (saveAstralWindowLayout(state, storage)) saves++; } catch { /* storage may be disabled */ }
  }
  function apply() {
    if (!root) return;
    const v = viewport();
    const r = state.rect;
    root.style.position = 'absolute';
    root.style.inset = 'auto';
    root.style.left = Math.round(r.x) + 'px';
    root.style.top = Math.round(r.y) + 'px';
    root.style.right = 'auto';
    root.style.bottom = 'auto';
    root.style.width = Math.max(260, Math.min(r.width, v.width - 12)) + 'px';
    root.style.height = Math.max(190, Math.min(r.height, v.height - 12)) + 'px';
    root.style.maxWidth = 'calc(100% - 12px)';
    root.style.maxHeight = 'calc(100% - 12px)';
    root.style.boxSizing = 'border-box';
    root.style.overflow = 'visible';
    root.dataset.astralWindowMode = state.mode;
    root.dataset.astralWindowOpen = String(state.open);
  }
  function attach() {
    if (attached) return true;
    root = $('cp209-service-window');
    if (!root) return false;
    header = root.firstElementChild;
    if (!header) return false;
    attached = true;
    header.style.cursor = 'grab';
    header.style.touchAction = 'none';
    header.setAttribute('aria-label', 'Vedä huoltoikkunaa otsikkopalkista');
    header.addEventListener('pointerdown', beginDrag);
    header.addEventListener('pointermove', moveDrag);
    header.addEventListener('pointerup', endDrag);
    header.addEventListener('pointercancel', endDrag);
    for (const type of ['pointerdown','pointermove','pointerup','touchstart','touchmove']) {
      header.addEventListener(type, e => {
        if (e.target.closest?.('button,input,select,label')) rejectedGestures++;
        e.stopPropagation();
      }, { passive: true });
    }
    const close = $('cp209-close');
    close?.addEventListener('click', () => {
      state = closeAstralWindow(state);
      persist();
    });
    resizeHandle = document.createElement('div');
    resizeHandle.id = 'astral-window-resize-handle';
    resizeHandle.setAttribute('role','separator');
    resizeHandle.setAttribute('aria-label','Muuta huoltoikkunan kokoa');
    resizeHandle.style.cssText = 'position:absolute;right:0;bottom:0;width:28px;height:28px;z-index:12010;cursor:nwse-resize;touch-action:none;pointer-events:auto;background:linear-gradient(135deg,transparent 48%,#8bdcc0 49%,#8bdcc0 56%,transparent 57%,transparent 67%,#8bdcc0 68%,#8bdcc0 75%,transparent 76%);';
    root.append(resizeHandle);
    resizeHandle.addEventListener('pointerdown', beginResize);
    resizeHandle.addEventListener('pointermove', moveResize);
    resizeHandle.addEventListener('pointerup', endResize);
    resizeHandle.addEventListener('pointercancel', endResize);
    resizeHandle.addEventListener('pointerdown', e => e.stopPropagation());
    const status = window.AstralCP209Maintenance?.getStatus?.();
    if (status?.active) state = openAstralWindow(state);
    apply();
    return true;
  }
  function beginDrag(e) {
    if (e.button !== 0 || e.target.closest?.('button,input,select,label')) return;
    drag = { id:e.pointerId, x:e.clientX, y:e.clientY, rect:{...state.rect} };
    header.setPointerCapture?.(e.pointerId);
    header.style.cursor = 'grabbing';
    e.preventDefault();
  }
  function moveDrag(e) {
    if (!drag || drag.id !== e.pointerId) return;
    const v = viewport();
    state = setAstralWindowRect(state, {
      ...drag.rect, x:drag.rect.x + e.clientX-drag.x, y:drag.rect.y + e.clientY-drag.y
    }, v);
    moves++; apply();
    e.preventDefault();
  }
  function endDrag(e) {
    if (!drag || (e?.pointerId != null && drag.id !== e.pointerId)) return;
    try { if (header.hasPointerCapture?.(drag.id)) header.releasePointerCapture(drag.id); } catch {}
    drag = null; header.style.cursor = 'grab'; persist();
  }
  function beginResize(e) {
    if (e.button !== 0) return;
    resize = { id:e.pointerId, x:e.clientX, y:e.clientY, rect:{...state.rect} };
    resizeHandle.setPointerCapture?.(e.pointerId); e.preventDefault();
  }
  function moveResize(e) {
    if (!resize || resize.id !== e.pointerId) return;
    const v = viewport();
    const width = Math.max(280, resize.rect.width + e.clientX-resize.x);
    const height = Math.max(220, resize.rect.height + e.clientY-resize.y);
    state = setAstralWindowRect(state, {...resize.rect,width,height},v);
    moves++; apply(); e.preventDefault();
  }
  function endResize(e) {
    if (!resize || (e?.pointerId != null && resize.id !== e.pointerId)) return;
    try { if (resizeHandle.hasPointerCapture?.(resize.id)) resizeHandle.releasePointerCapture(resize.id); } catch {}
    resize = null; persist();
  }
  function sync(e) {
    const s = e?.detail || window.AstralCP209Maintenance?.getStatus?.();
    if (s?.active) { state = openAstralWindow(state); apply(); }
    else { state = closeAstralWindow(state); persist(); }
  }
  function onViewportChange() {
    if (!root) return;
    const v = viewport();
    state = setAstralWindowRect(state, state.rect, v);
    apply(); persist();
  }
  window.addEventListener('astral-cp209-service-state', sync);
  window.addEventListener('resize', onViewportChange, { passive:true });
  const observer = new MutationObserver(() => { if (!attached) attach(); });
  const start = () => {
    if (attach()) observer.disconnect();
    else observer.observe(document.body,{childList:true,subtree:true});
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',start,{once:true});
  else start();
  window.AstralCP209WindowController = Object.freeze({
    schema:'ASTRAL_CP209_SHARED_WINDOW_CONTROLLER_V1',
    getStatus:()=>({attached,open:state.open,mode:state.mode,rect:{...state.rect},
      dragActive:!!drag,resizeActive:!!resize,moves,saves,rejectedGestures,
      originalCanvasCount:document.querySelectorAll('#reactor-3d-canvas-v0130').length,
      solverWrites:0,webglContextRecreated:false})
  });
})();
