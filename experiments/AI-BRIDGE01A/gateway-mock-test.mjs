import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createLocalGateway,gatewaySchemas,validateGatewayRequest,validateGatewayResponse} from './gateway-mock.mjs';

const revision='native-packet-1:'+'a'.repeat(64);
let context={ok:true,executionEnabled:false,project:'project-a',revision};
const gateway=createLocalGateway({readContext:async()=>context});
const request={schema:gatewaySchemas.request,requestId:'request-0001',task:'create-primitive',
 context:{project:'project-a',revision},allowedOperations:['shape.create'],intent:{kind:'cube'},timeoutMs:1000};
const raw=JSON.stringify(request);
const first=await gateway.respond(raw),second=await gateway.respond(raw);
assert.deepEqual(first,second,'mock is deterministic');
assert.equal(first.ok,true);
assert.equal(first.executionEnabled,false);
assert.deepEqual(first.proposal,{id:'local-mock',operation:'shape.create',params:{kind:'cube'}});
assert.deepEqual(first.resourceEstimate,{commands:1,geometryUnits:1,externalCalls:0,costMicros:0});
assert.equal(Object.hasOwn(gateway,'execute'),false);
assert.throws(()=>{first.draft.steps[0].params.kind='sphere';},TypeError);
assert.equal((await gateway.respond('{')).reason,'request-json');
assert.equal((await gateway.respond(' '.repeat(4097))).reason,'request-size');
const bad=async edit=>{const value=structuredClone(request);edit(value);return gateway.respond(JSON.stringify(value));};
for(const edit of [
 r=>r.schema='astral.ai.request.v0',
 r=>delete r.requestId,
 r=>r.extra='not-allowed',
 r=>r.task='run-code',
 r=>r.context.project='project-b',
 r=>r.context.revision='bad-revision',
 r=>r.allowedOperations=['shape.create','project.clear'],
 r=>r.allowedOperations=['project.clear'],
 r=>r.intent.kind='unknown',
 r=>r.intent.script='alert(1)',
 r=>r.timeoutMs=99,
 r=>r.timeoutMs=5001,
 r=>r.timeoutMs=1.5
])assert.equal((await bad(edit)).ok,false);
for(const shape of gatewaySchemas.shapes){
 const result=await gateway.respond(JSON.stringify({...request,intent:{kind:shape}}));
 assert.equal(result.ok,true,shape);
 assert.equal(result.proposal.params.kind,shape);
}
for(const next of [
 {...context,ok:false},{...context,executionEnabled:true},{...context,revision:'native-packet-1:'+'b'.repeat(64)},
 {...context,project:'project-b'},null
]){
 context=next;
 assert.equal((await gateway.respond(raw)).ok,false);
}
context={ok:true,executionEnabled:false,project:'project-a',revision};
const req=validateGatewayRequest(raw,context);
const response={schema:gatewaySchemas.response,requestId:req.requestId,status:'proposed',
 proposals:[{draft:{schema:gatewaySchemas.draft,project:'project-a',revision,
 steps:[{id:'x',operation:'shape.create',dependsOn:[],params:{kind:'cube'}}]},
 reason:'Deterministic local mock; no external model.'}],warnings:[],
 resourceEstimate:{commands:1,geometryUnits:1,externalCalls:0,costMicros:0}};
assert.equal(validateGatewayResponse(response,req).ok,true);
for(const edit of [
 r=>r.schema='unknown',r=>r.requestId='request-0002',r=>r.status='accepted',
 r=>r.proposals.push(r.proposals[0]),r=>r.warnings.push('x'.repeat(161)),
 r=>r.resourceEstimate.externalCalls=1,r=>r.resourceEstimate.costMicros=1,
 r=>r.proposals[0].draft.steps[0].params.kind='unknown',
 r=>r.proposals[0].draft.steps[0].params.script='x'
]){
 const forged=structuredClone(response);edit(forged);
 assert.equal(validateGatewayResponse(forged,req).ok,false);
}
let reads=0;
const stale=createLocalGateway({readContext:async()=>++reads===1?context:{...context,revision:'native-packet-1:'+'c'.repeat(64)}});
assert.equal((await stale.respond(raw)).reason,'context-changed');
// Abort before the first context read resolves: no proposal may escape.
let releaseFirst,enteredFirst;
const firstGate=new Promise(resolve=>releaseFirst=resolve);
const firstEntered=new Promise(resolve=>enteredFirst=resolve);
const firstAbortGateway=createLocalGateway({readContext:async()=>{enteredFirst();await firstGate;return context;}});
const firstController=new AbortController();
const firstPending=firstAbortGateway.respond(raw,{signal:firstController.signal});
await firstEntered;firstController.abort();releaseFirst();
assert.equal((await firstPending).reason,'request-cancelled');

// Abort while the post-proposal context recheck is pending.
let readsDuringSecond=0,releaseSecond,enteredSecond;
const secondGate=new Promise(resolve=>releaseSecond=resolve);
const secondEntered=new Promise(resolve=>enteredSecond=resolve);
const secondAbortGateway=createLocalGateway({readContext:async()=>{
 readsDuringSecond++;
 if(readsDuringSecond===2){enteredSecond();await secondGate;}
 return context;
}});
const secondController=new AbortController();
const secondPending=secondAbortGateway.respond(raw,{signal:secondController.signal});
await secondEntered;secondController.abort();releaseSecond();
assert.equal((await secondPending).reason,'request-cancelled');

const alreadyAborted=new AbortController();alreadyAborted.abort();
assert.equal((await gateway.respond(raw,{signal:alreadyAborted.signal})).reason,'request-cancelled');
assert.equal((await gateway.respond(raw,{signal:{}})).reason,'request-cancelled');

const implementation=readFileSync(fileURLToPath(new URL('./gateway-mock.mjs',import.meta.url)),'utf8');
for(const token of ['fetch(','XMLHttpRequest','WebSocket','EventSource','http://','https://'])
 assert.equal(implementation.includes(token),false,'local mock must not contain '+token);
console.log('AI-BRIDGE01E native-revision gateway mock, bounded contract, deterministic response, stale-context rejection and no-network checks PASS');
