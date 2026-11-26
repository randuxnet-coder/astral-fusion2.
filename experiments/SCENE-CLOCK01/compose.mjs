import assert from 'node:assert/strict';
import {ownership} from './ownership.mjs';
import {schedule} from './schedule.mjs';
export function compose(S,clips,entries,time){
 const rights=ownership(clips,time), frames=schedule(clips,time);
 const result=new Map(entries.map(e=>[e.id,e]));
 const times={};
 for(const c of frames.filter(x=>x.state==='active')){
  const clip=clips.find(x=>x.id===c.id);
  const allowed=new Set(rights.owners.filter(x=>x.scene===c.id).map(x=>x.actor));
  if(!allowed.size)continue;
  const frame=S.frame(clip.timeline,entries,c.localTime);
  for(const e of frame.entries){
   if(!allowed.has(e.id))continue;
   result.set(e.id,e);
   times[e.id]=frame.localTime??c.localTime;
  }
 }
 return {entries:[...result.values()],times,conflicts:rights.conflicts};
}
const S={frame:(timeline,entries,t)=>({entries:entries.map(e=>({...e,x:t})),localTime:t})};
const entries=[{id:'a',x:0},{id:'b',x:0},{id:'c',x:0}];
const clips=[{id:'one',start:0,duration:20,actors:['a']},{id:'two',start:5,duration:20,actors:['b']}];
const f=compose(S,clips,entries,10);
assert.deepEqual(f.entries.map(e=>e.x),[10,5,0]);
assert.deepEqual(f.times,{a:10,b:5});
assert.equal(entries[0].x,0);
const conflict=compose(S,[...clips,{id:'three',start:8,duration:5,actors:['a']}],entries,10);
assert.deepEqual(conflict.entries.map(e=>e.x),[0,5,0]);
assert.equal(conflict.conflicts.length,1);
console.log('Compose: 5 checks passed');
