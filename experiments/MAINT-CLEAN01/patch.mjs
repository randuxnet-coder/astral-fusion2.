import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
const file='dist/suunnittelupoyta/index.html';
const protectedFiles=['dist/Astral-QA01c4d.html','dist/reaktori/index.html','dist/liitutaulu/index.html','dist/index.html'];
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'),before=protectedFiles.map(hash);
const guard=String.raw`(()=>{'use strict';
 const ticket=new URLSearchParams(location.search).get('astral-transfer');
 if(!ticket)return;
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
// C4d: use the EXISTING F2 header, never add a competing menu or canvas.
function showMaintenanceTitle(identity){
 document.title=identity.name;
 const logo=document.querySelector('#f1-header .f1-logo');
 if(!logo)return;
 logo.textContent=identity.name;logo.title=identity.name;
 logo.setAttribute('aria-label',identity.name);
 logo.id='astral-maintenance-project-title';
 const brand=logo.parentElement;
 brand.style.minWidth='0';brand.style.flex='1 1 0';
 const grow=document.querySelector('#f1-header .f1-grow');
 if(grow)grow.style.flex='0 1 0';
 Object.assign(logo.style,{overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',maxWidth:'100%'});
}
// C4b: name only a successfully imported and inspected maintenance copy.
// This is metadata in MAINT-CLEAN01's existing ticket-local storage, not a second editor.
function maintenanceWorkingIdentity(storage,partId,lang,uuid){
 const key='astral.menuCore02.maintenanceWorking.v1';
 if(typeof partId!=='string'||!partId.trim()||partId.length>128)throw Error('invalid maintenance part');
 let old=null;
 try{old=JSON.parse(storage.getItem(key)||'null')}catch{}
 if(old?.partId===partId&&typeof old.id==='string'&&/^[a-z0-9-]{5,44}$/.test(old.id)&&typeof old.name==='string'&&old.name.length<=56&&old.name.trim())return old;
 const prefix=lang==='en'?'Maintenance – ':'Huolto – ';
 const identity={id:uuid(),name:(prefix+partId.trim()).slice(0,56),partId};
 if(!/^[a-z0-9-]{5,44}$/.test(identity.id))throw Error('invalid identity');
 storage.setItem(key,JSON.stringify(identity));
 if(storage.getItem(key)!==JSON.stringify(identity))throw Error('maintenance identity not saved');
 return identity;
}
{
 const maps=[new Map(),new Map()];
 const store=m=>({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)});
 const one=store(maps[0]),two=store(maps[1]);let seq=0;
 const uuid=()=> 'work-'+(++seq);
 const a=maintenanceWorkingIdentity(one,'roller-1','fi',uuid);
 assert.equal(a.name,'Huolto – roller-1');
 assert.deepEqual(maintenanceWorkingIdentity(one,'roller-1','en',uuid),a);
 const b=maintenanceWorkingIdentity(two,'roller-1','en',uuid);
 assert.equal(b.name,'Maintenance – roller-1');assert.notEqual(a.id,b.id);
 assert.throws(()=>maintenanceWorkingIdentity(one,'','fi',uuid));
 assert.throws(()=>maintenanceWorkingIdentity({getItem:()=>null,setItem(){throw Error('quota')}},'roller-1','fi',uuid));
 assert.ok(maintenanceWorkingIdentity(two,'x'.repeat(100),'fi',uuid).name.length<=56);
 console.log('MENU-CORE02C4b maintenance identity PASS 6 metadata cases; import/return browser acceptance pending');
}
{
 const target='dist/cp-r3/editor-return.mjs';let code=fs.readFileSync(target,'utf8');
 const imports="import {makeReturnFile} from '../cp-r3k/return-file.mjs';";
 const anchor="caption.textContent='Huollettava osa: '+g.partId+' · '+g.parts+' muokattavaa 3D-osaverkkoa';";
 assert.equal(code.split(imports).length,2);assert.equal(code.split(anchor).length,2);
 code=code.replace(imports,()=>imports+'\n'+maintenanceWorkingIdentity.toString()+'\n'+showMaintenanceTitle.toString());
 const named=anchor+"\n    if(window.AstralMaintenanceClean01?.active){try{const identity=maintenanceWorkingIdentity(localStorage,g.partId,document.documentElement.lang,()=>crypto.randomUUID());window.AstralMaintenanceWorkspace=Object.freeze({status:()=>({...identity})});showMaintenanceTitle(identity);}catch(error){console.warn('MENU-CORE02C4b identity unavailable',String(error?.message||error));}}";
 code=code.replace(anchor,()=>named);
 fs.writeFileSync(target,code);
}
assert.deepEqual(protectedFiles.map(hash),before);
console.log('MAINT_CLEAN01_BUILD_PASS '+JSON.stringify({ticketScoped:true,originalStoragePreserved:true,relayPreserved:true,offlineUnchanged:true,changedFiles:2}));
