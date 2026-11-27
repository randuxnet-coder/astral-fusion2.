export function actorGroups(registry){
 const groups=new Map();
 function members(ids,except){
  if(!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length)throw Error('invalid members');
  for(const id of ids){
   if(!registry.get(id))throw Error('unknown actor');
   for(const [g,m] of groups)if(g!==except&&m.includes(id))throw Error('actor already grouped');
  }
  return ids.slice();
 }
 return Object.freeze({
  add(id,ids){if(typeof id!=='string'||!id.trim()||groups.has(id))throw Error('invalid group');groups.set(id,members(ids));},
  detach(id,actor){if(!groups.has(id))throw Error('unknown group');const next=groups.get(id).filter(a=>a!==actor);if(next.length)groups.set(id,next);else groups.delete(id);},
  dissolve(id){return groups.delete(id);},
  list(){return [...groups].map(([id,actors])=>({id,actors:actors.slice()}));},
  translate(id,delta){
   if(!groups.has(id)||!Array.isArray(delta)||delta.length!==3||!delta.every(Number.isFinite))throw Error('invalid group move');
   const next=groups.get(id).map(a=>{const r=registry.get(a);return [a,r.position.map((v,i)=>v+delta[i])];});
   if(next.some(([,p])=>!p.every(Number.isFinite)))throw Error('invalid destination');
   for(const [a,position] of next)registry.update(a,{position});
  }
 });
}
