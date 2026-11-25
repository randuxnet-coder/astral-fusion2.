/* UI01b: retain native layout; local collision correction and collapsible shark controls. */
(()=>{'use strict';
const $=id=>document.getElementById(id),test=()=>location.hostname.endsWith('-randuxnet-4977.vercel.app')&&new URLSearchParams(location.search).get('sharkTest')==='1',tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
const css=document.createElement('style');css.id='astral-ui01b-style';css.textContent=[
'#k04w-desk>div:has(>#k04w-edit){top:var(--ui01b-desk-top,11px)!important}',
'#k04w-menu{top:var(--ui01b-desk-menu-top,76px)!important;max-height:calc(100% - var(--ui01b-desk-menu-top,76px) - 8px)!important}',
'body#astral-3d-active.sh01e-compact #board-wrap{bottom:var(--ui01b-dock-space,25%)!important;height:auto!important}',
'#sh01e-dock>#ui01b-dock-toggle{position:sticky!important;top:0!important;z-index:2!important;min-height:34px!important;background:#2b465a!important}',
'#sh01e-dock.ui01b-collapsed{padding:4px!important;gap:0!important}',
'#sh01e-dock.ui01b-collapsed>:not(#ui01b-dock-toggle){display:none!important}'
].join('\n');document.head.append(css);
let ro,queued=false;const seen=new WeakSet();
function watch(e){if(ro&&e&&!seen.has(e)){seen.add(e);ro.observe(e);}}
function vis(e){return !!e&&!e.hidden&&getComputedStyle(e).display!=='none'&&e.getClientRects().length>0;}
function prop(e,n,v){if(e.style.getPropertyValue(n)!==v)e.style.setProperty(n,v);}
function schedule(){if(!queued){queued=true;requestAnimationFrame(measure);}}
function measure(){queued=false;const desk=$('k04w-desk'),header=$('k04w-edit')?.parentElement,head=$('astral-d16h-head'),tray=$('astral-d16h-menu');
if(vis(desk)&&vis(header)){const d=desk.getBoundingClientRect(),h=header.getBoundingClientRect();let top=11;for(const e of [head,tray])if(vis(e)){const r=e.getBoundingClientRect();if(r.right>d.left&&r.left<d.right&&r.bottom>d.top&&r.top<d.bottom)top=Math.max(top,r.bottom-d.top+6);}prop(desk,'--ui01b-desk-top',Math.ceil(top)+'px');prop(desk,'--ui01b-desk-menu-top',Math.ceil(top+h.height+6)+'px');}
const stage=$('stage'),dock=$('sh01e-dock');if(test()&&stage&&vis(dock)&&document.body.classList.contains('sh01e-compact')){const r=stage.getBoundingClientRect(),d=dock.getBoundingClientRect();prop(stage,'--ui01b-dock-space',Math.max(0,Math.ceil(r.bottom-d.top+6))+'px');}
}
function sync(){const dock=$('sh01e-dock');if(test()&&dock&&!$('ui01b-dock-toggle')){const b=document.createElement('button');b.type='button';b.id='ui01b-dock-toggle';b.textContent=tr('Pienennä ohjaimet','Collapse controls');b.setAttribute('aria-expanded','true');b.onclick=()=>{const collapsed=dock.classList.toggle('ui01b-collapsed');b.textContent=collapsed?tr('Avaa ohjaimet','Open controls'):tr('Pienennä ohjaimet','Collapse controls');b.setAttribute('aria-expanded',String(!collapsed));schedule();};dock.prepend(b);}
for(const e of [$('stage'),$('board-wrap'),$('k04w-desk'),$('k04w-edit')?.parentElement,$('astral-d16h-head'),$('astral-d16h-menu'),dock])watch(e);schedule();}
function boot(){if(typeof ResizeObserver==='function')ro=new ResizeObserver(schedule);sync();new MutationObserver(records=>{if(records.some(r=>r.type==='childList'))sync();else schedule();}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','class','id','open']});window.addEventListener('resize',schedule,{passive:true});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();