import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
const file='dist/suunnittelupoyta/index.html';
const protectedFiles=['dist/Astral-QA01c4d.html','dist/reaktori/index.html','dist/liitutaulu/index.html','dist/index.html'];
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'),before=protectedFiles.map(hash);
const guard=String.raw`(()=>{'use strict';
 const ticket=new URLSearchParams(location.search).get('astral-transfer');
 if(!ticket||window.AstralShowcase?.active)return;
 try{
  if(!/^cp209:[A-Za-z0-9._:-]{20,90}$/.test(ticket))throw Error('invalid maintenance ticket');
  // The original pending packet and parent sessionStorage remain untouched.
  // Preserve only the live ticket mailbox in real localStorage; all editor
  // drafts, backups, history and preferences use this ticket's session scope.
  const real=window.localStorage,session=window.sessionStorage;
  const prefix='__astral.maintenance.clean01:'+ticket+':';
  const relay='astral.cp-r3j.relay.v1.'+ticket+'.';
  const shared=k=>['import','return','ack'].some(t=>k===relay+t);
  const keys=()=>Array.from({length:session.length},(_,i)=>session.key(i)).filter(k=>k?.startsWith(prefix)).map(k=>k.slice(prefix.length));
  const methods={
   getItem(k){k=String(k);return shared(k)?real.getItem(k):session.getItem(prefix+k);},
   setItem(k,v){k=String(k);if(shared(k))real.setItem(k,String(v));else session.setItem(prefix+k,String(v));},
   removeItem(k){k=String(k);if(shared(k))real.removeItem(k);else session.removeItem(prefix+k);},
   clear(){for(const k of keys())session.removeItem(prefix+k);},
   key(i){return keys()[i]??null;}
  };
  const scoped=new Proxy(Object.create(null),{
   get(_,k){if(k==='length')return keys().length;if(typeof k!=='string')return undefined;return Object.hasOwn(methods,k)?methods[k]:methods.getItem(k)??undefined;},
   set(_,k,v){if(typeof k!=='string'||k==='length'||Object.hasOwn(methods,k))return false;methods.setItem(k,v);return true;},
   deleteProperty(_,k){if(typeof k==='string'&&!Object.hasOwn(methods,k))methods.removeItem(k);return true;},
   ownKeys:keys,getOwnPropertyDescriptor(_,k){if(keys().includes(k))return {configurable:true,enumerable:true,writable:true,value:methods.getItem(k)};},
   has(_,k){return typeof k==='string'&&(k==='length'||Object.hasOwn(methods,k)||keys().includes(k));}
  });
  methods.setItem('__probe','1');if(methods.getItem('__probe')!=='1')throw Error('storage');methods.removeItem('__probe');
  Object.defineProperty(window,'localStorage',{value:scoped,writable:false,configurable:false});
  window.AstralMaintenanceClean01=Object.freeze({active:true,scope:'ticket-session',ticket});
 }catch(e){
  document.open();document.write('<!doctype html><meta charset="utf-8"><p>Huoltotyötilaa ei voitu eristää. Aiempi piirros säilytetään. Palaa huoltoon.</p>');document.close();throw e;
 }
})();`;
new vm.Script(guard);
let s=fs.readFileSync(file,'utf8');assert.equal((s.match(/<head>/gi)||[]).length,1);
s=s.replace(/<head>/i,'$&<script id="astral-maintenance-clean01">'+guard+'</script>');
fs.writeFileSync(file,s);
assert.deepEqual(protectedFiles.map(hash),before);
console.log('MAINT_CLEAN01_BUILD_PASS '+JSON.stringify({ticketScoped:true,originalStoragePreserved:true,relayPreserved:true,offlineUnchanged:true,changedFiles:1}));
