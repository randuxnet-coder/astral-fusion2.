/* Two-level defense for anonymous users:
 * - Vercel WAF rule for /api/rabbit-board POST, configured outside the app.
 * - Per-source (HMAC-hashed, daily) anti-flood counter stored in PRIVATE Blob.
 * A server failure blocks writes; no questions, accounts, cookies, or fingerprinting scripts. */
import {createHmac} from 'node:crypto';
export const MAX_DAILY_PER_SOURCE=8;
export const MIN_INTERVAL_MS=60_000;
const conflict=(e,Class)=>e instanceof Class||/already exists|precondition|conflict/i.test(String(e?.message||''));
export function publicWriteReady(){return process.env.RABBIT_BOARD_WRITES_ENABLED==='true'&&
 process.env.RABBIT_BOARD_WAF_READY==='true'&&
 Boolean(process.env.BLOB_READ_WRITE_TOKEN)&&
 (process.env.RABBIT_BOARD_RATE_SECRET||'').length>=32&&
 (process.env.RABBIT_BOARD_MODERATOR_SECRET||'').length>=32;}
export function sourceAddress(req){
 // Vercel terminates the client connection, and supplies the forwarding header.
 // A WAF rate-limit rule is still mandatory because clients could try spoofed forwarded data.
 const v=req.headers['x-forwarded-for'];const raw=Array.isArray(v)?v[0]:v;
 const first=typeof raw==='string'?raw.split(',')[0].trim():'';
 if(!first||first.length>100||!/^[a-zA-Z0-9.:]+$/.test(first))throw Error('protection_unavailable');
 return first;
}
export function guardPath(day,address,secret){
 const digest=createHmac('sha256',secret).update(day+'\0'+address).digest('hex').slice(0,48);
 // Namespace is outside the year directory used to list daily board history.
 return `rabbit-board/rate/v1/${day}/${digest}.json`;
}
export async function reservePostingSlot(req,day,blob,now=new Date()){
 const secret=process.env.RABBIT_BOARD_RATE_SECRET||'';
 if(secret.length<32)throw Error('protection_unavailable');
 const path=guardPath(day,sourceAddress(req),secret);
 for(let i=0;i<12;i++){
  const old=await blob.get(path,{access:'private',useCache:false});
  let value={count:0,lastAt:0},etag=null;
  if(old){etag=old.blob.etag;value=JSON.parse(await new Response(old.stream).text());}
  if(value.count>=MAX_DAILY_PER_SOURCE||now.getTime()-value.lastAt<MIN_INTERVAL_MS)throw Error('rate_limited');
  const next={version:1,count:value.count+1,lastAt:now.getTime()};
  try{
   await blob.put(path,JSON.stringify(next),{access:'private',contentType:'application/json',cacheControlMaxAge:60,
    ...(etag?{allowOverwrite:true,ifMatch:etag}:{addRandomSuffix:false})});
   return next.count;
  }catch(e){if(!conflict(e,blob.BlobPreconditionFailedError)||i===11)throw e;}
 }
 throw Error('protection_unavailable');
}
