import fs from 'node:fs';
import vm from 'node:vm';

export function shapeCommandMenu({list,el,button,tr,back,saveVersion,createGateway}){
 const library=window.AstralProjectLibraryD16ZK,board=window.AstralChalkboardXYZ3D;
 const gateway=createGateway({readContext:()=>library.readAIWorkspaceRevision()});
 let requestSequence=0,requestController=null;
 const input=el('textarea','astral-b3-packet');
 input.maxLength=4096;input.rows=4;
 input.setAttribute('aria-label',tr('Paikallinen komentoluonnos','Local command draft'));
 input.style.cssText='max-width:100%;min-width:0;font:inherit';
 const status=el('p','astral-b3-status');status.setAttribute('role','status');
 const cancel=button('astral-b3-cancel',tr('Peruuta','Cancel'),()=>{noPreview();back();});
 const save=button('astral-c-save-version',tr('Tallenna projektiversio…','Save project version…'),event=>{
  if(event?.isTrusted&&event.type==='click'&&!save.hidden)saveVersion();
 });
 save.hidden=true;
 const confirm=button('astral-b3-confirm',tr('Vahvista kuution lisäys','Confirm adding cube'),async event=>{
  const resultPromise=board.confirmAIShape(event);
  confirm.disabled=true;
  const result=await resultPromise;
  if(!confirm.isConnected)return;
  if(result==='ok'){
   input.value='';
   save.hidden=false;
  }
  status.textContent=result==='ok'?tr('Kuutio lisätty. Voit kumota lisäyksen.','Cube added. You can undo it.'):
   result==='storage'?tr('Tallennus epäonnistui. Projektia ei muutettu.','Save failed. The project did not change.'):
   tr('Luonnos ei ole enää käytettävissä. Luo uusi esikatselu.','Draft no longer available. Create a new preview.');
 });
 confirm.disabled=true;
 const noPreview=()=>{requestController?.abort();requestController=null;board.cancelAIShape();confirm.disabled=true;};
 input.oninput=noPreview;
 const example=button('astral-b3-example',tr('Luo paikallinen esimerkki','Create local example'),async()=>{
  noPreview();const previous=input.value;
  const controller=new AbortController();requestController=controller;
  const rev=await library.readAIWorkspaceRevision();
  if(controller.signal.aborted||!input.isConnected||input.value!==previous)return;
  if(!rev.ok){status.textContent=tr('Projektin tila ei ole varmennettavissa.','Project state could not be verified.');return;}
  const request={schema:'astral.ai.request.v1',requestId:'local-mock-'+String(++requestSequence).padStart(8,'0'),
   task:'create-primitive',context:{project:rev.project,revision:rev.revision},
   allowedOperations:['shape.create'],intent:{kind:'cube'},timeoutMs:1000};
  const proposed=await gateway.respond(JSON.stringify(request),{signal:controller.signal});
  if(controller.signal.aborted||!input.isConnected||input.value!==previous)return;
  if(!proposed.ok){
   if(requestController===controller)requestController=null;
   status.textContent=tr('Paikallinen ehdotus hylättiin. Tarkista työtila.','Local proposal was rejected. Check the workspace.');return;
  }
  // Re-read the native project revision immediately before showing the draft.
  // This closes the gap between the gateway's final check and UI delivery.
  const latest=await library.readAIWorkspaceRevision();
  if(requestController===controller)requestController=null;
  if(controller.signal.aborted||!input.isConnected||input.value!==previous)return;
  if(!latest.ok||latest.project!==rev.project||latest.revision!==rev.revision){
   status.textContent=tr('Työtila vaihtui. Vanhaa ehdotusta ei näytetty.','Workspace changed. The stale proposal was not shown.');return;
  }
  input.value=JSON.stringify(proposed.draft);
  status.textContent=tr('Luonnos valmis: paikallinen AI-ehdotus. Näytä ensin esikatselu.','Draft ready: local AI proposal. Show the preview first.');
 });
 const preview=button('astral-b3-preview',tr('Esikatsele kuutio','Preview cube'),async event=>{
  confirm.disabled=true;
  const result=await board.previewAIShape(event,input.value);
  if(!input.isConnected)return;
  confirm.disabled=result!=='ok';
  status.textContent=result==='ok'?tr('Kuutio näkyy 3D-esikatseluna. Projektia ei ole muutettu.','The cube is shown in 3D. The project has not changed.'):
   tr('Esikatselu estettiin. Tarkista työtila tai luo uusi luonnos.','Preview blocked. Check the workspace or create a new draft.');
 });
 list.replaceChildren(el('h3',null,tr('AI-kuutiokoe','AI cube trial')),
  el('p',null,tr('Yksi kuutio Astralin omalla 3D-työkalulla. Ei yhteyttä AI-palveluun.','One cube using the native 3D tool. No AI service connection.')),
  input,example,preview,confirm,cancel,save,status);
 example.focus();
}
export function installShapeCommand({parameters,workspaceScope}){
 const path='dist/liitutaulu/02cz-3d.js';
 let code=fs.readFileSync(path,'utf8');
 function replace(anchor,replacement){
  if(code.split(anchor).length!==2)throw Error('Missing native command anchor: '+anchor);
  code=code.replace(anchor,()=>replacement);
 }
 const api='window.AstralChalkboardXYZ3D=Object.freeze({';
 replace(api,`const b3Shape=(()=>{
  ${parameters}
  const library=()=>window.AstralProjectLibraryD16ZK;
  let pending=null,observer=null,sequence=0;
  const validUI=r=>r.dialog.open&&r.preview.isConnected&&r.input.isConnected&&r.input.value===r.raw;
  const idle=()=>active&&stage.dataset.view==='3d'&&(${workspaceScope})&&
   !drawing&&!pointers.size&&!k055nPending&&!k055mState&&!b13c5Preview&&strokes.length<2048;
  const trusted=(e,id)=>{
   const button=e?.currentTarget;
   return e instanceof MouseEvent&&e.isTrusted&&e.type==='click'&&button?.id===id&&button.closest('dialog')?.open?button:null;
  };
  const dispose=()=>{sequence++;observer?.disconnect();observer=null;pending=null;};
  const items=()=>pending&&validUI(pending)?[pending.item]:[];
  const cancel=()=>{const had=!!pending;dispose();if(had){buildGeometry();schedule();}return had;};
  async function preview(event,raw){
   const button=trusted(event,'astral-b3-preview');
   if(!button)return 'unavailable';
   cancel();
   const token=sequence,dialog=button.closest('dialog'),input=dialog.querySelector('#astral-b3-packet');
   if(!idle()||!input||input.value!==raw||typeof raw!=='string'||raw.length>4096)return 'unavailable';
   let packet;
   try{packet=JSON.parse(raw);}catch{return 'unavailable';}
   const step=packet?.steps?.[0];
   if(packet?.steps?.length!==1||step?.operation!=='shape.create'||step?.params?.kind!=='cube')return 'unavailable';
   const revision=packet.revision,project=packet.project;
   const guarded=await library().withAIWorkspaceRevision(project,revision,()=>{
    if(token!==sequence||!idle()||!button.isConnected||!dialog.open||input.value!==raw)return false;
    const valid=validateDraft(raw,{project,revision,targets:[]},{nativeRevision:true});
    if(!valid.ok)return false;
    // The native primitive registry computes the geometry for both the
    // ghost and the eventual object. Input cannot supply a position or tool.
    const shape=b13c5Compute('cube',[-.38,.22,0],[.38,.22,0]);
    if(!shape||!planes.some(p=>p.id===planeId))return false;
    pending={project,revision,raw,preview:button,dialog,input,plane:planeId,
     item:{...shape,plane:planeId,color:ink,width:penWidth},committing:false};
    observer=new MutationObserver(()=>{if(pending&&!validUI(pending))cancel();});
    observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
    buildGeometry();schedule();return true;
   });
   return guarded.ok&&guarded.result?'ok':'stale';
  }
  async function confirm(event){
   const button=trusted(event,'astral-b3-confirm'),p=pending;
   if(!button||!p||button.closest('dialog')!==p.dialog||p.committing)return 'unavailable';
   p.committing=true;
   const guarded=await library().withAIWorkspaceRevision(p.project,p.revision,()=>{
    if(pending!==p||!button.isConnected||!validUI(p)||!idle()||planeId!==p.plane||
       p.item.color!==ink||p.item.width!==penWidth)return 'stale';
    const before=snapshot(),previousUid=b13cNextUid;
    const item={...p.item,points:p.item.points.map(x=>[...x]),edges:p.item.edges.map(x=>[...x])};
    b13c7Attach(item);b13c6Ensure(item);
    const staged=strokes.concat(item);
    if(!localSave(staged)){b13cNextUid=previousUid;return 'storage';}
    rememberBefore(before);strokes=staged;selectedObject=staged.length-1;n3Id='';
    dispose();
    // Refresh follows persistence; a display failure is not a failed save.
    try{changed(false);n3Update();}catch(error){console.error('Astral shape refresh failed',error);}
    return 'ok';
   });
   if(pending===p)cancel();
   return guarded.ok?guarded.result:'stale';
  }
  return Object.freeze({items,cancel,preview,confirm});
 })();
 ${api}
 previewAIShape:b3Shape.preview,confirmAIShape:b3Shape.confirm,cancelAIShape:b3Shape.cancel,aiShapePreviewCount:()=>b3Shape.items().length,`);
 replace('isolatedStudy?[]:a3Live.items()),viewDeferredWires=[];',
  'isolatedStudy?[]:a3Live.items(),isolatedStudy?[]:b3Shape.items()),viewDeferredWires=[];');
 replace('.concat(a3Live.items())).entries()', '.concat(a3Live.items(),b3Shape.items())).entries()');
 new vm.Script(code);fs.writeFileSync(path,code);
 console.log('B3 local cube command: native preview and explicitly confirmed transaction');
}
