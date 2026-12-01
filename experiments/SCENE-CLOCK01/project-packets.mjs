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
    return transaction('readwrite',['packets','metadata','control'],(tx,done,fail)=>{
      const active=tx.objectStore('control').get(serviceKey);
      active.onsuccess=()=>{try{
        const path=checkedPath(active.result??emptyPath());
        if(path.levels.some(l=>l.parentId===id||l.workId===id))throw Error('maintenance-packet-in-use');
        const meta=tx.objectStore('metadata'),req=meta.get(id);
        req.onsuccess=()=>{if(!req.result){fail(Error('not-found'));return;}meta.delete(id);tx.objectStore('packets').delete(id);done(true);};
      }catch(e){fail(e);}};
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
  // MAINT-SUB01b1: durable local maintenance path. Use the existing control
  // store, not library-list entries or another database. CAS prevents a stale
  // tab from overwriting a newer path. This stores tickets, not scene edits.
  const serviceKey='maintenance-path.v1';
  const emptyPath=()=>({version:1,revision:0,levels:[]});
  const validId=id=>typeof id==='string'&&/^[a-z0-9-]{5,80}$/.test(id);
  const finitePoint=p=>Array.isArray(p)&&p.length===3&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<1000000);
  function checkedPath(path){
    if(!path||path.version!==1||!Number.isSafeInteger(path.revision)||path.revision<0||
       !Array.isArray(path.levels)||path.levels.length>maxItems)throw Error('invalid-maintenance-path');
    const visited=new Set(),tickets=new Set();
    for(let i=0;i<path.levels.length;i++){
      const level=path.levels[i];
      if(!level||!validId(level.id)||tickets.has(level.id)||!validId(level.parentId)||!validId(level.workId)||
         level.parentId===level.workId||!finitePoint(level.origin)||
         typeof level.sourceActor!=='string'||!level.sourceActor.length||level.sourceActor.length>240||
         typeof level.workingActor!=='string'||!level.workingActor.length||level.workingActor.length>240||
         !Array.isArray(level.sourceIds)||!level.sourceIds.length||level.sourceIds.length>1024||
         level.sourceIds.some(id=>typeof id!=='string'||!id.length||id.length>240)||
         new Set(level.sourceIds).size!==level.sourceIds.length||
         !Array.isArray(level.boundary)||level.boundary.length>2048)throw Error('invalid-maintenance-ticket');
      if(i===0)visited.add(level.parentId);
      else if(level.parentId!==path.levels[i-1].workId)throw Error('maintenance-parent-mismatch');
      if(visited.has(level.workId))throw Error('maintenance-cycle');
      visited.add(level.workId);tickets.add(level.id);
    }
    const raw=JSON.stringify(path);
    if(raw.length>1500000)throw Error('maintenance-path-too-large');
    return JSON.parse(raw);
  }
  async function maintenancePath(){
    await initialize();
    return transaction('readonly',['control'],(tx,done,fail)=>{
      const req=tx.objectStore('control').get(serviceKey);
      req.onsuccess=()=>{try{done(checkedPath(req.result??emptyPath()));}catch(e){fail(e);}};
    });
  }
  async function changeMaintenancePath(expectedRevision,levels){
    if(!Number.isSafeInteger(expectedRevision)||expectedRevision<0||
       expectedRevision===Number.MAX_SAFE_INTEGER)throw Error('invalid-maintenance-revision');
    const next=checkedPath({version:1,revision:expectedRevision+1,levels});
    await initialize();
    return transaction('readwrite',['control','packets'],(tx,done,fail)=>{
      const control=tx.objectStore('control'),read=control.get(serviceKey);
      read.onsuccess=()=>{try{
        const current=checkedPath(read.result??emptyPath());
        if(current.revision!==expectedRevision)throw Error('maintenance-path-conflict');
        const ids=[...new Set(next.levels.flatMap(l=>[l.parentId,l.workId]))];
        // Never install a dangling return ticket. Check all referenced packets
        // in this same transaction, then commit the path exactly once.
        const check=i=>{
          if(i===ids.length){control.put(next,serviceKey);done(next);return;}
          const req=tx.objectStore('packets').getKey(ids[i]);
          req.onsuccess=()=>{if(req.result===undefined)fail(Error('maintenance-packet-missing'));else check(i+1);};
        };
        check(0);
      }catch(e){fail(e);}};
    });
  }
  return Object.freeze({initialize,list,get,add,remove,recovery,setRecovery,maintenancePath,changeMaintenancePath});
}
