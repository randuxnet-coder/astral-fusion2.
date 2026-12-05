/* D16ZR — shared editable rabbit character library bridge. */
(()=>{'use strict';
if(window.AstralRabbitCharacterD16ZR)return;
const KEY='astral.character.library.rabbit.v1',tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
const active=()=>document.body.id==='astral-3d-active'&&!!window.AstralBoard3D?.getStatus?.().active;
let panel=null,status=null,loading=null;
function read(){try{const x=JSON.parse(localStorage.getItem(KEY)||'null');return x?.schema==='astral.character.library.rabbit.v1'&&Array.isArray(x.strokes)?x:null}catch(_){return null}}
function note(fi,en,bad=false){if(status){status.textContent=tr(fi,en);status.dataset.error=bad?'true':'false'}}
function save(packet){const raw=JSON.stringify(packet);if(raw.length>1500000)throw Error('library-size');localStorage.setItem(KEY,raw);return raw.length}
function validateGeometry(geometry){
 if(!Array.isArray(geometry)||geometry.length<30||geometry.length>100)throw Error('rabbit-part-count');
 const joints=new Set(),ids=new Set();
 for(const part of geometry){
  if(!part||typeof part.jointName!=='string'||!part.jointName.trim())throw Error('rabbit-joint-missing');
  if(joints.has(part.jointName))throw Error('rabbit-joint-duplicate');joints.add(part.jointName);
  const id=part.sourceCharacterId||part.sourceId;
  if(typeof id!=='string'||!id.startsWith('astral-rabbit-01:')||ids.has(id))throw Error('rabbit-source-id');
  ids.add(id);
  if(!Array.isArray(part.points)||part.points.length<36||part.points.some(p=>!Array.isArray(p)||p.length!==3||p.some(v=>!Number.isFinite(v))))throw Error('rabbit-points');
  if(!Array.isArray(part.edges)||part.edges.length<36||part.edges.some(e=>!Array.isArray(e)||e.length!==2||e.some(i=>!Number.isInteger(i)||i<0||i>=part.points.length)))throw Error('rabbit-edges');
  if(typeof part.material!=='string'||!['rabbit-fur','rabbit-cream','rabbit-pink','rabbit-dark','rabbit-white'].includes(part.material))throw Error('rabbit-material');
 }
 if(!joints.has('head')||!joints.has('pelvis'))throw Error('rabbit-core-joints');
 return {parts:geometry.length,joints:joints.size};
}
async function sourceStrokes(){
 const saved=read();if(saved)return saved.strokes.map(p=>({...p,points:p.points.map(q=>q.slice()),edges:p.edges.map(e=>e.slice())}));
 if(!loading)loading=import('/games/astral-chase/rabbit-character.mjs');
 const mod=await loading;return mod.toLiitutauluStrokes();
}
async function addRabbit(){
 if(!active())return{ok:false,reason:'open-3d'};
 const bridge=window.AstralAnimationBridge;if(!bridge?.insertCharacter||!bridge?.actorGeometry)return{ok:false,reason:'bridge'};
 try{
  const parts=await sourceStrokes();if(!parts.length||parts.length>100)throw Error('parts');
  const inserted=bridge.insertCharacter(parts,'Astralin pupu');if(!inserted?.id)throw Error('insert');
  const geometry=bridge.actorGeometry(inserted.id);validateGeometry(geometry);
  const packet={schema:KEY,name:'Astralin pupu',version:1,updated:new Date().toISOString(),editable:true,materials:[{id:'rabbit-fur',name:'Pupun turkki',color:'#e8dcc8',texture:'procedural-fur'},{id:'rabbit-cream',name:'Vaalea turkki',color:'#fff0dc',texture:'procedural-fur'},{id:'rabbit-pink',name:'Vaaleanpunainen',color:'#e87991'},{id:'rabbit-dark',name:'Silmät ja yksityiskohdat',color:'#302a29'},{id:'rabbit-white',name:'Valoheijastus',color:'#ffffff'}],strokes:geometry};
  save(packet);bridge.selectActor?.(inserted.id);
  note('Pupu lisättiin 3D-työpöydälle ja tallennettiin paikalliseen hahmokirjastoon. Osat ovat erikseen muokattavissa.','Rabbit added to the 3D desk and saved to the local character library. Parts are individually editable.');
  return{ok:true,id:inserted.id,parts:geometry.length};
 }catch(e){note('Pupua ei voitu lisätä: '+String(e.message||e),'Could not add rabbit: '+String(e.message||e),true);return{ok:false,reason:String(e.message||e)}}
}
function saveSelected(){
 if(!active())return{ok:false,reason:'open-3d'};
 const bridge=window.AstralAnimationBridge,selected=bridge?.selection?.();
 if(!selected||!(/pupu|rabbit/i.test(selected.name||''))){note('Valitse ensin pupu 3D-työpöydältä.','Select the rabbit on the 3D desk first.',true);return{ok:false,reason:'select-rabbit'}}
 const geometry=bridge.actorGeometry?.(selected.id);try{validateGeometry(geometry)}catch(e){note('Pupua ei tallennettu: osien tarkistus epäonnistui ('+String(e.message||e)+'). Edellinen tallennus säilyi.','Rabbit was not saved: part validation failed ('+String(e.message||e)+'). Previous save was preserved.',true);return{ok:false,reason:String(e.message||e)}}
 try{const old=read()||{};save({...old,schema:KEY,name:'Astralin pupu',version:2,updated:new Date().toISOString(),editable:true,source:'liitutaulu',strokes:geometry});window.dispatchEvent(new CustomEvent('astral:rabbit-updated',{detail:{version:2,parts:geometry.length}}));note('Pupu tallennettiin ja sen muokattu geometria päivitettiin pelin käyttöön. Avaa tai lataa pupupeli uudelleen nähdäksesi muutokset.','Rabbit saved and edited geometry updated for the game. Reopen or reload the rabbit game to see the changes.');return{ok:true,parts:geometry.length,gameUpdated:true}}
 catch(e){note('Tallennus ei onnistunut: '+String(e.message||e),'Save failed: '+String(e.message||e),true);return{ok:false,reason:String(e.message||e)}}
}
function install(){
 if(panel)return true;const quick=document.getElementById('astral-d16z-model-quick');if(!quick)return false;
 panel=document.createElement('details');panel.id='astral-d16zr-rabbit-library';panel.style.cssText='border-top:1px solid #718477;margin-top:8px;padding:7px 0';
 const summary=document.createElement('summary');summary.textContent=tr('🐇 Pupu · hahmokirjasto','🐇 Rabbit · character library');summary.style.cssText='cursor:pointer;font-weight:600;padding:5px';panel.append(summary);
 const help=document.createElement('p');help.textContent=tr('Sama pupun luuranko palvelee peliä ja Liitutaulua. Lisää pupu muokattavaksi tai tallenna valitun pupun muutokset hahmokirjastoon.','The same rabbit rig serves the game and the 3D desk. Add an editable rabbit or save changes to the character library.');help.style.cssText='font-size:12px;margin:6px 0';panel.append(help);
 const row=document.createElement('div');row.className='astral-d16z-actions';
 const add=document.createElement('button');add.type='button';add.textContent=tr('Lisää pupu työpöydälle','Add rabbit to desk');add.addEventListener('click',addRabbit);
 const saveButton=document.createElement('button');saveButton.type='button';saveButton.textContent=tr('Tallenna ja päivitä pupupeliin','Save and update rabbit game');saveButton.addEventListener('click',saveSelected);
 row.append(add,saveButton);panel.append(row);status=document.createElement('p');status.style.cssText='font-size:11px;margin:6px 0;overflow-wrap:anywhere';status.setAttribute('aria-live','polite');panel.append(status);
 const existing=read();note(existing?'Hahmokirjastossa on tallennettu pupumalli.':'Pupumalli lisätään hahmokirjastoon ensimmäisellä käyttökerralla.','A rabbit model is saved in the character library.');quick.append(panel);return true;
}
function boot(){install();if(!panel){const observer=new MutationObserver(()=>{if(install())observer.disconnect()});observer.observe(document.body,{childList:true,subtree:true});}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
window.AstralRabbitCharacterD16ZR=Object.freeze({version:'D16ZR.2',add:addRabbit,saveSelected,install,status:()=>({saved:!!read(),parts:read()?.strokes?.length||0})});
})();