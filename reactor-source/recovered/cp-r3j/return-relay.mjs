/** CP-R3j: temporary same-origin tab handoff, without relying on window.opener.
 * A 10-minute, ticket-scoped browser mailbox is used only as a recovery path.
 * It never changes the CP209 slot and never sends files to an external server.
 */
export const RELAY_PREFIX='astral.cp-r3j.relay.v1.';
export const MAX_ENVELOPE_BYTES=2_450_000;
export const TTL_MS=10*60*1000;
const types=['import','return','ack'];
const fail=code=>{throw Error('CP_R3J_RELAY_'+code)};
export function validateEnvelope(e,ticket,type,now=Date.now()){
 if(!e||e.schema!=='astral.cp-r3j.relay.v1'||e.ticketId!==ticket||
    !types.includes(e.type)||(type&&e.type!==type)||
    typeof e.id!=='string'||e.id.length>90||e.id.length<10||
    !Number.isSafeInteger(e.created)||!Number.isSafeInteger(e.expires)||
    e.expires!==e.created+TTL_MS||e.created>now+60000||e.expires<=now||
    !e.payload||typeof e.payload!=='object')fail('INVALID_OR_EXPIRED');
 return e;
}
export function makeEnvelope(ticket,type,payload,now=Date.now(),randomId=''){
 if(typeof ticket!=='string'||!/^cp209:[A-Za-z0-9._:-]{20,90}$/.test(ticket)||
    !types.includes(type)||!payload||typeof payload!=='object')fail('INVALID_MESSAGE');
 const e={schema:'astral.cp-r3j.relay.v1',ticketId:ticket,type,
   id:randomId||'cp-r3j-'+Math.random().toString(36).slice(2)+now,
   created:now,expires:now+TTL_MS,payload};
 const bytes=new TextEncoder().encode(JSON.stringify(e)).length;
 if(bytes>MAX_ENVELOPE_BYTES)fail('PAYLOAD_TOO_LARGE');
 return e;
}
export function createRelay(ticket,onPacket,{global=globalThis,storage=undefined}={}){
 if(typeof onPacket!=='function')fail('NO_RECEIVER');
 if(storage===undefined){try{storage=global.localStorage}catch(_){storage=null}}
 // Verify ticket independently of the browser capabilities.
 makeEnvelope(ticket,'ack',{ping:true});
 const key=type=>RELAY_PREFIX+ticket+'.'+type,seen=new Set();
 let channel=null,closed=false;
 function receive(raw){
  if(closed)return;
  try{
   const e=typeof raw==='string'?JSON.parse(raw):raw;
   validateEnvelope(e,ticket);
   if(seen.has(e.id))return;
   seen.add(e.id);if(seen.size>80)seen.delete(seen.values().next().value);
   onPacket(e.type,e.payload,e);
  }catch(_){/* expired/stale/foreign packet: no model changes */}
 }
 try{if(typeof global.BroadcastChannel==='function'){
  channel=new global.BroadcastChannel(RELAY_PREFIX+ticket);
  channel.onmessage=event=>receive(event.data);
 }}catch(_){channel=null}
 function poll(){
  if(!storage)return;
  for(const type of types){
   let raw=null;try{raw=storage.getItem(key(type));}catch(_){continue}
   if(!raw)continue;
   try{validateEnvelope(JSON.parse(raw),ticket,type);receive(raw)}
   catch(_){try{storage.removeItem(key(type))}catch(__){}}
  }
 }
 const onStorage=event=>{if(event.key?.startsWith(RELAY_PREFIX+ticket+'.')&&event.newValue)receive(event.newValue)};
 const onFocus=()=>poll();
 const onVisibility=()=>{if(!global.document?.hidden)poll()};
 global.addEventListener?.('storage',onStorage);
 global.addEventListener?.('focus',onFocus);
 global.document?.addEventListener?.('visibilitychange',onVisibility);
 const api={
  publish(type,payload,{persist=true}={}){
   if(closed)fail('CLOSED');
   const e=makeEnvelope(ticket,type,payload,Date.now(),
      'cp-r3j-'+(global.crypto?.randomUUID?.()||Math.random().toString(36).slice(2)));
   let stored=false,broadcast=false;
   if(persist&&storage){try{storage.setItem(key(type),JSON.stringify(e));stored=true}catch(_){stored=false}}
   if(channel){try{channel.postMessage(e);broadcast=true}catch(_){broadcast=false}}
   if(!stored&&!broadcast)fail('NO_CROSS_TAB_TRANSPORT');
   return {stored,broadcast,expires:e.expires};
  },
  poll,
  clear(type){if(!types.includes(type))fail('TYPE');try{storage?.removeItem(key(type))}catch(_){}},
  close(){if(closed)return;closed=true;global.removeEventListener?.('storage',onStorage);
    global.removeEventListener?.('focus',onFocus);
    global.document?.removeEventListener?.('visibilitychange',onVisibility);
    try{channel?.close()}catch(_){}},
  getStatus(){return {ticket,channel:!!channel,closed}}
 };
 // CP-R3k: messages may already be in localStorage before this tab's
 // module finishes loading. Do not wait for another focus event to receive them.
 const enqueue=typeof global.queueMicrotask==='function'?global.queueMicrotask.bind(global):fn=>Promise.resolve().then(fn);
 enqueue(poll);
 return api;
}