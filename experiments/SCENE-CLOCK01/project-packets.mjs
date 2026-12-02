// PROJECT-STORE01C: durable project packets, separate small metadata.
export function createProjectPackets(indexedDB,storage,session,isolated,readLegacyIndex,prefix,recoveryKey,maxItems,maxMaintenanceItems=256){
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
  // Maintenance copies have explicit metadata and their own resource guard.
  // Untagged legacy records remain ordinary projects; never guess or delete them.
  const counts=rows=>({ordinary:rows.filter(m=>m.kind!=='maintenance').length,maintenance:rows.filter(m=>m.kind==='maintenance').length});
  async function capacity(){
    const used=counts(await list());
    let device=null;
    try{const e=await globalThis.navigator?.storage?.estimate?.();if(Number.isFinite(e?.quota)&&Number.isFinite(e?.usage))device={quota:e.quota,usage:e.usage,available:Math.max(0,e.quota-e.usage)};}catch{}
    return {...used,ordinaryLimit:maxItems,maintenanceLimit:maxMaintenanceItems,device};
  }
  async function add(id,doc){
    await initialize();
    return transaction('readwrite',['packets','metadata'],(tx,done,fail)=>{
      const meta=tx.objectStore('metadata'),count=meta.getAll();
      count.onsuccess=()=>{if(counts(count.result).ordinary>=maxItems){fail(Error('library-full'));return;}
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
        const pending=tx.objectStore('control').get(returnKey);
        pending.onsuccess=()=>{try{
          const journal=pending.result;
          if(journal?.status==='pending'&&(journal.parentId===id||journal.workId===id||(journal.direction==='root-return'&&journal.previousPath?.levels.some(l=>l.parentId===id||l.workId===id))))throw Error('maintenance-return-pending');
          const meta=tx.objectStore('metadata'),req=meta.get(id);
          req.onsuccess=()=>{if(!req.result){fail(Error('not-found'));return;}meta.delete(id);tx.objectStore('packets').delete(id);done(true);};
        }catch(e){fail(e);}};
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
  const serviceKey='maintenance-path.v1',returnKey='maintenance-return.v1';
  const emptyPath=()=>({version:1,revision:0,levels:[]});
  const validId=id=>typeof id==='string'&&/^[a-z0-9-]{5,80}$/.test(id);
  const finitePoint=p=>Array.isArray(p)&&p.length===3&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<1000000);
  function checkedPath(path){
    if(!path||path.version!==1||!Number.isSafeInteger(path.revision)||path.revision<0||
       !Array.isArray(path.levels)||path.levels.length>maxMaintenanceItems)throw Error('invalid-maintenance-path');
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
        const journal=control.get(returnKey);
        journal.onsuccess=()=>{try{
          if(journal.result?.status==='pending')throw Error('maintenance-return-pending');
          if(current.levels.some(l=>l.baselineVersion===1)||next.levels.some(l=>l.baselineVersion===1))throw Error('maintenance-managed-path');
          check(0);
        }catch(e){fail(e);}};
      }catch(e){fail(e);}};
    });
  }
  // MAINT-SUB01b4: persist a single return as one IndexedDB transaction.
  // The caller must validate the candidate with the existing scene validator
  // and return geometry engine before calling. This layer checks both exact
  // input packets, path revision, top ticket and unchanged packet identity.
  // A durable journal bridges the subsequent runtime/localStorage reload;
  // no new path change is allowed until that reload has been acknowledged.
  const jsonCopy=doc=>{
    if(!doc||typeof doc!=='object'||Array.isArray(doc)||typeof doc.name!=='string'||
       typeof doc.created!=='string'||!doc.state||typeof doc.state!=='object'||Array.isArray(doc.state))throw Error('invalid-return-packet');
    return JSON.parse(JSON.stringify(doc));
  };
  const samePacket=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const baselineKey=id=>'maintenance-baseline.v1:'+id;
  // Immutable entry packet, not the latest saved working packet.
  async function maintenanceBaseline(ticketId){
    if(!validId(ticketId))throw Error('invalid-maintenance-ticket');
    await initialize();
    return transaction('readonly',['control'],(tx,done,fail)=>{
      const control=tx.objectStore('control'),read=control.get(serviceKey);
      read.onsuccess=()=>{try{
        const path=checkedPath(read.result??emptyPath()),ticket=path.levels.find(l=>l.id===ticketId);
        if(!ticket)throw Error('maintenance-ticket-not-active');
        const req=control.get(baselineKey(ticketId));
        req.onsuccess=()=>{try{
          if(req.result===undefined){if(ticket.baselineVersion===1)throw Error('maintenance-baseline-missing');done(null);return;}
          if(ticket.baselineVersion!==1||req.result.workId!==ticket.workId)throw Error('maintenance-baseline-conflict');
          done(jsonCopy(req.result.doc));
        }catch(e){fail(e);}};
      }catch(e){fail(e);}};
    });
  }
  async function maintenanceReturnStatus(){
    await initialize();
    return transaction('readonly',['control'],(tx,done)=>{
      const req=tx.objectStore('control').get(returnKey);req.onsuccess=()=>done(req.result??null);
    });
  }
  // Read every level and immutable baseline in one transaction. The active
  // level uses the validated live packet; inactive levels use durable work.
  function reviewMaintenance(tx,expectedRevision,activeId,live,done,fail){
    const control=tx.objectStore('control'),store=tx.objectStore('packets');
    const req=control.get(serviceKey);
    req.onsuccess=()=>{try{
      const path=checkedPath(req.result??emptyPath()),top=path.levels.at(-1);
      if(path.revision!==expectedRevision)throw Error('maintenance-path-conflict');
      if(!top||top.workId!==activeId)throw Error('maintenance-ticket-not-active');
      const journal=control.get(returnKey);
      journal.onsuccess=()=>{try{
        if(journal.result?.status==='pending')throw Error('maintenance-return-pending');
        const levels=[];let activeStored=null;
        const scan=i=>{
          if(i===path.levels.length){done({path,levels,activeStored});return;}
          const level=path.levels[i],baseline=control.get(baselineKey(level.id));
          baseline.onsuccess=()=>{try{
            if(level.baselineVersion!==1||baseline.result?.workId!==level.workId)throw Error('maintenance-baseline-missing');
            const original=jsonCopy(baseline.result.doc),work=store.get(level.workId);
            work.onsuccess=()=>{try{
              const saved=jsonCopy(work.result),active=i===path.levels.length-1,doc=active?live:saved;
              for(const key of ['name','created','schema','registryVersion'])if(!samePacket(saved[key],doc[key]))throw Error('return-packet-identity');
              if(active)activeStored=saved;
              const keys=[...new Set([...Object.keys(original.state),...Object.keys(doc.state)])].filter(k=>original.state[k]!==doc.state[k]||Object.hasOwn(original.state,k)!==Object.hasOwn(doc.state,k));
              const resourcesChanged=!samePacket(original.resources,doc.resources);
              levels.push({ticketId:level.id,workId:level.workId,depth:i+1,changed:!!keys.length||resourcesChanged,keys,resourcesChanged});
              scan(i+1);
            }catch(e){fail(e);}};
          }catch(e){fail(e);}};
        };
        scan(0);
      }catch(e){fail(e);}};
    }catch(e){fail(e);}};
  }
  async function inspectMaintenancePath(expectedRevision,activeId,livePacket){
    const live=jsonCopy(livePacket);await initialize();
    return transaction('readonly',['control','packets'],(tx,done,fail)=>{
      reviewMaintenance(tx,expectedRevision,activeId,live,r=>done({revision:r.path.revision,levels:r.levels,changed:r.levels.some(l=>l.changed)}),fail);
    });
  }
  async function commitCleanMaintenanceRoot(expectedRevision,activeId,livePacket){
    if(!Number.isSafeInteger(expectedRevision)||expectedRevision<0||expectedRevision===Number.MAX_SAFE_INTEGER||!validId(activeId))throw Error('invalid-maintenance-revision-or-ticket');
    const live=jsonCopy(livePacket);await initialize();
    return transaction('readwrite',['control','packets','metadata'],(tx,done,fail)=>{
      reviewMaintenance(tx,expectedRevision,activeId,live,r=>{try{
        if(r.levels.some(l=>l.changed)){done({ok:false,reason:'maintenance-path-dirty',levels:r.levels});return;}
        const path=r.path,top=path.levels.at(-1),rootId=path.levels[0].parentId;
        const control=tx.objectStore('control'),store=tx.objectStore('packets'),metadata=tx.objectStore('metadata');
        const root=store.get(rootId);
        root.onsuccess=()=>{try{
          const parent=jsonCopy(root.result),meta=metadata.get(rootId);
          meta.onsuccess=()=>{try{
            if(!meta.result||meta.result.name!==parent.name||meta.result.created!==parent.created)throw Error('maintenance-parent-metadata');
            const next=checkedPath({version:1,revision:path.revision+1,levels:[]});
            const j={version:1,direction:'root-return',status:'pending',revision:next.revision,ticketId:top.id,parentId:rootId,workId:top.workId,previousPath:path,previousParent:parent};
            if(!samePacket(r.activeStored,live)){j.previousWork=r.activeStored;store.put(live,top.workId);}
            control.put(next,serviceKey);control.put(j,returnKey);
            done({ok:true,path:next,parentId:rootId,workId:top.workId,ticketId:top.id,pending:true});
          }catch(e){fail(e);}};
        }catch(e){fail(e);}};
      }catch(e){fail(e);}},fail);
    });
  }
  async function commitMaintenanceReturn(expectedRevision,ticketId,expectedParent,expectedWork,nextParent,nextWork=expectedWork){
    if(!Number.isSafeInteger(expectedRevision)||expectedRevision<0||expectedRevision===Number.MAX_SAFE_INTEGER||!validId(ticketId))throw Error('invalid-maintenance-revision-or-ticket');
    const before=jsonCopy(expectedParent),work=jsonCopy(expectedWork),after=jsonCopy(nextParent),editedWork=jsonCopy(nextWork);
    for(const key of ['name','created','schema','registryVersion'])if(!samePacket(before[key],after[key])||!samePacket(work[key],editedWork[key]))throw Error('return-packet-identity');
    await initialize();
    return transaction('readwrite',['control','packets','metadata'],(tx,done,fail)=>{
      const control=tx.objectStore('control'),packetStore=tx.objectStore('packets'),metadata=tx.objectStore('metadata');
      const pathReq=control.get(serviceKey);
      pathReq.onsuccess=()=>{try{
        const path=checkedPath(pathReq.result??emptyPath());
        if(path.revision!==expectedRevision)throw Error('maintenance-path-conflict');
        const top=path.levels[path.levels.length-1];
        if(!top||top.id!==ticketId)throw Error('maintenance-ticket-not-active');
        const journalReq=control.get(returnKey);
        journalReq.onsuccess=()=>{try{
          if(journalReq.result?.status==='pending')throw Error('maintenance-return-pending');
          const parentReq=packetStore.get(top.parentId);
          parentReq.onsuccess=()=>{try{
            if(!samePacket(parentReq.result,before))throw Error('maintenance-parent-conflict');
            const workReq=packetStore.get(top.workId);
            workReq.onsuccess=()=>{try{
              if(!samePacket(workReq.result,work))throw Error('maintenance-work-conflict');
              const parentMeta=metadata.get(top.parentId);
              parentMeta.onsuccess=()=>{try{
                if(!parentMeta.result||parentMeta.result.name!==before.name||parentMeta.result.created!==before.created)throw Error('maintenance-parent-metadata');
                const workMeta=metadata.get(top.workId);
                workMeta.onsuccess=()=>{try{
                  if(!workMeta.result||workMeta.result.name!==work.name||workMeta.result.created!==work.created)throw Error('maintenance-work-metadata');
                  const next=checkedPath({version:1,revision:path.revision+1,levels:path.levels.slice(0,-1)});
                  const journal={version:1,status:'pending',revision:next.revision,ticketId,parentId:top.parentId,workId:top.workId,previousPath:path,previousParent:before};
                  // Parent, edited child, path and journal are one transaction.
                  if(!samePacket(work,editedWork)){journal.previousWork=work;packetStore.put(editedWork,top.workId);}
                  packetStore.put(after,top.parentId);
                  control.put(next,serviceKey);
                  control.put(journal,returnKey);
                  done({path:next,parentId:top.parentId,workId:top.workId,ticketId,pending:true});
                }catch(e){fail(e);}};
              }catch(e){fail(e);}};
            }catch(e){fail(e);}};
          }catch(e){fail(e);}};
        }catch(e){fail(e);}};
      }catch(e){fail(e);}};
    });
  }
  // MAINT-SUB01b7a: stage an entry in the same journal/transaction model.
  // Entry and return are mutually exclusive. The live editor adapter is separate.
  async function commitMaintenanceEntry(expectedRevision,ticket,expectedParent,nextParent,workPacket){
    if(!Number.isSafeInteger(expectedRevision)||expectedRevision<0||expectedRevision===Number.MAX_SAFE_INTEGER)throw Error('invalid-maintenance-revision');
    const before=jsonCopy(expectedParent),parent=jsonCopy(nextParent),work=jsonCopy(workPacket);
    for(const k of ['name','created','schema','registryVersion'])if(!samePacket(before[k],parent[k]))throw Error('entry-packet-identity');
    await initialize();
    return transaction('readwrite',['control','packets','metadata'],(tx,done,fail)=>{
      const control=tx.objectStore('control'),packetStore=tx.objectStore('packets'),metadata=tx.objectStore('metadata');
      const read=control.get(serviceKey);
      read.onsuccess=()=>{try{
        const path=checkedPath(read.result??emptyPath());
        if(path.revision!==expectedRevision)throw Error('maintenance-path-conflict');
        if(path.levels.some(l=>l.baselineVersion!==1))throw Error('maintenance-legacy-path');
        const next=checkedPath({version:1,revision:path.revision+1,levels:[...path.levels,{...ticket,baselineVersion:1}]});
        const top=next.levels[next.levels.length-1];
        const journal=control.get(returnKey);
        journal.onsuccess=()=>{try{
          if(journal.result?.status==='pending')throw Error('maintenance-return-pending');
          const source=packetStore.get(top.parentId);
          source.onsuccess=()=>{try{
            if(!samePacket(source.result,before))throw Error('maintenance-parent-conflict');
            const sourceMeta=metadata.get(top.parentId);
            sourceMeta.onsuccess=()=>{try{
              if(!sourceMeta.result||sourceMeta.result.name!==before.name||sourceMeta.result.created!==before.created)throw Error('maintenance-parent-metadata');
              const count=metadata.getAll();
              count.onsuccess=()=>{try{
                if(counts(count.result).maintenance>=maxMaintenanceItems)throw Error('maintenance-library-full');
                // add, not put: collision aborts the complete transaction.
                control.add({workId:top.workId,doc:work},baselineKey(top.id));
                packetStore.add(work,top.workId);
                metadata.add({id:top.workId,name:work.name,created:work.created,kind:'maintenance'},top.workId);
                packetStore.put(parent,top.parentId);
                control.put(next,serviceKey);
                control.put({version:1,direction:'enter',status:'pending',revision:next.revision,ticketId:top.id,parentId:top.parentId,workId:top.workId,previousPath:path,previousParent:before},returnKey);
                done({path:next,ticketId:top.id,parentId:top.parentId,workId:top.workId,pending:true});
              }catch(e){fail(e);}};
            }catch(e){fail(e);}};
          }catch(e){fail(e);}};
        }catch(e){fail(e);}};
      }catch(e){fail(e);}};
    });
  }
  async function confirmMaintenanceEntry(revision,ticketId,workId){
    if(!Number.isSafeInteger(revision)||revision<1||!validId(ticketId)||!validId(workId))throw Error('invalid-maintenance-ack');
    await initialize();
    return transaction('readwrite',['control'],(tx,done,fail)=>{
      const control=tx.objectStore('control'),read=control.get(returnKey);
      read.onsuccess=()=>{try{
        const j=read.result;
        if(!j||j.direction!=='enter'||j.revision!==revision||j.ticketId!==ticketId||j.workId!==workId)throw Error('maintenance-ack-conflict');
        const req=control.get(serviceKey);
        req.onsuccess=()=>{try{
          const path=checkedPath(req.result??emptyPath()),top=path.levels[path.levels.length-1];
          if(path.revision!==revision||top?.id!==ticketId||top.workId!==workId)throw Error('maintenance-path-conflict');
          if(j.status!=='pending'&&j.status!=='applied')throw Error('maintenance-journal-invalid');
          if(j.status==='pending')control.put({...j,status:'applied'},returnKey);
          done(true);
        }catch(e){fail(e);}};
      }catch(e){fail(e);}};
    });
  }
  async function confirmMaintenanceReturn(revision,ticketId,parentId){
    if(!Number.isSafeInteger(revision)||revision<1||!validId(ticketId)||!validId(parentId))throw Error('invalid-maintenance-ack');
    await initialize();
    return transaction('readwrite',['control'],(tx,done,fail)=>{
      const control=tx.objectStore('control'),req=control.get(returnKey);
      req.onsuccess=()=>{try{
        const journal=req.result;
        if(!journal||journal.direction==='enter'||journal.revision!==revision||journal.ticketId!==ticketId||journal.parentId!==parentId)throw Error('maintenance-ack-conflict');
        const pathReq=control.get(serviceKey);
        pathReq.onsuccess=()=>{try{
          const path=checkedPath(pathReq.result??emptyPath());
          if(path.revision!==revision)throw Error('maintenance-path-conflict');
          if(journal.status!=='pending'&&journal.status!=='applied')throw Error('maintenance-journal-invalid');
          if(journal.status==='pending'){
            const ids=journal.direction==='root-return'?checkedPath(journal.previousPath).levels.map(l=>l.id):[ticketId];
            if(journal.direction==='root-return'&&(path.levels.length!==0||ids.at(-1)!==ticketId))throw Error('maintenance-ack-conflict');
            control.put({...journal,status:'applied'},returnKey);
            for(const id of ids)control.delete(baselineKey(id));
          }
          done(true);
        }catch(e){fail(e);}};
      }catch(e){fail(e);}};
    });
  }
  return Object.freeze({initialize,list,get,add,remove,recovery,setRecovery,maintenancePath,changeMaintenancePath,maintenanceReturnStatus,commitMaintenanceReturn,confirmMaintenanceReturn,commitMaintenanceEntry,confirmMaintenanceEntry,maintenanceBaseline,capacity,inspectMaintenancePath,commitCleanMaintenanceRoot});
}
