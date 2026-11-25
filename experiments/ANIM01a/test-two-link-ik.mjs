import assert from 'node:assert/strict';
import {solveTwoLink,planLineLimb} from './two-link-ik.mjs';
const norm=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(v,s)=>v.map(x=>x*s);
const near=(a,b,eps)=>assert.ok(Math.abs(a-b)<=eps,`${a} != ${b}; tolerance ${eps}`);
let cases=0;
for(const s of [.001,1,1000])for(const ratio of [.5,1,2])for(const dir of [[1,0,0],[0,1,0],[0,0,1],[0,-1,0],[1/Math.sqrt(3),1/Math.sqrt(3),1/Math.sqrt(3)]]){
  const root=[2*s,-3*s,4*s],knee=add(root,[0,s,0]),end=add(knee,[ratio*s,0,0]);
  const lo=Math.abs(1-ratio)*s,hi=(1+ratio)*s;
  for(const d of [0,lo*.5,lo+(hi-lo)*.5,hi,hi*2]){
    const target=add(root,mul(dir,d)),input={root,knee,end,target,pole:add(root,[0,0,s])},before=JSON.stringify(input);
    const result=solveTwoLink(input);assert.ok(result);assert.equal(JSON.stringify(input),before);
    const eps=s*1e-6;
    near(norm(result.root,result.knee),s,eps);
    near(norm(result.knee,result.end),ratio*s,eps);
    near(norm(root,result.end),Math.max(lo,Math.min(hi,d)),eps);
    near(norm(result.end,target),Math.abs(d-Math.max(lo,Math.min(hi,d))),eps);
    if(d>hi+eps)assert.equal(result.reach,'far');
    if(d<lo-eps)assert.equal(result.reach,'near');
    cases++;
  }
}
const v={root:[0,0,0],knee:[0,1,0],end:[0,2,0],target:[0,1,0],pole:[0,3,0]};
const fallback=solveTwoLink(v);assert.ok(fallback);assert.equal(fallback.bendSource,'fallback');near(norm(fallback.knee,fallback.root),1,1e-9);near(norm(fallback.knee,fallback.end),1,1e-9);
assert.deepEqual(solveTwoLink(v),fallback);
assert.equal(solveTwoLink({...v,target:[NaN,0,0]}),null);
assert.equal(solveTwoLink({...v,knee:[0,0,0]}),null);
assert.equal(solveTwoLink({...v,pole:[0,0,Infinity]}),null);
const folded=solveTwoLink({...v,target:[0,0,0]});assert.ok(folded);near(norm(folded.root,folded.end),0,1e-9);near(norm(folded.knee,folded.end),1,1e-9);
for(const t of [[0,-9,0],[2,1,3],[0,0,0]]){
 const a={upper:[[0,0,0],[0,-1,0]],lower:[[0,-1,0],[0,-2,0]],foot:[t,add(t,[.3,0,0]),add(t,[0,.1,.2])],target:t,root:[0,0,0],pole:[0,0,1]};
 const before=JSON.stringify(a),r=planLineLimb(a);assert.ok(r);assert.equal(JSON.stringify(a),before);
 assert.deepEqual(r.upper[1],r.lower[0]);near(norm(...r.upper),1,1e-9);near(norm(...r.lower),1,1e-9);
 near(norm(r.foot[0],r.lower[1]),0,1e-9);near(norm(r.foot[0],r.foot[1]),.3,1e-9);near(norm(r.foot[0],r.foot[2]),Math.hypot(.1,.2),1e-9);
}
assert.equal(planLineLimb({upper:[[0,0,0],[0,1,0]],lower:[[0,5,0],[0,6,0]],foot:[[0,1,0]],root:[0,0,0],target:[0,1,0]}),null);
console.log('ANIM01a PASS '+JSON.stringify({geometryCases:cases,degenerateAndAdapterCases:10,scope:'pure XYZ solver and line-limb proposal; no runtime integration'}));
