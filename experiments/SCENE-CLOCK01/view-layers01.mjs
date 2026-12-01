// VIEW-LAYERS01a: read-only geometry from current native posed XYZ.
// No storage, source changes, private renderer or additional clock.
export function rigDisplayGeometry(parts,flags,readAnchors){
 const faces=[],bones=[],joints=[],magnets=[];
 if(!flags?.bones&&!flags?.joints&&!flags?.magnets)return {faces,bones,joints,magnets};
 const groups=new Map(),finite=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
 for(const part of parts||[]){
  const rig=part?.jointRig,point=part?.points?.[rig?.pivotIndex];
  if(typeof part?._n3!=='string'||typeof rig?.id!=='string'||!finite(point))continue;
  if(!groups.has(part._n3))groups.set(part._n3,new Map());
  const group=groups.get(part._n3);
  if(group.has(rig.id)){group.set(rig.id,null);continue;}
  group.set(rig.id,{id:rig.id,parent:rig.parent,point:point.slice(),sourceId:part.sourceId});
 }
 const add=(a,b,c,color)=>faces.push({v:[a,b,c],c:color,a:1});
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 for(const group of groups.values())for(const item of group.values()){
  if(!item)continue;
  const p=item.point,parent=group.get(item.parent);
  if(flags.bones&&parent){
   const q=parent.point,d=p.map((v,i)=>v-q[i]),len=Math.hypot(...d);
   if(len>1e-8){
    const u=d.map(v=>v/len),ref=Math.abs(u[1])<.9?[0,1,0]:[1,0,0],side=cross(u,ref),norm=Math.hypot(...side),w=Math.min(.012,len*.12),v=side.map(x=>x/norm*w),z=cross(u,v),mid=p.map((x,i)=>(x+q[i])/2);
    const ring=[v,z,v.map(x=>-x),z.map(x=>-x)].map(a=>mid.map((x,i)=>x+a[i]));
    for(let i=0;i<4;i++){add(q,ring[i],ring[(i+1)%4],[.97,.80,.36]);add(p,ring[(i+1)%4],ring[i],[.97,.80,.36]);}
    bones.push({sourceId:item.sourceId,parentId:parent.sourceId,from:q.slice(),to:p.slice()});
   }
  }
  if(flags.joints){
   const w=.018,axis=(k,sgn)=>p.map((x,i)=>x+(i===k?sgn*w:0)),top=axis(1,1),bottom=axis(1,-1),ring=[axis(0,1),axis(2,1),axis(0,-1),axis(2,-1)];
   for(let i=0;i<4;i++){add(top,ring[i],ring[(i+1)%4],[.22,.95,.75]);add(bottom,ring[(i+1)%4],ring[i],[.22,.95,.75]);}
   joints.push({sourceId:item.sourceId,point:p.slice()});
  }
 }
 if(flags.magnets&&typeof readAnchors==='function')for(const part of parts||[]){
  for(const a of readAnchors(part)||[]){
   if(!['start','middle','end'].includes(a?.role)||!finite(a.point))continue;
   const p=a.point.slice(),w=.014,axis=(k,sgn)=>p.map((x,i)=>x+(i===k?sgn*w:0)),top=axis(1,1),bottom=axis(1,-1),ring=[axis(0,1),axis(2,1),axis(0,-1),axis(2,-1)],color=a.locked===false?[1,.62,.18]:[.34,.66,1];
   for(let i=0;i<4;i++){add(top,ring[i],ring[(i+1)%4],color);add(bottom,ring[(i+1)%4],ring[i],color);}
   magnets.push({sourceId:part.sourceId||part._b13cUID||null,role:a.role,point:p,locked:a.locked!==false});
  }
 }
 return {faces,bones,joints,magnets};
}
