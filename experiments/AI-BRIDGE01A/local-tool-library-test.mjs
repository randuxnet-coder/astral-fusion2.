import assert from 'node:assert/strict';
import {createLocalToolLibrary} from './local-tool-library.mjs';
const store=new Map();
const storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
const repo=createLocalToolLibrary(storage), project='project-a', key='astral.a4.tools.v1:'+project;
const def={name:' Viivatyökalu ',steps:['edit.line','edit.group']};
assert.deepEqual(repo.read(project),{ok:true,entries:[]});
assert.equal(repo.add(project,def).ok,true);
const loaded=createLocalToolLibrary(storage).read(project);
assert.deepEqual(loaded.entries,[{...def,name:def.name.trim()}]);
assert.throws(()=>loaded.entries[0].steps.push('edit.free'),TypeError);
assert.deepEqual(repo.read('project-b'),{ok:true,entries:[]});
assert.equal(repo.add(project,{...def,name:'VIIVATYÖKALU'}).reason,'duplicate');
const before=store.get(key);
for(const invalid of [{...def,steps:[{operation:'group.transform'}]},{...def,steps:['shape.create']},{...def,steps:[]},{...def,aiAllowed:true}]){
 assert.equal(repo.add(project,invalid).reason,'definition');
 assert.equal(store.get(key),before);
}
assert.equal(repo.add('https://unrelated.test',def).reason,'project');
const broken=createLocalToolLibrary({...storage,setItem(){throw Error('quota');}});
assert.equal(broken.add(project,{...def,name:'Kopio'}).reason,'storage');
assert.equal(store.get(key),before);
for(const raw of ['{',JSON.stringify({version:2,project,entries:[]}),JSON.stringify({version:1,project:'project-b',entries:[]})]){
 store.set(key,raw);
 assert.equal(repo.read(project).reason,'schema');
 assert.equal(repo.add(project,def).reason,'schema');
 assert.equal(store.get(key),raw);
}
const full=JSON.stringify({version:1,project,entries:Array.from({length:32},(_,i)=>({name:'Työkalu '+i,steps:['edit.line']}))});
store.set(key,full);
assert.equal(repo.read(project).entries.length,32);
assert.equal(repo.add(project,{name:'Uusi',steps:['edit.line']}).reason,'capacity');
assert.equal(store.get(key),full);
const oversized=' '.repeat(32769);
store.set(key,oversized);
assert.equal(repo.read(project).reason,'schema');
assert.equal(repo.add(project,def).reason,'schema');
assert.equal(store.get(key),oversized);
const legacy=JSON.stringify({version:1,project,entries:[{name:'Vanha',steps:['edit.line']},{name:'Toinen',steps:['edit.group']}]});
store.set(key,legacy);
assert.equal(repo.inspect(project).entries[0].revision,1);
assert.equal(store.get(key),legacy);
const renamed={name:' Uusi nimi ',steps:['edit.line','edit.transform']};
assert.equal(repo.revise(project,1,1,renamed).ok,true);
const reopened=createLocalToolLibrary(storage);
assert.deepEqual(reopened.inspect(project).entries[0],{id:1,revision:2,versions:[{name:'Vanha',steps:['edit.line']},{name:'Uusi nimi',steps:['edit.line','edit.transform']}]});
assert.equal(reopened.read(project).entries[0].name,'Uusi nimi');
assert.throws(()=>reopened.inspect(project).entries[0].versions[0].steps.push('edit.free'),TypeError);
const saved=store.get(key);
assert.equal(repo.revise(project,1,1,renamed).reason,'stale');
assert.equal(repo.revise(project,1,2,{...renamed,name:'TOINEN'}).reason,'duplicate');
assert.equal(repo.revise(project,1,2,{...renamed,aiAllowed:true}).reason,'definition');
assert.equal(repo.revise('project-b',1,2,renamed).reason,'stale');
assert.equal(broken.revise(project,1,2,{...renamed,name:'Kolmas'}).reason,'storage');
assert.equal(repo.revise(project,1,2,renamed).ok,true);
assert.equal(store.get(key),saved);
for(let v=2;v<32;v++)assert.equal(repo.revise(project,1,v,{...renamed,name:'Versio '+v}).ok,true);
const capped=store.get(key);
assert.equal(repo.revise(project,1,32,renamed).reason,'capacity');
assert.equal(store.get(key),capped);
console.log('A4 legacy, revision history, rename, stale, isolation, duplicate, capacity and failed write PASS');

 // A4 portable history: no project ID, local record ID, geometry or permissions.
 const sourceBefore=store.get(key);
 const portable=repo.exportTool(project,1,32);
 assert.equal(portable.ok,true);
 const payload=JSON.parse(portable.data);
 assert.deepEqual(Object.keys(payload).sort(),['format','version','versions']);
 assert.equal(payload.versions.length,32);
 assert.equal(repo.exportTool(project,1,31).reason,'stale');
 assert.equal(repo.exportTool('project-b',1,32).reason,'stale');
 const target='project-transfer', targetKey='astral.a4.tools.v1:'+target;
 assert.equal(repo.add(target,{name:'Erillinen',steps:['edit.free']}).ok,true);
 const initialTarget=store.get(targetKey);
 assert.equal(repo.decodePackage(portable.data).ok,true);
 assert.equal(store.get(targetKey),initialTarget);
 assert.equal(repo.importTool(target,portable.data).ok,true);
 assert.deepEqual(repo.inspect(target).entries[1],{id:2,revision:32,versions:repo.inspect(project).entries[0].versions});
 const imported=store.get(targetKey);
 assert.equal(repo.importTool(target,portable.data).reason,'duplicate');
 for(const bad of ['{',' '.repeat(32769),JSON.stringify({...payload,project}),JSON.stringify({...payload,version:2}),
   JSON.stringify({...payload,versions:[]}),JSON.stringify({...payload,versions:Array(33).fill(payload.versions[0])}),
   JSON.stringify({...payload,versions:[{...payload.versions[0],aiAllowed:true}]}),
   JSON.stringify({...payload,versions:[{name:'Virhe',steps:[{operation:'group.transform'}]}]})]){
  assert.equal(repo.decodePackage(bad).reason,'schema');
  assert.equal(repo.importTool(target,bad).reason,'schema');
  assert.equal(store.get(targetKey),imported);
 }
 assert.equal(broken.importTool('project-quota',portable.data).reason,'storage');
 assert.equal(store.has('astral.a4.tools.v1:project-quota'),false);
 assert.equal(repo.importTool('https://unrelated.test',portable.data).reason,'project');
 assert.equal(store.get(key),sourceBefore);
 assert.equal(store.get(targetKey),imported);
 console.log('A4 portable tool history, validation, new local identity, duplicate and failed import PASS');
