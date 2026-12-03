import fs from 'node:fs';
import vm from 'node:vm';

function replaceExactly(code,anchor,replacement){
 if(code.split(anchor).length!==2)throw Error('Unexpected assembly preview anchor: '+anchor);
 return code.replace(anchor,()=>replacement);
}

export function installLineAssemblyPreview({lineDraft,lineAssembly,workspaceScope}){
 const path='dist/liitutaulu/02cz-3d.js';
 let code=fs.readFileSync(path,'utf8');
 const api='window.AstralChalkboardXYZ3D=Object.freeze({';
 // Use the native serializer and history for the same draft document. The
 // append is staged: nothing live is published before setItem succeeds.
 code=replaceExactly(code,"function localSave(){\n  if(ui01bIsolatedTest)return;\n  b13cSync();",
  "function localSave(staged=null){\n  if(ui01bIsolatedTest)return false;\n  if(staged===null)b13cSync();");
 code=replaceExactly(code,
  "localStorage.setItem(KEY,JSON.stringify({version:1,planes,strokes,anchors3d:b13cExport()}));saveError=false}",
  "localStorage.setItem(KEY,JSON.stringify({version:1,planes,strokes:staged??strokes,anchors3d:b13cExport()}));saveError=false;return true}");
 code=replaceExactly(code,
  "catch(e){saveError=true;paintStatus(en?'Local save failed – export JSON':'Tallennus epäonnistui – vie JSON')}",
  "catch(e){if(staged===null){saveError=true;paintStatus(en?'Local save failed – export JSON':'Tallennus epäonnistui – vie JSON');}return false;}");
 code=replaceExactly(code,
  "function remember(){undoStack.push(snapshot());if(undoStack.length>30){undoStack.shift();capture.shift();}redoStack.length=0;}",
  "function remember(){rememberBefore(snapshot());}\n function rememberBefore(before){undoStack.push(before);if(undoStack.length>30){undoStack.shift();capture.shift();}redoStack.length=0;}");
 const change="function changed(){window.AstralRoomFollowD16I?.onChanged?.(strokes,window.AstralAnimationBridge?.resolve);localSave();";
 code=replaceExactly(code,change,
  "function changed(persist){window.AstralRoomFollowD16I?.onChanged?.(strokes,window.AstralAnimationBridge?.resolve);if(persist!==false)localSave();");
 code=replaceExactly(code,api,`const a3Live=(()=>{
  ${lineDraft}
  ${lineAssembly}
  let pending=null,observer=null;
  const visible=state=>active&&stage.dataset.view==='3d'&&state.origin.isConnected&&state.dialog.open&&(${workspaceScope})&&
   window.AstralProjectLibraryD16ZK?.working?.()?.id===state.project;
  const forget=()=>{observer?.disconnect();observer=null;pending=null;};
  const items=()=>{
   if(!pending)return [];
   if(!visible(pending)){forget();return [];}
   return pending.items;
  };
  const clear=()=>{
   if(!pending)return false;
   forget();
   buildGeometry();schedule();return true;
  };
  const currentPlan=step=>{
   const context=window.AstralProjectLibraryD16ZK?.readAIContext?.();
   if(context?.ok!==true||!step||step.project!==context.project||!Array.isArray(step.items)||step.items.length!==2)return null;
   const hasSource=uid=>{
    const current=a2ReadLine(uid);
    const stored=step.items.find(item=>item?.source?.uid===uid)?.source;
    return !!current&&!!stored&&JSON.stringify(current.points)===JSON.stringify(stored.points);
   };
   const result=previewLineAssembly({project:step.project,items:step.items},{project:context.project,hasSource});
   return result.ok?result:null;
  };
  const show=(event,step)=>{
   const origin=event?.currentTarget,dialog=origin?.closest?.('dialog');
   if(!(event instanceof MouseEvent)||!event.isTrusted||event.type!=='click'||
      origin?.id!=='astral-a3-preview' || !dialog?.open || !active || stage.dataset.view!=='3d')return false;
   const result=currentPlan(step);
   if(!result){clear();return false;}
   observer?.disconnect();
   pending={origin,dialog,project:step.project,plane:planeId,step,items:result.segments.map((seg,i)=>({
    points:seg.points,edges:[[0,1]],width:.017,color:i?'#ffab69':'#4df5e0'
   }))};
   observer=new MutationObserver(()=>{if(pending&&!visible(pending))clear();});
   observer.observe(dialog,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
   buildGeometry();schedule();return true;
  };
  const confirm=event=>{
   const button=event?.currentTarget;
   if(!(event instanceof MouseEvent)||!event.isTrusted||event.type!=='click'||
      button?.id!=='astral-a3-confirm')return 'unavailable';
   const shown=pending;
   if(!shown||button.closest('dialog')!==shown.dialog||!visible(shown)||
      shown.plane!==planeId||drawing||pointers.size||k055nPending||k055mState){
    clear();return 'stale';
   }
   const result=currentPlan(shown.step);
   if(!result||strokes.length+result.segments.length>2048||
      JSON.stringify(result.segments.map(item=>item.points))!==JSON.stringify(shown.items.map(item=>item.points))){
    clear();return 'stale';
   }
   const before=snapshot(),previousUid=b13cNextUid;
   const additions=result.segments.map(item=>({shape:'line',plane:planeId,color:ink,width:penWidth,
    points:item.points.map(point=>[...point]),edges:[[0,1]]}));
   for(const item of additions){b13c7Attach(item);b13c6Ensure(item);}
   const staged=strokes.concat(additions);
   if(!localSave(staged)){b13cNextUid=previousUid;clear();return 'storage';}
   rememberBefore(before);
   strokes=staged;selectedObject=staged.length-1;n3Id='';
   forget();changed(false);n3Update();return 'ok';
  };
  return Object.freeze({show,clear,items,confirm});
 })();
 ${api}
 previewLineAssembly:a3Live.show,confirmLineAssembly:a3Live.confirm,cancelLineAssemblyPreview:a3Live.clear,lineAssemblyPreviewCount:()=>a3Live.items().length,`);
 const webgl="const localItems=b2Visual.concat(drawing?[drawing]:[],b13c5Preview?[b13c5Preview]:[]),viewDeferredWires=[];";
 code=replaceExactly(code,webgl,"const localItems=b2Visual.concat(drawing?[drawing]:[],b13c5Preview?[b13c5Preview]:[],isolatedStudy?[]:a3Live.items()),viewDeferredWires=[];");
 const software=":(drawing?[drawing]:[])).entries()";
 code=replaceExactly(code,software,":(drawing?[drawing]:[]).concat(a3Live.items())).entries()");
 new vm.Script(code);
 fs.writeFileSync(path,code);
}
