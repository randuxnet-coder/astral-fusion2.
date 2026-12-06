/* D16ZR — shared editable rabbit character library bridge. */
(()=>{'use strict';
if(window.AstralRabbitCharacterD16ZR)return;
const KEY='astral.character.library.rabbit.v1',tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
const active=()=>document.body.id==='astral-3d-active'&&!!window.AstralBoard3D?.getStatus?.().active;
async function ensureActive(){const api=window.AstralBoard3D;if(api?.getStatus?.().active)return true;try{if(typeof api?.activate==='function')await api.activate();else document.getElementById('board-3d-toggle')?.click()}catch(_){}return !!window.AstralBoard3D?.getStatus?.().active}
let panel=null,status=null,loading=null,currentActorId=null,partSelect=null,materialSelect=null,scaleInput=null,offsetInputs=[],rotationInputs=[];
function read(){try{const x=JSON.parse(localStorage.getItem(KEY)||'null');return x?.schema==='astral.character.library.rabbit.v1'&&Array.isArray(x.strokes)?x:null}catch(_){return null}}
function note(fi,en,bad=false){if(status){status.textContent=tr(fi,en);status.dataset.error=bad?'true':'false'}}
function save(packet){const raw=JSON.stringify(packet);if(raw.length>1500000)throw Error('library-size');const previous=localStorage.getItem(KEY);try{localStorage.setItem(KEY,raw);if(localStorage.getItem(KEY)!==raw)throw Error('character-save-readback')}catch(e){try{if(previous===null)localStorage.removeItem(KEY);else localStorage.setItem(KEY,previous)}catch(_){}throw e}return raw.length}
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
function findExistingCharacter(bridge){return bridge.entities?.()?.find(entity=>{if(!entity?.id)return false;const geometry=bridge.actorGeometry?.(entity.id);return Array.isArray(geometry)&&geometry.length>=30&&geometry.every(part=>(part.sourceCharacterId||'').startsWith('astral-rabbit-01:'));})||null}
async function sourceStrokes(){
 const saved=read();if(saved)return saved.strokes.map(p=>({...p,points:p.points.map(q=>q.slice()),edges:p.edges.map(e=>e.slice())}));
 if(!loading)loading=import('/games/astral-chase/rabbit-character.mjs');
 const mod=await loading;return mod.toLiitutauluStrokes();
}
async function addRabbit(){
 if(!await ensureActive())return{ok:false,reason:'open-3d'};
 const bridge=window.AstralAnimationBridge;if(!bridge?.insertCharacter||!bridge?.actorGeometry)return{ok:false,reason:'bridge'};
 const existing=findExistingCharacter(bridge);
 if(existing?.id){currentActorId=existing.id;bridge.selectActor?.(existing.id);refreshParts();note('Tallennettu pupu valittiin jo avoimelta 3D-työpöydältä.','Saved rabbit selected on the existing 3D desk.');return{ok:true,id:existing.id,existing:true}}
 try{
  const parts=await sourceStrokes();if(!parts.length||parts.length>100)throw Error('parts');
  const inserted=bridge.insertCharacter(parts,'Astralin pupu');if(!inserted?.id)throw Error('insert');
  const geometry=bridge.actorGeometry(inserted.id);validateGeometry(geometry);
  const packet={schema:KEY,name:'Astralin pupu',version:1,updated:new Date().toISOString(),editable:true,materials:[{id:'rabbit-fur',name:'Pupun turkki',color:'#e8dcc8',texture:'procedural-fur'},{id:'rabbit-cream',name:'Vaalea turkki',color:'#fff0dc',texture:'procedural-fur'},{id:'rabbit-pink',name:'Vaaleanpunainen',color:'#e87991'},{id:'rabbit-dark',name:'Silmät ja yksityiskohdat',color:'#302a29'},{id:'rabbit-white',name:'Valoheijastus',color:'#ffffff'}],strokes:geometry};
  save(packet);currentActorId=inserted.id;bridge.selectActor?.(inserted.id);refreshParts();
  note('Pupu lisättiin 3D-työpöydälle ja tallennettiin paikalliseen hahmokirjastoon. Osat ovat erikseen muokattavissa.','Rabbit added to the 3D desk and saved to the local character library. Parts are individually editable.');
  return{ok:true,id:inserted.id,parts:geometry.length};
 }catch(e){note('Pupua ei voitu lisätä: '+String(e.message||e),'Could not add rabbit: '+String(e.message||e),true);return{ok:false,reason:String(e.message||e)}}
}
function refreshParts(){
 const bridge=window.AstralAnimationBridge;if(!partSelect||!currentActorId||!bridge?.actorGeometry)return;
 const geometry=bridge.actorGeometry(currentActorId)||[],previous=partSelect.value;partSelect.replaceChildren();
 for(const part of geometry){const option=document.createElement('option');option.value=part.sourceId;option.textContent=(part.jointName||part.name||'Osa')+' · '+(part.material||'');partSelect.append(option)}
 if(partSelect.options.length){partSelect.value=geometry.some(p=>p.sourceId===previous)?previous:partSelect.options[0].value;const chosen=geometry.find(p=>p.sourceId===partSelect.value);if(chosen&&materialSelect)materialSelect.value=chosen.material||'rabbit-fur';bridge.selectActor?.('stroke:'+partSelect.value)}
}
function saveSelected(){
 if(!active())return{ok:false,reason:'open-3d'};
 const bridge=window.AstralAnimationBridge,selected=bridge?.selection?.();
 if(!selected||!(/pupu|rabbit/i.test(selected.name||''))){note('Valitse ensin pupu 3D-työpöydältä.','Select the rabbit on the 3D desk first.',true);return{ok:false,reason:'select-rabbit'}}
 const actorId=selected.id;
 const geometry=bridge.actorGeometry?.(actorId);try{validateGeometry(geometry)}catch(e){note('Pupua ei tallennettu: osien tarkistus epäonnistui ('+String(e.message||e)+'). Edellinen tallennus säilyi.','Rabbit was not saved: part validation failed ('+String(e.message||e)+'). Previous save was preserved.',true);return{ok:false,reason:String(e.message||e)}}
 try{const old=read()||{};save({...old,schema:KEY,name:'Astralin pupu',version:2,updated:new Date().toISOString(),editable:true,source:'liitutaulu',strokes:geometry});window.dispatchEvent(new CustomEvent('astral:rabbit-updated',{detail:{version:2,parts:geometry.length}}));note('Pupu tallennettiin ja sen muokattu geometria päivitettiin pelin käyttöön. Avaa tai lataa pupupeli uudelleen nähdäksesi muutokset.','Rabbit saved and edited geometry updated for the game. Reopen or reload the rabbit game to see the changes.');return{ok:true,parts:geometry.length,gameUpdated:true}}
 catch(e){note('Tallennus ei onnistunut: '+String(e.message||e),'Save failed: '+String(e.message||e),true);return{ok:false,reason:String(e.message||e)}}
}
function install(){
 if(panel)return true;const quick=document.getElementById('astral-d16z-model-quick');if(!quick)return false;
 panel=document.createElement('details');panel.id='astral-d16zr-rabbit-library';panel.style.cssText='border-top:1px solid #718477;margin-top:8px;padding:7px 0';
 const summary=document.createElement('summary');summary.textContent=tr('🐇 Pupu · hahmokirjasto','🐇 Rabbit · character library');summary.style.cssText='cursor:pointer;font-weight:600;padding:5px';panel.append(summary);
 const help=document.createElement('p');help.textContent=tr('Sama pupun luuranko palvelee peliä ja Liitutaulua. Lisää pupu muokattavaksi tai tallenna valitun pupun muutokset hahmokirjastoon.','The same rabbit rig serves the game and the 3D desk. Add an editable rabbit or save changes to the character library.');help.style.cssText='font-size:12px;margin:6px 0';panel.append(help);
 const editBox=document.createElement('div');editBox.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:8px 0;padding:7px;border:1px solid #718477;border-radius:8px';
 const partLabel=document.createElement('label');partLabel.textContent=tr('Muokattava ruumiinosa','Body part');partLabel.style.cssText='font-size:11px;display:grid;gap:3px';
 partSelect=document.createElement('select');partSelect.style.cssText='min-width:0;width:100%;padding:6px;border-radius:6px';partLabel.append(partSelect);editBox.append(partLabel);
 const materialLabel=document.createElement('label');materialLabel.textContent=tr('Materiaali','Material');materialLabel.style.cssText='font-size:11px;display:grid;gap:3px';
 materialSelect=document.createElement('select');materialSelect.style.cssText='min-width:0;width:100%;padding:6px;border-radius:6px';
 const materialNames=[['rabbit-fur','Pupun turkki','Rabbit fur'],['rabbit-cream','Vaalea turkki','Cream fur'],['rabbit-pink','Vaaleanpunainen','Pink'],['rabbit-dark','Tumma yksityiskohta','Dark detail'],['rabbit-white','Valoheijastus','Highlight']];
 for(const [id,fiName,enName] of materialNames){const option=document.createElement('option');option.value=id;option.textContent=tr(fiName,enName);materialSelect.append(option)}materialLabel.append(materialSelect);editBox.append(materialLabel);
 const scaleLabel=document.createElement('label');scaleLabel.textContent=tr('Osan koko','Part scale');scaleLabel.style.cssText='font-size:11px;display:grid;gap:3px';
 scaleInput=document.createElement('input');scaleInput.type='range';scaleInput.min='.5';scaleInput.max='2';scaleInput.step='.05';scaleInput.value='1';scaleInput.style.width='100%';scaleLabel.append(scaleInput);editBox.append(scaleLabel);
 const offsetBox=document.createElement('div');offsetBox.style.cssText='display:grid;grid-template-columns:repeat(3,1fr);gap:3px';
 for(const axis of ['X','Y','Z']){const label=document.createElement('label');label.textContent=axis;label.style.cssText='font-size:10px;display:grid;gap:2px';const input=document.createElement('input');input.type='number';input.min='-.3';input.max='.3';input.step='.01';input.value='0';input.style.cssText='width:100%;min-width:0;padding:4px';label.append(input);offsetInputs.push(input);offsetBox.append(label)}editBox.append(offsetBox);
 const rotationBox=document.createElement('div');rotationBox.style.cssText='display:grid;grid-template-columns:repeat(3,1fr);gap:3px;grid-column:1/-1';
 const rotationTitle=document.createElement('div');rotationTitle.textContent=tr('Kierto (astetta)','Rotation (degrees)');rotationTitle.style.cssText='grid-column:1/-1;font-size:10px';rotationBox.append(rotationTitle);
 for(const axis of ['X','Y','Z']){const label=document.createElement('label');label.textContent=axis;label.style.cssText='font-size:10px;display:grid;gap:2px';const input=document.createElement('input');input.type='number';input.min='-180';input.max='180';input.step='5';input.value='0';input.style.cssText='width:100%;min-width:0;padding:4px';label.append(input);rotationInputs.push(input);rotationBox.append(label)}editBox.append(rotationBox);
 const apply=document.createElement('button');apply.type='button';apply.textContent=tr('Käytä osan muutoksia','Apply part changes');apply.style.cssText='grid-column:1/-1;min-height:36px';editBox.append(apply);
 partSelect.addEventListener('change',()=>{if(currentActorId&&partSelect.value){const bridge=window.AstralAnimationBridge,part=bridge?.actorGeometry?.(currentActorId)?.find(p=>p.sourceId===partSelect.value);if(part&&materialSelect)materialSelect.value=part.material||'rabbit-fur';bridge?.selectActor?.('stroke:'+partSelect.value)}});
 apply.addEventListener('click',()=>{
  const bridge=window.AstralAnimationBridge;if(!currentActorId||!partSelect?.value||!bridge?.updateActorPart){note('Pupu ei ole työpöydällä. Lisää pupu ensin.','Rabbit is not on the desk. Add it first.',true);return}
  const offset=offsetInputs.map(input=>Number(input.value));
  const result=bridge.updateActorPart(currentActorId,partSelect.value,{offset,rotation:rotationInputs.map(input=>Number(input.value)),scale:Number(scaleInput.value),material:materialSelect.value});
  if(!result?.ok){note('Osan muutos epäonnistui: '+(result?.reason||'tuntematon virhe'),'Part edit failed: '+(result?.reason||'unknown error'),true);return}
  scaleInput.value='1';offsetInputs.forEach(input=>input.value='0');rotationInputs.forEach(input=>input.value='0');refreshParts();
  note('Osa päivitetty. Muutos on kumottavissa Kumoa-toiminnolla.','Part updated. The edit can be reverted with Undo.');
 });
 const row=document.createElement('div');row.className='astral-d16z-actions';
 const add=document.createElement('button');add.type='button';add.textContent=tr('Lisää pupu työpöydälle','Add rabbit to desk');add.addEventListener('click',addRabbit);
 const saveButton=document.createElement('button');saveButton.type='button';saveButton.textContent=tr('Tallenna ja päivitä pupupeliin','Save and update rabbit game');saveButton.addEventListener('click',saveSelected);
 row.append(add,saveButton);panel.append(editBox,row);status=document.createElement('p');status.style.cssText='font-size:11px;margin:6px 0;overflow-wrap:anywhere';status.setAttribute('aria-live','polite');panel.append(status);
 const existing=read();note(existing?'Hahmokirjastossa on tallennettu pupumalli.':'Pupumalli lisätään hahmokirjastoon ensimmäisellä käyttökerralla.','A rabbit model is saved in the character library.');quick.append(panel);return true;
}
function boot(){install();if(!panel){const observer=new MutationObserver(()=>{if(install())observer.disconnect()});observer.observe(document.body,{childList:true,subtree:true});}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
window.AstralRabbitCharacterD16ZR=Object.freeze({version:'D16ZR.3',add:addRabbit,saveSelected,install,status:()=>({saved:!!read(),parts:read()?.strokes?.length||0})});
})();