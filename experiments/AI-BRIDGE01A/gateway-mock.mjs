import {validateDraft} from './parameter-draft.mjs';

const REQUEST_SCHEMA='astral.ai.request.v1';
const RESPONSE_SCHEMA='astral.ai.response.v1';
const DRAFT_SCHEMA='astral.tool.draft.0.1';
const SHAPES=Object.freeze(['line','circle','plane','cube','sphere','cylinder','cone']);
const fail=reason=>Object.freeze({ok:false,reason,executionEnabled:false});
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
const exact=(v,keys)=>plain(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const freeze=v=>{if(v&&typeof v==='object'&&!Object.isFrozen(v)){Object.values(v).forEach(freeze);Object.freeze(v);}return v;};
const validId=v=>typeof v==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_-]{7,63}$/.test(v);
const validProject=v=>typeof v==='string'&&/^[a-z0-9-]{5,44}$/.test(v);
const validRevision=v=>typeof v==='string'&&/^native-packet-1:[0-9a-f]{64}$/.test(v);
const validNativeContext=c=>c?.ok===true&&c.executionEnabled===false&&validProject(c.project)&&validRevision(c.revision);

export function validateGatewayRequest(raw,context){
 if(typeof raw!=='string'||raw.length>4096)return fail('request-size');
 let r;try{r=JSON.parse(raw);}catch{return fail('request-json');}
 if(!exact(r,['schema','requestId','task','context','allowedOperations','intent','timeoutMs'])||
    r.schema!==REQUEST_SCHEMA||!validId(r.requestId)||r.task!=='create-primitive'||
    !exact(r.context,['project','revision'])||!validProject(r.context.project)||
    !validRevision(r.context.revision)||
    !Array.isArray(r.allowedOperations)||r.allowedOperations.length!==1||
    r.allowedOperations[0]!=='shape.create'||!exact(r.intent,['kind'])||
    !SHAPES.includes(r.intent.kind)||!Number.isSafeInteger(r.timeoutMs)||
    r.timeoutMs<100||r.timeoutMs>5000)return fail('request-contract');
 if(!validNativeContext(context)||r.context.project!==context.project||
    r.context.revision!==context.revision)return fail('request-context');
 return Object.freeze({ok:true,requestId:r.requestId,project:context.project,
  revision:context.revision,kind:r.intent.kind,timeoutMs:r.timeoutMs,executionEnabled:false});
}

export function validateGatewayResponse(response,request){
 if(!request?.ok||!exact(response,['schema','requestId','status','proposals','warnings','resourceEstimate'])||
    response.schema!==RESPONSE_SCHEMA||response.requestId!==request.requestId||
    response.status!=='proposed'||!Array.isArray(response.proposals)||response.proposals.length!==1||
    !Array.isArray(response.warnings)||response.warnings.length>8||
    !response.warnings.every(w=>typeof w==='string'&&w.length<=160)||
    !exact(response.resourceEstimate,['commands','geometryUnits','externalCalls','costMicros'])||
    response.resourceEstimate.commands!==1||response.resourceEstimate.geometryUnits!==1||
    response.resourceEstimate.externalCalls!==0||response.resourceEstimate.costMicros!==0)
  return fail('response-contract');
 const proposal=response.proposals[0];
 if(!exact(proposal,['draft','reason'])||proposal.reason!=='Deterministic local mock; no external model.'||
    !exact(proposal.draft,['schema','project','revision','steps'])||
    proposal.draft.schema!==DRAFT_SCHEMA||proposal.draft.project!==request.project||
    proposal.draft.revision!==request.revision||!Array.isArray(proposal.draft.steps)||
    proposal.draft.steps.length!==1)return fail('response-proposal');
 const checked=validateDraft(JSON.stringify(proposal.draft),
  {project:request.project,revision:request.revision,targets:[]},{nativeRevision:true});
 const step=proposal.draft.steps[0];
 if(!checked.ok||step.operation!=='shape.create'||step.params?.kind!==request.kind)
  return fail('response-admission');
 return freeze({ok:true,requestId:request.requestId,draft:proposal.draft,
  proposal:Object.freeze({id:step.id,operation:step.operation,params:Object.freeze({kind:step.params.kind})}),
  warnings:Object.freeze([...response.warnings]),resourceEstimate:freeze({...response.resourceEstimate}),
  executionEnabled:false});
}

export function createLocalGateway({readContext}){
 if(typeof readContext!=='function')throw new TypeError('readContext must be a function');
 async function respond(raw,options={}){
  const signal=options?.signal;
  if(signal!==undefined&&(!signal||typeof signal.aborted!=='boolean'))return fail('request-cancelled');
  if(signal?.aborted)return fail('request-cancelled');
  let context;try{context=await readContext();}catch{return fail('context-unavailable');}
  if(signal?.aborted)return fail('request-cancelled');
  const request=validateGatewayRequest(raw,context);
  if(!request.ok)return request;
  const draft={schema:DRAFT_SCHEMA,project:request.project,revision:request.revision,
   steps:[{id:'local-mock',operation:'shape.create',dependsOn:[],params:{kind:request.kind}}]};
  const response={schema:RESPONSE_SCHEMA,requestId:request.requestId,status:'proposed',
   proposals:[{draft,reason:'Deterministic local mock; no external model.'}],warnings:[],
   resourceEstimate:{commands:1,geometryUnits:1,externalCalls:0,costMicros:0}};
  const checked=validateGatewayResponse(response,request);
  if(!checked.ok)return checked;
  let latest;try{latest=await readContext();}catch{return fail('context-unavailable');}
  if(signal?.aborted)return fail('request-cancelled');
  if(!validNativeContext(latest)||latest.project!==request.project||latest.revision!==request.revision)
   return fail('context-changed');
  return checked;
 }
 return Object.freeze({respond});
}

export const gatewaySchemas=Object.freeze({request:REQUEST_SCHEMA,response:RESPONSE_SCHEMA,
 draft:DRAFT_SCHEMA,allowedOperations:Object.freeze(['shape.create']),shapes:SHAPES});
