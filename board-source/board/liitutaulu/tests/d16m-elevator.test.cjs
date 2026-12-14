'use strict';
const assert=require('node:assert/strict');
global.window=global;
require('../d16m-elevator.js');
const api=global.AstralElevatorD16M;
assert.equal(api.version,'D16M');
assert.deepEqual(api.floors,[-0.79,0,0.79]);
const model=api.createModel([3,2,4]);
assert.ok(model.shaft.length>=5);
assert.ok(model.cabin.length>=7);
assert.equal(model.dimensions.height,0.66);
let prompts=0,arrivals=0,lastFrame=null;
const lift=api.createController({
 onPrompt:p=>{prompts++;assert.equal(p.floors.length,3);},
 onArrive:s=>{arrivals++;assert.equal(s.floor,2);},
 onFrame:s=>{lastFrame=s;}
});
assert.equal(lift.status().state,'doors-open');
assert.equal(lift.call('wizard').needsFloor,true);
assert.equal(prompts,1);
assert.equal(lift.selectFloor(2,'wizard').ok,true);
assert.equal(lift.status().state,'doors-closing');
for(let i=0;i<80;i++)lift.step(.05);
assert.equal(lift.status().floor,2);
assert.equal(lift.status().state,'doors-open');
assert.equal(lift.status().doorOpen,1);
assert.equal(lift.status().cabinY,0.79);
assert.equal(arrivals,1);
assert.equal(lastFrame.rider,'wizard');
assert.equal(lift.selectFloor(3).reason,'invalid-floor');
assert.equal(lift.selectFloor(0).ok,true);
assert.equal(lift.selectFloor(1).reason,'busy');
console.log('D16M PASS: XYZ model, 3 stops, floor prompt, door sequence, travel, rider state, bounds');
