/** CP-R3k — portable manual maintenance return without a tab/opener or server.
 * A local JSON file is a transport, not an installation permission. Only the ORIGINAL
 * live CP209 service may accept it after `acceptServiceReturn` validates the topology.
 */
export const RETURN_FILE_SCHEMA='astral.maintenance.return-file.v1';
export const MAX_FILE_BYTES=2_650_000;
const fail=code=>{throw Error('CP_R3K_RETURN_FILE_'+code)};
const size=s=>new TextEncoder().encode(s).byteLength;
const validTicket=s=>typeof s==='string'&&/^cp209:[A-Za-z0-9._:-]{20,90}$/.test(s);
export function makeReturnFile({request,revision,now=Date.now()}){
 if(!request||request.schema!=='astral.maintenance.return-request.v1'||!validTicket(request.ticketId)||
   !Number.isSafeInteger(revision)||revision<1||revision>1e6||!Number.isSafeInteger(now))fail('INVALID_REQUEST');
 if(request.revision!==revision||!request.origin?.partId||!request.origin?.geometryId||
    request.draft?.id!==request.origin.partId||!Array.isArray(request.draft.mesh))fail('INVALID_PART');
 const f={schema:RETURN_FILE_SCHEMA,version:1,ticketId:request.ticketId,revision,
  partId:request.origin.partId,geometryId:request.origin.geometryId,createdAt:now,request};
 const text=JSON.stringify(f);
 if(size(text)>MAX_FILE_BYTES)fail('TOO_LARGE');
 return text;
}
export function parseReturnFile(text,{ticketId,partId,geometryId,now=Date.now()}={}){
 if(typeof text!=='string'||!text||size(text)>MAX_FILE_BYTES)fail('FILE_SIZE');
 let f;try{f=JSON.parse(text)}catch(_){fail('INVALID_JSON')}
 if(!f||f.schema!==RETURN_FILE_SCHEMA||f.version!==1||!validTicket(f.ticketId)||
   !Number.isSafeInteger(f.revision)||f.revision<1||f.revision>1e6||
   !Number.isSafeInteger(f.createdAt)||f.createdAt>now+5*60*1000||
   now-f.createdAt>24*60*60*1000||typeof f.partId!=='string'||typeof f.geometryId!=='string')fail('INVALID_HEADER');
 if(ticketId&&f.ticketId!==ticketId)fail('WRONG_SESSION');
 if(partId&&f.partId!==partId)fail('WRONG_PART');
 if(geometryId&&f.geometryId!==geometryId)fail('WRONG_GEOMETRY');
 const r=f.request;
 if(!r||r.schema!=='astral.maintenance.return-request.v1'||r.ticketId!==f.ticketId||
   r.revision!==f.revision||r.origin?.partId!==f.partId||r.origin?.geometryId!==f.geometryId||
   r.draft?.id!==f.partId||r.draft?.geometryId!==f.geometryId||
   !Array.isArray(r.draft?.mesh)||!r.draft.mesh.length||
   !r.summary||r.summary.partId!==f.partId||r.summary.geometryId!==f.geometryId)fail('INVALID_BODY');
 return {request:r,ticketId:f.ticketId,partId:f.partId,revision:f.revision};
}