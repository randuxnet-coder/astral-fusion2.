export function actorRegistry(){
 const actors=new Map();
 function validate(a){
  const r=structuredClone(a);
  for(const k of ['id','model'])if(typeof r[k]!=='string'||!r[k].trim())throw Error('invalid actor '+k);
  if(!Array.isArray(r.position)||r.position.length!==3||!r.position.every(Number.isFinite))throw Error('invalid position');
  if(!Number.isFinite(r.scale)||r.scale<=0)throw Error('invalid scale');
  return r;
 }
 return Object.freeze({
  add(a){const r=validate({position:[0,0,0],scale:1,state:{},...a});if(actors.has(r.id))throw Error('duplicate actor');actors.set(r.id,r);return structuredClone(r);},
  update(id,patch){if(!actors.has(id))throw Error('unknown actor');const old=actors.get(id),r=validate({...old,...patch,id,model:old.model});actors.set(id,r);return structuredClone(r);},
  get(id){return structuredClone(actors.get(id));},
  list(){return [...actors.values()].map(a=>structuredClone(a));}
 });
}
