/* D16ZR — shared editable fox character library bridge. */
(()=>{'use strict';
if(window.AstralFoxCharacterD16ZS)return;
const KEY='astral.character.library.fox.v1',tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
const active=()=>document.body.id==='astral-3d-active'&&!!window.AstralBoard3D?.getStatus?.().active;
async function ensureActive(){const api=window.AstralBoard3D;if(api?.getStatus?.().active)return true;try{if(typeof api?.activate==='function')await api.activate();else document.getElementById('board-3d-toggle')?.click()}catch(_){}return !!window.AstralBoard3D?.getStatus?.().active}
let panel=null,status=null,loading=null,currentActorId=null,partSelect=null,materialSelect=null,scaleInput=null,offsetInputs=[],rotationInputs=[];
function read(){try{const x=JSON.parse(localStorage.getItem(KEY)||'null');return x?.schema==='astral.character.library.fox.v1'&&Array.isArray(x.strokes)?x:null}catch(_){return null}}
function note(fi,en,bad=false){if(status){status.textContent=tr(fi,en);status.dataset.error=bad?'true':'false'}}
function save(packet){const raw=JSON.stringify(packet);if(raw.length>1500000)throw Error('library-size');const previous=localStorage.getItem(KEY);try{localStorage.setItem(KEY,raw);if(localStorage.getItem(KEY)!==raw)throw Error('character-save-readback')}catch(e){try{if(previous===null)localStorage.removeItem(KEY);else localStorage.setItem(KEY,previous)}catch(_){}throw e}return raw.length}
function validateGeometry(geometry){
 if(!Array.isArray(geometry)||geometry.length<30||geometry.length>100)throw Error('fox-part-count');
 const joints=new Set(),ids=new Set();
 for(const part of geometry){
  if(!part||typeof part.jointName!=='string'||!part.jointName.trim())throw Error('fox-joint-missing');
  if(joints.has(part.jointName))throw Error('fox-joint-duplicate');joints.add(part.jointName);
  const id=part.sourceCharacterId||part.sourceId;
  if(typeof id!=='string'||!id.startsWith('astral-fox-01:')||ids.has(id))throw Error('fox-source-id');
  ids.add(id);
  if(!Array.isArray(part.points)||part.points.length<36||part.points.some(p=>!Array.isArray(p)||p.length!==3||p.some(v=>!Number.isFinite(v))))throw Error('fox-points');
  if(!Array.isArray(part.edges)||part.edges.length<36||part.edges.some(e=>!Array.isArray(e)||e.length!==2||e.some(i=>!Number.isInteger(i)||i<0||i>=part.points.length)))throw Error('fox-edges');
  if(typeof part.material!=='string'||!['fox-fur','fox-cream','fox-pink','fox-dark','fox-white','fox-black'].includes(part.material))throw Error('fox-material');
 }
 if(!joints.has('head')||!joints.has('pelvis'))throw Error('fox-core-joints');
 return {parts:geometry.length,joints:joints.size};
}
function findExistingCharacter(bridge){return bridge.entities?.()?.find(entity=>{if(!entity?.id)return false;const geometry=bridge.actorGeometry?.(entity.id);return Array.isArray(geometry)&&geometry.length>=30&&geometry.every(part=>(part.sourceCharacterId||'').startsWith('astral-fox-01:'));})||null}
async function sourceStrokes(expression='neutral',freshPose=false){
 const saved=!freshPose&&read();if(saved)return saved.strokes.map(p=>({...p,points:p.points.map(q=>q.slice()),edges:p.edges.map(e=>e.slice())}));
 if(!loading)loading=import('/games/astral-chase/fox-character.mjs');
 const mod=await loading;return mod.toLiitutauluFoxStrokes({expression});
}
async function addFox(expressionPreset=null){
 if(!await ensureActive())return{ok:false,reason:'open-3d'};
 const bridge=window.AstralAnimationBridge;if(!bridge?.insertCharacter||!bridge?.actorGeometry)return{ok:false,reason:'bridge'};
 const existing=findExistingCharacter(bridge);
 if(existing?.id){currentActorId=existing.id;bridge.selectActor?.(existing.id);refreshParts();note('Tallennettu kettu valittiin jo avoimelta 3D-työpöydältä.','Saved fox selected on the existing 3D desk.');return{ok:true,id:existing.id,existing:true}}
 try{
  const parts=await sourceStrokes(expressionPreset||'neutral',!!expressionPreset);if(!parts.length||parts.length>100)throw Error('parts');
  const inserted=bridge.insertCharacter(parts,'Astralin kettu');if(!inserted?.id)throw Error('insert');
  const geometry=bridge.actorGeometry(inserted.id);validateGeometry(geometry);
  const packet={schema:KEY,name:'Astralin kettu',version:1,updated:new Date().toISOString(),editable:true,materials:[{id:'fox-fur',name:'Ketun turkki',color:'#d96b24',texture:'procedural-fur'},{id:'fox-cream',name:'Vaalea turkki',color:'#f5e4c8',texture:'procedural-fur'},{id:'fox-pink',name:'Vaaleanpunainen',color:'#d98791'},{id:'fox-dark',name:'Silmät ja yksityiskohdat',color:'#302723'},{id:'fox-white',name:'Hännän valkoinen kärki',color:'#fffaf0'},{id:'fox-black',name:'Musta silmä',color:'#17191d'}],strokes:geometry};
  if(!expressionPreset)save(packet);currentActorId=inserted.id;bridge.selectActor?.(inserted.id);refreshParts();
  note(expressionPreset?'Kettu lisättiin työpöydälle valitulla ilmeellä. Tallenna se erikseen, jos haluat säilyttää tämän version.':'Kettu lisättiin 3D-työpöydälle ja tallennettiin paikalliseen hahmokirjastoon. Osat ovat erikseen muokattavissa.',expressionPreset?'Fox added to the desk with the selected expression. Save it separately to keep this version.':'Fox added to the 3D desk and saved to the local character library. Parts are individually editable.');
  return{ok:true,id:inserted.id,parts:geometry.length};
 }catch(e){note('Kettua ei voitu lisätä: '+String(e.message||e),'Could not add fox: '+String(e.message||e),true);return{ok:false,reason:String(e.message||e)}}
}
function refreshParts(){
 const bridge=window.AstralAnimationBridge;if(!partSelect||!currentActorId||!bridge?.actorGeometry)return;
 const geometry=bridge.actorGeometry(currentActorId)||[],previous=partSelect.value;partSelect.replaceChildren();
 for(const part of geometry){const option=document.createElement('option');option.value=part.sourceId;option.textContent=(part.jointName||part.name||'Osa')+' · '+(part.material||'');partSelect.append(option)}
 if(partSelect.options.length){partSelect.value=geometry.some(p=>p.sourceId===previous)?previous:partSelect.options[0].value;const chosen=geometry.find(p=>p.sourceId===partSelect.value);if(chosen&&materialSelect)materialSelect.value=chosen.material||'fox-fur';bridge.selectActor?.('stroke:'+partSelect.value)}
}
function saveSelected(){
 if(!active())return{ok:false,reason:'open-3d'};
 const bridge=window.AstralAnimationBridge,selected=bridge?.selection?.();
 if(!selected||!(/kettu|fox/i.test(selected.name||''))){note('Valitse ensin kettu 3D-työpöydältä.','Select the fox on the 3D desk first.',true);return{ok:false,reason:'select-fox'}}
 const actorId=selected.id;
 const geometry=bridge.actorGeometry?.(actorId);try{validateGeometry(geometry)}catch(e){note('Kettua ei tallennettu: osien tarkistus epäonnistui ('+String(e.message||e)+'). Edellinen tallennus säilyi.','Fox was not saved: part validation failed ('+String(e.message||e)+'). Previous save was preserved.',true);return{ok:false,reason:String(e.message||e)}}
 try{const old=read()||{};save({...old,schema:KEY,name:'Astralin kettu',version:2,updated:new Date().toISOString(),editable:true,source:'liitutaulu',strokes:geometry});window.dispatchEvent(new CustomEvent('astral:fox-updated',{detail:{version:2,parts:geometry.length}}));note('Kettu tallennettiin Liitutaulun omaan hahmokirjastoon. Pupun tallennus säilyy erillään.','Fox saved to the Liitutaulu character library. The rabbit save remains separate.');return{ok:true,parts:geometry.length,libraryUpdated:true}}
 catch(e){note('Tallennus ei onnistunut: '+String(e.message||e),'Save failed: '+String(e.message||e),true);return{ok:false,reason:String(e.message||e)}}
}
function install(){
 if(panel)return true;const quick=document.getElementById('astral-d16z-model-quick');if(!quick)return false;
 panel=document.createElement('details');panel.id='astral-d16zs-fox-library';panel.style.cssText='border-top:1px solid #718477;margin-top:8px;padding:7px 0';
 const summary=document.createElement('summary');summary.textContent=tr('🦊 Kettu · hahmokirjasto','🦊 Fox · character library');summary.style.cssText='cursor:pointer;font-weight:600;padding:5px';panel.append(summary);
 const help=document.createElement('p');help.textContent=tr('Ketulla on oma nivelöity luuranko ja erillinen hahmokirjaston tallennus. Lisää kettu 3D-työpöydälle ja muokkaa sen osia yksitellen.','The fox has its own articulated skeleton and separate character-library save. Add it to the 3D desk and edit its parts individually.');help.style.cssText='font-size:12px;margin:6px 0';panel.append(help);
 const editBox=document.createElement('div');editBox.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:8px 0;padding:7px;border:1px solid #718477;border-radius:8px';
 const partLabel=document.createElement('label');partLabel.textContent=tr('Muokattava ruumiinosa','Body part');partLabel.style.cssText='font-size:11px;display:grid;gap:3px';
 partSelect=document.createElement('select');partSelect.style.cssText='min-width:0;width:100%;padding:6px;border-radius:6px';partLabel.append(partSelect);editBox.append(partLabel);
 const materialLabel=document.createElement('label');materialLabel.textContent=tr('Materiaali','Material');materialLabel.style.cssText='font-size:11px;display:grid;gap:3px';
 materialSelect=document.createElement('select');materialSelect.style.cssText='min-width:0;width:100%;padding:6px;border-radius:6px';
 const materialNames=[['fox-fur','Ketun oranssi turkki','Orange fox fur'],['fox-cream','Kermanvaalea turkki','Cream fur'],['fox-white','Valkoinen hännän kärki','White tail tip'],['fox-dark','Tumma tassu ja nenä','Dark paws and nose'],['fox-pink','Korvan vaaleanpunainen','Pink inner ear'],['fox-black','Musta silmä','Black eye']];
 for(const [id,fiName,enName] of materialNames){const option=document.createElement('option');option.value=id;option.textContent=tr(fiName,enName);materialSelect.append(option)}materialLabel.append(materialSelect);editBox.append(materialLabel);
 const scaleLabel=document.createElement('label');scaleLabel.textContent=tr('Osan koko','Part scale');scaleLabel.style.cssText='font-size:11px;display:grid;gap:3px';
 scaleInput=document.createElement('input');scaleInput.type='range';scaleInput.min='.5';scaleInput.max='2';scaleInput.step='.05';scaleInput.value='1';scaleInput.style.width='100%';scaleLabel.append(scaleInput);editBox.append(scaleLabel);
 const offsetBox=document.createElement('div');offsetBox.style.cssText='display:grid;grid-template-columns:repeat(3,1fr);gap:3px';
 for(const axis of ['X','Y','Z']){const label=document.createElement('label');label.textContent=axis;label.style.cssText='font-size:10px;display:grid;gap:2px';const input=document.createElement('input');input.type='number';input.min='-.3';input.max='.3';input.step='.01';input.value='0';input.style.cssText='width:100%;min-width:0;padding:4px';label.append(input);offsetInputs.push(input);offsetBox.append(label)}editBox.append(offsetBox);
 const rotationBox=document.createElement('div');rotationBox.style.cssText='display:grid;grid-template-columns:repeat(3,1fr);gap:3px;grid-column:1/-1';
 const rotationTitle=document.createElement('div');rotationTitle.textContent=tr('Kierto (astetta)','Rotation (degrees)');rotationTitle.style.cssText='grid-column:1/-1;font-size:10px';rotationBox.append(rotationTitle);
 for(const axis of ['X','Y','Z']){const label=document.createElement('label');label.textContent=axis;label.style.cssText='font-size:10px;display:grid;gap:2px';const input=document.createElement('input');input.type='number';input.min='-180';input.max='180';input.step='5';input.value='0';input.style.cssText='width:100%;min-width:0;padding:4px';label.append(input);rotationInputs.push(input);rotationBox.append(label)}editBox.append(rotationBox);
 const apply=document.createElement('button');apply.type='button';apply.textContent=tr('Käytä osan muutoksia','Apply part changes');apply.style.cssText='grid-column:1/-1;min-height:36px';editBox.append(apply);
 partSelect.addEventListener('change',()=>{if(currentActorId&&partSelect.value){const bridge=window.AstralAnimationBridge,part=bridge?.actorGeometry?.(currentActorId)?.find(p=>p.sourceId===partSelect.value);if(part&&materialSelect)materialSelect.value=part.material||'fox-fur';bridge?.selectActor?.('stroke:'+partSelect.value)}});
 apply.addEventListener('click',()=>{
  const bridge=window.AstralAnimationBridge;if(!currentActorId||!partSelect?.value||!bridge?.updateActorPart){note('Kettu ei ole työpöydällä. Lisää kettu ensin.','Fox is not on the desk. Add it first.',true);return}
  const offset=offsetInputs.map(input=>Number(input.value));
  const result=bridge.updateActorPart(currentActorId,partSelect.value,{offset,rotation:rotationInputs.map(input=>Number(input.value)),scale:Number(scaleInput.value),material:materialSelect.value});
  if(!result?.ok){note('Osan muutos epäonnistui: '+(result?.reason||'tuntematon virhe'),'Part edit failed: '+(result?.reason||'unknown error'),true);return}
  scaleInput.value='1';offsetInputs.forEach(input=>input.value='0');rotationInputs.forEach(input=>input.value='0');refreshParts();
  note('Osa päivitetty. Muutos on kumottavissa Kumoa-toiminnolla.','Part updated. The edit can be reverted with Undo.');
 });
 const poseBox=document.createElement('label');poseBox.textContent=tr('Ketun ilme','Fox expression');poseBox.style.cssText='display:grid;gap:4px;font-size:11px;margin:6px 0';
 const poseSelect=document.createElement('select');poseSelect.style.cssText='width:100%;padding:7px;border-radius:6px';
 const poses=[['neutral','Neutraali','Neutral'],['alert','Valpas','Alert'],['curious','Utelias','Curious'],['happy','Iloinen','Happy'],['cautious','Varautunut','Cautious']];
 for(const [id,fiName,enName] of poses){const option=document.createElement('option');option.value=id;option.textContent=tr(fiName,enName);poseSelect.append(option)}poseBox.append(poseSelect);
 const row=document.createElement('div');row.className='astral-d16z-actions';
 const add=document.createElement('button');add.type='button';add.textContent=tr('Lisää kettu työpöydälle','Add fox to desk');add.addEventListener('click',()=>addFox());
 const addPose=document.createElement('button');addPose.type='button';addPose.textContent=tr('Lisää valittu ilme uutena mallina','Add selected expression as a new model');addPose.addEventListener('click',()=>addFox(poseSelect.value));
 const saveButton=document.createElement('button');saveButton.type='button';saveButton.textContent=tr('Tallenna kettu hahmokirjastoon','Save fox to character library');saveButton.addEventListener('click',saveSelected);
 row.append(add,addPose,saveButton);panel.append(poseBox,editBox,row);status=document.createElement('p');status.style.cssText='font-size:11px;margin:6px 0;overflow-wrap:anywhere';status.setAttribute('aria-live','polite');panel.append(status);
 const existing=read();note(existing?'Hahmokirjastossa on tallennettu kettumalli.':'Kettumalli lisätään hahmokirjastoon ensimmäisellä käyttökerralla.','A fox model is saved in the character library.');quick.append(panel);return true;
}
function boot(){install();if(!panel){const observer=new MutationObserver(()=>{if(install())observer.disconnect()});observer.observe(document.body,{childList:true,subtree:true});}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
window.AstralFoxCharacterD16ZS=Object.freeze({version:'D16ZS.1',add:addFox,saveSelected,install,status:()=>({saved:!!read(),parts:read()?.strokes?.length||0})});
})();