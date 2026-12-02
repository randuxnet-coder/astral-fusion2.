// MAINT-SUB01a: read-only native subsystem extraction. Ownership is independent
// of the joint graph. Original source IDs remain in the isolated working copy.
// This is NOT a replacement/return transaction or an independent library model.
export function prepareSubassembly(parts,assemblies,selection,entry,group,name,describe){
 const fail=reason=>({ok:false,reason});
 if(typeof describe!=='function'||typeof group!=='string'||!/^n3-maint-[a-z0-9-]+$/.test(group)||typeof name!=='string'||!name.trim())return fail('input');
 const info=describe(parts,assemblies,selection);if(!info.ok)return info;
 const ids=new Set(info.partIds),members=parts.filter(p=>ids.has(p.sourceId));
 if(!members.length||members.length>1024||members.some(p=>!p.jointRig||!Array.isArray(p.points)||!p.points.length||p.points.some(q=>!Array.isArray(q)||q.length!==3||!q.every(Number.isFinite))))return fail('geometry');
 // Unsupported cross-resource dependencies fail closed in this initial native adapter.
 if(members.some(p=>p._b13cLink||p.assemblyKey||p.threeMF))return fail('external-geometry');
 const joints=new Set(members.map(p=>p.jointRig.id));
 const roots=members.filter(p=>p.jointRig.parent===null||!joints.has(p.jointRig.parent));
 const anchor=roots[0],origin=anchor?.points[anchor.jointRig.pivotIndex];
 if(!origin||roots.length===0)return fail('pivot');
 const offset=q=>q.map((v,k)=>+(v-origin[k]).toFixed(8));
 const copied=JSON.parse(JSON.stringify(members)).map(p=>{
  p.points=p.points.map(offset);
  if(p._b13c7?.anchors)p._b13c7.anchors=p._b13c7.anchors.map(a=>({...a,point:offset(a.point)}));
  p._n3=group;p.actorName=name;p.placeActorId=group;p.placeActorName=name;
  if(!joints.has(p.jointRig.parent))p.jointRig.parent=null;
  return p;
 });
 const motion={id:'group:'+group,clip:'idle',start:0,position:[0,0,0],rotation:[0,0,0],jointTracks:[]};
 const excluded={};
 for(const key of ['jointTracks','mechanismTracks','rigOverrides']){
  const rows=entry?.[key];
  if(rows!==undefined&&!Array.isArray(rows))return fail('scene');
  if(Array.isArray(rows)){motion[key]=JSON.parse(JSON.stringify(rows.filter(t=>ids.has(t.partId))));excluded[key]=rows.filter(t=>!ids.has(t.partId)).map(t=>t.partId);}
 }
 return {ok:true,parts:copied,motion,origin:origin.slice(),boundary:info.jointBoundary,sourceIds:[...ids],excluded};
}
export function ufoServiceOwnership(parts,actor){
 if(typeof actor!=='string'||!actor.startsWith('group:')||!Array.isArray(parts)||parts.length!==298||parts.some(p=>p.ufoNativeRig!==1||p._n3!==actor.slice(6)||typeof p.ufoSubsystem!=='string'))return null;
 const root=actor.slice(6),groups=[{id:root,parent:null}],seen=new Set();
 const rows=parts.map(p=>{
  const id=root+'/'+p.ufoSubsystem;
  if(!seen.has(id)){seen.add(id);groups.push({id,parent:root});}
  const leaf=id+'/'+p.ufoPart;
  groups.push({id:leaf,parent:id});
  return {...p,assemblyId:leaf};
 });
 return {parts:rows,assemblies:groups,root};
}

// MAINT-SUB01b8b: local ownership of existing parts in a native work copy.
// Source IDs, not display names or kinematic parent edges, select a leaf.
export function nativeWorkOwnership(parts,actor){
 if(typeof actor!=='string'||!/^group:n3-maint-[a-z0-9-]+$/.test(actor)||!Array.isArray(parts)||parts.length<2||parts.length>1024)return null;
 const root=actor.slice(6),assemblies=[{id:root,parent:null}],seen=new Set(),rows=[];
 for(let i=0;i<parts.length;i++){
  const p=parts[i];
  if(!p||p._n3!==root||p.ufoNativeRig!==1||typeof p.sourceId!=='string'||!p.sourceId||seen.has(p.sourceId)||!p.jointRig)return null;
  seen.add(p.sourceId);
  const id=root+'/leaf-'+i;
  assemblies.push({id,parent:root});rows.push({...p,assemblyId:id});
 }
 return {parts:rows,assemblies,root};
}
