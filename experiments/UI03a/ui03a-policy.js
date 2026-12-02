/* UI03a: extend the existing UI02a policy; one context owner and one panel owner.
   No geometry, animation, storage or camera mutation. */
(function(root){'use strict';
const priority=Object.freeze({'idle':0,'workspace':10,'object':20,'attachment':30,'route':40,'sequence':40,'shark':40,'camera':50,'draw':50,'joints':50,'maintenance':60,'placement':85,'route-editor':90,'recording':95,'playback':95,'sequence-record':95,'sequence-play':95,'nested-route':100});
const rank=s=>priority[s.context]??10;
const active=s=>rank(s)>=85;
function normalize(s){
 if(!s?.visible)return null;
 const ids=new Set(),actions=[];
 for(const a of s.actions||[]){if(!a||!a.id||!a.label||typeof a.run!=='function')continue;const id=String(a.id);if(ids.has(id))continue;ids.add(id);actions.push({id,label:String(a.label),disabled:!!a.disabled,pressed:!!a.pressed,run:a.run});}
 return {context:String(s.context||''),title:String(s.title||''),actions};
}
// Compatibility with older UI02a, unchanged outside UI03a.
function choose(providers){for(const p of providers){const s=p.read();if(s?.visible)return s;}return null;}
function choosePrioritized(entries,previous=null){
 const found=[],faults=[];
 for(const [id,p] of entries){try{const s=normalize(p.read());if(s&&s.actions.length)found.push({...s,providerId:String(id)});}catch(e){faults.push(String(id));}}
 const transactions=found.filter(active),pool=transactions.length?transactions:found;
 const incumbent=pool.find(s=>s.providerId===previous);
 pool.sort((a,b)=>rank(b)-rank(a)||a.providerId.localeCompare(b.providerId));
 // Preserve an already-owned transaction until its provider explicitly finishes.
 const selected=incumbent&&active(incumbent)?incumbent:incumbent&&rank(incumbent)===rank(pool[0])?incumbent:pool[0];
 return {selected:selected||null,faults,conflicts:transactions.filter(s=>s.providerId!==selected?.providerId).map(s=>s.providerId)};
}
function resolvePanel(opened,requested,current){
 const ids=[...new Set(opened)];if(requested&&ids.includes(requested))return requested;if(current&&ids.includes(current))return current;return ids[0]||null;
}
function signature(s){return JSON.stringify(s?{providerId:s.providerId||'',context:s.context,title:s.title,actions:s.actions.map(({id,label,disabled,pressed})=>({id,label,disabled,pressed}))}:null);}
// MENU-CORE01B: the existing policy now describes the common navigation.
// This is a pure registry and transition policy, NOT a new DOM controller.
// An adapter must verify the live native target before any command runs.
const menuRoots=Object.freeze([
 {id:'camera',fi:'Kamera',en:'Camera'},
 {id:'models',fi:'Mallit',en:'Models'},
 {id:'edit',fi:'Muokkaa',en:'Edit'},
 {id:'animate',fi:'Animoi',en:'Animate'},
 {id:'presets',fi:'Esiasetukset',en:'Presets'}
].map(Object.freeze));
const projectRoot=Object.freeze({id:'project',fi:'Projekti',en:'Project'});
const menuRows=Object.freeze([
 ['camera.free','camera','navigation','Vapaa kamera','Free camera','astral-camera-nav-toggle','setting'],
 ['camera.views','camera','navigation','Katselusuunnat','View directions','astral-architect-toggle-d14n','panel'],
 ['camera.eyes','camera','follow','Hahmon näkökulma','Character view','astral-eye-toggle-d14a','setting'],
 ['camera.find','camera','follow','Valitse hahmo','Select character','astral-rabbit-eye-finder-d14f','panel'],
 ['camera.pivot','camera','navigation','Näytä / piilota keskus','Show / hide pivot','AstralPivotVisibility01','setting'],
 ['models.character','models','library','Lisää hahmo','Add character','AstralAnimator.openCharacterLibrary','panel'],
 ['camera.gyro','camera','navigation','Gyroskooppi','Gyroscope','cz-gyro','setting'],
 ['camera.zoomIn','camera','navigation','Lähennä','Zoom in','cz-zoom-in','setting'],
 ['camera.zoomOut','camera','navigation','Loitonna','Zoom out','cz-zoom-out','setting'],
 ['camera.reset','camera','navigation','Palauta kamera','Reset camera','AstralCameraControlsD08e.reset','setting'],
 ['camera.fullscreen','camera','navigation','Kokonäyttö','Fullscreen','document.documentElement.requestFullscreen','setting'],
 ['models.library','models','library','Mallikirjasto','Model library','k04h-toggle','panel'],
 ['models.rooms','models','library','Huoneet ja kalusteet','Rooms and furniture','astral-d16b-launch','panel'],
 ['models.outfits','models','appearance','Asusteet','Outfits','astral-d16s-toggle','panel'],
 ['models.import3mf','models','library','Tuo 3MF','Import 3MF','astral-3mf-import','command'],
 ['edit.select','edit','tools','Valitse','Select','k055p-pick-from-canvas','edit'],
 ['edit.draw','edit','tools','Piirrä','Draw','cz-turn','edit'],
 ['edit.native','edit','tools','Muokkaustyökalut','Editing tools','cz-tools','panel'],
 ['edit.magnet','edit','geometry','Magneetti','Magnet','astral-02cy-magnet','panel'],
 ['edit.group','edit','geometry','Ryhmä','Group','k055o-group-button','panel'],
 ['edit.joints','edit','geometry','Nivelet','Joints','k055g-joints','panel'],
 ['edit.transform','edit','geometry','XYZ-muunnos','XYZ transform','k055n-transform','panel'],
 ['edit.explode','edit','geometry','Räjäytyskuva','Exploded view','k055g-explode','panel'],
 ['maintenance.return','edit','maintenance','Palauta','Return','AstralProjectLibraryD16ZK.returnMaintenanceNative','command'],
 ['maintenance.cancel','edit','maintenance','Peruuta','Cancel','AstralProjectLibraryD16ZK.cancelMaintenanceNative','command'],
 ['maintenance.root','edit','maintenance','Päänäkymään','Main view','AstralProjectLibraryD16ZK.returnCleanMaintenanceRoot','command'],
 ['maintenance.enter','edit','maintenance','Huoltoon','Enter maintenance','AstralProjectLibraryD16ZK.enterUfoMaintenance','command'],
 ['maintenance.nested','edit','maintenance','Alihuoltoon','Enter nested maintenance','AstralProjectLibraryD16ZK.enterNativePartMaintenance','command'],
 ['edit.undo','edit','history','Kumoa','Undo','cz-undo','command'],
 ['edit.redo','edit','history','Tee uudelleen','Redo','cz-redo','command'],
 ['edit.free','edit','tools','Vapaa piirto','Freehand','cz-free','edit'],
 ['edit.line','edit','tools','Suora viiva','Straight line','cz-line','edit'],
 ['edit.erase','edit','tools','Pyyhi kohde','Erase object','cz-erase','edit'],
 ['edit.light','edit','world','Valo ja varjot','Light and shadows','astral-light-quick-d14i','panel'],
 ['animate.browser','animate','motion','Liikkeet ja temput','Motion and tricks','astral-d16r-toggle','panel'],
 ['animate.workspace','animate','timeline','Animaatiotyötila','Animation workspace','astral-animate-switch','panel'],
 ['animate.tracks','animate','timeline','Aikajana','Timeline','astral-anim-tab-tracks','panel'],
 ['animate.route','animate','motion','Reitit','Routes','astral-anim-tab-route','panel'],
 ['animate.sequence','animate','timeline','Kohtausketju','Sequence','astral-anim-tab-sequence','panel'],
 ['animate.presentation','animate','playback','Esitystila','Presentation mode','astral-d16d-open','command'],
 ['presets.library','presets','catalog','Valmiit kokonaisuudet','Preset collection','astral-preset-toggle','panel'],
 ['project.library','project','files','Omat projektit','My projects','astral-d16zk-project-library','panel'],
 ['project.save','project','files','Tallenna projekti','Save project','astral-d16zk-save','command'],
 ['project.import','project','files','Tuo projekti','Import project','astral-d16zk-import','command'],
 ['project.recover','project','files','Palauta edellinen työ','Recover previous work','astral-d16zk-recover','command'],
 ['project.clear','project','files','Tyhjennä työ','Clear workspace','k054-clear','command']
].map(([id,root,group,fi,en,target,kind])=>Object.freeze({id,root,group,fi,en,target,kind,verified:false})));
const menuById=new Map(menuRows.map(row=>[row.id,row]));
const rootIds=new Set([...menuRoots,projectRoot].map(r=>r.id));
function menuEntries(root){return menuRows.filter(r=>r.root===root);}
function menuCommand(id){return menuById.get(id)||null;}
// State is a navigation description only. The existing native tool and
// transaction owners remain authoritative. Never commit or cancel here.
function menuTransition(state,event,context={}){
 const current=rootIds.has(state?.panel)?state.panel:null;
 const prior={panel:current,group:current?state?.group||null:null};
 if(!event||!['toggle','open','close','back','group'].includes(event.type))return {ok:false,reason:'invalid-event',state:prior};
 if(context.modalOpen)return {ok:false,reason:'modal-open',state:prior};
 if(event.type==='group'){
  if(!current||!menuEntries(current).some(r=>r.group===event.group))return {ok:false,reason:'invalid-group',state:prior};
  return {ok:true,state:{panel:current,group:event.group}};
 }
 if(event.type==='back'&&prior.group)return {ok:true,state:{panel:current,group:null}};
 let next=event.type==='close'||event.type==='back'?null:event.root;
 if(next!==null&&!rootIds.has(next))return {ok:false,reason:'invalid-root',state:prior};
 if(event.type==='toggle'&&next===current)next=null;
 // Closing or switching a transaction's panel requires its actual owner
 // to finish/cancel first. No silent discard and no synthetic click.
 if(next!==current&&context.transaction)return {ok:false,reason:'finish-transaction',state:prior};
 return {ok:true,state:{panel:next,group:next===current?prior.group:null}};
}
function menuCommandPermission(id,context={}){
 const cmd=menuCommand(id);
 if(!cmd)return {ok:false,reason:'unknown-command'};
 if(context.modalOpen)return {ok:false,reason:'modal-open'};
 if(context.transaction)return {ok:false,reason:'finish-transaction'};
 if(context.targetReady!==true)return {ok:false,reason:'native-target-unavailable'};
 if(context.playing&&cmd.kind==='edit')return {ok:false,reason:'pause-playback'};
 return {ok:true,command:cmd};
}
root.AstralQuickPolicyUI02a=Object.freeze({choose,normalize,signature,choosePrioritized,resolvePanel,priority,menuRoots,projectRoot,menuEntries,menuCommand,menuTransition,menuCommandPermission,version:'UI03a'});
})(typeof window==='undefined'?globalThis:window);
