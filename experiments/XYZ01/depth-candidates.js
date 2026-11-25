// XYZ01: additive pure query for the existing B13C7 magnet engine; no writes.
function depthCandidates(objects,project,target,options={}){
 const radius=options.radius??12,nearLimit=options.nearLimit??.08001,perspective=options.perspective!==false,limit=options.maxEdges??120000;
 const fail=reason=>({complete:false,reason,candidates:[],overlaps:[],edgesChecked:0});
 if(!Array.isArray(objects)||typeof project!=='function'||!Number.isFinite(target?.x)||!Number.isFinite(target?.y)||!Number.isFinite(radius)||radius<0||radius>48||!Number.isFinite(nearLimit)||nearLimit<=0||!Number.isSafeInteger(limit)||limit<1)return fail('invalid-input');
 const valid3=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
 const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 const visible=p=>p&&Number.isFinite(p.near)&&p.near>=nearLimit-1e-8&&Number.isFinite(p.x)&&Number.isFinite(p.y);
 const clamp=t=>Math.min(1,Math.max(0,t));
 const hits=new Map(),overlaps=[];let checked=0,invalid=0;
 function offer(p,q,ref,kind){
  if(!valid3(p)||!visible(q))return;
  const distance=Math.hypot(q.x-target.x,q.y-target.y);
  if(distance>radius+1e-7)return;
  const key=ref.objectIndex+':'+p.map(x=>Math.round(x*1e8)).join(',');
  const prev=hits.get(key);
  if(prev){prev.sources.push(ref);return;}
  hits.set(key,{point:p.slice(),near:q.near,distance,kind,sources:[ref]});
 }
 for(let oi=0;oi<objects.length;oi++){
  const obj=objects[oi],pts=obj?.points;
  if(!Array.isArray(pts)||!pts.length||!pts.every(valid3)){invalid++;continue;}
  const uid=typeof obj._b13cUID==='string'?obj._b13cUID:null;
  const refs=(edge,t)=>({objectIndex:oi,uid,edge:edge.slice(),t});
  if(pts.length===1){const p=pts[0];offer(p,project(p),refs([0,0],0),'vertex');continue;}
  const edges=Array.isArray(obj.edges)&&obj.edges.length?obj.edges:pts.slice(1).map((_,i)=>[i,i+1]);
  if(checked+edges.length>limit)return fail('edge-budget-exceeded');
  for(const edge of edges){
   checked++;
   if(!Array.isArray(edge)||edge.length!==2||!edge.every(i=>Number.isInteger(i)&&i>=0&&i<pts.length)){invalid++;continue;}
   const a=pts[edge[0]],b=pts[edge[1]],pa=project(a),pb=project(b);
   if(!Number.isFinite(pa?.near)||!Number.isFinite(pb?.near)){invalid++;continue;}
   if(pa.near<nearLimit&&pb.near<nearLimit)continue;
   let t0=0,t1=1;
   if(pa.near<nearLimit)t0=(nearLimit-pa.near)/(pb.near-pa.near);
   if(pb.near<nearLimit)t1=(nearLimit-pa.near)/(pb.near-pa.near);
   const aa=mix(a,b,t0),bb=mix(a,b,t1),p=project(aa),q=project(bb);
   if(!visible(p)||!visible(q)){invalid++;continue;}
   const dx=q.x-p.x,dy=q.y-p.y,den=dx*dx+dy*dy;
   if(den<1e-12){
    if(Math.hypot(p.x-target.x,p.y-target.y)<=radius+1e-7){
     offer(aa,p,refs(edge,t0),'ray-overlap');offer(bb,q,refs(edge,t1),'ray-overlap');
     if(Math.hypot(...aa.map((v,i)=>v-bb[i]))>1e-8)overlaps.push({objectIndex:oi,uid,edge:edge.slice(),from:aa,to:bb,t0,t1});
    }
    continue;
   }
   const screenT=clamp(((target.x-p.x)*dx+(target.y-p.y)*dy)/den);
   const t=perspective?(screenT/q.near)/((1-screenT)/p.near+screenT/q.near):screenT;
   const originalT=t0+(t1-t0)*t,xyz=mix(a,b,originalT);
   offer(xyz,project(xyz),refs(edge,originalT),'edge');
   // Keep exact vertices within the snap radius as separate physical candidates.
   if(t0===0)offer(a,pa,refs(edge,0),'vertex');
   if(t1===1)offer(b,pb,refs(edge,1),'vertex');
  }
 }
 return {complete:invalid===0,reason:invalid?'invalid-geometry-or-projection':null,edgesChecked:checked,invalid,
  candidates:[...hits.values()].sort((a,b)=>a.near-b.near||a.distance-b.distance||a.sources[0].objectIndex-b.sources[0].objectIndex),overlaps};
}
