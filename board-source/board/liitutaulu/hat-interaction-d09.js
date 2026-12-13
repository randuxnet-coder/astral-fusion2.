/* ASTRAL D09 — touch-triggered magician hat, gravity, and rabbit-to-circus-tent tunnel.
 * Single existing XYZ scene. No new actor/canvas, no 2D overlays, no baked animation.
 * Runtime additions wrap the existing D08b/D08c0/D08f modules without changing saved models.
 */
(()=>{'use strict';
if(window.AstralHatInteractionD09)return;
const SEQ=window.AstralSequencerD08b,GRAV=window.AstralGravityD08c0,TUN=window.AstralRabbitTunnelD08f;
if(!SEQ||!GRAV||!TUN)return;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=u=>{u=clamp(u,0,1);return u*u*(3-2*u);};
const lerp=(a,b,u)=>a.map((n,i)=>n+(b[i]-n)*u);
const valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const tr=(fi,en)=>document.documentElement.lang==='en'?en:fi;
let event=null,frameTime=0,last={active:false,phase:'idle',elapsed:0,hole:0,grounded:false},down=null;
const A=()=>window.AstralAnimator, B=()=>window.AstralAnimationBridge;
function center(parts){
 let n=0,s=[0,0,0];for(const p of parts||[])for(const q of p.points||[]){
  if(!valid(q))continue;n++;for(let i=0;i<3;i++)s[i]+=q[i];
 }return n?s.map(v=>v/n):null;
}
function lowest(parts){let y=Infinity;for(const p of parts||[])for(const q of p.points||[])if(valid(q))y=Math.min(y,q[1]);return y;}
function move(parts,delta){for(const p of parts) p.points=p.points.map(q=>q.map((v,i)=>v+delta[i]));}
function tentCenter(scene){
 const center=scene?.circus?.center;
 return valid(center)?center.slice():null;
}
function eligibility(scene=A()?.scene?.()){
 if(!scene?.enabled||!scene.timeline||!Array.isArray(scene.entries))return null;
 const snap=SEQ.frame(scene.timeline,scene.entries,scene.time);
 const hat=snap?.entries?.find(e=>e.assetTag==='hat');
 const rabbit=snap?.entries?.find(e=>e.assetTag==='rabbit');
 const magician=snap?.entries?.find(e=>e.assetTag==='magician');
 if(!hat||!rabbit||!magician||rabbit.attachment?.parentId!==hat.id||
    rabbit.attachment?.mode!=='inside'||hat.attachment?.parentId!==magician.id)return null;
 if(!B()?.resolve(hat.id)||!B()?.resolve(rabbit.id))return null;
 return {hat,rabbit,magician,scene};
}
function trigger(hit){
 if(!hit||event)return false;
 const B0=B(),origin=B0?.actorFrameCenter?.(hit.hat.id),target=tentCenter(hit.scene);
 if(!valid(origin)||!target)return false;
 const y=clamp(target[1],-12,12),a=[origin[0]+.18,y,origin[2]+.12],
  // The rabbit emerges inside the existing small circus tent, not at the campfire.
  b=[target[0],y,target[2]];
 event={time:hit.scene.time,hatId:hit.hat.id,rabbitId:hit.rabbit.id,
  origin:origin.slice(),start:a,end:b,ground:y,source:'hat-touch-to-tent'};
 frameTime=hit.scene.time;last={active:true,phase:'startle',elapsed:0,hole:0,grounded:false};
 if(!hit.scene.playing)A()?.play?.();
 window.dispatchEvent(new CustomEvent('astral:hat-d09',{detail:{source:'hat-touch-to-tent'}}));
 return true;
}
function elapsed(t=frameTime){return event?Math.max(0,t-event.time):0;}
function phase(s){
 return s<.55?'startle':s<1.8?'fall':s<4.7?'dig':s<7.8?'tunnel':s<9.3?'emerge':'hop';
}
function progress(s){return smooth((s-2.0)/2.8);}
function onDown(e){
 if(e.pointerType==='mouse'&&e.button!==0)return;
 const hit=eligibility();
 if(!hit||event)return;
 const canvas=document.getElementById('astral-3d-canvas');
 if(!canvas||e.target!==canvas)return;
 const touch=B()?.partPickAt?.(hit.hat.id,e.clientX,e.clientY,e.pointerType==='touch'?48:32);
 if(!touch)return;
 down={pointerId:e.pointerId,x:e.clientX,y:e.clientY,hit};
}
function onUp(e){
 if(!down||e.pointerId!==down.pointerId)return;
 const d=down;down=null;
 if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>12)return;
 if(!eligibility())return;
 const touch=B()?.partPickAt?.(d.hit.hat.id,e.clientX,e.clientY,e.pointerType==='touch'?48:32);
 if(!touch)return;
 if(trigger(d.hit)){
  if(e.cancelable)e.preventDefault();
  e.stopImmediatePropagation();
 }
}
document.addEventListener('pointerdown',onDown,true);
document.addEventListener('pointerup',onUp,true);
document.addEventListener('pointercancel',()=>{down=null},true);
// Sequencer returns fresh per-frame records; never mutate the persisted timeline or authoring scene.
window.AstralSequencerD08b=Object.freeze({...SEQ,frame:function(timeline,entries,t){
 const result=SEQ.frame(timeline,entries,t);frameTime=t;
 if(event&&(t<event.time-.05||!result?.entries?.some(e=>e.id===event.hatId)||!result?.entries?.some(e=>e.id===event.rabbitId))){
  event=null;last={active:false,phase:'idle',elapsed:0,hole:0,grounded:false};
 }
 if(!event||!result||t<event.time)return result;
 const s=elapsed(t),hat=result.entries.find(e=>e.id===event.hatId),
  rabbit=result.entries.find(e=>e.id===event.rabbitId);
 if(hat){
  hat.attachment=null;
  hat.physics=GRAV.released(event.time,hat.physics,
   {groundY:event.ground,gravity:9.81,velocityY:.55});
 }
 if(rabbit){
  rabbit.attachment=null;
  rabbit.physics=null;
  rabbit.clip=s>9.3?'hop':'idle';
  rabbit.followRoute=false;
 }
 return result;
}});
// Gravity stays in the original chain; add torque and horizontal impulse around the hat XYZ centroid.
window.AstralGravityD08c0=Object.freeze({...GRAV,apply:function(entries,getParts,t){
 const out=GRAV.apply(entries,getParts,t);
 if(!event||t<event.time)return out;
 const s=elapsed(t),parts=getParts(event.hatId),c=center(parts);
 if(!c)return out;
 const lift=smooth(s/.12),angle=Math.min(s,1.8)*1.2*lift,
  dx=.23*(1-Math.exp(-s*1.7))*lift,ca=Math.cos(angle),sa=Math.sin(angle);
 for(const p of parts)p.points=p.points.map(q=>{
  const x=q[0]-c[0],y=q[1]-c[1];
  return[c[0]+x*ca-y*sa+dx,c[1]+x*sa+y*ca,q[2]];
 });
 return out;
}});
// The original D08f dragon-triggered tunnel still works. D09 adds a separate physical route.
function rabbitPose(parts,s){
 const c=center(parts),low=lowest(parts);if(!c||!Number.isFinite(low))return;
 const a=event.start,b=event.end,g=event.ground;
 let x=a[0],z=a[2],y=g;
 if(s<.55){x=event.origin[0];z=event.origin[2];
  y=Math.max(g,event.origin[1]-.5*9.81*s*s);}
 else if(s<1.8){const u=smooth((s-.55)/1.25);
  x=event.origin[0]+(a[0]-event.origin[0])*u;
  z=event.origin[2]+(a[2]-event.origin[2])*u;
  y=Math.max(g,event.origin[1]-.5*9.81*s*s);}
 else if(s<4.7){x=a[0];z=a[2];y=g+.02*Math.max(0,Math.sin(12*s));}
 else if(s<7.8){const u=smooth((s-4.7)/3.1);const p=lerp(a,b,u);
  x=p[0];z=p[2];y=g-.31*Math.sin(Math.PI*u)-.10;}
 else if(s<9.3){const u=smooth((s-7.8)/1.5);
  x=b[0];z=b[2];y=g-.12*(1-u);}
 else{const q=s-9.3;x=b[0]+.22*Math.sin(q*2.2);z=b[2]+.16*Math.cos(q*2.2);
  y=g+.12*Math.abs(Math.sin(q*4.5));}
 // Keep the feet at the requested floor/soil level; do not shift the saved actor.
 move(parts,[x-c[0],y-low,z-c[2]]);
 const fear=(1-smooth((s-.1)/.7)),dig=smooth((s-1.8)/.4)*(1-smooth((s-4.4)/.4));
 for(const p of parts){
  const name=String(p.name||'');
  if(/korva|ear/i.test(name)&&fear)p.points=p.points.map(q=>[q[0],q[1]-.07*fear,q[2]]);
  if(/tassu|paw/i.test(name)&&dig)p.points=p.points.map(q=>[q[0],q[1]+.055*dig*Math.sin(20*s),q[2]]);
 }
 last={active:true,phase:phase(s),elapsed:s,hole:progress(s),grounded:s>=1.8};
}
function tri(a,b,c,col){return{v:[a,b,c],c:col};}
function hole(m,r,depth,faces){
 const outer=.39,N=16,earth=[.31,.22,.14],inner=[.20,.12,.075];
 for(let i=0;i<N;i++){
  const a=2*Math.PI*i/N,b=2*Math.PI*(i+1)/N;
  const p=(R,t,y=m[1])=>[m[0]+R*Math.cos(t),y,m[2]+R*Math.sin(t)];
  const A=p(outer,a),B=p(outer,b),C=p(r,a),D=p(r,b);
  // Intentional open center: no opaque triangle across the opening.
  faces.push(tri(C,A,B,earth),tri(C,B,D,earth));
  if(r>.005){const E=p(r,a,m[1]-depth),F=p(r,b,m[1]-depth);
   faces.push(tri(C,D,F,inner),tri(C,F,E,inner));}
 }
}
function tunnelFaces(){
 if(!event)return[];
 const s=elapsed(),p=progress(s),f=[];
 if(p<.002)return f;
 const radius=.16*p,depth=.25*p;
 hole(event.start,radius,depth,f);
 if(s>7)hole(event.end,.16*smooth((s-7)/1.3),depth,f);
 if(s>4.7){
  const uMax=smooth((s-4.7)/3.1),n=Math.max(1,Math.ceil(10*uMax)),N=12,
   start=event.start,end=event.end,dx=end[0]-start[0],dz=end[2]-start[2],
   length=Math.hypot(dx,dz)||1,perp=[-dz/length,dx/length],r=Math.max(.04,radius*.9),
   wall=[.13,.075,.045];
  for(let j=0;j<n;j++){
   const u=j/10,v=Math.min(uMax,(j+1)/10),P=lerp(start,end,u),Q=lerp(start,end,v);
   for(let k=0;k<N;k++){
    const a=2*Math.PI*k/N,b=2*Math.PI*(k+1)/N;
    const ring=(c,theta)=>[c[0]+perp[0]*r*Math.cos(theta),
     event.ground-depth+r*Math.sin(theta),c[2]+perp[1]*r*Math.cos(theta)];
    const A=ring(P,a),B=ring(P,b),C=ring(Q,a),D=ring(Q,b);
    f.push(tri(A,B,D,wall),tri(A,D,C,wall));
   }
  }
 }
 return f;
}
window.AstralRabbitTunnelD08f=Object.freeze({...TUN,
 applyRabbit:function(entries,getParts,t){
  const r=TUN.applyRabbit(entries,getParts,t);
  if(event&&t>=event.time){const parts=getParts(event.rabbitId);
   if(parts?.length)rabbitPose(parts,elapsed(t));}
  return r;
 },
 polygons:function(){return[...TUN.polygons(),...tunnelFaces()];}
});
window.AstralHatInteractionD09=Object.freeze({
 version:'D09',status:()=>({...last,triggered:!!event,hatId:event?.hatId||null,target:event?.end?.slice()||null}),
 eligible:()=>!!eligibility(),reset:()=>{event=null;last={active:false,phase:'idle',elapsed:0,hole:0,grounded:false};},
 // Used by deterministic tests; requires a genuine eligible in-hat actor pair.
 triggerFromScene:()=>trigger(eligibility())
});
})();

