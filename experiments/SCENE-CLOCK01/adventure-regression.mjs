import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {fromLegacy} from './legacy-adapter.mjs';
import {schedule} from './schedule.mjs';
const source=fs.readFileSync(new URL('../SEIKKAILU01/opening-patch.mjs',import.meta.url),'utf8');
const start=source.indexOf('function extendPlan('),end=source.indexOf('function transformOpening(');
assert.ok(start>=0&&end>start);
const window={},document={documentElement:{lang:'fi'}};
const ctx=vm.createContext({window,document});
for(const f of ['attachment-d08a.js','sequencer-d08b.js'])vm.runInContext(fs.readFileSync(new URL('../../board-source/board/liitutaulu/'+f,import.meta.url),'utf8'),ctx);
const S=window.AstralSequencerD08b;
const extend=vm.runInContext('('+source.slice(start,end).trim()+')',ctx);
const opening=S.sanitize({sections:[{id:'seikkailu01-opening',duration:12,events:[{kind:'attach',at:0,targetId:'hat',attachment:{parentId:'magician',socketId:'head',mode:'hold',offset:[0,0,0]}}]}]});
const plan=extend(S,opening,'dragon','rabbit','magician','assistant');
assert.ok(plan);
assert.equal(plan.sections.length,12);
assert.equal(S.length(plan),120);
const before=JSON.stringify(plan),clips=fromLegacy(S,plan);
for(let t=0;t<120;t+=0.25){
 const active=schedule(clips,t).filter(c=>c.state==='active');
 assert.equal(active.length,1);
 assert.equal(active[0].id,S.locate(plan,t).section.id);
 assert.equal(active[0].localTime,S.locate(plan,t).localTime);
}
assert.equal(JSON.stringify(plan),before);
console.log('ADVENTURE_REGRESSION: 480 time samples; native section timing; synthetic opening fixture');
