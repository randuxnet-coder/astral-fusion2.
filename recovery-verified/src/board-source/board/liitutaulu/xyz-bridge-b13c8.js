/* Astral B13C8: lossless XYZ link between a 3D object's vertices and 2D view.
   No silent geometry replacements. 2D edits move 3D vertices in the saved
   camera tangent plane while retaining the original depth along the normal. */
(()=>{'use strict';
 const cp=x=>JSON.parse(JSON.stringify(x));
 const finite3=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
 const finite2=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
 const validSegment=s=>Array.isArray(s)&&s.length===5&&s.every(Number.isFinite)&&
  s[0]>=0&&s[0]<=480&&s[2]>=0&&s[2]<=480&&s[1]>=0&&s[1]<=210&&s[3]>=0&&s[3]<=210&&s[4]>0&&s[4]<=10;
 const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,t)=>a.map(x=>x*t);
 const dot=(a,b)=>a.reduce((acc,v,i)=>acc+v*b[i],0);
 const norm=a=>{const t=Math.hypot(...a);return t>1e-10?mul(a,1/t):null};
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const basisFromAngles=(yaw,pitch)=>{
  if(!Number.isFinite(yaw)||!Number.isFinite(pitch))return null;
  const right=[Math.cos(yaw),0,Math.sin(yaw)];
  const up=[Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),-Math.cos(yaw)*Math.sin(pitch)];
  const normal=norm(cross(right,up));
  return{right,up,normal};
 };
 function jacobian(point,project,scale,right,up){
  const h=.04,p=project(point),a=project(add(point,mul(right,h))),b=project(add(point,mul(up,h)));
  if(![p,a,b].every(q=>q&&Number.isFinite(q.x)&&Number.isFinite(q.y)))return null;
  const matrix=[
   [(a.x-p.x)*scale/h,(b.x-p.x)*scale/h],
   [(a.y-p.y)*scale/h,(b.y-p.y)*scale/h]
  ];
  const det=matrix[0][0]*matrix[1][1]-matrix[0][1]*matrix[1][0];
  if(!Number.isFinite(det)||Math.abs(det)<1e-5)return null;
  return matrix;
 }
 function create(obj,edges,lines,project,basis,scale){
  if(!obj||typeof obj._b13cUID!=='string'||!Array.isArray(obj.points)||
   obj.points.length<2||obj.points.length>3200||!obj.points.every(finite3)||
   !Array.isArray(edges)||!edges.length||edges.length>160||
   edges.length!==lines?.length||!lines.every(validSegment)||!basis||!Number.isFinite(scale)||scale<=0)return null;
  if(!edges.every(e=>Array.isArray(e)&&e.length===2&&e.every(v=>Number.isInteger(v)&&v>=0&&v<obj.points.length)))return null;
  const jacobians=obj.points.map(p=>jacobian(p,project,scale,basis.right,basis.up));
  if(jacobians.some(j=>!j))return null;
  const packet={
   version:1,sourceUid:obj._b13cUID,objectId:obj._b13cUID,
   sourceKind:String(obj.shape||'free').slice(0,48),
   sourcePlane:Number(obj.plane),sourceWidth:Number(obj.width),sourceColor:String(obj.color||'').slice(0,30),
   points:cp(obj.points),edges:cp(edges),segments:cp(lines),jacobians:cp(jacobians),
   basis:{right:cp(basis.right),up:cp(basis.up),normal:cp(basis.normal)},
   anchors:cp(obj._b13c7?.anchors||[]),
   pointLocks:cp(obj._b13c6?.unlocked||[]),
   roleLocks:cp(obj._b13c7?.unlockedRoles||[]),
   sourceLink:cp(obj._b13cLink||null),
   sourceSnapshot:JSON.stringify({points:obj.points,edges}),
   layout:'editable-3d-edges-in-2d',
   savedAt:Date.now()
  };
  return packet;
 }
 function validate(packet){
  return packet?.version===1&&packet.layout==='editable-3d-edges-in-2d'&&
   typeof packet.sourceUid==='string'&&packet.sourceUid.length<=80&&
   Array.isArray(packet.points)&&packet.points.length>1&&packet.points.length<=3200&&packet.points.every(finite3)&&
   Array.isArray(packet.edges)&&packet.edges.length>0&&packet.edges.length<=160&&packet.edges.length===packet.segments?.length&&
   packet.edges.every(e=>Array.isArray(e)&&e.length===2&&e.every(v=>Number.isInteger(v)&&v>=0&&v<packet.points.length))&&
   packet.segments.every(validSegment)&&
   packet.jacobians?.length===packet.points.length&&packet.jacobians.every(j=>Array.isArray(j)&&j.length===2&&j.every(finite2))&&
   packet.basis&&['right','up','normal'].every(n=>finite3(packet.basis[n]))&&
   typeof packet.sourceSnapshot==='string'&&packet.sourceSnapshot.length<400000;
 }
 function compareSource(packet,current){
  if(!validate(packet)||!current)return false;
  const edges=Array.isArray(current.edges)&&current.edges.length?current.edges:
   current.points?.slice(1).map((_,i)=>[i,i+1]);
  return JSON.stringify({points:current.points,edges})===packet.sourceSnapshot;
 }
 function lift(packet,edited){
  if(!validate(packet))return{ok:false,reason:'invalid-packet'};
  if(!Array.isArray(edited)||edited.length!==packet.segments.length||!edited.every(validSegment))
   return{ok:false,reason:'changed-topology'};
  const diffs=packet.points.map(()=>[]);
  for(let i=0;i<edited.length;i++){
   const edge=packet.edges[i],orig=packet.segments[i],now=edited[i];
   for(let side=0;side<2;side++){
    const v=edge[side],index=side===0?0:2;
    const dx=now[index]-orig[index],dy=now[index+1]-orig[index+1];
    const j=packet.jacobians[v],det=j[0][0]*j[1][1]-j[0][1]*j[1][0];
    if(Math.abs(det)<1e-8)return{ok:false,reason:'singular-view'};
    const a=(dx*j[1][1]-dy*j[0][1])/det,b=(dy*j[0][0]-dx*j[1][0])/det;
    const delta=add(mul(packet.basis.right,a),mul(packet.basis.up,b));
    if(!delta.every(Number.isFinite))return{ok:false,reason:'bad-delta'};
    diffs[v].push(delta);
   }
  }
  const points=packet.points.map((p,i)=>{
   const v=diffs[i];
   if(!v.length)return p.slice();
   const avg=mul(v.reduce((sum,d)=>add(sum,d),[0,0,0]),1/v.length);
   const p2=add(p,avg);
   return p2.map(x=>+x.toFixed(7));
  });
  if(!points.every(finite3))return{ok:false,reason:'invalid-result'};
  // The plane normal component must remain untouched, even if the 2D geometry moved.
  const preserved=points.every((p,i)=>Math.abs(dot(sub(p,packet.points[i]),packet.basis.normal))<.00001);
  if(!preserved)return{ok:false,reason:'depth-not-preserved'};
  return{ok:true,points,edges:cp(packet.edges),unchanged:edited.every((x,i)=>JSON.stringify(x)===JSON.stringify(packet.segments[i]))};
 }
 function from2D(segments,anchors,basis,origin=[0,0,0]){
  if(!Array.isArray(segments)||!segments.length||segments.length>160||!segments.every(validSegment))return null;
  if(!basis||!['right','up','normal'].every(k=>finite3(basis[k])))return null;
  const starts=Array.isArray(anchors)?anchors:[];
  const arr=[],progress=[];
  const length=segments.reduce((s,seg)=>s+Math.hypot(seg[2]-seg[0],seg[3]-seg[1]),0);
  let cursor=0;
  for(const seg of segments){
   const d=Math.hypot(seg[2]-seg[0],seg[3]-seg[1]);
   arr.push([seg[0],seg[1]],[seg[2],seg[3]]);
   progress.push(cursor/Math.max(length,1e-8),(cursor+d)/Math.max(length,1e-8));
   cursor+=d;
  }
  const out=[];
  for(let i=0;i<arr.length;i++){
   const [x,y]=arr[i],t=progress[i];
   const az=(starts.find(p=>p.role==='start')?.point?.[2]||0),
    mz=(starts.find(p=>p.role==='middle')?.point?.[2]??az),
    ez=(starts.find(p=>p.role==='end')?.point?.[2]??mz);
   const z=t<=.5?az+(mz-az)*t*2:mz+(ez-mz)*(t-.5)*2;
   const base=add(add(origin,mul(basis.right,(x/480-.5)*2.1)),mul(basis.up,(.5-y/210)*.92));
   out.push(add(base,mul(basis.normal,z)).map(v=>+v.toFixed(7)));
  }
  return{points:out,edges:segments.map((_,i)=>[2*i,2*i+1])};
 }
 window.AstralXYZBridgeB13C8=Object.freeze({version:1,create,lift,validate,from2D,compareSource,basisFromAngles,validSegment});
})();
