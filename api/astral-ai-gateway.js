import {createServerGateway} from '../experiments/AI-BRIDGE01A/server-gateway-adapter.mjs';

// No provider or server-side project resolver is wired in this phase.
// The route is therefore deliberately unavailable even if a preview env is misconfigured.
const gateway=createServerGateway({resolveContext:async()=>null,provider:null});
const reply=(res,status,body)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8',
 'Cache-Control':'no-store, max-age=0','X-Content-Type-Options':'nosniff',
 'Referrer-Policy':'no-referrer'});res.end(JSON.stringify(body));};

export default async function handler(req,res){
 if(String(req.method||'').toUpperCase()!=='POST'){
  res.setHeader('Allow','POST');
  return reply(res,405,{error:'method_not_allowed',executionEnabled:false});
 }
 const declared=Number(req.headers?.['content-length']||0);
 if(Number.isFinite(declared)&&declared>4096)return reply(res,413,{error:'request_too_large',executionEnabled:false});
 const type=String(req.headers?.['content-type']||'').split(';')[0].trim().toLowerCase();
 if(type!=='application/json')return reply(res,415,{error:'content_type_required',executionEnabled:false});
 let raw;
 try{raw=typeof req.body==='string'?req.body:JSON.stringify(req.body??null);}catch{
  return reply(res,400,{error:'invalid_request',executionEnabled:false});
 }
 if(raw.length>4096)return reply(res,413,{error:'request_too_large',executionEnabled:false});
 const result=await gateway.respond(raw,{consent:req.headers?.['x-astral-ai-consent']==='true'});
 if(!result.ok)return reply(res,result.reason==='gateway-disabled'||result.reason==='provider-unavailable'?503:400,
  {error:result.reason,executionEnabled:false});
 return reply(res,200,{schema:'astral.ai.response.v1',requestId:result.requestId,
  status:'proposed',draft:result.draft,warnings:result.warnings,
  resourceEstimate:result.resourceEstimate,executionEnabled:false});
}
