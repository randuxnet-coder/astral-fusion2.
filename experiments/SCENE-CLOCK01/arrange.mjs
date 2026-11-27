import assert from 'node:assert/strict';
import {ownership} from './ownership.mjs';
import {schedule} from './schedule.mjs';

export function arrange(rows) {
  const clips = rows.map(row => ({...row,actors:[...row.actors]}));
  for (const clip of clips) {
    if (!clip.actors.length || !Number.isFinite(clip.start + clip.duration)) throw Error('invalid');
    if (ownership(clips,clip.start).conflicts.length) throw Error('actor-conflict');
  }
  const duration = Math.max(0,...clips.map(c => c.start+c.duration));
  function at(kind,time) {
    const matches = clips.filter(c => c.kind === kind && c.start <= time);
    const last = matches.reduce((a,b) => !a || a.start<b.start ? b : a,null);
    return last && {clip:last,time:Math.min(time-last.start,last.duration)};
  }
  return {clips,duration,at};
}

const base={id:'a',kind:'shark',actors:['shark'],start:8,duration:10};
const next={...base,id:'b',start:18};
const stage={id:'c',kind:'circus',actors:['rabbit'],start:0,duration:80};
const flight={id:'d',kind:'ufo',actors:['rabbit'],start:80,duration:40};
const timeline=arrange([next,base,stage,flight]);
assert.equal(timeline.duration,120);
assert.equal(timeline.at('shark',7),null);
assert.equal(timeline.at('shark',18).clip.id,'b');
assert.equal(timeline.at('shark',19).time,1);
assert.equal(timeline.at('shark',15).time,7);
assert.equal(timeline.at('shark',40).time,10);
assert.throws(()=>arrange([base,{...next,start:17}]),/actor-conflict/);
assert.throws(()=>arrange([stage,{...flight,start:79}]),/actor-conflict/);
assert.throws(()=>arrange([base,base]));
assert.equal(arrange([stage]).at('shark',10),null);
assert.equal(arrange([]).duration,0);
assert.equal(timeline.clips.length,4);
console.log('SCENE-CLOCK08 arrangement: 12 checks passed');
