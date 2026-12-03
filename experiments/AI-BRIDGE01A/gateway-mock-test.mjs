import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createLocalGateway,gatewaySchemas,validateGatewayRequest,validateGatewayResponse} from './gateway-mock.mjs';
import {createCommandAdmission} from './command-admission.mjs';
let context={ok:true,executionEnabled:false,project:'project-a',revision:7};
const gateway=createLocalGateway({readContext:()=>context});
const request={schema:gatewaySchemas.request,requestId:'request-0001',task:'create-primitive',
 context:{project:'project-a',revision:7},allowedOperations:['shape.create'],intent:{kind:'cube'},timeoutMs:1000};
const raw=JSON.stringify(request);
const first=gateway.respond(raw),second=gateway.respond(raw);
assert.deepEqual(first,second,'mock is deterministic');
assert.equal(first.ok,true);
assert.equal(first.executionEnabled,false);
assert.deepEqual(first.proposal,{id:'local-mock',operation:'shape.create',params:{kind:'cube'}});
assert.deepEqual(first.resourceEstimate,{commands:1,geometryUnits:1,externalCalls:0,costMicros:0});
assert.equal(Object.hasOwn(gateway,'execute'),false);
assert.throws(()=>{first.proposal.params.kind='sphere';},TypeError);
assert.equal(gateway.respond('{').reason,'request-json');
assert.equal(gateway.respond(' '.repeat(4097)).reason,'request-size');
const bad=edit=>{const value=structuredClone(request);edit(value);return gateway.respond(JSON.stringify(value));};
for(const edit of [
 r=>r.schema='astral.ai.request.v0',
 r=>delete r.requestId,
 r=>r.extra='not-allowed',
 r=>r.task='run-code',
 r=>r.context.project='project-b',
 r=>r.context.revision=8,
 r=>r.allowedOperations=['shape.create','project.clear'],
 r=>r.allowedOperations=['project.clear'],
 r=>r.intent.kind='unknown',
 r=>r.intent.script='alert(1)',
 r=>r.timeoutMs=99,
 r=>r.timeoutMs=5001,
 r=>r.timeoutMs=1.5
])assert.equal(bad(edit).ok,false);
for(const shape of gatewaySchemas.shapes){
 const result=gateway.respond(JSON.stringify({...request,intent:{kind:shape}}));
 assert.equal(result.ok,true,shape);
 assert.equal(result.proposal.params.kind,shape);
}
for(const next of [
 {...context,ok:false},{...context,executionEnabled:true},{...context,revision:8},
 {...context,project:'project-b'},null
]){
 context=next;
 assert.equal(gateway.respond(raw).ok,false);
}
context={ok:true,executionEnabled:false,project:'project-a',revision:7};
const req=validateGatewayRequest(raw,context);
const admission=createCommandAdmission(()=>context);
const response={schema:gatewaySchemas.response,requestId:req.requestId,status:'proposed',
 proposals:[{draft:{schema:gatewaySchemas.draft,project:'project-a',revision:7,
 steps:[{id:'x',operation:'shape.create',dependsOn:[],params:{kind:'cube'}}]},
 reason:'Deterministic local mock; no external model.'}],warnings:[],
 resourceEstimate:{commands:1,geometryUnits:1,externalCalls:0,costMicros:0}};
assert.equal(validateGatewayResponse(response,req,admission).ok,true);
for(const edit of [
 r=>r.schema='unknown',r=>r.requestId='request-0002',r=>r.status='accepted',
 r=>r.proposals.push(r.proposals[0]),r=>r.warnings.push('x'.repeat(161)),
 r=>r.resourceEstimate.externalCalls=1,r=>r.resourceEstimate.costMicros=1,
 r=>r.proposals[0].draft.steps[0].params.kind='unknown',
 r=>r.proposals[0].draft.steps[0].params.script='x'
]){
 const forged=structuredClone(response);edit(forged);
 assert.equal(validateGatewayResponse(forged,req,admission).ok,false);
}
assert.equal(validateGatewayResponse(response,req,{inspect:()=>({ok:false})}).ok,false);
const implementation=readFileSync(fileURLToPath(new URL('./gateway-mock.mjs',import.meta.url)),'utf8');
for(const token of ['fetch(','XMLHttpRequest','WebSocket','EventSource','http://','https://'])
 assert.equal(implementation.includes(token),false,'local mock must not contain '+token);
console.log('AI-BRIDGE01E local gateway contract, bounds, deterministic mock, response admission, no-execution and no-network checks PASS');
