// MENU-CORE02E1: shared XYZ projection math, not a second renderer.
// Directions describe the camera looking toward its focus; +Y is world up.
// This module is deliberately not yet wired to live gestures or saved drafts.
export const VIEW_ANGLES=Object.freeze({
 front:Object.freeze([0,0]),back:Object.freeze([Math.PI,0]),
 left:Object.freeze([Math.PI/2,0]),right:Object.freeze([-Math.PI/2,0]),
 top:Object.freeze([0,Math.PI/2]),bottom:Object.freeze([0,-Math.PI/2])
});
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const vector=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
export function projection({direction='front',focus=[0,0,0],distance=3.6,zoom=1,width,height,left=0,top=0,roll=0}={}){
 if(!Object.hasOwn(VIEW_ANGLES,direction)||!vector(focus)||![distance,zoom,width,height,left,top,roll].every(Number.isFinite)||distance<=0||zoom<=0||width<=0||height<=0||!Number.isInteger(roll))return null;
 const [yaw,pitch]=VIEW_ANGLES[direction],cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 const R=[cy,0,sy],U=[sp*sy,cp,-sp*cy],N=[-cp*sy,sp,cp*cy];
 const angle=((roll%4+4)%4)*Math.PI/2,c=Math.cos(angle),s=Math.sin(angle);
 const right=R.map((v,i)=>c*v+s*U[i]),up=U.map((v,i)=>c*v-s*R[i]);
 const center=focus.slice(),scale=1.6*zoom*height/distance,cx=left+width/2,cyScreen=top+height/2;
 function project(point){
  if(!vector(point))return null;
  const q=point.map((v,i)=>v-center[i]);
  return {x:cx+dot(q,right)*scale,y:cyScreen-dot(q,up)*scale,depth:dot(q,N)};
 }
 // All rays parallel; the chosen depth is explicit, never inferred from a 2D copy.
 function atDepth(x,y,depth=0){
  if(![x,y,depth].every(Number.isFinite))return null;
  return center.map((v,i)=>v+(x-cx)/scale*right[i]+(cyScreen-y)/scale*up[i]+depth*N[i]);
 }
 return Object.freeze({direction,scale,project,atDepth,basis:()=>({right:right.slice(),up:up.slice(),normal:N.slice()})});
}
