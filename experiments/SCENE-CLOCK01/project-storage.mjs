// PROJECT-STORE01A — explicit project fields and portable dependencies.
// Separate project contents from user preferences, unrelated libraries,
// service handoffs, diagnostics and historical backup/temporary keys.
export function createProjectStorage(storage, archiveCheck) {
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
    }
  }
  function references(state){
    const raw=state[base[0]],draft=raw?JSON.parse(raw):null;
    const refs=new Map();
    for(const stroke of draft?.strokes||[]){
      if(stroke?.assemblyKey)throw Error('unsupported-assembly-resource:'+stroke.assemblyKey);
      if(!stroke?._3mf)continue;
      const {key,part}=stroke._3mf;
      if(typeof key!=='string'||!/^[a-zA-Z0-9-]{5,80}$/.test(key)||!Number.isInteger(part)||part<0||part>=40)throw Error('invalid-3mf-reference');
      if(!refs.has(key))refs.set(key,new Set());
      refs.get(key).add(part);
    }
    return refs;
  }
  function dependencies(state,input,allowLocal=false){
    const refs=references(state);
    if(input!==undefined&&(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>k!=='threeMF')))throw Error('invalid-project-resources');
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
    return {threeMF:result};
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
  function restore(doc,recoveryKey,before){
    const writes=restoreEntries(doc);
    const previous=new Map([[recoveryKey,storage.getItem(recoveryKey)],...writes.map(([k])=>[k,storage.getItem(k)])]);
    const apply=(k,v)=>v===null?storage.removeItem(k):storage.setItem(k,v);
    // Recovery must exist before any change. All failure paths restore
    // both previous recovery and scene, including newly inserted archives.
    try{
      storage.setItem(recoveryKey,JSON.stringify(before));
      for(const [key,value] of writes)apply(key,value);
    }catch(error){
      const failures=[];
      for(const [key,value] of [...previous].reverse())try{apply(key,value)}catch(e){failures.push(e);}
      if(failures.length)throw new AggregateError([error,...failures],'project-restore-rollback-failed');
      throw error;
    }
  }
  return Object.freeze({version:1,base:Object.freeze(base.slice()),keys,register,checkField,snapshot,references,dependencies,restore,definitions:()=>Object.fromEntries(fields)});
}
