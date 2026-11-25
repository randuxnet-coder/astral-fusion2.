import assert from 'node:assert/strict';
import fs from 'node:fs';import vm from 'node:vm';
import {solveGrab,puppetGraph} from './whole-body-grab.mjs';
const noop=()=>{},ctx=vm.createContext({document:{documentElement:{lang:'fi'},readyState:'loading',body:{},addEventListener:noop},localStorage:{getItem:()=>null},matchMedia:()=>({matches:true}),MutationObserver:class{observe(){}},console});ctx.window=ctx;ctx.addEventListener=noop;
vm.runInContext(fs.readFileSync('board-source/board/liitutaulu/k04o-puppet.js','utf8'),ctx,{timeout:2000});
const g=puppetGraph(JSON.parse(JSON.stringify(ctx.AstralK04O.exportXYZ().strokes))),grab=g.parts.rfa.end;
const yaw=-.32,pitch=.30,right=[Math.cos(yaw),0,Math.sin(yaw)],up=[Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),-Math.sin(pitch)*Math.cos(yaw)];
let oldFailures=0,newPasses=0;
for(const scale of [.002,.003,.004,.005,.006,.008,.01]){
 const target=g.points[grab].map((v,i)=>v+scale*(20*right[i]+8*up[i]));
 const old=solveGrab({...g,grab,target,iterations:120,tolerance:1e-4});
 const fixed=solveGrab({...g,grab,target,iterations:240,tolerance:1e-4});
 if(!old.ok)oldFailures++;assert.ok(fixed.ok,'scale '+scale+' length error '+fixed.maxLengthError);assert.equal(fixed.grabError,0);assert.ok(fixed.maxLengthError<=1e-4);newPasses++;
 console.log(JSON.stringify({scale,old:old.ok,new:fixed.ok,iterations:fixed.iterations,error:fixed.maxLengthError}));
}
assert.equal(oldFailures,6);assert.equal(newPasses,7);
console.log('ANIM01f1 SOLVER PASS 7/7; old 120-iteration limit failed 6/7');
