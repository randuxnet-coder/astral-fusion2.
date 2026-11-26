import assert from 'node:assert/strict';
// Pure scheduling prototype; no renderer, timers or scene mutations.
export function schedule(clips,time){
 if(!Array.isArray(clips)||!Number.isFinite(time)||time<0)throw new Error('Invalid schedule');
 const ids=new Set();
 return clips.map(c=>{
  if(!c||typeof c.id!=='string'||!c.id||ids.has(c.id)||!Number.isFinite(c.start)||c.start<0||!Number.isFinite(c.duration)||c.duration<=0)throw new Error('Invalid clip');
  ids.add(c.id);
  const local=time-c.start;
  return {id:c.id,state:local<0?'waiting':local>=c.duration?'finished':'active',localTime:Math.max(0,Math.min(c.duration,local))};
 });
}
const clips=[{id:'shark',start:0,duration:120},{id:'circus',start:10,duration:50},{id:'ufo',start:40,duration:80}];
assert.deepEqual(schedule(clips,45).map(c=>c.state),['active','active','active']);
assert.deepEqual(schedule(clips,5).map(c=>c.state),['active','waiting','waiting']);
assert.deepEqual(schedule(clips,60).map(c=>c.state),['active','finished','active']);
assert.equal(schedule(clips,45)[2].localTime,5);
assert.deepEqual(schedule(clips,45),schedule(clips,45));
assert.throws(()=>schedule([clips[0],clips[0]],0));
assert.throws(()=>schedule([{id:'bad',start:-1,duration:2}],0));
assert.deepEqual(schedule(clips,120).map(c=>c.state),['finished','finished','finished']);
console.log('SCENE_CLOCK01: 8 assertions passed');
