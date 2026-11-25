/* ASTRAL D08e – actual world-space camera, tent doorway navigation.
 * Geometry, animation and drawing source strokes are never mutated here. */
(()=>{'use strict';
if(window.AstralCameraD08e)return;
const TAU=Math.PI*2;
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const mul=(p,k)=>p.map(x=>x*k);
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
function backwards(yaw,pitch){return[-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)];}
function forward(yaw,pitch){return mul(backwards(yaw,pitch),-1);}
function eye(focus,yaw,pitch,distance){return add(focus,mul(backwards(yaw,pitch),distance));}
function focusFromEye(position,yaw,pitch,distance){return sub(position,mul(backwards(yaw,pitch),distance));}
function lookAt(from,to){
 if(!valid(from)||!valid(to))return null;
 const v=sub(to,from),len=Math.hypot(...v),horizontal=Math.hypot(v[0],v[2]);
 if(len<1e-7||horizontal<1e-7)return null;
 return{yaw:Math.atan2(v[0],-v[2]),pitch:clamp(-Math.atan2(v[1],horizontal),-1.43,1.43)};
}
function doorRoute(tent){
 const t=window.AstralTentD08c1?.cleanTent?.(tent);
 if(!t)return null;
 // Door sectors 4–6 in D08c1; center of that *real* missing wall.
 const angle=5.5*TAU/20,rx=Math.cos(angle),rz=Math.sin(angle);
 const at=(factor)=>[t.center[0]+t.radius*factor*rx,t.center[1]+.43,t.center[2]+t.radius*factor*rz];
 return{outside:at(1.55),threshold:at(.999),inside:at(.40),center:[t.center[0],t.center[1]+.43,t.center[2]],
  inward:{yaw:Math.atan2(-rx,rz),pitch:0},height:.43};
}
function passage(tent,a,b,opened=false){
 if(!valid(a)||!valid(b))return{ok:false,reason:'invalid'};
 const t=window.AstralTentD08c1?.cleanTent?.(tent);if(!t)return{ok:true,via:'unbounded'};
 // The same collision as actors: never enable camera ghosting through a wall.
 const r=window.AstralTentD08c1.classifyCrossing(t,a,b,'ground',opened);
 if(!r.ok)return{ok:false,reason:r.via||'collision'};
 return{ok:true,via:r.via||'clear'};
}
function routeCheck(tent,points){
 if(!Array.isArray(points)||points.length<2)return{ok:false,reason:'route'};
 for(let i=1;i<points.length;i++){
  const hit=passage(tent,points[i-1],points[i]);
  if(!hit.ok)return{...hit,segment:i-1};
 }
 return{ok:true};
}
function inside(tent,p){const t=window.AstralTentD08c1?.cleanTent?.(tent);return !!t&&valid(p)&&Math.hypot(p[0]-t.center[0],p[2]-t.center[2])<t.radius-.05&&p[1]>=t.center[1]&&p[1]<=t.center[1]+t.eave+t.rise;}
function perspective(q,focus,yaw,pitch,distance,zoom=1){
 if(!valid(q)||!valid(focus))return null;
 const c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),p=sub(q,focus);
 const x=c*p[0]+s*p[2],z=-s*p[0]+c*p[2],y=cp*p[1]-sp*z,depth=sp*p[1]+cp*z,near=distance-depth;
 if(near<=.05)return null;
 return{x:x*3.2*zoom/near,y:y*3.2*zoom/near,near,depth};
}
function rayPoint(screenX,screenY,z,focus,yaw,pitch,distance,zoom=1){
 if(![screenX,screenY,z,distance,zoom].every(Number.isFinite)||!valid(focus))return null;
 const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),k=3.2*zoom;
 const A=(sy*screenX-cy*sp*screenY)/k,den=cy*cp-A;
 if(Math.abs(den)<.035)return null;
 const d=((z-focus[2])-distance*A)/den,near=distance-d;
 if(near<.05)return null;
 const X=screenX*near/k,Y=screenY*near/k,Z=-sp*Y+cp*d;
 const p=[focus[0]+cy*X-sy*Z,focus[1]+cp*Y+sp*d,z];
 return p.every(v=>Number.isFinite(v)&&Math.abs(v)<30)?p:null;
}
function status(tent,p){return inside(tent,p)?'inside':'outside';}
window.AstralCameraD08e=Object.freeze({version:'D08e',valid,clamp,add,sub,mul,lerp,eye,focusFromEye,forward,backwards,lookAt,doorRoute,passage,routeCheck,inside,status,perspective,rayPoint});
})();