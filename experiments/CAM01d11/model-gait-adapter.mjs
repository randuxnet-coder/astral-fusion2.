// CAM01d11: frame-local gait adapter for the native magician and assistant meshes.
// The adapter returns posed copies. It never mutates editor strokes or saved XYZ geometry.
import {createGait} from '../CAM01d8/human-walk01d8.mjs';
import {inspectModel,poseModel} from '../CAM01d10/model-gait.mjs';
const valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const mul=(a,k)=>a.map(v=>v*k);
const length=a=>Math.hypot(...a);
const copy=parts=>parts.map(p=>({...p,points:p.points.map(q=>q.slice())}));
const fail=reason=>({ok:false,reason});
export function createModelGait(parts,H,{heading=[0,1],stepLength,footSpacing,clearance,heightAt=()=>0,bend}={}) {
  const rig=inspectModel(parts,H);
  if(!rig||!['magician','assistant'].includes(rig.kind))throw new TypeError('Unsupported native character rig');
  if(!Array.isArray(heading)||heading.length!==2||!heading.every(Number.isFinite)||Math.hypot(heading[0],heading[1])<1e-9)throw new RangeError('Invalid local heading');
  const soleY=leg=>Math.min(...leg.shoes.flatMap(s=>s.points.map(p=>p[1])));
  const soles={left:soleY(rig.legs[0]),right:soleY(rig.legs[1])};
  const center=[(rig.legs[0].ankle[0]+rig.legs[1].ankle[0])/2,0,(rig.legs[0].ankle[2]+rig.legs[1].ankle[2])/2];
  const spacing=footSpacing??Math.max(.02,Math.hypot(rig.legs[0].ankle[0]-rig.legs[1].ankle[0],rig.legs[0].ankle[2]-rig.legs[1].ankle[2]));
  const stride=stepLength??Math.max(.04,(length(sub(rig.legs[0].ankle,rig.legs[0].hip))+length(sub(rig.legs[1].ankle,rig.legs[1].hip)))*.12);
  const floor=(x,z)=>heightAt(x,z);
  const gait=createGait({position:center,heading:[heading[0],0,heading[1]],stepLength:stride,footSpacing:spacing,clearance:clearance??stride*.22,heightAt:floor});
  const initial=gait.snapshot();
  const bendDirection=valid(bend)?bend:[heading[0],0,heading[1]];
  let distance=0;
  function frame(nextDistance) {
    if(!Number.isFinite(nextDistance)||nextDistance<0||nextDistance>stride*1000)return fail('distance');
    const delta=nextDistance-distance;
    if(delta< -1e-9)return fail('non-monotonic-time');
    let sample;
    try{sample=gait.advance([center[0]+heading[0]*nextDistance,0,center[2]+heading[1]*nextDistance]);}
    catch(e){return fail('terrain:'+String(e?.message||e));}
    // Move the character root with the gait. Without this translation, a stationary
    // pelvis forces each leg to reach progressively farther and eventually fails IK.
    const rootDelta=[heading[0]*nextDistance,0,heading[1]*nextDistance];
    const targets={left:add(rig.legs[0].ankle,sub(sample.left,initial.left)),right:add(rig.legs[1].ankle,sub(sample.right,initial.right))};
    const translated=copy(parts).map(p=>({...p,points:p.points.map(q=>add(q,rootDelta))}));
    const posed=poseModel(translated,H,targets,bendDirection,{soleTargets:true});
    if(!posed.ok)return fail(posed.reason);
    distance=nextDistance;
    return {ok:true,kind:rig.kind,distance,phase:sample.phase,swing:sample.swing,targets,joints:posed.joints,parts:posed.parts};
  }
  function reset(){distance=0;return true;}
  return Object.freeze({kind:rig.kind,stepLength:stride,footSpacing:spacing,frame,reset,snapshot:()=>gait.snapshot()});
}
