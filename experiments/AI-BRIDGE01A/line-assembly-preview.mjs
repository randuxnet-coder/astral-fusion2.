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
  const show=(event,step)=>{
   const origin=event?.currentTarget,dialog=origin?.closest?.('dialog');
   if(!(event instanceof MouseEvent)||!event.isTrusted||event.type!=='click'||
      origin?.id!=='astral-a3-preview' || !dialog?.open || !active || stage.dataset.view!=='3d')return false;
   const context=window.AstralProjectLibraryD16ZK?.readAIContext?.();
   if(context?.ok!==true||!step||step.project!==context.project)return false;
   const hasSource=uid=>{
    const current=a2ReadLine(uid);
    const stored=step.items.find(item=>item?.source?.uid===uid)?.source;
    return !!current&&!!stored&&JSON.stringify(current.points)===JSON.stringify(stored.points);
   };
   const result=previewLineAssembly({project:step.project,items:step.items},{project:context.project,hasSource});
   if(!result.ok){clear();return false;}
   observer?.disconnect();
   pending={origin,dialog,project:context.project,items:result.segments.map((seg,i)=>({
    points:seg.points,edges:[[0,1]],width:.017,color:i?'#ffab69':'#4df5e0'
   }))};
   observer=new MutationObserver(()=>{if(pending&&!visible(pending))clear();});
   observer.observe(dialog,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
   buildGeometry();schedule();return true;
  };
  return Object.freeze({show,clear,items});
 })();
 ${api}
 previewLineAssembly:a3Live.show,cancelLineAssemblyPreview:a3Live.clear,lineAssemblyPreviewCount:()=>a3Live.items().length,`);
 const webgl="const localItems=b2Visual.concat(drawing?[drawing]:[],b13c5Preview?[b13c5Preview]:[]),viewDeferredWires=[];";
 code=replaceExactly(code,webgl,"const localItems=b2Visual.concat(drawing?[drawing]:[],b13c5Preview?[b13c5Preview]:[],isolatedStudy?[]:a3Live.items()),viewDeferredWires=[];");
 const software=":(drawing?[drawing]:[])).entries()";
 code=replaceExactly(code,software,":(drawing?[drawing]:[]).concat(a3Live.items())).entries()");
 new vm.Script(code);
 fs.writeFileSync(path,code);
}
