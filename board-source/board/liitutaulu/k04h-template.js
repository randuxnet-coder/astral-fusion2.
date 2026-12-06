
/* K04h · native XYZ starter library; source model is parametric JSON */
(()=>{'use strict';
if(window.AstralK04h)return;
const en=document.documentElement.lang==='en',tr=(fi,eng)=>en?eng:fi,$=x=>document.getElementById(x);
const DRAFT='astral.3d.draft.02cl.v1',BACKUP='astral.k04h.pretemplate.v1',REOPEN='astral.k04h.open3d.once';
const model={"schema":"astral.scene.export.v1","meta":{"name":"Mustien aukkojen pari","created":"2026-11-19T13:26:01.624Z","sourceVersion":2,"units":"relative","coordinateSystem":"xyz"},"scene":{"planes":[{"id":1,"yaw":-0.12,"pitch":-0.16}],"groups":{"left":{"label":"Kuuma musta aukko","palette":"warm"},"right":{"label":"Kylmä musta aukko","palette":"cool"}},"objects":[{"id":"left-1","group":"left","shape":"ring","plane":1,"center":[-0.6,0.1,-0.1],"radius":0.3152,"segments":32,"color":"#ffb453","lineWidth":0.007,"style":"sphere","locked":true},{"id":"left-2","group":"left","shape":"ring","plane":1,"center":[-0.6,0.1,-0.1],"radius":0.3169,"segments":32,"color":"#fff0aa","lineWidth":0.011,"style":"circle","locked":true},{"id":"left-3","group":"left","shape":"ring","plane":1,"center":[-0.6,0.1,-0.1],"radius":0.3521,"segments":32,"color":"#ffd066","lineWidth":0.006,"style":"circle","locked":true},{"id":"left-4","group":"left","shape":"ring","plane":1,"center":[-0.6,0.1,-0.1],"radius":0.3912,"segments":32,"color":"#ffae43","lineWidth":0.006,"style":"circle","locked":true},{"id":"left-5","group":"left","shape":"ring","plane":1,"center":[-0.6,0.1,-0.1],"radius":0.4347,"segments":32,"color":"#ea722e","lineWidth":0.006,"style":"circle","locked":true},{"id":"left-6","group":"left","shape":"ring","plane":1,"center":[-0.6,0.1,-0.1],"radius":0.4781,"segments":32,"color":"#9d4129","lineWidth":0.006,"style":"circle","locked":true},{"id":"right-1","group":"right","shape":"ring","plane":1,"center":[0.6,-0.1,0.2],"radius":0.3134,"segments":32,"color":"#8cdbff","lineWidth":0.007,"style":"sphere","locked":true},{"id":"right-2","group":"right","shape":"ring","plane":1,"center":[0.6,-0.1,0.2],"radius":0.2071,"segments":32,"color":"#d2faff","lineWidth":0.011,"style":"circle","locked":true},{"id":"right-3","group":"right","shape":"ring","plane":1,"center":[0.6,-0.1,0.2],"radius":0.2329,"segments":32,"color":"#8be8ff","lineWidth":0.006,"style":"circle","locked":true},{"id":"right-4","group":"right","shape":"ring","plane":1,"center":[0.6,-0.1,0.2],"radius":0.2579,"segments":32,"color":"#54cbec","lineWidth":0.006,"style":"circle","locked":true},{"id":"right-5","group":"right","shape":"ring","plane":1,"center":[0.6,-0.1,0.2],"radius":0.2842,"segments":32,"color":"#3588bb","lineWidth":0.006,"style":"circle","locked":true},{"id":"right-6","group":"right","shape":"ring","plane":1,"center":[0.6,-0.1,0.2],"radius":0.3163,"segments":32,"color":"#28567d","lineWidth":0.006,"style":"circle","locked":true}]}};
function valid(){const ids=new Set(),groups={left:0,right:0};if(model.schema!=='astral.scene.export.v1'||model.scene.objects.length!==12)return false;
for(const o of model.scene.objects){if(ids.has(o.id)||!(o.group in groups)||o.segments!==32||!o.center?.every(Number.isFinite)||o.center.length!==3||!(o.radius>0&&o.radius<10))return false;ids.add(o.id);groups[o.group]++}
return groups.left===6&&groups.right===6}
function makeDraft(){
 if(!valid())throw Error('bad template');
 const p=model.scene.planes[0],cy=Math.cos(p.yaw),sy=Math.sin(p.yaw),cp=Math.cos(p.pitch),sp=Math.sin(p.pitch);
 const strokes=model.scene.objects.map(o=>{
 const pts=Array.from({length:o.segments},(_,i)=>{const a=2*Math.PI*i/o.segments,x=o.radius*Math.cos(a),y=o.radius*Math.sin(a);
 return [o.center[0]+x*cy+y*sp*sy,o.center[1]+y*cp,o.center[2]-x*sy+y*sp*cy]});
 return {plane:1,points:pts,edges:pts.map((_,i)=>[i,(i+1)%pts.length]),color:o.color,width:o.lineWidth,shape:o.style,locked:true,
 libraryModel:'black-hole-pair-v1',_n3:o.group==='left'?'k04h-hole-a':'k04h-hole-b',sourceId:o.id};
 });
 return {version:1,planes:JSON.parse(JSON.stringify(model.scene.planes)),strokes};
}
let panel,open;
function notice(s){const e=$('k04h-note');if(e)e.textContent=s}
function start(modelName=''){
 const generator=modelName==='tower'?window.AstralSkin.tower:modelName==='channel'?window.AstralSkin.uSample:null;
 const before=localStorage.getItem(DRAFT),oldBackup=localStorage.getItem(BACKUP);
 let item;try{item=before&&JSON.parse(before)}catch{}
 if(item?.strokes?.length&&!confirm(generator?tr('Tallennetaanko nykyinen luonnos palautettavaksi ja avataanko valittu malli?','Save the current draft for restore and open the selected model?'):tr('Tallennetaanko nykyinen 3D-luonnos palautuspisteeksi ja avataanko Mustien aukkojen pari?','Save existing 3D draft as a restore point and open Black-hole pair?')))return false;
 try{if(before!==null)localStorage.setItem(BACKUP,before);localStorage.setItem(DRAFT,JSON.stringify(generator?{version:1,planes:[{id:1,yaw:.42,pitch:-.08}],strokes:generator(en).map(part=>({...part,plane:1}))}:makeDraft()));sessionStorage.setItem(REOPEN,'1')}
 catch(e){try{if(before===null)localStorage.removeItem(DRAFT);else localStorage.setItem(DRAFT,before);
 if(oldBackup===null)localStorage.removeItem(BACKUP);else localStorage.setItem(BACKUP,oldBackup)}catch(_){}
 notice(tr('Tallennus epäonnistui; aiempi piirros säilyy.','Save failed; existing drawing retained.'));return false}
 location.reload();return true;
}
function restore(){
 const old=localStorage.getItem(BACKUP);
 if(!old)return false;
 if(!confirm(tr('Palautetaanko aiempi 3D-luonnos?','Restore the previous 3D draft?')))return false;
 try{const v=JSON.parse(old);if(v?.version!==1||!Array.isArray(v.planes)||!Array.isArray(v.strokes))return false;
 localStorage.setItem(DRAFT,old);localStorage.removeItem(BACKUP);sessionStorage.setItem(REOPEN,'1')}
 catch(e){notice(tr('Palautuspiste on virheellinen.','Invalid restore point.'));return false}
 location.reload();return true;
}
function install(){
 if($('k04h-toggle'))return true;
 const stage=$('stage'),choice=$('board-3d-choice');if(!stage||!choice)return false;
 const css=document.createElement('style');css.textContent=[
 '#k04h-panel[hidden],#k04h-restore[hidden]{display:none!important}',
 '#k04h-panel{position:absolute;z-index:86;top:calc(14.5% + 43px);left:5.5%;width:min(340px,89%);max-height:68dvh;overflow:auto;padding:12px;border:1px solid #d6b77a;border-radius:12px;background:#122238fa;color:#ffefd0;box-shadow:0 6px 24px #000c;font:13px/1.45 system-ui}',
 '#k04h-panel h2{font-size:15px;margin:0 0 8px}',
 '#k04h-panel button{min-height:39px;min-width:135px!important;width:auto!important;max-width:100%!important;white-space:normal!important;background:#27425d;color:#ffefcb;border:1px solid #bea879;border-radius:9px;margin:5px 4px 5px 0;padding:7px 10px}',
 '#k04h-panel p{margin:6px 0 9px}#k04h-panel a{color:#bce9ff}',
 '#k04h-model{border:1px solid #7898ba;border-radius:9px;padding:9px}',
 '@media(max-height:420px){#k04h-panel{max-height:55dvh}}'].join('');
 document.head.append(css);
 open=document.createElement('button');open.type='button';open.id='k04h-toggle';open.textContent=tr('Mallit','Models');
 open.setAttribute('aria-controls','k04h-panel');open.setAttribute('aria-expanded','false');choice.append(open);
 panel=document.createElement('section');panel.id='k04h-panel';panel.hidden=true;
 panel.setAttribute('aria-label',tr('Valittavat aloitusmallit','Selectable starter models'));
 const h=document.createElement('h2');h.textContent=tr('3D-aloitusmallit','3D starting models');
 const item=document.createElement('div');item.id='k04h-model';
 const name=document.createElement('strong');name.textContent=tr('Mustien aukkojen pari','Black-hole pair');
 const description=document.createElement('p');description.textContent=tr('2 XYZ-ryhmää · 12 objektia · 3 magneettiankkuria/objekti.','2 XYZ groups · 12 objects · 3 magnetic anchors per object.');
 const begin=document.createElement('button');begin.type='button';begin.id='k04h-start';begin.textContent=tr('Aloita tästä mallista','Start from this model');begin.onclick=()=>start();
 item.append(name,description,begin);
 const back=document.createElement('button');back.type='button';back.id='k04h-restore';back.textContent=tr('Palauta edellinen luonnos','Restore previous draft');back.onclick=restore;
 const link=document.createElement('a');link.href='./astral-black-hole-pair.json';link.download='astral-black-hole-pair.json';link.textContent=tr('Mallin JSON-kuvaus','Model JSON');
 const close=document.createElement('button');close.type='button';close.textContent=tr('Sulje','Close');close.onclick=()=>{panel.hidden=true;open.setAttribute('aria-expanded','false')};
 const note=document.createElement('p');note.id='k04h-note';note.setAttribute('role','status');note.textContent=tr('Muistitaulu-arkistoa ja muita osioita ei muuteta.','Memory archive and other sections are untouched.');
 const tower=document.createElement('button');tower.type='button';tower.textContent=tr('Burj Khalifa · lasijulkisivu','Burj Khalifa · glass facade');tower.onclick=()=>start('tower');
 const channel=document.createElement('button');channel.type='button';channel.textContent=tr('U-profiili · kovera pinta','U-channel · concave skin');channel.onclick=()=>start('channel');
 const surface=document.createElement('details'),summary=document.createElement('summary');
 summary.textContent=tr('Nahka · sovita pinta','Skin · fit surface');surface.append(summary,channel);
 const editor=document.createElement('div');
 const pick=document.createElement('select');pick.setAttribute('aria-label',tr('Nahan kohde','Skin target'));
 const message=document.createElement('p');message.textContent=tr('Avaa malli tai piirrä kohde ensin.','Open a model or draw an object first.');
 const actions=[];
 editor.append(pick,message);surface.append(editor);
 function refreshTargets(){
  const names=window.AstralSkinEditor?.objects()||[];
  pick.replaceChildren(new Option(tr('Kaikki osat','All parts')+' ('+names.length+')','-1'));
  names.forEach((name,i)=>pick.add(new Option(name,String(i))));
  message.hidden=names.length>0;
  for(const button of actions)button.disabled=!names.length;
 }
 surface.addEventListener('toggle',()=>{if(surface.open)refreshTargets()});
 const dialog=document.createElement('dialog');
 dialog.id='astral-skin-dialog';dialog.setAttribute('aria-label',tr('Nahka','Skin'));
 const title=document.createElement('strong');title.textContent=tr('Nahka','Skin');dialog.append(title);
 dialog.style.cssText='position:fixed;inset:auto 0 max(6px,env(safe-area-inset-bottom));box-sizing:border-box;width:min(94vw,400px);max-height:75dvh;overflow:auto;margin:auto;padding:12px;border-radius:12px;border:1px solid #bea879;background:#152b40;color:#ffefd0';
 const style=document.createElement('style');style.textContent='#astral-skin-dialog button,#astral-skin-dialog select{min-height:44px;margin:4px 2px;padding:6px 9px;border:1px solid #aa9977;border-radius:8px;color:#fff4da;background:#29465e}#astral-skin-dialog select{display:block;width:100%}#astral-skin-dialog::backdrop{background:#0a152680}';document.head.append(style);
 document.body.append(dialog);
 document.addEventListener('astral-open-skin',()=>{
  if(dialog.open)return;
  refreshTargets();dialog.append(editor);dialog.showModal();
 });
 dialog.addEventListener('close',()=>surface.append(editor));
 for(const [kind,fi,eng] of [['solid','Yhtenäinen nahka','Solid skin'],['glass','Lasipinta','Glass skin'],[null,'Poista nahka','Remove skin']]){
  const b=document.createElement('button');b.type='button';b.textContent=tr(fi,eng);b.onclick=()=>{
   if(!window.AstralSkinEditor)return;
   const i=Number(pick.value);if(i>=0)window.AstralSkinEditor.select(i);
   window.AstralSkinEditor.apply(kind,i===-1);
   if(dialog.open)dialog.close();else open.click();
  };editor.append(b);actions.push(b);
 }
 const dragon=document.createElement('button');
 dragon.type='button';dragon.id='astral-d01-add';dragon.textContent=tr('Lisää lohikäärme','Add dragon');
 dragon.onclick=()=>{if(window.astralInsertDragon()){panel.hidden=true;open.setAttribute('aria-expanded','false')}};
 panel.append(h,dragon,tower,surface,item,back,document.createElement('hr'),link,document.createElement('br'),close,note);stage.append(panel);
 open.onclick=()=>{
 const opening=panel.hidden;
 if(opening){
  for(const [buttonId,panelId] of [['astral-d16s-toggle','astral-d16s-panel'],['astral-d16r-toggle','astral-d16r-panel']]){
   const button=$(buttonId),other=$(panelId);if(button&&other&&!other.hidden)button.click();
  }
  const animationToggle=$('astral-d16r-toggle'),animationPanel=$('astral-d16r-panel');
  if(animationToggle&&animationPanel&&!animationPanel.hidden)animationToggle.click();
  const texture=$('d17tb-character-textures');if(texture)texture.style.display='none';
 }
 panel.hidden=!panel.hidden;open.setAttribute('aria-expanded',String(!panel.hidden));back.hidden=!localStorage.getItem(BACKUP);
};
 for(const type of ['pointerdown','pointerup','click'])panel.addEventListener(type,e=>e.stopPropagation());
 back.hidden=!localStorage.getItem(BACKUP);
 return true;
}
let tick=0;const interval=setInterval(()=>{if(install()||++tick>30)clearInterval(interval)},150);install();
try{if(sessionStorage.getItem(REOPEN)==='1'){sessionStorage.removeItem(REOPEN);let n=0;const timer=setInterval(()=>{
 const t=$('board-3d-toggle');if($('stage')?.dataset.view==='3d'||++n>25){clearInterval(timer);return}
 if(t){t.click();clearInterval(timer)}
},200)}}catch(_){}
window.AstralK04h=Object.freeze({version:'K04h',valid,preview:makeDraft,start,restore,status:()=>({ready:!!$('k04h-start'),backup:!!localStorage.getItem(BACKUP),
 objects:(()=>{try{return JSON.parse(localStorage.getItem(DRAFT)||'{}').strokes?.length||0}catch{return 0}})()})});
})();
/* Astral K054A – 2D/3D shared workspace clean, confirmation and rollback. */
;(()=>{'use strict';
if(window.AstralK054A)return;
const en=document.documentElement.lang==='en',tr=(fi,eng)=>en?eng:fi;
const BACK='astral.k054.before-clear.v1',TWO='astral.liitutaulu.luonnos2d.v1',THREE='astral.3d.draft.02cl.v1';
const keys=[TWO,THREE,'astral.liitutaulu.note.v1','astral.liitutaulu.pinnat.xyz.v1',
'astral.liitutaulu.surfaceDrawings.v1','astral.liitutaulu.xyz-objects.v1',
'astral.liitutaulu.xyz-bridge.v1','astral.liitutaulu.shared.bridge.v1',
'astral.liitutaulu.magnet2d.v1','astral.liitutaulu.shapes2d.v1',
'astral.liitutaulu.editor-anchors2d.v1','astral.k04o.pose.v1',
'astral.k04t.surface-textures.v1','astral.k04w.project.v1',
'astral.chalkboard.b4.hidePublished.v1'];
let modal=null,status=null,installed=false;
function read(){return Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)]))}
function write(values){for(const k of keys){const v=values[k];if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,v)}}
function hasWork(values){
 try{const a=JSON.parse(values[TWO]||'[]'),b=JSON.parse(values[THREE]||'null');
 if(a?.length||b?.strokes?.length)return true;
 }catch(_){return true}
 return keys.some(k=>![TWO,THREE,'astral.chalkboard.b4.hidePublished.v1'].includes(k)&&!!values[k]&&values[k]!=='[]');
}
function say(v){if(status)status.textContent=v}
function snapshot(){
 const values=read();
 try{const d=window.AstralChalkboard02BO?.getDraft?.();if(Array.isArray(d))values[TWO]=JSON.stringify(d)}catch(_){}
 return {version:1,when:new Date().toISOString(),values}
}
function clear(saveName){
 let copy=null;
 try{
  copy=snapshot();const raw=JSON.stringify(copy);
  if(raw.length>1800000)throw Error(tr('Työ on suuri. Vie se ensin JSON-tiedostoksi.','Workspace too large; export JSON first.'));
  localStorage.setItem(BACK,raw); // No changes to active work before backup succeeds.
  if(saveName!==null){
   if(!window.AstralMuistitaulu?.save?.(saveName))throw Error(tr('Muistitaulun tallennus epäonnistui.','Memory save failed.'));
  }
  window.AstralChalkboard02BO?.restoreDraft?.([]);
  for(const k of keys)localStorage.removeItem(k);
  localStorage.setItem(TWO,'[]');
  localStorage.setItem('astral.chalkboard.b4.hidePublished.v1','1');
  modal?.close();
  location.assign(new URL('./index.html',location.href).href); // Drops auto-open puppet/print query parameters.
  return true;
 }catch(err){if(copy)try{write(copy.values)}catch(_){};say(tr('Tyhjennys peruttiin: ','Clear aborted: ')+err.message);return false}
}
function restore(){
 try{
  const raw=localStorage.getItem(BACK);
  if(!raw)throw Error(tr('Palautuskopiota ei löydy.','No rollback available.'));
  const data=JSON.parse(raw);
  if(data.version!==1||keys.some(k=>!Object.hasOwn(data.values||{},k)))throw Error('Invalid backup');
  if(hasWork(read())&&!confirm(tr('Korvataanko nykyinen aktiivinen työ palautuksella?','Replace active work with the backup?')))return false;
  const previous=read();
  try{write(data.values)}catch(err){write(previous);throw err}
  localStorage.removeItem(BACK);modal?.close();location.assign(new URL('./index.html',location.href).href);
  return true;
 }catch(err){say(tr('Palautus epäonnistui: ','Restore failed: ')+err.message);return false}
}
function ask(){
 if(!modal)return;
 modal.querySelector('#k054-restore').hidden=!localStorage.getItem(BACK);
 say(hasWork(read())?tr('Haluatko tallentaa työn ennen tyhjentämistä?','Save before clearing?'):
 tr('Aktiivinen työ on jo tyhjä.','Workspace already empty.'));
 modal.showModal();
}
function install(){
 if(installed)return true;
 const dock=document.getElementById('cz-dock'),toggle=document.getElementById('b5-dock-toggle');
 if(!dock||!toggle||!document.body)return false;
 const style=document.createElement('style');style.id='k054a-style';
 style.textContent=[
 '#cz-dock #k054-clear{position:absolute!important;top:3px!important;right:5px!important;z-index:8!important;width:93px!important;min-width:93px!important;max-width:93px!important;height:34px!important;min-height:34px!important;font:650 12px system-ui!important;padding:3px!important;background:#43536c!important;border:1px solid #dfbc82!important;border-radius:8px!important;color:#fff2db!important}',
 '#cz-dock #b5-dock-toggle{padding-right:100px!important;text-align:left!important}',
 '#k054-dialog{color-scheme:dark;background:#101f34;color:#f8eccd;border:1px solid #c9ae78;border-radius:12px;width:min(92vw,420px);max-height:80dvh;overflow:auto;padding:15px;z-index:999999;font:14px/1.45 system-ui}',
 '#k054-dialog::backdrop{background:#020816bd}',
 '#k054-dialog .k054-actions{display:grid;gap:8px;margin-top:12px}',
 '#k054-dialog button{min-height:43px;background:#243951;color:#fce8c6;border:1px solid #9e9c91;border-radius:9px;font:600 13px system-ui;touch-action:manipulation;padding:9px}',
 '#k054-dialog input{width:100%;min-height:42px;background:#1a2b43;color:white;border:1px solid #9cacbb;border-radius:8px;padding:8px}',
 '#k054-dialog [hidden]{display:none!important}'
 ].join('\n');document.head.append(style);
 const trigger=document.createElement('button');trigger.type='button';trigger.id='k054-clear';trigger.textContent=tr('Tyhjennä','Clear');trigger.addEventListener('click',ask);dock.append(trigger);
 modal=document.createElement('dialog');modal.id='k054-dialog';modal.setAttribute('aria-label',tr('Uusi puhdas työ','Clean workspace'));
 const header=document.createElement('h3');header.textContent=tr('Tyhjennä molemmat taulut','Clear both boards');
 const note=document.createElement('p');note.textContent=tr('Molempien näkymien aktiiviset piirrokset, pinnat ja magneetit tyhjennetään. Muistitaulun vanhat tallenteet, kirjasto ja julkaistut merkinnät säilyvät.','Active drawings, surfaces and magnets are cleared. Existing Memory saves, library and published marks remain.');
 const name=document.createElement('input');name.maxLength=70;name.setAttribute('aria-label',tr('Muistitaulun nimi','Memory save name'));name.value=tr('Työ ennen tyhjennystä','Work before clearing');
 const actions=document.createElement('div');actions.className='k054-actions';
 const btn=(id,label,fn)=>{const b=document.createElement('button');b.type='button';b.id=id;b.textContent=label;b.addEventListener('click',fn);actions.append(b);return b};
 btn('k054-save',tr('Tallenna Muistitauluun ja tyhjennä','Save to Memory and clear'),()=>clear(name.value.trim()||tr('Työ ennen tyhjennystä','Work before clearing')));
 btn('k054-skip',tr('Tyhjennä tallentamatta Muistitauluun','Clear without Memory save'),()=>clear(null));
 btn('k054-restore',tr('Palauta edellinen työ','Restore previous work'),restore);
 btn('k054-cancel',tr('Peruuta','Cancel'),()=>modal.close());
 status=document.createElement('p');status.setAttribute('role','status');
 modal.append(header,note,name,actions,status);document.body.append(modal);
 installed=true;return true;
}
window.AstralK054A=Object.freeze({version:'K054A',clear,restore,snapshot,ask,hasWork,keys:keys.slice(),status:()=>({installed,rollback:!!localStorage.getItem(BACK)})});
const ready=()=>{if(install())return;const mo=new MutationObserver(()=>{if(install())mo.disconnect()});mo.observe(document.body,{childList:true,subtree:true})};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();

/* Astral K054B – persistent shared last tool, visible in both work modes. */
;(()=>{'use strict';
if(window.AstralK054B)return;
const en=document.documentElement.lang==='en',tr=(fi,eng)=>en?eng:fi;
const KEY='astral.k054.last-tools.v1',allowed=['free','line','erase','magnet'];
const names={free:tr('Piirrä','Draw'),line:tr('Viiva','Line'),erase:tr('Pyyhi','Erase'),magnet:tr('Magneetti','Magnet')};
let history=['line'],dock=null,last=null,menu=null,timer=null,skipClick=false;
try{const a=JSON.parse(localStorage.getItem(KEY)||'[]');if(Array.isArray(a))history=[...new Set(a.filter(x=>allowed.includes(x)))].slice(0,5)}catch(_){}
if(!history.length)history=['line'];
const is3=()=>document.getElementById('board-3d-toggle')?.getAttribute('aria-pressed')==='true';
const tap=id=>{const b=document.getElementById(id);if(!b||b.disabled)return false;b.click();return true};
function remember(tool){if(!allowed.includes(tool))return false;history=[tool,...history.filter(x=>x!==tool)].slice(0,5);
 try{localStorage.setItem(KEY,JSON.stringify(history))}catch(_){}update();return true}
function activate(tool){
 if(!allowed.includes(tool))return false;
 let ok=false;
 if(is3())ok=tap(({free:'cz-free',line:'cz-line',erase:'cz-erase',magnet:'astral-02cy-magnet'})[tool]);
 else if(tool==='free'||tool==='line'){
  if(window.AstralChalkboardB5?.getEraser?.())window.AstralChalkboardB5.setEraser(false);
  ok=tap('finger');
 }else if(tool==='erase'){
  ok=window.AstralChalkboardB5?.getEraser?.()||tap('b5-2d-erase');
 }else if(tool==='magnet'){
  const api=window.AstralChalkboardB9;if(api?.toggle){api.toggle();ok=true}
 }
 if(ok)remember(tool);
 return!!ok;
}
function menuBuild(){
 if(!menu)return;menu.replaceChildren();
 for(const tool of history){const b=document.createElement('button');b.type='button';b.textContent=names[tool];b.addEventListener('click',()=>{activate(tool);menu.hidden=true});menu.append(b)}
}
function update(){if(!last)return;last.textContent='↶ '+names[history[0]];last.title=tr('Viimeisin työkalu: pitkä painallus näyttää historian','Last tool: long press shows history');
 last.setAttribute('aria-label',tr('Viimeisin työkalu: ','Last tool: ')+names[history[0]]);
 if(menu&&!menu.hidden)menuBuild();
}
function button(parent,id,fi,enText,fn){
 const b=document.createElement('button');b.type='button';b.id=id;b.textContent=tr(fi,enText);b.addEventListener('click',fn);parent.append(b);return b
}
function install(){
 if(dock)return true;
 const container=document.getElementById('cz-dock'),more=document.getElementById('b5-dock-toggle');
 if(!container||!more)return false;
 const css=document.createElement('style');css.id='k054b-style';
 css.textContent=[
 '#cz-dock.b7-collapsed{height:87px!important;max-height:87px!important;overflow:visible!important}',
 '#cz-dock:not(.b7-collapsed){max-height:min(55dvh,450px)!important}',
 '#cz-dock #b5-dock-toggle{height:39px!important;min-height:39px!important;max-height:39px!important;padding-right:8px!important}',
 '#cz-dock #k054-clear{display:none!important}',
 '#cz-dock #k054-quick{position:relative!important;display:grid!important;grid-template-columns:repeat(6,minmax(0,1fr));min-height:46px!important;gap:3px;padding:3px;background:#11273e;box-sizing:border-box}',
 '#cz-dock #k054-quick button{position:static!important;width:100%!important;min-width:0!important;min-height:39px!important;height:40px!important;padding:2px 1px!important;border:1px solid #bca473!important;border-radius:8px!important;background:#2d4762!important;color:#ffedce!important;font:650 11px/1.16 system-ui!important;white-space:normal!important;touch-action:manipulation}',
 '#cz-dock #k054-quick button:first-child{background:#365775!important;border-color:#f3cd78!important}',
 '#cz-dock #k054-quick #k054-history{position:absolute!important;bottom:47px!important;left:2px!important;width:min(230px,90vw)!important;display:flex!important;flex-direction:column;gap:4px;background:#11253a;border:1px solid #b89a67;border-radius:10px;padding:6px;z-index:99}',
 '#cz-dock #k054-quick #k054-history[hidden]{display:none!important}',
 '#cz-dock #k054-quick #k054-history button{min-height:40px!important;width:100%!important}',
 'body#astral-3d-active #cz-dock #b12e-shared-3d-actions #k051-magnet-toggle{display:inline-flex!important;position:static!important;top:auto!important;right:auto!important;width:auto!important;min-width:72px!important;max-width:180px!important;height:40px!important;min-height:40px!important;margin:0!important}',
 '@media(max-width:390px){#cz-dock #k054-quick button{font-size:10px!important}}'
 ].join('\n');document.head.append(css);
 dock=document.createElement('div');dock.id='k054-quick';
 last=button(dock,'k054-last','↶ Viiva','↶ Line',()=>{if(skipClick){skipClick=false;return}activate(history[0])});
 last.addEventListener('pointerdown',()=>{clearTimeout(timer);timer=setTimeout(()=>{skipClick=true;menuBuild();menu.hidden=false},550)});
 for(const ev of ['pointerup','pointercancel','pointerleave'])last.addEventListener(ev,()=>clearTimeout(timer));
 last.addEventListener('contextmenu',e=>{e.preventDefault();menuBuild();menu.hidden=false});
 button(dock,'k054-magnet','🧲 Magneetti','🧲 Magnet',()=>activate('magnet'));
 button(dock,'k054-skin','Nahka','Skin',()=>document.dispatchEvent(new Event('astral-open-skin')));
 button(dock,'k054-undo','↶ Kumoa','↶ Undo',()=>{if(is3())tap('cz-undo');else window.AstralChalkboardB5?.undo?.()});
 button(dock,'k054-clear-quick','⌫ Tyhjennä','⌫ Clear',()=>window.AstralK054A?.ask?.());
 button(dock,'k054-more','☰ Lisää','☰ More',()=>more.click());
 menu=document.createElement('div');menu.id='k054-history';menu.hidden=true;dock.append(menu);
 more.after(dock);
 const map={'cz-free':'free','cz-line':'line','cz-erase':'erase','b5-3d-erase':'erase','b5-2d-erase':'erase','finger':'free','astral-02cy-magnet':'magnet'};
 document.addEventListener('click',e=>{const b=e.target?.closest?.('button');if(!b||b.closest('#k054-quick'))return;if(map[b.id])remember(map[b.id])},true);
 document.addEventListener('pointerdown',e=>{if(menu&&!menu.hidden&&!dock.contains(e.target))menu.hidden=true},true);
 function adopt(){
  const button=document.getElementById('k051-magnet-toggle'),
    place=document.getElementById('b12e-shared-3d-actions');
  if(!button||!place)return false;
  if(button.parentNode!==place)place.append(button);
  return true;
 }
 if(!adopt()){
  const watcher=new MutationObserver(()=>{if(adopt())watcher.disconnect()});
  watcher.observe(document.body,{subtree:true,childList:true});
 }
 update();return true;
}
window.AstralK054B=Object.freeze({version:'K054B',remember,activate,last:()=>history[0],history:()=>history.slice(),install,status:()=>({installed:!!dock,mode:is3()?'3D':'2D',last:history[0]})});
const ready=()=>{if(install())return;const w=new MutationObserver(()=>{if(install())w.disconnect()});w.observe(document.body,{childList:true,subtree:true})};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();

/* Return to the drawing from the 2D and 3D menus. */
(() => {
 if (document.getElementById("astral-close-menus")) return;
 const close = document.createElement('button');
 close.type = 'button';
 close.id = 'astral-close-menus';
 close.textContent = document.documentElement.lang === 'en' ? '× Close menus' : '× Sulje valikot';
 close.hidden = true;
 const style = document.createElement('style');
 style.textContent = '#astral-close-menus{position:fixed;top:max(6px,env(safe-area-inset-top));right:max(8px,env(safe-area-inset-right));z-index:2147483000;min-height:44px;padding:0 13px;border-radius:10px;border:1px solid #bea879;background:#20384c;color:white;font:600 14px system-ui;touch-action:manipulation}#astral-close-menus[hidden]{display:none!important}';
 document.head.append(style);
 document.body.append(close);
 const panels = [
  ['k054-history'], ['k04m-picker-menu'], ['k04t-image-panel'],
  ['board-3d-more','board-more-toggle'], ['cz-panel','cz-tools'],
  ['sheet','sheet-close'], ['k04h-panel','k04h-toggle'],
  ['k04w-menu','k04w-projects'], ['b5-dock-content','b5-dock-toggle']
 ];
 const byId = id => document.getElementById(id);
 const visible = el => el && !el.hidden && el.getClientRects().length > 0;
 function openPanels() {
  return panels.filter(([id]) => visible(byId(id)));
 }
 function dismiss() {
  if (document.querySelector('dialog[open]')) return;
  const opened = openPanels();
  if (!opened.length) return;
  let focus;
  for (const [id, control] of opened) {
   const panel = byId(id);
   for (const detail of panel.querySelectorAll('details[open]')) detail.open = false;
   const toggle = control && byId(control);
   if (toggle) {
    toggle.click();
    focus = toggle;
   } else panel.hidden = true;
  }
  if (visible(focus)) focus.focus({preventScroll:true});
  sync();
 }
 function sync() {
  const dialog = document.querySelector('dialog[open]');
  if (dialog && !dialog.querySelector('[data-menu-dismiss]')) {
   const button = document.createElement('button');
   button.type = 'button';
   button.dataset.menuDismiss = '1';
   button.textContent = document.documentElement.lang === 'en' ? '× Close' : '× Sulje';
   button.style.cssText = 'position:sticky;top:0;z-index:2;display:block;margin-left:auto;min-height:44px;background:#20384c;color:white';
   button.addEventListener('click', () => dialog.close());
   dialog.prepend(button);
  }
  const hidden = !!dialog || !openPanels().length;
  if (close.hidden !== hidden) close.hidden = hidden;
 }
 close.addEventListener('click', dismiss);
 document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !e.defaultPrevented && !close.hidden) {
   e.preventDefault();
   dismiss();
  }
 });
 let queued = false;
 function schedule() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; sync(); });
 }
 const ids = new Set(panels.map(([id]) => id));
 new MutationObserver(records => {
  if (records.some(r => ids.has(r.target.id) || r.target === document.body ||
      r.target.tagName === 'DIALOG' || (r.type === 'childList' &&
      Array.from(r.addedNodes).some(el => el.nodeType === 1 && (ids.has(el.id) || el.querySelector?.('#k04w-menu,#k04h-panel,#b5-dock-content')))))) schedule();
 }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open','hidden','id','class']});
 document.addEventListener('click',schedule);
 window.addEventListener('resize',schedule);
 sync();
})();
