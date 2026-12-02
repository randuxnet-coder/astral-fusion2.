// A4: project-scoped, non-executable descriptions and immutable revision history.
export function createLocalToolLibrary(storage){
 const prefix='astral.a4.tools.v1:';
 const allowed=new Set(['edit.select','edit.line','edit.free','edit.group','edit.transform']);
 const projectId=value=>typeof value==='string'&&/^[a-z0-9-]{5,44}$/.test(value);
 const plain=value=>value!==null&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype;
 const keys=(value,expected)=>plain(value)&&Object.keys(value).length===expected.length&&expected.every(k=>Object.hasOwn(value,k));
 const normal=value=>typeof value==='string'?value.trim().normalize('NFC'):'';
 const keyName=value=>value.toLocaleLowerCase('fi-FI');
 const validate=entry=>keys(entry,['name','steps'])&&normal(entry.name)===entry.name&&entry.name.length>0&&entry.name.length<=80&&
  !/[\u0000-\u001f\u007f]/.test(entry.name)&&Array.isArray(entry.steps)&&entry.steps.length>=1&&entry.steps.length<=32&&
  [...entry.steps].every(step=>allowed.has(step));
 const failure=reason=>({ok:false,reason,entries:[]});
 const frozen=entry=>Object.freeze({name:entry.name,steps:Object.freeze([...entry.steps])});
 const load=project=>{
  if(!projectId(project))return failure('project');
  let raw;
  try{raw=storage.getItem(prefix+project);}catch{return failure('storage');}
  if(raw===null)return {ok:true,records:[]};
  if(typeof raw!=='string'||raw.length>32768)return failure('schema');
  let data;
  try{data=JSON.parse(raw);}catch{return failure('schema');}
  if(!keys(data,['version','project','entries'])||data.project!==project||!Array.isArray(data.entries)||data.entries.length>32)return failure('schema');
  let records;
  if(data.version===1&&data.entries.every(validate)){
   records=data.entries.map((entry,i)=>({id:i+1,versions:[entry]}));
  }else if(data.version===2&&data.entries.length>0&&data.entries.every((r,i)=>keys(r,['id','versions'])&&r.id===i+1&&Array.isArray(r.versions)&&r.versions.length>=1&&r.versions.length<=32&&r.versions.every(validate))){
   records=data.entries;
  }else return failure('schema');
  if(new Set(records.map(r=>keyName(r.versions.at(-1).name))).size!==records.length)return failure('schema');
  return {ok:true,records};
 };
 const read=project=>{
  const loaded=load(project);
  return loaded.ok?{ok:true,entries:loaded.records.map(r=>frozen(r.versions.at(-1)))}:loaded;
 };
 const inspect=project=>{
  const loaded=load(project);
  return loaded.ok?{ok:true,entries:loaded.records.map(r=>Object.freeze({id:r.id,revision:r.versions.length,versions:Object.freeze(r.versions.map(frozen))}))}:loaded;
 };
 const save=(project,records)=>{
  const next=JSON.stringify({version:2,project,entries:records});
  if(next.length>32768)return failure('capacity');
  try{storage.setItem(prefix+project,next);}catch{return failure('storage');}
  return {ok:true};
 };
 const definitionOf=entry=>{
  if(!keys(entry,['name','steps']))return null;
  const d={name:normal(entry.name),steps:entry.steps};
  return validate(d)?d:null;
 };
 const add=(project,entry)=>{
  const definition=definitionOf(entry);
  if(!definition)return failure('definition');
  const previous=load(project);
  if(!previous.ok)return previous;
  if(previous.records.some(r=>keyName(r.versions.at(-1).name)===keyName(definition.name)))return failure('duplicate');
  if(previous.records.length>=32)return failure('capacity');
  return save(project,[...previous.records,{id:previous.records.length+1,versions:[definition]}]);
 };
 const revise=(project,id,expectedRevision,entry)=>{
  const definition=definitionOf(entry);
  if(!definition)return failure('definition');
  const previous=load(project);
  if(!previous.ok)return previous;
  const record=previous.records.find(r=>r.id===id);
  if(!record||!Number.isInteger(expectedRevision)||record.versions.length!==expectedRevision)return failure('stale');
  if(previous.records.some(r=>r.id!==id&&keyName(r.versions.at(-1).name)===keyName(definition.name)))return failure('duplicate');
  const current=record.versions.at(-1);
  if(current.name===definition.name&&JSON.stringify(current.steps)===JSON.stringify(definition.steps))return {ok:true};
  if(record.versions.length>=32)return failure('capacity');
  return save(project,previous.records.map(r=>r.id===id?{id,versions:[...r.versions,definition]}:r));
 };
 // Portable data only: never copy local identity, native targets or permissions.
 const exportTool=(project,id,expectedRevision)=>{
  const loaded=load(project);
  if(!loaded.ok)return loaded;
  const record=loaded.records.find(r=>r.id===id);
  if(!record||!Number.isInteger(expectedRevision)||record.versions.length!==expectedRevision)return failure('stale');
  const data=JSON.stringify({format:'astral.local-tool',version:1,versions:record.versions});
  if(data.length>32768)return failure('capacity');
  return {ok:true,data};
 };
 const decodePackage=raw=>{
  if(typeof raw!=='string'||raw.length>32768)return failure('schema');
  let data;
  try{data=JSON.parse(raw);}catch{return failure('schema');}
  if(!keys(data,['format','version','versions'])||data.format!=='astral.local-tool'||data.version!==1||
     !Array.isArray(data.versions)||data.versions.length<1||data.versions.length>32||
     !data.versions.every(validate))return failure('schema');
  return {ok:true,versions:Object.freeze(data.versions.map(frozen))};
 };
 const importTool=(project,raw)=>{
  const decoded=decodePackage(raw);
  if(!decoded.ok)return decoded;
  const previous=load(project);
  if(!previous.ok)return previous;
  const current=decoded.versions.at(-1);
  if(previous.records.some(r=>keyName(r.versions.at(-1).name)===keyName(current.name)))return failure('duplicate');
  if(previous.records.length>=32)return failure('capacity');
  return save(project,[...previous.records,{id:previous.records.length+1,versions:decoded.versions}]);
 };
 return Object.freeze({read,add,inspect,revise,exportTool,decodePackage,importTool,supports:validate});
}
