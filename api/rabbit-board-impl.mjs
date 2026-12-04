/* Astral 02BG: private Vercel Blob shared public chalkboard.
 * No sign-in and no raw gyro or touch samples outside the user's published strokes.
 * Fail closed: public writes require storage, moderator secret, rate secret and separately configured WAF.
 * Existing /rabbit-board/v1/YYYY/YYYY-MM-DD.json day files are retained without migration. */
import {get,list,put,BlobPreconditionFailedError} from '@vercel/blob';
import {helsinkiDay,validDay,dayPath,makeEntry,appendDay} from './rabbit-core.mjs';
import {reservePostingSlot,publicWriteReady} from './rabbit-guard.mjs';
import {registerPublication,buildStoredFrame,readSequence} from './rabbit-history.mjs';
import {visibleFrames} from './rabbit-frames.mjs';

const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const scalar=x=>Array.isArray(x)?x[0]:x;
const respond=(res,code,body)=>{res.writeHead(code,headers);res.end(JSON.stringify(body));};
const storageReady=()=>Boolean(process.env.BLOB_READ_WRITE_TOKEN);
const conflict=e=>e instanceof BlobPreconditionFailedError||/already exists|precondition|conflict/i.test(String(e?.message||''));
function sameOrigin(req){
 try{
  const origin=new URL(scalar(req.headers.origin));
  return origin.protocol==='https:'&&origin.host===scalar(req.headers.host)&&
   (!req.headers['sec-fetch-site']||scalar(req.headers['sec-fetch-site'])==='same-origin');
 }catch{return false;}
}
export async function readDay(path){
 const blob=await get(path,{access:'private',useCache:false});
 if(!blob)return {etag:null,document:{version:1,entries:[]}};
 const raw=await new Response(blob.stream).text();
 if(raw.length>290000)throw Error('day_capacity');
 const document=JSON.parse(raw);
 if(!Array.isArray(document.entries))throw Error('invalid_stored_document');
 return {etag:blob.blob.etag,document};
}
export async function mutateDay(day,mutation){
 const path=dayPath(day.slice(0,4),day);
 for(let retry=0;retry<12;retry++){
  const before=await readDay(path);const after=mutation(before.document);
  const body=JSON.stringify(after);if(body.length>290000)throw Error('day_capacity');
  try{
   await put(path,body,{access:'private',contentType:'application/json',cacheControlMaxAge:60,
    ...(before.etag?{allowOverwrite:true,ifMatch:before.etag}:{addRandomSuffix:false})});
   return after;
  }catch(e){if(!conflict(e)||retry===11)throw e;}
 }
 throw Error('conflict');
}
export default async function handler(req,res){
 try{
  const today=helsinkiDay();const year=Number(scalar(req.query?.year)??today.slice(0,4));
  if(!Number.isInteger(year)||year<2026||year>Number(today.slice(0,4)))return respond(res,400,{error:'invalid_year'});
  if(req.method==='GET'){
   const mode=scalar(req.query?.mode)||'index';
   if(mode==='index'){
    if(!storageReady())return respond(res,200,{year,today,days:[],frames:[],writesEnabled:false,storageReady:false});
    const days=[];let cursor;
    for(let i=0;i<2;i++){
     const page=await list({prefix:`rabbit-board/v1/${year}/`,limit:500,cursor});
     for(const blob of page.blobs){const m=blob.pathname.match(/(\d{4}-\d{2}-\d{2})\.json$/);if(m&&validDay(m[1],year))days.push(m[1]);}
     if(!page.hasMore)break;cursor=page.cursor;
     if(i===1)return respond(res,503,{error:'too_many_daily_files'});
    }
    const {document:annual}=await readSequence(year);
    return respond(res,200,{year,today,days:[...new Set(days)].sort(),frames:visibleFrames(annual),writesEnabled:publicWriteReady(),storageReady:true});
   }
   if(mode==='day'){
    const day=scalar(req.query?.day);
    if(!validDay(day,year)||day>today)return respond(res,400,{error:'invalid_day'});
    if(!storageReady())return respond(res,200,{date:day,entries:[]});
    const doc=await readDay(dayPath(year,day));return respond(res,200,{date:day,entries:doc.document.entries});
   }
   return respond(res,400,{error:'invalid_mode'});
  }
  if(req.method==='POST'){
   if(!publicWriteReady())return respond(res,503,{error:'writes_not_enabled'});
   if(!sameOrigin(req)||scalar(req.headers['x-astral-public-post'])!=='1')return respond(res,403,{error:'invalid_origin_or_publish_intent'});
   if(!/^application\/json(?:\s*;|$)/i.test(scalar(req.headers['content-type'])??''))return respond(res,415,{error:'json_required'});
   if(Number(scalar(req.headers['content-length'])||0)>16000)return respond(res,413,{error:'too_large'});
   const data=typeof req.body==='string'?JSON.parse(req.body):req.body;
   if(JSON.stringify(data??'').length>15000)return respond(res,413,{error:'too_large'});
   let entry;try{entry=makeEntry(data,new Date());}catch(e){return respond(res,400,{error:e.message});}
   try{await reservePostingSlot(req,today,{get,put,BlobPreconditionFailedError});}
   catch(e){return respond(res,e.message==='rate_limited'?429:503,{error:e.message==='rate_limited'?'rate_limited':'protection_unavailable'});}
   try{
    const doc=await mutateDay(today,old=>appendDay(old,entry));
    let checkpoint=null,checkpointPending=false;
    try{const rec=await registerPublication(Number(today.slice(0,4)),today,entry.id);
      if(rec.position%10===0&&!rec.document.suppressed?.includes(rec.position)){checkpoint=await buildStoredFrame(Number(today.slice(0,4)),rec.position);}
    }catch(e){checkpointPending=true;console.error('rabbit-frame:',e?.message);}
    return respond(res,201,{ok:true,date:today,id:entry.id,count:doc.entries.length,checkpointStored:!!checkpoint?.saved,checkpointPending});
   }catch(e){if(e.message==='day_capacity')return respond(res,429,{error:'day_capacity'});throw e;}
  }
  return respond(res,405,{error:'method_not_allowed'});
 }catch(e){console.error('rabbit-board:',e?.message);return respond(res,503,{error:'board_unavailable'});}
}
