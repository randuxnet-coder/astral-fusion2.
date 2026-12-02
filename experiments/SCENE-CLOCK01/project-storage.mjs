// PROJECT-STORE01A — explicit project fields and portable dependencies.
// Separate project contents from user preferences, unrelated libraries,
// service handoffs, diagnostics and historical backup/temporary keys.
export function createProjectStorage(storage, archiveCheck, normalizeMechanisms, normalizeRigSettings) {
  const base=[
    'astral.3d.draft.02cl.v1','astral.animation.scene.d05a.v1',
    'astral.d16l.character.v1','astral.liitutaulu.local-draft.v1',
    'astral.liitutaulu.luonnos2d.v1','astral.liitutaulu.xyz-objects.v1'
  ];
  const fields=new Map();
  function register(owner,keys,type='json'){
    if(!['json','text'].includes(type))throw Error('unknown-field-type');
    for(const key of keys){
      if(fields.has(key)||!/^astral\.[a-zA-Z0-9._-]+$/.test(key))throw Error('duplicate-or-invalid-project-field');
      fields.set(key,{owner,type});
    }
  }
  register('core',base);
  register('characters',['astral.d16s.outfit.v1','astral.d16t.skin.v1','astral.d16u.facehair.v1','astral.d16v.magician.v1','astral.k04o.pose.v1','astral.k04m.fur.image.v1','astral.k04t.surface-textures.v1']);
  register('house',['astral.wizard.house.d15c.v1','astral.house.layout.d16j.v1','astral.house.links.d16c.v1','astral.house.objects.d16b.v1','astral.d16k.structure.v1','astral.d16k.wizard.starter.v1']);
  register('terrain-light',['astral.terrain.d14b.v1','astral.terrain.xyz.v1','astral.lighting.d14i.v1','astral.excavation.d14e.v1']);
  register('drawing',['astral.liitutaulu.pinnat.xyz.v1','astral.liitutaulu.surfaceDrawings.v1','astral.liitutaulu.xyz-bridge.v1','astral.liitutaulu.shared.bridge.v1','astral.liitutaulu.magnet2d.v1','astral.liitutaulu.shapes2d.v1','astral.liitutaulu.editor-anchors2d.v1']);
  register('note',['astral.liitutaulu.note.v1'],'text');
  register('workdesk',['astral.k04w.project.v1','astral.k04v.active.v1'],'text');
  const keys=()=>[...fields.keys()];
  const prefix='astral.3mf.archive.d12.';
  const maxArchive=7*1024*1024,maxResources=12*1024*1024;
  function snapshot(){return Object.fromEntries(keys().map(k=>[k,storage.getItem(k)]));}
  function checkField(key,raw){
    const type=fields.get(key)?.type;
    if(!type)throw Error('unknown-project-field:'+key);
    if(raw===null)return;
    if(typeof raw!=='string'||raw.length>1700000)throw Error('invalid-project-field:'+key);
    if(type==='json'){
      const data=JSON.parse(raw);
      if(!data||typeof data!=='object')throw Error('invalid-project-json:'+key);
      if(base.slice(0,2).includes(key)&&data.version!==1)throw Error('scene-schema');
      if(key===base[1]&&Array.isArray(data.entries)){
        for(const entry of data.entries){
          if(entry?.rigOverrides!==undefined){
            if(typeof normalizeRigSettings!=='function')throw Error('rig-override-validator-unavailable');
            const result=normalizeRigSettings(entry.rigOverrides);
            if(!result.ok)throw Error('invalid-rig-overrides:'+result.reason);
          }
          if(entry?.mechanismTracks!==undefined){
            if(typeof normalizeMechanisms!=='function')throw Error('mechanism-validator-unavailable');
            const result=normalizeMechanisms(entry.mechanismTracks);
            if(!result.ok)throw Error('invalid-mechanism-tracks:'+result.reason);
          }
        }
      }
    }
  }
  // Only dependencies reachable from the current XYZ scene are exported.
  function assemblyRoots(state){
    const draft=state[base[0]]?JSON.parse(state[base[0]]):null;
    return [...new Set((draft?.strokes||[]).filter(s=>s?.assemblyKey).map(s=>s.assemblyKey))];
  }
  function partKey(key){
    if(typeof key!=='string'||!key.length||key.length>240||/[\u0000-\u001f]/.test(key)||['__proto__','constructor','prototype'].includes(key))throw Error('invalid-assembly-key');
    return key;
  }
  function packPart(part){
    if(!part||part.schema!=='ASTRAL_REACTOR_PART_V1'||!Array.isArray(part.meshes)||!part.meshes.length||part.meshes.length>128)throw Error('invalid-assembly-part');
    partKey(part.key);
    let count=0;
    const meshes=part.meshes.map(m=>{
      if(!m||!(Array.isArray(m.positions)||ArrayBuffer.isView(m.positions))||!m.positions.length||m.positions.length%9||m.positions.length>7500000)throw Error('invalid-assembly-mesh');
      const positions=Array.from(m.positions);
      if(!positions.every(n=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<1000000))throw Error('invalid-assembly-coordinate');
      count+=positions.length/9;
      if(m.triangleCount!==positions.length/9)throw Error('invalid-assembly-triangle-count');
      return {...m,positions};
    });
    if(part.meshCount!==meshes.length||part.copiedTriangles!==count)throw Error('invalid-assembly-count');
    for(const k of ['supportFor','derivedFrom'])if(part[k]!=null)partKey(part[k]);
    // Metadata and original double-precision coordinates are portable JSON.
    return JSON.parse(JSON.stringify({...part,meshes}));
  }
  function assemblyClosure(state,records,strict=true){
    if(!Array.isArray(records)||records.length>256)throw Error('invalid-assembly-resources');
    const all=new Map();
    for(const record of records){
      const key=partKey(record?.key);
      if(all.has(key))throw Error('duplicate-assembly-resource');
      all.set(key,record);
    }
    const result=new Map(),pending=assemblyRoots(state);
    while(pending.length){
      const key=partKey(pending.shift());
      if(result.has(key))continue;
      if(!all.has(key))throw Error('missing-assembly-resource:'+key);
      const part=packPart(all.get(key));
      result.set(key,part);
      for(const field of ['supportFor','derivedFrom'])if(part[field])pending.push(part[field]);
      if(result.size>128)throw Error('too-many-assembly-resources');
    }
    if(strict&&result.size!==all.size)throw Error('unreferenced-assembly-resource');
    return [...result.values()];
  }
  function references(state,assembly=[]){
    const raw=state[base[0]],draft=raw?JSON.parse(raw):null;
    const refs=new Map();
    for(const ref of [...(draft?.strokes||[]).map(stroke=>stroke?._3mf),...assembly.map(record=>record.from3mf)]){
      if(!ref)continue;
      const {key,part}=ref;
      if(typeof key!=='string'||!/^[a-zA-Z0-9-]{5,80}$/.test(key)||!Number.isInteger(part)||part<0||part>=40)throw Error('invalid-3mf-reference');
      if(!refs.has(key))refs.set(key,new Set());
      refs.get(key).add(part);
    }
    return refs;
  }
  function dependencies(state,input,allowLocal=false){
    if(input!==undefined&&(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>!['threeMF','assembly'].includes(k))))throw Error('invalid-project-resources');
    const assembly=assemblyClosure(state,input?.assembly||[]);
    const refs=references(state,assembly);
    const provided=input?.threeMF;
    if(provided!==undefined&&(!provided||typeof provided!=='object'||Array.isArray(provided)))throw Error('invalid-3mf-resources');
    if(provided&&Object.keys(provided).some(k=>!refs.has(k)))throw Error('unreferenced-3mf-resource');
    const result=Object.create(null);let total=0;
    for(const [key] of refs){
      const raw=provided&&Object.hasOwn(provided,key)?provided[key]:allowLocal?storage.getItem(prefix+key):null;
      if(typeof raw!=='string'||!raw.length||raw.length>maxArchive||raw.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(raw))throw Error('missing-or-invalid-3mf-resource:'+key);
      total+=raw.length;if(total>maxResources)throw Error('project-resources-too-large');
      archiveCheck(raw);
      result[key]=raw;
    }
    if(total+JSON.stringify(assembly).length>maxResources)throw Error('project-resources-too-large');
    return {threeMF:result,assembly};
  }
  // Resource additions are immutable. Never overwrite another saved
  // project's archive under the same ID; keep unrelated archives intact.
  function restoreEntries(doc){
    const writes=[];
    for(const [id,value] of Object.entries(doc.resources.threeMF)){
      const key=prefix+id,old=storage.getItem(key);
      if(old!==null&&old!==value)throw Error('3mf-resource-conflict:'+id);
      if(old===null)writes.push([key,value]);
    }
    for(const key of keys())if(Object.hasOwn(doc.state,key))writes.push([key,doc.state[key]]);
    return writes;
  }
  function restore(doc,working=undefined){
    const writes=restoreEntries(doc);
    // C2: active workspace identity is local metadata, not a portable scene field.
    // It participates in the same rollback as scene keys.
    if(working!==undefined){
      if(working!==null&&(!working||typeof working.id!=='string'||!/^[a-z0-9-]{5,44}$/.test(working.id)||typeof working.name!=='string'||!working.name.trim()||working.name.length>56))throw Error('invalid-working-identity');
      writes.push(['astral.menuCore02.activeProject.v1',working===null?null:JSON.stringify({id:working.id,name:working.name})]);
    }
    const previous=new Map(writes.map(([k])=>[k,storage.getItem(k)]));
    const apply=(k,v)=>v===null?storage.removeItem(k):storage.setItem(k,v);
    // Caller commits the recovery packet in IndexedDB before any change.
    // Roll back scene and newly inserted archives on a synchronous failure.
    try{
      for(const [key,value] of writes)apply(key,value);
    }catch(error){
      const failures=[];
      for(const [key,value] of [...previous].reverse())try{apply(key,value)}catch(e){failures.push(e);}
      if(failures.length)throw new AggregateError([error,...failures],'project-restore-rollback-failed');
      throw error;
    }
  }
  return Object.freeze({version:1,base:Object.freeze(base.slice()),keys,register,checkField,snapshot,references,assemblyRoots,assemblyClosure,packPart,dependencies,restore,definitions:()=>Object.fromEntries(fields)});
}
