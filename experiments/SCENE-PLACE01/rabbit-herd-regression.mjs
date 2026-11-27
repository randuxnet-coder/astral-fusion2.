import assert from 'node:assert/strict';
import {actorRegistry} from './actors.mjs';
import {actorGroups} from './groups.mjs';
import {placedFrame} from './timeline.mjs';
const actors=actorRegistry(),groups=actorGroups(actors);
const ids=Array.from({length:10},(_,i)=>'rabbit-'+(i+1));
ids.forEach((id,i)=>actors.add({id,model:'rabbit',position:[i,0,0]}));
groups.add('herd',ids);
groups.translate('herd',[10,0,0]);
ids.slice(0,3).forEach(id=>groups.detach('herd',id));
groups.translate('herd',[20,0,0]);
assert.deepEqual(actors.get(ids[0]).position,[10,0,0]);
assert.deepEqual(actors.get(ids[3]).position,[33,0,0]);
const clips=[{id:'arrival',start:0,duration:10,actors:ids},{id:'circus',start:10,duration:30,actors:ids.slice(0,2)},{id:'dig',start:10,duration:30,actors:ids.slice(2,3)},{id:'ufo',start:10,duration:30,actors:ids.slice(3)}];
for(const t of [0,9,10,20,39]){
 const f=placedFrame(clips,t);
 assert.equal(f.conflicts.length,0);
 assert.equal(f.owners.length,10);
}
groups.dissolve('herd');
assert.equal(actors.list().length,10);
assert.equal(new Set(actors.list().map(a=>a.id)).size,10);
console.log('Ten-rabbit split and timed handoff passed');

 // Timed ownership handoff prototype: one passenger delivered, six remain.
const delivered=ids[3];
const delivery=[...clips.filter(c=>c.id!=='ufo').map(c=>c.id==='arrival'?c:{...c,duration:50}),{id:'ufo-flight',start:10,duration:30,actors:ids.slice(3)},{id:'ufo-onward',start:40,duration:20,actors:ids.slice(4)},{id:'magician-hat',start:40,duration:20,actors:[delivered]}];
assert.equal(placedFrame(delivery,39).owners.find(o=>o.actor===delivered).scene,'ufo-flight');
const arrival=placedFrame(delivery,40);
assert.equal(arrival.conflicts.length,0);
assert.equal(arrival.owners.length,10);
assert.equal(arrival.owners.find(o=>o.actor===delivered).scene,'magician-hat');
assert.equal(arrival.owners.filter(o=>o.scene==='ufo-onward').length,6);
assert.equal(actors.get(delivered).model,'rabbit');
console.log('UFO delivery ownership handoff passed');
