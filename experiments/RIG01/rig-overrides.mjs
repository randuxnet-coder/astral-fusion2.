// RIG01c4b1: optional scene-local joint metadata overrides; native geometry and hierarchy IDs are never rewritten.
export function normalizeRigOverrides(raw){
 const fail=reason=>({ok:false,reason});
 if(raw===undefined)return {ok:true,overrides:[]};
 if(!Array.isArray(raw)||raw.length>1024)return fail('rig-overrides-input');
 const overrides=[],seen=new Set();
 for(const r of raw){
  if(!r||typeof r!=='object'||Array.isArray(r)||Object.keys(r).some(k=>!['partId','pivotIndex','limits','slideLimits'].includes(k))||typeof r.partId!=='string'||!r.partId||r.partId.length>210||seen.has(r.partId)||!Number.isInteger(r.pivotIndex)||r.pivotIndex<0||r.pivotIndex>=12000)return fail('rig-override');
  seen.add(r.partId);
  const c={partId:r.partId,pivotIndex:r.pivotIndex};
  for(const key of ['limits','slideLimits']){
   if(r[key]===undefined)continue;
   const source=r[key];
   if(!source||typeof source!=='object'||Array.isArray(source)||Object.keys(source).some(k=>!['x','y','z'].includes(k)))return fail('rig-override-limits');
   const ranges={};
   for(const axis of ['x','y','z']){
    if(!Object.hasOwn(source,axis))continue;
    const range=source[axis];
    if(!Array.isArray(range)||range.length!==2||!range.every(Number.isFinite)||range[0]>0||range[1]<0||(key==='limits'&&(range[0]<-180||range[1]>180)))return fail('rig-override-range');
    ranges[axis]=range.slice();
   }
   if(Object.keys(ranges).length)c[key]=ranges;
  }
  overrides.push(c);
 }
 overrides.sort((a,b)=>a.partId<b.partId?-1:a.partId>b.partId?1:0);
 return {ok:true,overrides};
}

export function applyRigOverrides(parts,raw,normalize){
 const result=normalize(raw);if(!result.ok)return result;
 if(!result.overrides.length)return {ok:true,parts};
 const map=new Map(result.overrides.map(r=>[r.partId,r])),found=new Set();
 const next=parts.map(p=>{
  const r=map.get(p.sourceId);if(!r)return p;
  if(!p.jointRig||!p.points?.[r.pivotIndex]||found.has(r.partId))return p;
  found.add(r.partId);
  const jointRig={...p.jointRig,pivotIndex:r.pivotIndex};delete jointRig.limits;delete jointRig.slideLimits;
  if(r.limits)jointRig.limits=r.limits;if(r.slideLimits)jointRig.slideLimits=r.slideLimits;
  return {...p,jointRig};
 });
 return found.size===map.size?{ok:true,parts:next}:{ok:false,reason:'rig-override-target'};
}

export function prepareSceneRigEdit(parts,entry,edit,time,normalize,apply,prepare){
 const effective=apply(parts,entry.rigOverrides,normalize);if(!effective.ok)return effective;
 const result=prepare(effective.parts,{...entry,rigOverrides:undefined},edit,time);if(!result.ok)return result;
 const before=normalize(entry.rigOverrides).overrides;
 const raw=before.filter(r=>r.partId!==result.partId);
 const base=parts.find(p=>p.sourceId===result.partId)?.jointRig;
 if(!base)return {ok:false,reason:'rig-override-target'};
 const project=r=>({partId:result.partId,pivotIndex:r.pivotIndex,...(r.limits?{limits:r.limits}:{}),...(r.slideLimits?{slideLimits:r.slideLimits}:{})});
 const a=normalize([project(result.after)]),b=normalize([project(base)]);
 if(!a.ok||!b.ok)return {ok:false,reason:'rig-override'};
 if(JSON.stringify(a.overrides)!==JSON.stringify(b.overrides))raw.push(a.overrides[0]);
 const checked=normalize(raw);if(!checked.ok)return checked;
 return {...result,overrides:checked.overrides,changed:JSON.stringify(before)!==JSON.stringify(checked.overrides)};
}
