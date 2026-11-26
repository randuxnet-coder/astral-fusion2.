import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const d='dist/liitutaulu/';
const scope="window.AstralPreviewStorageUI03b?.isolated&&new URLSearchParams(location.search).get('seikkailu01')==='1'";
function patch(file,from,to){const path=d+file,s=fs.readFileSync(path,'utf8');assert.equal(s.split(from).length,2,'unique '+file);const next=s.replace(from,()=>to);new vm.Script(next);fs.writeFileSync(path,next);return next;}
const native=patch('02cz-3d.js','const d17sFire=!d17s||(globalTime>=20&&globalTime<28);','const seikkailuFire=!!('+scope+');\n    const d17sFire=!d17s||(seikkailuFire?(globalTime>=12&&globalTime<=24):(globalTime>=20&&globalTime<28));');
const flight=patch('d17s-circus.js','if(showTime<20||showTime>=28)return window.AstralDragonFlight.frame(seconds,trim);','const adventure=!!('+scope+');\n if(adventure?(showTime<12||showTime>24):(showTime<20||showTime>=28))return window.AstralDragonFlight.frame(seconds,trim);');
patch('d16c-anchors.js',"params.get('tyhja')==='1'||params.has('kohtaus')||params.get('uusi')==='1'","params.get('tyhja')==='1'||params.has('kohtaus')||params.get('uusi')==='1'||params.get('seikkailu01')==='1'");
const w={AstralPreviewStorageUI03b:{isolated:true},AstralDragonFlight:{frame:()=>({normal:true})}},doc={readyState:'loading',documentElement:{lang:'fi'},addEventListener(){}};
const context={window:w,document:doc,location:{search:'?seikkailu01=1'},URLSearchParams};
vm.runInNewContext(flight,context);const api=w.AstralD17S;
api.setTime(11);assert.ok(api.flightFrame(6).normal);api.setTime(12);assert.ok(api.flightFrame(6).pos.every(Number.isFinite));
api.setTime(24);assert.ok(api.flightFrame(12).pos.every(Number.isFinite));api.setTime(25);assert.ok(api.flightFrame(6).normal);
context.location.search='';api.setTime(12);assert.ok(api.flightFrame(6).normal);api.setTime(20);assert.ok(api.flightFrame(6).pos.every(Number.isFinite));
vm.runInNewContext(fs.readFileSync(d+'city-d06.js','utf8'),context);
vm.runInNewContext(fs.readFileSync(d+'campfire-d05b4.js','utf8'),context);
const camp=w.AstralCampfire;const origin=[1,1,0],target=[2.6,-.4,.37],age=.82;const aim=target.map((v,i)=>(v-origin[i]+(i===1?.045*age*age:0))/(.16+.65*age));const projectile={id:'fire:test',type:'fire-breath',sourceActorId:'dragon:test',origin,direction:aim,spawnTime:6.17,lifetime:1.3};
const hit=camp.collision(projectile,target);assert.ok(hit>6.17&&hit<7.47);camp.setPreviewActive(true);camp.edit({enabled:true,position:target});camp.sample([projectile],6, target,18,12);assert.equal(camp.status().state,'off');camp.sample([projectile],9,target,21,12);assert.equal(camp.status().state,'burning');camp.sample([],0,target,0,0);assert.equal(camp.status().state,'off');
console.log('SEIKKAILU01_FIRE_PASS '+JSON.stringify({nativeFlightWindow:true,collisionFixture:true,rewindBeforeIgnition:true,syntheticTests:10,physicalPhone:false,fullAdventure:false}));