import {validateDraft} from './parameter-draft.mjs';
// B1 isolated admission only. No native dispatcher, network, storage or executor.
// The reader is supplied by the host, never by the received command package.
export function createCommandAdmission(readContext){
 const fail=reason=>Object.freeze({ok:false,reason,executionEnabled:false});
 const read=()=>{
  const c=readContext();
  if(c?.ok!==true||c.executionEnabled!==false||typeof c.project!=='string'||
     !/^[a-z0-9-]{5,44}$/.test(c.project)||!Number.isSafeInteger(c.revision)||c.revision<0)return null;
  return {project:c.project,revision:c.revision,targets:[]};
 };
 const inspect=raw=>{
  try{
   if(typeof raw!=='string'||raw.length>4096)return fail('input-size');
   const current=read();
   if(!current)return fail('context-unavailable');
   const checked=validateDraft(raw,current);
   if(!checked.ok)return fail(checked.reason);
   const packet=JSON.parse(raw);
   // Only the first targetless operation is admitted for preview planning.
   if(packet.steps.length!==1||packet.steps[0].operation!=='shape.create')return fail('unsupported-operation');
   const next=read();
   if(!next||next.project!==current.project||next.revision!==current.revision)return fail('context-changed');
   const step=packet.steps[0];
   return Object.freeze({ok:true,executionEnabled:false,project:current.project,revision:current.revision,
    step:Object.freeze({id:step.id,operation:step.operation,params:Object.freeze({kind:step.params.kind})})});
  }catch{return fail('context-unavailable');}
 };
 return Object.freeze({inspect});
}
