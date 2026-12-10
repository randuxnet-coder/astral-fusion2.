// PUPU-INTEGRATION01 — narrow build integration; this script never deploys.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
const source='board-source/board/',out='dist/';
const modules=['liitutaulu/pupu-skeleton01.js','liitutaulu/pupu-rig02.js','liitutaulu/pupu-body03.js','liitutaulu/pupu-animation01.js','liitutaulu/pupu-animation22.js','liitutaulu/pupu-underground23.js','liitutaulu/pupu-material04.js','liitutaulu/pupu-skin05.js','liitutaulu/pupu-skin06.js','liitutaulu/pupu-texture07.js','liitutaulu/d16zr-rabbit-character.js','liitutaulu/d16zs-fox-character.js','liitutaulu/d17sa-snake-character.js','liitutaulu/d17tb-character-textures.js','liitutaulu/d17tc-character-handoff.js','liitutaulu/dragon-joints.js','liitutaulu/dragon-character-export.js'];
const game=['pupupeli/index.html','pupupeli/game.css','pupupeli/game.js'];
const shared=['games/astral-chase/dragon-animation-runtime.mjs','games/astral-chase/shared-character-bridge.mjs','games/astral-chase/rabbit-character.mjs','games/astral-chase/rabbit-rig.mjs','games/astral-chase/fox-character.mjs','games/astral-chase/fox-rig.mjs','games/astral-chase/snake-character.mjs','games/astral-chase/snake-rig.mjs','games/astral-chase/cave-encounter.mjs','games/astral-chase/actor-simulation.mjs','games/astral-chase/dragon-character-package.mjs','games/astral-chase/dragon-mesh-renderer.mjs','games/astral-chase/dragon-renderer-bridge.mjs','games/astral-chase/shared-character-contract.mjs','games/astral-chase/shared-object-catalog.mjs','games/astral-chase/shared-object-registry.mjs','games/astral-chase/pupu-shared-mesh-candidate.mjs','games/astral-chase/pupu-shared-mesh-runtime.mjs','games/astral-chase/fox-gallery-audit.mjs','games/astral-chase/fox-gallery-mesh.mjs','games/astral-chase/fox-shared-character-adapter.mjs','games/astral-chase/fox-procedural-animation.mjs','games/astral-chase/shared-character-animation-runtime.mjs','games/astral-chase/shared-character-animation-bridge.mjs','games/astral-chase/pupu-shared-animation-adapter.mjs','games/astral-chase/pupupeli-reactor-coordinate-map.mjs','games/astral-chase/snake-shared-animation-adapter.mjs','games/astral-chase/pupu-hybrid-companion01.mjs','games/astral-chase/seikka-field-core01.mjs','games/astral-chase/seikka-terrain-navigation01.mjs','games/astral-chase/seikka-grid-field01.mjs','games/astral-chase/seikka-art-field01.mjs','games/astral-chase/seikka-environment-mesh01.mjs','games/astral-chase/seikka-volcano01.mjs','games/astral-chase/seikka-photo-field-editor01.mjs','games/astral-chase/seikka-actor-profiles01.mjs','games/astral-chase/seikka-actor-field01.mjs','games/astral-chase/seikka-character-movement01.mjs','games/astral-chase/seikka-world-state01.mjs','games/astral-chase/seikka-world-contract01.mjs','games/astral-chase/seikka-world-surface01.mjs','games/astral-chase/seikka-world-sky01.mjs','games/astral-chase/seikka-world-hell01.mjs','games/astral-chase/seikka-world-loader01.mjs','games/astral-chase/seikka-world-runtime-contract01.mjs','games/astral-chase/seikka-world-runtime-surface01.mjs','games/astral-chase/seikka-world-runtime-sky01.mjs','games/astral-chase/seikka-world-runtime-hell01.mjs','games/astral-chase/seikka-world-runtime-loader01.mjs','games/astral-chase/seikka-world-session01.mjs','games/astral-chase/seikka-world-game-session01.mjs','games/astral-chase/seikka-world-interaction01.mjs','games/astral-chase/seikka-world-object-visuals01.mjs','games/astral-chase/seikka-multiplayer-contract01.mjs','games/astral-chase/seikka-photo-field-editor-ui01.mjs'];
const staticAssets=['games/astral-chase/dragon-default-packet.gz.b64'];
for(const rel of [...modules,...game]){const from=path.join(source,rel),to=path.join(out,rel.startsWith('pupupeli/')?'astral-chase/'+rel.slice('pupupeli/'.length):rel);assert.ok(fs.existsSync(from),'Missing PUPU source: '+from);fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync(from,to);}
for(const rel of shared){const from=rel,to=path.join(out,rel);assert.ok(fs.existsSync(from),'Missing shared character source: '+from);fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync(from,to);}

const seikkaGamePath=path.join(out,'astral-chase/game.js');
let seikkaGame=fs.readFileSync(seikkaGamePath,'utf8');
const chaseReplacements=[
 ["actorWorld=actorSimulation?.createActorWorld?.()||null;if(actorWorld){actorWorld.rabbit.x=-2.8;actorWorld.rabbit.z=-1.6;actorWorld.fox.x=0;actorWorld.fox.z=0;actorWorld.fox.yaw=Math.PI;actorWorld.snake.x=1.7;actorWorld.snake.z=1.3;actorWorld.selected='fox';}",
  "actorWorld=actorSimulation?.createActorWorld?.()||null;if(actorWorld){actorWorld.rabbit.x=-2.8;actorWorld.rabbit.z=-1.6;actorWorld.fox.x=2.7;actorWorld.fox.z=-1.8;actorWorld.fox.yaw=Math.PI;actorWorld.fox2.x=-3.8;actorWorld.fox2.z=3.2;actorWorld.snake.x=1.7;actorWorld.snake.z=1.3;actorWorld.selected='rabbit';}"],
 ["let selectedCharacter=dragonCharacter?.ok&&dragonRenderParts.length>0?'dragon':'fox';let parts=selectedCharacter==='dragon'?[]:actorParts.fox.map(p=>({p,color:hex(p.color)}));",
  "let selectedCharacter='rabbit';let parts=actorParts.rabbit.map(p=>({p,color:hex(p.color)}));"],
 ["const modelParts=actorParts[kind]||[];","const modelParts=actorParts[kind==='fox2'?'fox':kind]||[];"],
 ["for(const kind of ['rabbit','fox','snake']){const actor=actorWorld[kind]","for(const kind of ['rabbit','fox','fox2','snake']){const actor=actorWorld[kind]"]
];
for(const [before,after] of chaseReplacements){
 assert.ok(seikkaGame.includes(before),'Two-fox integration anchor missing: '+before.slice(0,90));
 seikkaGame=seikkaGame.replace(before,after);
}
const primitiveAnchor="const ball=mesh(sphere());";
assert.ok(seikkaGame.includes(primitiveAnchor),'Seikka primitive insertion anchor missing');
const primitiveMeshes=`const ball=mesh(sphere());const seikkaBox=mesh((()=>{const v=[],i=[],faces=[[[0,0,-1],[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,.5,-.5],[-.5,.5,-.5]]],[[0,0,1],[[-.5,-.5,.5],[-.5,.5,.5],[.5,.5,.5],[.5,-.5,.5]]],[[-1,0,0],[[-.5,-.5,.5],[-.5,-.5,-.5],[-.5,.5,-.5],[-.5,.5,.5]]],[[1,0,0],[[.5,-.5,-.5],[.5,-.5,.5],[.5,.5,.5],[.5,.5,-.5]]],[[0,1,0],[[-.5,.5,-.5],[.5,.5,-.5],[.5,.5,.5],[-.5,.5,.5]]],[[0,-1,0],[[-.5,-.5,.5],[.5,-.5,.5],[.5,-.5,-.5],[-.5,-.5,-.5]]]];for(const [n,q] of faces){const b=v.length/6;for(const p of q)v.push(...p,...n);i.push(b,b+1,b+2,b,b+2,b+3);}return{v:new Float32Array(v),i:new Uint16Array(i)};})());const seikkaCylinder=mesh((()=>{const v=[],i=[],n=20;for(let y=0;y<2;y++)for(let k=0;k<=n;k++){const a=k/n*Math.PI*2,x=Math.cos(a),z=Math.sin(a);v.push(x*.5,y-.5,z*.5,x,0,z);}for(let k=0;k<n;k++){const a=k,b=k+1,c=n+1+k,d=c+1;i.push(a,c,b,b,c,d);}return{v:new Float32Array(v),i:new Uint16Array(i)};})());const seikkaTorus=mesh((()=>{const v=[],i=[],major=16,tube=8;for(let a=0;a<=major;a++)for(let b=0;b<=tube;b++){const u=a/major*Math.PI*2,w=b/tube*Math.PI*2,cs=Math.cos(w),sn=Math.sin(w),x=(.5+.09*cs)*Math.cos(u),y=(.5+.09*cs)*Math.sin(u),z=.09*sn,nx=cs*Math.cos(u),ny=cs*Math.sin(u),nz=sn;v.push(x,y,z,nx,ny,nz);}for(let a=0;a<major;a++)for(let b=0;b<tube;b++){const p=a*(tube+1)+b,q=p+tube+1;i.push(p,q,p+1,p+1,q,q+1);}return{v:new Float32Array(v),i:new Uint16Array(i)};})());`;
seikkaGame=seikkaGame.replace(primitiveAnchor,primitiveMeshes);
const eagerStart="let seikkaGridFields={},seikkaWallMeshes={},seikkaFloorMeshes={},seikkaLandmarkMeshes={},seikkaEnvironmentMeshes={},seikkaVolcanoFields={},activeSeikkaVolcano=null,activeSeikkaWallMesh=null,activeSeikkaFloorMesh=null,activeSeikkaLandmarkMeshes=[],activeSeikkaEnvironmentMeshes=null;try{if(seikkaGridModule?.createSeikkaGridField){for(const scene of ['heaven','hell']){";
const eagerEnd="}}}}catch(_){seikkaGridFields={};seikkaWallMeshes={};seikkaFloorMeshes={};seikkaLandmarkMeshes={};seikkaEnvironmentMeshes={};activeSeikkaWallMesh=null;activeSeikkaFloorMesh=null;activeSeikkaLandmarkMeshes=[];activeSeikkaEnvironmentMeshes=null;}const carrots=";
const eagerAt=seikkaGame.indexOf(eagerStart),eagerEndAt=seikkaGame.indexOf(eagerEnd,eagerAt);
assert.ok(eagerAt>=0&&eagerEndAt>eagerAt,'Seikka eager-world build anchor changed; refusing unsafe patch');
const lazyBuild="let seikkaGridFields={},seikkaWallMeshes={},seikkaFloorMeshes={},seikkaLandmarkMeshes={},seikkaEnvironmentMeshes={},seikkaVolcanoFields={},activeSeikkaVolcano=null,activeSeikkaWallMesh=null,activeSeikkaFloorMesh=null,activeSeikkaLandmarkMeshes=[],activeSeikkaEnvironmentMeshes=null;const seikkaWorldRuntimeCache=new Map();let activeSeikkaRuntime=null,activeSeikkaRuntimeId=null,seikkaWorldMountHandler=null;const seikkaRuntimeHost={mountWorld(worldId,assets){if(worldId==='surface'&&!assets?.region)throw new Error('Maanpinnan XYZ-alue puuttuu.');if(worldId!=='surface'&&!assets?.field)throw new Error('Maailman kenttä puuttuu.');activeSeikkaRuntimeId=worldId;if(seikkaWorldMountHandler)seikkaWorldMountHandler(worldId,assets);},unmountWorld(worldId){if(activeSeikkaRuntimeId===worldId)activeSeikkaRuntimeId=null;}};async function ensureSeikkaGridScene(scene){if(seikkaWorldRuntimeCache.has(scene))return seikkaWorldRuntimeCache.get(scene);if(!['open','heaven','hell'].includes(scene))throw new Error('Tuntematon Seikka-maailma.');const {createSeikkaWorldRuntime}=await import('/games/astral-chase/seikka-world-runtime-loader01.mjs');const runtimeId=scene==='open'?'surface':scene==='heaven'?'sky':'hell';const volcano={x:8.45,z:1.45,baseRadius:1.65,height:2.25,craterRadius:.52,craterDepth:.36};const lavaPath=[{x:8.35,z:1.45},{x:7.95,z:1.85},{x:7.45,z:2.25},{x:6.95,z:2.55}];const dependencies=runtimeId==='surface'?{terrainAdapter:{buildRegion:()=>({schema:'astral.seikka.surface-terrain.v1',heightAt:terrainHeight,mesh:terrainMesh.source,bounds:{minX:-12,maxX:12,minZ:-12,maxZ:12}})}}:runtimeId==='sky'?{terrainHeight,waterZones:seikkaWaterZones,islands:[],stairs:[]}:{terrainHeight,volcano,lavaPath,eruption:{seed:20261210,warningMs:5200,pressureMs:2800,blastMs:1900,flowMs:12000,coolMs:16000,projectileCount:14,blastRadius:3.2,flowWidth:.82,flowDepth:.48}};const runtime=await createSeikkaWorldRuntime(runtimeId,dependencies);const assets=runtime.build();if(runtimeId!=='surface'){const field=assets.field;if(!field)throw new Error('Maailman kenttägeometria puuttuu.');const toMesh=part=>mesh({v:part.vertices,i:part.indices});seikkaGridFields[scene]=field;seikkaWallMeshes[scene]=toMesh(field.wallMesh);seikkaFloorMeshes[scene]=toMesh(field.floorMesh);seikkaLandmarkMeshes[scene]=(field.landmarkMeshes||[]).map(toMesh);const env=field.environmentMeshes||{};seikkaEnvironmentMeshes[scene]={water:(env.water||[]).map(part=>toMesh(part.mesh)),lava:(env.lava||[]).map(part=>toMesh(part.mesh)),islands:(env.islands||[]).map(part=>toMesh(part.mesh)),stairs:(env.stairs||[]).map(part=>toMesh(part.mesh))};if(scene==='hell'&&assets.volcano&&assets.eruption){const v=assets.volcano,e=assets.eruption;seikkaVolcanoFields[scene]={volcano:{cone:toMesh(v.meshes.cone),rim:toMesh(v.meshes.craterRim),interior:toMesh(v.meshes.craterInterior)},flow:e.flow?{surface:toMesh(e.flow.surface),crust:toMesh(e.flow.crust)}:null,event:e,module:await import('/games/astral-chase/seikka-volcano01.mjs')};}}seikkaWorldRuntimeCache.set(scene,runtime);return runtime;}const carrots="
seikkaGame=seikkaGame.slice(0,eagerAt)+lazyBuild+seikkaGame.slice(eagerEndAt+eagerEnd.length);
assert.ok(seikkaGame.includes("function selectSeikkaField(scene)"),'Seikka field selector anchor missing');
seikkaGame=seikkaGame.replace("function selectSeikkaField(scene)","async function selectSeikkaField(scene)");
seikkaGame=seikkaGame.replace("if(!field||field.schema!==\"astral.seikka.photo-field.v1\"||!field.terrainField||!field.start||!field.exit||!field.route?.length)throw new Error(\"Kenttäluonnos ei ole pelikelpoinen.\");","if(!field||field.schema!==\"astral.seikka.photo-field.v1\"||!field.terrainField||!field.start||!field.exit||!field.route?.length)throw new Error(\"Kenttäluonnos ei ole pelikelpoinen.\");if(activeSeikkaRuntime){activeSeikkaRuntime.unmount();activeSeikkaRuntime=null;}");
const seikkaQuestIntegration=String.raw`
function mountSeikkaSessionWorld(worldId,assets){
 const scene=worldId==='surface'?'open':worldId==='sky'?'heaven':'hell';
 photoFieldMeshes=null;activeSeikkaVolcano=null;
 if(worldId==='surface'){
  activeSeikkaField=null;activeSeikkaWallMesh=null;activeSeikkaFloorMesh=null;activeSeikkaLandmarkMeshes=[];activeSeikkaEnvironmentMeshes=null;
  st.x=openWorldPosition.x;st.z=openWorldPosition.z;
 }else{
  const field=assets?.field;if(!field)throw new Error('Maailman kenttä puuttuu.');
  const toMesh=part=>mesh({v:part.vertices,i:part.indices});
  seikkaGridFields[scene]=field;activeSeikkaField=field;
  activeSeikkaWallMesh=toMesh(field.wallMesh);activeSeikkaFloorMesh=toMesh(field.floorMesh);
  activeSeikkaLandmarkMeshes=(field.landmarkMeshes||[]).map(toMesh);
  const env=field.environmentMeshes||{};
  activeSeikkaEnvironmentMeshes={water:(env.water||[]).map(part=>toMesh(part.mesh)),lava:(env.lava||[]).map(part=>toMesh(part.mesh)),islands:(env.islands||[]).map(part=>toMesh(part.mesh)),stairs:(env.stairs||[]).map(part=>toMesh(part.mesh))};
  if(worldId==='hell'&&assets.volcano&&assets.eruption){
   const v=assets.volcano,e=assets.eruption;
   activeSeikkaVolcano={volcano:{cone:toMesh(v.meshes.cone),rim:toMesh(v.meshes.craterRim),interior:toMesh(v.meshes.craterInterior)},flow:e.flow?{surface:toMesh(e.flow.surface),crust:toMesh(e.flow.crust)}:null,event:e,module:seikkaVolcanoModule};
  }
  const spawn=seikkaGridModule?.seikkaGridCellToWorld?.(field,field.start);
  if(!spawn)throw new Error('Maailman aloituspaikka puuttuu.');
  st.x=spawn.x;st.z=spawn.z;
 }
 stopCompanionMovement();st.y=0;st.vy=0;st.velocityX=0;st.velocityZ=0;st.moveInput={x:0,z:0};st.autoDirection={x:0,z:0};st.underground=false;st.burrow=null;st.flying=false;st.cameraTarget={x:st.x,z:st.z};seikkaExitReached=false;
 seikkaNavigation=createSeikkaNavigation();
 if(worldId!=='surface'&&!seikkaNavigation)throw new Error('Maailman törmäystarkistusta ei voitu käynnistää.');
 companion?.setGridField?.(activeSeikkaField);companion?.setRoute?.([]);
 const carrotCounter=countEl?.closest?.('.counter');if(carrotCounter)carrotCounter.hidden=!!activeSeikkaField;
 fieldButtons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.seikkaField===scene)));
 say(worldId==='surface'?'Maanpinta käytössä. Etsi taivaskoneen piirustus ja kerää taivaansiemen.':worldId==='sky'?'Taivas käytössä. Rakenna portti, asenna energiaydin ja kasvata saarta.':'Helvetti käytössä. Etsi tulivuoren energiaydin.');
}
seikkaWorldMountHandler=mountSeikkaSessionWorld;
let seikkaGameSession=null,seikkaQuestPanel=null,seikkaQuestContent=null,seikkaActionButton=null,seikkaInteractionModule=null,seikkaVisualModule=null,seikkaWorldInteractables=[],seikkaInteractableWorld=null,seikkaInteractionRefreshAt=0;
function createSeikkaQuestPanel(){
 const stage=document.querySelector('.stage');if(!stage||seikkaQuestPanel)return;
 const panel=document.createElement('details');panel.id='seikka-quest-panel';panel.style.cssText='position:absolute;top:calc(env(safe-area-inset-top,0px) + 145px);right:12px;z-index:6;max-width:min(248px,calc(100vw - 24px));color:#fff;font-size:12px;';
 const summary=document.createElement('summary');summary.textContent='Seikkailun tehtävät';summary.style.cssText='cursor:pointer;list-style:none;padding:8px 11px;border:1px solid #ffffff55;border-radius:18px;background:#10232de8;font-weight:800;box-shadow:0 2px 9px #0005;';
 const content=document.createElement('div');content.style.cssText='margin-top:6px;padding:10px;border:1px solid #ffffff44;border-radius:12px;background:#10232df2;max-height:42vh;overflow:auto;display:grid;gap:7px;';
 panel.append(summary,content);stage.append(panel);seikkaQuestPanel=panel;seikkaQuestContent=content;
 const action=document.createElement('button');action.id='seikka-action-button';action.type='button';action.hidden=true;action.textContent='Toimi';action.style.cssText='position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 132px);transform:translateX(-50%);z-index:9;min-width:148px;min-height:50px;padding:12px 20px;border:2px solid #fff;border-radius:26px;background:#176b49;color:#fff;font:700 16px system-ui,sans-serif;box-shadow:0 3px 14px #0008;touch-action:manipulation;';action.addEventListener('click',()=>{const nearby=seikkaInteractionModule?.findNearbySeikkaInteractable(seikkaWorldInteractables,{x:st.x,z:st.z});if(nearby)performSeikkaWorldAction(nearby.actionId);});stage.append(action);seikkaActionButton=action;
}
function performSeikkaWorldAction(actionId){
 if(!seikkaGameSession||!seikkaInteractionModule)return;
 const snapshot=seikkaGameSession.getSnapshot();
 const result=seikkaInteractionModule.evaluateSeikkaWorldInteraction({snapshot,interactables:seikkaWorldInteractables,player:{x:st.x,z:st.z},actionId});
 if(!result.accepted){say('Lähesty ensin maailmassa näkyvää kohdetta.');refreshSeikkaInteractionAvailability();return;}
 if(seikkaActionButton)seikkaActionButton.disabled=true;
 seikkaGameSession.completeAction(actionId).catch(error=>say('Kohteen käyttö epäonnistui: '+(error?.message||'tuntematon virhe'))).finally(()=>{if(seikkaActionButton)seikkaActionButton.disabled=false;refreshSeikkaInteractionAvailability();});
}
function refreshSeikkaInteractionAvailability(){
 if(!seikkaInteractionModule)return;
 const nearby=seikkaInteractionModule.findNearbySeikkaInteractable(seikkaWorldInteractables,{x:st.x,z:st.z});
 const prompt=seikkaVisualModule?.getSeikkaInteractionPrompt(nearby)||null;
 if(seikkaActionButton){seikkaActionButton.hidden=!prompt;seikkaActionButton.disabled=false;if(prompt){seikkaActionButton.textContent=prompt.text;seikkaActionButton.setAttribute('aria-label',prompt.ariaLabel);}}
 for(const button of seikkaQuestContent?.querySelectorAll?.('[data-seikka-action]')||[]){
  const id=button.dataset.seikkaAction,item=seikkaWorldInteractables.find(entry=>entry.actionId===id);
  const ready=!!nearby&&nearby.actionId===id&&!!item;
  button.disabled=!ready;
  button.textContent=ready?'Käytä: '+item.label:(item?item.label+' · lähesty kohdetta':'Kohdetta ei voitu sijoittaa');
  button.title=ready?'Olet kohteen vieressä. Käytä sitä.':'Etsi hohtava kohde maailmasta ja lähesty sitä.';
  button.style.opacity=ready?'1':'.68';
 }
}
function renderSeikkaQuest(snapshot){
 if(!snapshot||!seikkaQuestContent)return;
 const p=snapshot.progression,world=snapshot.activeWorld,done=new Set(p.completedActions),inv=p.inventory||{};
 if(seikkaInteractionModule){
  const previous=seikkaInteractableWorld===world?new Map(seikkaWorldInteractables.map(item=>[item.actionId,item])):new Map();
  const placed=seikkaInteractionModule.createSeikkaWorldInteractables({snapshot,field:seikkaNavigation?.field,start:{x:st.x,z:st.z}});
  seikkaWorldInteractables=placed.map(item=>previous.get(item.actionId)||item);seikkaInteractableWorld=world;
 }
 const labels={surface:'Maanpinta',sky:'Taivas',hell:'Helvetti'};
 const tasks=[];
 if(world==='surface'){
  if(!done.has('discover-sky-blueprint'))tasks.push(['discover-sky-blueprint','Löydä taivaskoneen piirustus']);
  if(!done.has('harvest-sky-seed'))tasks.push(['harvest-sky-seed','Kerää taivaansiemen']);
 }else if(world==='sky'){
  if(!done.has('activate-sky-gateway'))tasks.push(['activate-sky-gateway','Aktivoi taivasportti']);
  if((inv['hell-core']||0)>0&&!done.has('install-hell-core'))tasks.push(['install-hell-core','Asenna tulivuoren energiaydin']);
  if(p.worldProgress.sky.islandGrowthUnlocked&&(inv['sky-seed']||0)>0)tasks.push(['grow-sky-island','Kasvata kelluvaa saarta']);
 }else if(world==='hell'&&!done.has('recover-hell-core'))tasks.push(['recover-hell-core','Nouda tulivuoren energiaydin']);
 seikkaQuestContent.replaceChildren();
 const heading=document.createElement('strong');heading.textContent=labels[world]+' · tehtävät';seikkaQuestContent.append(heading);
 const inventory=document.createElement('div');inventory.textContent='Piirustus: '+(inv['sky-blueprint']?'kyllä':'ei')+' · Siemen: '+(inv['sky-seed']||0)+' · Energiaydin: '+(inv['hell-core']||0);inventory.style.cssText='opacity:.82;font-size:11px;line-height:1.45';seikkaQuestContent.append(inventory);
 if(p.worldProgress.sky.energyPlantOnline){const plant=document.createElement('div');plant.textContent='Energiavoimala toiminnassa · saaren kasvutaso '+p.worldProgress.sky.islandGrowthLevel;seikkaQuestContent.append(plant);}
 if(!tasks.length){const empty=document.createElement('div');empty.textContent='Tämän maailman näkyvät tehtävät on tehty. Siirry seuraavaan avattuun maailmaan.';empty.style.cssText='opacity:.85;line-height:1.4';seikkaQuestContent.append(empty);}
 for(const [id,label] of tasks){const button=document.createElement('button');button.type='button';button.dataset.seikkaAction=id;button.textContent=label;button.style.cssText='width:100%;padding:8px 9px;border:1px solid #d8e6d7;border-radius:9px;background:#315c6b;color:white;text-align:left;font:inherit;font-weight:700;';button.addEventListener('click',()=>performSeikkaWorldAction(id));seikkaQuestContent.append(button);}
 for(const button of fieldButtons){const id=button.dataset.seikkaField==='open'?'surface':button.dataset.seikkaField==='heaven'?'sky':'hell';const unlocked=p.unlockedWorlds.includes(id);button.disabled=!unlocked;button.setAttribute('aria-disabled',String(!unlocked));button.title=unlocked?'Avaa '+labels[id]:'Maailma avautuu tehtävästä';button.style.opacity=unlocked?'':'0.35';}
 refreshSeikkaInteractionAvailability();
}
async function startSeikkaGameSession(){
 createSeikkaQuestPanel();
 try{
  const [{createSeikkaWorldGameSession},interactionModule,visualModule]=await Promise.all([import('/games/astral-chase/seikka-world-game-session01.mjs'),import('/games/astral-chase/seikka-world-interaction01.mjs'),import('/games/astral-chase/seikka-world-object-visuals01.mjs')]);
  seikkaInteractionModule=interactionModule;seikkaVisualModule=visualModule;
  const storage=window.localStorage;
  const dependencies={
   surface:{terrainAdapter:{buildRegion:()=>({schema:'astral.seikka.surface-terrain.v1',heightAt:terrainHeight,mesh:terrainMesh.source,bounds:{minX:-12,maxX:12,minZ:-12,maxZ:12}})}},
   sky:{terrainHeight,waterZones:seikkaWaterZones,islands:[],stairs:[]},
   hell:{terrainHeight,volcano:{x:8.45,z:1.45,baseRadius:1.65,height:2.25,craterRadius:.52,craterDepth:.36},lavaPath:[{x:8.35,z:1.45},{x:7.95,z:1.85},{x:7.45,z:2.25},{x:6.95,z:2.55}],eruption:{seed:20261210,warningMs:5200,pressureMs:2800,blastMs:1900,flowMs:12000,coolMs:16000,projectileCount:14,blastRadius:3.2,flowWidth:.82,flowDepth:.48}}
  };
  seikkaGameSession=createSeikkaWorldGameSession({host:seikkaRuntimeHost,dependencies,storage,onChange:event=>renderSeikkaQuest(event.snapshot),onError:error=>say('Seikan tallennus tai tehtävä epäonnistui: '+(error?.message||'tuntematon virhe'))});
  const snapshot=await seikkaGameSession.start();renderSeikkaQuest(snapshot);
  window.addEventListener('pagehide',()=>{try{seikkaGameSession?.save();}catch(error){say('Pelitilan tallennus epäonnistui: '+(error?.message||'tuntematon virhe'));}},{once:true});
 }catch(error){say('Seikan pelitilaa ei voitu käynnistää: '+(error?.message||'tuntematon virhe'));}
}
fieldButtons.forEach(button=>button.addEventListener('click',()=>{
 const worldId=button.dataset.seikkaField==='open'?'surface':button.dataset.seikkaField==='heaven'?'sky':'hell';
 if(!seikkaGameSession){say('Seikan pelitila latautuu vielä.');return;}
 seikkaGameSession.enterWorld(worldId).then(renderSeikkaQuest).catch(error=>say(error?.message==='seikka-world-locked'?'Tämä maailma ei ole vielä avattu.':'Maailman vaihto epäonnistui: '+(error?.message||'tuntematon virhe')));
}));
startSeikkaGameSession();
`;
const fieldListener="fieldButtons.forEach(button=>button.addEventListener('click',()=>selectSeikkaField(button.dataset.seikkaField)));";
assert.ok(seikkaGame.includes(fieldListener),'Seikka field button listener missing');
seikkaGame=seikkaGame.replace(fieldListener,seikkaQuestIntegration);
const renderLoopAnchor="const render=now=>{const dt=Math.min(.04,(now-st.last)/1000||0);";
assert.ok(seikkaGame.includes(renderLoopAnchor),'Seikka render loop anchor missing');
seikkaGame=seikkaGame.replace(renderLoopAnchor,"const render=now=>{if(seikkaInteractionModule&&now-seikkaInteractionRefreshAt>180){seikkaInteractionRefreshAt=now;refreshSeikkaInteractionAvailability();}const dt=Math.min(.04,(now-st.last)/1000||0);");
const worldObjectDrawAnchor="if(activeSeikkaField?.exit){const ex=";
assert.ok(seikkaGame.includes(worldObjectDrawAnchor),'Seikka exit render anchor missing');
seikkaGame=seikkaGame.replace(worldObjectDrawAnchor,"if(seikkaInteractionModule&&seikkaVisualModule&&seikkaInteractableWorld){for(const [index,item] of seikkaWorldInteractables.entries()){if(seikkaInteractableWorld!==item.world)continue;const p=item.position,bob=Math.sin(now*.004+index)*.055,visual=seikkaVisualModule.describeSeikkaWorldObjectVisual(item);for(const part of visual.parts){const [ox,oy,oz]=part.offset,[sx,sy,sz]=part.scale,model=mul(T(p.x+ox,p.y+.08+oy+bob,p.z+oz),S(sx,sy,sz)),shape=part.shape==='box'?seikkaBox:part.shape==='cylinder'?seikkaCylinder:part.shape==='torus'?seikkaTorus:ball;draw(shape,mul(vp,model),model,part.color);}}}if(activeSeikkaField?.exit){const ex=");

const oldGate="if(scene!=='open'&&!seikkaGridFields[scene]){say('Kenttää ei voitu ladata.');return false;}";
const newGate="try{await ensureSeikkaGridScene(scene);const nextRuntime=seikkaWorldRuntimeCache.get(scene);if(activeSeikkaRuntime!==nextRuntime){if(activeSeikkaRuntime)activeSeikkaRuntime.unmount();nextRuntime.mount(seikkaRuntimeHost);activeSeikkaRuntime=nextRuntime;}}catch(error){say('Maailmaa ei voitu ladata: '+(error?.message||'tuntematon virhe'));return false;}";
assert.ok(seikkaGame.includes(oldGate),'Seikka selector readiness gate changed; refusing unsafe patch');
seikkaGame=seikkaGame.replace(oldGate,newGate);
fs.writeFileSync(seikkaGamePath,seikkaGame);
execFileSync(process.execPath,['--check',seikkaGamePath],{stdio:'pipe'});
assert.ok(seikkaGame.includes('ensureSeikkaGridScene(scene)')&&seikkaGame.includes('seikka-world-runtime-loader01.mjs'),'Lazy Seikka runtime integration missing');
assert.ok(seikkaGame.includes("scene==='open'?'surface':scene==='heaven'?'sky':'hell'")&&seikkaGame.includes('terrainAdapter:{buildRegion:'),'Surface XYZ runtime adapter is not connected');
assert.ok(seikkaGame.includes('mountWorld(worldId,assets)')&&seikkaGame.includes('seikkaWorldMountHandler=mountSeikkaSessionWorld')&&seikkaGame.includes('nextRuntime.mount(seikkaRuntimeHost)'),'Seikka session host and runtime mount lifecycle are not connected');
assert.ok(seikkaGame.includes('createSeikkaWorldGameSession')&&seikkaGame.includes('startSeikkaGameSession()'),'Persistent Seikka game session is not connected to startup');
assert.ok(seikkaGame.includes('mountSeikkaSessionWorld')&&seikkaGame.includes('seikkaGameSession.enterWorld(worldId)'),'World selection does not use the shared session coordinator');
assert.ok(seikkaGame.includes('completeAction(actionId)')&&seikkaGame.includes('Seikkailun tehtävät'),'Visible quest actions are not connected to accepted session actions');
assert.ok(seikkaGame.includes('seikka-world-interaction01.mjs')&&seikkaGame.includes('evaluateSeikkaWorldInteraction'),'World actions are not proximity-gated by the interaction module');
assert.ok(seikkaGame.includes('findNearbySeikkaInteractable')&&seikkaGame.includes('seikkaInteractableWorld'),'World objects are not positioned and proximity-checked');
assert.ok(seikkaGame.includes('describeSeikkaWorldObjectVisual')&&seikkaGame.includes('draw(shape,mul(vp,model),model,part.color)'),'Distinct multi-part 3D world-object rendering is missing');
assert.ok(seikkaGame.includes('seikka-action-button')&&seikkaGame.includes('getSeikkaInteractionPrompt')&&seikkaGame.includes('performSeikkaWorldAction')&&seikkaGame.includes('findNearbySeikkaInteractable'),'Contextual mobile action button is not connected to the proximity gate');
assert.ok(!seikkaGame.includes("for(const scene of ['heaven','hell'])"),'Legacy eager Sky/Hell field construction remains');

for(const rel of staticAssets){const from=rel,to=path.join(out,rel);assert.ok(fs.existsSync(from),'Missing static character asset: '+from);fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync(from,to);assert.ok(fs.statSync(to).size>1000,'Static character asset is empty: '+rel);}

// Public-facing name and URL are Astral Chase; legacy folder names remain internal only.
const publicHtmlPath=path.join(out,'astral-chase/index.html');
let publicHtml=fs.readFileSync(publicHtmlPath,'utf8').replace('<title>Astral · Pupupeli</title>','<title>Astral · Astral Chase</title>').replace('aria-label="Pupupeli"','aria-label="Astral Chase"').replace('Kolmiulotteinen pupupelin maailma','Astral Chasen 3D-maailma').replace('aria-label="Pupun pelimaailma"','aria-label="Astral Chasen pelimaailma"').replace('aria-label="Säädä pupun nopeutta"','aria-label="Säädä hahmon nopeutta"').replace('Pupun moduulin lataus epäonnistui','Astral Chasen moduulin lataus epäonnistui');
fs.writeFileSync(publicHtmlPath,publicHtml);
const publicGamePath=path.join(out,'astral-chase/game.js');
let publicGame=fs.readFileSync(publicGamePath,'utf8');
const replaceOnce=(input,before,after,label)=>{const index=input.indexOf(before);assert.ok(index>=0,'Missing '+label+' patch anchor');assert.equal(input.indexOf(before,index+before.length),-1,'Duplicate '+label+' patch anchor');return input.slice(0,index)+after+input.slice(index+before.length);};
const oldCameraDown="canvas.addEventListener('pointerdown',e=>{if(st.controlMode==='swipe')stopCompanionMovement();pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture(e.pointerId);if(st.controlMode==='swipe'){gesture={x:e.clientX,y:e.clientY,swipe:true};return;}if(pointers.size===1)gesture={x:e.clientX,y:e.clientY,yaw:st.cameraYaw,pitch:st.cameraPitch,target:{...st.cameraTarget}};else if(pointers.size===2){const a=[...pointers.values()];gesture={distance:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),mid:{x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2},zoom:st.cameraDistance,target:{...st.cameraTarget}};}});";
const newCameraDown="canvas.addEventListener('pointerdown',e=>{pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture(e.pointerId);if(st.cameraMode==='free'){if(pointers.size===1)gesture={x:e.clientX,y:e.clientY,yaw:st.cameraYaw,pitch:st.cameraPitch,target:{...st.cameraTarget}};else if(pointers.size===2){const a=[...pointers.values()];gesture={distance:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),mid:{x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2},zoom:st.cameraDistance,target:{...st.cameraTarget}};}return;}if(st.controlMode==='swipe'){gesture={x:e.clientX,y:e.clientY,swipe:true};return;}if(pointers.size===1)gesture={x:e.clientX,y:e.clientY,yaw:st.cameraYaw,pitch:st.cameraPitch,target:{...st.cameraTarget}};else if(pointers.size===2){const a=[...pointers.values()];gesture={distance:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),mid:{x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2},zoom:st.cameraDistance,target:{...st.cameraTarget}};}});";
const oldCameraMove="canvas.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(gesture?.swipe){const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;if(Math.hypot(dx,dy)>18){const v=normalizeInput(dx,-dy);st.autoDirection={x:v.x,z:v.z};}return;}if(st.cameraMode!=='free'||!gesture)return;if(pointers.size===1){st.cameraYaw=gesture.yaw-(e.clientX-gesture.x)*.006;st.cameraPitch=Math.max(.12,Math.min(1.48,gesture.pitch-(e.clientY-gesture.y)*.004));}else if(pointers.size===2){const a=[...pointers.values()],dist=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),mid={x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2};st.cameraDistance=Math.max(7,Math.min(70,gesture.zoom*gesture.distance/Math.max(1,dist)));st.cameraTarget={x:gesture.target.x-(mid.x-gesture.mid.x)*.018,z:gesture.target.z+(mid.y-gesture.mid.y)*.018};}});";
const newCameraMove="canvas.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(st.cameraMode==='free'&&gesture&&!gesture.swipe){if(pointers.size===1){st.cameraYaw=gesture.yaw-(e.clientX-gesture.x)*.006;st.cameraPitch=Math.max(.12,Math.min(1.48,gesture.pitch-(e.clientY-gesture.y)*.004));}else if(pointers.size===2){const a=[...pointers.values()],dist=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),mid={x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2};st.cameraDistance=Math.max(7,cameraMinDistance(selectedCharacter,st.rabbitScale),Math.min(70,gesture.zoom*gesture.distance/Math.max(1,dist)));st.cameraTarget={x:gesture.target.x-(mid.x-gesture.mid.x)*.018,z:gesture.target.z+(mid.y-gesture.mid.y)*.018};}return;}if(gesture?.swipe){const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;if(Math.hypot(dx,dy)>18){const v=normalizeInput(dx,-dy);st.autoDirection={x:v.x,z:v.z};}return;}});";
const oldRabbitFallback="    }else{\n     body=window.AstralPupuBody03.build();textureMaterials=window.AstralPupuTexture07.materials();\n     sourceChecksum='runtime:PUPU-01-07';sharedPupuSource='PUPU-01–07-lähdemalli';\n    }";
const newRabbitFallback="    }else if(characterDefaults.rabbit?.length>=30){\n     body=sharedPupuRuntime.buildPupuBodyFromLibraryParts(characterDefaults.rabbit);\n     textureMaterials=sharedPupuRuntime.buildPupuTextureMaterialsFromLibraryParts(window.AstralPupuTexture07.materials(),characterDefaults.rabbit);\n     sourceChecksum='runtime:astral-rabbit-character-default';sharedPupuSource='Astralin natiivi pupuhahmo';\n    }else{\n     body=window.AstralPupuBody03.build();textureMaterials=window.AstralPupuTexture07.materials();\n     sourceChecksum='runtime:PUPU-01-07';sharedPupuSource='PUPU-01–07-varalähdemalli';\n    }";
const oldRabbitSelect="  const result=loadSharedCharacter(character);\n  next=result?.ok?result.parts:actorParts[character]||[];\n  if(character==='fox'&&!isUsableFoxParts(next))next=actorParts.fox;\n  if(character==='snake'&&!isUsableSnakeParts(next))next=characterDefaults.snake?.length>=14?characterDefaults.snake:actorParts.snake;";
const newRabbitSelect="  const result=loadSharedCharacter(character);\n  next=result?.ok?result.parts:(character==='rabbit'&&characterDefaults.rabbit?.length>=30?characterDefaults.rabbit:actorParts[character]||[]);\n  if(character==='fox'&&!isUsableFoxParts(next))next=actorParts.fox;\n  if(character==='snake'&&!isUsableSnakeParts(next))next=characterDefaults.snake?.length>=14?characterDefaults.snake:actorParts.snake;";
publicGame=replaceOnce(publicGame,oldCameraDown,newCameraDown,'free-camera pointerdown');
publicGame=replaceOnce(publicGame,oldCameraMove,newCameraMove,'free-camera pointermove');
publicGame=replaceOnce(publicGame,oldRabbitFallback,newRabbitFallback,'native rabbit mesh source');
publicGame=replaceOnce(publicGame,oldRabbitSelect,newRabbitSelect,'native rabbit selection fallback');
const oldRabbitSelectedDraw="else if(selectedCharacter==='rabbit'&&sharedPupuMeshes.length){for(const q of sharedPupuMeshes){const model=root;draw(q,mul(vp,model),model,q.color||[.8,.8,.8,1],{},cutaway);}}";
const newRabbitSelectedDraw="";
publicGame=replaceOnce(publicGame,oldRabbitSelectedDraw,newRabbitSelectedDraw,'selected rabbit native geometry renderer');
assert.ok(!publicGame.includes("selectedCharacter==='rabbit'&&sharedPupuMeshes.length"),'Selected rabbit must use the same authored ellipsoid geometry as the correct non-selected preview');
assert.ok(publicGame.includes("const playerScale=selectedCharacter==='rabbit'?st.rabbitScale:1"),'Selected rabbit scale control must remain active');

const oldSavedMesh="if(saved.ok){packet=saved.packet;sharedPupuSource='Liitutaulun tallennettu mesh-paketti';}";
const newSavedMesh="if(saved.ok&&saved.packet?.source?.checksum!=='runtime:PUPU-01-07'){packet=saved.packet;sharedPupuSource='Liitutaulun tallennettu mesh-paketti';}";
const oldRefreshMesh="const saved=sharedPupuRuntime.readPupuRuntimePacket(globalThis.localStorage,sharedPupuContract.validateSharedCharacterPacket);\n  if(!saved.ok)return false;";
const newRefreshMesh="const saved=sharedPupuRuntime.readPupuRuntimePacket(globalThis.localStorage,sharedPupuContract.validateSharedCharacterPacket);\n  if(!saved.ok||saved.packet?.source?.checksum==='runtime:PUPU-01-07')return false;";
publicGame=replaceOnce(publicGame,oldSavedMesh,newSavedMesh,'stale generated rabbit mesh cache');
publicGame=replaceOnce(publicGame,oldRefreshMesh,newRefreshMesh,'stale generated rabbit mesh refresh');
fs.writeFileSync(publicGamePath,publicGame);
assert.ok(!publicHtml.includes('Pupupeli'),'Legacy Pupupeli name leaked into public game HTML');
assert.ok(!publicHtml.includes('Pupun pelimaailma'),'Legacy Pupun pelimaailma label leaked into public game HTML');
assert.ok(!publicHtml.includes('pupun'),'Legacy pupun label leaked into public game HTML');
assert.ok(publicHtml.includes('Astral Chase'),'Public game title is not Astral Chase');

for(const rel of [...modules,'pupupeli/game.js',...shared]){const target=rel==='pupupeli/game.js'?path.join(out,'astral-chase/game.js'):path.join(out,rel);assert.ok(fs.statSync(target).size>100,'Empty runtime asset: '+rel);execFileSync(process.execPath,['--check',target],{stdio:'pipe'});}
const animationTests=['pupu-animation01.test.cjs','pupu-game09.test.cjs','games/astral-chase/shared-character-animation-bridge.test.mjs','games/astral-chase/pupu-shared-animation-adapter.test.mjs','games/astral-chase/pupupeli-reactor-coordinate-map.test.mjs','games/astral-chase/snake-shared-animation-adapter.test.mjs','pupu-game09.test.cjs','games/astral-chase/dragon-renderer-bridge.test.mjs','games/astral-chase/dragon-animation-runtime.test.mjs','games/astral-chase/pupupeli-dragon-default.test.mjs','games/astral-chase/fox-shared-character-adapter.test.mjs','experiments/ASTRAL-CHASE-INTEGRATION01/runtime-fixes.test.mjs','games/astral-chase/pupu-hybrid-companion01.test.mjs','games/astral-chase/seikka-actor-profiles01.test.mjs','games/astral-chase/seikka-character-movement01.test.mjs','games/astral-chase/seikka-photo-field-editor01.test.mjs','games/astral-chase/seikka-volcano01.test.mjs'];
execFileSync(process.execPath,['--test',...animationTests],{stdio:'inherit'});
const reactorOverlayRoot='reactor-source/overlays/astral-shared-renderer/';
const reactorManifest=JSON.parse(fs.readFileSync(path.join(reactorOverlayRoot,'manifest.json'),'utf8'));
const reactorParts=reactorManifest.chunks.map(chunk=>{
 const data=fs.readFileSync(path.join(reactorOverlayRoot,chunk.file));
 const rawHash=crypto.createHash('sha1').update(data).digest('hex');
 assert.equal(rawHash,chunk.sha,'Reactor source chunk SHA mismatch: '+chunk.file);
 assert.equal(data.length,chunk.size,'Reactor source chunk size mismatch: '+chunk.file);
 return data;
});
const reactorSource=Buffer.concat(reactorParts);
assert.equal(reactorSource.length,reactorManifest.reactorBytes,'Reactor source byte count mismatch');
assert.equal(crypto.createHash('sha1').update(reactorSource).digest('hex'),reactorManifest.reactorSha,'Reactor source SHA mismatch');
let reactorHtml=reactorSource.toString('utf8');
// Astral Chase renders on its own visible canvas and does not embed Reaktor.
// Normalize a literal escaped newline that otherwise appears as text before this style node.

const escapedStyle=String.raw`\n<style id="astral-learning-style"`;
const actualStyle='\n<style id="astral-learning-style"';
const escapedStyleCount=reactorHtml.split(escapedStyle).length-1;
assert.ok(escapedStyleCount===0||escapedStyleCount===1,'Unexpected escaped newline count before the Reaktor learning style: '+escapedStyleCount);
if(escapedStyleCount===1)reactorHtml=reactorHtml.replace(escapedStyle,actualStyle);
assert.ok(!reactorHtml.includes(escapedStyle),'Escaped newline text leaked into Reaktor HTML');
assert.ok(reactorHtml.includes(actualStyle),'Reaktor learning style is missing');
const reactorScript=reactorHtml.match(/<script id="reactor-webgl-3d-v0131">([\s\S]*?)<\/script>/);
assert.ok(reactorScript,'Original reactor renderer script missing');
const reactorCheck='dist/qa-reactor-renderer-check.js';
fs.writeFileSync(reactorCheck,reactorScript[1]);
execFileSync(process.execPath,['--check',reactorCheck],{stdio:'pipe'});
fs.unlinkSync(reactorCheck);
for(const marker of ['AstralSharedAnimationSceneV1','drawSharedAnimationFrames();f2wDraw();','setPose:pose=>'])assert.ok(reactorHtml.includes(marker),'Reaktor shared renderer marker missing: '+marker);
assert.ok(!reactorHtml.includes(escapedStyle),'Published Reaktor HTML contains escaped newline markup');
// Publish the exact integrity-checked Reaktor source with the escaped text node normalized.
// Astral Chase itself owns its WebGL context and does not embed this page.
const reactorOutput=path.join(out,'reaktori/index.html');
assert.ok(fs.existsSync(reactorOutput),'Built reactor page missing before shared-renderer overlay');
fs.writeFileSync(reactorOutput,reactorHtml);
const publishedReactorHtml=fs.readFileSync(reactorOutput,'utf8');
for(const marker of ['AstralSharedAnimationSceneV1','drawSharedAnimationFrames();f2wDraw();','setPose:pose=>',"get('astralEmbedded')==='PUPUPELI'"])assert.ok(publishedReactorHtml.includes(marker),'Published reactor integration marker missing: '+marker);

// The direct-edit handoff requires all editable character adapters.
const boardHtml=fs.readFileSync(path.join(out,'liitutaulu/index.html'),'utf8');
for(const rel of ['d16zr-rabbit-character.js','d16zs-fox-character.js','d17sa-snake-character.js','d17tb-character-textures.js','d17tc-character-handoff.js','dragon-joints.js','dragon-character-export.js'])assert.ok(boardHtml.includes('./'+rel),'Liitutaulu HTML does not load '+rel);
const board3dPath=path.join(out,'liitutaulu/02cz-3d.js');
let board3d=fs.readFileSync(board3dPath,'utf8');
const actorGeometryFn="  function actorGeometry(id){\n    const entity=resolve(id);if(!entity)return [];\n    return entity.indices.slice(0,100).map(index=>{\n      const source=strokes[index];\n      return {...source,\n        points:Array.isArray(source.points)?source.points.map(point=>point.slice()):[],\n        edges:Array.isArray(source.edges)?source.edges.map(edge=>edge.slice()):[],\n        skin:source.skin&&typeof source.skin==='object'?{...source.skin,faces:Array.isArray(source.skin.faces)?source.skin.faces.map(face=>face.slice()):source.skin.faces}:source.skin\n      };\n    });\n  }\n";
const selectAnchor='  function selectActor(id){';
assert.equal(board3d.split(selectAnchor).length,2,'Liitutaulu actor geometry insertion point must occur exactly once');
assert.ok(!board3d.includes('function actorGeometry(id){'),'Unexpected duplicate actorGeometry implementation');
board3d=board3d.replace(selectAnchor,actorGeometryFn+selectAnchor);
const apiAnchor='actorParts,rigParts,rigPivotCandidates,rigPivotPoint,actorCenter';
assert.equal(board3d.split(apiAnchor).length,2,'Liitutaulu animation bridge API insertion point must occur exactly once');
board3d=board3d.replace(apiAnchor,'actorParts,actorGeometry,rigParts,rigPivotCandidates,rigPivotPoint,actorCenter');
const characterInsertAnchor="    const items=window.AstralCity.geometry(parts,label);";
const characterInsertMetadata="\n    for(let i=0;i<Math.min(parts.length,items.length);i++){\n      const source=parts[i],target=items[i];if(!source||!target)continue;\n      for(const key of ['sourceId','sourceCharacterId','libraryModel','jointName','parentJoint','material','editable'])\n        if(source[key]!==undefined)target[key]=source[key];\n    }";
const characterInsertAt=board3d.indexOf(characterInsertAnchor);
assert.ok(characterInsertAt>=0,'Character insertion metadata anchor is missing');
board3d=board3d.slice(0,characterInsertAt)+board3d.slice(characterInsertAt).replace(characterInsertAnchor,characterInsertAnchor+characterInsertMetadata);
const dragonInsertStart=board3d.indexOf('  function insertDragonParts(parts){');
assert.ok(dragonInsertStart>=0,'Dragon packet insertion function missing');
const dragonInsertCharacter=board3d.indexOf('  function insertCharacter(parts,label){',dragonInsertStart);
assert.ok(dragonInsertCharacter>dragonInsertStart,'Dragon packet insertion export point missing');
board3d=board3d.slice(0,dragonInsertCharacter)+'  window.AstralInsertDragonPartsD04=insertDragonParts;\n'+board3d.slice(dragonInsertCharacter);
assert.equal(board3d.split('insertParts:insertDragonParts').length,2,'Dragon insertion callback anchor must occur exactly once');
board3d=board3d.replace('insertParts:insertDragonParts','insertParts:window.AstralInsertDragonPartsD04');
assert.ok(board3d.includes('window.AstralInsertDragonPartsD04=insertDragonParts;'),'Dragon packet insertion callback is not exported');
assert.ok(board3d.includes('function actorGeometry(id){'),'Editable actor geometry API missing');
assert.ok(board3d.includes('actorParts,actorGeometry,rigParts,rigPivotCandidates,rigPivotPoint,actorCenter'),'Editable actor geometry API is not exported');
fs.writeFileSync(board3dPath,board3d);
execFileSync(process.execPath,['--check',board3dPath],{stdio:'pipe'});

for(const rel of ['dragon-joints.js','dragon-character-export.js','d17tc-character-handoff.js','d16zr-rabbit-character.js'])assert.ok(boardHtml.includes('./'+rel),'Liitutaulu HTML does not load '+rel);
const previewHtml=fs.readFileSync(path.join(source,'pupupeli/pupu-candidate-preview.html'),'utf8');
const previewModule=previewHtml.match(/<script type="module">([\s\S]*?)<\/script>/);
assert.ok(previewModule,'Pupu candidate preview module missing');
execFileSync(process.execPath,['--check','--input-type=module'],{input:previewModule[1],stdio:'pipe'});
assert.ok(previewHtml.includes('/games/astral-chase/pupu-shared-mesh-candidate.mjs'));
const gameHtml=fs.readFileSync(path.join(out,'astral-chase/index.html'),'utf8');
const gameJs=fs.readFileSync(path.join(out,'astral-chase/game.js'),'utf8');
assert.ok(gameHtml.includes('data-character="dragon"'),'Pupupeli dragon selector missing');
assert.ok(gameHtml.includes('id="astral-loading"'),'Astral Chase loading indicator missing');
assert.ok(gameJs.includes('/games/astral-chase/dragon-default-packet.gz.b64'),'Built-in native dragon default packet loader missing');
assert.ok(fs.existsSync(path.join(out,'games/astral-chase/dragon-default-packet.gz.b64')),'Built-in native dragon packet missing from preview output');
assert.ok(gameJs.includes('uploadPupuRuntimeMeshes')&&gameJs.includes('updatePupuRuntimeMeshes'),'Pupupeli live shared Pupu mesh runtime missing');
assert.ok(gameJs.includes('/games/astral-chase/shared-character-animation-bridge.mjs'),'Pupupeli shared animation bridge missing');
assert.ok(gameJs.includes('/games/astral-chase/pupu-shared-animation-adapter.mjs'),'Pupu shared animation adapter missing');
assert.ok(gameJs.includes('resolveTargetDirection')&&gameJs.includes('companion.update({player:'),'Pupu hybrid map target must drive live game movement and refresh from the live world');
assert.ok(gameJs.includes('stopCompanionMovement()'),'Pupu hybrid target must be cancellable and yield to manual controls');
assert.ok(gameJs.includes('stopCompanionMovement();st.keys.add(k)')&&gameJs.includes('stopCompanionMovement();stickPointer='),'Keyboard and joystick must override companion movement');
const companionModule=fs.readFileSync('games/astral-chase/pupu-hybrid-companion01.mjs','utf8');
for(const marker of ['pupu-hybrid-resize','dragStart','resizeStart','cyclePosition','resolveTargetDirection'])assert.ok(companionModule.includes(marker),'Pupu companion interaction missing: '+marker);
assert.ok(gameJs.includes('/games/astral-chase/pupupeli-reactor-coordinate-map.mjs'),'Pupupeli reactor coordinate map missing');
assert.ok(gameJs.includes('/games/astral-chase/snake-shared-animation-adapter.mjs')&&gameJs.includes("characterId:'astral-snake'"),'Snake shared animation runtime integration missing');
assert.ok(gameJs.includes("const reactorFrame=null;reactorRendererConnected=false;const gl=canvas.getContext('webgl',{antialias:true,alpha:false})"),'Astral Chase must start its own visible WebGL canvas');
assert.ok(!gameHtml.includes('astral-reactor-renderer')&&!gameHtml.includes('<iframe'),'Astral Chase must not embed a second WebGL page');
assert.ok(!gameJs.includes('waitForOriginalRenderer'),'Legacy hidden-renderer startup gate must be removed');
for(const rel of ['dragon-character-package.mjs','dragon-mesh-renderer.mjs','dragon-renderer-bridge.mjs','dragon-animation-runtime.mjs','pupu-shared-mesh-candidate.mjs','pupu-shared-mesh-runtime.mjs','shared-character-contract.mjs'])assert.ok(gameJs.includes('/games/astral-chase/'+rel),'Pupupeli does not load '+rel);
const home='dist/index.html',qaOnly=process.env.ASTRAL_QA_BUILD==='1';let homeCard=false,pupuCardAdded=false;
const testiPagePath='dist/observatorio/pupu-ja-pako.html',testiEnginePath='dist/observatorio/pupu-engine.mjs';
assert.ok(fs.existsSync(testiPagePath),'Original TESTI33 2D game page missing from build output');
assert.ok(fs.existsSync(testiEnginePath),'Original TESTI33 2D game engine missing from build output');
const testiPage=fs.readFileSync(testiPagePath,'utf8'),testiEngine=fs.readFileSync(testiEnginePath,'utf8');
assert.ok(testiPage.includes('from "./pupu-engine.mjs"'),'TESTI33 page must load its own 2D engine');
assert.ok(testiPage.includes('<canvas id="world"'),'TESTI33 2D canvas missing');
assert.ok(testiPage.includes('paikallinen, deterministinen AI-mock'),'TESTI33 local-only guide disclosure missing');
assert.ok(!/\bfetch\s*\(/.test(testiPage),'TESTI33 must remain local-only');
execFileSync(process.execPath,['--check','--input-type=module'],{input:testiEngine,stdio:'pipe'});
if(qaOnly){
 assert.ok(fs.existsSync(home),'QA landing page missing');
}else{
 const homeFiles=[home,'dist/aloita/index.html'];
 for(const homeFile of homeFiles){
  assert.ok(fs.existsSync(homeFile),'Shared Astral home missing: '+homeFile);
  let html=fs.readFileSync(homeFile,'utf8');
  // Strip internal QA/developer chrome from the public landing page, while retaining the AI-assisted-development safety notice.
  html=html.replace(/<aside style="padding:12px;background:#342650;color:white;text-align:center">ALFA – koko Astralin kokeellinen testiversio\.[\s\S]*?<\/aside>/,'');
  html=html.replace(/<p class="release"><strong>R7 · Verkkojulkaisu<\/strong><span>24\.11\.2026 · Vapaa 3D-kamera testattu puhelimella<\/span><\/p>\s*/,'');
  html=html.replace(/<section aria-label="Projektien kehitystilanne"[\s\S]*?<\/section>\s*/,'');
  html=html.replace(/<p><a href="\/qa-audit\.html"[\s\S]*?<\/p>/,'');
  html=html.replace('ASTRAL – ALFA','ASTRAL').replace('Kuiva maasto · ALFA','Kuiva maasto');
  assert.ok(!html.includes('ALFA – koko Astralin kokeellinen testiversio'),'Developer test banner remains on public home');
  assert.ok(!html.includes('qa02-result.json')&&!html.includes('Astral-QA01c4d.html'),'Internal QA/offline links remain on public home');
  assert.ok(!html.includes('Vapaa 3D-kamera testattu puhelimella'),'Outdated phone-test claim remains on public home');
  assert.ok(html.includes('Varoitus – tekoälyavusteinen ohjelmistokehitys'),'Public AI-assisted development warning must remain');
  const marker='<!-- ASTRAL-CHASE-INTEGRATION01 -->';
 const card='<a class="card" href="/astral-chase/"><span class="card-icon" aria-hidden="true">🐉</span><h3>Astral Chase</h3><p class="desc">Ohjaa Astralin 3D-hahmoja yhteisessä pelimaailmassa.</p><span class="cta">Avaa Astral Chase</span></a>';
 if(!html.includes(marker)){const start=html.indexOf('<nav class="choices"'),end=html.indexOf('</nav>',start);assert.ok(start>=0&&end>start,'Home choices navigation missing');html=html.slice(0,end)+marker+'\n '+card+'\n '+html.slice(end);}
 const pupuMarker='<!-- PUPU-JA-PAKO-HOME-INTEGRATION01 -->';
 const pupuCard='<a class="card" href="/observatorio/pupu-ja-pako.html"><span class="card-icon" aria-hidden="true">🐇</span><h3>Pupu ja pako</h3><p class="desc">Kerää porkkanoita, väistä vaaroja ja löydä reitti pesään.</p><span class="cta">Avaa Pupu ja pako</span></a>';
 if(!html.includes(pupuMarker)){const end=html.indexOf('</nav>',html.indexOf('<nav class="choices"'));assert.ok(end>0,'Home choices closing navigation missing');html=html.slice(0,end)+pupuMarker+'\n '+pupuCard+'\n '+html.slice(end);}
  html=html.replace('<h3>Tarot ja pupu</h3><p class="desc">Tutustu Astralin erilliseen Tarot-kokonaisuuteen.</p>','<h3>Tarot</h3><p class="desc">Tutustu Astralin Tarot-kokonaisuuteen.</p>');
  assert.ok(html.includes('href="/astral-chase/"'));assert.ok(html.includes('href="/observatorio/pupu-ja-pako.html"'));assert.ok(html.includes('Pupu ja pako'));assert.ok(html.includes('Astral Chase'));
  fs.writeFileSync(homeFile,html);assert.equal(html.split(marker).length,2);assert.equal(html.split(pupuMarker).length,2);
 }
 homeCard=true;pupuCardAdded=true;
}
assert.ok(fs.existsSync('dist/astral-chase/index.html'));
console.log('ASTRAL-CHASE-INTEGRATION01 PASS '+JSON.stringify({modules:modules.length,gameFiles:game.length,sharedCharacterFiles:shared.length,staticCharacterAssets:staticAssets.length,dragonRuntimeFiles:5,pupuCandidatePreview:true,dragonSyntaxChecks:true,homeCard,pupuCardAdded,testi33EngineSyntax:true,testi33LocalOnly:true,qaOnly,deployment:false}));

// Keep the build assertion aligned with the session coordinator's completeAction(actionId) API.
