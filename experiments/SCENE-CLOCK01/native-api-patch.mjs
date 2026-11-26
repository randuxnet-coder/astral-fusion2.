import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const p='dist/liitutaulu/sequencer-d08b.js';
const source=fs.readFileSync(p,'utf8');
const anchor='window.AstralSequencerD08b=Object.freeze({';
assert.equal(source.split(anchor).length,2);
const next=source.replace(anchor,`function activeScenes(clips,time){
 if(!Array.isArray(clips)||!Number.isFinite(time)||time<0)throw Error('Invalid scene schedule');
 const ids=new Set();
 return clips.map(c=>{
 if(!c||typeof c.id!=='string'||!c.id||ids.has(c.id)||!Number.isFinite(c.start)||c.start<0||!Number.isFinite(c.duration)||c.duration<=0)throw Error('Invalid scene');
 ids.add(c.id);const local=time-c.start;
 return {id:c.id,state:local<0?'waiting':local>=c.duration?'finished':'active',localTime:Math.max(0,Math.min(c.duration,local))};
 });
}
`+anchor+'activeScenes,');
const window={},document={documentElement:{lang:'fi'}};
vm.runInNewContext(next,{window,document});
const S=window.AstralSequencerD08b;
const clips=[{id:'a',start:0,duration:20},{id:'b',start:5,duration:20}];
assert.equal(S.activeScenes(clips,10).filter(x=>x.state==='active').length,2);
assert.equal(S.activeScenes(clips,10)[1].localTime,5);
assert.equal(S.activeScenes(clips,20)[0].state,'finished');
assert.equal(S.length({sections:[{id:'a',duration:12}]}),12);
fs.writeFileSync(p,next);
console.log('Native overlap inspection API: 4 checks passed');
