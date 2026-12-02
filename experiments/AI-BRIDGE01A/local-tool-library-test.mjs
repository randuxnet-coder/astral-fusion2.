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
// Full or oversized records must never replace a valid project library.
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
console.log('A4 versioned non-executable definitions, project isolation, reopen, duplicate/schema/failed write PASS');
