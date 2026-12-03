import assert from 'node:assert/strict';
import {createServerGateway} from './server-gateway-adapter.mjs';
import {gatewaySchemas} from './gateway-mock.mjs';
import route from '../../api/astral-ai-gateway.js';

const revision='native-packet-1:'+'a'.repeat(64);
const context={ok:true,executionEnabled:false,project:'project-a',revision};
const raw=JSON.stringify({schema:gatewaySchemas.request,requestId:'request-0001',
 task:'create-primitive',context:{project:'project-a',revision},
 allowedOperations:['shape.create'],intent:{kind:'cube'},timeoutMs:1000});
let providerCalls=0,contextReads=0;
const provider=async req=>{
 providerCalls++;
 assert.equal(req.maxCostMicros,0);
 assert.equal(req.signal.aborted,false);
 return {schema:gatewaySchemas.response,requestId:req.requestId,status:'proposed',
  proposals:[{draft:{schema:gatewaySchemas.draft,project:req.project,revision:req.revision,
   steps:[{id:'local-mock',operation:'shape.create',dependsOn:[],params:{kind:req.kind}}]},
   reason:'Deterministic local mock; no external model.'}],
  warnings:[],resourceEstimate:{commands:1,geometryUnits:1,externalCalls:0,costMicros:0}};
};
const resolveContext=async()=>{contextReads++;return context;};
const closed=createServerGateway({env:{},resolveContext,provider});
assert.equal((await closed.respond(raw,{consent:true})).reason,'gateway-disabled');
assert.equal(providerCalls,0);
const missingConsent=createServerGateway({env:{ASTRAL_AI_GATEWAY_ENABLED:'true',ASTRAL_AI_LIVE_APPROVED:'true'},resolveContext,provider});
assert.equal((await missingConsent.respond(raw)).reason,'gateway-disabled');
assert.equal(providerCalls,0);
const open=createServerGateway({env:{ASTRAL_AI_GATEWAY_ENABLED:'true',ASTRAL_AI_LIVE_APPROVED:'true'},resolveContext,provider});
const result=await open.respond(raw,{consent:true});
assert.equal(result.ok,true);
assert.equal(result.executionEnabled,false);
assert.equal(providerCalls,1);
assert.equal(contextReads,2);
// A stalled server-side project resolver must also be cancellable, not just the provider.
let resolverSignal;
const resolverAbort=new AbortController();
const stalledContext=createServerGateway({env:{ASTRAL_AI_GATEWAY_ENABLED:'true',ASTRAL_AI_LIVE_APPROVED:'true'},
 resolveContext:({signal})=>{resolverSignal=signal;return new Promise(()=>{});},provider});
const pendingContext=stalledContext.respond(raw,{consent:true,signal:resolverAbort.signal});
await new Promise(resolve=>setTimeout(resolve,0));
resolverAbort.abort();
assert.equal((await pendingContext).reason,'request-cancelled');
assert.equal(resolverSignal.aborted,false); // resolver receives the caller signal, not a mutable provider controller
const forgedRaw=JSON.stringify({...JSON.parse(raw),context:{project:'project-attacker',
 revision:'native-packet-1:'+'b'.repeat(64)}});
const callsBeforeForgery=providerCalls;
assert.equal((await open.respond(forgedRaw,{consent:true})).reason,'request-context');
assert.equal(providerCalls,callsBeforeForgery);
const noRevision=createServerGateway({env:{ASTRAL_AI_GATEWAY_ENABLED:'true',ASTRAL_AI_LIVE_APPROVED:'true'},
 resolveContext:async()=>({ok:true,executionEnabled:false,project:'project-a',revision:null}),provider});
assert.equal((await noRevision.respond(raw,{consent:true})).reason,'request-context');
assert.equal(providerCalls,callsBeforeForgery);
assert.equal((await open.respond('x'.repeat(4097),{consent:true})).reason,'request-size');
assert.equal(providerCalls,1);
const noProvider=createServerGateway({env:{ASTRAL_AI_GATEWAY_ENABLED:'true',ASTRAL_AI_LIVE_APPROVED:'true'},resolveContext});
assert.equal((await noProvider.respond(raw,{consent:true})).reason,'provider-unavailable');
let staleReads=0;
const stale=createServerGateway({env:{ASTRAL_AI_GATEWAY_ENABLED:'true',ASTRAL_AI_LIVE_APPROVED:'true'},resolveContext:async()=>++staleReads===1?context:{...context,revision:'native-packet-1:'+'b'.repeat(64)},provider});
assert.equal((await stale.respond(raw,{consent:true})).reason,'context-changed');
let logged=[];
const broken=createServerGateway({env:{ASTRAL_AI_GATEWAY_ENABLED:'true',ASTRAL_AI_LIVE_APPROVED:'true'},resolveContext,
 provider:async()=>{throw Error('sensitive provider detail');},logger:e=>logged.push(e)});
assert.equal((await broken.respond(raw,{consent:true})).reason,'provider-error');
assert.deepEqual(Object.keys(logged[0]).sort(),['code','event','requestId']);
assert.equal(JSON.stringify(logged).includes('sensitive'),false);
const abort=new AbortController();abort.abort();
assert.equal((await open.respond(raw,{consent:true,signal:abort.signal})).reason,'request-cancelled');
const timeoutGateway=createServerGateway({env:{ASTRAL_AI_GATEWAY_ENABLED:'true',ASTRAL_AI_LIVE_APPROVED:'true'},
 resolveContext,provider:async()=>new Promise(()=>{})});
const shortRaw=JSON.stringify({...JSON.parse(raw),timeoutMs:100});
assert.equal((await timeoutGateway.respond(shortRaw,{consent:true})).reason,'request-timeout');
function responseStub(){return {headers:{},status:0,body:'',setHeader(k,v){this.headers[k]=v;},
 writeHead(status,headers){this.status=status;Object.assign(this.headers,headers);},
 end(body){this.body=String(body??'');}};}
const httpClosed=responseStub();
await route({method:'POST',headers:{'content-type':'application/json','x-astral-ai-consent':'true'},body:raw},httpClosed);
assert.equal(httpClosed.status,503);
assert.equal(JSON.parse(httpClosed.body).error,'gateway-disabled');
assert.equal(httpClosed.headers['Cache-Control'],'no-store, max-age=0');
const httpMethod=responseStub();
await route({method:'GET',headers:{}},httpMethod);
assert.equal(httpMethod.status,405);
assert.equal(httpMethod.headers.Allow,'POST');
const httpSize=responseStub();
await route({method:'POST',headers:{'content-type':'application/json','content-length':'4097'},body:raw},httpSize);
assert.equal(httpSize.status,413);
const httpType=responseStub();
await route({method:'POST',headers:{'content-type':'text/plain'},body:raw},httpType);
assert.equal(httpType.status,415);
console.log('E2 server adapter: default closed, dual server gates, explicit consent, bounded contract, zero-cost local provider, context recheck, timeout, metadata-only logging and disabled HTTP route PASS');
