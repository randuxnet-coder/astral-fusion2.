import assert from 'node:assert/strict';
import {poseHierarchy} from './joint-hierarchy.mjs';
// Same Rodrigues transform as D07f; production adapter will pass that existing function.
function rotate(q,pivot,a,angle){const s=Math.sin(angle),c=Math.cos(angle),v=q.map((n,i)=>n-pivot[i]);const cross=[a[1]*v[2]-a[2]*v[1],a[2]*v[0]-a[0]*v[2],a[0]*v[1]-a[1]*v[0]];const dot=a.reduce((n,x,i)=>n+x*v[i],0);return v.map((x,i)=>pivot[i]+x*c+cross[i]*s+a[i]*dot*(1-c));}
const near=(a,b)=>a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<1e-8,JSON.stringify([a,b])));
const part=(id,parent,points,limits)=>({sourceId:'actor-'+id,jointRig:{id,parent,pivotIndex:0,...(limits?{limits}:{})},points});
const parts=[part('lower','upper',[[1,0,0],[2,0,0]],{z:[-90,90]}),part('upper',null,[[0,0,0],[1,0,0]]),part('hand','lower',[[2,0,0],[3,0,0]]),part('other',null,[[5,0,0],[6,0,0]])];
const before=JSON.stringify(parts),channel=(id,axis,deg)=>({partId:'actor-'+id,axis,deg});
let r=poseHierarchy(parts,[channel('lower','z',90),channel('upper','z',90)],rotate);assert.ok(r.ok);let m=new Map(r.changes.map(c=>[c.p.jointRig.id,c.points]));
near(m.get('upper')[1],[0,1,0]);near(m.get('lower')[0],[0,1,0]);near(m.get('lower')[1],[-1,1,0]);near(m.get('hand')[0],[-1,1,0]);near(m.get('hand')[1],[-2,1,0]);assert.ok(!m.has('other'));assert.equal(JSON.stringify(parts),before);
// Local X axis rotates with the parent: the child swings out of the parent-rotated plane.
const q=[part('root',null,[[0,0,0],[1,0,0]]),part('child','root',[[1,0,0],[1,1,0]])];r=poseHierarchy(q,[channel('root','z',90),channel('child','x',90)],rotate);assert.ok(r.ok);near(r.changes.find(c=>c.p.sourceId==='actor-child').points[1],[0,1,1]);
// Repeated preview is deterministic, independent of track ordering; zero leaves baseline untouched.
assert.deepEqual(poseHierarchy(parts,[channel('upper','z',90),channel('lower','z',900)],rotate).changes.map(c=>c.points),poseHierarchy(parts,[channel('lower','z',90),channel('upper','z',90)],rotate).changes.map(c=>c.points));
assert.deepEqual(poseHierarchy(parts,[],rotate).changes,[]);
assert.equal(poseHierarchy(parts,[channel('missing','x',1)],rotate).reason,'channel');
assert.equal(poseHierarchy(parts,[channel('upper','x',1),channel('upper','x',2)],rotate).reason,'duplicate-channel');
assert.equal(poseHierarchy([part('a','b',[[0,0,0]]),part('b','a',[[0,0,0]])],[],rotate).reason,'cycle');
assert.equal(poseHierarchy([part('a','b',[[0,0,0]])],[],rotate).reason,'parent');
assert.equal(poseHierarchy([part('a',null,[[0,0,0]]),part('a',null,[[0,0,0]])],[],rotate).reason,'part');
assert.equal(JSON.stringify(parts),before);
console.log('RIG01 PASS explicit hierarchy, inherited XYZ axes, joint limits, deterministic previews, unchanged baseline, invalid graph rejection');

// VIEW-LAYERS01c1a: exact pre-operation local axes from the SAME hierarchy.
const motionParts=[part('motor',null,[[0,0,0],[1,0,0]]),part('arm','motor',[[1,0,0],[1,1,0]],{x:[-30,60]})];
motionParts[1].jointRig.slideLimits={x:[-.2,.4]};
const motionBefore=JSON.stringify(motionParts);
const motorSpin={partId:'actor-motor',kind:'spin',axis:'z',rate:90};
const armSlide={partId:'actor-arm',kind:'slide',axis:'x',distance:.3};
let framed=poseHierarchy(motionParts,[motorSpin,armSlide],rotate,1,true);
assert.ok(framed.ok);
const motorFrame=framed.motionFrames.find(f=>f.sourceId==='actor-motor'),armFrame=framed.motionFrames.find(f=>f.sourceId==='actor-arm');
assert.equal(motorFrame.axes.length,1);assert.equal(motorFrame.axes[0].kind,'spin');assert.equal(motorFrame.axes[0].range,null);assert.equal(motorFrame.axes[0].rate,90);
near(motorFrame.axes[0].direction,[0,0,1]);near(armFrame.axes.find(a=>a.kind==='rotate').direction,[0,1,0]);
const slideFrame=armFrame.axes.find(a=>a.kind==='slide');near(slideFrame.direction,[0,1,0]);assert.deepEqual(slideFrame.range,[-.2,.4]);assert.equal(slideFrame.value,.3);near(armFrame.pivot,[0,1.3,0]);
assert.deepEqual(armFrame.axes.find(a=>a.kind==='rotate').range,[-30,60]);
framed=poseHierarchy(motionParts,[motorSpin,{...armSlide,space:'baseline'}],rotate,1,true);near(framed.motionFrames[1].axes.find(a=>a.kind==='slide').direction,[1,0,0]);near(framed.motionFrames[1].pivot,[.3,1,0]);
assert.equal(JSON.stringify(motionParts),motionBefore);assert.ok(!Object.hasOwn(poseHierarchy(motionParts,[],rotate),'motionFrames'));
console.log('VIEW-LAYERS01c1a PASS exact inherited angular/slide axes, baseline space, limits, rate, current pivot and immutable input');
