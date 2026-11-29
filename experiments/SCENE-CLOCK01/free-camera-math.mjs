// FREECAM01: local orthonormal 6-DOF camera math. No scene bounds or rendering side effects.
export function freeCameraMath(){
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const unit=v=>{const n=Math.hypot(...v);if(!Number.isFinite(n)||n<1e-12)throw RangeError('camera basis');return v.map(x=>x/n);};
 const valid=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
 const mix=(a,b,k)=>a.map((v,i)=>v+b[i]*k);
 function rotate(v,axis,angle){const c=Math.cos(angle),s=Math.sin(angle),d=dot(axis,v),q=cross(axis,v);return v.map((x,i)=>x*c+q[i]*s+axis[i]*d*(1-c));}
 function basis(yaw,pitch,roll=0){
  const back=[-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)],right=[Math.cos(yaw),0,Math.sin(yaw)],up=cross(back,right);
  return {right:rotate(right,back,roll),up:rotate(up,back,roll),back};
 }
 function turn(state,yaw=0,pitch=0,roll=0){
  if(![yaw,pitch,roll].every(Number.isFinite))throw RangeError('rotation');
  let right=rotate(state.right,state.up,yaw),back=rotate(state.back,state.up,yaw);
  back=unit(rotate(back,right,pitch));right=unit(rotate(right,back,roll));const up=unit(cross(back,right));right=unit(cross(up,back));
  return {...state,right,up,back};
 }
 function translate(state,x=0,y=0,z=0){
  if(![x,y,z].every(Number.isFinite)||!valid(state.eye))throw RangeError('translation');
  const eye=mix(mix(mix(state.eye,state.right,x),state.up,y),state.back,-z);
  if(!valid(eye))throw RangeError('nonfinite camera');return {...state,eye};
 }
 function angleDelta(a,b){return Math.atan2(Math.sin(b-a),Math.cos(b-a));}
 function project(state,p,k,aspect=1){
  const d=p.map((v,i)=>v-state.eye[i]),near=-dot(d,state.back);
  if(near<=.08)return null;return{x:dot(d,state.right)*k/(near*aspect),y:dot(d,state.up)*k/near,near};
 }
 function ray(state,x,y,k,aspect=1){return state.back.map((v,i)=>-v+state.right[i]*x*aspect/k+state.up[i]*y/k);}
 return {basis,turn,translate,angleDelta,project,ray,dot};
}
