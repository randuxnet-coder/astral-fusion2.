/* Astral CP-R3i: ONE ACTIVE CONTROL LAYER in the original reactor float.
 * This is view coordination only: zero geometry / CP209 slot / solver writes.
 * Priority: service HUD > ephemeral chamber preview > ordinary reactor.
 */
(()=>{'use strict';
 const ID='cp-r3i-menu-layer-style',FLOAT='astral-3d-float-window';
 const behindSelectors=[
   ':scope > .astral-3d-float-bar',':scope > .astral-3d-float-quick',
   ':scope > #astral-cut-controls42',':scope > #cp80-top-compact-note',
   ':scope > #cp241g11-bottom-bar',':scope > #cp241g90-dock-fold',
   ':scope > #cp241g11-feedback',':scope > #cp201-selection-dock',
   ':scope > #cp202-target-note',':scope > #cp210-service-shortcut',
   ':scope > #cp204-top-badges',':scope > #cp194-floating-inspector-panel',
   ':scope > #cp208-two-step-restore'
 ];
 let mode='reactor',maintObserver=null,trayObserver=null,floatObserver=null,bodyObserver=null;
 const saved=new Map();let pending=false;
 function style(){
   if(document.getElementById(ID))return;
   const el=document.createElement('style');el.id=ID;
   el.textContent=`
/* Only the currently meaningful controls can be seen and touched. */
#${FLOAT}.cp-r3i-service > .astral-3d-float-bar,
#${FLOAT}.cp-r3i-service > .astral-3d-float-quick,
#${FLOAT}.cp-r3i-service > #astral-cut-controls42,
#${FLOAT}.cp-r3i-service > #cp80-top-compact-note,
#${FLOAT}.cp-r3i-service > #cp241g11-bottom-bar,
#${FLOAT}.cp-r3i-service > #cp241g90-dock-fold,
#${FLOAT}.cp-r3i-service > #cp241g11-feedback,
#${FLOAT}.cp-r3i-service > #cp201-selection-dock,
#${FLOAT}.cp-r3i-service > #cp202-target-note,
#${FLOAT}.cp-r3i-service > #cp210-service-shortcut,
#${FLOAT}.cp-r3i-service > #cp204-top-badges,
#${FLOAT}.cp-r3i-service > #cp194-floating-inspector-panel,
#${FLOAT}.cp-r3i-service > #cp208-two-step-restore,
#${FLOAT}.cp-r3i-preview > .astral-3d-float-bar,
#${FLOAT}.cp-r3i-preview > .astral-3d-float-quick,
#${FLOAT}.cp-r3i-preview > #astral-cut-controls42,
#${FLOAT}.cp-r3i-preview > #cp80-top-compact-note,
#${FLOAT}.cp-r3i-preview > #cp241g11-bottom-bar,
#${FLOAT}.cp-r3i-preview > #cp241g90-dock-fold,
#${FLOAT}.cp-r3i-preview > #cp241g11-feedback,
#${FLOAT}.cp-r3i-preview > #cp201-selection-dock,
#${FLOAT}.cp-r3i-preview > #cp202-target-note,
#${FLOAT}.cp-r3i-preview > #cp210-service-shortcut,
#${FLOAT}.cp-r3i-preview > #cp204-top-badges,
#${FLOAT}.cp-r3i-preview > #cp194-floating-inspector-panel,
#${FLOAT}.cp-r3i-preview > #cp208-two-step-restore{
 display:none!important;visibility:hidden!important;pointer-events:none!important;
}
#${FLOAT}.cp-r3i-service #cp209-service-window:not([hidden]){
 bottom:calc(8px + env(safe-area-inset-bottom))!important;
}
body.cp-r3i-preview #cp-r3d-session-tray{
 bottom:calc(10px + env(safe-area-inset-bottom))!important;
 max-height:40dvh!important;overflow:auto!important;overscroll-behavior:contain;
}
@media(max-width:420px){
 body.cp-r3i-preview #cp-r3d-session-tray{padding:8px!important;}
}
`;
   document.head.append(el);
 }
 function elementsToProtect(f){return behindSelectors.flatMap(s=>{try{return [...f.querySelectorAll(s)];}catch(_){return [];}}).filter((e,i,a)=>a.indexOf(e)===i);}
 function activateBackgroundLocks(els){
   const keep=new Set(els);
   for(const [el,state] of saved){if(!keep.has(el)||!el.isConnected){
     if(el.isConnected){el.inert=state.inert;if(state.aria===null)el.removeAttribute('aria-hidden');else el.setAttribute('aria-hidden',state.aria);}
     saved.delete(el);
   }}
   for(const el of keep){if(!saved.has(el))saved.set(el,{inert:!!el.inert,aria:el.getAttribute('aria-hidden')});
      el.inert=true;el.setAttribute('aria-hidden','true');}
 }
 function unlockAll(){activateBackgroundLocks([]);}
 function visible(el){return !!(el&&el.isConnected&&!el.hidden&&getComputedStyle(el).display!=='none');}
 function chooseMode(){
   const f=document.getElementById(FLOAT);if(!f)return 'reactor';
   const service=f.querySelector('#cp209-service-window');
   if(visible(service))return 'service';
   const tray=document.getElementById('cp-r3d-session-tray');
   if(visible(tray))return 'preview';
   return 'reactor';
 }
 function sync(){pending=false;const f=document.getElementById(FLOAT);if(!f)return;
   style();mode=chooseMode();f.classList.toggle('cp-r3i-service',mode==='service');
   f.classList.toggle('cp-r3i-preview',mode==='preview');
   document.body.classList.toggle('cp-r3i-preview',mode==='preview');
   f.dataset.cpR3iMenuMode=mode;
   if(mode==='reactor')unlockAll();else activateBackgroundLocks(elementsToProtect(f));
 }
 function schedule(){if(pending)return;pending=true;queueMicrotask(sync);}
 function watch(){
   const f=document.getElementById(FLOAT);if(!f)return false;
   const service=f.querySelector('#cp209-service-window');if(!service)return false;
   if(maintObserver)maintObserver.disconnect();
   maintObserver=new MutationObserver(schedule);
   maintObserver.observe(service,{attributes:true,attributeFilter:['hidden','style','class']});
   if(floatObserver)floatObserver.disconnect();
   floatObserver=new MutationObserver(schedule);
   floatObserver.observe(f,{childList:true});
   const tray=document.getElementById('cp-r3d-session-tray');
   if(tray && tray!==watch.tray){
     trayObserver?.disconnect();trayObserver=new MutationObserver(schedule);
     trayObserver.observe(tray,{attributes:true,attributeFilter:['style','hidden','class']});watch.tray=tray;
   }
   schedule();return true;
 }
 function start(){
   style();watch();
   bodyObserver=new MutationObserver(()=>{if(!maintObserver || document.getElementById('cp-r3d-session-tray')!==watch.tray)watch();});
   bodyObserver.observe(document.body,{childList:true});
   window.addEventListener('astral-cp209-service-state',schedule);
   window.addEventListener('focus',schedule);
   window.addEventListener('pageshow',schedule);
   document.addEventListener('visibilitychange',schedule);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
 // Read-only diagnostic contract for device tests; cannot mutate CP209 or reconfigure the mode.
 window.AstralCPR3iMenus=Object.freeze({getStatus:()=>({mode,lockedControls:saved.size,oneOriginalCanvas:document.querySelectorAll('#reactor-3d-canvas-v0130').length===1,geometryWrites:0,solverWrites:0})});
})();