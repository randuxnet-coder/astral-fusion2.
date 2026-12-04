/* Storage adapter for Astral 02BH. Vercel Blob with compare-and-swap on the year index. */
import {get,put,del,BlobPreconditionFailedError} from '@vercel/blob';
import {sequencePath,framePath,appendPublication,refsForFrame,renderFrameSvg,visibleFrames,suppressFrame} from './rabbit-frames.mjs';
import {dayPath} from './rabbit-core.mjs';
const conflict=e=>e instanceof BlobPreconditionFailedError||/already exists|precondition|conflict/i.test(String(e?.message||''));
export async function readSequence(year){
 const b=await get(sequencePath(year),{access:'private',useCache:false});
 if(!b)return {document:{version:1,refs:[],suppressed:[]},etag:null};
 const doc=JSON.parse(await new Response(b.stream).text());
 if(!Array.isArray(doc.refs)||!Array.isArray(doc.suppressed||[]))throw Error('invalid_year_index');
 return {document:doc,etag:b.blob.etag};
}
export async function updateSequence(year,transform){
 for(let i=0;i<14;i++){
  const {document,etag}=await readSequence(year);const out=transform(document);
  if(out.noop)return {...out,document};
  try{await put(sequencePath(year),JSON.stringify(out.document),{access:'private',contentType:'application/json',cacheControlMaxAge:60,...(etag?{allowOverwrite:true,ifMatch:etag}:{addRandomSuffix:false})});return out;}
  catch(e){if(!conflict(e)||i===13)throw e;}
 }
 throw Error('index_conflict');
}
export async function registerPublication(year,day,id){
 return await updateSequence(year,doc=>{
  const r=appendPublication(doc,{id,day});return {...r,noop:!r.appended};
 });
}
export async function buildStoredFrame(year,end){
 const {document}=await readSequence(year);
 if(document.suppressed?.includes(end))return {suppressed:true};
 const refs=refsForFrame(document,end);const entries=new Map();
 for(const day of new Set(refs.map(x=>x.day))){
  const b=await get(dayPath(year,day),{access:'private',useCache:false});if(!b)continue;
  const doc=JSON.parse(await new Response(b.stream).text());
  for(const e of doc.entries||[])if(refs.some(r=>r.id===e.id))entries.set(e.id,e);
 }
 const svg=renderFrameSvg(refs,entries,year,end);
 await put(framePath(year,end),svg,{access:'private',contentType:'image/svg+xml',cacheControlMaxAge:60,allowOverwrite:true,addRandomSuffix:false});
 return {saved:true,year,end,count:entries.size};
}
export async function deleteStoredFrame(year,end){await del(framePath(year,end));}
export async function suppressStoredFrame(year,end){
 const result=await updateSequence(year,doc=>({document:suppressFrame(doc,end)}));
 await deleteStoredFrame(year,end);return {ok:true,year,end,suppressed:true};
}
export async function invalidateAndRegenerate(year,id){
 const {document}=await readSequence(year);const i=document.refs.findIndex(x=>x.id===id);
 if(i<0)return;
 const end=Math.ceil((i+1)/10)*10;
 if(end>document.refs.length)return;
 await deleteStoredFrame(year,end); // old private image gone before source deletion
 return {end,year,regen:async()=>{if(!document.suppressed?.includes(end))await buildStoredFrame(year,end)}};
}
export async function availableFrames(year){
 const {document}=await readSequence(year);const candidates=visibleFrames(document),ready=[];
 for(const end of candidates){const b=await get(framePath(year,end),{access:'private',useCache:false});if(b)ready.push(end);}
 return ready;
}
