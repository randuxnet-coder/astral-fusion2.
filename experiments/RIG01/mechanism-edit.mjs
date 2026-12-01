// RIG01c1: transactional edit preparation for the existing D07f engine. No clock, geometry writes or persistence here.
export function prepareMechanismEdit(parts,entry,edit,time,normalize,pose){
 const fail=reason=>({ok:false,reason});
 if(!entry||!Array.isArray(parts)||!parts.length||!Number.isFinite(time)||time<0||time>120||!edit||!['put','remove'].includes(edit.op))return fail('edit-input');
 const before=normalize(entry.mechanismTracks);if(!before.ok)return before;
 const target=edit.op==='put'?edit.track:edit;
 if(!target||typeof target.partId!=='string'||!['spin','slide'].includes(target.kind)||!['x','y','z'].includes(target.axis)||!parts.some(p=>p.sourceId===target.partId&&p.jointRig))return fail('edit-target');
 const matches=t=>t.partId===target.partId&&t.kind===target.kind&&t.axis===target.axis;
 const index=before.tracks.findIndex(matches),next=before.tracks.slice();
 if(edit.op==='remove'){if(index<0)return fail('edit-missing');next.splice(index,1);}
 else if(index<0)next.push(target);else next[index]=target;
 const checked=normalize(next);if(!checked.ok)return checked;
 let preview;
 for(const t of new Set([0,120,time])){
  const copy=parts.map(p=>({...p,points:p.points.map(q=>q.slice())}));
  const r=pose(copy,{...entry,mechanismTracks:checked.tracks},t);if(!r?.ok)return fail(r?.reason||'edit-pose');
  if(t===time)preview=copy.map(p=>({partId:p.sourceId,points:p.points}));
 }
 return {ok:true,before:before.tracks,tracks:checked.tracks,changed:JSON.stringify(before.tracks)!==JSON.stringify(checked.tracks),preview};
}
