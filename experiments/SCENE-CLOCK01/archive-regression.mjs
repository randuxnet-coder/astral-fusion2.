import assert from 'node:assert/strict';
import {boardArchive} from './board-archive.mjs';

function storage(){
  const values=new Map();
  return {
    get length(){return values.size;},
    key:index=>[...values.keys()][index]??null,
    getItem:name=>values.get(name)??null,
    setItem(name,value){if(this.reject===value)throw Error('quota');values.set(name,value);},
    removeItem(name){values.delete(name);},
    clear(){values.clear();}
  };
}
function indexed(){
  const records=new Map();
  return {
    records,
    open(){
      const req={result:{
        createObjectStore(){},
        transaction(){
          const tx={objectStore:()=>({
            get(key){const request={result:structuredClone(records.get(key))};queueMicrotask(()=>tx.oncomplete());return request;},
            put(value,key){records.set(key,structuredClone(value));queueMicrotask(()=>tx.oncomplete());return {result:key};}
          })};
          return tx;
        }
      }};
      queueMicrotask(()=>{req.onupgradeneeded();req.onsuccess();});
      return req;
    }
  };
}
const idb=indexed(),local=storage(),session=storage();
const isolation={isolated:true,scope:'tab',version:'UI03b'};
assert.throws(()=>boardArchive(idb,local,session,'dry'),/requires isolated/);
assert.throws(()=>boardArchive(idb,local,session,'dry',{isolated:true,scope:'origin',version:'UI03b'}),/requires isolated/);
const dry=boardArchive(idb,local,session,'dry',isolation);
const other=boardArchive(idb,local,session,'adventure',isolation);
const key='astral.animation.scene.d05a.v1';
assert.equal(await dry.restore(),false);
await assert.rejects(dry.save(),/missing score/);
local.setItem(key,JSON.stringify({clock09:{version:1,clips:[]}}));
local.setItem('geometry','native-xyz');
session.setItem('desk','1');
await dry.save();
const newLocal=storage(),newSession=storage();
const reopened=boardArchive(idb,newLocal,newSession,'dry',isolation);
assert.equal(await reopened.restore(),true);
assert.deepEqual(JSON.parse(newLocal.getItem(key)).clock09.clips,[]);
assert.equal(newLocal.getItem('geometry'),'native-xyz');
assert.equal(newSession.getItem('desk'),'1');
assert.equal(await other.restore(),false);
newLocal.clear();newLocal.setItem('geometry','other draft');newSession.setItem('desk','2');
newLocal.reject='native-xyz';
await assert.rejects(reopened.restore(),/quota/);
assert.equal(newLocal.getItem('geometry'),'other draft');
assert.equal(newSession.getItem('desk'),'2');
console.log('SCENE-CLOCK09 archive: empty score, reopen, terrain isolation and partial-write recovery passed');

const valid=structuredClone(idb.records.get('board:dry'));
newLocal.reject=undefined;
for(const bad of [
 {...valid,local:[...valid.local,valid.local[0]]},
 {...valid,local:valid.local.filter(([k])=>k!==key)},
 {...valid,terrain:'adventure'}
]){
 idb.records.set('board:dry',bad);
 await assert.rejects(reopened.restore());
 assert.equal(newLocal.getItem('geometry'),'other draft');
 assert.equal(newSession.getItem('desk'),'2');
}
idb.records.set('board:dry',valid);
newLocal.clear=()=>{throw Error('unexpected clear');};
newSession.clear=newLocal.clear;
assert.equal(await reopened.restore(),true);
assert.equal(newLocal.getItem('geometry'),'native-xyz');
console.log('SCENE-CLOCK10b: invalid snapshots rejected before mutation; restore without clear passed');

const protectedKeys=['astral.service.handoff.v1','astral.animation.quick.d05a.v1','astral.test.example.v1'];
for(const k of protectedKeys){newLocal.setItem(k,'current');newSession.setItem(k,'current-session');}
await reopened.save();
const filtered=idb.records.get('board:dry');
for(const k of protectedKeys){
 assert.equal(filtered.local.some(([name])=>name===k),false);
 assert.equal(filtered.session.some(([name])=>name===k),false);
 filtered.local.push([k,'legacy']);
 filtered.session.push([k,'legacy-session']);
}
idb.records.set('board:dry',filtered);
assert.equal(await reopened.restore(),true);
for(const k of protectedKeys){
 assert.equal(newLocal.getItem(k),'current');
 assert.equal(newSession.getItem(k),'current-session');
}
console.log('SCENE-CLOCK10e: protected keys survive legacy archive restore');
