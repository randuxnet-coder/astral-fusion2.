import assert from 'node:assert/strict';
import {schedule} from './schedule.mjs';
export function fromLegacy(sequencer,timeline){
 const clean=sequencer.sanitize(timeline);
 if(!clean)throw Error('Invalid legacy timeline');
 let start=0;
 return clean.sections.map(section=>{
  const clip={id:section.id,start,duration:section.duration,section};
  start+=section.duration;
  return clip;
 });
}
const timeline={sections:Array.from({length:10},(_,i)=>({id:'s'+i,duration:12,events:[]}))};
const before=JSON.stringify(timeline);
const clips=fromLegacy({sanitize:x=>JSON.parse(JSON.stringify(x))},timeline);
assert.equal(clips.length,10);
assert.equal(clips[9].start,108);
assert.equal(clips[9].start+clips[9].duration,120);
assert.equal(schedule(clips,12)[1].state,'active');
assert.equal(schedule(clips,12)[0].state,'finished');
assert.equal(JSON.stringify(timeline),before);
console.log('LEGACY_ADAPTER: 6 assertions passed');
