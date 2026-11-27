import {instanceTransform} from './transform.mjs';
export function sceneInstances(){
 const entries=new Map();
 function validate(record){
  const r=structuredClone(record);
  if(typeof r.id!=='string'||!r.id.trim()||typeof r.kind!=='string'||!r.kind.trim()||!Number.isFinite(r.start)||r.start<0)throw Error('invalid scene instance');
  instanceTransform(r.transform);
  return r;
 }
 return Object.freeze({
  add(record){const r=validate(record);if(entries.has(r.id))throw Error('duplicate instance');entries.set(r.id,r);return structuredClone(r);},
  update(id,patch){if(!entries.has(id))throw Error('unknown instance');const r=validate({...entries.get(id),...patch,id});entries.set(id,r);return structuredClone(r);},
  remove(id){return entries.delete(id);},
  list(){return [...entries.values()].map(r=>structuredClone(r));}
 });
}
