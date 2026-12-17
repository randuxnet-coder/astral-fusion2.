/* Astral D10 · failed-hat branching; same 3D objects and WebGL view.
 * Magician exits by the real door, mounts the dragon, then pilots over the city.
 * Camera is head-locked, with no spectator/detached mode in public release.
 */
(()=>{'use strict';
if(window.AstralDragonRideD10)return;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),TAU=2*Math.PI;
const smooth=u=>{u=clamp(u,0,1);return u*u*(3-2*u);};
const mix=(a,b,u)=>a.map((v,i)=>v+(b[i]-v)*u);
const finite=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
const tr=(a,b)=>document.documentElement.lang==='en'?b:a;
const flightSpeed=.72,autoTurn=.34;
let ride=null,last={active:false,phase:'waiting',progress:0,pov:false,steerCount:0};
function center(parts){
 const v=[0,0,0];let n=0;
 for(const p of parts||[])for(const pt of p.points||[]){
  if(!finite(pt))continue;n++;for(let i=0;i<3;i++)v[i]+=pt[i];
 }
 return n?v.map(x=>x/n):null;
}
function translate(parts,to){
 const c=center(parts);if(!c||!finite(to))return false;
 const d=c.map((n,i)=>to[i]-n);
 for(const p of parts)p.points=p.points.map(q=>q.map((v,i)=>v+d[i]));
 return true;
}
function head(parts){
 const possible=(parts||[]).filter(p=>/taikurin pää|magician head/i.test(p.name||''));
 const c=center(possible.length?possible:parts);
 if(!c)return null;
 return [c[0],c[1]+(possible.length?.075:.26),c[2]];
}
function door(tent){
 const d=window.AstralCameraD08e?.doorRoute?.(tent);
 if(d)return d;
 return{inside:[tent.center[0],tent.center[1]+.4,tent.center[2]],
  threshold:[tent.center[0]+tent.radius,tent.center[1]+.4,tent.center[2]],
  outside:[tent.center[0]+tent.radius*1.45,tent.center[1]+.4,tent.center[2]]};
}
function actors(entries){
 const magician=entries.find(e=>e?.assetTag==='magician');
 const dragon=entries.find(e=>e?.cityRole==='dragon'||e?.assetTag==='dragon'||String(e?.id).startsWith('dragon:'));
 return {magician,dragon};
}
function reset(){
 ride=null;last={active:false,phase:'waiting',progress:0,pov:false,steerCount:0};
 window.AstralRiderCameraD10?.release?.();updateControls();
}
function starting(entries,getParts,t){
 const flag=window.AstralHatInteractionD09?.status?.();
 if(!flag?.triggered)return null;
 const {magician,dragon}=actors(entries);
 if(!magician||!dragon)return null;
 const magicianParts=getParts(magician.id),dragonParts=getParts(dragon.id);
 const scene=window.AstralAnimator?.scene?.();
 const tent=scene?.circus;
 const mag=center(magicianParts),d=center(dragonParts);
 if(!finite(mag)||!finite(d)||!tent||!finite(tent.center))return null;
 const flightStart=t-Math.max(0,flag.elapsed||0);
 const entryDoor=door(tent);
 // A real portal is reused. Dragon never crosses a solid tent wall.
 const exit=entryDoor.outside;
 const target=[exit[0]+(exit[0]-tent.center[0])*.38,
  tent.center[1]+.55,exit[2]+(exit[2]-tent.center[2])*.38];
 const dx=target[0]-tent.center[0],dz=target[2]-tent.center[2];
 const heading=Math.atan2(dx,-dz);
 return {at:flightStart,magicianId:magician.id,dragonId:dragon.id,
  magicianStart:mag,dragonStart:d,door:entryDoor,approach:target,
  ground:tent.center[1],top:tent.center[1]+tent.eave+tent.rise,
  departureYaw:heading,steers:[],tent};
}
function flightPose(s){
 const u=Math.max(0,s-4.25),R=ride;
 let pos=R.approach.slice(),yaw=R.departureYaw,alt=0,lastT=0,offset=0;
 const commands=R.steers.filter(e=>e.t<=u+1e-7).sort((a,b)=>a.t-b.t||a.i-b.i);
 function integrate(dt){
  if(dt<=0)return;
  const begin=yaw+offset,finish=begin+autoTurn*dt;
  pos[0]+=(flightSpeed/autoTurn)*(Math.cos(begin)-Math.cos(finish));
  pos[2]+=(flightSpeed/autoTurn)*(Math.sin(begin)-Math.sin(finish));
  yaw+=autoTurn*dt;
 }
 for(const e of commands){integrate(Math.max(0,e.t-lastT));lastT=Math.max(lastT,e.t);offset=clamp(offset+e.turn,-3,3);alt=clamp(alt+e.lift,-.65,.9);}
 integrate(Math.max(0,u-lastT));
 yaw+=offset;
 const rise=smooth((s-3.6)/1.8);
 pos[1]=R.ground+.52+(R.top+1.0-R.ground-.52)*rise+alt+
   .07*Math.sin(u*2.8)*rise;
 return {pos,yaw,phase:u>0?'flight':'takeoff'};
}
function setPose(parts,position,yaw,withBank=false){
 const c=center(parts);if(!c||!finite(position))return false;
 const delta=position.map((v,i)=>v-c[i]),cos=Math.cos(yaw),sin=Math.sin(yaw);
 for(const p of parts)p.points=p.points.map(q=>{
  const x=q[0]-c[0],z=q[2]-c[2],bank=withBank?.025*Math.sin(yaw*2):0;
  return[position[0]+x*cos-z*sin,position[1]+q[1]-c[1]+bank*x,position[2]+x*sin+z*cos];
 });
 return true;
}
function handPose(parts,s){
 for(const p of parts){
  if(!/käsivarsi|käsi|reisi|sääri|arm|hand|jalka|leg|foot/i.test(p.name||''))continue;
  const leg=/jalka|reisi|sääri|leg|foot/i.test(p.name||'');
  const settle=smooth((s-2.45)/.9);
  if(settle<=0)return;
  const off=(leg?-.035:.055)*settle;
  p.points=p.points.map(q=>[q[0],q[1]+off,q[2]+.045*settle]);
 }
}
function apply(entries,getParts,t){
 const d09=window.AstralHatInteractionD09?.status?.();
 if(!d09?.triggered){if(ride)reset();return false;}
 if(!ride){ride=starting(entries,getParts,t);if(!ride)return false;}
 if(t<ride.at-.05){reset();return false;}
 const s=Math.max(0,t-ride.at),magician=getParts(ride.magicianId),dragon=getParts(ride.dragonId);
 if(!magician.length||!dragon.length){reset();return false;}
 const R=ride,D=R.door;
 // Wait just long enough for the failed trick to register; then run through the real doorway.
 const inTent=window.AstralCameraD08e?.inside?.(R.tent,R.magicianStart);
 const first=inTent?D.inside:D.outside;
 let m=R.magicianStart.slice(),dragonLocation=R.dragonStart.slice(),yaw=R.departureYaw;
 if(s<1.15)m=mix(R.magicianStart,first,smooth(s/1.15));
 else if(s<2.3){
  const v=smooth((s-1.15)/1.15),points=inTent?[D.inside,D.threshold,D.outside]:[D.outside,D.outside,D.outside];
  m=v<.5?mix(points[0],points[1],smooth(v*2)):mix(points[1],points[2],smooth((v-.5)*2));
 }
 const towards=smooth((s-.1)/2.2);
 dragonLocation=mix(R.dragonStart,R.approach,towards);
 if(s>=3.6){
  const fp=flightPose(s);
  dragonLocation=fp.pos;yaw=fp.yaw;
 } else if(s>=2.3){
  dragonLocation=R.approach.slice();
 }
 setPose(dragon,dragonLocation,yaw,s>=3.6);
 const dc=center(dragon);
 const saddle=dc?[dc[0]-.10*Math.sin(yaw),dc[1]+.34,dc[2]+.10*Math.cos(yaw)]:R.approach;
 if(s>=2.3&&s<3.65){
  const u=smooth((s-2.3)/1.35),jump=mix(D.outside,saddle,u);
  jump[1]+=.35*Math.sin(Math.PI*u);
  m=jump;
 }else if(s>=3.65)m=saddle;
 // Move same magician geometry, not a second puppet.
 translate(magician,m);
 handPose(magician,s);
 const eye=head(magician),L=window.AstralCameraD08e;
 if(eye&&L){
  const look=Math.min(s/2.3,1),target=s<2.3?D.outside:
    [eye[0]+Math.sin(yaw),eye[1]-.05,eye[2]-Math.cos(yaw)];
  const face=L.lookAt(eye,target);
  const faceYaw=face?.yaw??yaw;
  // The optical point is in front of the magician's face, not inside the opaque head mesh.
  const visibleEye=[eye[0]+.11*Math.sin(faceYaw),eye[1],eye[2]-.11*Math.cos(faceYaw)];
  const desired={eye:visibleEye,yaw:faceYaw,pitch:face?.pitch??-.06};
  window.AstralRiderCameraD10?.follow?.(desired);
 }
 const phase=s<.75?'failed':s<2.3?'exit':s<3.65?'jump':s<4.25?'mount':'flight';
 last={active:true,phase,elapsed:s,pov:true,steerCount:R.steers.length,
  magicianId:R.magicianId,dragonId:R.dragonId,grounded:s<3.65};
 updateControls();
 return true;
}
function steer(turn=0,lift=0){
 if(!ride||last.phase!=='flight')return false;
 const t=Math.max(0,(window.AstralAnimator?.scene?.().time||0)-ride.at-4.25);
 if(ride.steers.length>=160)return false;
 ride.steers.push({t,turn:clamp(turn,-.4,.4),lift:clamp(lift,-.2,.2),i:ride.steers.length});
 return true;
}
let controls=null,tracked=null;
function updateControls(){
 if(!controls)return;
 const show=!!ride&&last.active&&last.phase==='flight';
 controls.hidden=!show;controls.style.display=show?'flex':'none';
}
function ui(){
 if(controls||!document.getElementById('astral-3d-canvas'))return;
 const canvas=document.getElementById('astral-3d-canvas');
 const parent=canvas.parentElement;
 if(!parent)return;
 controls=document.createElement('div');controls.id='astral-pilot-controls-d10';
 controls.hidden=true;
 controls.setAttribute('role','group');
 controls.setAttribute('aria-label',tr('Lohikäärmeen ohjaus','Dragon controls'));
 controls.style.cssText='position:absolute;bottom:8px;left:50%;transform:translateX(-50%);z-index:86;background:rgba(11,28,44,.89);border:1px solid #be9c5a;border-radius:10px;padding:4px;display:none;gap:3px;align-items:center;max-width:95%;touch-action:manipulation';
 const title=document.createElement('span');title.textContent=tr('🐉 Ohjaa','🐉 Pilot');
 title.style.cssText='color:#fff;font:12px system-ui;white-space:nowrap;margin:0 4px';
 controls.append(title);
 for(const [text,desc,a,b] of [
  ['↶',tr('Vasemmalle','Turn left'),-.23,0],['↑',tr('Nouse','Climb'),0,.18],
  ['↓',tr('Laskeudu','Descend'),0,-.18],['↷',tr('Oikealle','Turn right'),.23,0]
 ]){
  const button=document.createElement('button');button.type='button';button.textContent=text;
  button.setAttribute('aria-label',desc);
  button.style.cssText='min-width:36px;min-height:36px;padding:4px 6px;line-height:1;touch-action:manipulation';
  button.addEventListener('click',()=>steer(a,b));
  controls.append(button);
 }
 parent.append(controls);updateControls();
 // Capture only in active pilot phase; otherwise original XYZ selection/camera works.
 function down(e){
  if(!ride||last.phase!=='flight'||e.target!==canvas)return;
  if(tracked){e.stopImmediatePropagation();if(e.cancelable)e.preventDefault();return;}
  tracked={id:e.pointerId,x:e.clientX,y:e.clientY};
  e.stopImmediatePropagation();if(e.cancelable)e.preventDefault();
 }
 function move(e){
  if(!tracked||e.pointerId!==tracked.id)return;
  const dx=e.clientX-tracked.x,dy=e.clientY-tracked.y;
  if(Math.abs(dx)>14||Math.abs(dy)>14){
   steer(clamp(dx*.0035,-.32,.32),clamp(-dy*.002,-.16,.16));
   tracked.x=e.clientX;tracked.y=e.clientY;
  }
  e.stopImmediatePropagation();if(e.cancelable)e.preventDefault();
 }
 function up(e){
  if(!tracked||e.pointerId!==tracked.id)return;tracked=null;
  e.stopImmediatePropagation();if(e.cancelable)e.preventDefault();
 }
 document.addEventListener('pointerdown',down,true);
 document.addEventListener('pointermove',move,true);
 document.addEventListener('pointerup',up,true);
 document.addEventListener('pointercancel',up,true);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ui,{once:true});else ui();
window.AstralDragonRideD10=Object.freeze({version:'D10',apply,status:()=>({...last}),steer,reset,
 isDetachedAvailable:()=>false}); // Public mode is permanently body-locked.
})();

