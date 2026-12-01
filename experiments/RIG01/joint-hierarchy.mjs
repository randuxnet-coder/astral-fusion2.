// RIG01: Explicit actor-local hierarchy for the existing D07f joint system.
// A joint pivot is an index into actual native XYZ geometry, not a second model.
// This helper computes a pose from a fresh baseline; it never mutates the input.
export function poseHierarchy(parts, channels, rotate, time=0, describe=false) {
  const fail=reason=>({ok:false,reason});
  const xyz=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
  if(!Array.isArray(parts)||!parts.length||parts.length>1024||!Array.isArray(channels)||typeof rotate!=='function'||!Number.isFinite(time))return fail('input');
  const byId=new Map(), bySource=new Map(), children=new Map();
  let total=0;
  for(const p of parts){
    const r=p?.jointRig;
    if(!r||typeof r.id!=='string'||!r.id||r.id.length>120||byId.has(r.id)||typeof p.sourceId!=='string'||!p.sourceId||bySource.has(p.sourceId)||!Array.isArray(p.points)||!p.points.length||!p.points.every(xyz)||(total+=p.points.length)>12000)return fail('part');
    if(r.parent!==null&&(typeof r.parent!=='string'||!r.parent)||!Number.isInteger(r.pivotIndex)||!p.points[r.pivotIndex])return fail('pivot');
    if(r.limits!==undefined){
      if(!r.limits||typeof r.limits!=='object'||Object.keys(r.limits).some(k=>!['x','y','z'].includes(k)))return fail('limits');
      for(const range of Object.values(r.limits))if(!Array.isArray(range)||range.length!==2||!range.every(Number.isFinite)||range[0]>0||range[1]<0||range[0]<-180||range[1]>180)return fail('limits');
    }
    if(r.slideLimits!==undefined){
      if(!r.slideLimits||typeof r.slideLimits!=='object'||Array.isArray(r.slideLimits)||Object.keys(r.slideLimits).some(k=>!['x','y','z'].includes(k)))return fail('slide-limits');
      for(const range of Object.values(r.slideLimits))if(!Array.isArray(range)||range.length!==2||!range.every(Number.isFinite)||range[0]>0||range[1]<0)return fail('slide-limits');
    }
    byId.set(r.id,p);bySource.set(p.sourceId,p);children.set(r.id,[]);
  }
  const roots=[];
  for(const [id,p] of byId){const par=p.jointRig.parent;if(par===null)roots.push(id);else if(!byId.has(par))return fail('parent');else children.get(par).push(id);}
  // Forest is allowed for independent root parts of one actor, cycles are not.
  const order=[],queue=roots.slice();
  for(let i=0;i<queue.length;i++){const id=queue[i];order.push(id);queue.push(...children.get(id));}
  if(order.length!==parts.length)return fail('cycle');
  const motions=new Map();
  for(const c of channels){
    if(!c||!bySource.has(c.partId)||!['x','y','z'].includes(c.axis))return fail('channel');
    const kind=c.kind??'rotate',space=c.space??'local';
    if(!['rotate','spin','slide'].includes(kind)||!['local','baseline'].includes(space))return fail('channel');
    const p=bySource.get(c.partId),r=p.jointRig;
    let value;
    if(kind==='rotate'){
      if(!Number.isFinite(c.deg))return fail('channel');
      const limit=r.limits?.[c.axis]??[-180,180];
      value=Math.max(limit[0],Math.min(limit[1],c.deg));
    }else if(kind==='spin'){
      // Unlimited angular travel, reduced only for numerical trigonometry.
      // A declared bounded hinge is not silently converted to a rotor.
      if(r.limits?.[c.axis]||!Number.isFinite(c.rate)||!Number.isFinite(c.phase??0)||!Number.isFinite(c.start??0)||
         (c.stop!==undefined&&(!Number.isFinite(c.stop)||c.stop<(c.start??0))))return fail('spin');
      const elapsed=Math.max(0,Math.min(time,c.stop??time)-(c.start??0));
      value=(c.phase??0)+c.rate*elapsed;
      if(!Number.isFinite(value))return fail('spin');
      value%=360;
    }else{
      const limit=r.slideLimits?.[c.axis];
      if(!limit||!Number.isFinite(c.distance))return fail('slide');
      value=Math.max(limit[0],Math.min(limit[1],c.distance));
    }
    const key=(kind==='slide'?'slide':'angular')+':'+c.axis;
    const m=motions.get(r.id)||new Map();if(m.has(key))return fail('duplicate-channel');
    m.set(key,{value,space,kind,...(kind==='spin'?{rate:c.rate}: {})});motions.set(r.id,m);
  }
  const points=new Map(),frames=new Map(),changed=new Set(),motionFrames=[];
  const axes=[[1,0,0],[0,1,0],[0,0,1]],zero=[0,0,0];
  const identity={origin:zero,basis:axes,active:false};
  const apply=(f,q)=>f.origin.map((v,k)=>v+f.basis.reduce((n,axis,i)=>n+axis[k]*q[i],0));
  for(const id of order){
    const p=byId.get(id),r=p.jointRig,inherited=r.parent===null?identity:frames.get(r.parent);
    // Compose the ancestor frame once. Cost does not grow with chain depth.
    let origin=inherited.origin.slice(),basis=inherited.basis.map(a=>a.slice()),active=inherited.active;
    const pivot=apply(inherited,p.points[r.pivotIndex]),displayAxes=[];
    for(const [i,name] of ['x','y','z'].entries()){
      const motion=motions.get(id)?.get('angular:'+name),axis=motion?.space==='baseline'?axes[i]:basis[i],limit=r.limits?.[name];
      // Describe only a declared limit or an existing channel, never infer a hinge.
      if(describe&&(motion||limit&&limit[0]!==limit[1]))displayAxes.push({
        axis:name,kind:motion?.kind||'rotate',space:motion?.space||'local',
        direction:axis.slice(),reference:(motion?.space==='baseline'?axes[(i+1)%3]:basis[(i+1)%3]).slice(),range:motion?.kind==='spin'?null:limit?limit.slice():null,
        value:motion?.value??0,...(motion?.kind==='spin'?{rate:motion.rate}:{})
      });
      if(!motion?.value)continue;
      const rad=motion.value*Math.PI/180;
      origin=rotate(origin,pivot,axis,rad);basis=basis.map(q=>rotate(q,zero,axis,rad));active=true;
    }
    // Slide after angular channels; local slides follow the resulting part axes.
    for(const [i,name] of ['x','y','z'].entries()){
      const motion=motions.get(id)?.get('slide:'+name),axis=motion?.space==='baseline'?axes[i]:basis[i],limit=r.slideLimits?.[name];
      if(describe&&(motion||limit&&limit[0]!==limit[1]))displayAxes.push({
        axis:name,kind:'slide',space:motion?.space||'local',direction:axis.slice(),
        range:limit?limit.slice():null,value:motion?.value??0
      });
      if(!motion?.value)continue;
      origin=origin.map((v,k)=>v+axis[k]*motion.value);active=true;
    }
    const frame={origin,basis,active};frames.set(id,frame);
    if(!xyz(origin)||!basis.every(xyz))return fail('pose');
    if(describe)motionFrames.push({sourceId:p.sourceId,jointId:id,parentId:r.parent,pivotIndex:r.pivotIndex,pivot:apply(frame,p.points[r.pivotIndex]),angularOrigin:pivot.slice(),basis:basis.map(a=>a.slice()),axes:displayAxes});
    if(active){const ps=p.points.map(q=>apply(frame,q));if(!ps.every(xyz))return fail('pose');points.set(id,ps);changed.add(id);}
  }
  return {ok:true,changes:parts.filter(p=>changed.has(p.jointRig.id)).map(p=>({p,points:points.get(p.jointRig.id)})),...(describe?{motionFrames}:{})};
}
