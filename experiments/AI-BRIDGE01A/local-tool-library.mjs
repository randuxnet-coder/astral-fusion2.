// A4 prototype: only hand-built, non-executable descriptions. The caller
// supplies the already-scoped native workspace storage, never a new backend.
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
 const read=project=>{
  if(!projectId(project))return failure('project');
  let raw;
  try{raw=storage.getItem(prefix+project);}catch{return failure('storage');}
  if(raw===null)return {ok:true,entries:[]};
  if(typeof raw!=='string'||raw.length>32768)return failure('schema');
  let data;
  try{data=JSON.parse(raw);}catch{return failure('schema');}
  if(!keys(data,['version','project','entries'])||data.version!==1||data.project!==project||
     !Array.isArray(data.entries)||data.entries.length>32||!data.entries.every(validate)||
     new Set(data.entries.map(entry=>keyName(entry.name))).size!==data.entries.length)return failure('schema');
  return {ok:true,entries:data.entries.map(entry=>Object.freeze({name:entry.name,steps:Object.freeze([...entry.steps])}))};
 };
 const add=(project,entry)=>{
  if(!keys(entry,['name','steps']))return failure('definition');
  const definition={name:normal(entry.name),steps:entry.steps};
  if(!validate(definition))return failure('definition');
  const previous=read(project);
  if(!previous.ok)return previous;
  if(previous.entries.some(item=>keyName(item.name)===keyName(definition.name)))return failure('duplicate');
  if(previous.entries.length>=32)return failure('capacity');
  const next=JSON.stringify({version:1,project,entries:[...previous.entries,definition]});
  if(next.length>32768)return failure('capacity');
  try{storage.setItem(prefix+project,next);}catch{return failure('storage');}
  return {ok:true};
 };
 return Object.freeze({read,add,supports:validate});
}
