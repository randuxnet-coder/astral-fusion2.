// Named preview snapshots keep the board geometry and its animator record together.
export function boardArchive(indexedDB, local, session, terrain, isolation) {
  if(isolation?.isolated!==true || isolation.scope!=='tab' || isolation.version!=='UI03b') throw Error('board archive requires isolated preview storage');
  const key='board:'+terrain;
  let opening;
  function db() {
    if(!opening) opening=new Promise((resolve,reject)=>{
      const req=indexedDB.open('astral.scene-clock09.boards',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('boards');
      req.onsuccess=()=>resolve(req.result);
      req.onerror=()=>reject(req.error);
    }).catch(error=>{opening=null;throw error;});
    return opening;
  }
  // Preview-only exclusion; production still requires a complete allowlist.
  function protectedKey(name){
    return name==='astral.service.handoff.v1'||name==='astral.animation.quick.d05a.v1'||name.startsWith('astral.test.');
  }
  function contents(storage){
    const values=[];
    for(let i=0;i<storage.length;i++){
      const name=storage.key(i);
      if(name!==null&&!protectedKey(name)) values.push([name,storage.getItem(name)]);
    }
    return values;
  }
  function replace(storage,values){
    const wanted=new Map(values.filter(([name])=>!protectedKey(name)));
    for(const [name,value] of contents(storage)) if(!wanted.has(name)) storage.removeItem(name);
    for(const [name,value] of wanted) if(storage.getItem(name)!==value) storage.setItem(name,value);
  }
  function snapshot(){
    return {version:1,terrain,local:contents(local),session:contents(session)};
  }
  async function request(mode,action){
    const database=await db();
    return new Promise((resolve,reject)=>{
      const tx=database.transaction('boards',mode);
      const request=action(tx.objectStore('boards'));
      tx.oncomplete=()=>resolve(request.result);
      tx.onabort=()=>reject(tx.error||Error('snapshot transaction aborted'));
    });
  }
  return {
    async save(){
      const record=snapshot();
      const scene=record.local.find(([k])=>k==='astral.animation.scene.d05a.v1');
      if(!scene || !JSON.parse(scene[1]).clock09) throw Error('missing score');
      await request('readwrite',store=>store.put(record,key));
    },
    async restore(){
      const record=await request('readonly',store=>store.get(key));
      if(!record)return false;
      if(record.version!==1||record.terrain!==terrain||![record.local,record.session].every(list=>Array.isArray(list)&&list.every(pair=>Array.isArray(pair)&&pair.length===2&&pair.every(x=>typeof x==='string')))) throw Error('invalid board');
      for(const list of [record.local,record.session]) if(new Set(list.map(([k])=>k)).size!==list.length) throw Error('duplicate snapshot key');
      const score=record.local.find(([k])=>k==='astral.animation.scene.d05a.v1');
      if(!score||!JSON.parse(score[1]).clock09) throw Error('missing score');
      const previous=snapshot();
      try{replace(local,record.local);replace(session,record.session);}
      catch(error){
        const failures=[];
        for(const [storage,values] of [[local,previous.local],[session,previous.session]]) {
          try{replace(storage,values);}catch(rollback){failures.push(rollback);}
        }
        if(failures.length)throw new AggregateError([error,...failures],'board restore and rollback failed');
        throw error;
      }
      return true;
    }
  };
}
