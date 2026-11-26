import assert from 'node:assert/strict';
import {schedule} from './schedule.mjs';
export function ownership(clips,time){
 const active=schedule(clips,time).filter(c=>c.state==='active');
 const owners=new Map();
 for(const c of active){
  const clip=clips.find(x=>x.id===c.id);
  if(!Array.isArray(clip.actors)||clip.actors.some(a=>typeof a!=='string'||!a))throw Error('Invalid actor list');
  for(const actor of new Set(clip.actors)){
   if(!owners.has(actor))owners.set(actor,[]);
   owners.get(actor).push(c.id);
  }
 }
 return {owners:[...owners].filter(([,ids])=>ids.length===1).map(([actor,ids])=>({actor,scene:ids[0]})),conflicts:[...owners].filter(([,ids])=>ids.length>1).map(([actor,scenes])=>({actor,scenes}))};
}
const clips=[{id:'shark',start:0,duration:120,actors:['shark']},{id:'circus',start:10,duration:50,actors:['magician','rabbit']},{id:'ufo',start:40,duration:80,actors:['magician','ufo']}];
assert.equal(ownership(clips,20).owners.length,3);
assert.equal(ownership(clips,45).conflicts.length,1);
assert.equal(ownership(clips,45).conflicts[0].actor,'magician');
assert.equal(ownership(clips,45).owners.length,3);
assert.equal(ownership(clips,60).conflicts.length,0);
assert.equal(ownership(clips,120).owners.length,0);
assert.throws(()=>ownership([{id:'bad',start:0,duration:2}],1));
console.log('Ownership: 7 assertions passed');
