/* Astral D16ZK · paikallinen projektikirjasto
   Snapshots use the existing native editor and animation state, never a second engine. */
(()=>{'use strict';
if(window.AstralProjectLibraryD16ZK)return;
const tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
const BASE_KEYS=Object.freeze([
 'astral.3d.draft.02cl.v1',
 'astral.animation.scene.d05a.v1',
 'astral.d16l.character.v1',
 'astral.liitutaulu.local-draft.v1',
 'astral.liitutaulu.luonnos2d.v1',
 'astral.liitutaulu.xyz-objects.v1'
]);
const EXTRA_KEYS=Object.freeze(["astral.d16s.outfit.v1","astral.d16t.skin.v1","astral.d16u.facehair.v1","astral.d16v.magician.v1","astral.wizard.house.d15c.v1","astral.house.layout.d16j.v1","astral.house.links.d16c.v1","astral.house.objects.d16b.v1","astral.d16k.structure.v1","astral.terrain.d14b.v1","astral.terrain.xyz.v1","astral.lighting.d14i.v1","astral.excavation.d14e.v1","astral.liitutaulu.pinnat.xyz.v1","astral.liitutaulu.surfaceDrawings.v1","astral.character.library.rabbit.v1","astral.character.library.fox.v1","astral.character.library.snake.v1","astral.character.texture.library.v1"]);
const KEYS=Object.freeze([...BASE_KEYS,...EXTRA_KEYS]);
const INDEX='astral.project.library.d16zk.index.v1';
const PREFIX='astral.project.library.d16zk.item.';
const RECOVERY='astral.project.library.d16zk.previous';
const SCHEMA='astral.project.scene.d16zk.v1';
// IndexedDB project count guard; live localStorage payload guards remain separate.
const MAX_ITEMS=8,MAX_INDEX_ITEMS=128,MAX_VALUE=1700000,MAX_TOTAL=1950000;
const textSafe=(v,max=56)=>String(v||'').trim().slice(0,max);
const clone=obj=>JSON.parse(JSON.stringify(obj));
let panel=null,notice=null,projectList=null,projectName=null,backup=null;
function readIndex(){
 const raw=localStorage.getItem(INDEX);
 if(!raw)return [];
 const v=JSON.parse(raw);
 if(v?.version!==1||!Array.isArray(v.items)||v.items.length>MAX_INDEX_ITEMS)throw Error('invalid-library-index');
 const ids=new Set();
 return v.items.map(x=>{
  if(!x||typeof x.id!=='string'||!/^[a-z0-9-]{5,44}$/.test(x.id)||ids.has(x.id))throw Error('invalid-item');
  ids.add(x.id);
  return{id:x.id,name:textSafe(x.name),created:String(x.created||'')};
 });
}
function snapshot(){
 const state={};
 for(const k of KEYS)state[k]=localStorage.getItem(k);
 return state;
}
function validate(packet){
 if(!packet||typeof packet!=='object'||Array.isArray(packet)||packet.schema!==SCHEMA
   ||!packet.state||typeof packet.state!=='object'||Array.isArray(packet.state))throw Error('schema');
 const keys=Object.keys(packet.state);
 if(keys.length<BASE_KEYS.length||BASE_KEYS.some(k=>!keys.includes(k))||keys.some(k=>!KEYS.includes(k)))throw Error('keys');
 let size=0,contains=false;
 const state={};
 for(const key of keys){
  const raw=packet.state[key];
  if(raw!==null&&(typeof raw!=='string'||raw.length>MAX_VALUE))throw Error('data-type');
  if(raw!==null){size+=raw.length;const p=JSON.parse(raw);
    if(p===null||typeof p!=='object') {
      if(key==='astral.liitutaulu.luonnos2d.v1'&&Array.isArray(p)){}else throw Error('bad-json');
    }
    if(key==='astral.3d.draft.02cl.v1' || key==='astral.animation.scene.d05a.v1'){
      if(!p||p.version!==1)throw Error('scene-schema');
      contains=true;
    }
  }
  state[key]=raw;
 }
 if(!contains||size>MAX_TOTAL)throw Error('size-or-empty');
 return{schema:SCHEMA,name:textSafe(packet.name),created:String(packet.created||''),state};
}
function make(name){
 return validate({schema:SCHEMA,name:textSafe(name)||tr('Nimetön projekti','Untitled project'),
  created:new Date().toISOString(),state:snapshot()});
}
function note(fi,en,bad=false){
 if(!notice)return;notice.textContent=tr(fi,en);notice.style.color=bad?'#ffc1b0':'#dcf5dc';
}
function saved(name){
 try{
  const current=readIndex();
  if(current.length>=MAX_ITEMS)throw Error('library-full');
  const previousIndex=localStorage.getItem(INDEX);
  const doc=make(name);
  const id=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);
  const raw=JSON.stringify(doc);
  localStorage.setItem(PREFIX+id,raw);
  try{
   const stored=localStorage.getItem(PREFIX+id);
   if(stored!==raw||JSON.stringify(validate(JSON.parse(stored)))!==JSON.stringify(doc))throw Error('save-readback');
   localStorage.setItem(INDEX,JSON.stringify({version:1,items:[...current,{id,name:doc.name,created:doc.created}]}));
   if(!readIndex().some(x=>x.id===id)||localStorage.getItem(PREFIX+id)!==raw)throw Error('index-readback');
  }catch(e){
   localStorage.removeItem(PREFIX+id);
   if(previousIndex===null)localStorage.removeItem(INDEX);else localStorage.setItem(INDEX,previousIndex);
   throw e;
  }
  render();
  note('Projekti tallennettiin tähän laitteeseen.','Project saved on this device.');
  return{ok:true,id,name:doc.name,bytes:raw.length};
 }catch(e){
  note('Tallennus ei onnistunut. Nykyinen työ säilyi.','Could not save. Your work was kept.',true);
  return{ok:false,reason:String(e.message)};
 }
}
function list(){return readIndex().map(x=>({...x}));}
function get(id){
 const entry=readIndex().find(x=>x.id===id);
 if(!entry)throw Error('not-found');
 const raw=localStorage.getItem(PREFIX+id);
 if(!raw)throw Error('missing-data');
 const doc=validate(JSON.parse(raw));return{...doc,id,name:entry.name};
}
function atomicRestore(packet){
 const doc=validate(packet);
 const before=make(tr('Ennen projektin avaamista','Before project opening'));
 // Pre-open recovery is written BEFORE modifying any live scene key.
 localStorage.setItem(RECOVERY,JSON.stringify(before));
 try{
  for(const key of KEYS){
   if(!Object.prototype.hasOwnProperty.call(doc.state,key))continue; // Legacy D16ZK project leaves later material fields untouched.
   if(doc.state[key]===null)localStorage.removeItem(key);
   else localStorage.setItem(key,doc.state[key]);
  }
  for(const key of KEYS){
   if(!Object.prototype.hasOwnProperty.call(doc.state,key))continue;
   if(localStorage.getItem(key)!==doc.state[key])throw Error('restore-readback:'+key);
  }
 }catch(e){
  for(const key of KEYS){
   try{if(before.state[key]===null)localStorage.removeItem(key);else localStorage.setItem(key,before.state[key]);}catch(_){}
  }
  throw e;
 }
 return{ok:true,name:doc.name,needsReload:true};
}
function openProject(id,approved=false){
 try{
  if(!approved)return{ok:false,reason:'approval-required'};
  const result=atomicRestore(get(id));
  note('Projekti palautettu. Näkymä päivitetään.','Project restored. Reloading view.');
  return result;
 }catch(e){note('Projektia ei voitu palauttaa. Työ säilyi.','Could not restore the project.',true);
  return{ok:false,reason:e.message};}
}
function recover(approved=false){
 try{
  if(!approved)return{ok:false,reason:'approval-required'};
  const raw=localStorage.getItem(RECOVERY);
  if(!raw)throw Error('no-recovery');
  return atomicRestore(JSON.parse(raw));
 }catch(e){return{ok:false,reason:String(e.message)};}
}
function remove(id,approved=false){
 try{
  if(!approved)return{ok:false,reason:'approval-required'};
  const items=readIndex();
  if(!items.some(x=>x.id===id))throw Error('not-found');
  const next=items.filter(x=>x.id!==id);
  localStorage.setItem(INDEX,JSON.stringify({version:1,items:next}));
  localStorage.removeItem(PREFIX+id);
  render();return{ok:true};
 }catch(e){note('Poisto epäonnistui.','Deletion failed.',true);return{ok:false,reason:String(e.message)}}
}
function importPacket(packet){
 try{
  const doc=validate(packet),cur=readIndex();
  if(cur.length>=MAX_ITEMS)throw Error('library-full');
  const previousIndex=localStorage.getItem(INDEX);
  const id=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);
  const raw=JSON.stringify(doc);localStorage.setItem(PREFIX+id,raw);
  try{
   if(localStorage.getItem(PREFIX+id)!==raw||JSON.stringify(validate(JSON.parse(raw)))!==JSON.stringify(doc))throw Error('import-readback');
   localStorage.setItem(INDEX,JSON.stringify({version:1,items:[...cur,{id,name:doc.name,created:doc.created}]}));
   if(!readIndex().some(x=>x.id===id))throw Error('import-index-readback');
  }catch(e){
   localStorage.removeItem(PREFIX+id);
   if(previousIndex===null)localStorage.removeItem(INDEX);else localStorage.setItem(INDEX,previousIndex);
   throw e;
  }
  render();return{ok:true,id};
 }catch(e){note('Tuonti ei onnistunut.','Import failed.',true);return{ok:false,reason:e.message}}
}
function downloadPacket(doc){
 const data=JSON.stringify(validate(doc)),url=URL.createObjectURL(new Blob([data],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;
 a.download='Astral-projekti-'+(doc.name||'projekti').replace(/[^\p{L}\p{N}-]+/gu,'-').slice(0,40)+'.json';
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
const button=(label)=>{const el=document.createElement('button');el.type='button';el.textContent=label;
 el.style.cssText='padding:8px 10px;min-height:38px;white-space:normal;font-size:12px;';return el};

/* D16ZM: on-demand project integrity summary. Does not store or transmit logs. */
function auditProject(value){
 try{
  const doc=typeof value==='string'?get(value):validate(value);
  const raw=doc.state['astral.animation.scene.d05a.v1'];
  const scene=raw?JSON.parse(raw):null;
  const entries=Array.isArray(scene?.entries)?scene.entries:[];
  const allowed=new Set((window.AstralAnimationBridge?.presets||[]).map(p=>p.id));
  const ids=new Set(),warnings=[];
  let tracks=0;
  if(raw&&!Array.isArray(scene?.entries))warnings.push('Animaatiotietojen rakenne ei ole kelvollinen');
  if(entries.length>12)warnings.push('Yli 12 animaatio-objektia; osa voi jäädä pois');
  for(const e of entries){
   if(!e||typeof e.id!=='string'||!e.id||ids.has(e.id))warnings.push('Puuttuva tai päällekkäinen hahmotunniste');
   else ids.add(e.id);
   if(e&&typeof e.clip==='string'&&allowed.size>0&&!allowed.has(e.clip))
    warnings.push('Tuntematon animaatioleike: '+e.clip.slice(0,60));
   if(e&&!Array.isArray(e.jointTracks)&&e.jointTracks!=null)warnings.push('Virheellinen nivelaikajana');
   if(e&&Array.isArray(e.jointTracks))tracks+=e.jointTracks.length;
  }
  const core=doc.state['astral.3d.draft.02cl.v1'];
  const geom=core?JSON.parse(core):null;
  const strokes=Array.isArray(geom?.strokes)?geom.strokes.length:0;
  const materialCount=Object.keys(doc.state).filter(k=>k.startsWith('astral.d16')&&doc.state[k]!=null).length;
  return{ok:warnings.length===0,name:doc.name,actors:entries.length,
   clips:new Set(entries.map(e=>e?.clip).filter(Boolean)).size,
   jointTracks:tracks,geometry:strokes,materials:materialCount,
   timeline:!!scene?.timeline,alerts:warnings.slice(0,6)};
 }catch(e){return{ok:false,reason:'invalid-project',alerts:['Projektin rakennetta ei voitu tarkistaa']}}
}

function render(){
 if(!projectList)return;
 projectList.replaceChildren();
 try{
  const all=readIndex();
  for(const x of all){
   const line=document.createElement('div');line.style.cssText='border-top:1px solid #68726d;padding:6px 0;display:flex;flex-wrap:wrap;align-items:center;gap:5px';
   const title=document.createElement('span');title.textContent=x.name;title.style.cssText='min-width:120px;flex:1 1 140px;overflow-wrap:anywhere';line.append(title);
   const go=button(tr('Avaa','Open'));go.onclick=()=>{
    if(!window.confirm(tr('Korvataanko nykyinen työ projektilla "'+x.name+'"? Nykyinen työ tallentuu palautuspisteeksi.',
     'Replace the current work with "'+x.name+'"? A recovery copy will be kept.')))return;
    const r=openProject(x.id,true);if(r.ok)window.location.reload();
   };line.append(go);
   const inspect=button(tr('Tarkista','Inspect'));inspect.onclick=()=>{const a=auditProject(x.id);if(!a.ok){note('Projektissa havaittiin: '+a.alerts.join('; '),'Project issues: '+a.alerts.join('; '),true);return;}note('Projektin tarkistus OK · '+a.actors+' hahmoa · '+a.clips+' leikettä · '+a.jointTracks+' nivelrataa · '+a.geometry+' 3D-osaa','Project OK · '+a.actors+' actors · '+a.clips+' clips · '+a.jointTracks+' joint tracks · '+a.geometry+' 3D parts');};line.append(inspect);
   const exp=button('JSON');exp.onclick=()=>{try{downloadPacket(get(x.id));note('Projektitiedosto ladattu laitteelle.','Project JSON downloaded.');}
    catch(e){note('Vienti ei onnistunut.','Export failed.',true)}};
   line.append(exp);
   const del=button(tr('Poista','Delete'));del.onclick=()=>{
    if(window.confirm(tr('Poistetaanko projekti "'+x.name+'"?','Delete project "'+x.name+'"?')))remove(x.id,true);
   };line.append(del);projectList.append(line);
  }
  if(!all.length){const empty=document.createElement('p');empty.textContent=tr('Ei vielä tallennettuja projekteja.','No projects saved yet.');projectList.append(empty);}
  if(backup)backup.hidden=!localStorage.getItem(RECOVERY);
 }catch(e){note('Projektikirjastoa ei voitu lukea. Tietoja ei poistettu.','Could not read project library. No data was deleted.',true)}
}
function install(){
 if(panel)return true;
 const parent=document.getElementById('astral-d16z-model-quick');
 if(!parent)return false;
 panel=document.createElement('details');panel.id='astral-d16zk-project-library';
 panel.style.cssText='border:1px solid #69827c;border-radius:8px;padding:8px;margin-top:8px;max-width:100%;min-width:0';
 const summary=document.createElement('summary');summary.textContent=tr('📁 Omat projektit · paikalliset','📁 My projects · local');summary.style.cssText='cursor:pointer;font-weight:600;padding:5px';
 panel.append(summary);
 const body=document.createElement('div');body.style.cssText='display:grid;gap:7px;padding:7px 0';
 const help=document.createElement('p');help.textContent=tr(
  'Nimetty tilannekuva: 3D-geometria, hahmot, animaatio, asusteet, materiaalit, talo, maasto ja 2D-luonnos. Vain tällä laitteella. Enintään 8 projektia.',
  'Named snapshot: 3D geometry, characters, animation, outfits, materials, house, terrain and 2D draft. Device-only. Up to 8 projects.');
 help.style.cssText='margin:0;font-size:12px';body.append(help);
 projectName=document.createElement('input');projectName.id='astral-d16zk-project-name';projectName.placeholder=tr('Projektin nimi','Project name');
 projectName.maxLength=56;projectName.style.cssText='width:100%;min-height:38px;font-size:14px';body.append(projectName);
 const save=button(tr('Tallenna nykyinen projekti','Save current project'));save.id='astral-d16zk-save';
 save.onclick=()=>{saved(projectName.value);projectName.value=''};body.append(save);
 const imp=button(tr('Tuo projekti JSON-tiedostosta','Import project JSON'));imp.id='astral-d16zk-import';
 const file=document.createElement('input');file.type='file';file.accept='.json,application/json';file.hidden=true;file.id='astral-d16zk-file';
 imp.onclick=()=>file.click();
 file.addEventListener('change',async()=>{const f=file.files?.[0];file.value='';if(!f)return;
  try{if(f.size>2300000)throw Error('file-too-large');
   const result=importPacket(JSON.parse(await f.text()));
   if(result.ok)note('Projekti tuotiin kirjastoon. Avaa se erikseen.','Project imported. Open it from the list.');
  }catch(e){note('Virheellinen projektitiedosto.','Invalid project file.',true)}
 });
 body.append(imp,file);
 backup=button(tr('Palauta edellinen työ','Recover previous work'));backup.id='astral-d16zk-recover';
 backup.onclick=()=>{if(window.confirm(tr('Palautetaanko aiempi työ? Nykyisestä otetaan palautuskopio.','Recover previous work? A recovery copy of the current work is saved.'))){
  const r=recover(true);if(r.ok)window.location.reload();else note('Palautus ei onnistunut.','Recovery failed.',true);
 }};body.append(backup);
 projectList=document.createElement('div');projectList.id='astral-d16zk-list';body.append(projectList);
 notice=document.createElement('p');notice.id='astral-d16zk-status';notice.setAttribute('role','status');notice.style.cssText='margin:0;font-size:12px';body.append(notice);
 panel.append(body);parent.append(panel);render();
 return true;
}
window.AstralProjectLibraryD16ZK=Object.freeze({version:'D16ZM',audit:auditProject,keys:()=>KEYS.slice(),list,snapshot,save:saved,get,open:openProject,recover,remove,importPacket,validate,install});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{
 let n=0;const retry=()=>{if(install()||++n>35)return;setTimeout(retry,180)};retry();
},{once:true});
else {let n=0;const retry=()=>{if(install()||++n>35)return;setTimeout(retry,180)};retry();}
})();
