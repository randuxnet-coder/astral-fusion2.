// RIG01 / MAINT-SUB01: ownership is independent of the kinematic graph.
// Read-only selection contract; does not detach, write, or create a new workspace.
export function describeSubassembly(parts, assemblies, selectedId) {
  const fail=reason=>({ok:false,reason});
  const id=v=>typeof v==='string'&&v.length>0&&v.length<=210;
  if(!Array.isArray(parts)||!Array.isArray(assemblies)||!id(selectedId))return fail('input');
  const groups=new Map(),children=new Map(),partIds=new Map(),joints=new Map();
  for(const a of assemblies){
    if(!a||!id(a.id)||groups.has(a.id)||(a.parent!==null&&!id(a.parent)))return fail('assembly');
    groups.set(a.id,a);children.set(a.id,[]);
  }
  if(!groups.has(selectedId))return fail('selection');
  const roots=[];
  for(const a of assemblies){if(a.parent===null)roots.push(a.id);else if(!groups.has(a.parent))return fail('assembly-parent');else children.get(a.parent).push(a.id);}
  const order=roots.slice();
  for(let i=0;i<order.length;i++)for(const child of children.get(order[i]))order.push(child);
  if(order.length!==groups.size)return fail('assembly-cycle');
  for(const p of parts){
    if(!p||!id(p.sourceId)||partIds.has(p.sourceId)||!groups.has(p.assemblyId))return fail('part');
    partIds.set(p.sourceId,p);
    if(p.jointRig){const r=p.jointRig;if(!id(r.id)||joints.has(r.id)||(r.parent!==null&&!id(r.parent)))return fail('joint');joints.set(r.id,p);}
  }
  for(const p of joints.values())if(p.jointRig.parent!==null&&!joints.has(p.jointRig.parent))return fail('joint-parent');
  const subtree=[selectedId];
  for(let i=0;i<subtree.length;i++)for(const child of children.get(subtree[i]))subtree.push(child);
  const scope=new Set(subtree),members=parts.filter(p=>scope.has(p.assemblyId)),memberIds=new Set(members.map(p=>p.sourceId));
  const boundary=[];
  for(const child of joints.values()){
    const parent=joints.get(child.jointRig.parent);
    if(parent&&memberIds.has(child.sourceId)!==memberIds.has(parent.sourceId))boundary.push({child:child.sourceId,parent:parent.sourceId});
  }
  return {ok:true,assemblyId:selectedId,assemblyIds:subtree,partIds:[...memberIds],jointBoundary:boundary};
}
