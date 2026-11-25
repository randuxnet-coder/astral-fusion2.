import fs from 'node:fs';import assert from 'node:assert/strict';import vm from 'node:vm';
const p='dist/liitutaulu/ui01c.js';let s=fs.readFileSync(p,'utf8');
function once(a,b){assert.equal(s.split(a).length,2,'anchor '+a.slice(0,120));s=s.replace(a,b);}
// The native edit panel is inside the lower drawer. Keep its ancestor open
// and interactive without counting it as a second independent menu.
once("function closeOthers(keep=null){if(closing)return;closing=true;try{for(const g of groups)if(g!==keep)shut(g);}finally{closing=false;}}","function supporting(g,keep){return ui03&&g.key==='dock'&&keep?.key==='edit'&&$(g.panel)?.contains($(keep.panel));}\nfunction closeOthers(keep=null){if(closing)return;closing=true;try{for(const g of groups)if(g!==keep&&!supporting(g,keep))shut(g);}finally{closing=false;}}");
once("const opened=groups.filter(open);","const opened=groups.filter(open).filter(g=>!ui03||g.key!=='dock'||!groups.some(x=>x.key==='edit'&&open(x)&&supporting(g,x)));");
once("if(el&&x.kind!=='details'&&el.inert===open(x))el.inert=!open(x);","if(el&&x.kind!=='details'){const enabled=open(x)||supporting(x,g);if(el.inert===enabled)el.inert=!enabled;}");
once("let requested=null,launchers=null;","let requested=null,launchers=null,menuResize=null;");
once("stage.append(bar);","stage.append(bar);if(ui03&&typeof ResizeObserver==='function'){menuResize=new ResizeObserver(()=>{const h=Math.ceil(bar.getBoundingClientRect().height)+8;const v=h+'px';if(document.body.style.getPropertyValue('--ui03-menu-header')!==v)document.body.style.setProperty('--ui03-menu-header',v);});menuResize.observe(bar);}");
once("document.head.append(css);","if(ui03)css.textContent+='\\n'+[prefix+'[data-ui01c-panel=\"edit\"] #b5-dock-content{display:block!important;visibility:visible!important;pointer-events:auto!important}',prefix+'[data-ui01c-panel=\"edit\"] #cz-dock{height:auto!important;max-height:none!important;overflow:visible!important}',...groups.filter(g=>!['dock','notes'].includes(g.key)).map(g=>prefix+'[data-ui01c-panel=\"'+g.key+'\"] #'+(g.root||g.panel)+'{top:max(12dvh,var(--ui03-menu-header,60px))!important;max-height:calc(100dvh - max(12dvh,var(--ui03-menu-header,60px)) - 12px)!important}'),prefix+'[data-ui01c-panel=\"edit\"] #cz-panel{position:fixed!important;left:5vw!important;right:5vw!important;width:auto!important;bottom:auto!important;z-index:4900!important}'].join('\\n');document.head.append(css);");
// UI03c2: the edit node is still physically in the native lower drawer.
// Its native relative positioning overrules the earlier generic menu CSS.
// Keep the same DOM node and events, lift only the visible panel into the
// browser top layer while it is the active menu. Release it on native close.
once("function mark(g){","function editLayer(g){if(!ui03)return;for(const [key,id] of [['edit','cz-panel'],['notes','sheet']]){const e=$(id);if(!e)continue;const wanted=g?.key===key&&!e.hidden;if(wanted){if(typeof e.showPopover==='function'){if(!e.hasAttribute('popover'))e.setAttribute('popover','manual');if(!e.matches(':popover-open'))e.showPopover();}}else if(e.hasAttribute('popover')){if(e.matches(':popover-open'))e.hidePopover();e.removeAttribute('popover');}}}\nfunction mark(g){editLayer(g);");
once("document.head.append(css);","if(ui03)css.textContent+='\\n'+[prefix+'[data-ui01c-panel=\"edit\"] #cz-dock #b5-dock-content{max-height:none!important;overflow:visible!important}',prefix+'[data-ui01c-panel=\"edit\"] #cz-dock #cz-3d-dock #cz-panel{position:fixed!important;inset:auto!important;top:var(--ui03-menu-header,65px)!important;left:5vw!important;right:5vw!important;width:90vw!important;max-width:90vw!important;max-height:calc(100dvh - var(--ui03-menu-header,65px) - 12px)!important;margin:0!important;overflow:auto!important;box-sizing:border-box!important;z-index:2147482000!important}',prefix+'[data-ui01c-panel=\"edit\"] #cz-3d-dock>:not(#cz-panel),'+prefix+'[data-ui01c-panel=\"edit\"] #cz-dock>:not(#b5-dock-content){visibility:hidden!important;pointer-events:none!important}',prefix+'[data-ui01c-panel=\"edit\"] #cz-panel button,'+prefix+'[data-ui01c-panel=\"edit\"] #cz-panel select{min-height:44px!important}'].join('\\n');document.head.append(css);");
// Explicit notes selection must outrank the original 3D-only CSS hide.
once("document.head.append(css);","if(ui03)css.textContent+='\\n'+[prefix+'#astral-3d-active[data-ui01c-panel=\"notes\"] #sheet:not([hidden]){display:block!important;position:fixed!important;inset:auto!important;top:var(--ui03-menu-header,65px)!important;left:5vw!important;right:5vw!important;width:90vw!important;max-width:90vw!important;max-height:calc(100dvh - var(--ui03-menu-header,65px) - 12px)!important;margin:0!important;overflow:auto!important;box-sizing:border-box!important;z-index:2147482000!important}',prefix+'[data-ui01c-panel=\"notes\"] #sheet button,'+prefix+'[data-ui01c-panel=\"notes\"] #sheet select{min-height:44px!important}'].join('\\n');document.head.append(css);");
new vm.Script(s);fs.writeFileSync(p,s);console.log('UI03c INTEGRATION PASS: nested edit owner and measured header clearance');

 // The native 3D drawer registers two contradictory listeners for its
 // shapes/edit toggle. In unified menu mode the second listener must not
 // undo the first one's opening of the actual parent drawer.
 const nativePath='dist/liitutaulu/02cz-3d.js';
 let native=fs.readFileSync(nativePath,'utf8');
 const oldClose="toolsButton.addEventListener('click',()=>{\n if(!toolsPanel.hidden){b5DockContent.hidden=true;b5UpdateDock()}\n});";
 const coordinatedClose="toolsButton.addEventListener('click',()=>{\n if(!toolsPanel.hidden&&!document.body.classList.contains('ui01c-menu-mode')){b5DockContent.hidden=true;b5UpdateDock()}\n});";
 // Keep old UI01c behavior unless the explicitly isolated UI03 preview is active.
 const guarded=coordinatedClose.replace("!document.body.classList.contains('ui01c-menu-mode')","!(document.body.classList.contains('ui01c-menu-mode')&&new URLSearchParams(location.search).get('uiTest')==='1')");
 assert.equal(native.split(oldClose).length,2,'native contradictory drawer listener');
 native=native.replace(oldClose,guarded);
 new vm.Script(native);fs.writeFileSync(nativePath,native);
 console.log('UI03c1 NATIVE DRAWER PASS: conflicting close suppressed only during unified preview menu mode');
