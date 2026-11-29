// FREECAM01b: one native perspective pose, independent local six-axis motion.
export function freeCameraRuntime(){
 const M=freeCameraMath();let roll=0;const contacts=new Map();
 const scope=()=>window.AstralMenuCorePilot===true&&document.documentElement.classList.contains('menu-core02-unified-entry');
 const ready=()=>scope()&&active&&loaded&&!e2View&&drawMode==='turn'&&!actorUiToolOwnsPointer()&&!gyroEnabled&&!canvas.inert&&!cam01PresentationLocked()&&!document.querySelector('dialog[open]')&&['canvas','native-workspace'].includes(document.body.dataset.menuCore01Owner)&&!window.AstralUfoD17A?.cameraFollowStatus?.().following;
 const basis=()=>M.basis(yaw,pitch,roll);
 function state(p){const b=M.basis(p.yaw,p.pitch,p.roll||0);return {eye:p.focus.map((v,i)=>v+b.back[i]*p.distance),...b};}
 function pose(){return{yaw,pitch,roll,focus:cameraFocus.slice(),distance:cameraDistance,zoom,travel:cameraTravelActive,eye:cameraEyePosition?.slice()||null};}
 function fromState(p,s){
  const h=Math.hypot(s.back[0],s.back[2]),y=h>1e-10?Math.atan2(-s.back[0],s.back[2]):p.yaw,t=Math.atan2(s.back[1],h),b=M.basis(y,t);
  return {...p,yaw:y,pitch:t,roll:Math.atan2(M.dot(s.right,b.up),M.dot(s.right,b.right)),eye:s.eye.slice(),focus:s.eye.map((v,i)=>v-s.back[i]*p.distance),travel:true};
 }
 function turned(p,dx,dy,twist=0){return fromState(p,M.turn(state(p),-dx*.008,dy*.008,twist));}
 function moved(p,dx,dy,log=0,height=1){const unit=2*p.distance/(3.2*p.zoom*Math.max(1,height));return fromState(p,M.translate(state(p),-dx*unit,dy*unit,log*p.distance*1.6));}
 function apply(p){if(![p.yaw,p.pitch,p.roll,...p.focus,...p.eye].every(Number.isFinite))return false;cameraStopTween();yaw=p.yaw;pitch=p.pitch;roll=p.roll;cameraFocus=p.focus;cameraEyePosition=p.eye;cameraTravelActive=true;schedule();return true;}
 function projectPose(p,q,r){const v=M.project(state(p),q,3.2*p.zoom,r.width/r.height);return v?{x:r.left+(v.x+1)*r.width/2,y:r.top+(1-v.y)*r.height/2,depth:3.6-v.near}:{x:NaN,y:NaN,depth:3.6};}
 function ray(x,y){const r=canvas.getBoundingClientRect(),s=state(pose());return {eye:s.eye,dir:M.ray(s,2*(x-r.left)/r.width-1,1-2*(y-r.top)/r.height,3.2*zoom,r.width/r.height)};}
 function worldPointAt(e){const p=activePlane(),n=M.basis(p.yaw,p.pitch).back,{eye,dir}=ray(e.clientX,e.clientY),anchor=cameraTravelActive?cameraDrawOrigin:[0,0,0],den=M.dot(n,dir);const t=Math.abs(den)<.08?cameraDistance:((p.id%25)*.003+M.dot(n,anchor)-M.dot(n,eye))/den;return eye.map((v,i)=>+(v+t*dir[i]).toFixed(5));}
 function worldZ(x,y,z){if(![x,y,z].every(Number.isFinite)||Math.abs(z)>12)return null;const {eye,dir}=ray(x,y);if(Math.abs(dir[2])<.035)return null;const t=(z-eye[2])/dir[2];if(t<.08)return null;const q=eye.map((v,i)=>v+dir[i]*t);return q.every(n=>Number.isFinite(n)&&Math.abs(n)<=12)?q:null;}
 const stop=e=>{if(e.cancelable)e.preventDefault();e.stopImmediatePropagation();};
 const mid=a=>[(a[0].x+a[1].x)/2,(a[0].y+a[1].y)/2],span=a=>Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),angle=a=>Math.atan2(a[1].y-a[0].y,a[1].x-a[0].x);
 window.addEventListener('pointerdown',e=>{if(!ready()||e.target!==canvas||e.button>0)return;stop(e);contacts.set(e.pointerId,{x:e.clientX,y:e.clientY});try{canvas.setPointerCapture(e.pointerId);}catch(_){}},{capture:true,passive:false});
 window.addEventListener('pointermove',e=>{if(!contacts.has(e.pointerId))return;stop(e);if(!ready()){contacts.clear();return;}const old=contacts.get(e.pointerId),before=[...contacts.values()];contacts.set(e.pointerId,{x:e.clientX,y:e.clientY});const after=[...contacts.values()];if(after.length===1)apply(turned(pose(),e.clientX-old.x,e.clientY-old.y));else if(after.length===2){const a=mid(before),b=mid(after),s=span(before),t=span(after);if(s<8||t<8)return;apply(turned(moved(pose(),b[0]-a[0],b[1]-a[1],Math.log(t/s),canvas.getBoundingClientRect().height),0,0,-M.angleDelta(angle(before),angle(after))));}},{capture:true,passive:false});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,e=>{if(!contacts.has(e.pointerId))return;stop(e);contacts.delete(e.pointerId);},{capture:true,passive:false});
 window.addEventListener('blur',()=>contacts.clear());window.addEventListener('pagehide',()=>contacts.clear());
 window.addEventListener('wheel',e=>{if(!ready()||e.target!==canvas)return;stop(e);apply(moved(pose(),0,0,Math.max(-1,Math.min(1,-e.deltaY*.002))));},{capture:true,passive:false});
 return Object.freeze({basis,pose,turned,moved,projectPose,worldPointAt,worldZ,scope,roll:()=>roll,setRoll:v=>{roll=Number.isFinite(v)?v:0;},status:()=>{const p=pose(),s=state(p);return {ready:ready(),...p,eye:s.eye,basis:basis()};}});
}
