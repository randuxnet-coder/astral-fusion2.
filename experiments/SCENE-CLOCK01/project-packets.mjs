// PROJECT-STORE01C: durable project packets, separate small metadata.
export function createProjectPackets(indexedDB,storage,session,isolated,readLegacyIndex,prefix,recoveryKey,maxItems){
  const scopeKey='astral.project.packets.scope.v1';
  let scope='main';
  if(isolated){
    scope=session.getItem(scopeKey);
    if(!scope){scope=crypto.randomUUID();session.setItem(scopeKey,scope);}
  }
  const name='astral.project.packets.v1:'+scope;
  let opening=null;
  function database(){
    if(!opening)opening=new Promise((resolve,reject)=>{
      const req=indexedDB.open(name,1);
      req.onupgradeneeded=()=>{
        for(const n of ['packets','metadata','control'])req.result.createObjectStore(n);
      };
      req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>{db.close();opening=null;ready=null;};resolve(db);};
      req.onerror=()=>reject(req.error||Error('project-db-open'));
      req.onblocked=()=>reject(Error('project-db-blocked'));
    }).catch(e=>{opening=null;throw e;});
    return opening;
  }
  async function transaction(mode,stores,run){
    const db=await database();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(stores,mode);let value,error;
      const fail=e=>{error=e;try{tx.abort();}catch{}};
      tx.oncomplete=()=>resolve(value);
      tx.onabort=()=>reject(error||tx.error||Error('project-db-aborted'));
      try{run(tx,v=>{value=v;},fail);}catch(e){fail(e);}
    });
  }
  let ready=null;
  function initialize(){
    if(!ready)ready=transaction('readwrite',['packets','metadata','control'],(tx,done,fail)=>{
      const control=tx.objectStore('control'),marker=control.get('legacy-migrated');
      marker.onsuccess=()=>{try{
        if(marker.result){done(true);return;}
        const records=readLegacyIndex();
        for(const meta of records){
          const raw=storage.getItem(prefix+meta.id);
          if(!raw)throw Error('legacy-project-missing:'+meta.id);
          const doc=JSON.parse(raw);
          tx.objectStore('packets').add(doc,meta.id);
          tx.objectStore('metadata').add(meta,meta.id);
        }
        const old=storage.getItem(recoveryKey);
        if(old)control.put(JSON.parse(old),'recovery');
        control.put(true,'legacy-migrated');
        done(true);
      }catch(e){fail(e);}};
    }).catch(e=>{ready=null;throw e;});
    return ready;
  }
  async function list(){
    await initialize();
    return transaction('readonly',['metadata'],(tx,done)=>{const req=tx.objectStore('metadata').getAll();req.onsuccess=()=>done(req.result);});
  }
  async function get(id){
    await initialize();
    return transaction('readonly',['packets','metadata'],(tx,done,fail)=>{
      const req=tx.objectStore('packets').get(id);
      req.onsuccess=()=>{if(!req.result){fail(Error('not-found'));return;}const meta=tx.objectStore('metadata').get(id);meta.onsuccess=()=>{if(!meta.result){fail(Error('missing-metadata'));return;}done({doc:req.result,meta:meta.result});};};
    });
  }
  async function add(id,doc){
    await initialize();
    return transaction('readwrite',['packets','metadata'],(tx,done,fail)=>{
      const meta=tx.objectStore('metadata'),count=meta.count();
      count.onsuccess=()=>{if(count.result>=maxItems){fail(Error('library-full'));return;}
        tx.objectStore('packets').add(doc,id);meta.add({id,name:doc.name,created:doc.created},id);done(true);
      };
    });
  }
  async function remove(id){
    await initialize();
    return transaction('readwrite',['packets','metadata'],(tx,done,fail)=>{
      const meta=tx.objectStore('metadata'),req=meta.get(id);
      req.onsuccess=()=>{if(!req.result){fail(Error('not-found'));return;}meta.delete(id);tx.objectStore('packets').delete(id);done(true);};
    });
  }
  async function recovery(){
    await initialize();
    return transaction('readonly',['control'],(tx,done)=>{const req=tx.objectStore('control').get('recovery');req.onsuccess=()=>done(req.result??null);});
  }
  async function setRecovery(doc){
    await initialize();
    return transaction('readwrite',['control'],(tx,done)=>{const store=tx.objectStore('control');if(doc===null)store.delete('recovery');else store.put(doc,'recovery');done(true);});
  }
  return Object.freeze({initialize,list,get,add,remove,recovery,setRecovery});
}
