/* Only the trusted Astral home showcase frames use ephemeral storage. */
(()=>{'use strict';
 const name=window.name;
 if(window===window.top||!/^astral-showcase-[a-z0-9-]{10,80}$/.test(name))return;
 const prefix='__astral.showcase.v1:'+name+':';
 try{
  const native=window.sessionStorage;
  function scoped(kind){
   const p=prefix+kind+':',keys=()=>Array.from({length:native.length},(_,i)=>native.key(i)).filter(k=>k?.startsWith(p)).map(k=>k.slice(p.length));
   const methods={getItem:k=>native.getItem(p+String(k)),setItem:(k,v)=>native.setItem(p+String(k),String(v)),removeItem:k=>native.removeItem(p+String(k)),clear:()=>keys().forEach(k=>native.removeItem(p+k)),key:i=>keys()[i]??null};
   return new Proxy(Object.create(null),{get(_,k){if(k==='length')return keys().length;if(typeof k!=='string')return undefined;return Object.hasOwn(methods,k)?methods[k]:methods.getItem(k)??undefined;},set(_,k,v){if(typeof k!=='string'||k==='length'||Object.hasOwn(methods,k))return false;methods.setItem(k,v);return true;},deleteProperty(_,k){if(typeof k==='string')methods.removeItem(k);return true;},ownKeys:keys,getOwnPropertyDescriptor(_,k){if(keys().includes(k))return {value:methods.getItem(k),enumerable:true,configurable:true,writable:true};},has(_,k){return typeof k==='string'&&(k==='length'||Object.hasOwn(methods,k)||keys().includes(k));}});
  }
  const local=scoped('local'),session=scoped('session');session.setItem('__probe','1');if(session.getItem('__probe')!=='1')throw Error('storage');session.removeItem('__probe');
  Object.defineProperty(window,'localStorage',{value:local,writable:false,configurable:false});Object.defineProperty(window,'sessionStorage',{value:session,writable:false,configurable:false});
  window.AstralShowcase=Object.freeze({active:true,name});
  window.AstralPreviewStorageUI03b=Object.freeze({isolated:true,scope:'showcase',version:'ALFA06'});
  const permitted=(url,method)=>{try{const u=new URL(url,location.href);return u.origin===location.origin&&/^(GET|HEAD)$/i.test(method)&&!/^\/api\/rabbit/i.test(u.pathname)&&!/^\/_vercel\/insights/i.test(u.pathname);}catch(_){return false;}};
  const original=window.fetch.bind(window);window.fetch=(input,init)=>{const url=typeof input==='string'?input:input?.url||String(input),method=init?.method||input?.method||'GET';return permitted(url,method)?original(input,init):Promise.resolve(new Response(JSON.stringify({storageReady:false,writesEnabled:false,error:'showcase-read-only'}),{status:403,headers:{'Content-Type':'application/json'}}));};
  const open=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(method,url,...rest){if(!permitted(url,method))throw new DOMException('Esittelytila','SecurityError');return open.call(this,method,url,...rest);};
  if(navigator.sendBeacon)navigator.sendBeacon=()=>false;
  window.confirm=message=>/^(Tallennetaanko nykyinen 3D-työ palautettavaksi|Save the current 3D work for recovery)/.test(String(message));
  // The demos use existing same-origin scenes; no external or top-level navigation.
  document.addEventListener('click',e=>{const a=e.target.closest?.('a[href]');if(!a)return;const u=new URL(a.href,location.href);if(u.origin!==location.origin||!/^\/(liitutaulu|reaktori|tarot|observatorio)(\/|$)/.test(u.pathname)){e.preventDefault();e.stopImmediatePropagation();}},true);
  document.addEventListener('submit',e=>{e.preventDefault();e.stopImmediatePropagation();},true);
 }catch(e){document.open();document.write('<!doctype html><meta charset="utf-8"><p>Esikatselu ei käynnistynyt turvallisesti. Omaa työtä ei muutettu.</p>');document.close();throw e;}
})();