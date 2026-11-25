(()=>{'use strict';
// No changes to Storage.prototype or normal user keys. Preview storage lives
// in its own tab-local sessionStorage namespace, including across reloads.
const native=window.sessionStorage,ns='__astral.ui03b.preview.v1:';
function scoped(kind){
 const prefix=ns+kind+':';
 const keys=()=>{const a=[];for(let i=0;i<native.length;i++){const k=native.key(i);if(k?.startsWith(prefix))a.push(k.slice(prefix.length));}return a;};
 const methods={getItem:k=>native.getItem(prefix+String(k)),setItem:(k,v)=>native.setItem(prefix+String(k),String(v)),removeItem:k=>native.removeItem(prefix+String(k)),clear:()=>{for(const k of keys())native.removeItem(prefix+k);},key:i=>keys()[i]??null};
 return new Proxy(Object.create(null),{
  get(_,k){if(k==='length')return keys().length;if(k===Symbol.toStringTag)return 'Storage';if(typeof k!=='string')return undefined;if(Object.hasOwn(methods,k))return methods[k];return methods.getItem(k)??undefined;},
  set(_,k,v){if(typeof k!=='string'||k==='length'||Object.hasOwn(methods,k))return false;methods.setItem(k,v);return true;},
  deleteProperty(_,k){if(typeof k==='string'&&!Object.hasOwn(methods,k))methods.removeItem(k);return true;},
  ownKeys:()=>keys(),getOwnPropertyDescriptor(_,k){if(typeof k==='string'&&keys().includes(k))return {value:methods.getItem(k),configurable:true,enumerable:true,writable:true};},
  has(_,k){return typeof k==='string'&&(Object.hasOwn(methods,k)||k==='length'||keys().includes(k));}
 });
}
try{
 const local=scoped('local'),session=scoped('session');
 // Probe the underlying namespace; a denied or exhausted session must not
 // silently fall back to persistent work.
 session.setItem('__probe','1');if(session.getItem('__probe')!=='1')throw Error('preview storage unavailable');session.removeItem('__probe');
 Object.defineProperty(window,'localStorage',{value:local,configurable:false,writable:false});
 Object.defineProperty(window,'sessionStorage',{value:session,configurable:false,writable:false});
 window.AstralPreviewStorageUI03b=Object.freeze({isolated:true,scope:'tab',version:'UI03b'});
}catch(e){
 document.open();document.write('<!doctype html><meta charset="utf-8"><title>Astral</title><p>Testitilan tallennusta ei voitu eristää. Tavallinen työ jätettiin koskemattomaksi.</p>');document.close();
 throw e;
}
})();