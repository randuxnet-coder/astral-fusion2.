/* ASTRAL D05a – one 3D canvas, multiple immutable model instances, sample clips.
   Animation data is stored separately from editable XYZ drafts. */
(()=>{'use strict';
if(window.AstralAnimator)return;
const tr=(fi,enText)=>document.documentElement.lang==='en'?enText:fi;
const $=id=>document.getElementById(id);
const BRIDGE=()=>window.AstralAnimationBridge;
// Test controls are deliberately absent from the public production alias,
// even if this exact approved build is later assigned to it.
const TEST_PREVIEW_ENABLED=window.location.hostname.endsWith('-randuxnet-4977.vercel.app');
const actorCapacity=()=>BRIDGE()?.previewActorCapacity||12;
const rabbitLoadRequested=new URLSearchParams(location.search).get('rabbitLoad')==='1';
const rabbitLoadEnabled=()=>rabbitLoadRequested&&actorCapacity()>12;
let rabbitLoadBusy=false,rabbitLoadStatus='';
const KEY='astral.animation.scene.d05a.v1',FREQ='astral.animation.quick.d05a.v1';
const button=(fi,enText)=>{const b=document.createElement('button');b.type='button';b.textContent=tr(fi,enText);return b};
const wrap=(tag,cls)=>{const n=document.createElement(tag);if(cls)n.className=cls;return n};
let enabled=false,playing=false,raf=0,lastStamp=null,lastRender=-Infinity,t=0,speed=1,selected=null,focusedActorId=null,entries=[],panelMode='closed',quickData={last:'add',counts:{}};
let timeline=null,circus=null;
let entryButton,topButton,dock,strip,toolsPane,trackPane,examplesPane,explodePane,slider,output,statusText,playButton,explodeSlider,sceneList;
const presets=()=>BRIDGE()?.presets||[];
const sceneObjects=window.AstralSceneObjects;
function safeLoad(){
 try{
  const raw=JSON.parse(localStorage.getItem(KEY)||'null');
  if(raw?.version===1&&Array.isArray(raw.entries)){
   sceneObjects.restore(raw.objects,raw.campfire);
   window.AstralRoutesD07a?.restore?.(raw.routes);
   timeline=window.AstralSequencerD08b?.sanitize?.(raw.timeline)||null;
   circus=window.AstralTentD08c1?.cleanTent?.(raw.circus)||null;window.AstralTentD08c1?.configure?.(circus);
   entries=raw.entries.filter(e=>e&&typeof e.id==='string'&&e.id.length<210&&presets().some(p=>p.id===e.clip))
    .slice(0,actorCapacity()).map(e=>({id:e.id,clip:e.clip,start:Number.isFinite(e.start)?Math.max(0,Math.min(12,e.start)):0,
      ...BRIDGE().placement(e),jointTracks:window.AstralJointD07f?.sanitizeTracks?.(e.jointTracks)||[],motion:window.AstralCharacterMotionD07c?.sanitizeConfig(e.motion),
      motionBindings:window.AstralCharacterMotionD07c?.sanitizeBindings(e.motionBindings),
      scale:window.AstralAttachmentD08a?.cleanScale?.(e.scale)||1,
      attachment:window.AstralAttachmentD08a?.cleanAttachment?.(e.attachment,e.id)||null,
      physics:window.AstralGravityD08c0?.cleanPhysics?.(e.physics)||null,
      ...(e.assetTag==='magician'||e.assetTag==='hat'||e.assetTag==='rabbit'||e.assetTag==='pigeon'||e.assetTag==='audience'?{assetTag:e.assetTag}:{}),
      ...(e.assetTag==='audience'?{audienceIndex:Math.max(0,Math.min(3,Math.floor(Number(e.audienceIndex)||0)))}:{}),
      ...(e.assetTag==='pigeon'?{pigeonIndex:Math.max(0,Math.min(2,Number(e.pigeonIndex)||0))}:{}),
      routeId:typeof e.routeId==='string'?e.routeId:null,followRoute:e.followRoute===true,
      routeSeconds:Number.isFinite(e.routeSeconds)?Math.max(1,Math.min(12,e.routeSeconds)):12,turnWithPath:e.turnWithPath!==false,
      flightTrim:BRIDGE().placement({position:e.flightTrim}).position,...(e.cityRole==='dragon'?{cityRole:'dragon'}:{}),
      layers:BRIDGE().layersOf(e)}));
  }
 }catch{}
 try{const o=JSON.parse(localStorage.getItem(FREQ)||'null');if(o&&typeof o.last==='string'&&o.counts&&typeof o.counts==='object')quickData={last:o.last,counts:o.counts};}catch{}
}
function save(){
 try{localStorage.setItem(KEY,JSON.stringify({version:1,entries,objects:sceneObjects.serialize(),routes:window.AstralRoutesD07a?.serialize?.()||[],timeline,circus}));}catch{}
}
function use(action){
 quickData.last=action;
 quickData.counts[action]=Math.min(99999,(Number(quickData.counts[action])||0)+1);
 try{localStorage.setItem(FREQ,JSON.stringify(quickData));}catch{}
}
function message(v){if(statusText)statusText.textContent=v;}
function stop(reset=false){
 playing=false;lastStamp=null;lastRender=-Infinity;
 if(raf)cancelAnimationFrame(raf);
 raf=0;
 if(playButton)playButton.textContent=tr('▶ Toista','▶ Play');
 if(reset)t=0;
}
function redraw(){
 if(!enabled)return;
 window.AstralDayNightD14I?.setFrame?.(t);
 window.AstralWizardResidenceD15C?.onFrame?.(t,entries);
 if(slider){slider.max=String(timelineLength());slider.value=String(t);}
 if(output)output.textContent=t.toFixed(1)+' / '+timelineLength().toFixed(1)+' s';
 sceneObjects.preview(placementSession?.draft?{id:placementSession.id,position:placementSession.draft.position}:null);
 if(panelMode==='explode')return;
 const valid=entries.filter(e=>BRIDGE()?.resolve(e.id));
 if(!valid.length){
  const cfg=sceneObjects.record('campfire');
  window.AstralCampfire.sample([],t,placementSession?.id==='campfire'?placementSession.draft.position:sceneObjects.position(cfg));
  BRIDGE()?.restore();return;
 }
 const section=window.AstralSequencerD08b?.frame?.(timeline,valid,t);
 window.AstralTentD08c1?.configure?.(circus);
 window.AstralArchitectureD14A?.configure?.(circus);
 window.AstralCircusD08c2?.configure?.(circus);
 window.AstralCircusShowD08d?.configure?.(circus,timeline);
 window.AstralAudienceHomeD13?.configure?.(circus);
 window.AstralObserverD13B?.configure?.(circus);
 window.AstralRabbitTunnelD08f?.configure?.(circus,timeline);
 window.AstralRabbitTunnelD08f?.setFrame?.(t,section?.entries||valid);
 window.AstralTentD08c1?.setFrame?.(t,section?.environment?.tentHoleAt??circus?.manualBurnAt??null);
 const prepared=window.AstralGravityD08c0?.prepare?.(section?.entries||valid,t)||section?.entries||valid;
 const permitted=window.AstralTentD08c1?.normalizeActors?.(prepared,id=>BRIDGE()?.resolve(id)?.name)||prepared;
 const active=window.AstralTentD08c1?.guardEntries?.(permitted,id=>window.AstralRoutesD07a?.coords?.(id))||permitted;
 window.AstralD17S?.setTime?.(t);
 const result=BRIDGE().animate(active,section?.localTime??t,placementSession?.id==='campfire'?placementSession.draft.position:null,t);
 const camp=window.AstralCampfire.status();
 if(camp.enabled&&panelMode==='closed'){
  const labels={off:['sammuksissa','off'],igniting:['syttyy','igniting'],burning:['palaa','burning'],extinguishing:['hiipuu','fading']};
  message(tr('Nuotio · ','Campfire · ')+tr(...labels[camp.state]));
 }
 if(!result.ok)message(tr('Animaatiota ei voitu näyttää.','Animation unavailable.'));
 return result;
}
let contactCursor=0;
function tick(stamp){
 if(!playing||!enabled)return;
 if(lastStamp!=null)t=Math.min(timelineLength(),t+Math.max(0,stamp-lastStamp)/1000*speed);
 lastStamp=stamp;
 if(stamp-lastRender>=40||t>=timelineLength()){
  const previous=contactCursor;redraw();lastRender=stamp;contactCursor=t;
  const from=window.AstralSequencerD08b?.locate?.(timeline,previous),to=window.AstralSequencerD08b?.locate?.(timeline,t);
  const start=from?.index===to?.index?from.localTime:0;
  for(const hit of window.AstralCampfire.eventsBetween(start,to?.localTime??t))document.dispatchEvent(new CustomEvent('astral:scene-contact',{detail:hit}));
 }
 if(t>=timelineLength()){stop();return;}
 raf=requestAnimationFrame(tick);
}
function togglePlay(){
 window.AstralJointD07f?.cancel?.();
 window.AstralGestureD07e?.cancel?.();
 if(playing){stop();return;}
 if(!entries.length){message(tr('Lisää ensin animoitava objekti.','Add an object to animate first.'));return;}
 if(panelMode==='explode'||panelMode==='place'||panelMode==='route'||panelMode==='motion'){
  if(placementSession){placementPointer=null;placementSession=null;save();}
  BRIDGE()?.restore();
  panelMode='closed';renderPane();
 }
 if(t>=timelineLength())t=0;
 contactCursor=t;playing=true;lastStamp=null;lastRender=-Infinity;
 playButton.textContent=tr('⏸ Tauko','⏸ Pause');
 raf=requestAnimationFrame(tick);
}
// Never silently fall back to the first actor when a different, not-yet-animated
// model was explicitly selected in 3D. That caused Dragon → Fly to animate Cat.
function getSelectedEntry(){
 const found=entries.find(e=>e.id===selected);
 return found||(!selected?entries[0]||null:null);
}
function focusedActor(){
 const api=BRIDGE();
 if(focusedActorId){
  const explicit=api?.resolve(focusedActorId);
  if(explicit)return explicit;
 }
 // The 3D scene's actual current target outranks a previously stored track.
 // This is important when focus events were blocked by an old marker overlay.
 return api?.selection()||(selected?api?.resolve(selected):null)||null;
}
function focusActor(id){
 const actor=BRIDGE()?.resolve(id);
 if(!actor)return false;
 selected=id;focusedActorId=id;
 return true;
}

async function importModel(kind){
 stop();BRIDGE()?.restore();
 if(kind==='dragon'){
  if(typeof window.astralInsertDragon!=='function'){message(tr('Lohikäärmemalli puuttuu.','Dragon model unavailable.'));return false;}
  const ok=window.astralInsertDragon();
  if(!ok){message(tr('Lohikäärmettä ei voitu lisätä.','Could not add dragon.'));return false;}
 }else if(kind==='cat'){
  try{
   const response=await fetch('./astral-kissa-3d.json',{cache:'no-store'});
   if(!response.ok)throw Error('HTTP '+response.status);
   const result=BRIDGE().insertCat(await response.json());
   if(!result.ok)throw Error(result.reason||'invalid');
  }catch(e){message(tr('Kissaa ei voitu lisätä: ','Could not add cat: ')+e.message);return false;}
 }else return false;
 // The model importer changes the original editor's selected stroke.
 // Capture it *before* the scene contains competing existing animation tracks.
 const created=BRIDGE()?.selection();
 if(created)focusActor(created.id);
 const added=created?addExisting(created.id):add();
 if(added){panelMode='closed';renderPane();message(tr('Malli lisätty kohtaukseen ja animaatioon.','Model added to scene and animation.'));}
 return added;
}
function addCharacter(parts,label,clipId){
 if(entries.length>=actorCapacity())return false;
 stop();BRIDGE().restore();
 const actor=BRIDGE().insertCharacter(parts,label);
 if(!actor||!addExisting(actor.id))return false;
 clip(clipId);return true;
}
let cityBusy=false;
async function openCity(){
 if(cityBusy)return;cityBusy=true;
 try{
  const prior=entries.find(e=>e.cityRole==='dragon'&&BRIDGE().resolve(e.id));
  if(prior){t=0;panelMode='closed';renderPane();redraw();BRIDGE().frameCity([[-1.9,-.55,-1.5],[2.2,1.8,1],[1.7,-.55,.7],[-1.9,1.6,1]]);return;}
  if(BRIDGE().entities().length||entries.length||sceneObjects.ids().length||window.AstralCampfire.config().enabled){
   message(tr('Avaa kaupunkimalli tyhjälle työpöydälle.','Open the city model on an empty workdesk.'));return;
  }
  if(!await importModel('dragon'))throw Error('dragon');
  const dragon=getSelectedEntry();
  Object.assign(dragon,{clip:'cityflight',rotation:[0,0,0],layers:[{type:'fire',enabled:true,start:5.1,duration:1.8}]});
  t=5.82;redraw();
  const p=window.AstralDynamicPreview.instances()[0];
  const center=[-.35,-.40,.10];
  // D16C: first WebGL frame can still be pending. Preserve the dragon and continue with rabbit/city.
  if(p&&Array.isArray(p.position)&&p.position.length===3)dragon.flightTrim=center.map((v,i)=>v-p.position[i]);
  window.AstralCampfire.edit({position:center,enabled:true,anchor:null});
  BRIDGE().restore();
  if(!addCharacter(window.AstralCity.rabbit(document.documentElement.lang==='en'),tr('Jänö','Rabbit'),'orbit'))throw Error('rabbit');
  for(const position of [[-1.15,-.4,-.85],[-.36,-.4,-1.25],[.49,-.4,-1.04],[1.28,-.4,-.73],[1.4,-.4,.16],[-1.42,-.4,.29]]){
   sceneObjects.move(sceneObjects.add(),{position});
  }
  dragon.cityRole='dragon';t=0;focusActor(dragon.id);panelMode='closed';save();renderPane();redraw();
  BRIDGE().frameCity([[-1.9,-.55,-1.5],[2.2,1.8,1],[1.7,-.55,.7],[-1.9,1.6,1]]);
 }catch(error){message(tr('Kohtauksen luonti keskeytyi: ','Scene setup stopped: ')+error.message);}
 finally{cityBusy=false;}
}
function addExisting(id){
 if(playing)stop();
 if(placementSession){
  // Persist the just-positioned actor before switching tools; never keep a
  // stale placement pointer alive when + Animaatio opens another panel.
  placementPointer=null;placementSession=null;save();
  BRIDGE()?.restore();
 }
 const actor=BRIDGE()?.resolve(id);
 if(!actor)return false;
 const exists=entries.some(e=>e.id===id);
 if(!exists){
  if(entries.length>=actorCapacity()){message(tr('Enintään '+actorCapacity()+' animaatiota.','Maximum '+actorCapacity()+' animations.'));return false;}
  entries.push({id,clip:'idle',start:0,position:[0,0,0],rotation:[0,0,0],layers:[]});
 }
 focusActor(id);
 BRIDGE()?.selectActor?.(id);
 panelMode='tracks';
 save();if(!window.AstralAssistantMotionD16M?.batching?.()){redraw();renderPane();}
 message((exists?tr('Animaatioraita on jo olemassa: ','Animation track already exists: '):
   tr('Animaatio lisätty: ','Animation added: '))+actor.name+
   ' · '+entries.length+tr(' raitaa',' tracks'));
 return true;
}
function add(){
 const actor=focusedActor();
 const available=BRIDGE()?.entities()?.filter(a=>!!BRIDGE()?.resolve(a.id))||[];
 const unattached=available.filter(a=>!entries.some(e=>e.id===a.id));
 if(actor&&!entries.some(e=>e.id===actor.id))return addExisting(actor.id);
 // A stale cat selection must never silently eat a requested dragon track.
 // If a different scene actor still lacks a track, show an explicit one-tap list.
 if(unattached.length){
  pane('actors');
  message(actor?tr('Valittu on jo animoitu. Valitse listasta lisättävä hahmo.','Already animated. Choose another actor below.'):
    tr('Valitse listasta hahmo, jolle animaatio lisätään.','Choose an actor to animate below.'));
  return false;
 }
 if(actor)return addExisting(actor.id);
 pane('actors');
 message(tr('Valitse hahmo listasta.','Choose an actor below.'));
 return false;
}
function remove(id){
 stop();BRIDGE()?.restore();
 entries=entries.filter(e=>e.id!==id);
 if(selected===id)selected=entries[0]?.id||null;
 save();renderPane();redraw();
}
function clip(id){
 const p=presets().find(p=>p.id===id);
 if(!p)return;
 const actor=focusedActor();
 // Selecting a preset with a focused but untracked 3D actor also creates
 // that actor's track. Never apply the preset to a different old track.
 if(actor&&!entries.some(e=>e.id===actor.id)){
  if(!addExisting(actor.id))return;
 }
 const e=getSelectedEntry();
 if(!e){
  pane('actors');
  message(tr('Valitse ensin animaation kohde listasta.','First choose an animation target.'));
  return;
 }
 if(window.AstralTentD08c1&&!window.AstralTentD08c1.canClip(e,id,BRIDGE()?.resolve(e.id)?.name)){
  message(tr('Tälle hahmolle lentoliike ei ole sallittu. Pupu voi loikkia, ei lentää.',
   'This character cannot fly. Rabbit may hop, not fly.'));return;
 }
 e.clip=id;focusActor(e.id);save();if(!window.AstralAssistantMotionD16M?.batching?.()){redraw();renderPane();}
 message(tr('Esimerkkianimaatio ','Sample clip ')+p[document.documentElement.lang==='en'?'en':'fi']+
   tr(' → ',' → ')+(BRIDGE()?.resolve(e.id)?.name||e.id));
}
/* Astral D05a2 – scene-local, single-selected-actor placement.
   Shares the existing stage and bridge. No model geometry saves. */
let placementSession=null,placementPointer=null,placementAxis=1;
const clonePlacement=e=>({
 position:Array.isArray(e?.position)?e.position.slice():[0,0,0],
 rotation:Array.isArray(e?.rotation)?e.rotation.slice():[0,0,0]
});
// D05b1: additive layers are scene data, never model edits.
function activeLayerEntry(){
 const actor=focusedActor(),entry=entries.find(e=>e.id===actor?.id);
 return actor&&entry?.id.startsWith('dragon:')?entry:null;
}
function addLayer(kind){
 const entry=activeLayerEntry();
 const spec=BRIDGE()?.layerTypes?.find(x=>x.id===kind);
 if(!entry||!spec){
  message(tr('Valitse ensin lohikäärmeen animaatioraita.','Select dragon animation first.'));
  return false;
 }
 entry.layers=BRIDGE().layersOf(entry);
 if(entry.layers.some(x=>x.type===kind)){
  message(tr('Tämä kerros on jo lisätty.','That layer already exists.'));
  return false;
 }
 if(entry.layers.length>=4)return false;
 const start=Math.max(0,Math.min(11.5,Math.round(t*10)/10));
 entry.layers.push({type:kind,start,duration:Math.min(2,12-start),enabled:true});
 save();redraw();renderPane();
 message(tr('Lisätty kerros: ','Layer added: ')+tr(spec.fi,spec.en));
 return true;
}
function updateLayer(kind,patch){
 const entry=activeLayerEntry();if(!entry)return false;
 const target=entry.layers?.find(x=>x.type===kind);
 if(!target)return false;
 Object.assign(target,patch);
 entry.layers=BRIDGE().layersOf(entry);
 save();redraw();
 return true;
}
function removeLayer(kind){
 const entry=activeLayerEntry();if(!entry)return false;
 entry.layers=(entry.layers||[]).filter(x=>x.type!==kind);
 save();redraw();renderPane();return true;
}
function layerControls(parent){
 const actor=focusedActor(),entry=activeLayerEntry();
 const header=wrap('div','anim-layer-header');
 const title=wrap('strong');
 title.textContent=tr('Animaatiokerrokset','Animation layers');header.append(title);
 const desc=wrap('p','anim-note');
 desc.textContent=entry?tr('Perusliike jatkuu kerrosten aikana. Aseta aloitusaika ja kesto jokaiselle.',
 'Base motion continues under layers. Choose start time and duration.'):
 tr('Ensimmäinen nivelkerrostesti toimii lohikäärmeellä. Valitse lohikäärme Kohteista.',
 'First joint-layer test supports the dragon. Select Dragon in Actors.');
 parent.append(header,desc);
 if(!entry){
  const choose=button('Valitse lohikäärme','Select dragon');
  choose.onclick=()=>pane('actors');parent.append(choose);return;
 }
 const row=wrap('div','anim-layer-add');
 for(const spec of BRIDGE()?.layerTypes||[]){
  const b=button('+ '+spec.fi,'+ '+spec.en);
  b.dataset.addLayer=spec.id;
  b.disabled=(entry.layers||[]).some(x=>x.type===spec.id);
  b.onclick=()=>addLayer(spec.id);row.append(b);
 }
 parent.append(row);
 const camp=window.AstralCampfire;
 if(camp){
  const line=wrap('div','anim-layer-line');line.className+=' anim-campfire-line';
  const status=camp.status();
  const toggle=button(status.enabled?'Poista nuotio':'Lisää nuotio',status.enabled?'Remove campfire':'Add campfire');
  toggle.onclick=()=>{camp.setEnabled(!camp.status().enabled);save();redraw();renderPane();};
  const aim=button('Kohdista tulen reitille','Place on fire path');aim.disabled=!status.enabled;
  aim.onclick=()=>{const ok=camp.placeAtFire(window.AstralDynamicPreview?.instances?.());
    if(ok){save();redraw();message(tr('Nuotio sijoitettu nykyisen tulen XYZ-reitille.','Campfire placed on current XYZ fire path.'));}
    else message(tr('Siirrä aikajana tulensyöksyn kohdalle ja yritä uudelleen.','Scrub to a visible flame and try again.'));
  };
  const place=button('Sijoita nuotio','Place campfire');
  place.disabled=!status.enabled;
  place.onclick=()=>placeObject('campfire');
  const undo=button('Kumoa nuotio','Undo campfire'),redo=button('Palauta nuotio','Redo campfire');
  undo.disabled=!status.canUndo;redo.disabled=!status.canRedo;
  for(const [b,act] of [[undo,camp.undo],[redo,camp.redo]])b.onclick=()=>{act();save();redraw();renderPane();};
  const details=wrap('details'),summary=wrap('summary');summary.textContent=tr('Nuotio','Campfire');
  line.append(toggle,place,aim,undo,redo);details.append(summary,line);parent.append(details);
 }
 for(const layer of BRIDGE()?.layersOf(entry)||[]){
  const spec=BRIDGE().layerTypes.find(x=>x.id===layer.type);
  const box=wrap('section','anim-layer-row');box.dataset.layer=layer.type;
  const top=wrap('div','anim-layer-line');
  const caption=wrap('strong');caption.textContent=tr(spec.fi,spec.en);
  top.append(caption);
  const active=wrap('input');active.type='checkbox';active.checked=layer.enabled;
  active.setAttribute('aria-label',tr('Kerros käytössä','Layer enabled')+' '+tr(spec.fi,spec.en));
  active.dataset.layerEnabled=layer.type;active.onchange=()=>updateLayer(layer.type,{enabled:active.checked});
  const activeLabel=wrap('label');activeLabel.textContent=tr('Käytössä','Enabled');
  activeLabel.append(active);top.append(activeLabel);
  const remove=button('Poista','Remove');remove.dataset.layerRemove=layer.type;
  remove.onclick=()=>removeLayer(layer.type);top.append(remove);box.append(top);
  for(const field of ['start','duration']){
   const line=wrap('div','anim-layer-line');
   const label=wrap('label');
   label.textContent=field==='start'?tr('Alku','Start'):tr('Kesto','Duration');
   const slider=wrap('input');slider.type='range';slider.step='0.1';
   slider.min=field==='start'?'0':'0.2';
   slider.max=field==='start'?'11.8':String(Math.max(.2,12-layer.start));
   slider.value=String(layer[field]);slider.dataset.layerValue=layer.type+':'+field;
   const output=wrap('output');output.textContent=layer[field].toFixed(1)+' s';
   slider.oninput=()=>{
    const next=Number(slider.value);
    if(!Number.isFinite(next))return;
    const patch=field==='start'?{start:next,duration:Math.min(layer.duration,12-next)}:{duration:next};
    if(updateLayer(layer.type,patch))output.textContent=next.toFixed(1)+' s';
   };
   slider.onchange=()=>renderPane();
   line.append(label,slider,output);box.append(line);
  }
  parent.append(box);
 }
}
function placementLabel(){
 const e=getSelectedEntry(),actor=e&&BRIDGE()?.resolve(e.id);
 return actor?.name||tr('Valitse ensin hahmo','Select an actor');
}
function placeActive(){return enabled&&panelMode==='place'&&!!placementSession}
function ensurePlacement(e){
 if(!Array.isArray(e.position)||e.position.length!==3)e.position=[0,0,0];
 if(!Array.isArray(e.rotation)||e.rotation.length!==3)e.rotation=[0,0,0];
 return e;
}
function placeStatus(){
 const out=$('astral-place-status'),e=getSelectedEntry();
 if(!out||!e)return;
 const f=x=>(Math.round(x*100)/100).toLocaleString(document.documentElement.lang==='en'?'en-US':'fi-FI');
 out.textContent=tr('Vain ','Only ')+placementLabel()+
  ' · XYZ '+e.position.map(f).join(' / ')+
  ' · '+tr('Kierto','Rotation')+' '+e.rotation.map(x=>Math.round(x)+'°').join(' / ');
}
function beginPlace(){
 stop();
 BRIDGE()?.restore();
 const e=getSelectedEntry();
 if(!e||!BRIDGE()?.resolve(e.id)){
  panelMode='actors';renderPane();
  message(tr('Valitse hahmo kohdasta Hahmot tai lisää uusi malli.','Choose actor or add a new model.'));
  return false;
 }
 ensurePlacement(e);
 t=0;selected=e.id;placementSession={id:e.id,base:clonePlacement(e),cancelled:false};
 placementPointer=null;
 BRIDGE()?.selectActor?.(e.id);
 panelMode='place';
 renderPane();redraw();placeStatus();
 message(tr('Sijoita: vain valittu hahmo liikkuu. Vedä yhdellä sormella.','Place: only selected actor moves. Drag with one finger.'));
 return true;
}
function endPlace(cancel=false){
 if(!placementSession){panelMode='closed';renderPane();return;}
 const entry=entries.find(e=>e.id===placementSession.id);
 if(cancel&&entry){
  entry.position=placementSession.base.position.slice();
  entry.rotation=placementSession.base.rotation.slice();
 }
 placementPointer=null;placementSession=null;save();panelMode='closed';
 BRIDGE()?.restore();renderPane();redraw();
 message(cancel?tr('Sijoittelu peruttu.','Placement cancelled.'):tr('Kohteen paikka tallennettu kohtaukseen.','Object placement saved to the scene.'));
}
function placeSelected(id){
 if(!BRIDGE()?.resolve(id))return false;
 if(placementSession)save();
 focusActor(id);
 BRIDGE()?.selectActor?.(id);
 // Switch actor without touching its peers; cancel any drag in progress.
 placementSession=null;placementPointer=null;
 return beginPlace();
}
function updatePlacement(change,commit=true){
 const e=entries.find(e=>e.id===placementSession?.id);
 if(!e)return false;
 ensurePlacement(e);
 change(e);
 e.position=e.position.map(n=>Math.max(-12,Math.min(12,Number.isFinite(n)?n:0)));
 e.rotation=e.rotation.map(n=>Math.max(-180,Math.min(180,Number.isFinite(n)?n:0)));
 redraw();placeStatus();
 if(commit)save();
 return true;
}
function placeObject(id){
 const obj=sceneObjects.record(id);if(!obj)return;
 stop();placementPointer=null;
 placementSession={id,draft:{position:sceneObjects.position(obj).slice(),rotation:[0,0,0],anchor:obj.anchor}};
 panelMode='place';renderPane();
}
function placementControls(parent){
 if(placementSession?.draft){
  const draft=placementSession.draft;
  const row=wrap('div','anim-place-row'),out=wrap('output');out.id='camp-xyz';
  const refresh=()=>{out.value=draft.position.map(x=>x.toFixed(2)).join(' / ');redraw();};
  const hint=wrap('p','anim-note');hint.textContent=tr('Vedä kohdetta kankaalla. Säädä syvyyttä painikkeilla.','Drag the object on the canvas. Use the buttons for depth.');
  for(const delta of [-.25,.25]){
   const b=button(delta<0?'Syvyys −':'Syvyys +',delta<0?'Depth −':'Depth +');
   b.onclick=()=>{draft.anchor=null;draft.position[2]=Math.max(-12,Math.min(12,draft.position[2]+delta));refresh();};row.append(b);
  }
  const snap=button('Lähin kiinteä magneetti','Nearest static magnet');
  snap.onclick=()=>{const a=BRIDGE().nearestAnchor(draft.position);
   if(a){draft.anchor={uid:a.uid,role:a.role};draft.position=a.position;refresh();}
   else message(tr('Kohtauksessa ei ole kiinteää magneettikohdetta.','No static magnet target in this scene.'));};
  const done=button('Valmis','Done'),cancel=button('Peruuta','Cancel');
  done.onclick=()=>{sceneObjects.move(placementSession.id,draft);endPlace();};
  cancel.onclick=()=>endPlace(true);
  row.append(snap,done,cancel);parent.append(hint,row,out);refresh();return;
 }
 const current=getSelectedEntry();
 if(!current)return;
 ensurePlacement(current);
 const actorRow=wrap('div','anim-place-row');
 const target=document.createElement('select');
 target.id='astral-place-actor';target.setAttribute('aria-label',tr('Sijoitettava hahmo','Actor to place'));
 for(const e of entries){
  const a=BRIDGE()?.resolve(e.id);if(!a)continue;
  const opt=new Option(a.name+' · '+e.clip,e.id);target.append(opt);
 }
 target.value=current.id;
 target.onchange=()=>placeSelected(target.value);
 actorRow.append(target);
 const hint=wrap('span','anim-note');
 hint.textContent=tr('Vedä hahmoa sormella. Muut lukittu.','Drag the selected actor. Others locked.');
 actorRow.append(hint);parent.append(actorRow);
 const rotation=wrap('div','anim-place-row');
 const axis=document.createElement('select');axis.id='astral-place-axis';
 axis.setAttribute('aria-label',tr('Kiertoakseli','Rotation axis'));
 for(const label of ['X','Y','Z']){const o=new Option(label,label);axis.add(o);}
 axis.value=['X','Y','Z'][placementAxis];rotation.append(axis);
 const slider=wrap('input');slider.type='range';slider.min='-180';slider.max='180';slider.step='1';
 slider.id='astral-place-rotate';slider.value=String(current.rotation[placementAxis]);
 slider.setAttribute('aria-label',tr('Kierrä valittua hahmoa','Rotate selected actor'));
 const output=wrap('output');output.id='astral-place-angle';output.textContent=slider.value+'°';
 axis.onchange=()=>{placementAxis=['X','Y','Z'].indexOf(axis.value);slider.value=String(getSelectedEntry().rotation[placementAxis]);output.textContent=slider.value+'°';};
 slider.oninput=()=>{const val=Number(slider.value);output.textContent=val+'°';updatePlacement(e=>e.rotation[placementAxis]=val,false);};
 slider.onchange=()=>save();
 rotation.append(slider,output);
 const minus=button('−15°','−15°');minus.onclick=()=>{
  updatePlacement(e=>{e.rotation[placementAxis]-=15;slider.value=String(e.rotation[placementAxis])});
  output.textContent=slider.value+'°';
 };
 const plus=button('+15°','+15°');plus.onclick=()=>{
  updatePlacement(e=>{e.rotation[placementAxis]+=15;slider.value=String(e.rotation[placementAxis])});
  output.textContent=slider.value+'°';
 };
 rotation.append(minus,plus);parent.append(rotation);
 const depth=wrap('div','anim-place-row');
 const down=button('Syvyys −','Depth −');
 down.onclick=()=>updatePlacement(e=>e.position[2]-=.25);
 const up=button('Syvyys +','Depth +');
 up.onclick=()=>updatePlacement(e=>e.position[2]+=.25);
 const reset=button('Nollaa','Reset');
 reset.onclick=()=>{
  updatePlacement(e=>{e.position=[0,0,0];e.rotation=[0,0,0];});
  const el=$('astral-place-rotate');if(el)el.value='0';
  const val=$('astral-place-angle');if(val)val.textContent='0°';
 };
 const cancel=button('Peruuta','Cancel');cancel.onclick=()=>endPlace(true);
 const done=button('Valmis','Done');done.onclick=()=>endPlace(false);
 depth.append(down,up,reset,cancel,done);parent.append(depth);
 const status=wrap('p','anim-note');status.id='astral-place-status';status.setAttribute('role','status');
 parent.append(status);placeStatus();
}
function installPlacementInput(stage,canvas){
 if(!canvas||stage.dataset.astralPlacementInstalled)return;
 stage.dataset.astralPlacementInstalled='1';
 const eligible=e=>placeActive()&&(e.target===canvas||canvas.contains(e.target));
 const block=e=>{e.preventDefault();e.stopImmediatePropagation();};
 stage.addEventListener('pointerdown',e=>{
  if(!eligible(e))return;
  block(e);
  if(placementPointer){placementPointer.cancelled=true;return;}
  if(e.button!==0&&e.pointerType==='mouse')return;
  const entry=placementSession.draft||entries.find(x=>x.id===placementSession.id);if(!entry)return;
  const start=clonePlacement(entry);
  placementPointer={id:e.pointerId,x:e.clientX,y:e.clientY,start,anchor:entry.anchor,cancelled:false,lastAt:0,
    right:BRIDGE()?.worldDrag(placementSession.draft?.position||placementSession.id,1,0),
    up:BRIDGE()?.worldDrag(placementSession.draft?.position||placementSession.id,0,1)};
  try{canvas.setPointerCapture?.(e.pointerId)}catch{}
 },true);
 stage.addEventListener('pointermove',e=>{
  if(!eligible(e))return;
  block(e);
  const p=placementPointer;
  if(!p||p.id!==e.pointerId||p.cancelled)return;
  const dx=e.clientX-p.x,dy=e.clientY-p.y;
  const delta=p.right&&p.up?p.right.map((v,i)=>v*dx+p.up[i]*dy):
    BRIDGE()?.worldDrag(placementSession.draft?.position||placementSession.id,dx,dy);
  if(!delta)return;
  const current=placementSession.draft||entries.find(x=>x.id===placementSession.id);
  if(!current)return;
  if(placementSession.draft)current.anchor=null;
  current.position=p.start.position.map((v,j)=>Math.max(-12,Math.min(12,v+delta[j])));
  if(e.timeStamp-p.lastAt>=36){redraw();placeStatus();if($('camp-xyz'))$('camp-xyz').value=current.position.map(x=>x.toFixed(2)).join(' / ');p.lastAt=e.timeStamp;}
 },true);
 stage.addEventListener('pointerup',e=>{
  if(!eligible(e))return;
  block(e);
  const p=placementPointer;
  if(!p||p.id!==e.pointerId)return;
  if(p.cancelled){
   const entry=placementSession.draft||entries.find(x=>x.id===placementSession.id);
   if(entry){entry.position=p.start.position.slice();if(placementSession.draft)entry.anchor=p.anchor;}
  }
  placementPointer=null;redraw();placeStatus();save();
  try{canvas.releasePointerCapture?.(e.pointerId)}catch{}
 },true);
 stage.addEventListener('pointercancel',e=>{
  if(!eligible(e))return;
  block(e);
  const p=placementPointer;
  if(p?.id!==e.pointerId)return;
  const entry=placementSession.draft||entries.find(x=>x.id===placementSession.id);
  if(entry){entry.position=p.start.position.slice();if(placementSession.draft)entry.anchor=p.anchor;}
  placementPointer=null;redraw();placeStatus();
 },true);
 stage.addEventListener('click',e=>{if(eligible(e))block(e)},true);
}

function pane(mode){
 if(mode!=='play'){window.AstralGestureD07e?.cancel?.();window.AstralJointD07f?.cancel?.();window.AstralJointD07g?.clear?.();}
 if(mode==='test'&&!rabbitLoadEnabled()&&(!TEST_PREVIEW_ENABLED||!ACTIVE_TESTS.length))return;
 if(mode==='place')return beginPlace();
 if(placementSession&&panelMode==='place'){
  placementPointer=null;placementSession=null;save();
 }
 if(playing)stop();
 if(panelMode==='explode'||mode==='explode'){BRIDGE()?.restore();window.AstralCampfire?.setPreviewActive?.(mode!=='explode');}
 panelMode=mode;
 if(mode==='explode'){BRIDGE()?.restore();message(tr('Animaatio pysäytetty. Räjäytys käyttää nykyistä nivelasentoa.','Animation stopped. Explosion uses the current joint pose.'));}
 renderPane();
}
function explodeAt(pct){
 if(playing)stop();
 if(panelMode!=='explode'){pane('explode');}
 const actor=BRIDGE()?.resolve(selected)||BRIDGE()?.selection()||BRIDGE()?.resolve(entries[0]?.id);
 if(!actor){message(tr('Valitse ensin malli.','Select a model first.'));return;}
 const placementEntry=entries.find(e=>e.id===actor.id);
 const result=BRIDGE().explode(actor.id,pct,placementEntry);
 message(result.ok?tr('Räjäytys ','Explosion ')+pct+'% · '+result.groups+tr(' ryhmää',' groups'):
   tr('Räjäytykseen tarvitaan vähintään kaksi osaa.','Explosion needs at least two parts.'));
}
function finish(){
 window.AstralJointD07g?.clear?.();
 window.AstralJointD07f?.cancel?.();
 window.AstralGestureD07e?.cancel?.();
 window.AstralRoutesD07a?.setVisible?.(false);
 window.AstralCampfire?.clearRuntime?.();
 if(placementSession){placementPointer=null;placementSession=null;save();}
 stop();BRIDGE()?.restore();enabled=false;
 document.body.classList.remove('astral-animate-mode');
 if(dock)dock.hidden=true;
 if(topButton){topButton.setAttribute('aria-pressed','false');topButton.textContent=tr('Animoi','Animate');}
 // Never change the geometry draft: only the separate animation scene was saved.
}
function begin(){
 if(enabled){finish();return;}
 const bridge=BRIDGE();if(!bridge){return;}
 if(!$('astral-3d-active')&&document.body.id!=='astral-3d-active'){
  const three=$('board-3d-toggle');
  if(three?.getAttribute('aria-pressed')!=='true')three?.click();
 }
 document.querySelector('#dragon-pose-bar button[aria-label]')?.click();
 window.AstralToolMode?.setMode?.('select');
 if(window.AstralK055NScene?.status()?.active)window.AstralK055NScene.cancel();
 if(window.AstralK055MScene?.status()?.active)window.AstralK055MScene.cancel();
 enabled=true;panelMode=rabbitLoadEnabled()?'test':'play';document.body.classList.add('astral-animate-mode');
 window.AstralCampfire?.setPreviewActive?.(true);
 dock.hidden=false;
 topButton.setAttribute('aria-pressed','true');topButton.textContent=tr('Animoi ✓','Animate ✓');
 quickButtons();renderPane();redraw();
 message(tr('Valitse malli kankaalta ja paina Lisää animaatio.','Pick a model and choose Add animation.'));
}
const ACTIONS={
 play:{fi:'✨ Leiki',en:'✨ Play',run:()=>pane('play')},
 magic:{fi:'🎩 Taikatemppu',en:'🎩 Magic trick',run:()=>pane('magic')},
 sequence:{fi:'🎬 Kohtausketju',en:'🎬 Sequence',run:()=>pane('sequence')},
 models:{fi:'+ Malli',en:'+ Model',run:()=>pane('models')},
 add:{fi:'+ Animaatio',en:'+ Animation',run:()=>add()},
 place:{fi:'Sijoita',en:'Place',run:()=>pane('place')},
 route:{fi:'Reitti',en:'Route',run:()=>pane('route')},
 motion:{fi:'Sisäinen liike',en:'Internal motion',run:()=>pane('motion')},
 actors:{fi:'Hahmot',en:'Actors',run:()=>pane('actors')},
 examples:{fi:'Esimerkit',en:'Samples',run:()=>pane('examples')},
 tracks:{fi:'Aikajana',en:'Timeline',run:()=>pane('tracks')},
 explode:{fi:'Räjäytys',en:'Explosion',run:()=>pane('explode')},
 test:{fi:'Testaa',en:'Test',run:()=>pane('test')}
};
for(const [kind,fi,en] of window.AstralAttachmentD08a.steps){
 ACTIONS['magic-'+kind]={fi:fi.replace(/^\d+\. /,''),en:en.replace(/^\d+\. /,''),magic:true,run:()=>magicStep(kind)};
}
function invoke(id){
 const action=ACTIONS[id];
 if(action?.magic){
  if(!action.run())return false;
  use(id);
  renderPane();
  quickButtons();
  return true;
 }
if(!ACTIONS[id])return;if(id!=='test')use(id);ACTIONS[id].run();if(enabled)quickButtons();}
function quickButtons(){
 strip.replaceChildren();
 const items=[
  {id:'draw',fi:'◀ Piirrä',en:'◀ Draw',go:finish},
  {id:'play',fi:'✨ Leiki',en:'✨ Play',go:()=>pane('play')},
  {id:'actors',fi:'Kohteet',en:'Actors',go:()=>pane('actors')},
  {id:'sequence',fi:'Kohtausketju',en:'Sequence',go:()=>pane('sequence')},
  {id:'tracks',fi:'Aikajana',en:'Timeline',go:()=>pane('tracks')},
  {id:'route',fi:'Reitti',en:'Route',go:()=>pane('route')},
  {id:'test',fi:'Testaa',en:'Test',go:()=>pane('test')}
 ];
 const recent=ACTIONS[quickData.last];
 if(recent?.magic){
  const repeat=button('↩ '+recent.fi,'↩ '+recent.en);
  repeat.id='astral-anim-recent-magic';
  repeat.onclick=()=>invoke(quickData.last);
  strip.append(repeat);
 }
 for(const item of items){
  if(item.id==='test'&&!rabbitLoadEnabled()&&(!TEST_PREVIEW_ENABLED||!ACTIVE_TESTS.length))continue;
  const b=button(item.fi,item.en);
  b.id=item.id==='draw'?'astral-anim-draw':'astral-anim-tab-'+item.id;
  if(item.id!=='draw')b.dataset.animationAction=item.id;
  b.setAttribute('aria-pressed',item.id===panelMode?'true':'false');
  b.onclick=()=>{item.go();quickButtons();};
  strip.append(b);
 }
}
// D05a5: the editor reads only the ACTIVE checkpoint manifest. Updating the
// next version's toolbox requires a new manifest, not adding permanent menus.
const TEST_PROFILE_SOURCE=window.AstralCheckpointTests;
const ACTIVE_TEST_CHECKPOINT=typeof TEST_PROFILE_SOURCE?.active==='string'&&
  /^D[0-9]{2}([a-z][0-9]*)?$/.test(TEST_PROFILE_SOURCE.active)
  ?TEST_PROFILE_SOURCE.active:'unset';
const RAW_TESTS=TEST_PROFILE_SOURCE?.profiles?.[ACTIVE_TEST_CHECKPOINT]?.tests;
const VALID_TEST_ACTIONS=new Set(['actors','models','place','examples','tracks','explode','route','play']);
const ACTIVE_TESTS=Object.freeze(
 (Array.isArray(RAW_TESTS)?RAW_TESTS:[]).filter(x=>x&&
   typeof x.id==='string'&&/^[a-z0-9_-]{2,30}$/.test(x.id)&&
   typeof x.fi==='string'&&x.fi.length>0&&x.fi.length<=150&&
   typeof x.en==='string'&&x.en.length>0&&x.en.length<=150&&
   VALID_TEST_ACTIONS.has(x.action)).slice(0,8)
   .map(x=>Object.freeze({id:x.id,fi:x.fi,en:x.en,action:x.action})));
const TEST_STORAGE='astral.test.'+ACTIVE_TEST_CHECKPOINT+'.v1';
let testResults={};
try{
 const old=JSON.parse(localStorage.getItem(TEST_STORAGE)||'null');
 if(old&&old.checkpoint===ACTIVE_TEST_CHECKPOINT&&old.results&&typeof old.results==='object'){
  for(const test of ACTIVE_TESTS){
   const record=old.results[test.id];
   if(['pass','fail'].includes(record?.state)){
    testResults[test.id]={state:record.state,note:String(record.note||'').slice(0,700)};
   }
  }
 }
}catch{}
function persistTestResults(){
 try{localStorage.setItem(TEST_STORAGE,JSON.stringify({checkpoint:ACTIVE_TEST_CHECKPOINT,results:testResults}));}catch{}
}
// Reserve the nearest free grid locations first, keeping early batches in view.
// Account for legacy tracks whose position is an offset from their native mesh.
function rabbitBatchPositions(parts,count){
 const terrain=window.AstralTerrainD14B;
 if(!terrain?.sample)return [];
 const vertices=parts.flatMap(part=>part.points);
 const occupied=entries.map(e=>{
  const center=BRIDGE().actorRestCenter(e.id);
  if(!center)return null;
  return [center[0]+(e.position?.[0]||0),center[2]+(e.position?.[2]||0)];
 }).filter(Boolean);
 const positions=[];
 for(let ring=0;ring<=12;ring++){
  for(let row=-ring;row<=ring;row++)for(let column=-ring;column<=ring;column++){
   if(Math.max(Math.abs(column),Math.abs(row))!==ring)continue;
   const x=column*.36,z=row*.36;
   if(occupied.some(([ox,oz])=>Math.hypot(ox-x,oz-z)<.28))continue;
   let y=-Infinity;
   for(const point of vertices){
    const surface=terrain.sample(x+point[0],z+point[2]);
    if(!Number.isFinite(surface)){y=NaN;break;}
    y=Math.max(y,surface-point[1]);
   }
   if(!Number.isFinite(y))continue;
   positions.push([x,y,z]);occupied.push([x,z]);
   if(positions.length===count)return positions;
  }
 }
 return positions;
}
async function addRabbitLoadBatch(count,onProgress=()=>{}){
 const summary=(added,reason)=>({added,total:entries.length,reason});
 if(!rabbitLoadEnabled()||!Number.isInteger(count)||count<1||count>25)return summary(0,'request');
 if(!enabled||playing||rabbitLoadBusy)return summary(0,'busy');
 rabbitLoadBusy=true;
 const started=performance.now();
 try{
  onProgress(0,entries.length);
  await new Promise(resolve=>setTimeout(resolve,0));
  if(!enabled||playing)return summary(0,'busy');
  const available=Math.min(count,actorCapacity()-entries.length);
  if(available<=0)return summary(0,'capacity');
  const parts=window.AstralCity.rabbit(document.documentElement.lang==='en');
  const positions=rabbitBatchPositions(parts,available);
  if(!positions.length)return summary(0,'terrain');
  const labels=positions.map((_,i)=>tr('Testipupu ','Test rabbit ')+(entries.length+i+1));
  const created=BRIDGE().insertCharacterBatch(parts,labels,positions);
  if(!created.length)return summary(0,'geometry');
  for(const actor of created){
   entries.push({id:actor.id,assetTag:'rabbit',clip:'hop',start:0,position:[0,0,0],rotation:[0,0,0],scale:1,layers:[]});
  }
  save();
  const frame=redraw();
  onProgress(created.length,entries.length);
  return {...summary(created.length,frame?.ok?'ok':'frame'),animated:frame?.actors||0,elapsedMs:performance.now()-started};
 }finally{rabbitLoadBusy=false;}
}
function renderRabbitLoadPanel(parent){
 appendHeading(parent,'Pupujen kuormitustesti','Rabbit load test');
 const terrainLabel=wrap('label'),terrainSelect=wrap('select');
 terrainLabel.textContent=tr('Testimaasto ','Test terrain ');
 for(const [value,fi,en] of [['dry','Kuiva maa','Dry land'],['original','Alkuperäinen maasto','Original terrain']]){
  const option=wrap('option');option.value=value;option.textContent=tr(fi,en);terrainSelect.append(option);
 }
 terrainSelect.value=new URLSearchParams(location.search).get('rabbitTerrain')==='original'?'original':'dry';
 terrainSelect.disabled=rabbitLoadBusy;
 terrainSelect.onchange=()=>{
  const url=new URL(location.href);url.searchParams.set('rabbitTerrain',terrainSelect.value);location.assign(url.href);
 };
 terrainLabel.append(terrainSelect);parent.append(terrainLabel);
 const controls=wrap('div','anim-test-actions'),result=wrap('output');
 result.id='astral-rabbit-load-result';result.setAttribute('aria-live','polite');
 result.textContent=rabbitLoadStatus||entries.length+'/'+actorCapacity();
 for(const n of [1,10,25]){
  const b=button('+'+n+(n===1?' pupu':' pupua'),'+'+n+(n===1?' rabbit':' rabbits'));
  b.disabled=rabbitLoadBusy||entries.length>=actorCapacity();
  b.onclick=async()=>{
   if(rabbitLoadBusy)return;
   terrainSelect.disabled=true;
   for(const item of controls.children)item.disabled=true;
   try{
    const r=await addRabbitLoadBatch(n,(added,total)=>{result.textContent=total+'/'+actorCapacity()+' · +'+added+'/'+n;});
    const messages={busy:tr('Pysäytä toisto.','Pause playback.'),capacity:tr('Raja saavutettu.','Capacity reached.'),
     geometry:tr('Geometrian lisäys epäonnistui.','Could not insert geometry.'),terrain:tr('Vapaata maastopintaa ei löytynyt.','No free terrain surface found.'),
     frame:tr('Animaatiokuva epäonnistui.','Animation frame failed.')};
    rabbitLoadStatus=r.total+'/'+actorCapacity()+' · +'+r.added+' · '+(messages[r.reason]||tr('Animoitu ','Animated ')+r.animated+' · '+Math.round(r.elapsedMs)+' ms');
   }catch(error){rabbitLoadStatus=String(error.message||error);}
   if(panelMode==='test')renderPane();
  };
  controls.append(b);
 }
 parent.append(controls,result);
}
function renderTestPanel(parent){
 const description=wrap('p','anim-note');description.textContent=tr(
  'Vain aktiivisen tarkistuspisteen kokeet. Työkalun avaaminen ei merkitse testiä läpäistyksi.',
  'Only current-checkpoint tests. Opening a tool never marks the test as passed.');
 parent.append(description);
 const progress=wrap('p','anim-note');
 progress.id='astral-test-progress';
 const updateProgress=()=>{
  const pass=ACTIVE_TESTS.filter(x=>testResults[x.id]?.state==='pass').length;
  const fail=ACTIVE_TESTS.filter(x=>testResults[x.id]?.state==='fail').length;
  progress.textContent=ACTIVE_TEST_CHECKPOINT+' · '+tr('Hyväksytty ','Passed ')+pass+'/'+ACTIVE_TESTS.length+
    ' · '+tr('Virheitä ','Failed ')+fail;
 };
 updateProgress();parent.append(progress);
 for(const test of ACTIVE_TESTS){
  const box=wrap('section','anim-test-item');box.dataset.testId=test.id;
  const title=wrap('strong');title.textContent=tr(test.fi,test.en);box.append(title);
  const state=wrap('span','anim-test-state');state.id='astral-test-state-'+test.id;
  const update=()=>{
   const val=testResults[test.id]?.state;
   state.textContent=val==='pass'?tr('Hyväksytty','Passed'):val==='fail'?tr('Virhe','Failed'):tr('Testaamatta','Not tested');
   state.dataset.state=val||'untested';
  };
  update();box.append(state);
  const actions=wrap('div','anim-test-actions');
  const go=button('Avaa työkalu','Open tool');go.dataset.testOpen=test.id;
  go.onclick=()=>{pane(test.action);quickButtons();};
  actions.append(go);
  const ok=button('✓ Toimii','✓ Works');ok.dataset.testPass=test.id;
  const bad=button('✕ Virhe','✕ Failed');bad.dataset.testFail=test.id;
  const mark=stateName=>{
   const prior=testResults[test.id]||{};
   testResults[test.id]={state:stateName,note:prior.note||''};
   persistTestResults();update();updateProgress();
  };
  ok.onclick=()=>mark('pass');bad.onclick=()=>mark('fail');
  actions.append(ok,bad);box.append(actions);
  const notes=wrap('textarea','anim-test-note');
  notes.rows=2;notes.maxLength=700;notes.placeholder=tr('Huomiot tai toistamisohje virheelle','Notes or steps to reproduce');
  notes.setAttribute('aria-label',tr('Testin huomautus','Test note')+' '+tr(test.fi,test.en));
  notes.value=testResults[test.id]?.note||'';
  notes.onchange=()=>{
   const prior=testResults[test.id]||{};
   testResults[test.id]={state:prior.state||'untested',note:notes.value.slice(0,700)};
   persistTestResults();
  };
  box.append(notes);parent.append(box);
 }
}
function unifiedHeader(parent){
 const line=wrap('div','anim-unified-heading');
 const actor=focusedActor();
 const info=wrap('span','anim-current-target');
 info.id='astral-anim-current-target';
 info.textContent=tr('Valittu: ','Selected: ')+(actor?.name||tr('Ei kohdetta','No actor'))+
   (actor&&entries.some(e=>e.id===actor.id)?tr(' · Animaatio lisätty',' · Has animation'):'');
 line.append(info);
 const last=quickData.last;
 if(last!=='test'&&ACTIONS[last]&&!ACTIONS[last].magic&&last!==panelMode){
  const recent=button('↩ '+ACTIONS[last].fi,'↩ '+ACTIONS[last].en);
  recent.id='astral-anim-recent';recent.onclick=()=>invoke(last);
  line.append(recent);
 }
 const close=button('Sulje','Close');close.id='astral-anim-panel-close';close.onclick=()=>pane('closed');
 line.append(close);parent.append(line);
}
function appendHeading(parent,fi,enText){
 const title=wrap('strong');title.textContent=tr(fi,enText);parent.append(title);
}
// D08a: one set of assets/anchors and scene metadata for ALL editor modes.
function magicActors(){
 const named=(tag,pattern)=>entries.find(e=>BRIDGE()?.resolve(e.id)&&
   (e.assetTag===tag||pattern.test(BRIDGE().resolve(e.id).name)));
 return {magician:named('magician',/taikuri|magician/i),
   hat:named('hat',/^(hattu|hat)$/i),rabbit:named('rabbit',/jänö|rabbit/i)};
}
function magicCreate(){
 const api=window.AstralAttachmentD08a;if(!api)return false;
 let scene=magicActors(),fresh=0;
 function create(tag,parts,name,clipId,pos){
   if(scene[tag])return scene[tag];
   if(!addCharacter(parts,name,clipId)){message(tr('Ei tilaa uusille osille.','No room for more parts.'));return null;}
   const e=getSelectedEntry();if(!e)return null;
   e.assetTag=tag;e.position=pos.slice();fresh++;
   return e;
 }
 const hasCity=entries.some(e=>e.cityRole==='dragon');
 const magParts=(window.AstralMagicianModelD16ZB?.makeParts?.(api.magician())||api.magician());
 scene.magician=create('magician',magParts,tr('Taikuri','Magician'),'idle',hasCity?[1.20,-.55,.10]:[0,-.55,0]);
 if(!scene.magician)return false;
 BRIDGE()?.d16zbUpgrade?.(scene.magician.id);
 BRIDGE()?.d16wUpgrade?.(scene.magician.id);
 // Hat on the head by default (playable character): the hat is created
 // with its brim on the head top, and the head socket keeps it there
 // during animation. The stored position already shows it on the head
 // in the static view.
 const magPos=hasCity?[1.20,-.55,.10]:[0,-.55,0];
 const headPts=magParts.find(p=>p.name==='Taikurin pää')?.points||[[0,1.69,0]];
 const headTop=Math.max(...headPts.map(p=>p[1]));
 const hatParts=api.hat();
 const brimPts=hatParts.find(p=>p.name==='Hatun lieri')?.points||[[0,.06,0]];
 const brimY=brimPts.reduce((s,p)=>s+p[1],0)/brimPts.length;
 const hadHat=!!scene.hat;
 scene.hat=create('hat',hatParts,tr('Hattu','Hat'),'idle',[magPos[0],magPos[1]+headTop-brimY,magPos[2]]);
 if(!scene.hat)return false;
 scene.rabbit=create('rabbit',window.AstralCity.rabbit(document.documentElement.lang==='en'),tr('Jänö','Rabbit'),'hop',hasCity?[-.65,-.50,.22]:[-.65,-.55,.15]);
 if(!scene.rabbit)return false;
 if(!hadHat)magicStep('hatHead');
 focusActor(scene.magician.id);save();redraw();renderPane();
 message(fresh?tr('Taikuri, hattu ja pupu lisätty erillisinä XYZ-kohteina.','Magician, hat and rabbit added as separate XYZ actors.'):
   tr('Taikurin osat ovat jo työpöydällä.','Magic props already exist.'));
 return true;
}
function attachActor(childId,parentId,socketId,mode='hold',offset=[0,0,0]){
 const api=window.AstralAttachmentD08a,e=entries.find(v=>v.id===childId),parent=entries.find(v=>v.id===parentId);
 if(!api||!e||!parent||api.createsCycle(childId,parentId,entries)){
  message(tr('Kiinnitys ei onnistu: kohteet puuttuvat tai niistä syntyy silmukka.','Cannot attach: missing actor or circular link.'));return false;
 }
 const socket=BRIDGE()?.partCenters?.(parentId)?.find(s=>s.sourceId===socketId);
 if(!socket){message(tr('Kiinnityspiste puuttuu.','Socket unavailable.'));return false;}
 const attachment=api.cleanAttachment({parentId,socketId,mode,offset},childId);
 if(!attachment)return false;
 e.attachment=attachment;e.physics=null;stop();save();redraw();renderPane();return true;
}
function detachActor(id){
 const e=entries.find(e=>e.id===id);if(!e?.attachment)return false;
 const world=BRIDGE()?.actorFrameCenter?.(id),base=BRIDGE()?.actorRestCenter?.(id);
 if(world&&base)e.position=world.map((v,i)=>Math.max(-12,Math.min(12,+(v-base[i]).toFixed(6))));
 e.attachment=null;
 e.physics=window.AstralGravityD08c0?.released?.(t,e.physics)||null;
 // A released item needs a stable independent position, rather than being
 // forcibly dragged back along a route that was selected before attachment.
 e.followRoute=false;
 stop();save();redraw();renderPane();return true;
}
function magicStep(kind){
 const actors=magicActors();if(!actors.magician||!actors.hat||!actors.rabbit){message(tr('Lisää ensin taikurin mallit.','Add the magic models first.'));return false;}
 const socket=(e,rx)=>BRIDGE()?.partCenters?.(e.id)?.find(p=>rx.test(p.name))?.sourceId;
 if(kind==='release')return detachActor(actors.rabbit.id);
 if(kind==='hatDrop')return detachActor(actors.hat.id);
 const mag=actors.magician,hat=actors.hat,bunny=actors.rabbit;
 if(kind==='hatHead')return attachActor(hat.id,mag.id,socket(mag,/taikurin pää|magician head/i),'hold',[0,.35,0]);
 if(kind==='hatHand')return attachActor(hat.id,mag.id,socket(mag,/vasen kämmen|left hand/i),'hold');
 if(kind==='rabbitHand')return attachActor(bunny.id,mag.id,socket(mag,/oikea kämmen|right hand/i),'hold');
 if(kind==='rabbitHat')return attachActor(bunny.id,hat.id,socket(hat,/hatun sisus|hat interior/i),'inside');
 if(kind==='rabbitOut')return attachActor(bunny.id,hat.id,socket(hat,/hatun reuna|hat rim/i),'hold',[0,.14,0]);
 return false;
}
function magicScale(id,value){
 const e=entries.find(x=>x.id===id);if(!e)return false;
 e.scale=window.AstralAttachmentD08a.cleanScale(value);stop();save();redraw();renderPane();return true;
}
// D08b: global show time with 1–12 s local sections; all old clip systems remain native.
function timelineLength(){return window.AstralSequencerD08b?.length?.(timeline)||12;}
function setTimeline(next){
 const validated=window.AstralSequencerD08b?.sanitize?.(next);
 if(!validated)return false;
 stop();timeline=validated;t=Math.min(t,timelineLength());save();redraw();renderPane();return true;
}
function createMagicShow(){
 if(!magicCreate())return false;
 const actors=magicActors();if(!actors.magician||!actors.hat||!actors.rabbit)return false;
 const socket=(e,pattern)=>BRIDGE()?.partCenters?.(e.id)?.find(p=>pattern.test(p.name))?.sourceId;
 const ids={magician:actors.magician.id,hat:actors.hat.id,rabbit:actors.rabbit.id};
 const sockets={
  leftHand:socket(actors.magician,/vasen kämmen|left hand/i),
  rightHand:socket(actors.magician,/oikea kämmen|right hand/i),
  head:socket(actors.magician,/taikurin pää|magician head/i),
  hatInside:socket(actors.hat,/hatun sisus|hat interior/i),
  hatRim:socket(actors.hat,/hatun reuna|hat rim/i)
 };
 const basePlan=window.AstralSequencerD08b?.magicPlan?.(ids,sockets);
 const plan=window.AstralGravityD08c0?.secureHat?.(basePlan,ids,sockets)||basePlan;
 if(!plan){message(tr('Näytöksen kiinnityspisteet puuttuvat.','Magic show sockets unavailable.'));return false;}
 // Show changes are frame-local. Existing source strokes and manual D08a modes remain intact.
 timeline=plan;stop();t=0;save();panelMode='sequence';redraw();renderPane();
 message(tr('32 sekunnin taikuriesitys luotu. Jaksoja ja tapahtumia voi muokata.','32-second magic show created; sections and events are editable.'));
 return true;
}
function renderSequence(){
 window.AstralSequencerD08b?.render?.(toolsPane,{
  timeline:()=>timeline,time:()=>t,entries:()=>entries,
  change:setTimeline,magic:createMagicShow,
  name:id=>BRIDGE()?.resolve(id)?.name||id,
  sockets:id=>BRIDGE()?.partCenters?.(id)?.map(p=>({id:p.sourceId,name:p.name}))||[],
  seek:time=>{stop();t=Math.max(0,Math.min(timelineLength(),time));redraw();renderPane();},
  play:()=>{stop();t=0;redraw();togglePlay();panelMode='closed';renderPane();},
  clear:()=>{stop();timeline=null;t=Math.min(t,12);save();redraw();renderPane();}
 });
}
// D08d: independent XYZ spectators with the same timeline, tools and save format.
function addAudience(){
 const api=window.AstralCircusShowD08d;if(!api||!circus)return false;
 let changed=false;
 for(let i=0;i<3;i++){
  if(entries.some(e=>e.assetTag==='audience'&&e.audienceIndex===i))continue;
  if(entries.length>=actorCapacity())return changed;
  if(!addCharacter(api.audienceParts(i),tr('Katsoja ','Spectator ')+(i+1),'idle'))return changed;
  const e=getSelectedEntry();if(!e)return changed;
  e.assetTag='audience';e.audienceIndex=i;e.position=api.audiencePosition(circus,i);e.scale=1;e.followRoute=false;
  changed=true;
 }
 if(changed){save();redraw();renderPane();}
 return changed;
}
/* D15d spectator 4 is opt-in. D08d spectator 1–3 and D13a/b motions
 * remain unchanged. Do not call addCharacter(): that calls stop().
 * Never pause, seek, or reset shared timeline as a camera side effect. */
function ensureSpectator4(){
 const existing=entries.find(e=>e.assetTag==='audience'&&Number(e.audienceIndex)===3);
 if(existing&&BRIDGE()?.resolve(existing.id))return existing.id;
 if(!circus||entries.length>=actorCapacity())return null;
 const api=window.AstralCircusShowD08d,at=api?.audiencePosition?.(circus,3);
 if(!api||!Array.isArray(at)||at.length!==3||!at.every(Number.isFinite))return null;
 const previous={selected,focusedActorId,panelMode,time:t,playing};
 const created=BRIDGE()?.insertCharacter?.(api.audienceParts(3),tr('Katsoja 4','Spectator 4'));
 if(!created?.id)return null;
 entries.push({id:created.id,clip:'idle',start:0,position:at.slice(),
  rotation:[0,0,0],layers:[],assetTag:'audience',audienceIndex:3,
  scale:1,followRoute:false});
 selected=previous.selected;focusedActorId=previous.focusedActorId;panelMode=previous.panelMode;
 if(previous.focusedActorId&&BRIDGE()?.resolve(previous.focusedActorId))
  BRIDGE()?.selectActor?.(previous.focusedActorId);
 save();redraw();
 if(panelMode!=='closed')renderPane();
 // Shared t, playing, raf, source clips and actor joint tracks remain unchanged.
 return created.id;
}


// D08c1: a permanent 3D tent, three distinct birds and permissioned flight.
async function setupCircus(){
 const api=window.AstralTentD08c1;if(!api)return false;
 if(!circus){circus=api.cleanTent({enabled:true,center:[1.25,-.55,-.88],radius:.89,eave:.82,rise:.76});}
 api.configure(circus);
 if(!magicCreate())return false;
 let dragon=entries.find(e=>e.cityRole==='dragon'||String(e.id).startsWith('dragon:'));
 if(!dragon){
  if(!await importModel('dragon')){message(tr('Lohikäärmemallia ei voitu lisätä.','Could not add dragon.'));return false;}
  dragon=getSelectedEntry();dragon.cityRole='dragon';dragon.clip='cityflight';
  dragon.layers=[{type:'fire',enabled:true,start:6.1,duration:1.35}];
 }
 // Explicit circus scale makes the roof aperture physically plausible.
 dragon.scale=Math.min(window.AstralAttachmentD08a.cleanScale(dragon.scale),.39);
 // D17S2: standardize the fire window even if Open City supplied this dragon.
 // Preserve unrelated animation layers; never inherit an old 5.1s fire layer.
 dragon.layers=[...(Array.isArray(dragon.layers)?dragon.layers.filter(l=>l.type!=='fire'):[]),
   {type:'fire',enabled:true,start:6.1,duration:1.35}];
 dragon.circusOrbit=true;
 // D17S: the one existing campfire, outside the real tent radius.
 const c=circus.center;
 window.AstralCampfire?.setPreviewActive?.(true);
 window.AstralCampfire?.edit?.({enabled:true,
   position:[c[0]+1.35,c[1]+.15,c[2]+1.25],anchor:null});
 let added=0;
 for(let i=0;i<api.MAX_PIGEONS;i++){
  const old=entries.find(e=>e.assetTag==='pigeon'&&e.pigeonIndex===i);
  if(old)continue;
  if(entries.length>=actorCapacity()||!addCharacter(api.pigeonParts(i),tr('Kyyhky ','Pigeon ')+(i+1),'fly'))break;
  const bird=getSelectedEntry();bird.assetTag='pigeon';bird.pigeonIndex=i;
  bird.position=api.pigeonRoute(circus,i)[0].slice();bird.scale=1;bird.followRoute=false;added++;
 }
 const magician=magicActors().magician;
 if(magician)magician.scale=Math.min(window.AstralAttachmentD08a.cleanScale(magician.scale),.44);
 const hat=magicActors().hat;if(hat)hat.scale=Math.min(window.AstralAttachmentD08a.cleanScale(hat.scale),.42);
 addAudience();
 save();redraw();panelMode='circus';renderPane();
 BRIDGE()?.frameCity?.([[circus.center[0]-2,circus.center[1],circus.center[2]-2],
  [circus.center[0]+circus.radius,circus.center[1]+circus.eave+circus.rise,circus.center[2]+circus.radius]]);
 message(tr('Teltta, lohikäärme ja '+entries.filter(e=>e.assetTag==='pigeon').length+' kyyhkyä samassa XYZ-kohtauksessa.',
 'Circus tent, dragon and '+entries.filter(e=>e.assetTag==='pigeon').length+' pigeons in the same XYZ scene.'));
 return true;
}
function burnTent(){
 if(!circus){message(tr('Lisää ensin sirkusteltta.','Add the tent first.'));return false;}
 circus={...circus,manualBurnAt:Math.max(0,t)};
 window.AstralTentD08c1.configure(circus);save();redraw();renderPane();return true;
}
async function createCircusShow(){
 if(!await setupCircus())return false;
 if(!createMagicShow())return false;
 const S=window.AstralSequencerD08b;
 const extra=S.addSection(timeline,tr('6. Lohikäärmeen saapuminen','6. Dragon arrives'),8);
 if(!extra)return false;
 const final=extra.sections[extra.sections.length-1];
 timeline=S.addEvent(extra,final.id,{kind:'burnHole',at:6.9,targetId:'tent:1'});
 // The dragon enters after the magician walks in, BEFORE the rabbit reveal.
 const arrival=timeline.sections.pop();
 const reveal=timeline.sections.find(s=>s.id==='reveal');
 if(reveal){timeline.sections.splice(timeline.sections.indexOf(reveal),0,arrival);
  const actors=magicActors(),intro=timeline.sections.find(s=>s.id==='intro');
  const hand= intro?.events?.find(e=>e.targetId===actors.rabbit?.id&&e.kind==='attach');
  if(hand)reveal.events.push({...hand,at:2.5,attachment:{...hand.attachment,offset:[0,.08,0]}});
 }
 timeline=S.sanitize(timeline);
 timeline=window.AstralRabbitTunnelD08f?.appendAct?.(timeline,magicActors().rabbit?.id)||timeline;
 circus={...circus,manualBurnAt:null};window.AstralTentD08c1.configure(circus);
 stop();t=0;save();redraw();panelMode='circus';renderPane();
 message(tr('50 sekunnin sirkusesitys: lohikäärme säikäyttää jänön, joka kaivaa tunnelin.',
 '50-second circus show: the dragon startles the rabbit, which digs a tunnel.'));
 return true;
}
/* D14f: find actual rabbit digging segment from the same D08b global timeline.
   One tap focuses a real open D14d ground hole, never a static fake locator. */
function inspectRabbitHole(){
 if(!enabled)begin();
 const T=window.AstralRabbitTunnelD08f;
 if(!circus||!timeline||!T)return{ok:false,error:tr('Avaa ensin sirkusesitys.','Open the circus show first.')};
 let section=T.span(timeline);
 if(!section){
  if(!addRabbitTunnelAct())return{ok:false,error:tr('Jänön tunnelitempun lisääminen ei onnistunut. Tarkista aikajanan tila.','Cannot add rabbit digging. Check the shared timeline.')};
  section=T.span(timeline);
 }
 if(!section)return{ok:false,error:tr('Tunnelijaksoa ei löydy.','Tunnel scene not found.')};
 const rabbit=entries.find(e=>e?.assetTag==='rabbit');
 if(!rabbit)return{ok:false,error:tr('Pupu ei ole mukana kohtauksessa.','Rabbit is missing from the scene.')};
 stop();t=Math.min(timelineLength()-.05,section.start+Math.min(7.9,section.duration-.2));
 redraw();
 const hole=window.AstralTerrainD14B?.holeState?.(),mouth=T.mouth?.();
 if(!hole||!mouth||!mouth.every(Number.isFinite))
  return{ok:false,error:tr('Kaivaminen ei ole vielä näkyvissä. Tarkista, että lohikäärme ja pupu ovat kohtauksessa.','The hole is not visible. Check rabbit and dragon actors.')};
 panelMode='closed';renderPane();
 message(tr('Jänön kolo avattu näkyvään kaivamishetkeen.','Rabbit hole set to a visible excavation frame.'));
 return{ok:true,time:t,mouth:mouth.slice(),radius:hole.radius};
}


function addRabbitTunnelAct(){
 const S=window.AstralSequencerD08b,T=window.AstralRabbitTunnelD08f;
 if(!S||!T||!circus||!timeline){message(tr('Luo ensin sirkusesitys.','Create the circus show first.'));return false;}
 const next=T.appendAct(timeline,magicActors().rabbit?.id);
 if(!next)return false;
 if(!T.span(next)){message(tr('Tunnelijaksoa ei voitu lisätä.','Tunnel act could not be added.'));return false;}
 stop();timeline=next;t=T.span(next).start;save();redraw();renderPane();
 message(tr('Jänön tunnelitemppu on aikajanalla.','Rabbit tunnel act is now on the timeline.'));return true;
}
function renderCircus(){
 const bar=wrap('div','anim-library');
 const hole=button('🐇 Näytä jänön kolo','🐇 Find rabbit hole');
 hole.onclick=()=>{
  const result=inspectRabbitHole();
  if(!result.ok){message(result.error);return}
  if(!window.AstralRabbitViewD14F?.focusHole?.(result.mouth))
   message(tr('Kolon kamerakohdistus epäonnistui.','Could not focus the hole.'));
 };
 const viewer=button('👁 Näkijät','👁 Viewers');
 viewer.onclick=()=>window.AstralRabbitViewD14F?.open?.();
 bar.append(hole,viewer);toolsPane.append(bar);
 window.AstralTentD08c1?.render?.(toolsPane,{
  showOpen:true,create:setupCircus,burn:burnTent,show:createCircusShow,
  state:()=>window.AstralTentD08c1?.state?.()
 });
 const note=wrap('p','anim-note');note.textContent=tr('Taikuri kulkee ovesta, kyyhkyt ja lohikäärme vain avoimesta kattoaukosta. Tarkat törmäykset ja jalankulkureitit vaativat vielä puhelintestit.',
 'Magician uses the door; pigeons and dragon only the opened roof. Precise walking and collision integration needs further testing.');toolsPane.append(note);
 window.AstralCircusD08c2?.render?.(toolsPane);
 window.AstralArchitectureD14A?.render?.(toolsPane);
 window.AstralWizardResidenceD15C?.render?.(toolsPane);
 window.AstralDayNightD14I?.render?.(toolsPane);
 window.AstralTerrainD14C?.render?.(toolsPane);
 window.AstralCircusShowD08d?.render?.(toolsPane,{addAudience});
 window.AstralObserverD13B?.render?.(toolsPane,{
  addAudience,
  extendTimeline:()=>{
   const S=window.AstralSequencerD08b;if(!S||!timeline)return false;
   let next=S.sanitize(timeline);let changed=false;
   for(let i=0;i<5;i++){
    if(!next||next.sections.length>=S.MAX_SECTIONS||S.length(next)>=105)break;
    const grow=S.addSection(next,tr('Katsojien yhteinen jatko','Shared spectators continuation'),12);
    if(!grow||grow.sections.length===next.sections.length)break;
    next=grow;changed=true;
   }
   if(changed)setTimeline(next);
   return !!next&&S.length(next)>=90;
  },
  play:()=>{if(!playing)togglePlay();},
  seek:time=>{stop();t=Math.max(0,Math.min(timelineLength(),Number(time)||0));redraw();}
 });
 window.AstralAudienceHomeD13?.render?.(toolsPane,{
  addAudience,
  play:time=>{stop();t=Math.max(0,Math.min(timelineLength(),Number(time)||0));redraw();togglePlay();},
  seek:time=>{stop();t=Math.max(0,Math.min(timelineLength(),Number(time)||0));redraw();}
 });
 window.AstralRabbitTunnelD08f?.render?.(toolsPane,{add:addRabbitTunnelAct});
}
function renderMagic(){
 window.AstralAttachmentD08a?.render?.(toolsPane,{
  create:magicCreate,demo:magicActors,step:kind=>invoke("magic-"+kind),entries:()=>entries,
  entry:getSelectedEntry,name:id=>BRIDGE()?.resolve(id)?.name||id,
  sockets:id=>window.AstralAttachmentD08a.getSocketCandidates(BRIDGE()?.partCenters?.(id)?.map(p=>({...p,points:[p.point]}))||[]),
  attach:attachActor,detach:detachActor,scale:magicScale
 });
 window.AstralTentD08c1?.render?.(toolsPane,{create:setupCircus,burn:burnTent,show:createCircusShow,state:()=>window.AstralTentD08c1?.state?.()});
 window.AstralRabbitTunnelD08f?.render?.(toolsPane,{add:addRabbitTunnelAct});
 window.AstralGravityD08c0?.render?.(toolsPane,{
  entry:getSelectedEntry,
  drop:()=>{const e=getSelectedEntry();if(!e)return false;
   if(e.attachment)return detachActor(e.id);
   e.physics=window.AstralGravityD08c0.released(t,e.physics);stop();save();redraw();renderPane();return true;},
  pin:()=>{const e=getSelectedEntry();if(!e)return false;
   e.physics=null;stop();save();redraw();renderPane();return true;}
 });
 const show=button('🎬 Luo pitkä taikuriesitys','🎬 Create long magic show');show.onclick=createMagicShow;toolsPane.prepend(show);
 const open=button('🎞 Kohtausketju','🎞 Scene sequence');open.onclick=()=>pane('sequence');toolsPane.append(open);
}
function renderPane(){
 if(!toolsPane)return;
 toolsPane.hidden=panelMode==='closed';toolsPane.replaceChildren();
 window.AstralRoutesD07a?.setVisible?.(enabled&&panelMode==='route');
 if(panelMode==='closed'){quickButtons();return;}
 unifiedHeader(toolsPane);
 if(panelMode==='circus'){
  renderCircus();
 }else if(panelMode==='sequence'){
  renderSequence();
 }else if(panelMode==='magic'){
  renderMagic();
 }else if(panelMode==='play'){
  window.AstralPlayD07d?.render?.(toolsPane,{

   entry:getSelectedEntry,entries:()=>entries,magic:()=>pane('magic'),sequence:()=>pane('sequence'),circus:()=>pane('circus'),
   select:id=>{if(!BRIDGE()?.resolve(id))return;focusActor(id);BRIDGE()?.selectActor?.(id);panelMode='play';renderPane();redraw();},
   addRabbit:()=>{if(addCharacter(window.AstralCity.rabbit(document.documentElement.lang==='en'),tr('Jänö','Rabbit'),'hop')){panelMode='play';renderPane();redraw();}},
   addDragon:async()=>{if(await importModel('dragon')){panelMode='play';renderPane();redraw();}},
   openCity:async()=>{await openCity();panelMode='play';renderPane();},
   setClip:id=>{clip(id);panelMode='play';renderPane();},
   canUndoJoint:()=>{const e=getSelectedEntry();return !!e&&!!window.AstralJointD07g?.canUndo?.(e.id,e.jointTracks);},
   undoJoint:()=>{const e=getSelectedEntry();if(!e)return;const next=window.AstralJointD07g?.undo?.(e.id,e.jointTracks);if(next===null||next===undefined)return;e.jointTracks=next;save();redraw();renderPane();message(tr('Nivelen muutos kumottu.','Joint motion undone.'));},
   recordJoint:()=>{
    const j=window.AstralJointD07f;
    if(j?.status?.().armed){j.cancel();renderPane();return;}
    window.AstralGestureD07e?.cancel?.();
    j?.start?.({entry:getSelectedEntry,
      stop:()=>{stop();t=0;BRIDGE()?.restore();redraw();},
      preview:(jointTracks,time)=>{const e=getSelectedEntry();if(!e)return;
       e.jointTracks=jointTracks;t=Math.max(0,Math.min(12,time));redraw();},
      commit:jointTracks=>{const e=getSelectedEntry();if(!e)return;
       e.jointTracks=window.AstralJointD07f.sanitizeTracks(jointTracks);save();redraw();},
      seek:time=>{t=Math.max(0,Math.min(12,time));redraw();},
      notify:message,refreshPanel:renderPane
    });renderPane();
   },
   record:()=>{
    const recorder=window.AstralGestureD07e;
    if(recorder?.status?.().armed){recorder.cancel();renderPane();return;}
    recorder?.start?.({
     entry:getSelectedEntry,
     stop:()=>{stop();t=0;BRIDGE()?.restore();redraw();},
     update:patch=>{const e=getSelectedEntry();if(e)Object.assign(e,patch);redraw();},
     commit:patch=>{const e=getSelectedEntry();if(e)Object.assign(e,patch);save();redraw();},
     seek:time=>{t=Math.max(0,Math.min(12,time));redraw();},
     notify:message,refreshPanel:renderPane
    });renderPane();
   },
   drawRoute:()=>{const e=getSelectedEntry();if(!e)return;const id=window.AstralRoutesD07a?.create?.(e.id);if(!id){message(tr('Reittiä ei voi lisätä.','Cannot add route.'));return;}Object.assign(e,{routeId:id,followRoute:true,routeSeconds:8,turnWithPath:true});save();pane('route');window.AstralRoutesD07a?.setMode?.('draw');renderPane();},
   follow:id=>{const e=getSelectedEntry();if(!e)return;Object.assign(e,{routeId:id,followRoute:true,routeSeconds:8,turnWithPath:true});save();redraw();renderPane();},
   noRoute:()=>{const e=getSelectedEntry();if(!e)return;e.followRoute=false;save();redraw();renderPane();},
   play:()=>{if(playing)stop();t=0;redraw();togglePlay();panelMode='closed';renderPane();},advanced:()=>pane('tracks'),notify:message
  });
 }else if(panelMode==='test'){
  if(rabbitLoadEnabled())renderRabbitLoadPanel(toolsPane);
  else{
   appendHeading(toolsPane,'Testaa · '+ACTIVE_TEST_CHECKPOINT,'Test · '+ACTIVE_TEST_CHECKPOINT);
   renderTestPanel(toolsPane);
  }
 }else if(panelMode==='motion'){
  window.AstralCharacterMotionD07c?.renderControls?.(toolsPane,{
   entry:getSelectedEntry,parts:id=>BRIDGE()?.actorParts?.(id)||[],
   change:(patch,commit=true)=>{
    const e=getSelectedEntry();if(!e)return false;
    if(patch.motion)e.motion=window.AstralCharacterMotionD07c.sanitizeConfig(patch.motion);
    if(patch.motionBindings)e.motionBindings=window.AstralCharacterMotionD07c.sanitizeBindings(patch.motionBindings);
    if(commit)save();redraw();if(commit)renderPane();return true;
   }
  });
  window.AstralJointD07f?.renderControls?.(toolsPane,{
   entry:getSelectedEntry,parts:id=>BRIDGE()?.actorParts?.(id)||[],
   update:(jointTracks,options)=>{const e=getSelectedEntry();if(!e)return;
    const next=window.AstralJointD07f.sanitizeTracks(jointTracks);
    if(options?.recordHistory!==false)window.AstralJointD07g?.remember?.(e.id,e.jointTracks,next);
    e.jointTracks=next;save();redraw();renderPane();}
  });
 }else if(panelMode==='route'){
  window.AstralRoutesD07a?.renderPanel?.(toolsPane,{
   owner:()=>getSelectedEntry()?.id||focusedActor()?.id,
   save,refresh:redraw,refreshPanel:renderPane,chooseActor:()=>pane('actors')
  });
  window.AstralRouteFollowerD07b?.renderPanel?.(toolsPane,{entry:getSelectedEntry,change:(patch,commit=true)=>{
   const e=getSelectedEntry();if(!e)return false;Object.assign(e,patch);
   if(commit)save();redraw();if(commit)renderPane();return true;
  }});
 }else if(panelMode==='place'){
  placementControls(toolsPane);
 }else if(panelMode==='models'){
  appendHeading(toolsPane,'Lisää malli tähän kohtaukseen','Add model to this scene');
  const info=wrap('p','anim-note');info.textContent=tr('Ei korvaa nykyistä työtä. Malli lisätään erillisenä kohteena.','Keeps the current scene and adds a separate model instance.');
  toolsPane.append(info);
  const row=wrap('div','anim-library');
  const cat=button('🐈 Kissa + animaatio','🐈 Cat + animation');
  cat.onclick=()=>{use('models');importModel('cat')};
  const dragon=button('🐉 Lohikäärme + animaatio','🐉 Dragon + animation');
  dragon.onclick=()=>{use('models');importModel('dragon')};
  const house=button('+ Talo','+ House');house.disabled=sceneObjects.ids().length>=sceneObjects.limit;
  house.onclick=()=>{const id=sceneObjects.add();if(id){save();placeObject(id);}};
  const rabbit=button('+ Jänö','+ Rabbit');rabbit.onclick=()=>addCharacter(window.AstralCity.rabbit(document.documentElement.lang==='en'),tr('Jänö','Rabbit'),'orbit');
  const city=button('Kaupunkikohtaus','City scene');city.onclick=openCity;
  const file=wrap('input');file.type='file';file.accept='.json,application/json';file.hidden=true;
  const imp=button('Tuo XYZ-hahmo','Import XYZ character');imp.onclick=()=>file.click();
  file.onchange=async()=>{try{
   const item=file.files[0];if(!item)return;if(item.size>2000000)throw Error('2 MB');
   const data=JSON.parse(await item.text());if(!addCharacter(data.strokes,String(data.name||item.name).slice(0,60),'idle'))throw Error(tr('Kohtaus on täynnä','Scene is full'));
  }catch(e){message(tr('Tuonti keskeytyi: ','Import stopped: ')+e.message);}finally{file.value='';}};
  row.append(cat,dragon,house,rabbit,city,imp,file);toolsPane.append(row);
  const wizard=button('🪄 Taikurin rantatalo','🪄 Wizard seaside residence');
  wizard.onclick=()=>{window.AstralWizardResidenceD15C?.setPosition?.({key:'enabled',value:true});
   if(!window.AstralWizardResidenceD15C?.focus?.('all'))message(tr('Avaa ensin Kaupunkikohtaus, jolloin talo sijoittuu taustatalon viereen.','Open City scene first so the house can be placed beside its neighboring building.'));};
  toolsPane.append(wizard);
  window.AstralWizardResidenceD15C?.render?.(toolsPane);
 }else if(panelMode==='actors'){
  appendHeading(toolsPane,'Valitse animoitava malli','Choose actor to animate');
  const actors=BRIDGE()?.entities()||[];
  const info=wrap('p','anim-note');info.textContent=tr('Napauta mallia lisätäksesi animaation; mallin rakenne ei muutu.','Tap a model to add an animation without editing its geometry.');
  toolsPane.append(info);
  const row=wrap('div','anim-library');
  for(const actor of actors.slice(0,30)){
   const b=button(actor.name+' · '+actor.count,tr('Valitse ','Select ')+actor.name);
   b.setAttribute('data-actor-id',actor.id);
   const exists=entries.some(e=>e.id===actor.id);
   b.textContent=(exists?tr('● ','● '):tr('＋ ','＋ '))+actor.name+
     (exists?tr(' · Valitse raita',' · Select track'):tr(' · Lisää animaatio',' · Add animation'));
   b.setAttribute('aria-pressed',focusedActorId===actor.id?'true':'false');
   b.onclick=()=>addExisting(actor.id);row.append(b);
  }
  for(const id of sceneObjects.ids()){
   const number=id.split(':')[1],b=button('Sijoita talo '+number,'Place house '+number);
   b.onclick=()=>placeObject(id);row.append(b);
  }
  const addModel=button('+ Malli','+ Model');addModel.onclick=()=>pane('models');row.append(addModel);
  const addAnimation=button('+ Animaatio','+ Animation');addAnimation.onclick=()=>add();row.append(addAnimation);
  const menu=button('Kaikki työkalut','All tools');menu.onclick=()=>pane('menu');row.append(menu);
  toolsPane.append(row);
 }else if(panelMode==='menu'){
  appendHeading(toolsPane,'Animaation työkalut','Animation tools');
  const row=wrap('div','anim-menu');
  const items=Object.entries(ACTIONS)
    .filter(([id])=>id!=='test'||(TEST_PREVIEW_ENABLED&&ACTIVE_TESTS.length))
    .sort(([a],[b])=>(Number(quickData.counts[b])||0)-(Number(quickData.counts[a])||0));
  for(const [id,a] of items){
   const b=button(a.fi,a.en);b.onclick=()=>invoke(id);row.append(b);
  }
  const speedButton=button('Nopeus '+speed+'×','Speed '+speed+'×');
  speedButton.onclick=()=>{speed=speed===1?.5:speed===.5?2:1;speedButton.textContent=tr('Nopeus ','Speed ')+speed+'×';};
  row.append(speedButton);toolsPane.append(row);
 }else if(panelMode==='examples'){
  appendHeading(toolsPane,'Esimerkkianimaatiot','Sample animations');
  const actor=getSelectedEntry();
  const who=wrap('p','anim-note');who.textContent=actor?
    tr('Valittu: ','Selected: ')+(BRIDGE()?.resolve(actor.id)?.name||tr('Puuttuva malli','Missing model')):
    tr('Valitse ensin hahmo kohdasta Hahmot.','Choose an actor from Actors first.');
  toolsPane.append(who);
  const choice=button('Vaihda hahmoa','Change actor');choice.onclick=()=>pane('actors');
  const addAnimation=button('+ Animaatio','+ Animation');addAnimation.onclick=()=>add();
  toolsPane.append(choice,addAnimation);
  const note=wrap('p','anim-note');note.textContent=tr('Valitse liike valitulle hahmolle. Kävely ja juoksu ovat vielä paikallaan tapahtuvia testiliikkeitä. Mallin rakenne ei muutu.','Pick motion for the actor. Walking and running are currently in-place previews. Base model geometry remains unchanged.');
  toolsPane.append(note);
  const row=wrap('div','anim-library');
  for(const p of presets()){
   const b=button(p.fi,p.en);b.dataset.preset=p.id;b.onclick=()=>clip(p.id);
   if(getSelectedEntry()?.clip===p.id)b.setAttribute('aria-pressed','true');
   row.append(b);
  }
  toolsPane.append(row);
  window.AstralAnimationExamplesD14E?.render?.(toolsPane,{
   showCircus:()=>{pane("circus");return true;},
   addRabbit:()=>addRabbitTunnelAct(),
   showRoutes:()=>{pane("route");return true;},
   showMotion:()=>{pane("motion");return true;},
   notify:message
  });
  layerControls(toolsPane);
  const fireNote=wrap('p','anim-note');
  fireNote.textContent=tr('🔥 Tulensyöksy tuottaa suun eteen tilapäisiä 3D-liekkiosia. Ne eivät muuta mallia ja katoavat automaattisesti.',
    '🔥 Fire breath emits temporary 3D flames from the mouth. They vanish automatically without editing the model.');
  toolsPane.append(fireNote);
 }else if(panelMode==='tracks'){
  appendHeading(toolsPane,'Kohtauksen animaatioraidat','Scene animation tracks');
  const quick=wrap('div','anim-library');
  const add=button('+ Animaatio','+ Animation');add.onclick=()=>add();
  const inspect=button('Räjäytys','Explosion');inspect.onclick=()=>pane('explode');
  const motion=button('Sisäinen liike','Internal motion');motion.onclick=()=>pane('motion');
  const magic=button('🎩 Kiinnitykset','🎩 Attachments');magic.onclick=()=>pane('magic');
  quick.append(add,inspect,motion,magic);toolsPane.append(quick);
  if(!entries.length){const p=wrap('p','anim-note');p.textContent=tr('Ei vielä kohteita. Napauta mallia ja lisää animaatio.','No actors yet. Select a model and add animation.');toolsPane.append(p);}
  for(const e of entries){
   const actor=BRIDGE()?.resolve(e.id);
   const row=wrap('div','anim-track');
   const target=button((selected===e.id?'● ':'○ ')+(actor?.name||tr('Puuttuva malli','Missing model')),
     (selected===e.id?'● ':'○ ')+(actor?.name||'Missing model'));
   target.onclick=()=>{focusActor(e.id);BRIDGE()?.selectActor?.(e.id);renderPane();message(tr('Valittu hahmo: ','Selected actor: ')+(actor?.name||e.id));};
   const choice=document.createElement('select');choice.setAttribute('aria-label',tr('Animaation esimerkki','Motion sample'));
   for(const p of presets()){const o=new Option(tr(p.fi,p.en),p.id);choice.append(o)}
   choice.value=e.clip;choice.onchange=()=>{selected=e.id;clip(choice.value)};
   const drop=button('×','×');drop.setAttribute('aria-label',tr('Poista animaatioraita','Remove animation track'));drop.onclick=()=>remove(e.id);
   row.append(target,choice,drop);toolsPane.append(row);
   if(e.id.startsWith('dragon:')){
    const details=wrap('div','anim-track-layers');
    const count=(e.layers||[]).filter(x=>x.enabled).length;
    const btn=button(tr('Kerrokset: ','Layers: ')+count,'Layers: '+count);
    btn.dataset.openLayers=e.id;
    btn.onclick=()=>{focusActor(e.id);pane('examples');};
    details.append(btn);toolsPane.append(details);
   }
  }
 }else if(panelMode==='explode'){
  appendHeading(toolsPane,'D04 · Räjäytys nivelletyssä asennossa','D04 · Explode current articulated pose');
  const target=document.createElement('select');
  target.id='astral-anim-explode-target';target.setAttribute('aria-label',tr('Räjäytettävä malli','Actor to explode'));
  const actors=(BRIDGE()?.entities()||[]).filter(a=>a.count>=2);
  for(const actor of actors){
   const o=new Option(actor.name+' ('+actor.count+')',actor.id);target.append(o);
  }
  if(!actors.some(a=>a.id===selected))selected=actors[0]?.id||null;
  if(selected)target.value=selected;
  target.onchange=()=>{
   BRIDGE()?.restore();selected=target.value;
   if(explodeSlider)explodeSlider.value='0';
   message(tr('Räjäytyksen kohde valittu.','Explosion target selected.'));
  };
  toolsPane.append(target);
  const note=wrap('p','anim-note');note.textContent=tr('Taita siipi ensin Piirrä-tilassa. Nolla palauttaa saman nivelasennon.','Fold a wing in Draw mode first. Zero restores that exact pose.');
  toolsPane.append(note);
  const range=wrap('input');range.type='range';range.min='0';range.max='100';range.step='5';range.value='0';range.id='astral-anim-explode-range';
  range.oninput=()=>explodeAt(Number(range.value));explodeSlider=range;toolsPane.append(range);
  const reset=button('Peruuta räjäytys','Cancel explosion');reset.onclick=()=>{BRIDGE()?.restore();range.value='0';message(tr('Alkuasento palautettu.','Original pose restored.'));};
  toolsPane.append(reset);
 }
}
function install(){
 const stage=$('stage'),choice=$('board-3d-choice');
 if(!stage||!choice||!BRIDGE())return false;
 if($('astral-animation-dock'))return true;
 const css=document.createElement('style');css.id='astral-animation-style';
 css.textContent=[
 '#board-3d-choice #astral-animate-switch{font-weight:700!important;border:1px solid #d9b56e!important;color:#ffe0a8!important}',
 '#astral-animation-dock{position:absolute;z-index:78;bottom:7px;left:6px;right:6px;box-sizing:border-box;padding:5px;background:rgba(11,29,48,.95);color:#ffedd1;border:1px solid #d8b881;border-radius:10px;max-height:31dvh;overflow-y:auto;font:12px/1.3 system-ui}',
 '#astral-animation-dock[hidden]{display:none!important}',
 '#astral-animation-dock button{min-height:39px;border:1px solid #d9b986;border-radius:6px;padding:5px 7px;background:#25445d;color:#fff3dc;font:600 12px system-ui}',
 '#astral-animation-dock button[aria-pressed=true]{background:#765c33}',
 '#astral-animation-dock button:disabled{opacity:.6}',
 '#astral-animation-dock .anim-strip{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px;min-width:0}',
 '#astral-animation-dock .anim-strip button{min-width:0;max-width:100%;white-space:normal;overflow-wrap:anywhere;box-sizing:border-box;padding:4px 2px;font-size:10px}',
 '#astral-animation-dock .anim-player{display:flex;align-items:center;gap:6px;margin-top:5px}',
 '#astral-animation-dock .anim-player input{flex:1;min-width:30px;touch-action:pan-x}',
 '#astral-animation-dock .anim-pane{margin-top:6px;max-height:26dvh;overflow-y:auto;border-top:1px solid #7e7e76;padding:5px 0}',
 'body.astral-animate-mode:has(#astral-anim-pane:not([hidden]) #astral-place-actor) #astral-animation-dock{max-height:38dvh}',
 '#astral-animation-dock:has(#astral-play-simple){max-height:42dvh}',
 '#astral-animation-dock:has(#astral-play-simple) #astral-anim-pane{max-height:28dvh}',
 '#astral-play-simple .astral-play-row{display:flex;flex-wrap:wrap;gap:5px;margin:5px 0}',
 '#astral-play-simple .astral-play-row button{flex:1 1 auto;min-height:44px;padding:7px 10px;font-size:13px;max-width:100%}',
 '#astral-play-simple .astral-play-row button[aria-pressed=true]{background:#74602c;outline:2px solid #ecca6c}',
 '#astral-play-simple .astral-play-main{background:#287359;border-color:#8de1b3;font-weight:700}',
 '#astral-play-simple .anim-note{margin:3px 0;font-size:12px}',
 'body.astral-animate-mode:has(#astral-anim-pane:not([hidden]) #astral-place-actor) #astral-anim-pane{max-height:22dvh}',
 '#astral-animation-dock .anim-menu,#astral-animation-dock .anim-library{display:flex;flex-wrap:wrap;gap:5px;margin-top:7px}',
 '#astral-animation-dock .anim-unified-heading{display:flex;align-items:center;gap:5px;justify-content:space-between;padding:0 0 5px;border-bottom:1px solid #576779}',
 '#astral-animation-dock .anim-current-target{flex:1;min-width:0;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
 '#astral-animation-dock .anim-unified-heading button{min-height:34px;flex:0 0 auto}',
 '#astral-animation-dock .anim-test-item{display:grid;grid-template-columns:1fr auto;gap:4px;padding:6px 0;border-bottom:1px solid #566c7b}',
 '#astral-animation-dock .anim-test-item strong{font-size:12px}',
 '#astral-animation-dock .anim-test-state{font-size:11px;opacity:.88}',
 '#astral-animation-dock .anim-test-actions{grid-column:1/-1;display:flex;gap:5px}',
 '#astral-animation-dock .anim-test-actions button{flex:1;min-width:0;padding:3px!important;font-size:11px!important}',
 '#astral-animation-dock .anim-test-note{grid-column:1/-1;box-sizing:border-box;width:100%;min-height:34px;background:#19354a;color:#fff;border:1px solid #7b8e98;border-radius:6px;font:12px system-ui;padding:5px}',
 '#astral-animation-dock .anim-test-state[data-state=pass]{color:#95e5b0}',
 '#astral-animation-dock .anim-test-state[data-state=fail]{color:#ffb1a7}',
 '#astral-animation-dock .anim-track{display:flex;align-items:center;gap:5px;margin-top:5px}',
 '#astral-animation-dock .anim-layer-header{display:flex;align-items:center;justify-content:space-between;margin-top:8px}',
 '#astral-animation-dock .anim-layer-add{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0}',
 '#astral-animation-dock .anim-layer-add button{flex:1 1 28%;min-width:85px}',
 '#astral-animation-dock .anim-layer-row{padding:5px 0;border-top:1px solid #53697b}',
 '#astral-animation-dock .anim-layer-line{display:flex;align-items:center;gap:4px;margin:5px 0}',
 '#astral-animation-dock .anim-layer-line strong{flex:1;min-width:0}',
 '#astral-animation-dock .anim-layer-line label{min-width:43px;font-size:11px}',
 '#astral-animation-dock .anim-layer-line input[type=range]{flex:1;min-width:25px;touch-action:pan-x}',
 '#astral-animation-dock .anim-layer-line input[type=checkbox]{margin-left:4px}',
 '#astral-animation-dock .anim-layer-line output{min-width:37px;font-size:11px;text-align:right}',
 '#astral-animation-dock .anim-layer-line button{min-height:29px;padding:3px}',
 '#astral-animation-dock .anim-track-layers{margin-left:6px}',
 '#astral-animation-dock .anim-track-layers button{min-height:30px;font-size:11px}',
 '#astral-animation-dock .anim-track button:first-child{flex:1;min-width:0;white-space:normal}',
 '#astral-animation-dock .anim-track select{max-width:32%;min-width:90px;background:#29445a;color:white;min-height:37px}',
 '#astral-animation-dock #astral-anim-explode-target{width:100%;box-sizing:border-box;min-height:38px;background:#29445a;color:white;font:600 12px system-ui;border:1px solid #d9b986;border-radius:6px}',
 '#astral-animation-dock .anim-place-row{display:flex;align-items:center;gap:4px;margin:5px 0;min-width:0}',
 '#astral-animation-dock .anim-place-row select{min-height:38px;background:#29445a;color:white;border:1px solid #d9b986;border-radius:6px;max-width:50%}',
 '#astral-animation-dock #astral-place-actor{flex:1;max-width:58%;min-width:0}',
 '#astral-animation-dock #astral-place-axis{width:45px;max-width:45px}',
 '#astral-animation-dock #astral-place-rotate{flex:1;min-width:24px}',
 '#astral-animation-dock .anim-place-row button{flex:1;min-width:0;padding:3px 2px;font-size:10px}',
 '#astral-animation-dock .anim-place-row .anim-note{flex:1;font-size:11px;min-width:0}',
 '#astral-animation-dock #astral-place-angle{min-width:34px;text-align:right}',
 '#astral-animation-dock #astral-place-status{font-size:11px;margin:2px 0}',
 'body.astral-animate-mode #astral-3d-canvas{touch-action:none}',
 'body.astral-animate-mode .astral-b13c9-recent-magnet,body.astral-animate-mode .b13c6-point-marker,body.astral-animate-mode #cz-n35-pivot-marker{display:none!important}',
 '#astral-animation-dock .anim-track button:last-child{min-width:36px}',
 '#astral-animation-dock .anim-note{font-size:12px;margin:5px 0}',
 '#astral-animation-dock #astral-anim-status{margin:4px 0 0;color:#cde7d5;font-size:11px}',
 'body.astral-animate-mode #k04w-desk{display:none!important}',
 'body.astral-animate-mode #k04w-canvas{pointer-events:none!important}',
 'body.astral-animate-mode #cz-dock,body.astral-animate-mode #k055j-bar,body.astral-animate-mode #cat-joint-tools,body.astral-animate-mode #cat-joint-handle{display:none!important}',
 'body.astral-animate-mode #k04cat-start,body.astral-animate-mode #cat-rig-start{display:none!important}',
 '@media(max-width:390px){#astral-animation-dock{max-height:34dvh}#astral-animation-dock button{font-size:11px!important;padding:4px}}'
 ].join('\n');document.head.append(css);
 topButton=button('Animoi','Animate');topButton.id='astral-animate-switch';
 topButton.setAttribute('aria-pressed','false');topButton.onclick=begin;choice.append(topButton);
 dock=wrap('div');dock.id='astral-animation-dock';dock.hidden=true;stage.append(dock);
 strip=wrap('div','anim-strip');strip.id='astral-anim-quick';dock.append(strip);
 const player=wrap('div','anim-player');
 playButton=button('▶ Toista','▶ Play');playButton.id='astral-anim-play';playButton.onclick=togglePlay;player.append(playButton);
 slider=wrap('input');slider.type='range';slider.min='0';slider.max='12';slider.step='0.1';slider.value='0';slider.id='astral-anim-time';
 slider.oninput=()=>{stop();t=Number(slider.value);redraw();};
 player.append(slider);output=wrap('output');output.textContent='0.0 / 12 s';player.append(output);dock.append(player);
 toolsPane=wrap('div','anim-pane');toolsPane.id='astral-anim-pane';dock.append(toolsPane);
 statusText=wrap('p');statusText.id='astral-anim-status';statusText.setAttribute('role','status');dock.append(statusText);
 for(const event of ['pointerdown','pointermove','pointerup'])dock.addEventListener(event,e=>e.stopPropagation());
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
 window.addEventListener('pagehide',()=>{stop();BRIDGE()?.restore();});
 document.addEventListener('astral:n3-focused',()=>{
  if(!enabled||playing)return;
  const actor=BRIDGE()?.selection();
  if(!actor)return;
  // Critical D05a3 fix: remember selected dragon BEFORE it has an animation.
  focusActor(actor.id);
  renderPane();
  message(entries.some(e=>e.id===actor.id)?
    tr('Valittu animaatiohahmo: ','Selected animation actor: ')+actor.name:
    tr('Valittu: ','Selected: ')+actor.name+
      tr(' · Paina + Animaatio',' · Press + Animation'));
 });
 safeLoad();selected=entries[0]?.id||null;quickButtons();renderPane();
 installPlacementInput(stage,$('astral-3d-canvas'));
 window.AstralGestureD07e?.install?.(stage,$('astral-3d-canvas'));
 window.AstralJointD07f?.install?.(stage,$('astral-3d-canvas'));
 /* D16E: direct choice of existing native D08b shows; no parallel animation clock. */
async function d16eOpenPreset(kind){
 if(kind!=='magic'&&kind!=='circus')return {ok:false,reason:'unknown-scene'};
 if(!enabled)begin();
 if(!enabled)return {ok:false,reason:'animator-not-ready'};
 let ok=false;
 if(kind==='magic')ok=createMagicShow();
 else ok=await createCircusShow();
 if(!ok)return {ok:false,reason:'scene-prerequisites-or-capacity'};
 panelMode='closed';renderPane();stop();t=0;redraw();togglePlay();
 return {ok:true,kind,sections:timeline?.sections?.length||0,duration:timelineLength()};
}
window.AstralAnimator=Object.freeze({
  addRabbitLoadBatch,
  version:'D16V',magicCreate,createMagicShow,magicStep,magicActors,openCity,openPresetD16E:d16eOpenPreset,enter:begin,exit:finish,add,importModel,addExisting,clip,addLayer,removeLayer,updateLayer,
  place:beginPlace,placeSelected,endPlace,play:togglePlay,previewAt:t2=>{stop();t=t2;redraw();},
  inspectRabbitHole,ensureSpectator4,
  scene:()=>({time:t,enabled,playing,mode:panelMode,timeline:timeline?JSON.parse(JSON.stringify(timeline)):null,
   circus:circus?JSON.parse(JSON.stringify(circus)):null,
   entries:entries.map(e=>({...e,position:e.position?.slice(),rotation:e.rotation?.slice()})),
   selected,focusedActorId}),
  quick:()=>({last:quickData.last,counts:{...quickData.counts}}),
  testing:()=>({checkpoint:ACTIVE_TEST_CHECKPOINT,active:enabled,
   tests:ACTIVE_TESTS.map(test=>({id:test.id,state:testResults[test.id]?.state||'untested',
    note:testResults[test.id]?.note||'',action:test.action}))})
 });
 if(rabbitLoadEnabled())begin();
const sceneLink = new URLSearchParams(location.search).get('kohtaus');
 if(sceneLink==='sirkus'){
  setTimeout(async ()=>{
   if(!enabled)begin();
   try{
    if(!entries.length && !BRIDGE().entities().length) {
     await openCity();
     if(entries.some(e=>e.cityRole==='dragon')){
      if(await createCircusShow()){
       const {magician,hat,rabbit}=magicActors();
       const geometry=window.AstralAttachmentD08a;
       const houses=sceneObjects.serialize().filter(item=>item.model==='house');
       const backdrop=[[-1.8,-1.5],[-.95,-2.05],[-.05,-2.5],[.85,-2.75],[1.75,-2.65],[-2.05,-.45]];
       houses.forEach((house,index)=>{
        if(index<backdrop.length){const [x,z]=backdrop[index];sceneObjects.move(house.id,{position:[x,house.position[1],z]});}
       });
       magician.scale=.44;
       hat.scale=.42;
       const body=geometry.magician(),prop=geometry.hat();
       const head=body.find(part=>part.name==='Taikurin pää');
       const brim=prop.find(part=>part.name==='Hatun lieri');
       const top=Math.max(...head.points.map(p=>p[1]));
       const headY=geometry.center([head])[1];
       const brimY=geometry.center([brim])[1];
       const restY=geometry.center(body)[1];
       magician.position[1]-=(1-magician.scale)*(restY-Math.min(...body.flatMap(p=>p.points.map(v=>v[1]))));
       const fit=(top-headY)*magician.scale+(geometry.center(prop)[1]-brimY)*hat.scale;
       for(const section of timeline.sections){
        for(const event of section.events){
         if(event.targetId===hat.id&&event.attachment?.parentId===magician.id&&event.attachment.offset[1]===.35)event.attachment.offset[1]=fit;
        }
       }
       // The standard circus creator already placed arrival before reveal.
       // Never reorder the sections twice just because the Facebook/direct link was used.
       setTimeline(timeline);
       window.AstralWizardResidenceD15C?.onFrame?.(t,entries);
       const residentialBounds=window.AstralWizardResidenceD15C?.boundsPoints?.()||[];
       if(residentialBounds.length)BRIDGE()?.frameCity?.([
        [circus.center[0]-2,circus.center[1],circus.center[2]-2],
        [circus.center[0]+circus.radius,circus.center[1]+circus.eave+circus.rise,circus.center[2]+circus.radius],
        ...residentialBounds]);
       panelMode='closed';renderPane();return;
      }
     }
    }
    panelMode='circus';renderPane();
   }catch(error){
    panelMode='circus';renderPane();
    message(tr('Sirkuksen avaus keskeytyi: ','Circus setup stopped: ')+error.message);
   }
  },0);
 }
 if(new URLSearchParams(location.search).get('kohtaus')==='kaupunki'){
  setTimeout(()=>{if(!enabled)begin();openCity();},0);
 }
 return true;
}
if(!install()){
 let n=0;const retry=()=>{if(install()||++n>60)return;setTimeout(retry,200)};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',retry,{once:true});else setTimeout(retry,200);
}
})();