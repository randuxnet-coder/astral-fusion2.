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
