/* Astral B13C7 — shared geometric magnets, used by 2D and 3D canvases.
   Every object has a start, middle and end in XYZ; a real dot has only start.
   The middle of a free stroke is measured by arc length, not segment count. */
(()=>{'use strict';
 const roles=['start','middle','end'];
 const point=(v,z=0)=>{
  if(Array.isArray(v)){
   const r=[Number(v[0]),Number(v[1]),Number(v.length>2?v[2]:z)];
   return r.every(Number.isFinite)?r:null;
  }
  if(v&&typeof v==='object'){
   const r=[Number(v.x),Number(v.y),Number(v.z??z)];
   return r.every(Number.isFinite)?r:null;
  }
  return null;
 };
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
 const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 const copy=r=>r.map(a=>({role:a.role,point:a.point.slice(),locked:a.locked!==false}));
 const close=(a,b,tol)=>dist(a,b)<=tol;
 const anchor=(role,xyz)=>({role,point:xyz.slice(),locked:true});
 function path(points,options={}){
  const z=Number.isFinite(options.z)?options.z:0;
  const source=(Array.isArray(points)?points:[]).map(v=>point(v,z)).filter(Boolean);
  if(!source.length)return [];
  const p=[source[0]];
  for(let i=1;i<source.length;i++)if(dist(source[i],p[p.length-1])>1e-9)p.push(source[i]);
  const length=p.reduce((sum,v,i)=>sum+(i?dist(v,p[i-1]):0),0);
  const dot=options.isPoint||p.length===1||length<Math.max(1e-7,options.dotTolerance||.001);
  if(dot)return [anchor('start',p[0])];
  function along(f){
   let d=length*f;
   for(let i=1;i<p.length;i++){
    const seg=dist(p[i-1],p[i]);
    if(seg<=0)continue;
    if(d<=seg||i===p.length-1)return lerp(p[i-1],p[i],Math.max(0,Math.min(1,d/seg)));
    d-=seg;
   }
   return p[p.length-1].slice();
  }
  // Closed paths use 3 distinct positions around their perimeter, not coincident start/end.
  const closed=options.closed===true||close(p[0],p[p.length-1],options.closeTolerance??.002);
  const start=p[0].slice(),middle=along(.5),end=closed?along(.75):p[p.length-1].slice();
  return [anchor('start',start),anchor('middle',middle),anchor('end',end)];
 }
 function segmentPath(segments,z=0){
  const p=[];
  for(const seg of Array.isArray(segments)?segments:[]){
   if(!Array.isArray(seg)||seg.length<4||!seg.slice(0,4).every(Number.isFinite))continue;
   if(!p.length)p.push([seg[0],seg[1],z]);
   p.push([seg[2],seg[3],z]);
  }
  return path(p,{z,dotTolerance:.6,closeTolerance:.6});
 }
 function pair(A,B,options={}){
  const a=point(A),b=point(B);if(!a||!b)return [];
  if(options.isPoint||dist(a,b)<.001)return [anchor('start',a)];
  return [anchor('start',a),anchor('middle',lerp(a,b,.5)),anchor('end',b)];
 }
 function update2D(previous,XY){
  const old=Array.isArray(previous)?previous:[];
  return XY.map((a,i)=>{
   const before=old.find(v=>v&&v.role===a.role);
   return {role:a.role,point:[a.point[0],a.point[1],Number.isFinite(before?.point?.[2])?before.point[2]:(a.point[2]||0)],locked:before?.locked!==false};
  });
 }
 function valid(anchors){
  return Array.isArray(anchors)&&(anchors.length===1||anchors.length===3)&&
   anchors.every((a,i)=>a&&a.role===roles[i===0?0:anchors.length===1?0:i]&&
    Array.isArray(a.point)&&a.point.length===3&&a.point.every(Number.isFinite));
 }
 const api=Object.freeze({
  version:1,roles:Object.freeze(roles.slice()),point,dist,lerp,path,segments:segmentPath,pair,
  update2D,copy,valid,to2D:anchors=>anchors.map(a=>({...a,x:a.point[0],y:a.point[1]}))
 });
 Object.defineProperty(window,'AstralMagnetXYZB13C7',{configurable:false,enumerable:false,writable:false,value:api});
})();
