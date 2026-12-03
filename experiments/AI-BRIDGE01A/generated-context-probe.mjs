// A1 development branch build integration, not an external API or command executor.
// Install one synchronous reader inside the native project-library closure.
import fs from 'node:fs';
import {installLineAssemblyPreview} from './line-assembly-preview.mjs';
import {installShapeCommand,shapeCommandMenu} from './native-shape-command.mjs';
import {installTransformCapture} from './transform-capture.mjs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const path='dist/liitutaulu/d16zk-project-library.js';
const source=fs.readFileSync(path,'utf8');
const anchor='working:workingProject,';
assert.equal(source.split(anchor).length,2,'native project scope hook must be unique');
const moduleSource=fs.readFileSync(new URL('./native-context.mjs',import.meta.url),'utf8');
const reader=moduleSource.replace(/^export function /gm,'function ');
assert.equal((moduleSource.match(/^export function /gm)||[]).length,2,'unexpected native module exports');
assert.ok(!/^\s*(import|export)\s/m.test(reader),'native context must remain self-contained');
const workspaceScope=`(()=>{
 const q=new URLSearchParams(location.search);
 return window.AstralMenuCorePilot===true&&q.get('menuSkin')==='1'&&!window.AstralPresetScope&&
  !['astralPreset','rabbitLoad','sharkTest','terrain02','uiTest','placeTest','serviceHandoff','seikkailu01','sceneLaunch','diceBoard'].some(k=>q.has(k));
})()`;
const hook=`working:workingProject,readAIContext:(()=>{\n${reader}\n
 const scope=()=>workingScope()&&${workspaceScope}?'workspace':'unavailable';
 return ()=>readNativeContext({scope,library:window.AstralProjectLibraryD16ZK,board:window.AstralBoard3D,animation:window.AstralAnimationBridge});
})(),`;
// The native restore is a project-lifetime boundary even if it restores
// exactly the same bytes. This marker is private, ephemeral and not persisted.
const restoreAnchor="projectStorage.restore(doc,workingScope()?working:undefined);";
assert.equal(source.split(restoreAnchor).length,2,'native working project restore hook must be unique');
const identityAnchor="function workingProject(){";
assert.equal(source.split(identityAnchor).length,2,'native working identity hook must be unique');
const projectEvidence=`...(()=>{
 const reject=reason=>Object.freeze({ok:false,reason,revision:null,executionEnabled:false});
 const read=()=>window.AstralProjectLibraryD16ZK.readAIContext();
 const geometry=()=>window.AstralChalkboardXYZ3D?.readAIGeometryEvidence?.();
 const animation=()=>window.AstralAnimator?.readAIAnimationEvidence?.();
 const revisionInput=(doc,project,lifetime)=>JSON.stringify([
  'astral.native-packet-revision.1',lifetime,project,doc.schema,doc.registryVersion,doc.state,doc.resources
 ]);
 const asHex=value=>Array.from(new Uint8Array(value),x=>x.toString(16).padStart(2,'0')).join('');
 async function probe(includeAnimation,withRevision=false,guard=null){
  const capture=()=>{
   const context=read();
   if(context?.ok!==true)return reject(context?.reason||'workspace-unavailable');
   const geom=geometry();
   if(geom?.ok!==true||geom.project!==context.project)return reject(geom?.reason||'geometry-evidence-unavailable');
   if(includeAnimation){
    const anim=animation();
    if(anim?.ok!==true||anim.project!==context.project)return reject(anim?.reason||'animation-evidence-unavailable');
   }
   return {ok:true,project:context.project,state:JSON.stringify(snapshot())};
  };
  try{
   // The salt separates native project openings; the digest is derived from
   // exact validated bytes, not a time or a synthetic revision counter.
   const lifetime=withRevision?(aiRevisionLifetime??=crypto.randomUUID()):null;
   const first=capture();
   if(!first.ok)return includeAnimation?first:reject('workspace-unavailable');
   const pathBefore=await packets.maintenancePath();
   const journalBefore=await packets.maintenanceReturnStatus();
   if(pathBefore.levels.length||journalBefore!==null)return reject('maintenance-unavailable');
   const atPacket=capture();
   if(!atPacket.ok||atPacket.project!==first.project||atPacket.state!==first.state)return reject('project-state-changed');
   // The existing native builder checks registered state and reachable assembly
   // and 3MF resources, without writing or creating a project revision.
   const validated=await make(workingProject()?.name);
   if(JSON.stringify(validated.state)!==first.state)return reject('project-state-changed');
   if(guard&&(validated.resources.assembly.length||Object.keys(validated.resources.threeMF).length))
    return reject('workspace-resources-unsupported');
   let revision=null, material=null;
   if(withRevision){
    material=revisionInput(validated,first.project,lifetime);
    revision='native-packet-1:'+asHex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(material)));
    // Confirm reachable IndexedDB parts and local archives again after the
    // async digest. Neither phase commits a project or writes storage.
    const revalidated=await make(workingProject()?.name);
    if(revisionInput(revalidated,first.project,lifetime)!==material)return reject('project-state-changed');
   }
   const pathAfter=await packets.maintenancePath();
   const journalAfter=await packets.maintenanceReturnStatus();
   if(pathAfter.levels.length||journalAfter!==null||pathAfter.revision!==pathBefore.revision)return reject('maintenance-changed');
   const last=capture();
   if(!last.ok||last.project!==first.project||last.state!==first.state)return reject('project-state-changed');
   if(withRevision){
    if(aiRevisionLifetime!==lifetime)return reject('project-state-changed');
    // Recheck synchronous archive bytes after the final maintenance awaits.
    // The native assembly library rejects overwrites under an existing key.
    const resources=projectStorage.dependencies(validated.state,{assembly:validated.resources.assembly},true);
    if(revisionInput({...validated,resources},first.project,lifetime)!==material)return reject('project-state-changed');
   }
   if(guard){
    if(first.project!==guard.project||revision!==guard.revision)return reject('stale-workspace-revision');
    // No yield between final native state check and the event-gated write.
    return Object.freeze({ok:true,result:guard.apply()});
   }
   return Object.freeze({ok:true,project:first.project,geometrySynchronized:true,
    registeredPacketValidated:true,maintenanceClear:true,...(includeAnimation?{animationSynchronized:true}:{}),
    ...(withRevision?{revisionScope:'native-project-packet'}:{}),revision,executionEnabled:false});
  }catch{return reject('project-evidence-unavailable');}
 }
 const revisionPair=(project,revision)=>typeof project==='string'&&/^[a-z0-9-]{5,44}$/.test(project)&&
     typeof revision==='string'&&/^native-packet-1:[0-9a-f]{64}$/.test(revision);
 async function verify(project,revision){
  if(!revisionPair(project,revision))return reject('invalid-workspace-revision');
  const current=await probe(true,true);
  if(!current.ok)return current;
  return current.project===project&&current.revision===revision?current:reject('stale-workspace-revision');
 }
 return {readAIProjectEvidence:()=>probe(false),readAIWorkspaceEvidence:()=>probe(true),
  readAIWorkspaceRevision:()=>probe(true,true),verifyAIWorkspaceRevision:verify,
  withAIWorkspaceRevision:(project,revision,apply)=>revisionPair(project,revision)&&typeof apply==='function'?
   probe(true,true,{project,revision,apply}):Promise.resolve(reject('invalid-workspace-revision'))};
})(),`;
const patched=source.replace(anchor,()=>hook+projectEvidence)
 .replace(identityAnchor,()=>"let aiRevisionLifetime=null;\n"+identityAnchor)
 .replace(restoreAnchor,()=>restoreAnchor+"aiRevisionLifetime=null;");
assert.ok(!patched.includes('aiA1TestScope'),'test-only hook must not be present');
new vm.Script(patched);
fs.writeFileSync(path,patched);
console.log('A1 native read-only context integrated into the editor build');

// Add the catalog to the existing native Edit menu, only in the A1 workspace.
const menuPath='dist/liitutaulu/ui01c.js';
const menuSource=fs.readFileSync(menuPath,'utf8');
const readModule=name=>fs.readFileSync(new URL(name,import.meta.url),'utf8').replace(/^export function /gm,'function ');
const parameters=readModule('./parameter-draft.mjs');
const gatewayMock=readModule('./gateway-mock.mjs').replace(/^export const /gm,'const ').replace("import {validateDraft} from './parameter-draft.mjs';",'');
const catalog=readModule('./catalog-model.mjs').replace(/^import .*\n/m,'');
const localLibrary=readModule('./local-tool-library.mjs');
const toolEditor=readModule('./native-tool-editor.mjs').replace("import {lineScaleValid} from './line-draft.mjs';",'').replace("import {sessionShapeChoices} from './session-ai-draft.mjs';",'').replace("import {renderLineAssembly} from './line-assembly.mjs';",'');
const lineDraft=readModule('./line-draft.mjs');
const sessionAI=readModule('./session-ai-draft.mjs').replace("import {parameterCatalog} from './parameter-draft.mjs';",'');
const lineAssembly=readModule('./line-assembly.mjs').replace("import {lineScaleValid} from './line-draft.mjs';",'');
const engine='dist/liitutaulu/02cz-3d.js';
const engineCode=fs.readFileSync(engine,'utf8');
const lineAnchor='window.AstralChalkboardXYZ3D=Object.freeze({';
assert.equal(engineCode.split(lineAnchor).length,2,'native line reader anchor must be unique');
const lineReader=engineCode.replace(lineAnchor,()=>`const a2ReadLine=(()=>{
 ${lineDraft}
 return (uid=null)=>{
  if(!(${workspaceScope})||!window.AstralProjectLibraryD16ZK?.readAIContext?.()?.ok)return null;
  return readLineSource(strokes,selectedObject,uid);
 };
})();
window.AstralChalkboardXYZ3D=Object.freeze({
 selectedLineDraft:()=>a2ReadLine(),
 hasLineDraftSource:uid=>typeof uid==='string'&&!!a2ReadLine(uid),`);
new vm.Script(lineReader);
fs.writeFileSync(engine,lineReader);
const menu=readModule('./native-catalog-menu.mjs').replace("import {listParameterIssue} from './parameter-draft.mjs';",'').replace("import {renderToolEditor} from './native-tool-editor.mjs';",'');
assert.ok(!/^\s*(import|export)\s/m.test(parameters+'\n'+catalog+'\n'+menu),'native catalog modules must be self-contained');
const data=JSON.parse(fs.readFileSync('docs/ai-bridge01a-catalog.draft.json','utf8'));
const slot="if(activeHeader&&!configuringHeader)list.append(button('menu-core02-config'";
assert.equal(menuSource.split(slot).length,2,'native Edit catalog slot must be unique');
const renderSlot='function render(){';
const navigateAfter="state=next.state;activeHeader=state.panel&&event.headerSlot?event.headerSlot:null;configuringHeader=!!(activeHeader&&event.configureHeader);render();refreshState();";
const toolbarSlot="list.append(button('menu-core02-defaults'";
assert.equal(menuSource.split(renderSlot).length,2,'native menu render function must be unique');
assert.equal(menuSource.split(navigateAfter).length,2,'native menu transition completion slot must be unique');
assert.equal(menuSource.split(toolbarSlot).length,2,'native toolbar catalog slot must be unique');
const helpers=`const createLocalGatewayForB3=(()=>{
 ${parameters}
 ${gatewayMock}
 return createLocalGateway;
 })();
 const a1Catalog=(()=>{
 ${parameters}
 ${catalog}
 ${lineDraft}
 ${sessionAI}
 ${localLibrary}
 ${lineAssembly}
 ${toolEditor}
 ${menu}
 const definitions=new Map();
 const library=createLocalToolLibrary({
  getItem:key=>window.localStorage.getItem(key),
  setItem:(key,value)=>window.localStorage.setItem(key,value)
 });
 const picked=new WeakSet();
 const source=${JSON.stringify(data)};
 return (back,eligibleIds=null,choose=null)=>renderNativeCatalog({list,button,el,tr,en,description,back,definitions,picked,library,eligibleIds,choose,model:createCatalog(source),readContext:()=>window.AstralProjectLibraryD16ZK.readAIContext()});
 })();
 const b3Menu=${shapeCommandMenu.toString()};
 const a1CatalogAvailable=()=>${workspaceScope}&&typeof window.AstralProjectLibraryD16ZK?.readAIContext==='function';
 `;
const integration=`if(state.panel==='edit'&&a1CatalogAvailable()&&window.AstralProjectLibraryD16ZK.readAIContext()?.ok){
 list.append(button('astral-b3-open',tr('AI-kuutiokoe','AI cube trial'),()=>b3Menu({list,el,button,tr,back:render,saveVersion:()=>execute('project.save'),createGateway:createLocalGatewayForB3})));
}
`;
const catalogToolbar=`if(new URLSearchParams(location.search).get('menuSkin')==='1'&&!$('astral-a1-catalog-open')){
 const openCatalog=()=>{
  state={panel:'edit',group:null};activeHeader=null;configuringHeader=false;
  render();
  a1Catalog(()=>{render();$('astral-a1-catalog-open')?.focus();});
 };
 const catalogButton=button('astral-a1-catalog-open',tr('Avaa työkalukatalogi','Open tool catalog'),openCatalog);
 catalogButton.dataset.catalogPlacement='full-screen';
 Object.assign(catalogButton.style,{position:'fixed',inset:'0',width:'100vw',height:'100vh',minWidth:'100vw',minHeight:'100vh',maxWidth:'none',maxHeight:'none',margin:'0',padding:'24px',boxSizing:'border-box',display:'grid',placeItems:'center',textAlign:'center',whiteSpace:'normal',fontSize:'clamp(28px,8vw,64px)',fontWeight:'700',borderRadius:'0',zIndex:'2147483000',boxShadow:'none'});
 document.body.append(catalogButton);
}
`;
const toolbar=`if(a1CatalogAvailable()&&add.options.length){
 const returnToSettings=()=>{render();$('astral-a1-toolbar-browse')?.focus();};
 list.append(button('astral-a1-toolbar-browse',tr('Selaa työkalukatalogia','Browse tool catalog'),()=>a1Catalog(returnToSettings,new Set(Array.from(add.options,o=>o.value)),id=>{
  render();
  const nativeChoice=$('menu-core02-command-add');
  if(!nativeChoice||!Array.from(nativeChoice.options).some(o=>o.value===id))return;
  nativeChoice.value=id;
  nativeChoice.dispatchEvent(new Event('change'));
  $('menu-core02-add')?.focus();
 })));
 }
`;
const integratedMenu=menuSource.replace(renderSlot,()=>helpers+renderSlot).replace(navigateAfter,()=>navigateAfter+catalogToolbar).replace(slot,()=>integration+slot).replace(toolbarSlot,()=>toolbar+toolbarSlot);
new vm.Script(integratedMenu);
fs.writeFileSync(menuPath,integratedMenu);
console.log('A1 tool catalog integrated into the existing Edit menu');

installTransformCapture();
installLineAssemblyPreview({lineDraft,lineAssembly,workspaceScope});
// B2a: evidence from the exact native geometry serializer, not a fabricated
// whole-project revision. No state is returned or written by this probe.
const evidenceSource=fs.readFileSync(engine,'utf8');
assert.equal(evidenceSource.split(lineAnchor).length,2,'native evidence anchor must be unique');
const evidenceCode=evidenceSource.replace(lineAnchor,()=>`const b2aGeometryEvidence=()=>{
 const reject=reason=>Object.freeze({ok:false,reason,revision:null,executionEnabled:false});
 try{
  const context=window.AstralProjectLibraryD16ZK?.readAIContext?.();
  if(!(${workspaceScope})||context?.ok!==true||!active||stage.dataset.view!=='3d'||saveError||
     drawing||pointers.size||k055nPending||k055mState)return reject('workspace-unavailable');
  const stored=localStorage.getItem(KEY);
  if(typeof stored!=='string'||stored.length>1700000)return reject('geometry-storage-unavailable');
  const live=JSON.stringify({version:1,planes,strokes,anchors3d:b13cExport()});
  if(live!==stored)return reject('geometry-not-synchronized');
  return Object.freeze({ok:true,project:context.project,geometrySynchronized:true,revision:null,executionEnabled:false});
 }catch{return reject('geometry-evidence-unavailable');}
};
${lineAnchor}
 readAIGeometryEvidence:b2aGeometryEvidence,`);
new vm.Script(evidenceCode);
fs.writeFileSync(engine,evidenceCode);
console.log('B2a native geometry evidence installed; full project revision and execution remain disabled');
// B2c: preserve the original animator save path, using its same serializer.
// Do not use a duplicate model or infer a whole-project revision.
const animatorPath='dist/liitutaulu/animator-d05a.js';
const animatorSource=fs.readFileSync(animatorPath,'utf8');
const originalAnimationSave="function save(){\n try{localStorage.setItem(KEY,JSON.stringify({version:1,entries,objects:sceneObjects.serialize(),routes:window.AstralRoutesD07a?.serialize?.()||[],timeline,circus,...(savedClock09?{clock09:savedClock09}:{})}));return true;}catch{return false;}\n}";
assert.equal(animatorSource.split(originalAnimationSave).length,2,'native animation save anchor must be unique');
const animatorApi='window.AstralAnimator=Object.freeze({';
assert.equal(animatorSource.split(animatorApi).length,2,'native animator API anchor must be unique');
const animationEvidence=animatorSource.replace(originalAnimationSave,()=>`function b2cSerializeScene(){
 return JSON.stringify({version:1,entries,objects:sceneObjects.serialize(),routes:window.AstralRoutesD07a?.serialize?.()||[],timeline,circus,...(savedClock09?{clock09:savedClock09}:{})});
}
function save(){
 try{localStorage.setItem(KEY,b2cSerializeScene());return true;}catch{return false;}
}
function b2cAnimationEvidence(){
 const reject=reason=>Object.freeze({ok:false,reason,revision:null,executionEnabled:false});
 try{
  const context=window.AstralProjectLibraryD16ZK?.readAIContext?.();
  if(!(${workspaceScope})||context?.ok!==true||enabled||playing||placementSession||placementPointer)
   return reject('workspace-unavailable');
  const stored=localStorage.getItem(KEY),live=b2cSerializeScene();
  if(stored===null){
   // The original serializer always includes one inactive campfire, even
   // in an untouched project. Missing storage is not evidence of emptiness.
   const empty=JSON.stringify({version:1,entries:[],objects:[
    {id:'campfire',model:'campfire',enabled:false,position:[0,-.5,0],anchor:null}
   ],routes:[],timeline:null,circus:null});
   if(live!==empty)return reject('animation-storage-unavailable');
  }else{
   if(typeof stored!=='string'||stored.length>1700000)return reject('animation-storage-unavailable');
   if(live!==stored)return reject('animation-not-synchronized');
  }
  return Object.freeze({ok:true,project:context.project,animationSynchronized:true,revision:null,executionEnabled:false});
 }catch{return reject('animation-evidence-unavailable');}
}`).replace(animatorApi,()=>animatorApi+'\n  readAIAnimationEvidence:b2cAnimationEvidence,');
new vm.Script(animationEvidence);
fs.writeFileSync(animatorPath,animationEvidence);
console.log('B2c native animation evidence installed; original save path preserved');
installShapeCommand({parameters,workspaceScope});

