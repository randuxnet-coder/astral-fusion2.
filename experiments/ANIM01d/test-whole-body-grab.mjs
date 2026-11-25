import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {solveGrab,puppetGraph} from './whole-body-grab.mjs';
const src=fs.readFileSync('board-source/board/liitutaulu/k04o-puppet.js','utf8');
const noop=()=>{},ctx=vm.createContext({document:{documentElement:{lang:'fi'},readyState:'loading',body:{},addEventListener:noop},localStorage:{getItem:()=>null},matchMedia:()=>({matches:true}),MutationObserver:class{observe(){}},console});
ctx.window=ctx;ctx.addEventListener=noop;
vm.runInContext(src,ctx,{timeout:2000});
const exported=JSON.parse(JSON.stringify(ctx.AstralK04O.exportXYZ()));
assert.equal(exported.strokes.length,11);
const g=puppetGraph(exported.strokes);
const d=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const target=(id,delta)=>g.points[id].map((v,i)=>v+delta[i]);
let passed=0;const test=(n,f)=>{f();passed++;console.log('PASS '+n);};
const grab=g.parts.rfa.end,body=g.parts.torso.start,foot=g.parts.lca.end;
test('actual original puppet export and intact parent links',()=>{assert.equal(Object.keys(g.parts).length,11);assert.equal(g.parts.rfa.start,g.parts.rua.end);assert.equal(g.parts.lca.start,g.parts.lth.end);assert.equal(g.parts.torso.start,g.parts.pelvis.start);assert.ok(g.links.length>=11);});
for(const delta of [[.15,0,0],[0,.12,0],[0,0,.14],[.1,.1,.1],[-.12,.08,-.09]])test('free hand drag '+delta,()=>{
 const before=JSON.stringify(g),r=solveGrab({...g,grab,target:target(grab,delta),iterations:240,tolerance:2e-5});
 assert.ok(r.ok,JSON.stringify({error:r.maxLengthError,iterations:r.iterations}));
 assert.equal(r.grabError,0);assert.ok(d(r.points[body],g.points[body])>.005);
 assert.equal(JSON.stringify(g),before);
 for(const [a,b] of g.links)assert.ok(Math.abs(d(r.points[a],r.points[b])-d(g.points[a],g.points[b]))<=2e-5);
});
test('supported foot stays fixed during reachable hand pull',()=>{
 const r=solveGrab({...g,grab,target:target(grab,[.02,.02,.02]),pins:[foot],iterations:240,tolerance:1e-4});
 assert.ok(r.ok,'length error '+r.maxLengthError);assert.equal(r.pinnedErrors[foot],0);assert.equal(r.grabError,0);
});
test('impossible anchored drag is reported, not silently accepted',()=>{
 const r=solveGrab({...g,grab,target:target(grab,[10,0,0]),pins:[foot],iterations:100,tolerance:1e-5});
 assert.equal(r.ok,false);assert.equal(r.pinnedErrors[foot],0);assert.equal(r.grabError,0);assert.ok(r.maxLengthError>.01);
});
test('bounded iterations and invalid inputs',()=>{
 const r=solveGrab({...g,grab,target:target(grab,[1,1,1]),pins:[foot],iterations:1});assert.equal(r.iterations,1);
 for(const extra of [{target:[NaN,0,0]},{pins:[grab]},{iterations:241},{links:[]},{points:{...g.points,unrelated:[9,9,9]}}])assert.throws(()=>solveGrab({...g,grab,target:g.points[grab],...extra}));
});
console.log('ANIM01d PASS '+JSON.stringify({scenarios:passed,originalPuppetParts:11,sourcePoints:Object.keys(g.points).length,links:g.links.length,scope:'original K04O XYZ export, position constraints only, no runtime integration'}));
