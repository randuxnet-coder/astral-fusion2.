import {parameterCatalog} from './parameter-draft.mjs';

// A2 explicitly accepts only a local, targetless example. This is not the
// revision-bound package schema and cannot dispatch a native command.
export function sessionShapeChoices(){
 return parameterCatalog().find(d=>d.id==='shape.create').parameters.kind.values;
}

export function readSessionAIExample(raw,context){
 const exact=(v,keys)=>v&&Object.getPrototypeOf(v)===Object.prototype&&
  Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
 if(context?.ok!==true||context.executionEnabled!==false||
    typeof context.project!=='string'||!context.project||
    typeof raw!=='string'||raw.length>1024)return null;
 let draft;try{draft=JSON.parse(raw);}catch{return null;}
 if(!exact(draft,['schema','project','shape'])||draft.schema!=='astral.a2.local-example.v1'||
    draft.project!==context.project||!sessionShapeChoices().includes(draft.shape))return null;
 return Object.freeze({operation:'ai.shape-example',project:context.project,shape:draft.shape});
}

export function buildSessionAIExample(project,shape='cube'){
 return JSON.stringify({schema:'astral.a2.local-example.v1',project,shape});
}
