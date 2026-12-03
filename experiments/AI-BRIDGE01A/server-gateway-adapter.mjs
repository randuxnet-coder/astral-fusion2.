import {validateGatewayRequest,validateGatewayResponse} from './gateway-mock.mjs';

const disabled=reason=>Object.freeze({ok:false,reason,executionEnabled:false});
const safeEnv=env=>env?.ASTRAL_AI_GATEWAY_ENABLED==='true'&&env?.ASTRAL_AI_LIVE_APPROVED==='true';
const isAbort=signal=>signal?.aborted===true;

// Context resolvers are trusted server code, but must not hold a request open forever.
async function boundedContext(resolveContext,signal){
 let timer,abortHandler;
 const interrupted=new Promise(resolve=>{
  abortHandler=()=>resolve({ok:false,reason:'request-cancelled'});
  signal?.addEventListener?.('abort',abortHandler,{once:true});
  timer=setTimeout(()=>resolve({ok:false,reason:'request-timeout'}),5000);
 });
 const work=Promise.resolve().then(()=>resolveContext({signal}))
  .then(value=>({ok:true,value}),()=>({ok:false,reason:'context-unavailable'}));
 try{return await Promise.race([work,interrupted]);}
 finally{clearTimeout(timer);signal?.removeEventListener?.('abort',abortHandler);}
}

export function createServerGateway({env=process.env,resolveContext,provider=null,logger=()=>{}}={}){
 if(typeof resolveContext!=='function')throw new TypeError('resolveContext is required');
 if(typeof logger!=='function')throw new TypeError('logger must be a function');
 return Object.freeze({async respond(raw,{consent=false,signal}={}){
  if(typeof raw!=='string'||raw.length>4096)return disabled('request-size');
  if(isAbort(signal))return disabled('request-cancelled');
  // Two independent server gates plus explicit, request-scoped user consent.
  if(!safeEnv(env)||consent!==true)return disabled('gateway-disabled');
  if(typeof provider!=='function')return disabled('provider-unavailable');
  const initial=await boundedContext(resolveContext,signal);
  if(!initial.ok)return disabled(initial.reason);
  const context=initial.value;
  if(isAbort(signal))return disabled('request-cancelled');
  const request=validateGatewayRequest(raw,context);
  if(!request.ok)return request;
  const controller=new AbortController();
  const abort=()=>controller.abort();
  signal?.addEventListener?.('abort',abort,{once:true});
  const timeout=Math.min(Math.max(request.timeoutMs,100),5000);
  let timedOut=false;
  const timer=setTimeout(()=>{timedOut=true;controller.abort();},timeout);
  const interrupted=new Promise((_,reject)=>controller.signal.addEventListener('abort',()=>reject(new Error('aborted')),{once:true}));
  try{
   const response=await Promise.race([Promise.resolve().then(()=>provider(Object.freeze({
    requestId:request.requestId,task:'create-primitive',project:request.project,
    revision:request.revision,kind:request.kind,allowedOperations:Object.freeze(['shape.create']),
    maxCostMicros:0,signal:controller.signal
   }))),interrupted]);
   if(isAbort(signal)||controller.signal.aborted)return disabled('request-cancelled');
   const checked=validateGatewayResponse(response,request);
   if(!checked.ok)return checked;
   const refreshed=await boundedContext(resolveContext,signal);
   if(!refreshed.ok)return disabled(refreshed.reason);
   const latest=refreshed.value;
   if(isAbort(signal)||controller.signal.aborted)return disabled('request-cancelled');
   if(latest?.project!==request.project||latest?.revision!==request.revision||
      latest?.ok!==true||latest?.executionEnabled!==false)return disabled('context-changed');
   return checked;
  }catch(error){
   try{logger(Object.freeze({event:'astral_ai_gateway_error',requestId:request.requestId,
    code:timedOut?'timeout':controller.signal.aborted?'cancelled':'provider-error'}));}catch{}
   return disabled(timedOut?'request-timeout':controller.signal.aborted?'request-cancelled':'provider-error');
  }finally{
   clearTimeout(timer);
   signal?.removeEventListener?.('abort',abort);
  }
 }});
}
