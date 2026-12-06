/* D17TB — editable procedural surface textures for the three Astral Chase characters. */
(()=>{'use strict';
if(window.AstralCharacterTexturesD17TB)return;
const tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
const IMAGE_KEY='astral.character.texture.library.v1';
const patterns=[
 ['none','Ei kuviota','No pattern'],['fur','Turkki','Fur'],['scales','Suomut','Scales'],
 ['stripes','Raidat','Stripes'],['spots','Täplät','Spots'],['dots','Pisteet','Dots'],
 ['checker','Ruudukko','Checker'],['fabric','Kangas','Fabric'],['wood','Puu','Wood'],
 ['stone','Kivi','Stone'],['noise','Luonnollinen rakeisuus','Natural grain']
];
let panel=null,actor=null,part=null,pattern=null,scale=null,intensity=null,rotation=null,tint=null,status=null,imageSelect=null,imageScale=null,imageOpacity=null,imageFile=null,layerSelect=null,layerDraft=[],activeLayerIndex=0;
const el=(tag,txt,css)=>{const n=document.createElement(tag);if(txt!==null)n.textContent=txt;if(css)n.style.cssText=css;return n};
const button=(txt,fn)=>{const b=el('button',txt,'min-height:38px;padding:7px 10px;border:1px solid #bba477;border-radius:8px;background:#293d55;color:#fff0d0;flex:1 1 125px');b.type='button';b.addEventListener('click',fn);return b};
function bridge(){return window.AstralAnimationBridge}
function modelKind(g){const id=g?.[0]?.libraryModel;return id==='astral-rabbit-01'?'rabbit':id==='astral-fox-01'?'fox':id==='astral-snake-01'?'snake':null}
function entities(){const b=bridge();return (b?.entities?.()||[]).map(e=>({...e,geometry:b.actorGeometry?.(e.id)||[]})).filter(e=>modelKind(e.geometry))}
function current(){return entities().find(e=>e.id===actor?.value)||null}
function imageLibrary(){try{const x=JSON.parse(localStorage.getItem(IMAGE_KEY)||'null');return x?.version===1&&Array.isArray(x.items)?x.items:[]}catch(_){return []}}
function refreshImages(selected){if(!imageSelect)return;const items=imageLibrary();options(imageSelect,[{value:'',label:tr('Ei omaa kuvaa','No custom image')},...items.map(x=>({value:x.id,label:x.name||x.id}))],selected??imageSelect.value)}
function say(fi,en,bad=false){if(status){status.textContent=tr(fi,en);status.style.color=bad?'#ffb3a8':'#d8efdf'}}
function options(select,items,selected){select.replaceChildren();for(const item of items){const o=el('option',item.label);o.value=item.value;select.append(o)}if(items.some(x=>x.value===selected))select.value=selected;else if(items.length)select.value=items[0].value}
function refreshActors(){
 if(!actor||!bridge())return;
 const old=actor.value,list=entities();
 options(actor,list.map(e=>({value:e.id,label:(e.name||'Hahmo')+' · '+(modelKind(e.geometry)==='rabbit'?'Pupu':modelKind(e.geometry)==='fox'?'Kettu':'Käärme')})),old);
 refreshParts();
}
function readLayer(layer){
 const p=layer||{};pattern.value=p.pattern||'none';scale.value=String(p.scale??4);intensity.value=String(Math.round((p.intensity??.55)*100));rotation.value=String(p.rotation??0);tint.value=p.tint||'#ffffff';
 if(imageSelect)imageSelect.value=p.imageId||'';if(imageScale)imageScale.value=String(p.imageScale??1);if(imageOpacity)imageOpacity.value=String(Math.round((p.imageOpacity??.85)*100));
}
function currentLayer(){return{pattern:pattern.value,scale:Number(scale.value),intensity:Number(intensity.value)/100,rotation:Number(rotation.value),tint:tint.value.toLowerCase(),imageId:imageSelect?.value||null,imageScale:Number(imageScale?.value||1),imageOpacity:Number(imageOpacity?.value??85)/100}}
function syncLayer(){if(!layerDraft.length)layerDraft=[currentLayer()];const i=Math.max(0,Math.min(layerDraft.length-1,activeLayerIndex));layerDraft[i]=currentLayer()}
function refreshLayerOptions(selected=0){if(!layerSelect)return;activeLayerIndex=Math.max(0,Math.min(layerDraft.length-1,selected));options(layerSelect,layerDraft.map((_,i)=>({value:String(i),label:tr('Kerros '+(i+1),'Layer '+(i+1))})),String(activeLayerIndex))}
function refreshParts(){
 const e=current();if(!e||!part)return;
 const old=part.value;options(part,e.geometry.map(p=>({value:p.sourceId,label:(p.jointName||p.name||'Osa')+' · '+(p.material||'')})),old);
 const p=e.geometry.find(x=>x.sourceId===part.value);
 if(p){
  bridge().selectActor?.(e.id);
  layerDraft=Array.isArray(p.texture?.layers)&&p.texture.layers.length?p.texture.layers.slice(0,3).map(x=>({...x})):[{pattern:p.texture?.pattern||(p.material?.startsWith('snake-')?'scales':p.material?.includes('fur')?'fur':'none'),scale:p.texture?.scale??4,intensity:p.texture?.intensity??.55,rotation:p.texture?.rotation??0,tint:p.texture?.tint||'#ffffff',imageId:p.texture?.imageId||null,imageScale:p.texture?.imageScale??1,imageOpacity:p.texture?.imageOpacity??.85}];
  refreshLayerOptions(0);readLayer(layerDraft[0]);refreshImages(layerDraft[0].imageId||'');
 }
}
function save(kind,actorId,expectedGeometry){
 const api=kind==='rabbit'?window.AstralRabbitCharacterD16ZR:kind==='fox'?window.AstralFoxCharacterD16ZS:window.AstralSnakeCharacterD17SA;
 const key=kind==='rabbit'?'astral.character.library.rabbit.v1':kind==='fox'?'astral.character.library.fox.v1':'astral.character.library.snake.v1';
 if(!api?.saveSelected||!bridge()?.selectActor?.(actorId))throw Error('save-target');
 const selected=bridge()?.selection?.();
 const expectedName=kind==='rabbit'?/pupu|rabbit/i:kind==='fox'?/kettu|fox/i:/käärme|snake/i;
 if(!selected||!expectedName.test(selected.name||''))throw Error('save-selection');
 const result=api.saveSelected();
 if(result?.ok!==true)throw Error('save-failed');
 let packet=null;try{packet=JSON.parse(localStorage.getItem(key)||'null')}catch(_){}
 const saved=Array.isArray(packet?.strokes)?packet.strokes:[];
 if(!Array.isArray(expectedGeometry)||saved.length!==expectedGeometry.length)throw Error('save-readback-count');
 const byId=new Map(saved.map(p=>[p.sourceId,p]));
 for(const part of expectedGeometry){
  const copy=byId.get(part.sourceId);
  if(!copy||JSON.stringify(copy.texture??null)!==JSON.stringify(part.texture??null)||copy.material!==part.material)throw Error('save-readback-part');
  if(copy.jointName!==part.jointName||copy.parentJoint!==part.parentJoint||JSON.stringify(copy.points)!==JSON.stringify(part.points)||JSON.stringify(copy.edges)!==JSON.stringify(part.edges))throw Error('save-readback-geometry');
 }
 return result;
}
function spec(){syncLayer();const first=layerDraft[0]||currentLayer();return{...first,layers:layerDraft.map(x=>({...x}))}} 
function removeImage(){
 const id=imageSelect?.value;if(!id){say('Valitse ensin poistettava oma kuva.','Choose a custom image to remove.',true);return}
 const used=entities().some(e=>e.geometry.some(p=>p.texture?.imageId===id||(Array.isArray(p.texture?.layers)&&p.texture.layers.some(layer=>layer.imageId===id))));
 if(used){say('Kuva on käytössä hahmossa. Poista se ensin kaikista sitä käyttävistä pintakerroksista.','This image is in use. Remove it from every character surface layer first.',true);return}
 const items=imageLibrary().filter(x=>x.id!==id);localStorage.setItem(IMAGE_KEY,JSON.stringify({version:1,items}));refreshImages('');say('Kuva poistettiin pintakirjastosta.','Image removed from the surface library.');
}
async function uploadImage(file){
 if(!file||!/^image\/(png|jpeg|webp)$/.test(file.type)){say('Valitse PNG-, JPEG- tai WebP-kuva.','Choose a PNG, JPEG or WebP image.',true);return}
 if(file.size>8*1024*1024){say('Kuva on liian suuri. Enimmäiskoko on 8 Mt.','Image is too large. Maximum size is 8 MB.',true);return}
 const url=URL.createObjectURL(file);
 try{
  const image=new Image();await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(Error('image-decode'));image.src=url});
  const max=384,ratio=Math.min(1,max/Math.max(image.naturalWidth,image.naturalHeight)),canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(image.naturalWidth*ratio));canvas.height=Math.max(1,Math.round(image.naturalHeight*ratio));
  const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0,canvas.width,canvas.height);
  let dataUrl=canvas.toDataURL('image/webp',.78);if(dataUrl.length>210000)dataUrl=canvas.toDataURL('image/jpeg',.68);
  if(dataUrl.length>120000)throw Error('image-compress');
  const items=imageLibrary(),id='img-'+Date.now().toString(36);
  const next=[...items,{id,name:String(file.name||'Oma kuva').replace(/[^\p{L}\p{N} ._-]/gu,'').slice(0,42)||'Oma kuva',width:canvas.width,height:canvas.height,dataUrl}];
  const raw=JSON.stringify({version:1,items:next});
  if(next.length>6||raw.length>500000)throw Error('image-library-full');
  localStorage.setItem(IMAGE_KEY,raw);refreshImages(id);say('Kuva lisättiin pintakirjastoon. Valitse se ja käytä pintaan.','Image added to the surface library. Select it and apply it.');
 }catch(e){say('Kuvan tuonti epäonnistui: '+e.message,'Image import failed: '+e.message,true)}
 finally{URL.revokeObjectURL(url)}
}

function apply(all=false,clear=false){
 const e=current(),b=bridge();if(!e||!b?.updateActorPart){say('Lisää ensin hahmo 3D-työpöydälle.','Add a character to the 3D desk first.',true);return}
 const selected=e.geometry.find(p=>p.sourceId===part.value);if(!selected)return;
 const targets=all?e.geometry.filter(p=>p.material===selected.material):[selected];
 try{
  b.selectActor?.(e.id);
  for(const p of targets){const r=b.updateActorPart(e.id,p.sourceId,{material:p.material,texture:clear?null:spec()});if(!r?.ok)throw Error(r?.reason||'texture-update')}
  const expected=b.actorGeometry?.(e.id);save(modelKind(e.geometry),e.id,expected);refreshParts();
  say(all?'Pintakuvio tallennettu kaikkiin saman materiaalin osiin.':'Pintakuvio tallennettu valittuun osaan.',all?'Texture saved to all parts using this material.':'Texture saved to the selected part.');
 }catch(err){say('Tekstuuria ei voitu tallentaa: '+err.message,'Could not save texture: '+err.message,true)}
}
function install(){
 if(panel)return true;
 const quick=document.querySelector('#astral-d16z-model-quick,#quick-models,#quick-model-panel,#k04h-panel,[data-astral-quick-models]');
 const host=quick||document.getElementById('board-wrap');if(!host)return false;
 panel=el('section',null,'position:relative;z-index:25;margin:8px 0;padding:9px;border:1px solid #9db4b4;border-radius:10px;background:#102638f5;color:#f5efdf;font:12px/1.35 system-ui;display:none;max-height:42vh;overflow:auto;overscroll-behavior:contain');
 panel.id='d17tb-character-textures';
 const head=el('div',null,'display:flex;align-items:center;justify-content:space-between;gap:8px');
 head.append(el('strong',tr('Hahmojen pintatyöpaja','Character surface workshop')));
 const close=button('×',()=>panel.style.display='none');close.style.flex='0 0 38px';head.append(close);panel.append(head);
 const label=(txt,node)=>{const l=el('label',txt,'display:flex;align-items:center;justify-content:space-between;gap:8px;margin:7px 0');l.append(node);panel.append(l);return node};
 actor=label(tr('Hahmo','Character'),el('select'));part=label(tr('Ruumiinosa','Body part'),el('select'));
 layerSelect=label(tr('Pintakerros','Surface layer'),el('select'));layerDraft=[{pattern:'none',scale:4,intensity:.55,rotation:0,tint:'#ffffff',imageId:null,imageScale:1,imageOpacity:.85}];refreshLayerOptions();
 const layerActions=el('div',null,'display:flex;gap:6px;margin:3px 0 7px');layerActions.append(button(tr('Lisää kerros','Add layer'),()=>{syncLayer();if(layerDraft.length>=3){say('Enintään kolme pintakerrosta.','Maximum three surface layers.',true);return}layerDraft.push({...layerDraft[activeLayerIndex]});refreshLayerOptions(layerDraft.length-1);readLayer(layerDraft[layerDraft.length-1])}),button(tr('Poista kerros','Remove layer'),()=>{syncLayer();const i=activeLayerIndex;if(layerDraft.length===1)layerDraft=[{pattern:'none',scale:4,intensity:.55,rotation:0,tint:'#ffffff',imageId:null,imageScale:1,imageOpacity:.85}];else layerDraft.splice(i,1);const next=Math.min(i,layerDraft.length-1);refreshLayerOptions(next);readLayer(layerDraft[next])}));panel?.append(layerActions);
 pattern=label(tr('Pintakuvio','Surface pattern'),el('select'));
 options(pattern,patterns.map(([value,fi,en])=>({value,label:tr(fi,en)})),'none');
 scale=label(tr('Kuvion koko','Pattern scale'),el('input'));scale.type='range';scale.min='.5';scale.max='16';scale.step='.5';
 intensity=label(tr('Voimakkuus','Strength'),el('input'));intensity.type='range';intensity.min='0';intensity.max='100';intensity.step='5';
 rotation=label(tr('Kuvion kierto','Pattern rotation'),el('input'));rotation.type='range';rotation.min='-180';rotation.max='180';rotation.step='5';
 tint=label(tr('Sävyn lisäväri','Tint'),el('input'));tint.type='color';tint.value='#ffffff';
 imageSelect=label(tr('Oma kuvatekstuuri','Custom image texture'),el('select'));refreshImages('');
 imageScale=label(tr('Kuvan toisto','Image repeat'),el('input'));imageScale.type='range';imageScale.min='.25';imageScale.max='8';imageScale.step='.25';imageScale.value='1';
 imageOpacity=label(tr('Kuvan peittävyys','Image opacity'),el('input'));imageOpacity.type='range';imageOpacity.min='0';imageOpacity.max='100';imageOpacity.step='5';imageOpacity.value='85';
 imageFile=el('input',null,'display:none');imageFile.type='file';imageFile.accept='image/png,image/jpeg,image/webp';imageFile.addEventListener('change',()=>{const file=imageFile.files?.[0];imageFile.value='';if(file)uploadImage(file)});
 const actions=el('div',null,'display:flex;flex-wrap:wrap;gap:6px;margin-top:8px');
 actions.append(button(tr('Tuo oma kuva','Import an image'),()=>imageFile.click()));
 actions.append(button(tr('Poista kuva kirjastosta','Remove image from library'),removeImage));
 actions.append(button(tr('Käytä valittuun osaan','Apply to selected part'),()=>apply(false,false)));
 actions.append(button(tr('Käytä saman materiaalin osiin','Apply to same material'),()=>apply(true,false)));
 actions.append(button(tr('Poista pintakuvio','Remove pattern'),()=>apply(false,true)));
 panel.append(actions,imageFile);
 status=el('p',tr('Valitse hahmo ja ruumiinosa. Muutokset tallennetaan hahmon omaan kirjastoon.','Choose a character and body part. Changes are saved to that character library.'),'margin:8px 0 0;min-height:18px');status.setAttribute('role','status');status.setAttribute('aria-live','polite');panel.append(status);
 actor.addEventListener('change',()=>{bridge()?.selectActor?.(actor.value);refreshParts()});
 part.addEventListener('change',refreshParts);
 layerSelect.addEventListener('change',()=>{syncLayer();activeLayerIndex=Math.max(0,Math.min(layerDraft.length-1,Number(layerSelect.value)||0));readLayer(layerDraft[activeLayerIndex])});
 if(quick)host.append(panel);else host.append(panel);
 const open=button(tr('Pintatyöpaja','Surface tools'),()=>{
  const opening=panel.style.display==='none';
  if(opening){
   const animationToggle=document.getElementById('astral-d16r-toggle'),animationPanel=document.getElementById('astral-d16r-panel');
   if(animationToggle&&animationPanel&&!animationPanel.hidden)animationToggle.click();
   const modelToggle=document.getElementById('k04h-toggle'),modelPanel=document.getElementById('k04h-panel');
   if(modelToggle&&modelPanel&&!modelPanel.hidden)modelToggle.click();
   for(const [buttonId,panelId] of [['astral-d16s-toggle','astral-d16s-panel'],['astral-d16r-toggle','astral-d16r-panel']]){
    const toggle=document.getElementById(buttonId),other=document.getElementById(panelId);
    if(toggle&&other&&!other.hidden)toggle.click();
   }
  }
  panel.style.display=opening?'block':'none';refreshActors();
 });
 const modelToggle=document.getElementById('k04h-toggle'),modelPanel=document.getElementById('k04h-panel');
 modelToggle?.addEventListener('click',()=>{if(modelPanel&&!modelPanel.hidden)panel.style.display='none'});
 open.id='d17tb-texture-toggle';open.style.cssText+=quick?';position:relative;z-index:26;max-width:100%;margin:6px 0':';position:absolute;top:58px;left:8px;z-index:26;max-width:145px';
 host.append(open);
 refreshActors();
 return true;
}
function boot(){if(install())return;const o=new MutationObserver(()=>{if(install())o.disconnect()});o.observe(document.body,{childList:true,subtree:true})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
window.AstralCharacterTexturesD17TB=Object.freeze({version:'D17TB.2',install,refresh:refreshActors,status:()=>({installed:!!panel,patterns:patterns.map(x=>x[0]),characters:entities().length,images:imageLibrary().length,imageLibraryKey:IMAGE_KEY})});
})();