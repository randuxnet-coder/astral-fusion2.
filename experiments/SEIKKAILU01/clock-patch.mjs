import fs from 'node:fs';
import vm from 'node:vm';
function transform(s) {
 const once=(a,b)=>{if(s.split(a).length!==2)throw Error("Anchor: "+a.slice(0,100));s=s.replace(a,()=>b)};
 once("function pose(seconds){","function pose(seconds,preview=false){");
 once("if(t<p.flightEnd)continue;","if(t<p.flightEnd){\nif(!world()?.move?.(p.role,p.origin,'scene',0)){m.playing=false;m.transportError=p.role;return false;}\ncontinue;\n}");
 once("if(m.autoDisembark){","if(m.autoDisembark&&!preview){");
 once("active.transportError=null;pose(0);const started=performance.now();sequence++;const seq=sequence;\nconst tick=now=>{if(seq!==sequence)return;pose((now-started)/1000);if(active?.playing)raf=requestAnimationFrame(tick)};\nraf=requestAnimationFrame(tick);return true;\n}","active.transportError=null;active.paused=false;return runFlightFrom(0);\n}\nfunction runFlightFrom(seconds){\nconst started=performance.now(),seq=++sequence;active.paused=false;\nif(!pose(seconds))return false;\nconst tick=now=>{if(seq!==sequence)return;raf=0;pose(seconds+(now-started)/1000);if(seq===sequence&&active?.playing)raf=requestAnimationFrame(tick);};\nif(seq===sequence&&active?.playing)raf=requestAnimationFrame(tick);return true;\n}\nfunction pauseFlight(){\nif(!active?.plan||!active.playing||active.exitAnimating)return false;\nsequence++;if(raf)cancelAnimationFrame(raf);raf=0;active.playing=false;active.paused=true;\nstatus(tr('Lento tauolla.','Flight paused.'));return true;\n}\nfunction seekPaused(seconds){\nif(!active?.plan||active.exitAnimating||active.exitMode||!Number.isFinite(seconds))return false;\nsequence++;if(raf)cancelAnimationFrame(raf);raf=0;\nconst ok=pose(seconds,true);active.playing=false;active.paused=ok;\nif(ok)status(tr('Lento tauolla.','Flight paused.'));return ok;\n}\nfunction resumeFlight(){\nif(!active?.plan||!active.paused||active.exitAnimating||active.exitMode)return false;\nreturn runFlightFrom(active.progress);\n}");
 once("active.autoDisembark=false;active.playing=false;active.exitAnimating=false;active.exitAnimation=null;","active.autoDisembark=false;active.playing=false;active.paused=false;active.exitAnimating=false;active.exitAnimation=null;");
 once("btn('Esitä lento','Play flight',play);","btn('Esitä lento','Play flight',play);\nbtn('Lento: tauko / jatka','Flight: pause / resume',()=>active?.paused?resumeFlight():pauseFlight());");
 once("insert,rebind,play,completeShow,prepare,drop,seekExit:updateExit,","insert,rebind,play,completeShow,prepare,drop,pauseFlight,resumeFlight,seekPaused,seekExit:updateExit,");
 once("playing:!!active?.playing,seconds:","playing:!!active?.playing,paused:!!active?.paused,seconds:");
 return s;
}
function test(run){
 const passengers={},frames=new Map();let now=1000,id=0;
 const window={AstralUfoTransportD17D:{move:(role,p,state,angle)=>{passengers[role]={p:[...p],state,angle};return true},status:()=>Object.values(passengers)},AstralAnimationBridge:{invalidate(){}}};
 const document={readyState:"loading",documentElement:{lang:"fi"},addEventListener(){},getElementById(){return null}};
 const raf=cb=>{frames.set(++id,cb);return id},cancel=n=>frames.delete(n);
 const check=(v,label)=>{if(!v)throw Error(label)};
 run(window,document,{now:()=>now},raf,cancel);
 const u=window.AstralUfoD17A;
 check(u.seekPaused(10)&&u.status().paused&&!u.status().playing&&frames.size===0,"seek paused");const ship=JSON.stringify(u.status().ship),pass=JSON.stringify(passengers.magician);
 check(passengers.magician.state==="onboard","onboard");check(u.seekPaused(2)&&passengers.magician.state==="scene"&&passengers.magician.p.every(x=>x===0),"rewind origin");
 check(u.seekPaused(10)&&JSON.stringify(u.status().ship)===ship&&JSON.stringify(passengers.magician)===pass,"deterministic return");
 check(u.resumeFlight()&&frames.size===1&&u.status().playing,"resume");now=1500;const [key,cb]=[...frames][0];frames.delete(key);cb(now);
 check(Math.abs(u.status().seconds-10.5)<1e-9,"resume elapsed");check(u.pauseFlight()&&frames.size===0&&u.status().paused,"pause");check(u.seekPaused(20)&&!u.status().playing&&u.status().paused,"end inspection");return 7;
}
const p='dist/liitutaulu/ufo-d17a.js';
const patched=transform(fs.readFileSync(p,'utf8'));
new vm.Script(patched);
const fixture="active={plan:{total:20,arrival:13,route:[{role:'magician',origin:[0,0,0],from:[1,2,0],to:[0,2,0],flightStart:0,flightEnd:5,beamEnd:8.6}],start:[1,2,0],last:[0,2,0],roof:null},parts:[],base:[],anchor:0,autoDisembark:false};";
const source=patched.replace('window.AstralUfoD17A=Object.freeze(',fixture+'\nwindow.AstralUfoD17A=Object.freeze(');
const passed=test((window,document,performance,requestAnimationFrame,cancelAnimationFrame)=>vm.runInNewContext(source,{window,document,performance,requestAnimationFrame,cancelAnimationFrame}));
fs.writeFileSync(p,patched);
console.log('SEIKKAILU01_CLOCK_PASS '+JSON.stringify({nativeUfo:true,syntheticClockTests:passed,physicalPhone:false,fullAdventure:false,exitPhase:false}));
