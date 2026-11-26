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
once("function mark(g){","function editLayer(g){if(!ui03)return;for(const [key,id] of [['edit','cz-panel'],['notes','sheet'],['dock','b5-dock-content'],['views','astral-architect-panel-d14n']]){const e=$(id);if(!e)continue;const wanted=g?.key===key&&!e.hidden;if(wanted){if(typeof e.showPopover==='function'){if(!e.hasAttribute('popover'))e.setAttribute('popover','manual');if(!e.matches(':popover-open'))e.showPopover();}}else if(e.hasAttribute('popover')){if(e.matches(':popover-open'))e.hidePopover();e.removeAttribute('popover');}}}\nfunction mark(g){editLayer(g);");
once("document.head.append(css);","if(ui03)css.textContent+='\\n'+[prefix+'[data-ui01c-panel=\"edit\"] #cz-dock #b5-dock-content{max-height:none!important;overflow:visible!important}',prefix+'[data-ui01c-panel=\"edit\"] #cz-dock #cz-3d-dock #cz-panel{position:fixed!important;inset:auto!important;top:var(--ui03-menu-header,65px)!important;left:5vw!important;right:5vw!important;width:90vw!important;max-width:90vw!important;max-height:calc(100dvh - var(--ui03-menu-header,65px) - 12px)!important;margin:0!important;overflow:auto!important;box-sizing:border-box!important;z-index:2147482000!important}',prefix+'[data-ui01c-panel=\"edit\"] #cz-3d-dock>:not(#cz-panel),'+prefix+'[data-ui01c-panel=\"edit\"] #cz-dock>:not(#b5-dock-content){visibility:hidden!important;pointer-events:none!important}',prefix+'[data-ui01c-panel=\"edit\"] #cz-panel button,'+prefix+'[data-ui01c-panel=\"edit\"] #cz-panel select{min-height:44px!important}'].join('\\n');document.head.append(css);");
// Explicit notes selection must outrank the original 3D-only CSS hide.
once("document.head.append(css);","if(ui03)css.textContent+='\\n'+[prefix+'#astral-3d-active[data-ui01c-panel=\"notes\"] #sheet:not([hidden]){display:block!important;position:fixed!important;inset:auto!important;top:var(--ui03-menu-header,65px)!important;left:5vw!important;right:5vw!important;width:90vw!important;max-width:90vw!important;max-height:calc(100dvh - var(--ui03-menu-header,65px) - 12px)!important;margin:0!important;overflow:auto!important;box-sizing:border-box!important;z-index:2147482000!important}',prefix+'[data-ui01c-panel=\"notes\"] #sheet button,'+prefix+'[data-ui01c-panel=\"notes\"] #sheet select{min-height:44px!important}'].join('\\n');document.head.append(css);");
// Keep the actual native quick tools drawer, but escape its clipped lower dock.
once("document.head.append(css);","if(ui03)css.textContent+='\\n'+[prefix+'[data-ui01c-panel=\"dock\"] #cz-dock #b5-dock-content:not([hidden]){position:fixed!important;inset:auto!important;top:var(--ui03-menu-header,65px)!important;left:5vw!important;right:5vw!important;width:90vw!important;max-width:90vw!important;max-height:calc(100dvh - var(--ui03-menu-header,65px) - 12px)!important;margin:0!important;overflow:auto!important;box-sizing:border-box!important;z-index:2147482000!important}',prefix+'[data-ui01c-panel=\"dock\"] #cz-dock>:not(#b5-dock-content){visibility:hidden!important;pointer-events:none!important}',prefix+'[data-ui01c-panel=\"dock\"] #b5-dock-content button,'+prefix+'[data-ui01c-panel=\"dock\"] #b5-dock-content select{min-height:44px!important}'].join('\\n');document.head.append(css);");
// UI03d1: architectural views are a native presentation panel, not the
// camera navigation mode itself. Preserve native close and camera state.
once("{key:'notes',panel:'sheet',toggle:'more'}","{key:'notes',panel:'sheet',toggle:'more'},\n {key:'views',panel:'astral-architect-panel-d14n',toggle:'astral-architect-toggle-d14n'}");
once("notes:tr('Muistiinpanot','Notes')","notes:tr('Muistiinpanot','Notes'),views:tr('Kuvakulmat','Views')");
once("if(g.key==='dock'&&t){t.click();return;}","if((g.key==='dock'||ui03&&g.key==='views')&&t){t.click();return;}");
once("document.head.append(css);","if(ui03)css.textContent+='\\n'+[prefix+' #astral-architect-toggle-d14n{visibility:hidden!important;pointer-events:none!important}',prefix+'[data-ui01c-panel=\"views\"] #astral-architect-panel-d14n:not([hidden]){position:fixed!important;inset:auto!important;top:var(--ui03-menu-header,65px)!important;left:5vw!important;right:5vw!important;width:90vw!important;max-width:90vw!important;max-height:calc(100dvh - var(--ui03-menu-header,65px) - 12px)!important;margin:0!important;overflow:auto!important;box-sizing:border-box!important;z-index:2147482000!important}',prefix+'[data-ui01c-panel=\"views\"] #astral-architect-panel-d14n button{min-height:44px!important}'].join('\\n');document.head.append(css);");
// UI03d2: retain nested native details under Edit, never create parallel
// root menus or invoke part import, generation or selection from presentation.
once("document.head.append(css);","if(ui03)css.textContent+='\\n'+[prefix+'[data-ui01c-panel=\"edit\"] #astral-assembly-panel>summary,'+prefix+'[data-ui01c-panel=\"edit\"] #astral-honeycomb-panel>summary{box-sizing:border-box!important;min-height:44px!important;padding:10px 6px!important;line-height:1.4!important;touch-action:manipulation;scroll-margin:8px}',prefix+'[data-ui01c-panel=\"edit\"] #astral-assembly-panel,'+prefix+'[data-ui01c-panel=\"edit\"] #astral-honeycomb-panel{box-sizing:border-box!important;max-width:100%!important;overflow-wrap:anywhere}',prefix+'[data-ui01c-panel=\"edit\"] #astral-assembly-panel input{min-height:44px!important;max-width:100%!important;box-sizing:border-box!important}'].join('\\n');document.head.append(css);");
// UI03d3: the 2D projection and 3D scene retain their native mode switches.
// The 2D A/B geometry controls are children of the existing dock.
once("launchers=null,menuResize=null;","launchers=null,menuResize=null,viewSwitch=null;");
once("function mark(g){editLayer(g);","function mark(g){editLayer(g);if(ui03&&viewSwitch){viewSwitch.hidden=!!g;const view=$('stage')?.dataset.view;for(const b of viewSwitch.children){b.setAttribute('aria-pressed',String(b.dataset.view===view));b.disabled=b.dataset.view===view;}}");
once("b.disabled=!$(x?.panel)||!!x.toggle&&!$(x.toggle);","b.disabled=!$(x?.panel)||!!x.toggle&&!$(x.toggle)||($('stage')?.dataset.view==='2d'&&['edit','views'].includes(x.key));");
once("bar.prepend(launchers);bar.setAttribute('popover','manual');","bar.prepend(launchers);viewSwitch=document.createElement('div');viewSwitch.id='ui03-view-switch';for(const view of ['2d','3d']){const b=document.createElement('button');b.type='button';b.dataset.view=view;b.textContent=view.toUpperCase();b.onclick=()=>{if(active||$('stage')?.dataset.view===view)return;const t=[...($('board-3d-choice')?.querySelectorAll('button')||[])].find(x=>x.textContent.trim()===view.toUpperCase());if(t)t.click();schedule();};viewSwitch.append(b);}bar.prepend(viewSwitch);bar.setAttribute('popover','manual');");
once("document.head.append(css);","if(ui03)css.textContent+='\\n'+[prefix+' #ui03-view-switch{display:flex;gap:4px;flex:1 0 100%}',prefix+' #ui03-view-switch[hidden]{display:none!important}',prefix+' #ui03-view-switch button[aria-pressed=\"true\"]{background:#6d5b36;color:#fff4d2}',prefix+'[data-ui01c-panel=\"dock\"] #b12-geometry-panel{box-sizing:border-box;max-width:100%}',prefix+'[data-ui01c-panel=\"dock\"] #cz-dock #b5-dock-content #b12-geometry-panel button,'+prefix+'[data-ui01c-panel=\"dock\"] #cz-dock #b5-dock-content #b12-geometry-panel select{min-height:44px!important;flex-shrink:0!important;box-sizing:border-box!important}'].join('\\n');document.head.append(css);");
// UI03d3c: native projection state changes are authoritative, including
// external/native changes not initiated by the unified header.
once("attributeFilter:['hidden','open','class','aria-expanded']","attributeFilter:['hidden','open','class','aria-expanded','data-view']");
once("if(t)t.click();schedule();};viewSwitch.append(b);","if(t)t.click();mark(active);schedule();};viewSwitch.append(b);");
once("b.onclick=()=>{closeOthers(g);requested=g;active=g;","b.onclick=()=>{if($('stage')?.dataset.view==='2d'&&['edit','views'].includes(g.key))return;closeOthers(g);requested=g;active=g;");
// UI03d4: use native modal dialogs as modal owners, not ordinary popovers.
// Owner remains reachable via the existing rabbit nose only.
once("function finish(){requested=null;closeOthers();mark(null);schedule();}","function nativeModal(){return document.querySelector('dialog[open]');}\nfunction finish(){if(ui03&&nativeModal())return;requested=null;closeOthers();mark(null);schedule();}");
once("if(!entered){entered=true;closeOthers();mark(null);}","if(!entered){entered=true;closeOthers();mark(null);}if(ui03&&nativeModal()){requested=null;closeOthers();mark(null);return;}");
once("if(closing||!menuMode())return;","if(closing||!menuMode()||ui03&&nativeModal())return;");
once("if(e.key==='Escape'&&menuMode()&&active)","if(e.key==='Escape'&&menuMode()&&active&&!(ui03&&nativeModal()))");
once("document.addEventListener('toggle',schedule,true);","document.addEventListener('toggle',schedule,true);document.addEventListener('close',schedule,true);document.addEventListener('cancel',schedule,true);");
once("document.head.append(css);","if(ui03)css.textContent+='\\n'+['astral-group-dialog','astral-skin-dialog','key-dialog'].map(id=>prefix+' #'+id+'[open]{position:fixed!important;inset:0!important;margin:auto!important;box-sizing:border-box!important;width:min(92vw,440px)!important;max-width:92vw!important;max-height:calc(100dvh - 24px)!important;overflow:auto!important}').concat(['astral-group-dialog','astral-skin-dialog','key-dialog'].map(id=>prefix+' #'+id+' button{min-height:44px!important;touch-action:manipulation}')).join('\\n');document.head.append(css);");
// Add a non-mutating close affordance to the original skin dialog, which
// otherwise has no dedicated touch close. The native close restores its editor.
const skinPath='dist/liitutaulu/k04h-template.js';let skin=fs.readFileSync(skinPath,'utf8');
const skinAnchor="refreshTargets();dialog.append(editor);dialog.showModal();";
assert.equal(skin.split(skinAnchor).length,2,'native skin open anchor');
skin=skin.replace(skinAnchor,"refreshTargets();dialog.append(editor);if(document.body.classList.contains('ui01c-menu-mode')&&new URLSearchParams(location.search).get('uiTest')==='1'){let closeSkin=document.getElementById('ui03-skin-close');if(!closeSkin){closeSkin=document.createElement('button');closeSkin.id='ui03-skin-close';closeSkin.type='button';closeSkin.textContent=tr('Sulje','Close');closeSkin.onclick=()=>dialog.close();}dialog.prepend(closeSkin);}dialog.showModal();");
new vm.Script(skin);fs.writeFileSync(skinPath,skin);
// The original skin shortcut is a sibling of the dock content. Delegate
// from the visible unified dock so the touch target is not hidden by clipping.
once("function mark(g){editLayer(g);","function mark(g){editLayer(g);if(ui03){const d=$('b5-dock-content'),native=$('k054-skin');let entry=$('ui03-skin-entry');if(d&&native&&!entry){entry=document.createElement('button');entry.id='ui03-skin-entry';entry.type='button';entry.textContent=tr('Nahka','Skin');entry.onclick=()=>{if($('stage')?.dataset.view==='3d'&&!nativeModal())native.click();};d.prepend(entry);}if(entry)entry.hidden=$('stage')?.dataset.view!=='3d';}");
once("document.head.append(css);","if(ui03)css.textContent+='\\n'+[prefix+' #ui03-skin-entry{min-height:44px!important}',prefix+' #ui03-skin-entry[hidden]{display:none!important}'].join('\\n');document.head.append(css);");
// UI03d5: camera navigation is a semantic mode, not menu visibility.
// The common launcher opens the native camera bar and explicitly enables
// navigation only when needed. Closing the bar leaves navigation untouched.
once("{key:'views',panel:'astral-architect-panel-d14n',toggle:'astral-architect-toggle-d14n'}","{key:'views',panel:'astral-architect-panel-d14n',toggle:'astral-architect-toggle-d14n'},\n {key:'camera',panel:'astral-camera-nav-bar',toggle:'astral-camera-nav-toggle',kind:'camera'}");
once("views:tr('Kuvakulmat','Views')","views:tr('Kuvakulmat','Views'),camera:tr('Kamera','Camera')");
once("launchers=null,menuResize=null,viewSwitch=null;","launchers=null,menuResize=null,viewSwitch=null,cameraShown=false;");
once("if(g.kind==='tools')return document.body.classList.contains('d16c-expanded');","if(ui03&&g.kind==='camera')return cameraShown&&$('stage')?.dataset.view==='3d'&&window.AstralCameraControlsD08e?.status?.().navigation===true;if(g.kind==='tools')return document.body.classList.contains('d16c-expanded');");
once("const e=$(g.panel),t=$(g.toggle);if(g.kind==='tools')","const e=$(g.panel),t=$(g.toggle);if(ui03&&g.kind==='camera'){cameraShown=false;return;}if(g.kind==='tools')");
assert.equal(s.split("['edit','views'].includes").length,3,'two view guards');s=s.replaceAll("['edit','views'].includes","['edit','views','camera'].includes");
once("if(g.kind==='details'){const e=$(g.panel);if(e)e.open=true;}else","if(g.kind==='camera'){cameraShown=true;const t=$(g.toggle);if(!window.AstralCameraControlsD08e?.status?.().navigation)t?.click();}else if(g.kind==='details'){const e=$(g.panel);if(e)e.open=true;}else");
once("['views','astral-architect-panel-d14n']]","['views','astral-architect-panel-d14n'],['camera','astral-camera-nav-bar']]");
once("if(!now){if(entered){closeOthers();mark(null);","if(!now){cameraShown=false;if(entered){closeOthers();mark(null);");
once("if(!entered){entered=true;closeOthers();mark(null);}","if(!entered){entered=true;cameraShown=false;closeOthers();mark(null);}if($('stage')?.dataset.view!=='3d'||!window.AstralCameraControlsD08e?.status?.().navigation)cameraShown=false;");
once("document.head.append(css);","if(ui03)css.textContent+='\\n'+[prefix+':not([data-ui01c-panel=\"camera\"]) #astral-camera-nav-bar{display:none!important}',prefix+'[data-ui01c-panel=\"camera\"] #astral-camera-nav-bar:not([hidden]){display:flex!important;position:fixed!important;inset:auto!important;top:var(--ui03-menu-header,65px)!important;left:5vw!important;right:5vw!important;width:90vw!important;max-width:90vw!important;max-height:calc(100dvh - var(--ui03-menu-header,65px) - 12px)!important;margin:0!important;overflow:auto!important;flex-wrap:wrap!important;box-sizing:border-box!important;z-index:2147482000!important}',prefix+'[data-ui01c-panel=\"camera\"] #astral-camera-nav-bar button{min-height:44px!important}'].join('\\n');document.head.append(css);");
// UI03d6: a shortcut to the real magnet controls inside the existing dock.
// No new geometry state, no duplicated controls and no magnet action on open.
once("viewSwitch=null,cameraShown=false;","viewSwitch=null,cameraShown=false,magnetJump=false;");
once("function mark(g){editLayer(g);","function mark(g){editLayer(g);if(ui03&&magnetJump){if(g?.key==='dock'){magnetJump=false;const view=$('stage')?.dataset.view;requestAnimationFrame(()=>{if(active?.key==='dock'&&$('stage')?.dataset.view===view){const e=$(view==='3d'?'astral-02cy-magnet':'b9-magnet-toggle');e?.scrollIntoView({block:'center',inline:'nearest'});}});}else if(!g)magnetJump=false;}");
once("const x=groups.find(v=>v.key===b.dataset.menu);b.disabled=","if(b.dataset.menu==='magnet'){b.disabled=!$('b5-dock-content')||!$($('stage')?.dataset.view==='3d'?'astral-02cy-magnet':'b9-magnet-toggle');continue;}const x=groups.find(v=>v.key===b.dataset.menu);b.disabled=");
once("bar.prepend(launchers);viewSwitch=","const magnetEntry=document.createElement('button');magnetEntry.type='button';magnetEntry.dataset.menu='magnet';magnetEntry.textContent=tr('Magneetti','Magnet');magnetEntry.onclick=()=>{if(active)return;const nativeDock=launchers.querySelector('[data-menu=dock]');if(!nativeDock||nativeDock.disabled)return;magnetJump=true;nativeDock.click();};launchers.append(magnetEntry);bar.prepend(launchers);viewSwitch=");
// UI03d6b: explicit native magnet target size in both projections.
once("document.head.append(css);","if(ui03)css.textContent+='\\n'+[prefix+'[data-ui01c-panel=\"dock\"] #cz-dock #b5-dock-content #cz-2d-dock #b9-magnet-toggle,'+prefix+'[data-ui01c-panel=\"dock\"] #cz-dock #b5-dock-content #cz-3d-dock #astral-02cy-magnet{min-height:44px!important;flex-shrink:0!important;box-sizing:border-box!important}'].join('\\n');document.head.append(css);");
// UI04: opt-in UFO menu mode, reuse the existing coordinator.
const ufoMode="(ui03&&new URLSearchParams(location.search).get('ui04')==='1'&&new URLSearchParams(location.search).get('astralAloitus')==='ufo-nouto')";
once("new URLSearchParams(location.search).get('sharkTest')!=='1'","(new URLSearchParams(location.search).get('sharkTest')!=='1'&&!(new URLSearchParams(location.search).get('uiTest')==='1'&&new URLSearchParams(location.search).get('ui04')==='1'&&new URLSearchParams(location.search).get('astralAloitus')==='ufo-nouto'))");
once("return !!$('sh01e-dock')&&!compact();","return "+ufoMode+"||!!$('sh01e-dock')&&!compact();");
once("back.textContent=tr('Palaa haitestiin','Return to shark test');back.onclick=returnToShark;","back.textContent="+ufoMode+"?tr('Sulje valikot','Close menus'):tr('Palaa haitestiin','Return to shark test');back.onclick="+ufoMode+"?finish:returnToShark;");
// UI04b: collapse the existing launcher, not the camera or scene.
once("back.type='button';","back.type='button';if("+ufoMode+")back.id='ui04-menu-toggle';");
once("function finish(){","let ui04Collapsed=false;function finish(){");
once("back.onclick="+ufoMode+"?finish:returnToShark;","back.onclick="+ufoMode+"?()=>{finish();ui04Collapsed=!ui04Collapsed;schedule();}:returnToShark;");
once("const now=menuMode();","if("+ufoMode+"){bar.classList.toggle('ui04-collapsed',ui04Collapsed);back.textContent=ui04Collapsed?tr('Valikko','Menu'):tr('Sulje valikot','Close menus');back.setAttribute('aria-expanded',String(!ui04Collapsed));}const now=menuMode();");
once("document.head.append(css);","if("+ufoMode+")css.textContent+='\\n#ui01c-bar.ui04-collapsed{width:auto!important;right:auto!important;border-radius:0 0 10px 0!important}#ui01c-bar.ui04-collapsed > :not(#ui04-menu-toggle){display:none!important}';document.head.append(css);");
// UI04b: activate native navigation once the presentation is ready.
once("if(!entered){entered=true;cameraShown=false;closeOthers();mark(null);}","if(!entered){entered=true;cameraShown=false;closeOthers();mark(null);}if("+ufoMode+"&&!ui04CameraInitialized&&$('stage')?.dataset.view==='3d'&&window.AstralCameraControlsD08e?.enable){window.AstralCameraControlsD08e.enable(true);ui04CameraInitialized=true;}");
once("let ui04Collapsed=false;","let ui04Collapsed=false,ui04CameraInitialized=false;");
// UI04b: native UFO follow action already exists inside the UFO panel.
once("document.head.append(css);","if("+ufoMode+")css.textContent+='\\n'+prefix+' #astral-ufo-camera-d17o{display:none!important}';document.head.append(css);");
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
