// A1 internal read-only experiment. Not a command schema, execution adapter or runtime installation.
// No generated IDs, revisions, writes, geometry export, selection or storage calls.
const projectId=v=>typeof v==='string'&&/^[a-z0-9-]{5,44}$/.test(v);
const ownerId=v=>typeof v==='string'&&(/^(group:n3-[A-Za-z0-9_-]{1,190}|dragon:dragon-[a-f0-9-]{36})$/.test(v));
const partId=v=>typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.-]{0,203}$/.test(v)&&!['constructor','prototype','__proto__'].includes(v);
const freeze=v=>{if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v);}return v;};
const fail=reason=>freeze({ok:false,reason,revision:null,executionEnabled:false});
const sameIndices=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>x===b[i]);
function gate({scope,library,board,animation}){
 // scope must come from a trusted native workspace gate, never a tool request.
 if(scope()!=='workspace')return 'workspace-unavailable';
 if(library.busy()!==false)return 'project-busy';
 const b=board.getStatus(),a=animation.status();
 if(b?.loaded!==true||b.active!==true||b.playing!==false||b.refreshing!==false||b.saveError||a?.active!==false)return 'editor-busy';
 return null;
}
export function readNativeContext(deps){
 try{
  const blocked=gate(deps);if(blocked)return fail(blocked);
  const {library,animation}=deps;
  const project=library.working()?.id;
  if(!projectId(project))return fail('project-unavailable');
  const entities=animation.entities();
  if(!Array.isArray(entities)||entities.length>2048)return fail('inventory-unavailable');
  const owners=[],seen=new Set(),members=new Set();
  for(const entry of entities){
   if(!entry||typeof entry.id!=='string')return fail('inventory-unavailable');
   if(!ownerId(entry.id))continue; // stroke: and index: are NOT owner references.
   if(seen.has(entry.id))return fail('ambiguous-owner');
   seen.add(entry.id);
   const resolved=animation.resolve(entry.id),indices=resolved?.indices;
   if(resolved?.id!==entry.id||!Array.isArray(indices)||indices.length<1||indices.length>200||
      resolved.count!==indices.length||entry.count!==indices.length||!sameIndices(entry.indices,indices)||
      indices.some(i=>!Number.isSafeInteger(i)||i<0)||new Set(indices).size!==indices.length)return fail('owner-unavailable');
   if(indices.some(i=>members.has(i)))return fail('overlapping-owners');
   indices.forEach(i=>members.add(i));
   // Native actorParts() truncates at 100. Do not treat a partial list as complete.
   if(indices.length>100){owners.push({id:entry.id,parts:[],partsComplete:false,excludedParts:indices.length});continue;}
   const parts=animation.actorParts(entry.id);
   if(!Array.isArray(parts)||parts.length!==indices.length)return fail('part-inventory-incomplete');
   const counts=new Map();
   for(const p of parts)if(partId(p?.sourceId))counts.set(p.sourceId,(counts.get(p.sourceId)||0)+1);
   const ids=[...counts].filter(([,n])=>n===1).map(([id])=>id).sort();
   owners.push({id:entry.id,parts:ids,partsComplete:ids.length===parts.length,excludedParts:parts.length-ids.length});
  }
  if(gate(deps)||library.working()?.id!==project)return fail('context-changed');
  // No revision source has been established. ok means inspection only.
  return freeze({ok:true,project,revision:null,executionEnabled:false,owners:owners.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0)});
 }catch{return fail('native-read-unavailable');}
}
export function findNativePart(context,owner,part){
 if(context?.ok!==true||!ownerId(owner)||!partId(part))return null;
 const matches=context.owners.filter(o=>o.id===owner);
 return matches.length===1&&matches[0].parts.includes(part)?freeze({owner,part}):null;
}
