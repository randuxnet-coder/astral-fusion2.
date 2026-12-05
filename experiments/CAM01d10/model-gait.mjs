// CAM01d10: one shared IK solver, two adapters to the existing model geometry.
// A frame is a non-persistent copy. Ankle targets are XYZ; sole targets are converted using the existing shoes.
import {solveLeg} from '../CAM01d9/leg-ik.mjs';
const valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a),unit=a=>{const n=len(a);return n>1e-9?mul(a,1/n):null;};
const cap=(p,i)=>{const n=p?.points?.length/2;if(!Number.isInteger(n)||n<6)return null;return p.points.slice(i*n,(i+1)*n).reduce((a,v)=>add(a,mul(v,1/n)),[0,0,0]);};
const fail=reason=>({ok:false,reason});
function mapBone(points,a,b,A,B){
 const u=unit(sub(b,a)),v=unit(sub(B,A));if(!u||!v)return null;
 const c=Math.max(-1,Math.min(1,dot(u,v))),k=cross(u,v),s=len(k);
 if(c<-.999999)return null; // No arbitrary 180-degree twist.
 return points.map(p=>{const q=sub(p,a);if(s<1e-10)return add(A,q);const r=mul(k,1/s);return add(A,add(add(mul(q,c),mul(cross(r,q),s)),mul(r,dot(r,q)*(1-c))));});
}
export function inspectModel(parts,H){
 if(!Array.isArray(parts)||!parts.length||!parts.every(p=>Array.isArray(p.points)&&p.points.every(valid)))return null;
 const magician=H.inspect(parts),assistant=H.assistantInspect(parts);
 if(magician?.ready)return {kind:'magician',legs:magician.legs.map((p,i)=>({side:i?'right':'left',hip:p.points[0],knee:p.points[1],ankle:p.points[2],line:p,shoes:[magician.shoes[i]]}))};
 if(assistant?.length===2)return {kind:'assistant',legs:assistant.map((l,i)=>({side:i?'right':'left',hip:cap(l.upper,0),knee:cap(l.upper,1),ankle:cap(l.lower,1),lowerStart:cap(l.lower,0),upper:l.upper,lower:l.lower,shoes:[l.toe,l.heel]}))};
 return null;
}
export function poseModel(parts,H,targets,bend,{soleTargets=false}={}){
 const rig=inspectModel(parts,H);if(!rig||!valid(bend)||!rig.legs.every(l=>[l.hip,l.knee,l.ankle].every(valid)))return fail('invalid-rig');
 const changes=new Map(),joints={};
 for(const l of rig.legs){
  if(l.lowerStart&&len(sub(l.lowerStart,l.knee))>2e-5)return fail('broken-seam');
  const target=targets?.[l.side];if(!valid(target))return fail('invalid-target');
  const sole=Math.min(...l.shoes.flatMap(p=>p.points.map(q=>q[1])));
  const ankle=soleTargets?[target[0],target[1]+l.ankle[1]-sole,target[2]]:target;
  const r=solveLeg(l.hip,ankle,len(sub(l.knee,l.hip)),len(sub(l.ankle,l.lowerStart||l.knee)),bend);
  if(!r.ok)return fail(l.side+':'+r.reason);
  if(l.line)changes.set(l.line,[r.hip,r.knee,r.ankle]);
  else {
   const upper=mapBone(l.upper.points,l.hip,l.knee,r.hip,r.knee),lower=mapBone(l.lower.points,l.lowerStart,l.ankle,r.knee,r.ankle);
   if(!upper||!lower)return fail('ambiguous-mesh-rotation');
   changes.set(l.upper,upper);changes.set(l.lower,lower);
  }
  const delta=sub(r.ankle,l.ankle);
  for(const shoe of l.shoes)changes.set(shoe,shoe.points.map(q=>add(q,delta)));
  joints[l.side]={...r,soleY:sole+delta[1]};
 }
 if([...changes.values()].some(p=>!p.every(valid)))return fail('invalid-pose');
 return {ok:true,kind:rig.kind,joints,parts:parts.map(p=>({...p,points:(changes.get(p)||p.points).map(q=>q.slice())})),changed:changes.size};
}
