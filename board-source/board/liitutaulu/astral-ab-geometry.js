/* Astral C1/B7 inspired geometry magnet; geometry-only, no physics or storage. */
(function(root){
'use strict';
const good=p=>Array.isArray(p)&&p.length===3&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<1e6);
const sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,t)=>a.map(v=>v*t);
const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),len=v=>Math.hypot(...v),dist=(a,b)=>len(sub(a,b));
const clamp=x=>Math.max(0,Math.min(1,x)),interp=(a,b,t)=>add(a,mul(sub(b,a),t));
const ranks={junction:0,end:1,vertex:2,crossing:3,mid:4,center:5,edge:6,free:7};
function edges(st){
 const pts=st&&st.points;if(!Array.isArray(pts)||pts.length<2||pts.length>3200||!pts.every(good))return [];
 const raw=Array.isArray(st.edges)&&st.edges.length?st.edges:pts.slice(1).map((_,i)=>[i,i+1]);
 return raw.slice(0,12000).filter(v=>Array.isArray(v)&&v.length===2&&v.every(n=>Number.isSafeInteger(n)&&n>=0&&n<pts.length)&&v[0]!==v[1]);
}
function pair(a,b,c,d){
 const u=sub(b,a),v=sub(d,c),w=sub(a,c),A=dot(u,u),B=dot(u,v),C=dot(v,v),D=dot(u,w),E=dot(v,w);
 let s=0,t=0;if(A<1e-14&&C<1e-14)return {distance:len(w),s,t,a,b:c};
 if(A<1e-14)t=clamp(E/C);
 else if(C<1e-14)s=clamp(-D/A);
 else {const det=A*C-B*B;s=clamp(det>1e-14?(B*E-C*D)/det:0);t=clamp((B*s+E)/C);s=clamp((B*t-D)/A);t=clamp((B*s+E)/C);}
 const p=interp(a,b,s),q=interp(c,d,t);return {distance:dist(p,q),s,t,a:p,b:q};
}
function pick(strokes,screen,toScreen,fallback,radius=26){
 if(!Array.isArray(strokes)||!Number.isFinite(screen?.x)||!Number.isFinite(screen?.y)||typeof toScreen!=='function'||typeof fallback!=='function')throw Error('Invalid 3D magnet pick');
 radius=Math.max(8,Math.min(35,radius));const hits=[],byKey=new Map(),near=[],r2=radius*radius;
 function projected(q){const p=toScreen(q);return p&&Number.isFinite(p.x)&&Number.isFinite(p.y)?p:null;}
 function addHit(kind,point,ref){
  if(!good(point))return;const p=projected(point);if(!p)return;
  const dx=p.x-screen.x,dy=p.y-screen.y,d2=dx*dx+dy*dy;if(d2>r2)return;
  const key=point.map(v=>Math.round(v*10000)).join(':');
  let h=byKey.get(key);
  if(!h){h={kind,point:point.slice(),refs:[],distance:Math.sqrt(d2),depth:p.depth};byKey.set(key,h);hits.push(h);}
  else if(ranks[kind]<ranks[h.kind])h.kind=kind;
  if(ref&&!h.refs.some(r=>r.si===ref.si&&r.vertex===ref.vertex&&JSON.stringify(r.edge)===JSON.stringify(ref.edge)))h.refs.push(ref);
 }
 let scanned=0;
 for(let si=strokes.length-1;si>=0;si--){
  const st=strokes[si],es=edges(st),pts=st?.points;
  if(!es.length)continue;const degree=new Uint16Array(pts.length);
  for(const [i,j] of es){degree[i]++;degree[j]++;}
  for(let i=0;i<pts.length;i++)if(degree[i])addHit(degree[i]>=3?'junction':degree[i]===1?'end':'vertex',pts[i],{si,vertex:i});
  if(st.shape&&!['free','magnet','line'].includes(st.shape)&&pts.length>=3){
   const centre=[0,1,2].map(k=>pts.reduce((sum,p)=>sum+p[k],0)/pts.length);
   addHit('center',centre,{si,center:true});
  }
  for(const [i,j] of es){
   if(++scanned>11000)break;
   const a=pts[i],b=pts[j],p=projected(a),q=projected(b);if(!p||!q)continue;
   const dx=q.x-p.x,dy=q.y-p.y,l2=dx*dx+dy*dy;if(l2<1e-9)continue;
   const u=clamp(((screen.x-p.x)*dx+(screen.y-p.y)*dy)/l2);
   const sx=p.x+u*dx,sy=p.y+u*dy;
   if((sx-screen.x)**2+(sy-screen.y)**2>r2)continue;
   const da=3.6-(p.depth||0),db=3.6-(q.depth||0),den=db*(1-u)+da*u;
   const t=den>1e-9?clamp(u*da/den):u;
   const world=interp(a,b,t);
   if(t>.04&&t<.96)addHit(Math.abs(t-.5)<.05?'mid':'edge',world,{si,edge:[i,j],t});
   near.push({si,i,j,a,b,sd:(sx-screen.x)**2+(sy-screen.y)**2});
  }
  if(scanned>11000)break;
 }
 // C1: true 3D segment intersections only, never a screen-only crossing.
 near.sort((a,b)=>a.sd-b.sd);near.length=Math.min(120,near.length);let checked=0;
 for(let i=0;i<near.length;i++)for(let j=i+1;j<near.length;j++){
  if(++checked>9000)break;
  const x=near[i],y=near[j];
  if(x.si===y.si&&(x.i===y.i||x.i===y.j||x.j===y.i||x.j===y.j))continue;
  const hit=pair(x.a,x.b,y.a,y.b);
  if(hit.distance<=.018&&hit.s>1e-5&&hit.s<1-1e-5&&hit.t>1e-5&&hit.t<1-1e-5){
   const p=mul(add(hit.a,hit.b),.5);
   addHit('crossing',p,{si:x.si,edge:[x.i,x.j],t:hit.s});
   addHit('crossing',p,{si:y.si,edge:[y.i,y.j],t:hit.t});
  }
  }
 hits.sort((a,b)=>Math.floor(a.distance/4)-Math.floor(b.distance/4)||ranks[a.kind]-ranks[b.kind]||a.distance-b.distance||((b.depth||0)-(a.depth||0)));
 if(!hits.length){const p=fallback(screen);if(good(p))hits.push({kind:'free',point:p.slice(),refs:[],distance:0,depth:0});}
 return hits.slice(0,16);
}
function route(strokes,A,B){
 if(!good(A?.point)||!good(B?.point))throw Error('Invalid A–B points');
 const direct={points:[A.point.slice(),B.point.slice()],mode:'direct',shape:null};
 const ab=dist(A.point,B.point);if(ab<1e-5)return null;
 // For a sphere, follow the nearest spherical surface along a great-circle arc.
 for(const ai of (A.refs||[]))for(const bi of (B.refs||[])){
  if(ai.si!==bi.si||!Number.isSafeInteger(ai.si))continue;
  const st=strokes[ai.si];if(st?.shape!=='sphere'||!Array.isArray(st.points)||st.points.length<4)continue;
  const c=[0,1,2].map(k=>(Math.min(...st.points.map(q=>q[k]))+Math.max(...st.points.map(q=>q[k])))/2);
  const u=sub(A.point,c),v=sub(B.point,c),ra=len(u),rb=len(v);
  const radius=Math.max(...st.points.map(q=>len(sub(q,c))));
  if(radius<1e-6||Math.abs(ra-radius)>.12*radius||Math.abs(rb-radius)>.12*radius)continue;
  const U=mul(u,1/ra),V=mul(v,1/rb),cos=Math.max(-1,Math.min(1,dot(U,V))),angle=Math.acos(cos);
  if(angle<1e-5)continue;
  let tangent=sub(V,mul(U,cos)),size=len(tangent);
  if(size<1e-6){const tmp=Math.abs(U[1])<.9?[0,1,0]:[1,0,0];tangent=sub(tmp,mul(U,dot(tmp,U)));size=len(tangent);}
  const T=mul(tangent,1/size),steps=Math.max(2,Math.min(90,Math.ceil(angle/(Math.PI/35))));
  const path=[A.point.slice()];
  for(let i=1;i<steps;i++){const t=angle*i/steps;path.push(add(c,mul(add(mul(U,Math.cos(t)),mul(T,Math.sin(t))),radius)));}
  path.push(B.point.slice());
  return {points:path,mode:'shape',shape:'sphere',length:radius*angle,si:ai.si};
 }

 const common=new Set((A.refs||[]).map(r=>r.si));let best=null;
 for(const refB of (B.refs||[])){
  const si=refB.si;if(!common.has(si))continue;
  const st=strokes[si],es=edges(st),pts=st?.points;if(!es.length||pts.length>3200)continue;
  const ar=(A.refs||[]).filter(r=>r.si===si);
  const br=(B.refs||[]).filter(r=>r.si===si);
  const n=pts.length,S=n,T=n+1,adj=Array.from({length:n+2},()=>[]);
  function link(i,j,d){if(i===j||!Number.isFinite(d))return;adj[i].push([j,d]);adj[j].push([i,d]);}
  for(const [i,j] of es)link(i,j,dist(pts[i],pts[j]));
  function attach(refs,id,point){
   let found=false;
   for(const ref of refs){
    if(Number.isInteger(ref.vertex)&&ref.vertex>=0&&ref.vertex<n){link(id,ref.vertex,dist(point,pts[ref.vertex]));found=true;}
    if(ref.edge){const [i,j]=ref.edge;if(pts[i]&&pts[j]){link(id,i,dist(point,pts[i]));link(id,j,dist(point,pts[j]));found=true;}}
   }
   return found;
  }
  if(!attach(ar,S,A.point)||!attach(br,T,B.point))continue;
  for(const a of ar)for(const b of br)if(a.edge&&b.edge&&a.edge.slice().sort().join(':')===b.edge.slice().sort().join(':'))link(S,T,ab);
  const d=new Float64Array(n+2).fill(Infinity),prev=new Int32Array(n+2).fill(-1),seen=new Uint8Array(n+2);
  const heap=[];function push(id,cost){heap.push([cost,id]);let i=heap.length-1;while(i){const j=(i-1)>>1;if(heap[j][0]<=heap[i][0])break;[heap[j],heap[i]]=[heap[i],heap[j]];i=j;}}
  function pop(){if(!heap.length)return null;const x=heap[0],end=heap.pop();if(heap.length){heap[0]=end;let i=0;for(;;){let j=2*i+1;if(j>=heap.length)break;if(j+1<heap.length&&heap[j+1][0]<heap[j][0])j++;if(heap[i][0]<=heap[j][0])break;[heap[i],heap[j]]=[heap[j],heap[i]];i=j;}}return x;}
  d[S]=0;push(S,0);let iterations=0;
  while(heap.length&&iterations++<24000){const cur=pop(),i=cur[1];if(seen[i])continue;seen[i]=1;if(i===T)break;
   for(const [j,w] of adj[i])if(d[i]+w<d[j]){d[j]=d[i]+w;prev[j]=i;push(j,d[j]);}
  }
  if(!Number.isFinite(d[T])||d[T]>Math.max(3.2*ab,.04)&&!['circle','sphere','cylinder'].includes(st.shape))continue;
  const indexes=[];let z=T;while(z>=0&&indexes.length<1200){indexes.push(z);if(z===S)break;z=prev[z];}if(indexes.at(-1)!==S)continue;
  indexes.reverse();const path=indexes.map(i=>i===S?A.point.slice():i===T?B.point.slice():pts[i].slice());
  const filtered=path.filter((p,i)=>i===0||dist(p,path[i-1])>1e-6);
  if(filtered.length<2)continue;
  if(!best||d[T]<best.length)best={points:filtered,mode:'shape',shape:st.shape||'stroke',length:d[T],si};
 }
 return best||direct;
}
const api=Object.freeze({pick,route,segmentPair3D:pair});
if(typeof module==='object'&&module.exports)module.exports=api;
root.AstralMagnetABGeometry=api;
})(typeof window!=='undefined'?window:globalThis);