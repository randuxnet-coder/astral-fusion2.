/* PLACE01e: static construction geometry and optional XZ snap. */
(function(root){'use strict';
const tags=new Set(['astral-place01-cube','astral-place01-beam','astral-place01-house']);
const eligible=p=>tags.has(p.libraryModel)&&Array.isArray(p.points)&&Array.isArray(p.skin?.faces);
function box(w,h,d,tag,color){const a=w/2,b=d/2,points=[[-a,0,-b],[a,0,-b],[a,0,b],[-a,0,b],[-a,h,-b],[a,h,-b],[a,h,b],[-a,h,b]];return {points,edges:[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]],shape:'polyline',skin:{kind:'solid',layout:'faces',faces:[[0,1,2,3],[4,7,6,5],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]]},libraryModel:tag,color,width:.0025};}
function beam(){return [box(.62,.14,.24,'astral-place01-beam','#aa9572')];}
function house(){const tag='astral-place01-house',base=box(.62,.42,.48,tag,'#c8b18a'),points=[[-.34,.42,-.27],[.34,.42,-.27],[.34,.42,.27],[-.34,.42,.27],[-.34,.66,0],[.34,.66,0]];
return [base,{points,edges:[[0,1],[1,2],[2,3],[3,0],[0,4],[3,4],[1,5],[2,5],[4,5]],shape:'polyline',skin:{kind:'solid',layout:'faces',faces:[[0,1,5,4],[3,4,5,2],[0,4,3],[1,2,5],[0,3,2,1]]},libraryModel:tag,color:'#91624e',width:.0025}];}
function snap(parts,x,z,r=.08){if(![x,z,r].every(Number.isFinite)||r<0)return null;let vertex=null,edge=null;function candidate(q,kind){const distance=Math.hypot(q[0]-x,q[2]-z);if(distance>r)return;const v={x:q[0],y:q[1],z:q[2],distance,kind};const prev=kind==='vertex'?vertex:edge;if(!prev||distance<prev.distance-1e-9||(Math.abs(distance-prev.distance)<1e-9&&v.y>prev.y)){if(kind==='vertex')vertex=v;else edge=v;}}
for(const p of parts){if(!eligible(p))continue;for(const q of p.points)candidate(q,'vertex');for(const pair of p.edges||[]){const a=p.points[pair[0]],b=p.points[pair[1]];if(!a||!b)continue;const dx=b[0]-a[0],dz=b[2]-a[2],len=dx*dx+dz*dz;if(len<1e-10)continue;const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[2])*dz)/len));candidate(a.map((v,i)=>v+(b[i]-v)*t),'edge');}}
return vertex&&vertex.distance<=Math.min(.035,r)?vertex:edge||vertex;}
function heading(x,z,tx,tz){if(![x,z,tx,tz].every(Number.isFinite)||Math.hypot(tx-x,tz-z)<.015)return null;return Math.atan2(tz-z,-(tx-x))*180/Math.PI;}
root.AstralPlace01Build=Object.freeze({eligible,beam,house,snap,heading});
})(typeof window==='undefined'?globalThis:window);