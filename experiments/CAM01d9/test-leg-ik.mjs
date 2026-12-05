import assert from 'node:assert/strict';import {solveLeg} from './leg-ik.mjs';
import {createGait} from '../CAM01d8/human-walk01d8.mjs';
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
let cases=0;
for(const scale of [.5,1,1.5])for(const yaw of [0,.3,1.2,Math.PI])for(const stride of [-.14,0,.14])for(const height of [.68,.75]){
 const hip=[2,1,-1],ankle=[2+Math.sin(yaw)*stride*scale,1-height*scale,-1+Math.cos(yaw)*stride*scale],bend=[Math.sin(yaw),0,Math.cos(yaw)],before=JSON.stringify([hip,ankle,bend]);
 const r=solveLeg(hip,ankle,.45*scale,.45*scale,bend);assert.ok(r.ok,r.reason);
 assert.ok(Math.abs(dist(r.hip,r.knee)-.45*scale)<1e-7);assert.ok(Math.abs(dist(r.knee,r.ankle)-.45*scale)<1e-7);assert.deepEqual(r.ankle,ankle);assert.equal(JSON.stringify([hip,ankle,bend]),before);cases++;
}
assert.equal(solveLeg([0,0,0],[0,-2,0],.4,.4,[0,0,1]).reason,'unreachable');
assert.equal(solveLeg([0,0,0],[0,-.5,0],.4,.4,[0,1,0]).reason,'ambiguous-knee-plane');
let gaitCases=0;
for(const scale of [.5,1,1.5])for(const yaw of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
 const d=[Math.sin(yaw),0,Math.cos(yaw)],heightAt=(x,z)=>.025*x+.03*z;
 const gait=createGait({position:[0,0,0],heading:d,stepLength:.12*scale,footSpacing:.13*scale,clearance:.04*scale,heightAt});
 for(let k=1;k<=30;k++){
  const x=d[0]*k*.008*scale,z=d[2]*k*.008*scale;
  const frame=gait.advance([x,heightAt(x,z),z]),hip=[x,heightAt(x,z)+.70*scale,z];
  for(const foot of [frame.left,frame.right]){
   const r=solveLeg(hip,foot,.42*scale,.42*scale,d);assert.ok(r.ok,r.reason);
   assert.ok(Math.abs(dist(hip,r.knee)-.42*scale)<1e-7);assert.ok(Math.abs(dist(r.knee,foot)-.42*scale)<1e-7);assert.ok(foot[1]>=heightAt(foot[0],foot[2])-1e-9);gaitCases++;
  }
 }
}
console.log('CAM01d9 SHARED_GAIT_MATH_PASS '+JSON.stringify({cases,gaitCases,unreachableRejected:true,ambiguousKneeRejected:true,inputsUnchanged:true,actualModelIntegration:false}));
