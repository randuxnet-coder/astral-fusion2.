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

// VIEW-LAYERS01c1b2: read-only native XYZ marker geometry, with explicit angular zero.
export function jointMotionGeometry(frames, options={}) {
 const faces=[],markers=[];
 const finite=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
 const add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,n)=>a.map(v=>v*n),sub=(a,b)=>add(a,mul(b,-1)),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const n=Math.hypot(...a);return n>1e-10&&Number.isFinite(n)?mul(a,1/n):null;};
 const radius=Number.isFinite(options.radius)&&options.radius>0?options.radius:.08;
 const width=radius*.025,colors={x:[1,.27,.25],y:[.3,1,.42],z:[.3,.62,1]};
 const line=(a,b,c)=>{
  if(!finite(a)||!finite(b))return;
  const u=unit(sub(b,a));if(!u)return;
  const ref=Math.abs(u[1])<.9?[0,1,0]:[1,0,0],v=mul(unit(cross(u,ref)),width),w=cross(u,v);
  const ring=[v,w,mul(v,-1),mul(w,-1)];
  for(let i=0;i<4;i++){const j=(i+1)%4,p=add(a,ring[i]),q=add(a,ring[j]),r=add(b,ring[i]),s=add(b,ring[j]);faces.push({v:[p,q,r],c,a:1},{v:[q,s,r],c,a:1});}
 };
 for(const frame of frames||[]){
  if(!finite(frame?.pivot)||!finite(frame.angularOrigin)||!Array.isArray(frame.axes))continue;
  for(const a of frame.axes){
   if(!a||!Object.hasOwn(colors,a.axis)||!['rotate','spin','slide'].includes(a.kind)||!finite(a.direction)||!Number.isFinite(a.value))continue;
   const d=unit(a.direction);if(!d)continue;
   const c=colors[a.axis],origin=a.kind==='slide'?sub(frame.pivot,mul(d,a.value)):frame.angularOrigin.slice();
   const range=Array.isArray(a.range)&&a.range.length===2&&a.range.every(Number.isFinite)&&a.range[0]<=a.range[1]?a.range.slice():null;
   const axisEnd=add(origin,mul(d,radius*1.35));
   line(origin,axisEnd,c);
   const marker={sourceId:frame.sourceId,jointId:frame.jointId,axis:a.axis,kind:a.kind,space:a.space,origin,direction:d,range,value:a.value,axisEnd,limitPoints:[],currentPoint:null};
   if(a.kind==='slide'&&range){
    const points=range.map(v=>add(origin,mul(d,v)));
    line(points[0],points[1],c);marker.limitPoints=points;marker.currentPoint=add(origin,mul(d,a.value));
    const u=unit(cross(d,Math.abs(d[1])<.9?[0,1,0]:[1,0,0]));
    for(const p of points)line(add(p,mul(u,-radius*.10)),add(p,mul(u,radius*.10)),c);
   }else if(a.kind!=='slide'&&finite(a.reference)){
    const ref=unit(sub(a.reference,mul(d,dot(a.reference,d))));
    if(ref){
     const tangent=cross(d,ref),point=deg=>add(origin,add(mul(ref,radius*Math.cos(deg*Math.PI/180)),mul(tangent,radius*Math.sin(deg*Math.PI/180))));
     const bounds=a.kind==='spin'?[0,360]:range;
     if(bounds){
      const n=Math.max(1,Math.min(72,Math.ceil(Math.abs(bounds[1]-bounds[0])/5)));
      const points=Array.from({length:n+1},(_,i)=>point(bounds[0]+(bounds[1]-bounds[0])*i/n));
      for(let i=1;i<points.length;i++)line(points[i-1],points[i],c);
      if(a.kind!=='spin'){marker.limitPoints=[points[0],points.at(-1)];for(const p of marker.limitPoints)line(origin,p,c);}
     }
     marker.currentPoint=point(a.value);line(origin,marker.currentPoint,c);
    }
   }
   markers.push(marker);
  }
 }
 return {faces,markers};
}

export function verifyJointMotionGeometry(){
 const near=(a,b)=>Array.isArray(a)&&a.every((v,i)=>Math.abs(v-b[i])<1e-8);
 const f=[{sourceId:'arm',jointId:'a',pivot:[0,1.3,0],angularOrigin:[0,1,0],axes:[{axis:'x',kind:'rotate',space:'local',direction:[0,1,0],reference:[-1,0,0],range:[-90,90],value:0},{axis:'x',kind:'slide',space:'local',direction:[0,1,0],range:[-.2,.4],value:.3},{axis:'z',kind:'spin',space:'baseline',direction:[0,0,1],reference:[1,0,0],range:null,value:90}]}];
 const before=JSON.stringify(f),r=jointMotionGeometry(f,{radius:1});
 const [arc,slide,spin]=r.markers;
 if(!near(arc.limitPoints[0],[0,1,-1])||!near(arc.limitPoints[1],[0,1,1])||!near(arc.currentPoint,[-1,1,0]))throw Error('angular limits');
 if(!near(slide.limitPoints[0],[0,.8,0])||!near(slide.limitPoints[1],[0,1.4,0])||!near(slide.currentPoint,[0,1.3,0]))throw Error('slide limits');
 if(spin.range!==null||spin.limitPoints.length||!near(spin.currentPoint,[0,2,0]))throw Error('spin range');
 if(JSON.stringify(f)!==before||!r.faces.length||!r.faces.every(x=>x.v.flat().every(Number.isFinite)))throw Error('geometry mutation or nonfinite');
 if(jointMotionGeometry([]).faces.length||jointMotionGeometry([{pivot:[0,0,0]}]).markers.length)throw Error('empty geometry');
 return {markers:r.markers.length,faces:r.faces.length};
}
