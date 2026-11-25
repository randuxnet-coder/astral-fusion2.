import assert from 'node:assert/strict';
import {compileRig} from '../ANIM01b/rig.mjs';
import {createJointEditor} from './joint-editor.mjs';
const rig=compileRig({joints:[
 {id:'root',parent:null,type:'fixed',offset:[0,0,0]},
 {id:'shoulder',parent:'root',type:'ball',offset:[0,1,0],limits:[[-1,1],[-2,2],[-3,3]]},
 {id:'elbow',parent:'shoulder',type:'hinge',offset:[0,-1,0],axis:[1,0,0],limits:[0,2]},
 {id:'fork',parent:'root',type:'slide',offset:[0,0,1],axis:[0,1,0],limits:[0,.3]},
 {id:'wheel',parent:'fork',type:'spin',offset:[0,-1,0],axis:[1,0,0]}]});
let passed=0;const test=(n,fn)=>{fn();passed++;console.log('PASS '+n);};const fresh=()=>createJointEditor(rig);
test('touch selection and type-specific controls',()=>{const e=fresh();assert.ok(e.select('shoulder'));assert.deepEqual(e.controls().channels,['x','y','z']);assert.ok(e.select('fork'));assert.equal(e.controls().unit,'scene-units');assert.ok(e.select('wheel'));assert.ok(e.controls().continuous);});
test('fixed joint not editable',()=>{const e=fresh();assert.ok(e.select('root'));assert.equal(e.begin(),false);});
test('preview remains separate until commit',()=>{const e=fresh();e.select('shoulder');e.begin();assert.ok(e.update(.8,'x'));assert.deepEqual(e.state().committed.shoulder,[0,0,0]);assert.deepEqual(e.state().values.shoulder,[.8,0,0]);assert.ok(e.commit());assert.deepEqual(e.state().committed.shoulder,[.8,0,0]);});
test('second finger preserves selected joint and draft',()=>{const e=fresh();e.select('elbow');e.begin();e.update(.7);const before=e.state();assert.ok(e.cameraStart());assert.equal(e.update(1.4),false);assert.equal(e.select('wheel'),false);assert.equal(e.commit(),false);assert.deepEqual(e.state().values,before.values);assert.ok(e.cameraEnd());assert.equal(e.update(1.4),false);assert.ok(e.resume());assert.ok(e.update(.9));assert.ok(e.commit());assert.equal(e.state().selected,'elbow');assert.equal(e.state().committed.elbow,.9);});
test('one edit remains one undo after camera detour',()=>{const e=fresh();e.select('elbow');e.begin();e.update(.3);e.cameraStart();e.cameraEnd();e.resume();e.update(1);e.commit();assert.ok(e.undo());assert.equal(e.state().committed.elbow,0);assert.equal(e.state().canUndo,false);assert.ok(e.redo());assert.equal(e.state().committed.elbow,1);});
test('cancel after interrupted gesture leaves original',()=>{const e=fresh();e.select('elbow');e.begin();e.update(1);e.cameraStart();assert.ok(e.cancel());assert.equal(e.state().committed.elbow,0);assert.equal(e.state().selected,'elbow');assert.equal(e.state().canUndo,false);});
test('clamps hinge and slide; spin retains full rotations',()=>{const e=fresh();for(const [id,value,want] of [['elbow',9,2],['fork',1,.3],['wheel',20*Math.PI,20*Math.PI]]){e.select(id);e.begin();assert.ok(e.update(value));e.commit();assert.equal(e.state().committed[id],want);}});
test('invalid inputs leave current draft unchanged',()=>{const e=fresh();e.select('shoulder');e.begin();const s=e.state();for(const [v,a] of [[NaN,'x'],[1,'q'],[[1,NaN,0],undefined]])assert.equal(e.update(v,a),false);assert.deepEqual(e.state(),s);});
test('one actor does not change another',()=>{const a=fresh(),b=fresh();a.select('elbow');a.begin();a.update(1);a.commit();assert.equal(b.state().committed.elbow,0);});
test('no-op commit does not create undo',()=>{const e=fresh();e.select('wheel');e.begin();e.update(0);e.commit();assert.equal(e.state().canUndo,false);});
test('new edit clears redo',()=>{const e=fresh();e.select('wheel');e.begin();e.update(1);e.commit();e.undo();e.begin();e.update(2);e.commit();assert.equal(e.state().canRedo,false);});
test('snapshots cannot modify live state',()=>{const e=fresh();const s=e.state();s.committed.shoulder[0]=99;assert.equal(e.state().committed.shoulder[0],0);});
test('history bounded',()=>{const e=createJointEditor(rig,{maxHistory:2});e.select('wheel');for(let i=1;i<=3;i++){e.begin();e.update(i);e.commit();}assert.ok(e.undo());assert.ok(e.undo());assert.equal(e.undo(),false);assert.equal(e.state().committed.wheel,1);});
console.log('ANIM01c PASS '+JSON.stringify({scenarios:passed,scope:'pure mobile gesture transaction controller; browser pointer routing and UI not implemented'}));
