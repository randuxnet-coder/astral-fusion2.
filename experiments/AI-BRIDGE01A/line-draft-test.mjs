import assert from 'node:assert/strict';
import {lineScaleValid,readLineSource} from './line-draft.mjs';
const a={_b13cUID:'3dabc-1',points:[[0,.1,0],[1,.2,0]],_b13c7:{anchor:true}};
const before=JSON.stringify(a);
const source=readLineSource([a],0);
assert.deepEqual(source,{uid:a._b13cUID,points:a.points});
assert.notEqual(source.points,a.points);
assert.notEqual(source.points[0],a.points[0]);
assert.throws(()=>{source.points[0][0]=42;},TypeError);
assert.equal(JSON.stringify(a),before);
assert.deepEqual(readLineSource([a],-1,source.uid),source);
assert.equal(readLineSource([a,{...a}],0),null);
assert.equal(readLineSource([{...a,_b13cUID:undefined}],0),null);
assert.equal(readLineSource([a],1),null);
assert.equal(readLineSource([a],0,'3dabc-0'),null);
for(const patch of [{_n3:'n3-g'},{shape:'cube'},{_b13cLink:{}},{_b13c8Link:{}},
 {points:[[0,0,0],[Infinity,0,0]]},{points:[[0,0,0],[1001,0,0]]},
 {points:[[0,0,0],[0,0,0]]},{edges:[[0,1],[1,0]]}])
 assert.equal(readLineSource([{...a,...patch}],0),null);
for(const valid of [.25,1,1.5,2])assert.equal(lineScaleValid(valid),true);
for(const bad of [.249,2.001,NaN,'1',Infinity])assert.equal(lineScaleValid(bad),false);
console.log('Native read-only line draft PASS');
