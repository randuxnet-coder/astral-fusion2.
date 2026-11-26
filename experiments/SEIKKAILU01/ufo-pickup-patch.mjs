import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';const d='dist/liitutaulu/';const patches=[
  {
    "file": "ufo-d17a.js",
    "a": "function pose(seconds,preview=false){",
    "b": "function pickupPlan(values){\n const roles=['magician','assistant','rabbit'],start=[-1.3,2.5,2.4],route=[];\n let from=start.slice();\n for(let i=0;i<roles.length;i++){\n  const p=values.find(x=>x.role===roles[i]&&x.found);if(!p||!Array.isArray(p.center)||p.center.length!==3||!p.center.every(Number.isFinite))return null;\n  const to=[p.center[0],Math.max(p.center[1]+1.10,1.35),p.center[2]],begin=i*6;\n  route.push({role:p.role,name:p.name,from:from.slice(),to,origin:p.center.slice(),flightStart:begin,flightEnd:begin+3,beamEnd:begin+6});\n  from=to.slice();\n }\n return{adventure:true,route,start,last:from,roof:null,arrival:40,total:40,roles};\n}\nconst adventure=()=>!!(window.AstralPreviewStorageUI03b?.isolated&&typeof location!=='undefined'&&/(?:[?&])seikkailu01=1(?:&|$)/.test(location.search));\nfunction adventurePrepare(){if(!adventure())return false;if(!active&&!insert())return false;active.plan=null;active.autoDisembark=false;active.playing=false;return !!active.parts.length;}\nfunction adventureFrame(time){\n if(!adventure()||!active||!Number.isFinite(time))return false;\n if(raf)cancelAnimationFrame(raf);raf=0;active.playing=false;active.autoDisembark=false;active.exitMode=null;\n if(time<80){world()?.frameCapture?.(false);active.plan={adventure:true,start:[-1.3,2.5,2.4],last:[-1.3,2.5,2.4],route:[],roof:null,arrival:40,total:40};const ok=pose(0,true);active.playing=false;active.paused=false;return ok;}\n const captured=world()?.frameCapture?.(true);const plan=Array.isArray(captured)?pickupPlan(captured):null;\n if(!plan){active.transportError='missing-passenger';return false;}\n const fit=world()?.cabinFit?.();if(!fit?.ok){active.transportError=fit?.reason||'cabin-fit';return false;}\n active.plan=plan;active.transportError=null;const ok=pose(time-80,true);active.playing=false;active.paused=false;return ok;\n}\nfunction pose(seconds,preview=false){"
  },
  {
    "file": "ufo-d17a.js",
    "a": "(t-p.flightStart)/5",
    "b": "(t-p.flightStart)/Math.max(.001,p.flightEnd-p.flightStart)"
  },
  {
    "file": "ufo-d17a.js",
    "a": "smooth((t-p.flightEnd)/3.6)",
    "b": "smooth((t-p.flightEnd)/Math.max(.001,p.beamEnd-p.flightEnd))"
  },
  {
    "file": "ufo-d17a.js",
    "a": "window.AstralAnimationBridge?.invalidate?.();\nif(t===D){",
    "b": "if(!m.plan.adventure)window.AstralAnimationBridge?.invalidate?.();\nif(t===D){"
  },
  {
    "file": "ufo-d17a.js",
    "a": "insert,rebind,play,completeShow,prepare,drop,pauseFlight,resumeFlight,seekPaused,seekExit:updateExit,",
    "b": "insert,rebind,play,completeShow,prepare,drop,pauseFlight,resumeFlight,seekPaused,adventurePrepare,adventureFrame,seekExit:updateExit,"
  },
  {
    "file": "02cz-3d.js",
    "a": "function ufoD17DCapture(roles=['rabbit','magician','assistant']){",
    "b": "function ufoAdventureCapture(on){if(!(window.AstralPreviewStorageUI03b?.isolated&&typeof location!=='undefined'&&/(?:[?&])seikkailu01=1(?:&|$)/.test(location.search)))return null;ufoD17DPassengers.clear();return on?ufoD17DCapture():[];}\nfunction ufoD17DCapture(roles=['rabbit','magician','assistant']){"
  },
  {
    "file": "02cz-3d.js",
    "a": "find:ufoD17DLookup,capture:ufoD17DCapture,move:ufoD17DMove,",
    "b": "find:ufoD17DLookup,capture:ufoD17DCapture,frameCapture:ufoAdventureCapture,move:ufoD17DMove,"
  },
  {
    "file": "02cz-3d.js",
    "a": "transientInstances=particles;\n    transientFaces=particles.flatMap(fireGeometry);",
    "b": "if(adventureStageOn()&&window.AstralUfoD17A?.status?.().parts){\n      if(!window.AstralUfoD17A.adventureFrame(globalTime)){refresh();return {ok:false,reason:'adventure-cabin-fit-or-passenger'};}\n    }\n    transientInstances=particles;\n    transientFaces=particles.flatMap(fireGeometry);"
  }
];
const files=new Map();for(const {file,a,b} of patches){const s=files.get(file)??fs.readFileSync(d+file,'utf8');const expected=a==='smooth((t-p.flightEnd)/3.6)'?3:2;assert.equal(s.split(a).length,expected,'unique '+file+': '+a.slice(0,70));files.set(file,s.split(a).join(b));}for(const [file,s] of files){new vm.Script(s);fs.writeFileSync(d+file,s);}
function pickupPlan(values){
 const roles=['magician','assistant','rabbit'],start=[-1.3,2.5,2.4],route=[];
 let from=start.slice();
 for(let i=0;i<roles.length;i++){
  const p=values.find(x=>x.role===roles[i]&&x.found);if(!p||!Array.isArray(p.center)||p.center.length!==3||!p.center.every(Number.isFinite))return null;
  const to=[p.center[0],Math.max(p.center[1]+1.10,1.35),p.center[2]],begin=i*6;
  route.push({role:p.role,name:p.name,from:from.slice(),to,origin:p.center.slice(),flightStart:begin,flightEnd:begin+3,beamEnd:begin+6});
  from=to.slice();
 }
 return{adventure:true,route,start,last:from,roof:null,arrival:40,total:40,roles};
}
const vals=[{"role":"magician","name":"m","found":true,"center":[-0.3,-0.2,0.4]},{"role":"assistant","name":"a","found":true,"center":[0.7,-0.18,0.9]},{"role":"rabbit","name":"r","found":true,"center":[0.1,-0.4,0.92]}];const plan=pickupPlan(vals);assert.equal(plan.route.length,3);assert.equal(plan.route[2].beamEnd,18);assert.equal(pickupPlan(vals.slice(0,2)),null);
const records={},fixtureParts=[{"ufoGroup":"rotor","points":[[1,0,0],[0,0,1]]},{"ufoGroup":"beam","points":[[0,0,0],[0,0,0]],"_ufoBeam":1}];let rafCount=0;
const window={AstralPreviewStorageUI03b:{isolated:true},AstralUfoTransportD17D:{frameCapture:on=>on?vals:[],cabinFit:()=>({ok:true}),move:(role,p,status,angle)=>{records[role]={p:Array.from(p),status,angle};return true},status:()=>Object.values(records)},AstralAnimationBridge:{invalidate(){throw Error('extra render')}}},document={readyState:'loading',documentElement:{lang:'fi'},addEventListener(){},getElementById(){return null}};
const source=files.get('ufo-d17a.js').replace('window.AstralUfoD17A=Object.freeze(',"active={parts:fixtureParts,base:fixtureParts.map(p=>p.points.map(q=>q.slice())),anchor:0,progress:0,playing:false};\nwindow.AstralUfoD17A=Object.freeze(");vm.runInNewContext(source,{window,document,location:{search:'?seikkailu01=1'},requestAnimationFrame:()=>{rafCount++;return 1},cancelAnimationFrame(){},fixtureParts});const api=window.AstralUfoD17A;assert.ok(api.adventureFrame(79));for(let i=0;i<=200;i++){const t=80+i/10;assert.ok(api.adventureFrame(t));assert.ok(!api.status().playing&&api.status().ship.every(Number.isFinite));assert.equal(Object.values(records).filter(x=>x.status==='onboard').length,t>=98?3:t>=92?2:t>=86?1:0);}const end=JSON.stringify({ship:api.status().ship,records});assert.ok(api.adventureFrame(83.7));assert.equal(records.magician.status,'boarding');assert.equal(records.assistant.status,'scene');assert.ok(api.adventureFrame(100));assert.equal(JSON.stringify({ship:api.status().ship,records}),end);assert.equal(rafCount,0);
console.log('SEIKKAILU01_PICKUP_FIXTURES '+JSON.stringify({nativePoseFrames:201,rewind:true,noExtraRaf:true,actualCabinFit:false,fullBrowser:false,phone:false,completeAdventure:false}));
