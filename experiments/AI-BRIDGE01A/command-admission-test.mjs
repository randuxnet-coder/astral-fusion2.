import assert from 'node:assert/strict';
import {createCommandAdmission} from './command-admission.mjs';
let context={ok:true,project:'project-a',revision:4,executionEnabled:false,owners:[]};
const initial={...context};
const gate=createCommandAdmission(()=>context);
const packet={schema:'astral.tool.draft.0.1',project:'project-a',revision:4,steps:[{id:'a',operation:'shape.create',dependsOn:[],params:{kind:'line'}}]};
const raw=JSON.stringify(packet);
const valid=gate.inspect(raw);
assert.deepEqual(valid,{ok:true,executionEnabled:false,project:'project-a',revision:4,step:{id:'a',operation:'shape.create',params:{kind:'line'}}});
assert.throws(()=>{valid.step.params.kind='cube';},TypeError);
assert.equal(Object.hasOwn(gate,'execute'),false);
assert.deepEqual(context,initial);
assert.equal(gate.inspect('{').ok,false);
assert.equal(gate.inspect(' '.repeat(4097)).reason,'input-size');
assert.equal(gate.inspect(packet).reason,'input-size');
for(const change of [
 p=>{p.project='project-b';},p=>{p.revision=3;},p=>{p.executionEnabled=true;},
 p=>{p.steps[0].params.script='alert(1)';},p=>{p.steps[0].operation='project.clear';},
 p=>{p.steps[0].dependsOn=['a'];},p=>{p.steps.push({...p.steps[0],id:'b'});},
 p=>{p.steps[0].params.kind='unknown';}
]){
 const draft=structuredClone(packet);change(draft);
 const result=gate.inspect(JSON.stringify(draft));
 assert.equal(result.ok,false);assert.equal(result.executionEnabled,false);
}
for(const bad of [{...initial,revision:null},{...initial,ok:false},{...initial,executionEnabled:true},{...initial,revision:NaN},null]){
 context=bad;assert.equal(gate.inspect(raw).reason,'context-unavailable');
}
context=initial;
let reads=0;
assert.equal(createCommandAdmission(()=>++reads===1?initial:{...initial,revision:5}).inspect(raw).reason,'context-changed');
assert.equal(createCommandAdmission(()=>{throw Error('busy');}).inspect(raw).reason,'context-unavailable');
assert.equal(gate.inspect(raw).ok,true);
console.log('B1 isolated admission, existing parameter schema, trusted revision, stale context, bounded operation and no execution PASS');
