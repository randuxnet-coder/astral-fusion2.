// RIG01c4a: validate native jointRig metadata edits before any model write; preserve part and parent IDs.
export function prepareRigEdit(parts,entry,edit,time,validate,pose,normalize){
 const fail=reason=>({ok:false,reason});
 if(!Array.isArray(parts)||!parts.length||!entry||!edit||typeof edit.partId!=='string'||!Number.isFinite(time)||time<0||time>120)return fail('rig-edit-input');
 const target=parts.find(p=>p.sourceId===edit.partId);
 if(!target?.jointRig||!edit.changes||typeof edit.changes!=='object'||Array.isArray(edit.changes))return fail('rig-edit-target');
 const keys=Object.keys(edit.changes);
 if(!keys.length||keys.some(k=>!['pivotIndex','limits','slideLimits'].includes(k)))return fail('rig-edit-fields');
 // Never let an edit repair or mask an invalid source graph.
 const original=validate(parts);if(!original.ok)return original;
 const mechanisms=normalize(entry.mechanismTracks);if(!mechanisms.ok)return mechanisms;
 const before=JSON.parse(JSON.stringify(target.jointRig)),after=JSON.parse(JSON.stringify(before));
 for(const key of keys){
  const value=edit.changes[key];
  if(key==='pivotIndex'){
   if(!Number.isInteger(value)||!target.points[value])return fail('pivot');
   after.pivotIndex=value;continue;
  }
  if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(a=>!['x','y','z'].includes(a)))return fail('rig-edit-limits');
  const limits={...(after[key]||{})};
  for(const [axis,range] of Object.entries(value)){
   if(range===null){delete limits[axis];continue;}
   if(!Array.isArray(range)||range.length!==2||!range.every(Number.isFinite)||range[0]>0||range[1]<0||(key==='limits'&&(range[0]<-180||range[1]>180)))return fail('rig-edit-range');
   limits[axis]=range.slice();
  }
  if(Object.keys(limits).length)after[key]=limits;else delete after[key];
 }
 const candidate=parts.map(p=>({...p,jointRig:p===target?after:p.jointRig}));
 const checked=validate(candidate);if(!checked.ok)return checked;
 let preview;
 for(const t of new Set([0,120,time])){
  const copy=candidate.map(p=>({...p,points:p.points.map(q=>q.slice())}));
  const r=pose(copy,entry,t);if(!r?.ok)return fail(r?.reason||'rig-edit-pose');
  if(t===time)preview=copy.map(p=>({partId:p.sourceId,points:p.points}));
 }
 return {ok:true,partId:target.sourceId,before,after,changed:JSON.stringify(before)!==JSON.stringify(after),preview};
}
