import {
  createAstralWindowState, restoreAstralWindowLayout, saveAstralWindowLayout,
  setAstralWindowRect, openAstralWindow, closeAstralWindow,
  dockAstralWindow, maximizeAstralWindow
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
    root.style.maxWidth = '100%';
    root.style.maxHeight = '100%';
    root.style.boxSizing = 'border-box';
    root.style.overflow = 'visible';
    if (state.mode === 'maximized') {
      Object.assign(root.style,{left:'0px',top:'0px',right:'auto',bottom:'auto',width:v.width+'px',height:v.height+'px'});
    } else if (state.mode === 'docked' && state.dock === 'left') {
      Object.assign(root.style,{left:'0px',top:'0px',right:'auto',bottom:'auto',width:Math.min(440,v.width*.42)+'px',height:v.height+'px'});
    } else if (state.mode === 'docked' && state.dock === 'right') {
      Object.assign(root.style,{left:'auto',top:'0px',right:'0px',bottom:'auto',width:Math.min(440,v.width*.42)+'px',height:v.height+'px'});
    } else if (state.mode === 'docked' && state.dock === 'bottom') {
      Object.assign(root.style,{left:'0px',top:'auto',right:'0px',bottom:'0px',width:v.width+'px',height:Math.min(320,v.height*.42)+'px'});
    } else {
      Object.assign(root.style,{left:Math.round(r.x)+'px',top:Math.round(r.y)+'px',right:'auto',bottom:'auto',
        width:Math.max(260,Math.min(r.width,v.width-12))+'px',
        height:Math.max(190,Math.min(r.height,v.height-12))+'px'});
    }
    if (resizeHandle) resizeHandle.hidden = state.mode !== 'floating';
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
    const maxButton = document.createElement('button');
    maxButton.type = 'button';
    maxButton.id = 'astral-window-maximize';
    maxButton.textContent = 'Suurenna';
    maxButton.setAttribute('aria-label','Suurenna tai palauta huoltoikkuna');
    maxButton.style.cssText = 'min-height:40px;border:1px solid #9bd9bc;background:#15556b;border-radius:7px;padding:7px 10px;color:white;font:600 12px system-ui;';
    maxButton.addEventListener('click', () => {
      state = state.mode === 'maximized' ? setAstralWindowRect(state,state.rect,viewport()) : maximizeAstralWindow(state);
      maxButton.textContent = state.mode === 'maximized' ? 'Palauta koko' : 'Suurenna';
      apply(); persist();
    });
    const dockSelect = document.createElement('select');
    dockSelect.id = 'astral-window-dock';
    dockSelect.setAttribute('aria-label','Huoltoikkunan sijoitus');
    dockSelect.style.cssText = 'min-height:40px;max-width:132px;border:1px solid #9bd9bc;background:#15556b;border-radius:7px;padding:6px;color:white;font:600 12px system-ui;';
    for (const [value,label] of [['floating','Kelluva'],['left','Vasen reuna'],['right','Oikea reuna'],['bottom','Alareuna']]) {
      const option=document.createElement('option');option.value=value;option.textContent=label;dockSelect.append(option);
    }
    dockSelect.value = state.mode === 'docked' ? state.dock : 'floating';
    dockSelect.addEventListener('change', () => {
      state = dockSelect.value === 'floating'
        ? setAstralWindowRect(state,state.rect,viewport())
        : dockAstralWindow(state,dockSelect.value);
      maxButton.textContent = state.mode === 'maximized' ? 'Palauta koko' : 'Suurenna';
      apply(); persist();
    });
    header.insertBefore(dockSelect, $('cp209-close'));
    header.insertBefore(maxButton, $('cp209-close'));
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
    maxButton.textContent = state.mode === 'maximized' ? 'Palauta koko' : 'Suurenna';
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
    moves++; const dock=$('astral-window-dock');if(dock)dock.value='floating';const max=$('astral-window-maximize');if(max)max.textContent='Suurenna';apply();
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
    moves++; const dock=$('astral-window-dock');if(dock)dock.value='floating';apply(); e.preventDefault();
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
    if (state.mode === 'floating') state = setAstralWindowRect(state, state.rect, v);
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
