/* Astral D16H: compact 3D menu layout, preserving native controls and handlers. */
(()=>{'use strict';
if(window.AstralMenusD16H)return;
const en=document.documentElement.lang==='en',tr=(fi,eng)=>en?eng:fi;
let ready=false;
const ids=['astral-architect-toggle-d14n','astral-tricks-d11','astral-rabbit-eye-finder-d14f','astral-shortcuts-toggle-d14m','astral-light-quick-d14i'];
function refresh(){
 const tray=document.getElementById('astral-d16h-menu'),toggle=document.getElementById('astral-d16c-quick-toggle');
 const open=document.body.classList.contains('d16c-expanded');
 if(tray)tray.setAttribute('aria-hidden',String(!open));
 if(toggle)toggle.setAttribute('aria-expanded',String(open));
}
function close(){
 document.body.classList.remove('d16c-expanded');
 const toggle=document.getElementById('astral-d16c-quick-toggle');
 if(toggle)toggle.textContent=tr('Työkalut ▾','Tools ▾');
 refresh();
}
function init(){
 if(ready)return true;
 const stage=document.getElementById('board-wrap'),play=document.getElementById('astral-d16d-open'),toggle=document.getElementById('astral-d16c-quick-toggle');
 if(!stage||!play||!toggle)return false;
 ready=true;
 const style=document.createElement('style');style.id='astral-d16h-style';
 style.textContent=[
 '#astral-d16h-head{position:absolute;top:8px;left:9px;right:9px;z-index:150;display:flex;align-items:center;justify-content:space-between;gap:9px;pointer-events:none;box-sizing:border-box}',
 '#astral-d16h-head>#astral-d16d-open,#astral-d16h-head>#astral-d16c-quick-toggle{position:static!important;inset:auto!important;transform:none!important;float:none!important;display:block!important;margin:0!important;box-sizing:border-box!important;min-width:112px!important;width:auto!important;max-width:calc(50% - 5px)!important;min-height:43px!important;height:auto!important;padding:8px 11px!important;flex:0 1 auto!important;text-align:center!important;white-space:nowrap!important;font:600 13px system-ui!important;pointer-events:auto!important;overflow:hidden!important;text-overflow:ellipsis!important}',
 '#astral-d16h-menu{position:absolute;top:60px;left:9px;right:9px;z-index:149;box-sizing:border-box;display:none;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;padding:8px;background:#0c283bef;border:1px solid #bfa779;border-radius:11px;max-height:min(54dvh,440px);overflow:auto;overscroll-behavior:contain;align-content:start}',
 'body#astral-3d-active.d16c-expanded #astral-d16h-menu{display:grid!important}',
 'body#astral-3d-active.d16c-expanded #board-3d-choice{display:none!important}',
 'body#astral-3d-active.d16c-expanded #board-3d-toolbar{z-index:148!important}',
 '#astral-d16h-menu>*{position:relative!important;inset:auto!important;transform:none!important;float:none!important;display:block!important;box-sizing:border-box!important;min-width:0!important;max-width:none!important;width:100%!important;height:auto!important;margin:0!important}',
 '#astral-d16h-menu>button,#astral-d16h-menu>div>button{display:block!important;position:relative!important;float:none!important;box-sizing:border-box!important;width:100%!important;max-width:100%!important;min-width:0!important;min-height:42px!important;height:auto!important;margin:0!important;padding:7px 4px!important;text-align:center!important;white-space:normal!important;line-height:1.2!important;font-size:12px!important}',
 '#astral-d16h-menu>div>div:not([hidden]){position:relative!important;inset:auto!important;float:none!important;width:100%!important;max-width:100%!important;box-sizing:border-box!important;margin-top:7px!important}',
 'body.astral-d16d-present #astral-d16h-head,body.astral-d16d-present #astral-d16h-menu{display:none!important}',
 'body:not(#astral-3d-active) #astral-d16h-head,body:not(#astral-3d-active) #astral-d16h-menu{display:none!important}',
 '@media(max-width:370px){#astral-d16h-head{left:6px;right:6px;gap:5px}#astral-d16h-head>#astral-d16d-open,#astral-d16h-head>#astral-d16c-quick-toggle{min-width:95px!important;padding:8px 6px!important;font-size:12px!important}#astral-d16h-menu{left:6px;right:6px;gap:5px;padding:5px}#astral-d16h-menu>button,#astral-d16h-menu>div>button{font-size:11px!important}}'
 ].join('');
 document.head.append(style);
 const head=document.createElement('div');head.id='astral-d16h-head';
 const tray=document.createElement('div');tray.id='astral-d16h-menu';tray.setAttribute('role','group');tray.setAttribute('aria-label',tr('3D-työpöydän lisätyökalut','Additional 3D workspace tools'));
 head.append(play,toggle);stage.append(head,tray);
 for(const id of ids){const el=document.getElementById(id);if(el)tray.append(el);}
 toggle.setAttribute('aria-controls',tray.id);
 toggle.addEventListener('click',refresh);
 play.addEventListener('click',close);
 document.getElementById('astral-animate-switch')?.addEventListener('click',close);
 close();return true;
}
function start(){if(init())return;let n=0;const retry=()=>{if(init()||++n>=12)return;requestAnimationFrame(retry)};requestAnimationFrame(retry)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
window.AstralMenusD16H=Object.freeze({version:'D16H',status:()=>({ready,expanded:document.body.classList.contains('d16c-expanded'),items:document.getElementById('astral-d16h-menu')?.children.length||0}),close,refresh});
})();