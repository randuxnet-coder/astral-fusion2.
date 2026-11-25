/** CP-R2a same-tab versioned and read-only handoff. No install/write to physics. */
import {createOutboundTransfer,openOnChalkboard} from './astral-huolto-siirto-v1.mjs';
export const STORAGE_KEY='astral.cp-r2.pending.v1';
export const MAX_TRANSFER_BYTES=2_400_000;
const fail=x=>{throw new Error('CP_R2_'+x)};
const same=(a,b)=>a===b;
export function prepareTransfer({maintenance,ticketId}){
 if(!maintenance || typeof maintenance.getStatus!=='function' ||
    typeof maintenance.readDetachedPart!=='function')fail('SOURCE_BRIDGE_UNAVAILABLE');
 const status=maintenance.getStatus();
 const part=maintenance.readDetachedPart();
 if(!status?.slot || !same(status.slot.id,part.id) ||
    !same(status.slot.geometry,part.geometryId))fail('SLOT_CHANGED_DURING_CAPTURE');
 return createOutboundTransfer({status,component:part,ticketId});
}
export function stageTransfer({transfer,storage}){
 if(!storage || typeof storage.setItem!=='function')fail('STORAGE_UNAVAILABLE');
 // Validate before any state-changing write.
 const opened=openOnChalkboard(transfer);
 const json=JSON.stringify(transfer);
 const bytes=new TextEncoder().encode(json).length;
 if(bytes>MAX_TRANSFER_BYTES)fail('TRANSFER_TOO_LARGE');
 const existing=storage.getItem(STORAGE_KEY);
 if(existing){
  let old;try{old=JSON.parse(existing);}catch{fail('PENDING_CORRUPTED')}
  if(old.ticketId!==opened.ticketId)fail('ANOTHER_TRANSFER_PENDING');
 }
 storage.setItem(STORAGE_KEY,json);
 return {ticketId:opened.ticketId,bytes,origin:opened.source};
}
export function peekTransfer({storage,ticketId}){
 const raw=storage?.getItem?.(STORAGE_KEY);
 if(!raw)fail('NO_PENDING_TRANSFER');
 let transfer;try{transfer=JSON.parse(raw);}catch{fail('PENDING_CORRUPTED')}
 if(ticketId && transfer.ticketId!==ticketId)fail('WRONG_TICKET');
 const opened=openOnChalkboard(transfer);
 return {transfer,opened};
}
export function acknowledgeImported({storage,ticketId}){
 const {transfer}=peekTransfer({storage,ticketId});
 if(transfer.ticketId!==ticketId)fail('WRONG_TICKET');
 storage.removeItem(STORAGE_KEY);
 return {ok:true,ticketId};
}
