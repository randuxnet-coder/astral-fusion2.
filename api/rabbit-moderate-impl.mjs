/* Private moderation endpoint, NOT linked from the public UI.
 * A moderator can remove abusive material without requesting the poster's identity. */
import {timingSafeEqual} from 'node:crypto';
import {get,put,BlobPreconditionFailedError} from '@vercel/blob';
import {validDay,dayPath} from './rabbit-core.mjs';
import {suppressStoredFrame,invalidateAndRegenerate,buildStoredFrame} from './rabbit-history.mjs';
const H={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const respond=(res,code,body)=>{res.writeHead(code,H);res.end(JSON.stringify(body));};
function permitted(header,secret){
 if(typeof header!=='string'||typeof secret!=='string'||secret.length<32||!header.startsWith('Bearer '))return false;
 const a=Buffer.from(header.slice(7)),b=Buffer.from(secret);return a.length===b.length&&timingSafeEqual(a,b);
}
export default async function handler(req,res){
 try{
  if(req.method!=='POST')return respond(res,405,{error:'method_not_allowed'});
  if(!permitted(req.headers.authorization,process.env.RABBIT_BOARD_MODERATOR_SECRET))return respond(res,401,{error:'unauthorized'});
  if(!process.env.BLOB_READ_WRITE_TOKEN)return respond(res,503,{error:'storage_unavailable'});
  if((typeof req.body==='string'?JSON.parse(req.body):req.body)?.action==='status')return respond(res,200,{authorized:true,storageReady:true});
  const body=typeof req.body==='string'?JSON.parse(req.body):req.body;
  const {day,id}=body||{};const action=body?.action||'delete_entry';
  if(action==='delete_frame'||action==='rebuild_frame'){
    const y=Number(body.year),end=Number(body.frame);
    if(!Number.isInteger(y)||y<2026||y>2100||!Number.isInteger(end)||end<10||end%10!==0)return respond(res,400,{error:'invalid_frame'});
    if(action==='delete_frame')return respond(res,200,await suppressStoredFrame(y,end));
    return respond(res,200,await buildStoredFrame(y,end));
  }
  if(action!=='delete_entry')return respond(res,400,{error:'invalid_action'});
  const year=Number(String(day).slice(0,4));
  if(!validDay(day,year)||year<2026||typeof id!=='string'||!(/^[0-9a-f-]{36}$/i.test(id)))return respond(res,400,{error:'invalid_target'});
  const path=dayPath(year,day);
  for(let retry=0;retry<12;retry++){
   const blob=await get(path,{access:'private',useCache:false});if(!blob)return respond(res,404,{error:'not_found'});
   const doc=JSON.parse(await new Response(blob.stream).text());if(!Array.isArray(doc.entries))throw Error('invalid_doc');
   const entries=doc.entries.filter(x=>x.id!==id);if(entries.length===doc.entries.length)return respond(res,404,{error:'not_found'});
   // Delete its private ten-layer snapshot BEFORE deleting the underlying entry, to prevent stale views.
   const affected=await invalidateAndRegenerate(year,id);
   try{await put(path,JSON.stringify({...doc,entries}),{access:'private',contentType:'application/json',cacheControlMaxAge:60,allowOverwrite:true,ifMatch:blob.blob.etag});
    try{await affected?.regen?.();}catch(e){console.error('rabbit-frame-rebuild:',e?.message);}
    return respond(res,200,{ok:true,day,id,remaining:entries.length,frameRebuilt:!!affected});}
   catch(e){const conflict=e instanceof BlobPreconditionFailedError||/precondition/i.test(String(e?.message||''));if(!conflict||retry===11)throw e;}
  }
  return respond(res,503,{error:'conflict'});
 }catch(e){console.error('rabbit-moderation:',e?.message);return respond(res,503,{error:'board_unavailable'});}
}
