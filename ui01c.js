/* UI01c: one open menu in the isolated shark test; no node relocation or geometry changes. */
(()=>{'use strict';
if(!location.hostname.endsWith('-randuxnet-4977.vercel.app')||new URLSearchParams(location.search).get('sharkTest')!=='1')return;
const $=id=>document.getElementById(id),tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
const groups=[
 {key:'models',panel:'k04h-panel',toggle:'k04h-toggle'},
 {key:'tools',panel:'astral-d16h-menu',toggle:'astral-d16c-quick-toggle',kind:'tools'},
 {key:'outfits',panel:'astral-d16s-panel',toggle:'astral-d16s-toggle',root:'astral-d16s'},
 {key:'tricks',panel:'astral-d16r-panel',toggle:'astral-d16r-toggle',root:'astral-animation-browser-d16r'},
 {key:'ufo',panel:'astral-ufo-d17a',kind:'details'},
 {key:'edit',panel:'cz-panel',toggle:'cz-tools'},
 {key:'dock',panel:'b5-dock-content',toggle:'b5-dock-toggle'},
 {key:'notes',panel:'sheet',toggle:'more'}
];
let closing=false,entered=false,scheduled=false,active=null,bar=null,close=null,back=null;
function open(g){const e=$(g.panel);if(!e)return false;if(g.kind==='tools')return document.body.classList.contains('d16c-expanded');if(g.kind==='details')return !!e.open;return !e.hidden;}
function shut(g){if(!open(g))return;const e=$(g.panel),t=$(g.toggle);if(g.kind==='tools'){window.AstralMenusD16H?.close?.();return;}if(g.kind==='details'){e.open=false;return;}if(g.key==='dock'&&t){t.click();return;}e.hidden=true;t?.setAttribute('aria-expanded','false');for(const d of e.querySelectorAll('details[open]'))d.open=false;}
function closeOthers(keep=null){if(closing)return;closing=true;try{for(const g of groups)if(g!==keep)shut(g);}finally{closing=false;}}
function compact(){return document.body.classList.contains('sh01e-compact');}
function menuMode(){return !!$('sh01e-dock')&&!compact();}
function mark(g){active=g;const value=g?.key||'none';if(document.body.dataset.ui01cPanel!==value)document.body.dataset.ui01cPanel=value;if(close)close.hidden=!g;}
function finish(){closeOthers();mark(null);schedule();}
function returnToShark(){finish();$('sh01e-return')?.click();schedule();}
const css=document.createElement('style');css.id='ui01c-style';const prefix='body.ui01c-menu-mode';
css.textContent=[
 prefix+' #ui01c-bar{display:flex!important;position:absolute;top:10.7%;left:4.5%;right:4.5%;z-index:5000;gap:5px;align-items:center}',
 '#ui01c-bar{display:none}#ui01c-bar button{min-height:35px;flex:1;background:#20384c;color:#fff0cf;border:1px solid #bea879;border-radius:8px;font:600 12px system-ui;padding:5px}#ui01c-bar button[hidden]{display:none!important}',
 prefix+' #board-3d-choice{top:16%!important}',
 prefix+' #astral-d16h-head{top:var(--ui01c-head-top,110px)!important}',
 prefix+' #astral-close-menus{display:none!important}',
 prefix+'[data-ui01c-panel]:not([data-ui01c-panel="none"]) #board-3d-choice,'+prefix+'[data-ui01c-panel]:not([data-ui01c-panel="none"]) #astral-d16h-head,'+prefix+'[data-ui01c-panel]:not([data-ui01c-panel="none"]) #astral-ufo-camera-d17o,'+prefix+'[data-ui01c-panel]:not([data-ui01c-panel="none"]) #astral-d17s-circus{visibility:hidden!important;pointer-events:none!important}',
 ...groups.filter(g=>g.key!=='dock').map(g=>prefix+'[data-ui01c-panel]:not([data-ui01c-panel="none"]):not([data-ui01c-panel="'+g.key+'"]) #'+(g.root||g.panel)+'{display:none!important}'),
 ...groups.filter(g=>!['dock','notes'].includes(g.key)).map(g=>prefix+'[data-ui01c-panel="'+g.key+'"] #'+(g.root||g.panel)+'{position:fixed!important;top:25dvh!important;bottom:auto!important;left:5vw!important;right:5vw!important;width:auto!important;max-width:90vw!important;max-height:58dvh!important;overflow:auto!important;overscroll-behavior:contain;z-index:4900!important;box-sizing:border-box!important}'),
 prefix+'[data-ui01c-panel]:not([data-ui01c-panel="none"]):not([data-ui01c-panel="dock"]):not([data-ui01c-panel="edit"]) #cz-dock{visibility:hidden!important;pointer-events:none!important}',
 prefix+'[data-ui01c-panel="none"] #astral-d16h-menu{top:calc(var(--ui01c-head-top,110px) + 50px)!important}'
].join('\n');document.head.append(css);
function sync(){scheduled=false;if(!bar){const stage=$('stage');if(!stage)return;bar=document.createElement('div');bar.id='ui01c-bar';close=document.createElement('button');close.type='button';close.textContent=tr('Sulje valikko','Close menu');close.hidden=true;close.onclick=finish;back=document.createElement('button');back.type='button';back.textContent=tr('Palaa haitestiin','Return to shark test');back.onclick=returnToShark;bar.append(close,back);stage.append(bar);}
const now=menuMode();document.body.classList.toggle('ui01c-menu-mode',now);
if(!now){if(entered){closeOthers();mark(null);}entered=false;return;}
if(!entered){entered=true;closeOthers();mark(null);}
const opened=groups.filter(open);
if(opened.length){const chosen=opened.includes(active)?active:opened.at(-1);closeOthers(chosen);mark(chosen);}else mark(null);
const nav=$('board-3d-choice'),wrap=$('board-wrap');if(nav&&wrap){const v=Math.max(8,Math.ceil(nav.getBoundingClientRect().bottom-wrap.getBoundingClientRect().top+5))+'px';if(wrap.style.getPropertyValue('--ui01c-head-top')!==v)wrap.style.setProperty('--ui01c-head-top',v);}
}
function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(sync);}}
function capture(e){if(closing||!menuMode())return;const target=e.target?.closest?.('button,summary');if(!target)return;const g=groups.find(g=>g.toggle===target.id||(g.kind==='details'&&target.closest('#'+g.panel)));if(!g)return;closeOthers(g);active=g;schedule();}
function boot(){document.addEventListener('click',capture,true);document.addEventListener('click',schedule,true);document.addEventListener('toggle',schedule,true);document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menuMode()&&active){e.preventDefault();e.stopImmediatePropagation();finish();}},true);new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','open','class','aria-expanded']});window.addEventListener('resize',schedule,{passive:true});schedule();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();